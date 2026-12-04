/**
 * A tiny safe expression evaluator for build specs: numbers, variables, + - * / % ^ (power), parentheses, comparison
 * (< <= > >= == !=, giving 1 or 0), `?:`-free conditionals through `if(cond, a, b)`, and the functions min, max, floor,
 * ceil, round, abs, clamp(x, lo, hi). No `eval`, no property access: an unknown variable is an error, never undefined.
 */
export type Vars = Record<string, number>;

type Tok = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  const re = /\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z_][A-Za-z0-9_]*)|(<=|>=|==|!=|[-+*/%^(),<>]))/y;
  let i = 0;
  while (i < src.length) {
    if (/^\s*$/.test(src.slice(i))) break;
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) throw new Error(`expression: bad character at ${i} in "${src}"`);
    if (m[1] !== undefined) out.push({ t: 'num', v: parseFloat(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'id', v: m[2] });
    else out.push({ t: 'op', v: m[3]! });
    i = re.lastIndex;
  }
  return out;
}

const FUNCS: Record<string, (...a: number[]) => number> = {
  min: Math.min,
  max: Math.max,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  abs: Math.abs,
  clamp: (x, lo, hi) => Math.min(Math.max(x, lo), hi),
  if: (c, a, b) => (c ? a : b),
};

export type Expr = (vars: Vars) => number;

/** Parses once, evaluates many times. Throws on syntax errors; evaluation throws on unknown variables. */
export function parseExpr(src: string): Expr {
  const toks = lex(src);
  let p = 0;
  const peek = () => toks[p];
  const eat = (v?: string) => {
    const t = toks[p++];
    if (!t || (v !== undefined && !(t.t === 'op' && t.v === v)))
      throw new Error(`expression: expected "${v ?? 'token'}" in "${src}"`);
    return t;
  };
  const isOp = (...vs: string[]) => {
    const t = peek();
    return t?.t === 'op' && vs.includes(t.v);
  };

  function cmp(): Expr {
    let l = add();
    while (isOp('<', '<=', '>', '>=', '==', '!=')) {
      const op = (eat() as { v: string }).v;
      const a = l,
        r = add();
      l = (v) => {
        const x = a(v),
          y = r(v);
        return Number(
          op === '<'
            ? x < y
            : op === '<='
              ? x <= y
              : op === '>'
                ? x > y
                : op === '>='
                  ? x >= y
                  : op === '=='
                    ? x === y
                    : x !== y,
        );
      };
    }
    return l;
  }
  function add(): Expr {
    let l = mul();
    while (isOp('+', '-')) {
      const op = (eat() as { v: string }).v;
      const a = l,
        r = mul();
      l = op === '+' ? (v) => a(v) + r(v) : (v) => a(v) - r(v);
    }
    return l;
  }
  function mul(): Expr {
    let l = unary();
    while (isOp('*', '/', '%')) {
      const op = (eat() as { v: string }).v;
      const a = l,
        r = unary();
      l = op === '*' ? (v) => a(v) * r(v) : op === '/' ? (v) => a(v) / r(v) : (v) => a(v) % r(v);
    }
    return l;
  }
  function unary(): Expr {
    if (isOp('-')) {
      eat();
      const a = unary();
      return (v) => -a(v);
    }
    if (isOp('+')) {
      eat();
      return unary();
    }
    return pow();
  }
  function pow(): Expr {
    const base = atom();
    if (isOp('^')) {
      eat();
      const e = unary();
      return (v) => base(v) ** e(v);
    }
    return base;
  }
  function atom(): Expr {
    const t = toks[p++];
    if (!t) throw new Error(`expression: unexpected end in "${src}"`);
    if (t.t === 'num') {
      const n = t.v;
      return () => n;
    }
    if (t.t === 'id') {
      const name = t.v;
      if (isOp('(')) {
        eat('(');
        const args: Expr[] = [];
        if (!isOp(')')) {
          args.push(cmp());
          while (isOp(',')) {
            eat();
            args.push(cmp());
          }
        }
        eat(')');
        const f = FUNCS[name];
        if (!f) throw new Error(`expression: unknown function ${name} in "${src}"`);
        return (v) => f(...args.map((a) => a(v)));
      }
      return (v) => {
        const x = v[name];
        if (x === undefined) throw new Error(`expression: unknown variable "${name}" in "${src}"`);
        return x;
      };
    }
    if (t.v === '(') {
      const e = cmp();
      eat(')');
      return e;
    }
    throw new Error(`expression: unexpected "${t.v}" in "${src}"`);
  }

  const e = cmp();
  if (p < toks.length) throw new Error(`expression: trailing input in "${src}"`);
  return e;
}

const cache = new Map<string, Expr>();
export const evalExpr = (src: string, vars: Vars): number => {
  let e = cache.get(src);
  if (!e) cache.set(src, (e = parseExpr(src)));
  return e(vars);
};

/** The variable names an expression reads (function names excluded), for static checks of build specs. */
export function exprVariables(src: string): string[] {
  const names = new Set<string>();
  for (const t of lex(src).map((tok, i, all) => ({ tok, next: all[i + 1] })))
    if (t.tok.t === 'id' && !(t.next?.t === 'op' && t.next.v === '(')) names.add(t.tok.v);
  return [...names];
}
