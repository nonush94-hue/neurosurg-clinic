// Validates every content file against the schema and writes platform/data/content.json.
// Usage: node platform/tools/build-content.mjs   (exit code 1 on errors)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { parse, variables, evaluate } from '../js/expr.js';

const root = process.env.DATA_DIR || join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const CATS = ['trauma', 'critical', 'outcome', 'vascular', 'oncology', 'skullbase', 'spine', 'spinetrauma', 'spineonc', 'deformity', 'hydrocephalus', 'pediatric', 'functional', 'epilepsy', 'peripheral', 'imaging'];
const KINDS = ['score', 'classification', 'grading', 'scale', 'criteria', 'formula'];
const TYPES = ['sum', 'select', 'formula', 'reference'];
const REVIEW_DECISIONS = ['approved', 'changes-requested', 'unable-to-verify'];
const errors = [], warnings = [];
const err = (id, m) => errors.push(`${id}: ${m}`);
const warn = (id, m) => warnings.push(`${id}: ${m}`);
const validateReview = (item, id) => {
  if (!item.review) item.review = { status: 'draft', pmidVerified: false, flags: [] };
  const review = item.review;
  if (!['draft', 'reviewed'].includes(review.status)) err(id, 'review.status must be draft or reviewed');
  if (review.decision != null && !REVIEW_DECISIONS.includes(review.decision)) err(id, 'invalid review.decision');
  const hasRecord = review.reviewer != null || review.reviewedAt != null || review.decision != null;
  if (hasRecord) {
    if (typeof review.reviewer !== 'string' || !review.reviewer.trim()) err(id, 'review.reviewer is required for a review decision');
    if (typeof review.reviewedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(review.reviewedAt) ||
      Number.isNaN(Date.parse(review.reviewedAt)) || new Date(`${review.reviewedAt}T00:00:00Z`).toISOString().slice(0, 10) !== review.reviewedAt) {
      err(id, 'review.reviewedAt must be a valid YYYY-MM-DD date');
    }
    if (!review.decision) err(id, 'review.decision is required with reviewer and reviewedAt');
  }
  if (review.status === 'reviewed' && review.decision !== 'approved') err(id, 'reviewed entries require an approved decision');
  if (review.decision === 'approved' && review.status !== 'reviewed') err(id, 'approved entries must have review.status reviewed');
  if (review.notes != null && typeof review.notes !== 'string') err(id, 'review.notes must be a string');
};

