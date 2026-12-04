import { describe, expect, it } from 'vitest';
import abilitiesJson from '../data/abilities.json';
import callingJson from '../data/class/masterCalling.json';
import classJson from '../data/class/elementium.json';
import { TUNING, dice } from './elementium/tuning';

/**
 * `TUNING` restates numbers written in the node text. These tests read the text and compare it with the default of each knob, so a change in
 * the data that is not copied into the sim fails here instead of silently pricing the old number.
 *
 * Not checkable against text (sim assumptions, listed so nobody looks for them): `beastDownPerFight` (how often the persistent beast has been
 * destroyed, a day-model guess) and `bodyEnabled` (a switch for pricing the Body, not a number).
 */
const abilities = abilitiesJson as Record<string, { name: string; text: string }>;
const text = (id: string) => abilities[id]!.text;

/** Every string in a JSON value, so a feature can be found by what it says wherever it sits in the Calling data. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
  return out;
}
const calling = strings(callingJson);
const cls = strings(classJson);
const find = (list: string[], re: RegExp) => {
  const hit = list.find((s) => re.test(s));
  if (!hit) throw new Error(`no text matches ${re}`);
  return hit;
};
const WORDS: Record<string, number> = { half: 0.5, third: 1 / 3, quarter: 0.25 };

describe('TUNING defaults match the numbers in the data text', () => {
  it('Searing Bolt: the extra die', () => {
    const t = text('outer-fire-damage-b');
    const m = /extra (\d+)d(\d+) damage/.exec(t);
    const flat = /deals (\d+) extra damage/.exec(t);
    expect(TUNING.searing).toEqual(
      m ? dice(Number(m[1]), Number(m[2])) : { avg: Number(flat![1]), max: Number(flat![1]) },
    );
  });
  it('Cinder Bolts: half the proficiency bonus', () => {
    const m = /equal to (half|a third) your proficiency bonus/.exec(text('element-ring-fire-1'))!;
    expect(TUNING.cinderShare).toBeCloseTo(WORDS[m[1] === 'a third' ? 'third' : m[1]!]!, 9);
    expect(text('element-ring-fire-1')).toContain('rounded up');
  });
  it('Searing Aftermath: a sixth of the level, one chi back, once per Blast', () => {
    const t = text('element-fire-flame-4');
    expect(/a sixth of your Elementium level \(rounded up\)/.test(t)).toBe(true);
    expect(TUNING.aftermathMult).toBeCloseTo(1 / 6, 9);
    expect(/restore (\d+) chi \(once per Blast\)/.exec(t)![1]).toBe(String(TUNING.refundCap));
    expect(/next two turns/.test(t)).toBe(true);
  });
  it('Inferno Bolts: 1d4 fire damage per turn', () => {
    const m = /takes (\d+)d(\d+) fire damage at the start of each of its turns/.exec(
      text('element-fire-flame-0'),
    )!;
    expect(TUNING.infernoDmg).toBe(dice(Number(m[1]), Number(m[2])).avg);
  });
  it('Overheat: once per long rest', () => {
    expect(text('element-fire-flame-2')).toContain('Once per long rest');
    expect(TUNING.overheatUses).toBe(1);
  });
  it('Blade Swarm: half the proficiency bonus rounded down, d4', () => {
    const t = find(calling, /Bend metal into a swarm of floating blades/);
    expect(t).toContain('half your proficiency bonus (rounded down)');
    for (const prof of [2, 3, 4, 5, 6]) expect(TUNING.blade.count(prof)).toBe(Math.floor(prof / 2));
    const m = /dealing (\d+)d(\d+) slashing damage/.exec(t)!;
    expect(m[1]).toBe('1');
    for (const level of [3, 10, 18]) expect(TUNING.blade.base(level)).toBe(Number(m[2]));
  });
  it('Archivist: the studied-type bonus is once on each of your turns', () => {
    expect(find(calling, /name its creature type/)).toContain('Once on each of your turns');
    expect(TUNING.archivistPerTurn).toBe(true);
  });
  it('the Wolf Apex second beast does not attack', () => {
    expect(find(calling, /summon a second beast/)).toContain('only one of them makes attacks');
    expect(TUNING.secondBeastAttacks).toBe(0);
  });
  it('the Bonus Action bolt is free before level 5 and costs 1 chi after', () => {
    expect(
      find(cls, /spend 1 chi point to use Elemental Bending \(either mode\) as a Bonus Action/),
    ).toContain('before level 5 this costs no chi');
    expect(TUNING.freeBonusBoltBelow).toBe(5);
  });
  it('Elemental Body exists, costs 5 chi and gives twice the level in temporary hit points', () => {
    const body = (
      classJson as { features?: { name: string; level?: number; text: string }[] }
    ).features?.find((f) => f.name === 'Elemental Body');
    const t = body?.text ?? find(cls, /spend 5 chi points to transform your body/);
    expect(t).toContain('spend 5 chi points');
    expect(t).toContain('temporary hit points equal to twice your Elementium level');
    expect(TUNING.bodyEnabled).toBe(true);
  });
});
