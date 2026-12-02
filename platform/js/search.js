// Client-side search over every content type. Small, dependency-free, tolerant of accents,
// abbreviations and word prefixes. The same index is what a future AI navigator will retrieve from.

export const norm = (s) => (s || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

// Common clinical abbreviations and Italian terms mapped to search words.
const SYN = {
  sah: 'subarachnoid', esa: 'subarachnoid', eesa: 'subarachnoid', tbi: 'traumatic brain injury', tce: 'trauma cranico',
  ich: 'intracerebral hemorrhage', avm: 'arteriovenous malformation', mav: 'arteriovenous malformation',
  davf: 'dural arteriovenous fistula', csdh: 'chronic subdural', esc: 'chronic subdural', nph: 'normal pressure hydrocephalus',
  inph: 'normal pressure hydrocephalus', idrocefalo: 'hydrocephalus', ematoma: 'hematoma', aneurisma: 'aneurysm',
  emorragia: 'hemorrhage', glioma: 'glioma', meningioma: 'meningioma', ipofisi: 'pituitary', midollo: 'spinal cord',
  colonna: 'spine', cervicale: 'cervical', lombare: 'lumbar', frattura: 'fracture', metastasi: 'metastases',
  dcm: 'cervical myelopathy', sci: 'spinal cord injury', mscc: 'spinal cord compression', tn: 'trigeminal neuralgia',
  dbs: 'deep brain stimulation', vns: 'vagus nerve stimulation', cts: 'carpal tunnel', gbm: 'glioblastoma',
  vs: 'vestibular schwannoma', neurinoma: 'schwannoma', coma: 'coma consciousness', outcome: 'outcome',
  prognosi: 'prognosis outcome', scoliosi: 'scoliosis', spondilolistesi: 'spondylolisthesis', ernia: 'herniation disc',
};

export function buildIndex(docs) {
  // docs: [{ id, kind, title, abbr, aliases[], text, tags[], category, url, weight }]
  return docs.map((d) => ({
    d,
    title: norm(d.title), abbr: norm(d.abbr), aliases: (d.aliases || []).map(norm).join(' | '),
    tags: (d.tags || []).map(norm).join(' '), text: norm(d.text),
  }));
}

export function query(index, q, limit = 50) {
  const nq = norm(q);
  if (!nq) return [];
  let terms = nq.split(' ');
  terms = terms.flatMap((t) => (SYN[t] ? [t, ...SYN[t].split(' ')] : [t]));
  const out = [];
  for (const e of index) {
    let s = 0, hit = 0;
    if (e.abbr && e.abbr === nq) s += 60;
    if (e.title === nq) s += 50;
    if (e.title.startsWith(nq)) s += 20;
    for (const t of new Set(terms)) {
      const re = new RegExp('(^|\\s)' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      let th = 0;
      if (e.abbr && (e.abbr === t || e.abbr.split(' ').includes(t))) th += 25;
      if (re.test(e.title)) th += 12; else if (e.title.includes(t)) th += 5;
      if (re.test(e.aliases)) th += 9;
      if (re.test(e.tags)) th += 6;
      if (re.test(e.text)) th += 2;
      if (th) hit++;
      s += th;
    }
    // Every original term (not synonyms) should match something
    const originals = nq.split(' ');
    const all = originals.every((t) => {
      const alt = SYN[t] ? SYN[t].split(' ') : [];
      return [t, ...alt].some((x) => (e.abbr + ' ' + e.title + ' ' + e.aliases + ' ' + e.tags + ' ' + e.text).includes(x));
    });
    if (!all) continue;
    if (s > 0 && hit) out.push({ s: s * (e.d.weight || 1), d: e.d });
  }
  out.sort((a, b) => b.s - a.s);
  return out.slice(0, limit).map((x) => x.d);
}