const scores = [];
const dir = join(root, 'scores');
for (const f of (existsSync(dir) ? readdirSync(dir) : []).filter((x) => x.endsWith('.json')).sort()) {
  let arr;
  try { arr = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch (e) { err(f, 'invalid JSON: ' + e.message); continue; }
  if (!Array.isArray(arr)) { err(f, 'not an array'); continue; }
  arr.forEach((s) => scores.push({ ...s, _file: f }));
}

// Classifications whose classes are categories, not an ordered scale: Validate must not compute an AUC on them.
const NOMINAL = new Set(['ramsay', 'burchiel-facial-pain', 'denis-three-column', 'wiltse-spondylolisthesis', 'castellvi', 'enneking', 'nakaguchi',
  'chiari-malformation-types', 'roussouly', 'spinal-lipoma-pang', 'modic', 'zabramski', 'craniosynostosis-types', 'split-cord-malformation-pang',
  'dandy-walker-spectrum', 'allen-ferguson', 'ao-spine-thoracolumbar', 'ao-spine-subaxial-cervical', 'ao-spine-upper-cervical', 'ao-spine-sacral',
  'lenke-ais', 'srs-schwab', 'ilae-2017-seizure-types', 'msu-disc-herniation', 'anderson-dalonzo', 'grauer-odontoid', 'effendi', 'gehweiler-atlas',
  'traynelis-aod', 'dickman-tal', 'anderson-montesano', 'barrow-ccf', 'fardon-disc-nomenclature', 'who-cns5-2021', 'kassam-craniopharyngioma',
  'al-mefty-clinoidal', 'samii-jugular-foramen-schwannoma', 'samii-trigeminal-schwannoma', 'berger-sanai-insular', 'fisch-paraganglioma',
  'glasscock-jackson', 'shamblin-carotid-body', 'narakas-classification', 'levine-edwards', 'boston-criteria-2', 'inph-international-criteria',
  'inph-japanese-criteria', 'pecarn-head-under-2', 'pecarn-head-2-and-over', 'ilae-surgical-outcome', 'engel-outcome']);

const seen = new Map();
for (const s of scores) {
  const id = s.id || '(no id)';
  if (!/^[a-z0-9-]+$/.test(s.id || '')) err(id, 'bad id');
  if (seen.has(s.id)) err(id, `duplicate id (also in ${seen.get(s.id)})`); else seen.set(s.id, s._file);
  if (!s.name) err(id, 'missing name');
  if (!CATS.includes(s.category)) err(id, 'unknown category ' + s.category);
  if (!KINDS.includes(s.kind)) warn(id, 'unknown kind ' + s.kind);
  if (!TYPES.includes(s.type)) err(id, 'unknown type ' + s.type);
  if (!s.summary) warn(id, 'missing summary');
  if (!(s.references || []).length) warn(id, 'no references');
  if (s.type === 'sum') {
    if (!(s.items || []).length) err(id, 'sum without items');
    (s.items || []).forEach((it, i) => {
      if (!it.label) err(id, `item ${i} without label`);
      if (it.check) { if (typeof it.points !== 'number') err(id, `check item ${it.id || i} needs numeric points`); }
      else if (!(it.options || []).length) err(id, `item ${it.id || i} has no options`);
      else (it.options || []).forEach((o) => { if (typeof o.points !== 'number') err(id, `option "${o.label}" of ${it.id || i} needs numeric points`); });
    });
    // interpretation should cover reachable range
    const min = (s.items || []).reduce((a, it) => a + (it.check ? Math.min(0, it.points || 0) : Math.min(...(it.options || [{ points: 0 }]).map((o) => o.points))), 0);
    const max = (s.items || []).reduce((a, it) => a + (it.check ? Math.max(0, it.points || 0) : Math.max(...(it.options || [{ points: 0 }]).map((o) => o.points))), 0);
    // reachable totals: every combination of one option per item and each checkbox on/off
    let reach = new Set([0]);
    for (const it of s.items || []) {
      const vals = it.check ? [0, it.points || 0] : (it.options || []).map((o) => o.points);
      const next = new Set(); for (const r of reach) for (const v of vals) next.add(Math.round((r + v) * 1000) / 1000);
      reach = next.size > 20000 ? new Set([...next].slice(0, 20000)) : next;
    }
    if ((s.interpretation || []).length) {
      for (const v of [...reach].sort((a, b) => a - b)) {
        const hits = s.interpretation.filter((b) => (b.min == null || v >= b.min) && (b.max == null || v <= b.max)).length;
        if (hits === 0) warn(id, `total ${v} not covered by interpretation`);
        if (hits > 1) warn(id, `total ${v} matches ${hits} interpretation bands`);
      }
    }
    s._range = [min, max];
  }
  if (s.type === 'select' && !(s.grades || []).length) err(id, 'select without grades');
  if (s.type === 'formula') {
    try {
      const ast = parse(s.formula || '');
      const ids = new Set((s.inputs || []).map((x) => x.id));
      for (const v of variables(ast)) if (!ids.has(v)) err(id, `formula uses undefined input "${v}"`);
      const sample = Object.fromEntries((s.inputs || []).map((x) => [x.id, x.options ? +x.options[0].value : (x.min != null && x.max != null ? (x.min + x.max) / 2 : 1)]));
      const v = evaluate(ast, sample); if (!isFinite(v)) warn(id, 'formula gives non-finite value on sample input');
    } catch (e) { err(id, 'formula error: ' + e.message); }
  }
  for (const r of s.references || []) {
    if (r.pmid && !/^\d{1,9}$/.test(String(r.pmid))) err(id, 'bad pmid ' + r.pmid);
  }
  if (NOMINAL.has(s.id)) s.ordinal = false;
  if (['bilsky-escc', 'cognard'].includes(s.id)) s.ordinal = true; // ordered scales with non-numeric labels, listed least to most severe
  validateReview(s, id);
  for (const b of s.interpretation || []) for (const k of ['min', 'max']) if (b[k] != null && typeof b[k] !== 'number') err(id, `interpretation ${k} must be a number`);
  for (const inp of s.inputs || []) for (const k of ['min', 'max']) if (inp[k] != null && typeof inp[k] !== 'number') err(id, `input ${inp.id} ${k} must be a number`);
  delete s._file; delete s._range;
}

let guidelines = [];
const gf = join(root, 'guidelines.json');
if (existsSync(gf)) {
  try { guidelines = JSON.parse(readFileSync(gf, 'utf8')); } catch (e) { err('guidelines.json', e.message); }
  const gs = new Set();
  for (const g of guidelines) {
    const id = 'guideline ' + (g.id || '?');
    validateReview(g, id);
    if (!/^[a-z0-9-]+$/.test(g.id || '')) err(id, 'bad id');
    if (gs.has(g.id)) err(id, 'duplicate id'); gs.add(g.id);
    if (!g.title || !g.org || !Number.isInteger(g.year)) err(id, 'missing title/org or non-integer year');
    if (!['current', 'superseded', 'update-pending'].includes(g.status)) err(id, 'bad status ' + g.status);
    if (g.url && !/^https?:\/\//.test(g.url)) err(id, 'url must be http(s)');
    if (!CATS.includes(g.category)) err(id, 'unknown category ' + g.category);
    if (!g.url && !g.pmid && !g.doi) warn(id, 'no url, pmid or doi');
    if (g.pmid && !/^\d{1,9}$/.test(String(g.pmid))) err(id, 'bad pmid ' + g.pmid);
  }
  for (const g of guidelines) if (g.supersededBy && !gs.has(g.supersededBy)) warn('guideline ' + g.id, 'supersededBy points to unknown id ' + g.supersededBy);
}

let events = [];
const ef = join(root, 'events.json');
if (existsSync(ef)) {
  try { events = JSON.parse(readFileSync(ef, 'utf8')); } catch (e) { err('events.json', e.message); }
  const es = new Set();
  for (const e of events) {
    if (es.has(e.id)) err('event ' + e.id, 'duplicate id'); es.add(e.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.start || '')) err('event ' + e.id, 'bad start date ' + e.start);
    if (e.end && !/^\d{4}-\d{2}-\d{2}$/.test(e.end)) err('event ' + e.id, 'bad end date ' + e.end);
    if (e.url && !/^https?:\/\//.test(e.url)) err('event ' + e.id, 'url must be http(s)');
    for (const tp of e.topics || []) if (!/^[a-z-]+$/.test(tp)) err('event ' + e.id, 'bad topic ' + tp);
  }
}

// Evidence ("validated where?") is kept in its own file and merged by score id.
const vf = join(root, 'evidence.json');
if (existsSync(vf)) {
  let ev = {};
  try { ev = JSON.parse(readFileSync(vf, 'utf8')); } catch (e) { err('evidence.json', e.message); }
  const LEVELS = ['extensive', 'moderate', 'limited', 'none'];
  for (const [id, v] of Object.entries(ev)) {
    if (id.startsWith('_')) continue;
    const s = scores.find((x) => x.id === id);
    if (!s) { warn('evidence ' + id, 'no score with this id'); continue; }
    if (!LEVELS.includes(v.level)) warn('evidence ' + id, 'unknown level ' + v.level);
    for (const r of [v.derivation, ...(v.validations || [])].filter(Boolean)) if (r.pmid && !/^\d{1,9}$/.test(String(r.pmid))) err('evidence ' + id, 'bad pmid ' + r.pmid);
    s.evidence = v;
  }
}

scores.sort((a, b) => a.name.localeCompare(b.name));
const out = { built: new Date().toISOString().slice(0, 10), scores, guidelines, events };
writeFileSync(join(root, 'content.json'), JSON.stringify(out));

// Stamp the service worker with a hash of every cached file, so installed apps pick up any change.
const appDir = join(root, '..');
const swPath = join(appDir, 'sw.js');
if (existsSync(swPath)) {
  const sw = readFileSync(swPath, 'utf8');
  const core = [...sw.matchAll(/'([^']+\.(?:html|css|js|json|webmanifest))'/g)].map((m) => m[1]);
  const h = createHash('sha256');
  for (const f of core) { const p = join(appDir, f); if (existsSync(p)) h.update(readFileSync(p)); }
  const next = sw.replace(/const VERSION = '[^']*';/, `const VERSION = 'nsp-${h.digest('hex').slice(0, 10)}';`);
  if (next !== sw) writeFileSync(swPath, next);
}
const flagged = scores.filter((s) => (s.review.flags || []).length).length;
console.log(`scores: ${scores.length} (${flagged} with review flags), guidelines: ${guidelines.length}`);
const byCat = {}; scores.forEach((s) => (byCat[s.category] = (byCat[s.category] || 0) + 1)); console.log(byCat);
if (warnings.length) console.log(`\n${warnings.length} warnings:\n  ` + warnings.join('\n  '));
if (errors.length) { console.error(`\n${errors.length} errors:\n  ` + errors.join('\n  ')); process.exit(1); }
