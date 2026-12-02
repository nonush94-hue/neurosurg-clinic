// PubMed client over NCBI E-utilities (CORS-enabled, called from the user's browser).
// No API key and no email are sent; NCBI allows 3 requests/second without a key, so calls are queued.

const BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
const TOOL = 'neurosurg-platform';
let last = 0;
const GAP = 380; // ms between requests, stays under 3/s

// Reserve the next slot before waiting, so concurrent callers are spaced out instead of firing together.
async function throttle() {
  const at = Math.max(Date.now(), last + GAP);
  last = at;
  const wait = at - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}

async function get(path, params, as = 'json') {
  await throttle();
  const q = new URLSearchParams({ ...params, tool: TOOL });
  const res = await fetch(BASE + path + '?' + q.toString());
  if (!res.ok) throw new Error('PubMed ' + res.status);
  return as === 'json' ? res.json() : res.text();
}

// Journal presets: NLM title abbreviations ([ta] field).
export const JOURNALS = [
  'J Neurosurg', 'J Neurosurg Spine', 'J Neurosurg Pediatr', 'Neurosurgery', 'Oper Neurosurg (Hagerstown)',
  'Neurosurg Focus', 'World Neurosurg', 'Acta Neurochir (Wien)', 'Neurosurg Rev', 'Br J Neurosurg',
  'J Neurooncol', 'Neuro Oncol', 'Spine (Phila Pa 1976)', 'Spine J', 'Eur Spine J', 'Global Spine J',
  'Stroke', 'J Neurointerv Surg', 'Childs Nerv Syst', 'Stereotact Funct Neurosurg', 'Pituitary',
  'Lancet Neurol', 'JAMA Neurol', 'N Engl J Med', 'Lancet', 'JAMA',
];

// Topic presets. Each query uses MeSH plus free text so recent, not-yet-indexed articles are caught.
export const TOPICS = [
  { id: 'tbi', label: 'Traumatic brain injury', q: '("Brain Injuries, Traumatic"[MeSH] OR "traumatic brain injury"[tiab] OR "head injury"[tiab])' },
  { id: 'sah', label: 'Subarachnoid haemorrhage & aneurysms', q: '("Subarachnoid Hemorrhage"[MeSH] OR "Intracranial Aneurysm"[MeSH] OR aneurysm*[ti] OR "subarachnoid"[tiab])' },
  { id: 'avm', label: 'AVM, fistulas, cavernomas', q: '("Intracranial Arteriovenous Malformations"[MeSH] OR "arteriovenous fistula"[tiab] OR cavernoma*[tiab] OR "cavernous malformation"[tiab])' },
  { id: 'ich', label: 'Intracerebral haemorrhage & stroke surgery', q: '("Cerebral Hemorrhage"[MeSH] OR "intracerebral hemorrhage"[tiab] OR "decompressive craniectomy"[tiab] OR thrombectomy[tiab])' },
  { id: 'glioma', label: 'Glioma', q: '("Glioma"[MeSH] OR glioma*[tiab] OR glioblastoma[tiab])' },
  { id: 'meningioma', label: 'Meningioma', q: '("Meningioma"[MeSH] OR meningioma*[tiab])' },
  { id: 'mets', label: 'Brain metastases', q: '("Brain Neoplasms/secondary"[MeSH] OR "brain metastases"[tiab] OR "brain metastasis"[tiab])' },
  { id: 'pituitary', label: 'Pituitary & skull base', q: '("Pituitary Neoplasms"[MeSH] OR "skull base"[tiab] OR "endoscopic endonasal"[tiab] OR craniopharyngioma[tiab] OR "vestibular schwannoma"[tiab])' },
  { id: 'spine-deg', label: 'Degenerative spine', q: '("Spinal Stenosis"[MeSH] OR "Intervertebral Disc Displacement"[MeSH] OR myelopathy[tiab] OR "spinal fusion"[tiab] OR radiculopathy[tiab])' },
  { id: 'spine-trauma', label: 'Spine trauma & spinal cord injury', q: '("Spinal Cord Injuries"[MeSH] OR "Spinal Fractures"[MeSH] OR "spinal cord injury"[tiab])' },
  { id: 'spine-onc', label: 'Spinal tumours', q: '("Spinal Neoplasms"[MeSH] OR "spinal metastases"[tiab] OR "metastatic spinal cord compression"[tiab])' },
  { id: 'deformity', label: 'Spinal deformity', q: '("Scoliosis"[MeSH] OR "Kyphosis"[MeSH] OR "adult spinal deformity"[tiab] OR "sagittal balance"[tiab])' },
  { id: 'hydro', label: 'Hydrocephalus & CSF', q: '("Hydrocephalus"[MeSH] OR hydrocephalus[tiab] OR "ventriculoperitoneal shunt"[tiab] OR "third ventriculostomy"[tiab])' },
  { id: 'peds', label: 'Pediatric neurosurgery', q: '(("Neurosurgical Procedures"[MeSH] OR neurosurg*[tiab]) AND ("Child"[MeSH] OR "Infant"[MeSH] OR pediatric[tiab] OR paediatric[tiab]))' },
  { id: 'functional', label: 'Functional (DBS, movement disorders)', q: '("Deep Brain Stimulation"[MeSH] OR "deep brain stimulation"[tiab] OR "focused ultrasound"[tiab])' },
  { id: 'pain', label: 'Pain & trigeminal neuralgia', q: '("Trigeminal Neuralgia"[MeSH] OR "spinal cord stimulation"[tiab] OR "microvascular decompression"[tiab])' },
  { id: 'epilepsy', label: 'Epilepsy surgery', q: '("Epilepsy/surgery"[MeSH] OR "epilepsy surgery"[tiab] OR "laser interstitial thermal therapy"[tiab] OR "vagus nerve stimulation"[tiab])' },
  { id: 'nerve', label: 'Peripheral nerve', q: '("Peripheral Nerves/surgery"[MeSH] OR "brachial plexus"[tiab] OR "nerve transfer"[tiab] OR "carpal tunnel"[tiab])' },
  { id: 'ai', label: 'AI & machine learning in neurosurgery', q: '(("Artificial Intelligence"[MeSH] OR "machine learning"[tiab] OR "deep learning"[tiab] OR "large language model"[tiab]) AND neurosurg*[tiab])' },
  { id: 'education', label: 'Neurosurgical education & training', q: '(("Education, Medical, Graduate"[MeSH] OR residen*[ti] OR training[ti] OR simulation[ti]) AND neurosurg*[tiab])' },
];

