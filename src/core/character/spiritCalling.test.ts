import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { newCharacter } from './character';
import { implementationFor } from './calling';
import {
  spiritLean,
  spiritMixOptions,
  spiritPicksNeeded,
  spiritRank,
  spiritStep,
  spiritTasteSideOf,
  spiritTurningOptions,
} from './callingSpirit';
import { validateCharacter } from './validate';

const D = loadGameData();
const SPIRIT = implementationFor('spirit');
const spirit = (over = {}) =>
  newCharacter({
    calling: 'spirit',
    el1: 'light',
    el2: 'dark',
    mainElement: 'light',
    level: 3,
    ...over,
  });
const names = (c: ReturnType<typeof spirit>) => SPIRIT.entries(c, D).map((e) => e.heading);

describe('Spirit Calling data', () => {
  // that these are the same 24 mixes the sim balances is checked in src/sim/spirit.test.ts
  it('has 24 mixes, two per element and side', () => {
    expect(D.spirit.dip).toHaveLength(24);
    for (const side of ['light', 'dark'] as const)
      for (const el of ['earth', 'fire', 'metal', 'water', 'wood', 'air']) {
        expect(
          D.spirit.dip.filter((m) => m.side === side && m.element === el),
          `${side} ${el}`,
        ).toHaveLength(2);
      }
  });
  it('names each mix once, with no markdown left in any text', () => {
    const all = [...D.spirit.dip.map((m) => m.name), ...D.spirit.dip.map((m) => m.id)];
    expect(new Set(all).size).toBe(all.length);
    expect(JSON.stringify(D.spirit)).not.toMatch(/\*/);
  });
  it('has a second taste for each of the six base elements and the levels the sim uses', () => {
    expect(Object.keys(D.spirit.tastes).sort()).toEqual([
      'air',
      'earth',
      'fire',
      'metal',
      'water',
      'wood',
    ]);
    expect(D.spirit.levels).toEqual({ aspect: 3, deepening: 7, turning: 10, body: 14, apex: 15 });
    expect(D.spirit.picks.map((p) => p.level)).toEqual([3, 7, 14]);
  });
  it('gives the picks the names the sim models', () => {
    expect(D.spirit.picks.map((p) => [p.light.name, p.dark.name])).toEqual([
      ['Benediction', 'Withering Gaze'],
      ['Clear Sight', 'Long Shadow'],
      ['Dawnlight Mantle', 'Duskveil Mantle'],
    ]);
    expect(D.spirit.turnings.twilight.apex.name).toBe('Eclipse');
  });
});

describe('the Spirit builder queries (Rank, lean, Turning, Dip mix, taste side)', () => {
  it('is zero for anyone who is not a Spirit', () => {
    expect(spiritRank(spirit({ calling: 'master', spiritPicks: ['light'] }), D, 'light')).toBe(0);
  });
  it('lets an uneven split take only its own Turning and an even split any of the three', () => {
    expect(spiritTurningOptions(spirit({ level: 10, spiritPicks: ['light', 'light'] }))).toEqual([
      'dawn',
    ]);
    expect(spiritTurningOptions(spirit({ level: 10, spiritPicks: ['dark', 'dark'] }))).toEqual([
      'dusk',
    ]);
    expect(spiritTurningOptions(spirit({ level: 10, spiritPicks: ['light', 'dark'] }))).toEqual([
      'dawn',
      'dusk',
      'twilight',
    ]);
    expect(spiritTurningOptions(spirit({ level: 10, spiritPicks: ['light'] }))).toEqual([]);
  });
  it('offers the Dip mixes of the leaning side, or both at an even split', () => {
    const sides = (picks: ('light' | 'dark')[]) =>
      new Set(spiritMixOptions(spirit({ level: 7, spiritPicks: picks }), D).map((m) => m.side));
    expect([...sides(['light', 'light'])]).toEqual(['light']);
    expect([...sides(['dark', 'dark'])]).toEqual(['dark']);
    expect(sides(['light', 'dark']).size).toBe(2);
    expect(spiritLean(spirit({ spiritPicks: ['light', 'dark'] }))).toBe('even');
  });
  it("takes the second taste's side from the Turning, or from the choice at Twilight", () => {
    expect(spiritTasteSideOf(spirit({ spiritTurning: 'dawn' }))).toBe('light');
    expect(spiritTasteSideOf(spirit({ spiritTurning: 'dusk' }))).toBe('dark');
    expect(spiritTasteSideOf(spirit({ spiritTurning: 'twilight', spiritTasteSide: 'dark' }))).toBe(
      'dark',
    );
  });
  it('needs one pick per beat reached (3, 7, 14)', () => {
    expect(spiritPicksNeeded(spirit({ level: 14 }), D)).toBe(3);
    expect(spiritPicksNeeded(spirit({ level: 2 }), D)).toBe(0);
  });
});

