// Unit tests for stats.js and expr.js. Usage: node platform/tools/test-stats.mjs
import assert from 'node:assert/strict';
import { auc, wilson, brier, strata, roc } from '../js/stats.js';
import { compute } from '../js/expr.js';

const near = (a, b, eps = 1e-3) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// Perfect separation
near(auc([1, 2, 3, 4], [0, 0, 1, 1]).auc, 1);
// Inverse
near(auc([4, 3, 2, 1], [0, 0, 1, 1]).auc, 0);
// All ties -> 0.5
near(auc([1, 1, 1, 1], [0, 1, 0, 1]).auc, 0.5);
// Hand-computed: pos {3,5}, neg {1,3,4}: pairs (3>1)=1,(3=3)=.5,(3<4)=0,(5>all)=3 -> 4.5/6
near(auc([3, 5, 1, 3, 4], [1, 1, 0, 0, 0]).auc, 0.75);
// Hanley-McNeil SE for AUC=0.75, n1=2, n0=3
{ const a = 0.75, q1 = a / (2 - a), q2 = 2 * a * a / (1 + a); near(auc([3, 5, 1, 3, 4], [1, 1, 0, 0, 0]).se, Math.sqrt((a * (1 - a) + (1) * (q1 - a * a) + 2 * (q2 - a * a)) / 6)); }
assert.equal(auc([1, 2], [1, 1]), null);
// Wilson 95% for 5/10 ≈ 0.237–0.763
{ const w = wilson(5, 10); near(w.lo, 0.2366); near(w.hi, 0.7634); }
near(brier([0.9, 0.1], [1, 0]), 0.01);
{ const s = strata([1, 1, 2, 2, 2], [0, 1, 1, 1, 0]); assert.equal(s.length, 2); near(s[1].rate, 2 / 3); }
{ const r = roc([1, 2, 3], [0, 1, 1]); near(r[1].sens, 1); near(r[1].spec, 1); }

// Expression evaluator
near(compute('a*b*c/2', { a: 4, b: 5, c: 3 }), 30);
near(compute('2^3^2', {}), 512);
near(compute('-x + 3', { x: 1 }), 2);
near(compute('-x^2', { x: 3 }), -9);
near(compute('2^-1', {}), 0.5);
near(compute('a - -b', { a: 1, b: 2 }), 3);
near(compute('x >= 80 ? 1 : 0', { x: 85 }), 1);
near(compute('max(1, min(5, x))', { x: 9 }), 5);
near(compute('round(ln(e))', {}), 1);
assert.throws(() => compute('alert(1)', {}));
assert.throws(() => compute('a;b', { a: 1, b: 2 }));
assert.throws(() => compute('constructor', {}));
console.log('stats + expr: all tests passed');