export const TYPES = [
  { id: 'guideline', label: 'Guidelines & consensus', q: '(Guideline[pt] OR "Practice Guideline"[pt] OR "Consensus Development Conference"[pt] OR consensus[ti])' },
  { id: 'rct', label: 'Randomised trials', q: '("Randomized Controlled Trial"[pt])' },
  { id: 'meta', label: 'Systematic reviews & meta-analyses', q: '("Meta-Analysis"[pt] OR "Systematic Review"[pt])' },
  { id: 'review', label: 'Reviews', q: '(Review[pt])' },
];

export function buildQuery({ text = '', topics = [], journals = [], types = [], extra = '' }) {
  const parts = [];
  if (text.trim()) parts.push('(' + text.trim() + ')');
  const tq = topics.map((id) => (TOPICS.find((t) => t.id === id) || {}).q).filter(Boolean);
  if (tq.length) parts.push('(' + tq.join(' OR ') + ')');
  if (journals.length) parts.push('(' + journals.map((j) => '"' + j + '"[ta]').join(' OR ') + ')');
  const yq = types.map((id) => (TYPES.find((t) => t.id === id) || {}).q).filter(Boolean);
  if (yq.length) parts.push('(' + yq.join(' OR ') + ')');
  if (extra.trim()) parts.push('(' + extra.trim() + ')');
  return parts.join(' AND ');
}

// Returns { count, ids }. opts: retmax, retstart, sort ('relevance' | 'pub_date'), reldate (days), mindate/maxdate (YYYY/MM/DD), datetype
export async function search(term, opts = {}) {
  const p = { db: 'pubmed', term, retmode: 'json', retmax: opts.retmax ?? 20, retstart: opts.retstart ?? 0, sort: opts.sort || 'relevance' };
  if (opts.reldate) { p.reldate = opts.reldate; p.datetype = opts.datetype || 'edat'; }
  if (opts.mindate) { p.mindate = opts.mindate; p.maxdate = opts.maxdate || '3000/12/31'; p.datetype = opts.datetype || 'edat'; }
  const j = await get('esearch.fcgi', p);
  const r = j.esearchresult || {};
  if (r.ERROR) throw new Error(r.ERROR);
  return { count: +r.count || 0, ids: r.idlist || [], translation: r.querytranslation || '' };
}

