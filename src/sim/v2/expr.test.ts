import { describe, expect, it } from 'vitest';
import { evalExpr, parseExpr } from './expr';

describe('expr', () => {
  const v = { level: 5, mod: 3, prof: 3 };
  it('does arithmetic with precedence', () => {
    expect(evalExpr('2 + 3 * 4', v)).toBe(14);
    expect(evalExpr('(2 + 3) * 4', v)).toBe(20);
    expect(evalExpr('2 ^ 3 ^ 1', v)).toBe(8);
    expect(evalExpr('-level + 10', v)).toBe(5);
  });
  it('reads variables and functions', () => {
    expect(evalExpr('4.5 + mod + prof / 2', v)).toBe(9);
    expect(evalExpr('max(1, min(level, 3))', v)).toBe(3);
    expect(evalExpr('if(level >= 5, 2, 0)', v)).toBe(2);
    expect(evalExpr('clamp(level * 10, 0, 20)', v)).toBe(20);
  });
  it('fails loudly', () => {
    expect(() => evalExpr('lvl + 1', v)).toThrow(/unknown variable/);
    expect(() => parseExpr('1 +')).toThrow();
    expect(() => parseExpr('1 $ 2')).toThrow();
    expect(() => parseExpr('foo(1)')).toThrow(/unknown function/);
  });
});
