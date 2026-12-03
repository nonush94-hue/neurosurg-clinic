import { t, lang } from './i18n.js';
import { store } from './store.js';
import { esc, h, icon, toast, copyText, download } from './dom.js';
import { buildIndex, query as searchIndex } from './search.js';
import { renderCalc } from './calc.js';
import * as pm from './pubmed.js';
import * as ct from './trials.js';
import { viewValidate, vt } from './validate.js';

// ---------- Content ----------
export const CATEGORIES = [
  { id: 'trauma', en: 'Neurotrauma', it: 'Neurotraumatologia', hue: 8 },
  { id: 'vascular', en: 'Cerebrovascular', it: 'Cerebrovascolare', hue: 350 },
  { id: 'oncology', en: 'Neuro-oncology', it: 'Neuro-oncologia', hue: 28 },
  { id: 'skullbase', en: 'Skull Base & Pituitary', it: 'Base cranica e ipofisi', hue: 40 },
  { id: 'spine', en: 'Degenerative Spine', it: 'Colonna degenerativa', hue: 200 },
  { id: 'spinetrauma', en: 'Spine Trauma', it: 'Traumi vertebro-midollari', hue: 215 },
  { id: 'spineonc', en: 'Spinal Oncology', it: 'Oncologia spinale', hue: 230 },
  { id: 'deformity', en: 'Spinal Deformity', it: 'Deformità spinali', hue: 245 },
  { id: 'hydrocephalus', en: 'Hydrocephalus & CSF', it: 'Idrocefalo e liquor', hue: 190 },
  { id: 'pediatric', en: 'Pediatric Neurosurgery', it: 'Neurochirurgia pediatrica', hue: 320 },
  { id: 'functional', en: 'Functional & Pain', it: 'Funzionale e dolore', hue: 300 },
  { id: 'epilepsy', en: 'Epilepsy Surgery', it: 'Chirurgia dell’epilessia', hue: 265 },
  { id: 'peripheral', en: 'Peripheral Nerve', it: 'Nervi periferici', hue: 90 },
  { id: 'critical', en: 'General & Critical Care', it: 'Generale e terapia intensiva', hue: 160 },
  { id: 'outcome', en: 'Outcome & Performance', it: 'Outcome e performance', hue: 140 },
  { id: 'imaging', en: 'Imaging & Radiology', it: 'Imaging e radiologia', hue: 180 },
];
const catLabel = (id) => { const c = CATEGORIES.find((x) => x.id === id); return c ? c[lang()] || c.en : id; };
const KIND = { score: 'Score', classification: 'Classification', grading: 'Grading', scale: 'Scale', criteria: 'Criteria', formula: 'Formula' };

let DB = { scores: [], guidelines: [], built: '' };
let INDEX = [];
const byId = { score: {}, guideline: {} };

async function loadContent() {
  try {
    const res = await fetch('data/content.json', { cache: 'no-cache' });
    DB = await res.json();
  } catch (e) { console.warn('content not loaded', e); }
  DB.scores.forEach((s) => (byId.score[s.id] = s));
  DB.guidelines.forEach((g) => (byId.guideline[g.id] = g));
  INDEX = buildIndex([
    ...DB.scores.map((s) => ({ id: s.id, kind: 'score', title: s.name, abbr: s.abbr, aliases: s.aliases, tags: [...(s.tags || []), catLabel(s.category), s.category], text: s.summary, url: '#/score/' + s.id, weight: 1.1 })),
    ...DB.guidelines.map((g) => ({ id: g.id, kind: 'guideline', title: g.title, abbr: g.org, aliases: [g.org], tags: [...(g.topics || []), catLabel(g.category), g.category], text: (g.summary || '') + ' ' + (g.keyPoints || []).join(' '), url: '#/guideline/' + g.id, weight: 1 })),
    ...(DB.events || []).map((e) => ({ id: e.id, kind: 'event', title: e.name, abbr: '', aliases: [e.org || ''], tags: [...(e.topics || []), e.city || '', e.country || '', 'congress', 'congresso'], text: e.start, url: e.url || '#/events', weight: 0.8 })),
    ...TOOLS().map((x) => ({ id: x.id, kind: 'tool', title: x.title, text: x.desc, tags: x.tags, url: x.url, weight: 0.9 })),
  ]);
}

const TOOLS = () => [
  { id: 'clinic', title: t('clinic'), desc: t('clinicDesc'), url: '../', tags: ['visita', 'visit', 'exam', 'esame obiettivo', 'patients', 'pazienti'], ext: false },
  { id: 'predict', title: t('predict'), desc: t('predictDesc'), url: 'https://neurosurgpredict.com/', tags: ['prediction', 'model', 'outcome'], ext: true },
  { id: 'learn', title: t('learn'), desc: t('learnDesc'), url: 'https://neurosurglearn.com/', tags: ['anatomy', 'approach', 'anatomia', 'approcci'], ext: true },
];

// ---------- Shell ----------
const view = () => document.getElementById('view');
const NAV = [
  { r: 'home', i: 'home', k: 'home' },
  { r: 'scores', i: 'calc', k: 'scores' },
  { r: 'guidelines', i: 'book', k: 'guidelines' },
  { r: 'literature', i: 'paper', k: 'literature' },
  { r: 'tools', i: 'grid', k: 'tools' },
];

function renderNav(active) {
  const nav = document.getElementById('nav');
  nav.innerHTML = NAV.map((n) => `<a href="#/${n.r}" class="nav-i" ${active === n.r ? 'aria-current="page"' : ''}>${icon(n.i)}<span>${t(n.k)}</span></a>`).join('');
  document.documentElement.lang = lang();
}

function header(title, { back = false, actions = '' } = {}) {
  return `<header class="vh">${back ? `<button class="iconbtn" data-back aria-label="${t('back')}">${icon('back')}</button>` : ''}<h1>${esc(title)}</h1><div class="vh-act">${actions}</div></header>`;
}

function starBtn(id) {
  const on = store.isFav(id);
  return `<button class="iconbtn star" data-fav="${esc(id)}" aria-pressed="${on}" aria-label="${t('saved')}">${icon('star')}</button>`;
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-back]');
  if (b) { e.preventDefault(); if (navDepth > 0) { navDepth -= 2; history.back(); } else location.hash = '#/home'; return; }
  const f = e.target.closest('[data-fav]');
  if (f) { e.preventDefault(); const on = store.toggleFav(f.dataset.fav); f.setAttribute('aria-pressed', on); return; }
});

