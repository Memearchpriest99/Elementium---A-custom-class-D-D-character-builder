import { describe, expect, it } from 'vitest';
import { currentOf, damage, fitSize, heal, setCurrent, setTemp } from './hp';

describe('hit points', () => {
  it('typed current HP clamps to 0..max and full is stored as null', () => {
    const hp = { max: 12, currentHp: 5, tempHp: 3 };
    expect(setCurrent(hp, 7)).toEqual({ currentHp: 7 });
    expect(setCurrent(hp, 99)).toEqual({ currentHp: null });
    expect(setCurrent(hp, -4)).toEqual({ currentHp: 0 });
    expect(setCurrent(hp, Number.NaN)).toEqual({ currentHp: 0 });
  });

  it('a null current value means full hit points', () => {
    expect(currentOf({ max: 12, currentHp: null, tempHp: 0 })).toBe(12);
    expect(currentOf({ max: 12, currentHp: 5, tempHp: 0 })).toBe(5);
    expect(currentOf({ max: 12, currentHp: 40, tempHp: 0 })).toBe(12);
  });

  it('damage takes temporary hit points first, then current hit points', () => {
    expect(damage({ max: 12, currentHp: null, tempHp: 4 }, 3)).toEqual({
      tempHp: 1,
      currentHp: null,
    });
    expect(damage({ max: 12, currentHp: null, tempHp: 4 }, 6)).toEqual({
      tempHp: 0,
      currentHp: 10,
    });
  });

  it('damage never takes current hit points below 0', () => {
    expect(damage({ max: 12, currentHp: 2, tempHp: 0 }, 50)).toEqual({ tempHp: 0, currentHp: 0 });
  });

  it('healing stops at the maximum and stores null at full', () => {
    expect(heal({ max: 12, currentHp: 5, tempHp: 0 }, 3)).toEqual({ currentHp: 8 });
    expect(heal({ max: 12, currentHp: 5, tempHp: 0 }, 99)).toEqual({ currentHp: null });
  });

  it('temporary hit points never go negative and round down', () => {
    expect(setTemp(-3)).toBe(0);
    expect(setTemp(2.7)).toBe(2);
    expect(setTemp(Number.NaN)).toBe(0);
  });

  it('fits an image into a square no larger than the limit', () => {
    expect(fitSize(1024, 512, 512)).toEqual({ w: 512, h: 256 });
    expect(fitSize(200, 100, 512)).toEqual({ w: 200, h: 100 });
  });
});