describe('the Spirit step view (what the builder renders)', () => {
  it('is absent below the Aspect level and for other Callings', () => {
    expect(spiritStep(spirit({ level: 2 }), D)).toBeNull();
    expect(spiritStep(spirit({ calling: 'master', subElement: 'animal' }), D)).toBeNull();
  });
  it('enables a beat only once every earlier beat is picked (picks are in order)', () => {
    expect(spiritStep(spirit({ level: 7 }), D)!.beats.map((b) => b.enabled)).toEqual([true, false]);
    expect(
      spiritStep(spirit({ level: 7, spiritPicks: ['dark'] }), D)!.beats.map((b) => b.enabled),
    ).toEqual([true, true]);
    expect(
      spiritStep(spirit({ level: 14, spiritPicks: ['dark'] }), D)!.beats.map((b) => b.enabled),
    ).toEqual([true, true, false]);
  });
  it('lists the beats reached with the pick made at each, and the Rank', () => {
    const v = spiritStep(spirit({ level: 7, spiritPicks: ['dark'] }), D)!;
    expect(v.beats.map((b) => [b.level, b.pick])).toEqual([
      [3, 'dark'],
      [7, null],
    ]);
    expect(v.picksNeeded).toBe(2);
    expect(v.rank).toEqual({ light: 0, dark: 1 });
  });
  it('shows the Dip mix and the Turning only once two picks are made, and the taste side only at Twilight', () => {
    const one = spiritStep(spirit({ level: 10, spiritPicks: ['light'] }), D)!;
    expect(one.showMix).toBe(false);
    expect(one.showTurning).toBe(false);
    const two = spiritStep(
      spirit({ level: 15, spiritPicks: ['light', 'dark'], spiritTurning: 'twilight' }),
      D,
    )!;
    expect(two.showMix).toBe(true);
    expect(two.showTurning).toBe(true);
    expect(two.showTaste).toBe(true);
    expect(two.showTasteSide).toBe(true);
    const dawn = spiritStep(
      spirit({ level: 15, spiritPicks: ['light', 'dark'], spiritTurning: 'dawn' }),
      D,
    )!;
    expect(dawn.showTasteSide).toBe(false);
  });
});

describe('the Spirit Calling on the sheet and the PDF reference page (through the interface)', () => {
  it('shows nothing below level 3 and the Aspect with its Rank at level 3', () => {
    expect(SPIRIT.entries(spirit({ level: 2 }), D)).toEqual([]);
    const e = SPIRIT.entries(spirit({ spiritPicks: ['light'] }), D);
    expect(e[0]!.heading).toMatch(/Aspect/);
    expect(e[0]!.text).toMatch(/Your Rank: Dawn 1, Dusk 0/);
  });
  it('adds the pick and its Twist at level 3, the mix at 7, the Turning at 10, Body and Apex at 14-15, then Equilibrium and the taste', () => {
    const base = {
      spiritPicks: ['dark', 'dark', 'dark'],
      spiritTurning: 'dusk',
      spiritMix: 'hellfire',
      spiritTaste: 'fire',
    } as const;
    expect(names(spirit({ ...base, level: 3 })).join('|')).toMatch(
      /Withering Gaze.*\|Twist, Hollow/,
    );
    expect(names(spirit({ ...base, level: 7 })).join('|')).toMatch(/Long Shadow.*Hellfire/);
    expect(names(spirit({ ...base, level: 10 })).join('|')).toMatch(/Dusk Turning/);
    expect(names(spirit({ ...base, level: 14 })).join('|')).toMatch(/Duskveil Mantle.*Dusk Body/);
    const l15 = names(spirit({ ...base, level: 15 })).join('|');
    expect(l15).toMatch(/Nadir/);
    expect(l15).toMatch(/Equilibrium/);
    expect(l15).toMatch(/Taste of Fire/);
  });
  it('says so when the Turning has not been played', () => {
    expect(
      names(spirit({ level: 10, spiritPicks: ['light', 'light'], spiritMix: 'lotus' })).join('|'),
    ).toMatch(/Unplayed Turning/);
  });
  it('is empty for Masters, who keep their own Calling entries', () => {
    expect(
      SPIRIT.entries(
        newCharacter({
          calling: 'master',
          el1: 'wood',
          mainElement: 'wood',
          level: 3,
          subElement: 'animal',
        }),
        D,
      ),
    ).toEqual([]);
  });
});