// ---------- Router ----------
// Count in-app navigations so Back never leaves the app when it was opened from another site.
let navDepth = 0;
window.addEventListener('hashchange', () => { navDepth++; });
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const routes = {
  home: viewHome, search: viewSearch, scores: viewScores, cat: viewCategory, score: viewScore,
  guidelines: viewGuidelines, guideline: viewGuideline, literature: viewLiterature, tools: viewTools, settings: viewSettings,
  validate: (r) => viewValidate({ view, header, byId, DB }, r.args),
  editorial: viewEditorial, events: viewEvents,
};

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const dec = (x) => { try { return decodeURIComponent(x); } catch { return x; } };
  const parts = path.split('/').filter(Boolean).map(dec);
  return { name: parts[0] || 'home', args: parts.slice(1), q: new URLSearchParams(qs || '') };
}

function route() {
  const r = parseHash();
  const fn = routes[r.name] || viewHome;
  const navKey = { cat: 'scores', score: 'scores', guideline: 'guidelines', search: 'home', settings: 'tools', validate: 'tools', editorial: 'tools', events: 'tools' }[r.name] || r.name;
  renderNav(navKey);
  view().scrollTop = 0; window.scrollTo(0, 0);
  fn(r);
  view().focus({ preventScroll: true });
}

// ---------- Home ----------
function viewHome() {
  const recent = store.recent().map(resolveRef).filter(Boolean).slice(0, 6);
  const favs = store.favs().map(resolveRef).filter(Boolean).slice(0, 8);
  view().innerHTML = `
    <section class="hero">
      <p class="eyebrow">Neurosurg</p>
      <h1>${t('welcome')}</h1>
      <p class="lede">${t('welcomeSub')}</p>
      <form class="bigsearch" role="search" id="hs"><span>${icon('search')}</span><input type="search" name="q" placeholder="${t('searchPh')}" aria-label="${t('search')}" autocomplete="off"></form>
      <div id="hsr" class="live"></div>
    </section>
    <section class="quick">
      <a class="qcard" href="#/scores">${icon('calc')}<b>${t('scores')}</b><span>${t('scoresCount', { n: DB.scores.length })}</span></a>
      <a class="qcard" href="#/guidelines">${icon('book')}<b>${t('guidelines')}</b><span>${t('guidelinesCount', { n: DB.guidelines.length })}</span></a>
      <a class="qcard" href="#/literature/feed">${icon('paper')}<b>${t('feed')}</b><span id="feedcount">${t('feedIntro')}</span></a>
      <a class="qcard" href="#/literature/search">${icon('search')}<b>${t('pubmed')}</b><span>PubMed · MeSH · filters</span></a>
    </section>
    ${nextEvents()}
    ${favs.length ? `<h2 class="sh">${t('favourites')}</h2><div class="list">${favs.map(refRow).join('')}</div>` : ''}
    ${recent.length ? `<h2 class="sh">${t('recent')}</h2><div class="list">${recent.map(refRow).join('')}</div>` : ''}
    <p class="disclaimer">${t('disclaimer')}</p>`;
  const form = document.getElementById('hs'), out = document.getElementById('hsr');
  const inp = form.q;
  inp.addEventListener('input', () => { const q = inp.value; out.innerHTML = q.trim() ? liveResults(q) : ''; });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (inp.value.trim()) location.hash = '#/search?q=' + encodeURIComponent(inp.value.trim()); });
  checkAlertsBadge();
}

function nextEvents() {
  const now = localToday();
  const up = (DB.events || []).filter((e) => e.confirmed !== false && e.start >= now).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 3);
  if (!up.length) return '';
  return `<h2 class="sh">${t('events')}</h2><div class="list">${up.map((e) => `<a class="row" href="${esc(e.url || '#/events')}" target="_blank" rel="noopener"><span class="kind">${new Date(e.start + 'T00:00:00').toLocaleDateString(lang(), { day: 'numeric', month: 'short' })}</span><span><b>${esc(e.name)}</b><small>${esc([e.city, e.country].filter(Boolean).join(', '))}</small></span></a>`).join('')}<a class="row pm" href="#/events">${icon('grid')}<span><b>${t('events')} →</b></span></a></div>`;
}

function liveResults(q) {
  const r = searchIndex(INDEX, q, 8);
  return `<div class="list">${r.map(docRow).join('')}<a class="row pm" href="#/literature/search?q=${encodeURIComponent(q)}">${icon('paper')}<span><b>${esc(t('searchPubmedFor', { q }))}</b></span></a></div>`;
}

function docRow(d) {
  const kindLabel = d.kind === 'score' ? (KIND[(byId.score[d.id] || {}).kind] || 'Score') : d.kind === 'guideline' ? t('guidelines') : d.kind === 'event' ? t('events').split(' ')[0] : t('tools');
  const sub = d.kind === 'score' ? catLabel((byId.score[d.id] || {}).category) : d.kind === 'guideline' ? `${esc(byId.guideline[d.id].org)} · ${byId.guideline[d.id].year}` : esc(d.text);
  return `<a class="row" href="${esc(d.url)}" ${/^https?:/.test(d.url) ? 'target="_blank" rel="noopener"' : ''}><span class="kind k-${d.kind}">${esc(kindLabel)}</span><span><b>${esc(d.title)}</b><small>${sub}</small></span></a>`;
}

function resolveRef(ref) {
  const [k, id] = ref.split(':');
  if (k === 'score' && byId.score[id]) { const s = byId.score[id]; return { kind: 'score', id, title: s.name, sub: catLabel(s.category), url: '#/score/' + id }; }
  if (k === 'guideline' && byId.guideline[id]) { const g = byId.guideline[id]; return { kind: 'guideline', id, title: g.title, sub: g.org + ' · ' + g.year, url: '#/guideline/' + id }; }
  if (k === 'article') { const a = store.savedArticles()[id]; if (a) return { kind: 'article', id, title: a.title, sub: pm.citation(a, 'short'), url: pm.pubmedUrl(id), ext: true }; }
  return null;
}
const refRow = (r) => `<a class="row" href="${esc(r.url)}" ${r.ext ? 'target="_blank" rel="noopener"' : ''}><span class="kind k-${r.kind}">${r.kind === 'score' ? 'Score' : r.kind === 'guideline' ? t('guidelines') : 'PubMed'}</span><span><b>${esc(r.title)}</b><small>${esc(r.sub)}</small></span></a>`;

// ---------- Search ----------
function viewSearch({ q }) {
  const qs = q.get('q') || '';
  const res = searchIndex(INDEX, qs, 100);
  view().innerHTML = header(t('search'), { back: true }) + `
    <form class="bigsearch" id="sf" role="search"><span>${icon('search')}</span><input type="search" name="q" value="${esc(qs)}" aria-label="${t('search')}"></form>
    <p class="meta">${t('results', { n: res.length })}</p>
    <div class="list">${res.map(docRow).join('') || `<p class="empty">${t('noResults')}</p>`}
      <a class="row pm" href="#/literature/search?q=${encodeURIComponent(qs)}">${icon('paper')}<span><b>${esc(t('searchPubmedFor', { q: qs }))}</b></span></a></div>`;
  document.getElementById('sf').addEventListener('submit', (e) => { e.preventDefault(); location.hash = '#/search?q=' + encodeURIComponent(e.target.q.value.trim()); });
}

