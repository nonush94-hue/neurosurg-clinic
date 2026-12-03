// End-to-end smoke test: serves a directory, mocks PubMed + ClinicalTrials.gov, walks every view.
// Usage: node platform/tools/smoke-test.cjs <siteRoot> <outDir>   (siteRoot contains platform/)
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');

const root = path.resolve(process.argv[2] || '.'); const out = path.resolve(process.argv[3] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(root, p);
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(d); });
});

const summary = (ids) => ({ result: { uids: ids, ...Object.fromEntries(ids.map((id, i) => [id, {
  uid: id, title: `Test article ${id} on chronic subdural hematoma embolisation`, authors: [{ name: 'Rossi M', authtype: 'Author' }, { name: 'Bianchi L', authtype: 'Author' }],
  source: 'J Neurosurg', fulljournalname: 'Journal of neurosurgery', pubdate: '2026 Nov', volume: '145', issue: '5', pages: '1-9',
  articleids: [{ idtype: 'doi', value: '10.1000/test' + id }], pubtype: i % 2 ? ['Randomized Controlled Trial'] : ['Journal Article'],
}])) } });
const fetchXml = `<?xml version="1.0"?><PubmedArticleSet><PubmedArticle><MedlineCitation><Article><Abstract><AbstractText Label="BACKGROUND">Background text.</AbstractText><AbstractText Label="RESULTS">Results text.</AbstractText></Abstract></Article><MeshHeadingList><MeshHeading><DescriptorName>Hematoma, Subdural, Chronic</DescriptorName></MeshHeading></MeshHeadingList></MedlineCitation></PubmedArticle></PubmedArticleSet>`;

