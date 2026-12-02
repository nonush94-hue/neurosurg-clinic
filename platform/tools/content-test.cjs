// Opens every score and guideline page with the real content, fills each calculator, and checks for errors.
// Usage: node platform/tools/content-test.cjs <repoRoot>
const { chromium } = require('playwright');
const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(path.join(root, p), (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(d); });
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/platform/`;
  const content = JSON.parse(fs.readFileSync(path.join(root, 'platform/data/content.json')));
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const problems = [];
  let current = '';
  page.on('pageerror', (e) => problems.push(`${current}: pageerror ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g|ERR_NAME|net::/.test(m.text())) problems.push(`${current}: console ${m.text()}`); });
  await page.route(/fonts\.(googleapis|gstatic)\.com|eutils|clinicaltrials/, (r) => r.fulfill({ status: 200, body: '{}' }));
  await page.goto(base + '#/home'); await page.waitForSelector('.hero');
  let calcOk = 0;
  for (const s of content.scores) {
    current = 'score ' + s.id;
    await page.evaluate((id) => { location.hash = '#/score/' + id; }, s.id);
    await page.waitForFunction((id) => document.querySelector('.entry h2'), s.id);
    if (s.type === 'sum') {
      for (const g of await page.$$('#calc .opts')) { const o = await g.$$('.opt'); await o[o.length - 1].click(); }
      for (const c of await page.$$('#calc input[type=checkbox]')) await c.check();
      const v = await page.textContent('.resbar .rv b').catch(() => null);
      if (v == null) problems.push(current + ': no result shown'); else calcOk++;
    } else if (s.type === 'select') {
      const gs = await page.$$('#calc button.grade'); if (gs.length) { await gs[gs.length - 1].click(); const v = await page.textContent('.resbar .rv b').catch(() => null); if (v == null) problems.push(current + ': no result'); else calcOk++; }
    } else if (s.type === 'formula') {
      for (const inp of await page.$$('#calc .inputs input')) { const min = +(await inp.getAttribute('min') || 0), max = +(await inp.getAttribute('max') || 0); await inp.fill(String(max > min ? Math.round((min + max) / 2 * 10) / 10 || 1 : 2)); }
      for (const sel of await page.$$('#calc .inputs select')) await sel.selectOption({ index: 1 });
      const txt = await page.textContent('.resbar').catch(() => '');
      if (!txt || /NaN|Infinity|Missing /.test(txt)) problems.push(current + ': formula result "' + (txt || '').trim().slice(0, 80) + '"'); else calcOk++;
    }
  }
  for (const g of content.guidelines) {
    current = 'guideline ' + g.id;
    await page.evaluate((id) => { location.hash = '#/guideline/' + id; }, g.id);
    await page.waitForSelector('.entry h2');
  }
  for (const r of ['scores', 'guidelines', 'editorial', 'events', 'validate', 'tools']) { current = r; await page.evaluate((x) => { location.hash = '#/' + x; }, r); await page.waitForTimeout(100); }
  current = 'search'; await page.evaluate(() => { location.hash = '#/search?q=sah'; }); await page.waitForSelector('.list');
  const n = await page.$$eval('.list .row', (x) => x.length);
  if (n < 5) problems.push('search "sah" returned only ' + n);
  await browser.close(); server.close();
  console.log(`scores ${content.scores.length}, calculators exercised ${calcOk}, guidelines ${content.guidelines.length}, events ${(content.events || []).length}`);
  if (problems.length) { console.log(problems.length + ' problems:\n' + problems.join('\n')); process.exit(1); }
  console.log('content test: no problems');
})();
