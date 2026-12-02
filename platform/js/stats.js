// Statistics for prospective validation. Pure functions, unit-tested in tools/test-stats.mjs.

// Area under the ROC curve via the Mann-Whitney U statistic (ties count 0.5).
// x: predictor values (higher = higher predicted risk), y: outcomes 0/1.
export function auc(x, y) {
  const pos = [], neg = [];
  x.forEach((v, i) => (y[i] ? pos : neg).push(v));
  if (!pos.length || !neg.length) return null;
  // rank-based O(n log n)
  const all = x.map((v, i) => ({ v, y: y[i] })).sort((a, b) => a.v - b.v);
  let rankSumPos = 0, i = 0;
  while (i < all.length) {
    let j = i; while (j + 1 < all.length && all[j + 1].v === all[i].v) j++;
    const r = (i + j + 2) / 2; // average rank, 1-based
    for (let k = i; k <= j; k++) if (all[k].y) rankSumPos += r;
    i = j + 1;
  }
  const n1 = pos.length, n0 = neg.length;
  const a = (rankSumPos - (n1 * (n1 + 1)) / 2) / (n1 * n0);
  // Hanley-McNeil standard error
  const q1 = a / (2 - a), q2 = (2 * a * a) / (1 + a);
  const se = Math.sqrt((a * (1 - a) + (n1 - 1) * (q1 - a * a) + (n0 - 1) * (q2 - a * a)) / (n1 * n0));
  return { auc: a, se, lo: Math.max(0, a - 1.96 * se), hi: Math.min(1, a + 1.96 * se), n1, n0 };
}

// Observed outcome rate for each distinct predictor value (or band label).
export function strata(x, y, label = (v) => v) {
  const m = new Map();
  x.forEach((v, i) => { const k = label(v); const s = m.get(k) || { key: k, v, n: 0, e: 0 }; s.n++; s.e += y[i] ? 1 : 0; m.set(k, s); });
  return [...m.values()].sort((a, b) => a.v - b.v).map((s) => ({ ...s, rate: s.e / s.n, ...wilson(s.e, s.n) }));
}

// Wilson 95% interval for a proportion.
export function wilson(k, n, z = 1.96) {
  if (!n) return { lo: null, hi: null };
  const p = k / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d, w = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return { lo: Math.max(0, c - w), hi: Math.min(1, c + w) };
}

// Brier score for predicted probabilities p (0..1).
export function brier(p, y) { if (!p.length) return null; return p.reduce((s, v, i) => s + (v - y[i]) ** 2, 0) / p.length; }

// Sensitivity/specificity at every threshold "predictor >= t means positive".
export function roc(x, y) {
  const ts = [...new Set(x)].sort((a, b) => a - b);
  const P = y.filter(Boolean).length, N = y.length - P;
  return ts.map((t) => {
    let tp = 0, fp = 0;
    x.forEach((v, i) => { if (v >= t) { if (y[i]) tp++; else fp++; } });
    return { t, sens: P ? tp / P : null, spec: N ? 1 - fp / N : null };
  });
}

// Minimum events needed for a reasonably precise AUC is often quoted as >= 100 events and 100 non-events
// for external validation (Collins et al., Stat Med 2016; Riley et al., BMJ 2024). Used for the progress hint.
export const TARGET_EVENTS = 100;
