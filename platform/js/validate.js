// Validate: prospective validation of any score or classification in the library.
// A study pairs one score with one binary outcome at a fixed horizon. Records hold an anonymous
// study code (never names or hospital numbers), the score at baseline, and the outcome when known.
// Data stays on this device for now; pooled multi-centre analysis is the planned cloud layer.
import { store } from './store.js';
import { esc, h, toast, download, icon } from './dom.js';
import { renderCalc } from './calc.js';
import { auc, strata, TARGET_EVENTS } from './stats.js';
import { lang } from './i18n.js';

const L = {
  en: {
    title: 'Validate', intro: 'Test how well a score predicts outcomes in your own patients, prospectively. Record the score at baseline, add the outcome at follow-up, and watch discrimination build up.',
    newStudy: 'New study', studies: 'Your studies', none: 'No studies yet.', score: 'Score or classification', outcome: 'Outcome (what counts as an event)',
    outcomePh: 'e.g. Poor outcome, mRS 3–6', horizon: 'Follow-up horizon (days)', name: 'Study name', create: 'Create study',
    higher: 'Higher score means', higherRisk: 'higher risk of the event', lowerRisk: 'lower risk of the event',
    add: 'Add patient', code: 'Study code', codeHelp: 'An anonymous code from your own key list. Never a name, date of birth or hospital number.',
    saveRec: 'Save record', records: 'Records', pending: 'Awaiting outcome', due: 'due', event: 'Event', noEvent: 'No event', lost: 'Lost to follow-up',
    analysis: 'Analysis', needMore: 'AUC needs at least one event and one non-event.', events: 'events', nonEvents: 'non-events',
    progress: 'Progress towards {t} events (a common minimum for a precise external validation)', byValue: 'Observed event rate by score value',
    exportCsv: 'Export CSV (anonymous)', del: 'Delete study', confirmDel: 'Delete this study and all its records on this device?',
    privacy: 'Stored only on this device. Export regularly. Multi-centre pooling will need ethics approval and a data agreement.',
    value: 'Score', status: 'Status', baseline: 'Baseline', draftWarn: 'This score is still a draft pending editorial review. Check it before using it in a study.',
    validateThis: 'Validate this score prospectively', lowest: 'Lowest', highest: 'Highest',
    saveFailed: 'Could not save on this device (storage full or blocked). Export your data and free some space.',
  },
  it: {
    title: 'Validate', intro: 'Verifica in modo prospettico quanto bene uno score predice l’outcome nei tuoi pazienti. Registra lo score al basale, aggiungi l’outcome al follow-up e osserva la discriminazione crescere.',
    newStudy: 'Nuovo studio', studies: 'I tuoi studi', none: 'Nessuno studio.', score: 'Score o classificazione', outcome: 'Outcome (cosa conta come evento)',
    outcomePh: 'es. Outcome sfavorevole, mRS 3–6', horizon: 'Follow-up (giorni)', name: 'Nome dello studio', create: 'Crea studio',
    higher: 'Uno score più alto significa', higherRisk: 'rischio maggiore dell’evento', lowerRisk: 'rischio minore dell’evento',
    add: 'Aggiungi paziente', code: 'Codice studio', codeHelp: 'Un codice anonimo dalla tua lista chiavi. Mai nome, data di nascita o numero nosologico.',
    saveRec: 'Salva record', records: 'Record', pending: 'In attesa di outcome', due: 'scadenza', event: 'Evento', noEvent: 'Nessun evento', lost: 'Perso al follow-up',
    analysis: 'Analisi', needMore: 'Per l’AUC serve almeno un evento e un non-evento.', events: 'eventi', nonEvents: 'non-eventi',
    progress: 'Avanzamento verso {t} eventi (minimo comune per una validazione esterna precisa)', byValue: 'Tasso di eventi osservato per valore dello score',
    exportCsv: 'Esporta CSV (anonimo)', del: 'Elimina studio', confirmDel: 'Eliminare lo studio e tutti i record su questo dispositivo?',
    privacy: 'Salvato solo su questo dispositivo. Esporta regolarmente. Il pooling multicentrico richiederà approvazione etica e accordo sui dati.',
    value: 'Score', status: 'Stato', baseline: 'Basale', draftWarn: 'Questo score è ancora una bozza in attesa di revisione editoriale. Verificalo prima di usarlo in uno studio.',
    validateThis: 'Valida questo score in modo prospettico', lowest: 'Minimo', highest: 'Massimo',
    saveFailed: 'Impossibile salvare su questo dispositivo (memoria piena o bloccata). Esporta i dati e libera spazio.',
  },
};
export const vt = (k, v = {}) => ((L[lang()] || L.en)[k] || L.en[k] || k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');

const studies = () => store.get('studies', []);
const saveStudies = (s) => store.save('studies', s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// Local calendar date (not UTC), and day arithmetic in UTC so DST never shifts a date.
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const addDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

// A select entry can be validated only if its grades form an ordered scale.
const ORDINAL_VALUE = /^(-?\d+(\.\d+)?|[IVX]+[a-c]?|[A-E])$/;
const allNumeric = (entry) => (entry.grades || []).every((g) => /^[-+]?\d+(\.\d+)?$/.test(String(g.value)));
export const validatable = (entry) => entry.type === 'sum' || entry.type === 'formula'
  || (entry.type === 'select' && entry.ordinal !== false && (entry.ordinal === true || (entry.grades || []).length > 1 && entry.grades.every((g) => ORDINAL_VALUE.test(String(g.value)))));

// Numeric value of a result: numbers as is; numeric grades by value (KPS, RASS); other grades by list position.
function numeric(entry, value) {
  if (typeof value === 'number') return value;
  if (allNumeric(entry)) return +value;
  const i = (entry.grades || []).findIndex((g) => String(g.value) === String(value));
  return i >= 0 ? i : NaN;
}

// "Lowest … highest" so the user can see which way the scale runs before choosing the direction.
function scaleEnds(entry) {
  if (entry.type === 'select') {
    const gs = [...(entry.grades || [])];
    if (allNumeric(entry)) gs.sort((a, b) => +a.value - +b.value);
    const f = (g) => `${g.value}${g.label && g.label !== g.value ? ' (' + g.label + ')' : ''}`;
    return gs.length ? [f(gs[0]), f(gs[gs.length - 1])] : null;
  }
  const b = entry.interpretation || [];
  if (b.length > 1) { const s = [...b].sort((x, y) => (x.min ?? -1e9) - (y.min ?? -1e9)); return [s[0].label, s[s.length - 1].label]; }
  return null;
}

export function viewValidate(ctx, args) {
  if (args[0] === 'new') return newStudy(ctx, args[1]);
  if (args[0]) return studyView(ctx, args[0]);
  const list = studies();
  ctx.view().innerHTML = ctx.header(vt('title')) + `
    <p class="lede">${vt('intro')}</p>
    <p class="actions"><a class="btn fill" href="#/validate/new">${vt('newStudy')}</a></p>
    <h2 class="sh">${vt('studies')}</h2>
    ${list.length ? `<div class="list">${list.map((s) => {
      const e = ctx.byId.score[s.scoreId]; const done = s.records.filter((r) => r.outcome === 0 || r.outcome === 1);
      return `<a class="row" href="#/validate/${s.id}"><span class="kind">${esc(e ? e.abbr || e.name : '?')}</span><span><b>${esc(s.name)}</b><small>${s.records.length} · ${done.filter((r) => r.outcome === 1).length} ${vt('events')} · ${esc(s.outcome)}</small></span></a>`;
    }).join('')}</div>` : `<p class="empty">${vt('none')}</p>`}
    <p class="disclaimer">${vt('privacy')}</p>`;
}

function newStudy(ctx, preset) {
  const calcable = ctx.DB.scores.filter(validatable).sort((a, b) => a.name.localeCompare(b.name));
  ctx.view().innerHTML = ctx.header(vt('newStudy'), { back: true }) + `
    <form id="ns" class="card stack">
      <label class="field"><span>${vt('score')}</span><select name="score" required>${calcable.map((s) => `<option value="${s.id}" ${s.id === preset ? 'selected' : ''}>${esc(s.name)}${s.abbr ? ' (' + esc(s.abbr) + ')' : ''}</option>`).join('')}</select></label>
      <label class="field"><span>${vt('outcome')}</span><input type="text" name="outcome" required placeholder="${vt('outcomePh')}"></label>
      <div class="grid2">
        <label class="field"><span>${vt('horizon')}</span><input type="number" name="horizon" value="90" min="1" max="3650"></label>
        <label class="field"><span>${vt('higher')}</span><select name="dir" required><option value="">—</option><option value="1">${vt('higherRisk')}</option><option value="-1">${vt('lowerRisk')}</option></select></label>
      </div>
      <p class="help" id="ends" aria-live="polite"></p>
      <label class="field"><span>${vt('name')}</span><input type="text" name="name" placeholder="ICH score · 90-day mortality · 2027"></label>
      <p class="actions"><button class="btn fill">${vt('create')}</button></p>
    </form>`;
  const f = document.getElementById('ns');
  // No guessing: the user states the direction, seeing which way the scale runs.
  const showEnds = () => {
    const s = ctx.byId.score[f.score.value]; const e = s && scaleEnds(s);
    document.getElementById('ends').textContent = e ? `${vt('lowest')}: ${e[0]} · ${vt('highest')}: ${e[1]}` : '';
    f.dir.value = '';
  };
  f.score.addEventListener('change', showEnds); showEnds();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const s = ctx.byId.score[f.score.value];
    const st = { id: uid(), scoreId: s.id, name: f.name.value.trim() || `${s.abbr || s.name} · ${f.outcome.value.trim()}`, outcome: f.outcome.value.trim(), horizon: +f.horizon.value || 90, dir: +f.dir.value, created: today(), records: [] };
    if (!saveStudies([st, ...studies()])) { toast(vt('saveFailed')); return; }
    location.hash = '#/validate/' + st.id;
  });
}

