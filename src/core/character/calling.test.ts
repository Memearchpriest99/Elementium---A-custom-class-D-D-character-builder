import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { newCharacter } from './character';
import { implementationFor } from './calling';
import { masterState, masterStep, subElementOptions } from './callingMaster';
import { callingEntries as callingEntriesOf } from './features';
import { validateCharacter } from './validate';
import { ENTRIES_BY_ID } from '../../data/summaries';

const D = loadGameData();
const master = implementationFor('master');
const wood = (over = {}) =>
  newCharacter({
    calling: 'master',
    el1: 'wood',
    elementPicks: ['el1'],
    mainElement: 'wood',
    level: 3,
    ...over,
  });

const metal = (over = {}) =>
  newCharacter({ calling: 'master', el1: 'metal', mainElement: 'metal', level: 3, ...over });

describe('Master Calling data', () => {
  it('gives every sub-element 4 Imprints with a unique id, and Wood only Aspects', () => {
    for (const sub of D.calling.elements.wood!.subElements) {
      expect(sub.imprints).toHaveLength(4);
      expect(new Set(sub.imprints.map((i) => i.id)).size).toBe(4);
      expect(sub.kind).toBe('aspect');
      expect(sub.rite).toBe('communion');
    }
  });
  it('Metal has a physical Form (Practice) and a spiritual Aspect (Communion), 4 Imprints each', () => {
    const subs = D.calling.elements.metal!.subElements;
    expect(subs.map((s) => [s.id, s.kind, s.rite])).toEqual([
      ['blade', 'form', 'practice'],
      ['war', 'aspect', 'communion'],
    ]);
    for (const sub of subs) {
      expect(sub.imprints).toHaveLength(4);
      expect(new Set(sub.imprints.map((i) => i.id)).size).toBe(4);
    }
  });
  it('a Metal Master picks Blade or War and a completed Practice grants the Imprint', () => {
    expect(subElementOptions(metal(), D).map((s) => s.id)).toEqual(['blade', 'war']);
    const e = master.entries(
      metal({ level: 15, subElement: 'blade', riteSubElement: 'blade', imprint: 'aegis' }),
      D,
    );
    expect(e.some((x) => /Endless Armory/.test(x.heading) && /interposes/.test(x.text))).toBe(true);
  });
  it('only offers sub-elements to a Master of a drafted element', () => {
    expect(subElementOptions(wood(), D).map((s) => s.id)).toEqual(['animal', 'knowledge']);
    expect(subElementOptions(wood({ calling: 'weaver' }), D)).toEqual([]);
    expect(subElementOptions(wood({ el1: 'light' }), D)).toEqual([]);
  });
});

const water = (over = {}) =>
  newCharacter({ calling: 'master', el1: 'water', mainElement: 'water', level: 3, ...over });

const fire = (over = {}) =>
  newCharacter({ calling: 'master', el1: 'fire', mainElement: 'fire', level: 3, ...over });

const earth = (over = {}) =>
  newCharacter({ calling: 'master', el1: 'earth', mainElement: 'earth', level: 3, ...over });

describe('Earth Calling', () => {
  it('has Sand and Glass (Forms, Practice) and Space and Gravitation (Aspects, Communion), two Imprints each', () => {
    const subs = D.calling.elements.earth!.subElements;
    expect(subs.map((s) => [s.id, s.kind, s.rite])).toEqual([
      ['sand', 'form', 'practice'],
      ['glass', 'form', 'practice'],
      ['space', 'aspect', 'communion'],
      ['gravitation', 'aspect', 'communion'],
    ]);
    for (const sub of subs) {
      expect(sub.imprints).toHaveLength(2);
      expect(new Set(sub.imprints.map((i) => i.id)).size).toBe(2);
    }
    expect(subElementOptions(earth(), D).map((s) => s.id)).toEqual([
      'sand',
      'glass',
      'space',
      'gravitation',
    ]);
  });
  it('a completed Practice grants a Glass Imprint, Body and Apex', () => {
    const e = master.entries(
      earth({ level: 15, subElement: 'glass', riteSubElement: 'glass', imprint: 'mirror' }),
      D,
    );
    expect(e.some((x) => /Faceted Heart/.test(x.heading) && /120 feet/.test(x.text))).toBe(true);
    expect(e.some((x) => /Crystal Form/.test(x.heading))).toBe(true);
  });
  it('a completed Communion grants a Gravitation Imprint', () => {
    const e = master.entries(
      earth({
        level: 15,
        subElement: 'gravitation',
        riteSubElement: 'gravitation',
        imprint: 'anchor',
      }),
      D,
    );
    expect(
      e.some((x) => /Singularity/.test(x.heading) && /allies within 10 feet/.test(x.text)),
    ).toBe(true);
  });
});