describe('stale choices and open choices (through the interface)', () => {
  it('clears a pick above its level, and names it', () => {
    const r = SPIRIT.clearStale(spirit({ level: 2, spiritPicks: ['light'] }), D);
    expect(r.cleared).toEqual(['Spirit picks']);
    expect(r.character.spiritPicks).toEqual([]);
  });
  it('clears a Turning the picks no longer allow, and the Dip mix and taste below their levels', () => {
    const r = SPIRIT.clearStale(
      spirit({
        level: 14,
        spiritPicks: ['light', 'light', 'dark'],
        spiritTurning: 'dusk',
        spiritMix: 'hellfire',
        spiritTaste: 'fire',
      }),
      D,
    );
    // Hellfire is a Dark mix, so a light lean drops it; the taste waits for level 15.
    expect(r.cleared).toEqual(['Spirit Turning', 'Spirit Dip mix', 'Spirit second taste']);
    expect(r.character.spiritTurning).toBeNull();
    const low = SPIRIT.clearStale(
      spirit({ level: 6, spiritPicks: ['light', 'dark'], spiritMix: 'lotus', spiritTaste: 'fire' }),
      D,
    );
    expect(low.cleared).toEqual(['Spirit picks', 'Spirit Dip mix', 'Spirit second taste']);
  });
  it('clears every Spirit field for another Calling, under one label', () => {
    const r = SPIRIT.clearStale(
      spirit({ calling: 'master', spiritPicks: ['light'], spiritTurning: 'dawn' }),
      D,
    );
    expect(r.cleared).toEqual(['Spirit choices']);
    expect(r.character.spiritPicks).toEqual([]);
    expect(r.character.spiritTurning).toBeNull();
  });
  it('clears nothing from a complete Spirit', () => {
    const c = spirit({
      level: 18,
      spiritPicks: ['dark', 'dark', 'dark'],
      spiritMix: 'hellfire',
      spiritTurning: 'dusk',
      spiritTaste: 'fire',
    });
    expect(SPIRIT.clearStale(c, D)).toEqual({ character: c, cleared: [] });
  });
  it('lists no open choices for another Calling', () => {
    expect(SPIRIT.openChoices(spirit({ calling: 'master', elementPicks: ['el1'] }), D)).toEqual([]);
  });
});

describe('validation', () => {
  const issues = (c: ReturnType<typeof spirit>) =>
    validateCharacter(c, D)
      .filter((i) => i.step === 'affinity' && !/Resistance/.test(i.message))
      .map((i) => i.message);
  it('asks for a pick at level 3, and for the mix, the Turning and the taste when they unlock', () => {
    expect(issues(spirit()).join()).toMatch(/Level 3: choose a Light or Dark feature/);
    expect(issues(spirit({ spiritPicks: ['light'] }))).toEqual([]);
    expect(issues(spirit({ level: 7, spiritPicks: ['light', 'light'] })).join()).toMatch(/Dip mix/);
    expect(
      issues(spirit({ level: 10, spiritPicks: ['light', 'light'], spiritMix: 'lotus' })).join(),
    ).toMatch(/Turning/);
    expect(
      issues(
        spirit({
          level: 15,
          spiritPicks: ['light', 'light', 'light'],
          spiritMix: 'lotus',
          spiritTurning: 'dawn',
        }),
      ).join(),
    ).toMatch(/second taste/);
  });
  it('is satisfied by a complete level 18 Spirit, and by a Twilight one once it names the taste side', () => {
    const full = {
      level: 18,
      spiritPicks: ['dark', 'dark', 'dark'],
      spiritMix: 'hellfire',
      spiritTurning: 'dusk',
      spiritTaste: 'fire',
    } as const;
    expect(SPIRIT.openChoices(spirit(full), D)).toEqual([]);
    const tw = {
      level: 18,
      spiritPicks: ['light', 'dark', 'light'],
      spiritMix: 'holy-nova',
      spiritTurning: 'twilight',
      spiritTaste: 'water',
    } as const;
    expect(SPIRIT.openChoices(spirit(tw), D).join()).toMatch(/side your second taste/);
    expect(SPIRIT.openChoices(spirit({ ...tw, spiritTasteSide: 'light' }), D)).toEqual([]);
  });
  it('flags a Turning that does not match the picks', () => {
    expect(
      SPIRIT.openChoices(
        spirit({
          level: 10,
          spiritPicks: ['light', 'light'],
          spiritMix: 'lotus',
          spiritTurning: 'dusk',
        }),
        D,
      ).join(),
    ).toMatch(/does not match/);
    expect(issues(spirit({ calling: 'master', elementPicks: ['el1'] }))).toEqual([]);
  });
});