function studyView(ctx, id) {
  const all = studies(); const st = all.find((s) => s.id === id);
  if (!st) { location.hash = '#/validate'; return; }
  const entry = ctx.byId.score[st.scoreId];
  const save = () => saveStudies(all);
  ctx.view().innerHTML = ctx.header(st.name, { back: true }) + `
    <p class="eyebrow">${esc(entry ? entry.name : st.scoreId)} · ${esc(st.outcome)} · ${st.horizon} d</p>
    ${entry && (!entry.review || entry.review.status !== 'reviewed') ? `<p class="review">${vt('draftWarn')}</p>` : ''}
    <div id="an"></div>
    <details class="prefs" id="addbox"><summary>${icon('flask')} ${vt('add')}</summary>
      <div class="prefbody"><label class="field"><span>${vt('code')}</span><input type="text" id="rc" autocomplete="off" maxlength="24" pattern="[A-Za-z0-9_\\-]+"></label><p class="help">${vt('codeHelp')}</p>
      <div id="rcalc" class="calc"></div><div id="rres" class="resbar" hidden></div>
      <p class="actions"><button class="btn fill" id="rsave" disabled>${vt('saveRec')}</button></p></div></details>
    <h2 class="sh">${vt('records')}</h2><div id="recs"></div>
    <p class="actions"><button class="btn" id="csv">${vt('exportCsv')}</button><button class="btn quiet" id="del">${vt('del')}</button></p>
    <p class="disclaimer">${vt('privacy')}</p>`;

  let current = null;
  const rres = document.getElementById('rres'), rsave = document.getElementById('rsave'), rc = document.getElementById('rc');
  const okToSave = () => { rsave.disabled = !(current && current.complete && /^[A-Za-z0-9_-]{1,24}$/.test(rc.value.trim())); };
  rc.addEventListener('input', okToSave);
  if (entry) renderCalc(entry, document.getElementById('rcalc'), (r) => {
    current = r; okToSave();
    if (!r || !r.complete) { rres.hidden = true; return; }
    rres.hidden = false; rres.innerHTML = `<div class="rv"><small>${vt('value')}</small><b>${esc(r.value)}</b></div><div class="rb">${r.band ? `<b>${esc(r.band.label)}</b>` : ''}</div>`;
  });
  rsave.onclick = () => {
    if (st.records.some((r) => r.code === rc.value.trim())) { toast('Code already used'); return; }
    st.records.unshift({ code: rc.value.trim(), date: today(), value: current.value, x: numeric(entry, current.value), band: current.band ? current.band.label : '', outcome: null });
    if (!save()) { st.records.shift(); toast(vt('saveFailed')); return; }
    studyView(ctx, id); toast('✓');
  };

  function drawRecords() {
    const box = document.getElementById('recs');
    if (!st.records.length) { box.innerHTML = `<p class="empty">${vt('none')}</p>`; return; }
    box.innerHTML = `<div class="list">${st.records.map((r, i) => {
      const dueDate = addDays(r.date, st.horizon); const overdue = r.outcome == null && dueDate <= today();
      return `<div class="row rec"><span class="kind ${overdue ? 'k-alert' : ''}">${esc(r.value)}</span><span><b>${esc(r.code)}</b><small>${vt('baseline')} ${r.date} · ${r.outcome == null ? `${vt('pending')} · ${vt('due')} ${dueDate}` : r.outcome === 1 ? vt('event') : r.outcome === 0 ? vt('noEvent') : vt('lost')}</small></span>
        <span class="seg mini" data-i="${i}">${[[1, vt('event')], [0, vt('noEvent')], [-1, vt('lost')]].map(([v, l]) => `<button data-v="${v}" aria-pressed="${r.outcome === v}">${l}</button>`).join('')}</span></div>`;
    }).join('')}</div>`;
    box.onclick = (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      const i = +b.parentElement.dataset.i; const v = +b.dataset.v;
      const prev = { ...st.records[i] };
      st.records[i].outcome = st.records[i].outcome === v ? null : v;
      st.records[i].outcomeDate = st.records[i].outcome == null ? '' : today();
      if (!save()) { st.records[i] = prev; toast(vt('saveFailed')); }
      drawRecords(); drawAnalysis();
    };
  }

  function drawAnalysis() {
    const done = st.records.filter((r) => (r.outcome === 0 || r.outcome === 1) && isFinite(r.x));
    const x = done.map((r) => r.x * (st.dir || 1)), y = done.map((r) => r.outcome);
    const a = auc(x, y);
    const ev = y.filter(Boolean).length;
    const rows = strata(done.map((r) => r.x), y, (v) => v);
    const labelOf = (v) => { const r = done.find((d) => d.x === v); return r ? r.value : v; };
    document.getElementById('an').innerHTML = `<div class="card"><h3>${vt('analysis')}</h3>
      <div class="kpis"><div><small>n</small><b>${done.length}</b></div><div><small>${vt('events')}</small><b>${ev}</b></div><div><small>${vt('nonEvents')}</small><b>${done.length - ev}</b></div>
      <div><small>AUC (95% CI)</small><b>${a ? a.auc.toFixed(2) : '—'}</b>${a ? `<span>${a.lo.toFixed(2)}–${a.hi.toFixed(2)}</span>` : ''}</div></div>
      ${a ? '' : `<p class="help">${vt('needMore')}</p>`}
      <p class="help">${vt('progress', { t: TARGET_EVENTS })}</p><div class="bar"><span style="width:${Math.min(100, (ev / TARGET_EVENTS) * 100)}%"></span></div>
      ${rows.length ? `<h3>${vt('byValue')}</h3><table class="bands"><tbody>${rows.map((s) => `<tr><td class="num">${esc(labelOf(s.v))}</td><td><div class="bar"><span style="width:${(s.rate * 100).toFixed(0)}%"></span></div><span>${s.e}/${s.n} · ${(s.rate * 100).toFixed(0)}% (${(s.lo * 100).toFixed(0)}–${(s.hi * 100).toFixed(0)}%)</span></td></tr>`).join('')}</tbody></table>` : ''}
    </div>`;
  }

  document.getElementById('csv').onclick = () => {
    const head = 'study,score_id,code,baseline_date,score_value,score_numeric,band,outcome,outcome_date';
    const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const lines = st.records.map((r) => [st.name, st.scoreId, r.code, r.date, r.value, r.x, r.band, r.outcome == null ? '' : r.outcome, r.outcomeDate || ''].map(q).join(','));
    download(`validate-${st.scoreId}-${today()}.csv`, [head, ...lines].join('\n'), 'text/csv');
  };
  document.getElementById('del').onclick = () => { if (confirm(vt('confirmDel'))) { saveStudies(all.filter((s) => s.id !== id)); location.hash = '#/validate'; } };
  drawRecords(); drawAnalysis();
}