// ---------- Scores ----------
function viewScores({ q }) {
  const mode = q.get('m') === 'saved' ? 'saved' : 'all';
  const counts = {}; DB.scores.forEach((s) => (counts[s.category] = (counts[s.category] || 0) + 1));
  const cats = CATEGORIES.filter((c) => counts[c.id]);
  view().innerHTML = header(t('scores')) + `
    <div class="toolbar"><div class="seg" role="tablist">
      <a role="tab" href="#/scores" aria-selected="${mode === 'all'}">${t('all')}</a><a role="tab" href="#/scores?m=saved" aria-selected="${mode === 'saved'}">${t('saved')}</a></div>
      <input type="search" id="sq" placeholder="${t('search')}…" aria-label="${t('search')}"></div>
    <p class="meta">${t('scoresCount', { n: DB.scores.length })}</p>
    <div id="sbody"></div>`;
  const body = document.getElementById('sbody');
  const inp = document.getElementById('sq');
  function draw() {
    const term = inp.value.trim();
    if (term) {
      const r = searchIndex(INDEX, term, 200).filter((d) => d.kind === 'score' && (mode === 'all' || store.isFav('score:' + d.id)));
      body.innerHTML = `<div class="list">${r.map((d) => scoreRow(byId.score[d.id])).join('') || `<p class="empty">${t('noResults')}</p>`}</div>`;
    } else if (mode === 'saved') {
      const f = store.favs().filter((x) => x.startsWith('score:')).map((x) => byId.score[x.slice(6)]).filter(Boolean);
      body.innerHTML = f.length ? `<div class="list">${f.map(scoreRow).join('')}</div>` : `<p class="empty">${t('nothingSaved')}</p>`;
    } else {
      body.innerHTML = `<div class="cats">${cats.map((c) => `<a class="cat" href="#/cat/${c.id}" style="--h:${c.hue}"><span class="cdot"></span><b>${esc(c[lang()] || c.en)}</b><small>${counts[c.id]} ${t('scores').toLowerCase()}</small></a>`).join('')}</div>`;
    }
  }
  inp.addEventListener('input', draw); draw();
}

const scoreRow = (s) => `<a class="row" href="#/score/${s.id}"><span class="kind k-score">${esc(s.abbr || KIND[s.kind] || '')}</span><span><b>${esc(s.name)}</b><small>${esc(KIND[s.kind] || '')} · ${esc(catLabel(s.category))}</small></span></a>`;

function viewCategory({ args }) {
  const c = args[0];
  const list = DB.scores.filter((s) => s.category === c).sort((a, b) => a.name.localeCompare(b.name));
  view().innerHTML = header(catLabel(c), { back: true }) + `<div class="list">${list.map(scoreRow).join('')}</div>`;
}

function viewScore({ args }) {
  const s = byId.score[args[0]];
  if (!s) { view().innerHTML = header('—', { back: true }) + `<p class="empty">${t('noResults')}</p>`; return; }
  store.touch('score:' + s.id);
  const rv = s.review || {};
  view().innerHTML = header(s.abbr || s.name, { back: true, actions: starBtn('score:' + s.id) }) + `
    <article class="entry">
      <p class="eyebrow">${esc(KIND[s.kind] || '')} · <a href="#/cat/${s.category}">${esc(catLabel(s.category))}</a></p>
      <h2>${esc(s.name)}</h2>
      <p class="lede">${esc(s.summary || '')}</p>
      <div id="calc" class="calc"></div>
      <div id="res" class="resbar" role="status" aria-live="polite" hidden></div>
      ${s.interpretation && s.interpretation.length ? `<h3>${t('interpretation')}</h3><table class="bands"><tbody>${s.interpretation.map((b) => `<tr><td class="num">${esc(b.min ?? '')}${b.max != null && b.max !== b.min ? '–' + esc(b.max) : b.min == null && b.max != null ? '≤' + esc(b.max) : ''}</td><td><b>${esc(b.label)}</b>${b.detail ? `<br><span>${esc(b.detail)}</span>` : ''}</td></tr>`).join('')}</tbody></table>` : ''}
      ${s.notes ? `<h3>${t('notes')}</h3><p>${esc(s.notes)}</p>` : ''}
      ${evidenceBlock(s.evidence)}
      ${refs(s.references)}
      ${relatedFor(s)}
      <p class="review ${rv.status === 'reviewed' ? 'ok' : ''}">${rv.status === 'reviewed' ? t('reviewed') : t('draft')}${rv.flags && rv.flags.length ? `<br><b>${t('flags')}:</b> ${rv.flags.map(esc).join(' · ')}` : ''}</p>
      <p class="actions"><a class="btn" href="#/literature/search?q=${encodeURIComponent('"' + (s.name) + '"')}">${icon('paper')} PubMed: ${esc(s.abbr || s.name)}</a>${s.type !== 'reference' ? `<a class="btn" href="#/validate/new/${s.id}">${icon('flask')} ${vt('validateThis')}</a>` : ''}</p>
      <p class="disclaimer">${t('disclaimer')}</p>
    </article>`;
  const res = document.getElementById('res');
  renderCalc(s, document.getElementById('calc'), (r) => {
    if (!r) { res.hidden = true; return; }
    res.hidden = false;
    if (r.missing || r.error) { res.innerHTML = `<span class="muted">${r.error ? esc(r.error) : t('missing')}</span>`; return; }
    res.innerHTML = `<div class="rv"><small>${s.type === 'select' ? t('result') : t('total')}</small><b>${esc(r.value)}${r.unit ? ` <small>${esc(r.unit)}</small>` : ''}</b></div>
      <div class="rb">${r.partial ? `<span class="muted">${t('missing')}</span>` : r.band ? `<b>${esc(r.band.label)}</b>${r.band.detail ? `<span>${esc(r.band.detail)}</span>` : ''}` : ''}</div>
      <button class="iconbtn" id="cp" aria-label="${t('copy')}">${icon('copy')}</button>`;
    document.getElementById('cp').onclick = async () => { if (await copyText(r.text)) toast(t('copied')); };
  });
}