const air = (over = {}) =>
  newCharacter({ calling: 'master', el1: 'air', mainElement: 'air', level: 3, ...over });

describe('Air Calling', () => {
  it('has Sound (Form, Practice) and Trickery (Aspect, Communion), four Imprints each', () => {
    const subs = D.calling.elements.air!.subElements;
    expect(subs.map((s) => [s.id, s.kind, s.rite])).toEqual([
      ['sound', 'form', 'practice'],
      ['trickery', 'aspect', 'communion'],
    ]);
    for (const sub of subs) {
      expect(sub.imprints).toHaveLength(4);
      expect(new Set(sub.imprints.map((i) => i.id)).size).toBe(4);
    }
    expect(subElementOptions(air(), D).map((s) => s.id)).toEqual(['sound', 'trickery']);
  });
  it('a completed Practice grants a Sound Imprint, Body and Apex', () => {
    const e = master.entries(
      air({ level: 15, subElement: 'sound', riteSubElement: 'sound', imprint: 'echo' }),
      D,
    );
    expect(e.some((x) => /Resonance/.test(x.heading))).toBe(true);
    expect(e.some((x) => /Sounding Form/.test(x.heading))).toBe(true);
    expect(e.some((x) => /Crescendo/.test(x.heading) && /120 feet/.test(x.text))).toBe(true);
  });
  it('a completed Communion grants a Trickery Imprint', () => {
    const e = master.entries(
      air({ level: 15, subElement: 'trickery', riteSubElement: 'trickery', imprint: 'veil' }),
      D,
    );
    expect(e.some((x) => /Mirage/.test(x.heading))).toBe(true);
    expect(e.some((x) => /Masquerade/.test(x.heading) && /three creatures/.test(x.text))).toBe(
      true,
    );
  });
});

describe('Fire Calling', () => {
  it('has Plasma and Ash (Forms, Practice) and Arcana and Dragon (Aspects, Communion), two Imprints each', () => {
    const subs = D.calling.elements.fire!.subElements;
    expect(subs.map((s) => [s.id, s.kind, s.rite])).toEqual([
      ['plasma', 'form', 'practice'],
      ['ash', 'form', 'practice'],
      ['arcana', 'aspect', 'communion'],
      ['dragon', 'aspect', 'communion'],
    ]);
    for (const sub of subs) {
      expect(sub.imprints).toHaveLength(2);
      expect(new Set(sub.imprints.map((i) => i.id)).size).toBe(2);
    }
    expect(subElementOptions(fire(), D).map((s) => s.id)).toEqual([
      'plasma',
      'ash',
      'arcana',
      'dragon',
    ]);
  });
  it('a completed Practice grants a Plasma Imprint, Body and Apex', () => {
    const e = master.entries(
      fire({ level: 15, subElement: 'plasma', riteSubElement: 'plasma', imprint: 'arc' }),
      D,
    );
    expect(e.some((x) => /Stellar Core/.test(x.heading) && /jumps to up to two/.test(x.text))).toBe(
      true,
    );
    expect(e.some((x) => /Plasma Form/.test(x.heading))).toBe(true);
  });
  it('a completed Communion grants a Dragon Imprint', () => {
    const e = master.entries(
      fire({ level: 15, subElement: 'dragon', riteSubElement: 'dragon', imprint: 'gold' }),
      D,
    );
    expect(
      e.some((x) => /Ancient Presence/.test(x.heading) && /frightened or charmed/.test(x.text)),
    ).toBe(true);
  });
});

describe('Water Calling', () => {
  it('has Ice (a Form, Practice) and Blood (an Aspect, Communion), 4 Imprints each', () => {
    const subs = D.calling.elements.water!.subElements;
    expect(subs.map((s) => [s.id, s.kind, s.rite])).toEqual([
      ['ice', 'form', 'practice'],
      ['blood', 'aspect', 'communion'],
    ]);
    for (const sub of subs) {
      expect(sub.imprints).toHaveLength(4);
      expect(new Set(sub.imprints.map((i) => i.id)).size).toBe(4);
    }
    expect(subElementOptions(water(), D).map((s) => s.id)).toEqual(['ice', 'blood']);
  });
  it('a completed Practice grants an Ice Imprint, Body and Apex', () => {
    const e = master.entries(
      water({ level: 15, subElement: 'ice', riteSubElement: 'ice', imprint: 'glacier' }),
      D,
    );
    expect(e.some((x) => /Permafrost/.test(x.heading) && /\+2/.test(x.text))).toBe(true);
    expect(e.some((x) => /Glacial Form/.test(x.heading))).toBe(true);
  });
  it('a completed Communion grants a Blood Imprint', () => {
    const e = master.entries(
      water({ level: 15, subElement: 'blood', riteSubElement: 'blood', imprint: 'puppeteer' }),
      D,
    );
    expect(e.some((x) => /Sovereign Pulse/.test(x.heading) && /advantage/.test(x.text))).toBe(true);
  });
});

