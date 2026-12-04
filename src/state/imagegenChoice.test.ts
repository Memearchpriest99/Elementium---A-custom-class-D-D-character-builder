import { describe, expect, it } from 'vitest';
import { IMAGEGEN_CHOICE_KEY, loadTierChoice, saveTierChoice } from './imagegenChoice';

const mem = (): Storage => {
  const d = new Map<string, string>();
  return {
    getItem: (k: string) => d.get(k) ?? null,
    setItem: (k: string, v: string) => void d.set(k, v),
    removeItem: (k: string) => void d.delete(k),
  } as unknown as Storage;
};

describe('tier choice storage', () => {
  it('round-trips and can be changed or cleared', () => {
    const s = mem();
    expect(loadTierChoice(s)).toBeNull();
    saveTierChoice({ tier: 'int8', device: 'gpu' }, s);
    expect(loadTierChoice(s)).toEqual({ tier: 'int8', device: 'gpu' });
    saveTierChoice({ tier: 'fp16', device: 'cpu' }, s);
    expect(loadTierChoice(s)).toEqual({ tier: 'fp16', device: 'cpu' });
    saveTierChoice(null, s);
    expect(loadTierChoice(s)).toBeNull();
  });
  it('ignores junk', () => {
    const s = mem();
    s.setItem(IMAGEGEN_CHOICE_KEY, '{"tier":"fp64","device":"gpu"}');
    expect(loadTierChoice(s)).toBeNull();
    s.setItem(IMAGEGEN_CHOICE_KEY, 'nope');
    expect(loadTierChoice(s)).toBeNull();
  });
});