// "Validated where?": derivation cohort, external validations and an overall level.
function evidenceBlock(ev) {
  if (!ev) return '';
  const cite = (r) => `${esc(r.citation || '')}${r.pmid ? ` <a href="${pm.pubmedUrl(r.pmid)}" target="_blank" rel="noopener">PMID ${esc(r.pmid)}</a>` : ''}`;
  const facts = (r) => [r.n ? 'n = ' + Number(r.n).toLocaleString() : '', r.setting, r.outcome, r.performance, r.design].filter(Boolean).map(esc).join(' · ');
  return `<h3>${t('evidence')}</h3><div class="evidence">
    <p><span class="lvl lvl-${esc(ev.level)}">${esc(t('lvl_' + ev.level))}</span> ${esc(ev.summary || '')}</p>
    ${ev.derivation ? `<p class="evrow"><b>${t('derivation')}</b><span>${facts(ev.derivation)}</span><small>${cite(ev.derivation)}</small></p>` : ''}
    ${(ev.validations || []).map((v) => `<p class="evrow"><b>${t('validation')}</b><span>${facts(v)}</span><small>${cite(v)}</small></p>`).join('')}
  </div>`;
}

// Guidelines in the same category, and other scores sharing tags.
function relatedFor(s) {
  const gl = DB.guidelines.filter((g) => g.category === s.category && g.status === 'current').slice(0, 4);
  const tags = new Set(s.tags || []);
  const sc = DB.scores.filter((x) => x.id !== s.id && x.category === s.category && (x.tags || []).some((t) => tags.has(t))).slice(0, 5);
  if (!gl.length && !sc.length) return '';
  return `${gl.length ? `<h3>${t('guidelines')}</h3><div class="list">${gl.map(glRow).join('')}</div>` : ''}${sc.length ? `<h3>${t('relatedScores')}</h3><div class="list">${sc.map(scoreRow).join('')}</div>` : ''}`;
}