describe('masterState / Master entries', () => {
  it('is nothing before level 3 or without a sub-element', () => {
    expect(masterState(wood({ level: 2, subElement: 'animal' }), D)).toBeNull();
    expect(masterState(wood(), D)).toBeNull();
  });
  it('ignores a sub-element that belongs to another element', () => {
    expect(masterState(wood({ el1: 'fire', subElement: 'animal' }), D)).toBeNull();
  });
  it('unlocks features by level', () => {
    const at = (level: number, over = {}) =>
      master.entries(
        wood({ level, subElement: 'animal', riteSubElement: 'animal', imprint: 'wolf', ...over }),
        D,
      ).length;
    expect([at(3), at(7), at(10), at(14), at(15)]).toEqual([2, 3, 4, 5, 6]);
  });
  it('Unawakened (no rite) gets the dormant spark only: no Imprint, Body or Apex', () => {
    const e = master.entries(wood({ level: 15, subElement: 'animal' }), D);
    expect(e.map((x) => x.heading).join('|')).toMatch(/Unawakened/);
    expect(e.some((x) => /Wild Heart|Beast-Bark/.test(x.heading))).toBe(false);
    expect(masterState(wood({ level: 15, subElement: 'animal' }), D)!.unawakened).toBe(true);
  });
  it('a completed rite gives the Imprint, Body and Apex together', () => {
    const e = master.entries(
      wood({ level: 15, subElement: 'animal', riteSubElement: 'animal', imprint: 'serpent' }),
      D,
    );
    expect(
      e.some((x) => /Wild Heart/.test(x.heading) && /ignores immunity to poison/.test(x.text)),
    ).toBe(true);
  });
});

describe('validation', () => {
  const issues = (c: ReturnType<typeof wood>) =>
    validateCharacter(c, D)
      .filter((i) => i.step === 'affinity' && !/Resistance/.test(i.message))
      .map((i) => i.message);
  it('asks for a sub-element at level 3, but not for undrafted elements', () => {
    expect(issues(wood()).join()).toMatch(/sub-element/);
    expect(issues(wood({ el1: 'light' }))).toEqual([]);
  });
  it('asks for an Imprint only once the rite is marked done', () => {
    expect(issues(wood({ level: 10, subElement: 'animal' }))).toEqual([]);
    expect(
      issues(wood({ level: 10, subElement: 'animal', riteSubElement: 'animal' })).join(),
    ).toMatch(/Imprint/);
    expect(
      issues(wood({ level: 10, subElement: 'animal', riteSubElement: 'animal', imprint: 'bear' })),
    ).toEqual([]);
  });
});

describe('Master behind the Calling interface', () => {
  const master = implementationFor('master');
  const fire = (over = {}) =>
    newCharacter({ calling: 'master', el1: 'fire', mainElement: 'fire', level: 3, ...over });

  it('openChoices lists the sub-element from level 3, then the Imprint once the Rite is complete', () => {
    expect(master.openChoices(fire(), D)).toEqual(['Level 3: choose your sub-element']);
    const rite = fire({ level: 10, subElement: 'plasma', riteSubElement: 'plasma' });
    expect(master.openChoices(rite, D)).toEqual(['Level 10: choose your Imprint']);
    expect(master.openChoices(fire({ level: 10, subElement: 'plasma' }), D)).toEqual([]);
  });

  it('openChoices is empty for another Calling and below the Discovery level', () => {
    expect(master.openChoices(fire({ calling: 'weaver' }), D)).toEqual([]);
    expect(master.openChoices(fire({ level: 2 }), D)).toEqual([]);
  });

  it('clearStale keeps a legal Master choice and clears a stale one, naming it', () => {
    const ok = fire({ subElement: 'plasma' });
    expect(master.clearStale(ok, D)).toEqual({ character: ok, cleared: [] });
    const stale = master.clearStale(
      fire({ level: 10, subElement: 'plasma', riteSubElement: 'ash', imprint: 'arc' }),
      D,
    );
    expect(stale.cleared).toEqual(['Master Rite and Imprint']);
    expect(stale.character).toMatchObject({
      subElement: 'plasma',
      riteSubElement: null,
      imprint: null,
    });
  });

  it('clearStale clears every Master field, under the Master choices label, for another Calling', () => {
    const left = master.clearStale(
      fire({ calling: 'weaver', subElement: 'plasma', riteSubElement: 'plasma', imprint: 'arc' }),
      D,
    );
    expect(left.cleared).toEqual(['Master choices']);
    expect(left.character).toMatchObject({ subElement: null, riteSubElement: null, imprint: null });
  });

  it('entries are the sheet entries in level order, and empty for another Calling', () => {
    const c = fire({ level: 15, subElement: 'plasma', riteSubElement: 'plasma', imprint: 'arc' });
    expect(master.entries(c, D)).toEqual(callingEntriesOf(c, D));
    expect(master.entries(fire({ calling: 'weaver', level: 15 }), D)).toEqual([]);
  });
});

