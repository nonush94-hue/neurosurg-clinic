// Renders one score or classification entry as an interactive calculator.
import { parse, evaluate, variables } from './expr.js';
import { t } from './i18n.js';
import { esc, h } from './dom.js';

export function renderCalc(entry, root, onResult) {
  const type = entry.type;
  if (type === 'sum') return sumCalc(entry, root, onResult);
  if (type === 'select') return selectCalc(entry, root, onResult);
  if (type === 'formula') return formulaCalc(entry, root, onResult);
  root.innerHTML = '';
  if (entry.grades && entry.grades.length) root.append(gradeList(entry, null));
  onResult(null);
}

function band(entry, total) {
  return (entry.interpretation || []).find((b) => (b.min == null || total >= b.min) && (b.max == null || total <= b.max));
}

function sumCalc(entry, root, onResult) {
  const state = {};
  root.innerHTML = '';
  const items = entry.items || [];
  items.forEach((it, i) => {
    const key = it.id || 'i' + i;
    const box = h('fieldset', { class: 'item' });
    if (it.check) {
      const id = 'c-' + entry.id + '-' + key;
      box.innerHTML = `<label class="check" for="${id}"><input type="checkbox" id="${id}"><span>${esc(it.label)}</span><b class="pts">${fmtPts(it.points)}</b></label>${it.help ? `<p class="help">${esc(it.help)}</p>` : ''}`;
      box.querySelector('input').addEventListener('change', (e) => { state[key] = e.target.checked ? +it.points || 0 : 0; update(); });
      state[key] = 0;
    } else {
      box.innerHTML = `<legend>${esc(it.label)}</legend>${it.help ? `<p class="help">${esc(it.help)}</p>` : ''}<div class="opts" role="radiogroup"></div>`;
      const opts = box.querySelector('.opts');
      (it.options || []).forEach((o) => {
        const b = h('button', { type: 'button', class: 'opt', role: 'radio', 'aria-checked': 'false' });
        b.innerHTML = `<span>${esc(o.label)}</span><b class="pts">${fmtPts(o.points)}</b>`;
        b.addEventListener('click', () => {
          opts.querySelectorAll('.opt').forEach((x) => x.setAttribute('aria-checked', 'false'));
          b.setAttribute('aria-checked', 'true'); state[key] = { p: +o.points || 0, label: o.label }; update();
        });
        opts.append(b);
      });
    }
    root.append(box);
  });
  function update() {
    const radios = items.filter((it) => !it.check);
    const answered = radios.filter((it, i) => state[it.id || 'i' + items.indexOf(it)] != null).length;
    const total = items.reduce((s, it, i) => { const v = state[it.id || 'i' + i]; return s + (v == null ? 0 : typeof v === 'object' ? v.p : v); }, 0);
    const complete = answered === radios.length;
    const b = complete ? band(entry, total) : null;
    const parts = items.filter((it) => !it.check && it.abbr).map((it, i) => it.abbr + (state[it.id] ? state[it.id].p : '?'));
    const text = `${entry.abbr || entry.name} ${total}${parts.length ? ' (' + parts.join(' ') + ')' : ''}${b ? ' · ' + b.label : ''}`;
    onResult({ value: total, complete, band: b, text, partial: !complete && radios.length > 0 });
  }
  update();
}

function selectCalc(entry, root, onResult) {
  root.innerHTML = '';
  const p = h('p', { class: 'help' }); p.textContent = t('selectGrade'); root.append(p);
  root.append(gradeList(entry, (g) => onResult({ value: g.value, complete: true, band: { label: g.label, detail: g.detail || '' }, text: `${entry.abbr || entry.name} ${g.value}${g.label && g.label !== g.value ? ' · ' + g.label : ''}` })));
  onResult(null);
}

function gradeList(entry, onPick) {
  const list = h('div', { class: 'grades', role: onPick ? 'radiogroup' : 'list' });
  (entry.grades || []).forEach((g) => {
    const el = h(onPick ? 'button' : 'div', onPick ? { type: 'button', class: 'grade', role: 'radio', 'aria-checked': 'false' } : { class: 'grade', role: 'listitem' });
    el.innerHTML = `<span class="gv">${esc(g.value)}</span><span class="gt"><b>${esc(g.label || '')}</b>${g.description ? `<span>${esc(g.description)}</span>` : ''}${g.detail ? `<em>${esc(g.detail)}</em>` : ''}</span>`;
    if (onPick) el.addEventListener('click', () => { list.querySelectorAll('.grade').forEach((x) => x.setAttribute('aria-checked', 'false')); el.setAttribute('aria-checked', 'true'); onPick(g); });
    list.append(el);
  });
  return list;
}

function formulaCalc(entry, root, onResult) {
  root.innerHTML = '';
  let ast;
  try { ast = parse(entry.formula); } catch (e) { root.innerHTML = `<p class="err">Formula error: ${esc(e.message)}</p>`; onResult(null); return; }
  const need = variables(ast);
  const vals = {};
  const grid = h('div', { class: 'inputs' });
  (entry.inputs || []).forEach((inp) => {
    const f = h('label', { class: 'field' });
    if (inp.options) {
      f.innerHTML = `<span>${esc(inp.label)}</span><select><option value="">—</option>${inp.options.map((o, i) => `<option value="${i}">${esc(o.label)}</option>`).join('')}</select>`;
      f.querySelector('select').addEventListener('change', (e) => { const o = inp.options[e.target.value]; if (o) vals[inp.id] = +o.value; else delete vals[inp.id]; update(); });
    } else {
      f.innerHTML = `<span>${esc(inp.label)}${inp.unit ? ` <small>(${esc(inp.unit)})</small>` : ''}</span><input type="number" inputmode="decimal" step="any" ${inp.min != null ? `min="${inp.min}"` : ''} ${inp.max != null ? `max="${inp.max}"` : ''}>`;
      f.querySelector('input').addEventListener('input', (e) => { const v = e.target.value.replace(',', '.'); if (v === '' || isNaN(+v)) delete vals[inp.id]; else vals[inp.id] = +v; update(); });
    }
    grid.append(f);
  });
  root.append(grid);
  function update() {
    const missing = [...need].filter((v) => !(v in vals));
    if (missing.length) { onResult({ complete: false, missing: true }); return; }
    const bad = (entry.inputs || []).find((inp) => !inp.options && inp.id in vals && ((inp.min != null && vals[inp.id] < inp.min) || (inp.max != null && vals[inp.id] > inp.max) || (inp.integer && !Number.isInteger(vals[inp.id]))));
    if (bad) { onResult({ complete: false, error: `${bad.label}: ${bad.min ?? '−∞'}–${bad.max ?? '∞'}${bad.unit ? ' ' + bad.unit : ''}` }); return; }
    let v;
    try { v = evaluate(ast, vals); } catch (e) { onResult({ complete: false, error: e.message }); return; }
    if (!isFinite(v)) { onResult({ complete: false, error: '—' }); return; }
    const d = entry.decimals ?? 2;
    const value = Math.round(v * 10 ** d) / 10 ** d;
    const b = band(entry, v); // band on the exact value; rounding is for display only
    onResult({ value, unit: entry.unit || '', complete: true, band: b, text: `${entry.abbr || entry.name} ${value}${entry.unit ? ' ' + entry.unit : ''}${b ? ' · ' + b.label : ''}` });
  }
  update();
}

const fmtPts = (p) => (p == null ? '' : (p > 0 && !String(p).startsWith('+') ? '' : '') + p);