// Editorial queue: everything still in draft, with what needs checking. For the editorial board.
function viewEditorial({ q }) {
  const only = q.get('f') === 'flagged';
  const items = [
    ...DB.scores.map((s) => ({ kind: 'score', id: s.id, title: s.name, cat: s.category, review: s.review || {}, url: '#/score/' + s.id, refs: (s.references || []).length })),
    ...DB.guidelines.map((g) => ({ kind: 'guideline', id: g.id, title: g.title, cat: g.category, review: g.review || {}, url: '#/guideline/' + g.id, refs: g.pmid || g.url ? 1 : 0 })),
  ].filter((x) => x.review.status !== 'reviewed' && (!only || (x.review.flags || []).length));
  const nFlag = items.filter((x) => (x.review.flags || []).length).length;
  view().innerHTML = header(t('editorial'), { back: true }) + `
    <p class="lede">${t('editorialIntro')}</p>
    <div class="kpis"><div><small>${t('draft').split('·')[0]}</small><b>${items.length}</b></div><div><small>${t('flags')}</small><b>${nFlag}</b></div>
      <div><small>PMID ✓</small><b>${items.filter((x) => x.review.pmidVerified).length}</b></div></div>
    <div class="chips"><a href="#/editorial" aria-pressed="${!only}">${t('all')}</a><a href="#/editorial?f=flagged" aria-pressed="${only}">${t('flags')}</a></div>
    <p class="actions"><button class="btn" id="edcsv">CSV</button></p>
    <div class="list">${items.map((x) => `<a class="row" href="${x.url}"><span class="kind ${(x.review.flags || []).length ? 'k-alert' : ''}">${(x.review.flags || []).length || '✓'}</span><span><b>${esc(x.title)}</b><small>${esc(catLabel(x.cat))}${x.review.pmidVerified ? ' · PMID ✓' : ' · PMID ?'}${(x.review.flags || []).length ? ' · ' + esc(x.review.flags[0]).slice(0, 140) : ''}</small></span></a>`).join('')}</div>`;
  document.getElementById('edcsv').onclick = () => {
    const qv = (v) => {
      const value = String(v ?? '');
      const safe = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const rows = items.map((x) => {
      const refs = x.kind === 'score'
        ? byId.score[x.id].references || []
        : [byId.guideline[x.id]].filter(Boolean).map((g) => ({
          citation: `${g.org} (${g.year}). ${g.title}`,
          pmid: g.pmid,
          doi: g.doi,
          url: g.url,
        }));
      const referenceText = refs.map((r) => [
        r.citation,
        r.pmid ? `PMID ${r.pmid}` : '',
        r.doi ? `DOI ${r.doi}` : '',
        r.url || '',
      ].filter(Boolean).join(' · ')).join(' | ');
      return [
        x.kind, x.id, x.title, x.cat, x.review.status,
        x.review.pmidVerified ? 'yes' : 'no',
        (x.review.flags || []).join(' | '), referenceText,
        x.review.reviewer, x.review.reviewedAt, x.review.decision, x.review.notes,
      ].map(qv).join(',');
    });
    download('editorial-queue.csv', [
      'kind,id,title,category,status,pmid_verified,flags,references,reviewer,reviewed_at,decision,notes',
      ...rows,
    ].join('\n'), 'text/csv');
  };
}

// Congress and course calendar.
function viewEvents({ q }) {
  const topic = q.get('t') || '';
  const now = localToday();
  const tba = (e) => !e.end && /-01-01$/.test(e.start) && e.confirmed === false;
  const all = (DB.events || []).filter((e) => (tba(e) ? e.start.slice(0, 4) >= now.slice(0, 4) : (e.end || e.start) >= now) && (!topic || (e.topics || []).includes(topic)));
  const dated = all.filter((e) => !tba(e)).sort((a, b) => a.start.localeCompare(b.start));
  const undated = all.filter(tba).sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
  const topics = [...new Set((DB.events || []).flatMap((e) => e.topics || []))].sort();
  const fmt = (d) => { try { return new Date(d + 'T00:00:00').toLocaleDateString(lang(), { day: 'numeric', month: 'short', year: 'numeric' }); } catch { return d; } };
  const where = (e) => esc([e.city, e.country].filter(Boolean).join(', '));
  const row = (e, when) => `<a class="row ev" href="${esc(e.url || '#/events')}" ${e.url ? 'target="_blank" rel="noopener"' : ''}><span class="kind">${esc(e.type || '')}</span><span><b>${esc(e.name)}</b><small>${when}${where(e) ? ' · ' + where(e) : ''}${e.abstractDeadline && e.abstractDeadline >= now ? ' · abstracts ' + fmt(e.abstractDeadline) : ''}</small></span></a>`;
  let month = '';
  view().innerHTML = header(t('events'), { back: true }) + `
    <div class="chips"><a href="#/events" aria-pressed="${!topic}">${t('all')}</a>${topics.map((x) => `<a href="#/events?t=${encodeURIComponent(x)}" aria-pressed="${topic === x}">${esc(x === 'general' ? t('generalTopic') : catLabel(x))}</a>`).join('')}</div>
    ${dated.map((e) => {
      const m = e.start.slice(0, 7); let head = '';
      if (m !== month) { month = m; head = `<h2 class="sh">${new Date(m + '-01T00:00:00').toLocaleDateString(lang(), { month: 'long', year: 'numeric' })}</h2>`; }
      return head + row(e, `${e.confirmed === false ? '≈ ' : ''}${fmt(e.start)}${e.end && e.end !== e.start ? ' – ' + fmt(e.end) : ''}`);
    }).join('')}
    ${undated.length ? `<h2 class="sh">${t('tba')}</h2>${undated.map((e) => row(e, e.start.slice(0, 4) + ' · ' + t('tba').toLowerCase())).join('')}` : ''}
    ${!all.length ? `<p class="empty">${t('noResults')}</p>` : `<p class="actions"><button class="btn" id="ics">${t('addCalendar')} (.ics)</button></p>`}
    <p class="disclaimer">${t('eventsNote')}</p>`;
  const btn = document.getElementById('ics');
  if (btn) btn.onclick = () => download('neurosurg-congresses.ics', ics(dated), 'text/calendar');
}

// iCalendar export (all-day events; DTEND is exclusive, so add one day).
function ics(events) {
  const d = (s) => s.replace(/-/g, '');
  const next = (s) => { const x = new Date(s + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10).replace(/-/g, ''); };
  const escI = (s) => String(s || '').replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Neurosurg//Congresses//EN', 'CALSCALE:GREGORIAN',
    ...events.flatMap((e) => ['BEGIN:VEVENT', `UID:${e.id}@neurosurg`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d(e.start)}`, `DTEND;VALUE=DATE:${next(e.end || e.start)}`,
      `SUMMARY:${escI((e.confirmed === false ? '(provisional) ' : '') + e.name)}`, `LOCATION:${escI([e.city, e.country].filter(Boolean).join(', '))}`, e.url ? `URL:${e.url}` : '', 'END:VEVENT'].filter(Boolean)),
    'END:VCALENDAR'].join('\r\n');
}

function refs(list) {
  if (!list || !list.length) return '';
  return `<h3>${t('references')}</h3><ol class="refs">${list.map((r) => `<li>${esc(r.citation)}${r.pmid ? ` <a href="${pm.pubmedUrl(r.pmid)}" target="_blank" rel="noopener">PMID ${esc(r.pmid)}</a>` : ''}${r.doi ? ` · <a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">DOI</a>` : ''}</li>`).join('')}</ol>`;
}

// ---------- Guidelines ----------
function viewGuidelines({ q }) {
  const cat = q.get('c') || '';
  const cats = CATEGORIES.filter((c) => DB.guidelines.some((g) => g.category === c.id));
  view().innerHTML = header(t('guidelines')) + `
    <div class="toolbar"><input type="search" id="gq" placeholder="${t('search')}…" aria-label="${t('search')}"></div>
    <div class="chips"><a href="#/guidelines" aria-pressed="${!cat}">${t('all')}</a>${cats.map((c) => `<a href="#/guidelines?c=${c.id}" aria-pressed="${cat === c.id}">${esc(c[lang()] || c.en)}</a>`).join('')}</div>
    <div id="gbody"></div><p class="disclaimer">${t('disclaimer')}</p>`;
  const inp = document.getElementById('gq'), body = document.getElementById('gbody');
  function draw() {
    let list = DB.guidelines.filter((g) => !cat || g.category === cat);
    const term = inp.value.trim();
    if (term) { const ids = new Set(searchIndex(INDEX, term, 300).filter((d) => d.kind === 'guideline').map((d) => d.id)); list = list.filter((g) => ids.has(g.id)); }
    list.sort((a, b) => (a.status === 'current' ? 0 : 1) - (b.status === 'current' ? 0 : 1) || b.year - a.year);
    body.innerHTML = `<p class="meta">${t('guidelinesCount', { n: list.length })}</p><div class="list">${list.map(glRow).join('') || `<p class="empty">${t('noResults')}</p>`}</div>`;
  }
  inp.addEventListener('input', draw); draw();
}
const glRow = (g) => `<a class="row" href="#/guideline/${g.id}"><span class="kind k-guideline">${esc(g.year)}</span><span><b>${esc(g.title)}</b><small>${esc(g.org)} · ${esc(g.region || '')} · ${esc(catLabel(g.category))}${g.status !== 'current' ? ' · ' + t('superseded') : ''}</small></span></a>`;

function viewGuideline({ args }) {
  const g = byId.guideline[args[0]];
  if (!g) { view().innerHTML = header('—', { back: true }); return; }
  store.touch('guideline:' + g.id);
  const sup = g.supersededBy && byId.guideline[g.supersededBy];
  view().innerHTML = header(g.org, { back: true, actions: starBtn('guideline:' + g.id) }) + `
    <article class="entry">
      <p class="eyebrow">${esc(g.org)} · ${esc(g.year)} · ${esc(g.region || '')} · <a href="#/guidelines?c=${g.category}">${esc(catLabel(g.category))}</a></p>
      <h2>${esc(g.title)}</h2>
      <p class="status ${g.status === 'current' ? 'current' : 'superseded'}">${g.status === 'current' ? t('current') : t('superseded')}${sup ? ` → <a href="#/guideline/${sup.id}">${esc(sup.title)} (${esc(sup.year)})</a>` : ''}</p>
      <p class="lede">${esc(g.summary || '')}</p>
      ${g.keyPoints && g.keyPoints.length ? `<h3>${t('keyPoints')}</h3><ul class="kp">${g.keyPoints.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>` : ''}
      <p class="actions">${g.url ? `<a class="btn fill" href="${esc(g.url)}" target="_blank" rel="noopener">${t('officialSource')} ${icon('ext')}</a>` : ''}
      ${g.pmid ? `<a class="btn" href="${pm.pubmedUrl(g.pmid)}" target="_blank" rel="noopener">PMID ${esc(g.pmid)}</a>` : ''}
      ${g.doi ? `<a class="btn" href="https://doi.org/${esc(g.doi)}" target="_blank" rel="noopener">DOI</a>` : ''}</p>
      ${(g.topics || []).length ? `<div class="chips static">${g.topics.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      <p class="review">${g.review && g.review.status === 'reviewed' ? t('reviewed') : t('draft')}${g.review && g.review.flags && g.review.flags.length ? `<br><b>${t('flags')}:</b> ${g.review.flags.map(esc).join(' · ')}` : ''}</p>
      <p class="disclaimer">${t('disclaimer')}</p>
    </article>`;
}

// ---------- Literature ----------
const LIT_TABS = [['feed', 'feed'], ['search', 'pubmed'], ['saved', 'savedArticles'], ['trials', 'trials']];

function viewLiterature(r) {
  const tab = r.args[0] || 'feed';
  view().innerHTML = header(t('literature')) + `
    <nav class="tabs" role="tablist">${LIT_TABS.map(([id, k]) => `<a role="tab" href="#/literature/${id}" aria-selected="${tab === id}">${t(k)}</a>`).join('')}</nav>
    <div id="lit"></div>`;
  const root = document.getElementById('lit');
  ({ feed: litFeed, search: litSearch, saved: litSaved, trials: litTrials }[tab] || litFeed)(root, r.q);
}

const DEFAULT_PREFS = { topics: ['tbi', 'sah', 'glioma', 'spine-deg'], journals: [], types: [], days: 30 };
const prefs = () => ({ ...DEFAULT_PREFS, ...store.get('feedPrefs', {}) });

function litFeed(root) {
  const p = prefs();
  root.innerHTML = `<p class="meta">${t('feedIntro')}</p>
    <details class="prefs"><summary>${t('editTopics')} · ${p.topics.length} ${t('topics').toLowerCase()}${p.journals.length ? ' · ' + p.journals.length + ' ' + t('journals').toLowerCase() : ''} · ${t('days', { n: p.days })}</summary>
      <div class="prefbody">
        <h3>${t('topics')}</h3><div class="chips" id="pt">${pm.TOPICS.map((x) => `<button type="button" data-v="${x.id}" aria-pressed="${p.topics.includes(x.id)}">${esc(x.label)}</button>`).join('')}</div>
        <h3>${t('journals')}</h3><div class="chips" id="pj">${pm.JOURNALS.map((x) => `<button type="button" data-v="${esc(x)}" aria-pressed="${p.journals.includes(x)}">${esc(x)}</button>`).join('')}</div>
        <h3>${t('types')}</h3><div class="chips" id="py">${pm.TYPES.map((x) => `<button type="button" data-v="${x.id}" aria-pressed="${p.types.includes(x.id)}">${esc(x.label)}</button>`).join('')}</div>
        <h3>${t('period')}</h3><div class="chips" id="pd">${[7, 30, 90, 365].map((d) => `<button type="button" data-v="${d}" aria-pressed="${p.days === d}">${t('days', { n: d })}</button>`).join('')}</div>
        <p><button class="btn fill" id="papply">${t('apply')}</button></p>
      </div></details>
    <div id="alerts"></div>
    <div id="feed" class="articles"></div>`;
  const toggle = (id, single) => root.querySelector(id).addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (single) root.querySelectorAll(id + ' button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', single ? 'true' : String(b.getAttribute('aria-pressed') !== 'true'));
  });
  toggle('#pt'); toggle('#pj'); toggle('#py'); toggle('#pd', true);
  const vals = (id) => [...root.querySelectorAll(id + ' button[aria-pressed="true"]')].map((b) => b.dataset.v);
  root.querySelector('#papply').onclick = () => {
    store.set('feedPrefs', { topics: vals('#pt'), journals: vals('#pj'), types: vals('#py'), days: +(vals('#pd')[0] || 30) });
    litFeed(root);
  };
  renderAlerts(root.querySelector('#alerts'));
  const term = pm.buildQuery(p);
  if (!term) { root.querySelector('#feed').innerHTML = `<p class="empty">${t('editTopics')}</p>`; return; }
  const seen = new Set(store.get('seen', []));
  const lastVisit = store.get('feedVisit', 0);
  runList(root.querySelector('#feed'), term, { sort: 'pub_date', reldate: p.days, datetype: 'edat' }, (a) => !seen.has(a.pmid) && lastVisit > 0, (shown) => {
    const all = [...new Set([...shown.map((a) => a.pmid), ...seen])].slice(0, 3000);
    store.set('seen', all);
  });
  store.set('feedVisit', Date.now());
}

function renderAlerts(el) {
  const alerts = store.alerts() || [];
  if (!alerts.length) { el.innerHTML = ''; return; }
  el.innerHTML = `<h3>${t('alertsTitle')}</h3><div class="list">${alerts.map((a, i) => `<div class="row alert"><span class="kind k-alert" id="ac${i}">…</span><span><b>${esc(a.name)}</b><small>${esc(a.term)}</small></span><span class="ra"><a class="btn quiet" href="#/literature/search?q=${encodeURIComponent(a.term)}&since=${a.checked}" data-alert="${i}">${t('open')}</a><button class="btn quiet" data-del="${i}">${t('removeAlert')}</button></span></div>`).join('')}</div>`;
  el.onclick = (e) => {
    const d = e.target.closest('[data-del]'); if (d) { const a = store.alerts(); a.splice(+d.dataset.del, 1); store.setAlerts(a); renderAlerts(el); return; }
    const o = e.target.closest('[data-alert]'); if (o) { const a = store.alerts(); a[+o.dataset.alert].checked = ymd(new Date()); store.setAlerts(a); }
  };
  alerts.forEach(async (a, i) => {
    try { const r = await pm.search(a.term, { retmax: 0, mindate: a.checked, datetype: 'edat' }); const s = el.querySelector('#ac' + i); if (s) s.textContent = t('newCount', { n: r.count }); }
    catch { const s = el.querySelector('#ac' + i); if (s) s.textContent = '—'; }
  });
}

async function checkAlertsBadge() {
  const el = document.getElementById('feedcount'); const alerts = store.alerts() || [];
  if (!el || !alerts.length || !navigator.onLine) return;
  let n = 0;
  for (const a of alerts) { try { n += (await pm.search(a.term, { retmax: 0, mindate: a.checked, datetype: 'edat' })).count; } catch { /* offline */ } }
  if (n) el.textContent = t('newCount', { n }) + ' · ' + t('alertsTitle').toLowerCase();
}

const ymd = (d) => `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;

function litSearch(root, q) {
  const qs = q.get('q') || '';
  const since = q.get('since') || '';
  root.innerHTML = `
    <form id="pf" class="pform" role="search">
      <div class="bigsearch"><span>${icon('search')}</span><input type="search" name="q" value="${esc(qs)}" placeholder="e.g. chronic subdural hematoma middle meningeal artery" aria-label="PubMed"></div>
      <details ${q.get('adv') ? 'open' : ''}><summary>${t('builder')}</summary>
        <div class="grid2">
          <label class="field"><span>${t('types')}</span><select name="type"><option value="">—</option>${pm.TYPES.map((x) => `<option value="${x.id}">${esc(x.label)}</option>`).join('')}</select></label>
          <label class="field"><span>${t('topics')}</span><select name="topic"><option value="">—</option>${pm.TOPICS.map((x) => `<option value="${x.id}">${esc(x.label)}</option>`).join('')}</select></label>
          <label class="field"><span>${t('journals')}</span><select name="journal"><option value="">${t('anyJournal')}</option>${pm.JOURNALS.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label>
          <label class="field"><span>${t('yearFrom')}</span><input type="number" name="y1" min="1900" max="2100" inputmode="numeric"></label>
          <label class="field"><span>${t('yearTo')}</span><input type="number" name="y2" min="1900" max="2100" inputmode="numeric"></label>
          <label class="field"><span>${t('sort')}</span><select name="sort"><option value="relevance">${t('relevance')}</option><option value="pub_date">${t('newest')}</option></select></label>
        </div></details>
      <p class="actions"><button class="btn fill">${t('search')}</button> <button type="button" class="btn quiet" id="savealert">${icon('bell')} ${t('addAlert')}</button></p>
    </form>
    <p class="meta" id="qtrans"></p>
    <div id="pres" class="articles"></div>`;
  const f = root.querySelector('#pf');
  const term = () => {
    const extra = [];
    if (f.y1.value || f.y2.value) extra.push(`("${f.y1.value || 1800}"[dp] : "${f.y2.value || 3000}"[dp])`);
    return pm.buildQuery({ text: f.q.value, topics: f.topic.value ? [f.topic.value] : [], journals: f.journal.value ? [f.journal.value] : [], types: f.type.value ? [f.type.value] : [], extra: extra.join(' AND ') });
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); go(); });
  root.querySelector('#savealert').onclick = () => {
    const tq = term(); if (!tq) return;
    const a = store.alerts() || []; a.push({ name: f.q.value.trim() || tq.slice(0, 60), term: tq, checked: ymd(new Date()) });
    store.setAlerts(a); toast(t('alertSaved'));
  };
  function go() {
    const tq = term(); if (!tq) return;
    const opts = { sort: f.sort.value };
    if (since) { opts.mindate = since; opts.datetype = 'edat'; }
    runList(root.querySelector('#pres'), tq, opts, () => false, null, (tr) => { root.querySelector('#qtrans').innerHTML = tr ? `${t('showQuery')}: <code>${esc(tr)}</code> · <a href="${pm.pubmedSearchUrl(tq)}" target="_blank" rel="noopener">${t('openPubmed')}</a>` : ''; });
  }
  if (qs) go();
}

// Generic paginated article list.
async function runList(el, term, opts, isNew, onShown, onTranslation) {
  if (!navigator.onLine) { el.innerHTML = `<p class="empty">${t('offline')}</p>`; return; }
  el.innerHTML = '<p class="loading">…</p>';
  let start = 0; const shown = [];
  const more = h('button', { class: 'btn quiet more' }); more.textContent = t('loadMore');
  async function page() {
    try {
      const r = await pm.search(term, { ...opts, retstart: start, retmax: 20 });
      if (start === 0) { el.innerHTML = `<p class="meta">${t('results', { n: r.count.toLocaleString() })}</p>`; onTranslation && onTranslation(r.translation); }
      const list = await pm.summaries(r.ids);
      list.forEach((a) => { el.append(articleCard(a, isNew(a))); shown.push(a); });
      start += r.ids.length;
      more.remove(); if (start < r.count && r.ids.length) el.append(more);
      onShown && onShown(shown);
    } catch (e) { el.insertAdjacentHTML('beforeend', `<p class="err">${esc(t('error', { e: e.message }))}</p>`); }
  }
  more.onclick = async () => { if (more.disabled) return; more.disabled = true; await page(); more.disabled = false; };
  await page();
}

const TYPE_BADGE = { 'Randomized Controlled Trial': 'RCT', 'Meta-Analysis': 'Meta-analysis', 'Systematic Review': 'Systematic review', 'Practice Guideline': 'Guideline', Guideline: 'Guideline', Review: 'Review', 'Clinical Trial': 'Trial', 'Multicenter Study': 'Multicentre', 'Case Reports': 'Case report' };

function articleCard(a, isNew) {
  const el = h('article', { class: 'art' + (isNew ? ' new' : '') });
  const badges = [...new Set(a.types.map((x) => TYPE_BADGE[x]).filter(Boolean))];
  const saved = !!store.savedArticles()[a.pmid];
  el.innerHTML = `
    <div class="art-h"><button class="art-t" aria-expanded="false">${esc(a.title)}</button>
      <button class="iconbtn star" aria-pressed="${saved}" aria-label="${t('saved')}">${icon('star')}</button></div>
    <p class="art-m">${esc(a.authors.slice(0, 3).join(', '))}${a.authors.length > 3 ? ' et al.' : ''} · <i>${esc(a.journal)}</i> · ${esc(a.date)}</p>
    <p class="badges">${isNew ? '<span class="b new">NEW</span>' : ''}${badges.map((b) => `<span class="b">${esc(b)}</span>`).join('')}</p>
    <div class="art-d" hidden></div>`;
  const d = el.querySelector('.art-d'), tbtn = el.querySelector('.art-t');
  tbtn.onclick = async () => {
    const open = tbtn.getAttribute('aria-expanded') === 'true';
    tbtn.setAttribute('aria-expanded', String(!open)); d.hidden = open;
    if (!open && !d.dataset.loaded) {
      d.dataset.loaded = '1'; d.innerHTML = '<p class="loading">…</p>';
      try {
        const x = await pm.details(a.pmid);
        d.innerHTML = `${x.abstract.length ? x.abstract.map((p) => `<p>${p.label ? `<b>${esc(p.label)}.</b> ` : ''}${esc(p.text)}</p>`).join('') : `<p class="muted">${t('noAbstract')}</p>`}
          ${x.mesh.length ? `<p class="chips static">${x.mesh.slice(0, 12).map((m) => `<span>${esc(m)}</span>`).join('')}</p>` : ''}`;
      } catch (e) { d.innerHTML = `<p class="err">${esc(t('error', { e: e.message }))}</p>`; }
      d.insertAdjacentHTML('beforeend', `<p class="actions"><a class="btn" href="${pm.pubmedUrl(a.pmid)}" target="_blank" rel="noopener">${t('openPubmed')}</a>
        ${a.doi ? `<a class="btn" href="https://doi.org/${esc(a.doi)}" target="_blank" rel="noopener">DOI</a>` : ''}
        ${a.pmc ? `<a class="btn" href="https://www.ncbi.nlm.nih.gov/pmc/articles/${esc(a.pmc)}/" target="_blank" rel="noopener">Free full text</a>` : ''}
        <button class="btn quiet" data-cite>${t('citation')}</button><button class="btn quiet" data-rel>${t('related')}</button></p><div class="relbox"></div>`);
      d.querySelector('[data-cite]').onclick = async () => { if (await copyText(pm.citation(a))) toast(t('copied')); };
      d.querySelector('[data-rel]').onclick = async (e) => {
        e.target.disabled = true; const box = d.querySelector('.relbox');
        try { const ids = (await pm.related(a.pmid, 6)).filter((x) => x !== a.pmid).slice(0, 5); (await pm.summaries(ids)).forEach((r) => box.append(articleCard(r, false))); }
        catch (err) { box.innerHTML = `<p class="err">${esc(err.message)}</p>`; }
      };
    }
  };
  el.querySelector('.star').onclick = (e) => {
    const b = e.currentTarget; const on = b.getAttribute('aria-pressed') !== 'true';
    if (on) { store.saveArticle(a); if (!store.isFav('article:' + a.pmid)) store.toggleFav('article:' + a.pmid); }
    else { store.unsaveArticle(a.pmid); if (store.isFav('article:' + a.pmid)) store.toggleFav('article:' + a.pmid); }
    b.setAttribute('aria-pressed', String(on));
  };
  return el;
}

function litSaved(root) {
  const list = Object.values(store.savedArticles()).sort((a, b) => b.savedAt - a.savedAt);
  root.innerHTML = list.length ? `<p class="actions"><button class="btn" id="ris">${t('exportRis')}</button></p><div class="articles" id="sv"></div>` : `<p class="empty">${t('nothingSaved')}</p>`;
  if (!list.length) return;
  const sv = root.querySelector('#sv'); list.forEach((a) => sv.append(articleCard(a, false)));
  root.querySelector('#ris').onclick = () => download('neurosurg-saved.ris', pm.ris(list), 'application/x-research-info-systems');
}

function litTrials(root, q) {
  root.innerHTML = `<p class="meta">${t('trialsIntro')}</p>
    <form id="tf" class="grid2">
      <label class="field"><span>${t('condition')}</span><input type="text" name="cond" value="${esc(q.get('cond') || '')}" placeholder="glioblastoma"></label>
      <label class="field"><span>${t('keyword')}</span><input type="text" name="term" placeholder="surgery"></label>
      <label class="field"><span>${t('country')}</span><input type="text" name="country" placeholder="Italy"></label>
      <label class="field"><span>${t('status')}</span><select name="status">${ct.STATUSES.map((s) => `<option value="${s.id}">${esc(s.label)}</option>`).join('')}</select></label>
      <p class="actions"><button class="btn fill">${t('search')}</button></p>
    </form><div id="tres"></div>`;
  const f = root.querySelector('#tf'), out = root.querySelector('#tres');
  let next = '';
  async function go(append) {
    if (!navigator.onLine) { out.innerHTML = `<p class="empty">${t('offline')}</p>`; return; }
    if (!append) out.innerHTML = '<p class="loading">…</p>';
    try {
      const r = await ct.searchTrials({ cond: f.cond.value.trim(), term: f.term.value.trim(), country: f.country.value.trim(), statuses: [f.status.value], pageToken: append ? next : '' });
      next = r.next;
      const html = r.studies.map((s) => `<a class="row" href="${esc(ct.trialUrl(s.nct))}" target="_blank" rel="noopener"><span class="kind k-trial">${esc(s.nct)}</span><span><b>${esc(s.title)}</b><small>${esc(s.status.replace(/_/g, ' ').toLowerCase())}${s.phases.length ? ' · ' + esc(s.phases.join('/')) : ''} · ${esc(s.sponsor)}${s.countries.length ? ' · ' + esc(s.countries.slice(0, 4).join(', ')) : ''}</small></span></a>`).join('');
      if (!append) out.innerHTML = `<p class="meta">${r.total != null ? t('results', { n: r.total }) : ''}</p><div class="list" id="tl"></div>`;
      out.querySelector('#tl').insertAdjacentHTML('beforeend', html);
      out.querySelector('.more')?.remove();
      if (next) { const m = h('button', { class: 'btn quiet more' }); m.textContent = t('loadMore'); m.onclick = () => go(true); out.append(m); }
    } catch (e) { out.innerHTML = `<p class="err">${esc(t('error', { e: e.message }))}</p>`; }
  }
  f.addEventListener('submit', (e) => { e.preventDefault(); go(false); });
  if (q.get('cond')) go(false);
}

// ---------- Tools & settings ----------
function viewTools() {
  view().innerHTML = header(t('tools'), { actions: `<a class="iconbtn" href="#/settings" aria-label="${t('settings')}">${icon('gear')}</a>` }) + `
    <div class="tools">${TOOLS().map((x) => `<a class="tool" href="${x.url}" ${x.ext ? 'target="_blank" rel="noopener"' : ''}><b>${esc(x.title)}</b><span>${esc(x.desc)}</span><em>${t('open')} ${x.ext ? icon('ext') : ''}</em></a>`).join('')}
      <a class="tool" href="#/validate"><b>${t('validate')}</b><span>${t('validateDesc')}</span><em>${t('open')}</em></a>
      <a class="tool" href="#/events"><b>${t('events')}</b><span>${t('eventsDesc')}</span><em>${t('open')}</em></a>
      <a class="tool" href="#/editorial"><b>${t('editorial')}</b><span>${t('editorialDesc')}</span><em>${t('open')}</em></a></div>
    <p class="disclaimer">${t('disclaimer')}</p>`;
}

function viewSettings() {
  const l = store.get('lang', ''), th = store.get('theme', '');
  view().innerHTML = header(t('settings'), { back: true }) + `
    <div class="card"><h3>${t('language')}</h3><div class="seg" id="sl">${[['', t('auto')], ['it', 'Italiano'], ['en', 'English']].map(([v, n]) => `<button data-v="${v}" aria-pressed="${l === v}">${n}</button>`).join('')}</div>
    <h3>${t('theme')}</h3><div class="seg" id="st">${[['', t('auto')], ['light', t('light')], ['dark', t('dark')]].map(([v, n]) => `<button data-v="${v}" aria-pressed="${th === v}">${n}</button>`).join('')}</div>
    <p class="meta">Content build: ${esc(DB.built || '—')} · ${DB.scores.length} scores · ${DB.guidelines.length} guidelines</p></div>`;
  document.getElementById('sl').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; store.set('lang', b.dataset.v || null); if (!b.dataset.v) try { localStorage.removeItem('nsp:lang'); } catch { /* */ } route(); };
  document.getElementById('st').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; store.set('theme', b.dataset.v); applyTheme(); route(); };
}

function applyTheme() { const th = store.get('theme', ''); if (th) document.documentElement.dataset.theme = th; else delete document.documentElement.dataset.theme; }

// ---------- Boot ----------
applyTheme();
await loadContent();
window.addEventListener('hashchange', route);
route();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
