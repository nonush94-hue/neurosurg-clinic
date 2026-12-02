// Safe arithmetic evaluator for score formulas. No eval: tokenise, parse to an AST, evaluate.
// Grammar: ternary := or ('?' ternary ':' ternary)?; or := and ('||' and)*; and := cmp ('&&' cmp)*;
// cmp := add (('<'|'<='|'>'|'>='|'=='|'!=') add)?; add := mul (('+'|'-') mul)*; mul := pow (('*'|'/') pow)*;
// pow := unary ('^' pow)?; unary := '-' unary | call; call := ident '(' args ')' | ident | number | '(' ternary ')'

const FN = {
  min: Math.min, max: Math.max, abs: Math.abs, round: Math.round, floor: Math.floor, ceil: Math.ceil,
  sqrt: Math.sqrt, log: Math.log10, log10: Math.log10, ln: Math.log, exp: Math.exp, pow: Math.pow,
  atan: Math.atan, tan: Math.tan, sin: Math.sin, cos: Math.cos,
};
const CONST = { pi: Math.PI, e: Math.E };

function tokenize(src) {
  const out = []; let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (/[0-9.]/.test(c)) { let j = i; while (j < src.length && /[0-9.eE]/.test(src[j])) { if (/[eE]/.test(src[j]) && /[+-]/.test(src[j + 1])) j++; j++; } out.push({ t: 'num', v: parseFloat(src.slice(i, j)) }); i = j; continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++; out.push({ t: 'id', v: src.slice(i, j) }); i = j; continue; }
    const two = src.slice(i, i + 2);
    if (['<=', '>=', '==', '!=', '&&', '||'].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
    if ('+-*/^()<>?:,'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error('Unexpected character "' + c + '"');
  }
  return out;
}

export function parse(src) {
  const tk = tokenize(src); let p = 0;
  const peek = () => tk[p]; const isOp = (v) => tk[p] && tk[p].t === 'op' && tk[p].v === v;
  const eat = (v) => { if (!isOp(v)) throw new Error('Expected "' + v + '"'); p++; };
  function ternary() { const c = or(); if (isOp('?')) { p++; const a = ternary(); eat(':'); const b = ternary(); return { k: '?', c, a, b }; } return c; }
  function or() { let l = and(); while (isOp('||')) { p++; l = { k: 'bin', o: '||', l, r: and() }; } return l; }
  function and() { let l = cmp(); while (isOp('&&')) { p++; l = { k: 'bin', o: '&&', l, r: cmp() }; } return l; }
  function cmp() { const l = add(); const t = peek(); if (t && t.t === 'op' && ['<', '<=', '>', '>=', '==', '!='].includes(t.v)) { p++; return { k: 'bin', o: t.v, l, r: add() }; } return l; }
  function add() { let l = mul(); while (isOp('+') || isOp('-')) { const o = tk[p++].v; l = { k: 'bin', o, l, r: mul() }; } return l; }
  // Unary minus binds looser than ^, as in mathematics: -x^2 = -(x^2).
  function mul() { let l = unary(); while (isOp('*') || isOp('/')) { const o = tk[p++].v; l = { k: 'bin', o, l, r: unary() }; } return l; }
  function unary() { if (isOp('-')) { p++; return { k: 'neg', a: unary() }; } if (isOp('+')) { p++; return unary(); } return pow(); }
  function pow() { const l = prim(); if (isOp('^')) { p++; return { k: 'bin', o: '^', l, r: unary() }; } return l; }
  function prim() {
    const t = peek(); if (!t) throw new Error('Unexpected end');
    if (t.t === 'num') { p++; return { k: 'num', v: t.v }; }
    if (isOp('(')) { p++; const e = ternary(); eat(')'); return e; }
    if (t.t === 'id') {
      p++;
      if (isOp('(')) { p++; const args = []; if (!isOp(')')) { args.push(ternary()); while (isOp(',')) { p++; args.push(ternary()); } } eat(')');
        if (!Object.hasOwn(FN, t.v)) throw new Error('Unknown function ' + t.v); return { k: 'call', f: t.v, args }; }
      return { k: 'var', v: t.v };
    }
    throw new Error('Unexpected "' + t.v + '"');
  }
  const ast = ternary(); if (p !== tk.length) throw new Error('Unexpected "' + tk[p].v + '"');
  return ast;
}

export function variables(ast, acc = new Set()) {
  if (!ast) return acc;
  if (ast.k === 'var' && !Object.hasOwn(CONST, ast.v)) acc.add(ast.v);
  for (const key of ['l', 'r', 'a', 'b', 'c']) if (ast[key]) variables(ast[key], acc);
  if (ast.args) ast.args.forEach((x) => variables(x, acc));
  return acc;
}

export function evaluate(ast, vars) {
  switch (ast.k) {
    case 'num': return ast.v;
    case 'var': if (Object.hasOwn(vars, ast.v)) return +vars[ast.v]; if (Object.hasOwn(CONST, ast.v)) return CONST[ast.v]; throw new Error('Missing ' + ast.v);
    case 'neg': return -evaluate(ast.a, vars);
    case '?': return evaluate(ast.c, vars) ? evaluate(ast.a, vars) : evaluate(ast.b, vars);
    case 'call': return FN[ast.f](...ast.args.map((x) => evaluate(x, vars)));
    case 'bin': {
      const l = evaluate(ast.l, vars), r = evaluate(ast.r, vars);
      switch (ast.o) {
        case '+': return l + r; case '-': return l - r; case '*': return l * r; case '/': return l / r; case '^': return Math.pow(l, r);
        case '<': return +(l < r); case '<=': return +(l <= r); case '>': return +(l > r); case '>=': return +(l >= r);
        case '==': return +(l === r); case '!=': return +(l !== r); case '&&': return +(l && r); case '||': return +(l || r);
      }
    }
  }
  throw new Error('Bad expression');
}

export function compute(src, vars) { return evaluate(parse(src), vars); }