(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/platform/`;
  const browser = await chromium.launch();
  const errors = [];
  const results = [];
  for (const vp of [{ name: 'phone', width: 390, height: 844 }, { name: 'desktop', width: 1280, height: 860 }]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    page.on('pageerror', (e) => errors.push(`${vp.name} pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errors.push(`${vp.name} console: ${m.text()}`); });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: '' }));
    await page.route(/eutils\.ncbi\.nlm\.nih\.gov/, (r) => {
      const u = new URL(r.request().url());
      if (u.pathname.endsWith('esearch.fcgi')) { const n = +u.searchParams.get('retmax'); const ids = Array.from({ length: Math.min(n, 5) }, (_, i) => String(40000000 + i + +u.searchParams.get('retstart'))); return r.fulfill({ json: { esearchresult: { count: '42', idlist: ids, querytranslation: u.searchParams.get('term') } } }); }
      if (u.pathname.endsWith('esummary.fcgi')) return r.fulfill({ json: summary(u.searchParams.get('id').split(',')) });
      if (u.pathname.endsWith('efetch.fcgi')) return r.fulfill({ body: fetchXml, contentType: 'text/xml' });
      if (u.pathname.endsWith('elink.fcgi')) return r.fulfill({ json: { linksets: [{ linksetdbs: [{ linkname: 'pubmed_pubmed', links: ['40000000', '41111111', '42222222'] }] }] } });
      r.fulfill({ status: 404 });
    });
    await page.route(/clinicaltrials\.gov/, (r) => r.fulfill({ json: { totalCount: 1, studies: [{ protocolSection: { identificationModule: { nctId: 'NCT00000001', briefTitle: 'Trial of MMA embolisation' }, statusModule: { overallStatus: 'RECRUITING' }, designModule: { phases: ['PHASE3'] }, sponsorCollaboratorsModule: { leadSponsor: { name: 'Uni' } }, contactsLocationsModule: { locations: [{ country: 'Italy' }] } } }] } }));

    const shot = async (n) => { await page.screenshot({ path: path.join(out, `${vp.name}-${n}.png`), fullPage: false }); };
    const step = async (n, fn) => { try { await fn(); results.push(`ok   ${vp.name} ${n}`); } catch (e) { results.push(`FAIL ${vp.name} ${n}: ${e.message.split('\n')[0]}`); } };

    await step('home', async () => { await page.goto(base + '#/home'); await page.waitForSelector('.hero'); await shot('home'); });
    await step('live search', async () => { await page.fill('#hs input', 'glasgow'); await page.waitForSelector('#hsr .row'); const t = await page.textContent('#hsr'); if (!/Glasgow/.test(t)) throw new Error('no GCS in live results'); });
    await step('scores grid', async () => { await page.goto(base + '#/scores'); await page.waitForSelector('.cat'); await shot('scores'); });
    await step('gcs calc', async () => {
      await page.goto(base + '#/score/gcs'); await page.waitForSelector('.opt');
      const groups = await page.$$('.opts'); for (const g of groups) { const o = await g.$$('.opt'); await o[1].click(); }
      const v = await page.textContent('.resbar .rv b'); if (v.trim() !== '12') throw new Error('expected 12 got ' + v);
      const b = await page.textContent('.resbar .rb'); if (!/Moderate/.test(b)) throw new Error('band ' + b);
      await shot('gcs');
    });
    await step('star', async () => { await page.click('.vh .star'); if (await page.getAttribute('.vh .star', 'aria-pressed') !== 'true') throw new Error('not starred'); });
    await step('check sum', async () => { await page.goto(base + '#/score/ich-score'); await page.check('input[type=checkbox] >> nth=0'); const v = await page.textContent('.resbar .rv b'); if (v.trim() !== '1') throw new Error(v); });
    await step('select', async () => { await page.goto(base + '#/score/ramsay'); await page.click('.grade >> nth=1'); const v = await page.textContent('.resbar .rv b'); if (v.trim() !== '2') throw new Error(v); });
    await step('formula', async () => {
      await page.goto(base + '#/score/abc2'); const ins = await page.$$('.inputs input');
      for (const [i, v] of [[0, '4'], [1, '5'], [2, '3']]) await ins[i].fill(v);
      const v = await page.textContent('.resbar .rv b'); if (!/^30/.test(v.trim())) throw new Error(v);
    });
    await step('saved mode', async () => { await page.goto(base + '#/scores?m=saved'); await page.waitForSelector('.row'); });
    await step('guidelines', async () => { await page.goto(base + '#/guidelines'); await page.waitForSelector('.row'); await page.click('.row'); await page.waitForSelector('.entry h2'); await shot('guideline'); });
    await step('feed', async () => { await page.goto(base + '#/literature/feed'); await page.waitForSelector('.art'); await shot('feed'); });
    await step('pubmed search + abstract', async () => {
      await page.goto(base + '#/literature/search?q=subdural'); await page.waitForSelector('.art');
      await page.click('.art-t >> nth=0'); await page.waitForFunction(() => /Background text/.test(document.querySelector('.art-d').textContent));
      await page.click('[data-rel]'); await page.waitForSelector('.relbox .art'); await shot('pubmed');
    });
    await step('save article', async () => { await page.click('.art .star >> nth=0'); await page.goto(base + '#/literature/saved'); await page.waitForSelector('.art'); });
    await step('alert', async () => { await page.goto(base + '#/literature/search?q=subdural'); await page.waitForSelector('.art'); await page.click('#savealert'); await page.goto(base + '#/literature/feed'); await page.waitForSelector('.k-alert'); await page.waitForFunction(() => /new|nuovi/.test(document.querySelector('.k-alert').textContent)); });
    await step('validate', async () => {
      await page.goto(base + '#/validate/new/gcs'); await page.fill('input[name=outcome]', 'Death at 30 days'); await page.selectOption('select[name=dir]', '-1'); await page.click('#ns button');
      await page.waitForSelector('#addbox');
      const add = async (code, idx, outcome) => {
        await page.evaluate(() => { document.getElementById('addbox').open = true; });
        await page.fill('#rc', code); const groups = await page.$$('#rcalc .opts'); for (const g of groups) { const o = await g.$$('.opt'); await o[idx].click(); }
        await page.click('#rsave'); await page.waitForSelector('.rec');
        await page.click(`.rec:has-text("${code}") button[data-v="${outcome}"]`);
      };
      await add('P001', 0, 0); await add('P002', 3, 1); await add('P003', 1, 0); await add('P004', 3, 1);
      const a = await page.textContent('.kpis'); if (!/1\.00/.test(a)) throw new Error('AUC ' + a);
      await shot('validate');
    });
    await step('load more', async () => { await page.goto(base + '#/literature/search?q=x'); await page.waitForSelector('.more'); await page.click('.more'); await page.waitForFunction(() => document.querySelectorAll('.art').length >= 10); });
    await step('trials', async () => { await page.goto(base + '#/literature/trials'); await page.fill('input[name=cond]', 'subdural'); await page.click('#tf button'); await page.waitForSelector('#tl .row'); });
    await step('tools', async () => { await page.goto(base + '#/tools'); await page.waitForSelector('.tool'); await shot('tools'); });
    await step('editorial worksheet', async () => {
      await page.goto(base + '#/editorial'); await page.waitForSelector('#edcsv');
      const [download] = await Promise.all([page.waitForEvent('download'), page.click('#edcsv')]);
      const csv = fs.readFileSync(await download.path(), 'utf8');
      if (!csv.startsWith('kind,id,title,category,status,pmid_verified,flags,references,reviewer,reviewed_at,decision,notes')) throw new Error('review worksheet columns missing');
    });
    await step('settings it', async () => { await page.goto(base + '#/settings'); await page.click('#sl button[data-v="it"]'); await page.waitForFunction(() => document.querySelector('.nav').textContent.includes('Linee guida')); await page.click('#st button[data-v="dark"]'); await page.goto(base + '#/home'); await shot('home-it-dark'); });
    await step('no h-scroll', async () => { for (const r of ['home', 'scores', 'score/gcs', 'literature/feed', 'literature/search']) { await page.goto(base + '#/' + r); await page.waitForTimeout(150); const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (w > 1) throw new Error(r + ' overflows by ' + w); } });
    await page.close();
  }
  await browser.close(); server.close();
  console.log(results.join('\n'));
  if (errors.length) console.log('\nERRORS:\n' + [...new Set(errors)].join('\n'));
  process.exit(results.some((r) => r.startsWith('FAIL')) || errors.length ? 1 : 0);
})();