export async function summaries(ids) {
  if (!ids.length) return [];
  const j = await get('esummary.fcgi', { db: 'pubmed', id: ids.join(','), retmode: 'json' });
  const res = j.result || {};
  return (res.uids || ids).map((id) => res[id]).filter(Boolean).map(normalise);
}

function normalise(s) {
  const ids = Object.fromEntries((s.articleids || []).map((a) => [a.idtype, a.value]));
  return {
    pmid: s.uid,
    title: (s.title || '').replace(/<\/?(i|b|u|sup|sub|em|strong)>/gi, ''), // keep real "<" and ">" (e.g. "<7 mm")
    authors: (s.authors || []).filter((a) => a.authtype === 'Author' || !a.authtype).map((a) => a.name),
    journal: s.source || s.fulljournalname || '',
    journalFull: s.fulljournalname || '',
    date: s.pubdate || s.epubdate || '',
    sortdate: s.sortpubdate || '',
    volume: s.volume || '', issue: s.issue || '', pages: s.pages || '',
    doi: ids.doi || '', pmc: ids.pmc || '',
    types: s.pubtype || [],
  };
}

// Abstract, MeSH terms and affiliations from efetch XML.
export async function details(pmid) {
  const xml = await get('efetch.fcgi', { db: 'pubmed', id: pmid, retmode: 'xml' }, 'text');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const abs = [...doc.querySelectorAll('Abstract > AbstractText')].map((n) => ({ label: n.getAttribute('Label') || '', text: n.textContent.trim() }));
  const mesh = [...doc.querySelectorAll('MeshHeading > DescriptorName')].map((n) => n.textContent);
  const keywords = [...doc.querySelectorAll('KeywordList > Keyword')].map((n) => n.textContent);
  const coi = (doc.querySelector('CoiStatement') || {}).textContent || '';
  return { abstract: abs, mesh, keywords, coi };
}

export async function related(pmid, n = 10) {
  const j = await get('elink.fcgi', { dbfrom: 'pubmed', db: 'pubmed', id: pmid, linkname: 'pubmed_pubmed', retmode: 'json' });
  const set = ((j.linksets || [])[0] || {}).linksetdbs || [];
  const links = (set.find((x) => x.linkname === 'pubmed_pubmed') || {}).links || [];
  return links.slice(0, n);
}

export function citation(a, style = 'vancouver') {
  const au = a.authors.length > 6 ? a.authors.slice(0, 6).join(', ') + ', et al' : a.authors.join(', ');
  const year = (a.date.match(/\d{4}/) || [''])[0];
  const vol = a.volume ? ';' + a.volume + (a.issue ? '(' + a.issue + ')' : '') + (a.pages ? ':' + a.pages : '') : '';
  if (style === 'short') return (a.authors[0] || '') + (a.authors.length > 1 ? ' et al.' : '') + ' ' + a.journal + ' ' + year;
  return `${au}. ${a.title} ${a.journal}. ${year}${vol}.${a.doi ? ' doi:' + a.doi : ''} PMID: ${a.pmid}.`;
}

export function ris(list) {
  return list.map((a) => [
    'TY  - JOUR', ...a.authors.map((x) => 'AU  - ' + x), 'TI  - ' + a.title, 'JO  - ' + a.journal,
    'PY  - ' + ((a.date.match(/\d{4}/) || [''])[0]), a.volume && 'VL  - ' + a.volume, a.issue && 'IS  - ' + a.issue,
    a.pages && 'SP  - ' + a.pages, a.doi && 'DO  - ' + a.doi, 'AN  - PMID:' + a.pmid,
    'UR  - https://pubmed.ncbi.nlm.nih.gov/' + a.pmid + '/', 'ER  - ',
  ].filter(Boolean).join('\r\n')).join('\r\n');
}

export const pubmedUrl = (pmid) => 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/';
export const pubmedSearchUrl = (term) => 'https://pubmed.ncbi.nlm.nih.gov/?term=' + encodeURIComponent(term);