describe('masterStep (the Master part of the Calling step)', () => {
  it('is null for another Calling and below the Discovery level', () => {
    expect(masterStep(fire({ calling: 'weaver', level: 3 }), D)).toBeNull();
    expect(masterStep(fire({ level: 2 }), D)).toBeNull();
  });
  it('offers the sub-elements, with no state until one is chosen', () => {
    const step = masterStep(fire({ level: 3 }), D)!;
    expect(step.options.map((s) => s.id)).toEqual(subElementOptions(fire(), D).map((s) => s.id));
    expect(step.state).toBeNull();
  });
  it('below the Rite level a stale Imprint is not shown, even with the Rite sub-element set', () => {
    const plasma = subElementOptions(fire(), D).find((s) => s.id === 'plasma')!;
    const stale = masterStep(
      fire({
        level: 9,
        subElement: 'plasma',
        riteSubElement: 'plasma',
        imprint: plasma.imprints[0]!.id,
      }),
      D,
    )!;
    expect(stale.state).toMatchObject({ imprint: null, unawakened: false });
    expect(stale.showRite).toBe(false);
    expect(stale.showImprint).toBe(false);
  });
});

describe('calling entries name the rules text they show', () => {
  it('each entry has a rule id that is enumerated and whose text it shows, or no rule (a joined or derived text)', () => {
    const chars = [
      metal({ level: 15, subElement: 'blade', riteSubElement: 'blade', imprint: 'aegis' }),
      newCharacter({ calling: 'weaver', el1: 'wood', el2: 'fire', mainElement: 'wood', level: 15 }),
      newCharacter({ calling: 'spirit', level: 14, spiritPicks: ['light', 'dark'] }),
    ];
    const all = chars.flatMap((c) => callingEntriesOf(c, D));
    expect(all.length).toBeGreaterThan(0);
    expect(all.some((e) => e.rule !== null)).toBe(true);
    for (const e of all) {
      expect(e).toHaveProperty('rule');
      if (e.rule === null) continue;
      const entry = ENTRIES_BY_ID.get(e.rule);
      expect(entry, e.rule).toBeDefined();
      expect(e.text.toLowerCase()).toContain(entry!.text.toLowerCase());
    }
  });
});

describe('masterStep view-model for the Rite and Imprint', () => {
  it('shows no Rite or Imprint below the Rite level, and the Rite with its label at the level', () => {
    const sub = subElementOptions(fire(), D).find((s) => s.id === 'plasma')!;
    const below = masterStep(fire({ level: 9, subElement: 'plasma' }), D)!;
    expect(below.showRite).toBe(false);
    expect(below.showImprint).toBe(false);
    const at = masterStep(fire({ level: 10, subElement: 'plasma' }), D)!;
    expect(at.showRite).toBe(true);
    expect(at.riteLabel).toBe(sub.rite === 'practice' ? 'Practice' : 'Communion');
    expect(at.riteDone).toBe(false);
    expect(at.showImprint).toBe(false);
    expect(at.imprints.map((i) => i.id)).toEqual(sub.imprints.map((i) => i.id));
  });

  it('the Rite is done, and the Imprint shows, only once the Rite is completed for this sub-element', () => {
    const done = masterStep(
      fire({ level: 10, subElement: 'plasma', riteSubElement: 'plasma' }),
      D,
    )!;
    expect(done.riteDone).toBe(true);
    expect(done.showImprint).toBe(true);
    expect(done.riteLabel).not.toBeNull();
  });

  it('shows no Rite before a sub-element is chosen', () => {
    const none = masterStep(fire({ level: 10 }), D)!;
    expect(none.showRite).toBe(false);
    expect(none.riteLabel).toBeNull();
    expect(none.imprints).toEqual([]);
  });
});
