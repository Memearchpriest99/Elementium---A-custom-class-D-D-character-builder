import { describe, expect, it } from 'vitest';
import { BASE_ELEMENTS, isWeaverPair } from '../config';
import { loadGameData } from '../../data';
import { buildTree } from '../buildTree';
import { loadCharacter, newCharacter, type Character } from './character';
import { makeLegal } from './legal';
import { computeDerived, finalScores, scoresBeforeAsi } from './derived';
import { asiAbilityFull, featEligibility } from './feats';
import { boltsPerAction, immunitiesOf, resistanceOf, resistancesOf } from './features';
import { knownLanguages, languageIssues, languageSlots } from './languages';
import { adjust, defaultScores, isValidPointBuy, pointsLeft, pointsSpent } from './pointBuy';
import { classSkillOptions, saveChoiceOptions } from './proficiencies';
import { validateCharacter } from './validate';
import { equipmentIssues, equipmentLabels, optionBlocked, weaponChoices } from './equipment';

const D = loadGameData();
const T = buildTree();
const legal = (c: Character) => makeLegal(c, T, D).character;
const race = (id: string) => D.races.find((r) => r.id === id)!;

describe('Calling Next gate', () => {
  const base = () => legal(newCharacter({ name: 'A', raceId: 'dwarf-hill--phb' }));
  const open = (c: Character) =>
    validateCharacter(c, D).some(
      (i) => i.step === 'affinity' && /Choose your element/.test(i.message),
    );
  it('blocks after only picking a Calling, until the elements are chosen', () => {
    expect(open({ ...base(), calling: 'master' })).toBe(true);
    expect(open({ ...base(), calling: 'master', elementPicks: ['el1'] })).toBe(false);
    expect(open({ ...base(), calling: 'weaver', el2: 'earth', elementPicks: ['el1', 'el2'] })).toBe(
      true,
    );
    expect(open({ ...base(), calling: 'weaver', elementPicks: ['el1', 'el2', 'main'] })).toBe(
      false,
    );
    expect(open({ ...base(), calling: 'spirit' })).toBe(false);
  });
  it('treats an older save as already chosen', () => {
    expect(
      loadCharacter({ ...newCharacter(), elementPicks: undefined })!.elementPicks,
    ).toHaveLength(3);
  });
});

describe('snapshot data', () => {
  it('parses and has no unresolved tags', () => {
    expect(D.races.length).toBeGreaterThan(50);
    expect(D.backgrounds.length).toBeGreaterThan(20);
    expect(D.feats.length).toBeGreaterThan(30);
    expect(JSON.stringify([D.races, D.backgrounds, D.feats])).not.toContain('{@');
  });
  it('includes the PHB races, variant human and core feats', () => {
    for (const id of [
      'human--phb',
      'human-variant--phb',
      'dwarf-hill--phb',
      'half-elf--phb',
      'tiefling--phb',
    ]) {
      expect(race(id), id).toBeTruthy();
    }
    expect(D.feats.find((f) => f.id === 'resilient--phb')).toBeTruthy();
    expect(D.backgrounds.find((b) => b.id === 'acolyte--phb')).toBeTruthy();
  });
  it('excludes 2024 sources', () => {
    expect(D.races.some((r) => r.source === 'XPHB')).toBe(false);
  });
});

describe('class table', () => {
  it('keeps the proficiency, chakra and ASI progression', () => {
    const t = D.cls.levelTable;
    expect(t).toHaveLength(20);
    expect(t[0]).toMatchObject({ level: 1, prof: 2, chakra: 0 });
    expect(t[19]).toMatchObject({ level: 20, prof: 6, chakra: 20 });
    expect(
      t.filter((r) => r.features.includes('Ability Score Improvement')).map((r) => r.level),
    ).toEqual(D.cls.asiLevels);
  });
});

describe('Elemental Bending', () => {
  const b = D.cls.elementBending;
  it('defines all 8 elements with damage choices, an additional effect and utilities', () => {
    expect(Object.keys(b.elements).sort()).toEqual([
      'air',
      'dark',
      'earth',
      'fire',
      'light',
      'metal',
      'water',
      'wood',
    ]);
    for (const e of Object.values(b.elements)) {
      expect(e.damage.length).toBeGreaterThan(0);
      expect(e.effect.length).toBeGreaterThan(10);
      expect(e.utilities.length).toBeGreaterThanOrEqual(3);
    }
    expect([b.die, b.range]).toEqual(['1d8', 30]);
  });
  it('damage types: Air is lightning, thunder or bludgeoning; Wood is bludgeoning or poison', () => {
    expect(b.elements.air!.damage).toEqual(['lightning', 'thunder', 'bludgeoning']);
    expect(b.elements.wood!.damage).toEqual(['bludgeoning', 'poison']);
  });
  it('uses Air and Chakra naming throughout the class data', () => {
    const text = JSON.stringify(D.cls);
    expect(text).not.toMatch(/Wind|Chakras|chakras|rider/);
  });
  it('bolt attack is proficiency + main ability modifier', () => {
    const c = newCharacter({
      level: 5,
      calling: 'master',
      el1: 'fire',
      mainElement: 'fire',
      baseScores: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 15 },
    });
    expect(computeDerived(c, D).boltAttack).toBe(3 + 2);
    const spirit = legal(
      newCharacter({
        level: 1,
        calling: 'spirit',
        baseScores: { str: 8, dex: 8, con: 8, int: 8, wis: 14, cha: 8 },
      }),
    );
    expect(computeDerived(spirit, D).boltAttack).toBe(2 + 2);
  });
});

describe('languages', () => {
  const lang = (id: string) => D.races.find((r) => r.id === id)!.languages;
  it('reads fixed and chosen languages from the 2014 data', () => {
    expect(lang('human--phb')).toMatchObject({ fixed: ['common'], standard: 1 });
    expect(lang('elf-high--phb')).toMatchObject({ fixed: ['common', 'elvish'], standard: 1 });
    expect(lang('tiefling--phb').fixed).toEqual(['common', 'infernal']);
    expect(lang('dwarf-hill--phb').fixed).toEqual(['common', 'dwarvish']);
    expect(D.backgrounds.find((b) => b.id === 'acolyte--phb')!.languages.standard).toBe(2);
  });
  it('race-specific languages come from the race text; races without data assume Common + 1', () => {
    expect(lang('aarakocra--eepc').fixed).toEqual(
      expect.arrayContaining(['common', 'auran', 'aarakocra']),
    );
    expect(lang('goblin--mpmm')).toMatchObject({ fixed: ['common'], any: 1, assumed: true });
    expect(JSON.stringify(D.races.map((r) => r.languages))).not.toMatch(/your choice/);
  });
  it('slots, known languages and validation', () => {
    const race = D.races.find((r) => r.id === 'elf-high--phb')!,
      bg = D.backgrounds.find((b) => b.id === 'acolyte--phb')!;
    expect(languageSlots(race, bg)).toHaveLength(3); // 1 from the race, 2 from the background
    const base = newCharacter({ raceId: race.id, backgroundId: bg.id });
    expect(languageIssues(base, race, bg)).toHaveLength(3);
    const ok = { ...base, languages: ['dwarvish', 'giant', 'orc'] };
    expect(languageIssues(ok, race, bg)).toEqual([]);
    expect(knownLanguages(ok, race, bg).sort()).toEqual([
      'common',
      'dwarvish',
      'elvish',
      'giant',
      'orc',
    ]);
    expect(languageIssues({ ...base, languages: ['elvish', 'giant', 'orc'] }, race, bg)[0]).toMatch(
      /already known/,
    ); // elvish is granted
    expect(
      languageIssues({ ...base, languages: ['dwarvish', 'dwarvish', 'orc'] }, race, bg)[0],
    ).toMatch(/already known/);
    expect(
      languageIssues({ ...base, languages: ['abyssal', 'giant', 'orc'] }, race, bg)[0],
    ).toMatch(/not allowed/); // not a standard language
  });
});

describe('Chi', () => {
  it('maximum is level + proficiency bonus; short rest raises to half rounded up', () => {
    for (const [level, max] of [
      [1, 3],
      [4, 6],
      [5, 8],
      [20, 26],
    ] as const) {
      const x = computeDerived(newCharacter({ level }), D).chi;
      expect(x.max).toBe(max);
      expect(x.shortRestFloor).toBe(Math.ceil(max / 2));
    }
  });
  it('costs 1 chi for the Ward and for a Bonus Action Bending', () => {
    expect([D.cls.chi.wardCost, D.cls.chi.bonusActionCost, D.cls.elementalWard.cost]).toEqual([
      1, 1, 1,
    ]);
  });
});

describe('level 2: Chakra and Elemental Ward', () => {
  it('lists both features at level 2', () => {
    expect(D.cls.levelTable[1]!.features).toEqual(['Chakra', 'Elemental Ward', 'Elemental Stride']);
    expect(D.cls.levelTable[0]!.features).toEqual([
      'Elemental Calling',
      'Elemental Bending',
      'Chi',
    ]);
    expect(D.cls.features.map((f) => f.name)).toEqual(
      expect.arrayContaining(['Chakra', 'Elemental Ward']),
    );
  });
  it('ward reduction is 1d8 + main modifier + level, with a proficiency bonus on matching damage types', () => {
    const base = {
      calling: 'weaver' as const,
      el1: 'fire' as const,
      el2: 'earth' as const,
      mainElement: 'fire' as const,
    };
    expect(computeDerived(newCharacter({ ...base, level: 1 }), D).ward).toBeNull();
    const w = computeDerived(newCharacter({ ...base, level: 5 }), D).ward!;
    // default scores of 8 give a -1 modifier: flat = -1 + level 5; match adds proficiency (+3)
    expect([w.flat, w.matchFlat]).toEqual([4, 7]);
    expect(w.wardTypes.sort()).toEqual(['bludgeoning', 'fire', 'piercing', 'slashing']);
  });
});

describe('point buy', () => {
  it('costs 27 for the standard array-ish spreads', () => {
    expect(pointsSpent({ str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 })).toBe(27);
    expect(pointsSpent({ str: 13, dex: 13, con: 13, int: 12, wis: 12, cha: 12 })).toBe(27);
    expect(pointsLeft(defaultScores())).toBe(27);
  });
  it('refuses to go over budget or past 15 / under 8', () => {
    let s = defaultScores();
    for (let i = 0; i < 20; i++) s = adjust(s, 'str', 1);
    expect(s.str).toBe(15);
    expect(adjust(defaultScores(), 'dex', -1).dex).toBe(8);
    s = { str: 15, dex: 15, con: 15, int: 8, wis: 8, cha: 8 };
    expect(adjust(s, 'int', 1)).toBe(s);
    expect(isValidPointBuy({ ...s, int: 16 })).toBe(false);
  });
});

describe('affinity + proficiencies', () => {
  const base = (over: Partial<Character>) => legal(newCharacter(over));
  it('spirit is fixed to light+dark and Wisdom', () => {
    const c = base({ calling: 'spirit', el1: 'fire' });
    expect([c.el1, c.el2]).toEqual(['light', 'dark']);
  });
  it('save choice excludes the main ability', () => {
    const c = base({ calling: 'master', el1: 'water' });
    expect(saveChoiceOptions(c, D.cls)).toEqual(['str', 'cha']);
  });
  it('class skills fall back to free picks when only one ability exists', () => {
    const earth = base({ calling: 'master', el1: 'earth' });
    // Master Earth: Athletics (STR) is the one keyed pick, the other pick is unrestricted
    const e = classSkillOptions(earth, D.cls);
    expect([e.keyed, e.keyedRequired, e.anyPicks]).toEqual([['athletics'], 1, 1]);
    // an owned Athletics (e.g. from a Soldier background) no longer counts: both picks are free
    expect(classSkillOptions(earth, D.cls, ['athletics']).anyPicks).toBe(2);
    // Master Metal has no keyed skills at all
    expect(classSkillOptions(base({ calling: 'master', el1: 'metal' }), D.cls).keyedRequired).toBe(
      0,
    );
    // Air Master has three DEX skills, so both picks stay keyed
    const air = classSkillOptions(base({ calling: 'master', el1: 'air' }), D.cls);
    expect([air.keyed.length, air.keyedRequired, air.anyPicks]).toEqual([3, 2, 0]);
    // an old save's stored secondary element is dropped on load
    const old = loadCharacter({
      ...newCharacter({ calling: 'weaver', el1: 'earth', el2: 'water' }),
      secondaryElement: 'fire',
    });
    expect(old).not.toBeNull();
    expect(old).not.toHaveProperty('secondaryElement');
  });
  it('weaver pools two element abilities', () => {
    const c = base({ calling: 'weaver', el1: 'earth', el2: 'wood' });
    expect(classSkillOptions(c, D.cls).options).toContain('perception');
    expect(classSkillOptions(c, D.cls).options).toContain('athletics');
  });
  it('a Weaver cannot pair opposite elements', () => {
    // normalizing moves the second element off an opposite (or equal) one
    for (const [a, b] of [
      ['fire', 'water'],
      ['water', 'fire'],
      ['metal', 'wood'],
      ['wood', 'metal'],
      ['earth', 'air'],
      ['air', 'earth'],
      ['fire', 'fire'],
    ] as const) {
      const n = legal(base({ calling: 'weaver', el1: a, el2: b }));
      expect(isWeaverPair(n.el1, n.el2)).toBe(true);
    }
    // a legal pair is kept
    expect(legal(base({ calling: 'weaver', el1: 'fire', el2: 'earth' })).el2).toBe('earth');
    // exactly 12 legal pairs among the six base elements
    let n = 0;
    for (const a of BASE_ELEMENTS)
      for (const b of BASE_ELEMENTS) if (a < b && isWeaverPair(a, b)) n++;
    expect(n).toBe(12);
    // validation reports an illegal pair that bypassed normalization
    const bad = {
      ...base({ calling: 'weaver', el1: 'fire', el2: 'earth' }),
      el2: 'water' as const,
    };
    expect(
      validateCharacter(bad, D).some((i) => i.step === 'affinity' && /opposite/.test(i.message)),
    ).toBe(true);
  });
});

describe('derived stats', () => {
  const human = newCharacter({
    name: 'Test',
    level: 4,
    calling: 'master',
    el1: 'fire',
    mainElement: 'fire',
    raceId: 'human--phb',
    baseScores: { str: 8, dex: 14, con: 14, int: 8, wis: 10, cha: 15 },
  });
  it('applies racial bonuses and ASIs with a cap of 20', () => {
    const c = {
      ...human,
      baseScores: { ...human.baseScores, cha: 15 },
      asi: { '4': { kind: 'asi' as const, picks: ['cha' as const, 'cha' as const] } },
    };
    expect(finalScores(c, D).cha).toBe(18);
    const capped = {
      ...c,
      level: 19,
      asi: { '4': c.asi['4']!, '8': c.asi['4']!, '12': c.asi['4']! },
    };
    expect(finalScores(capped, D).cha).toBe(20);
  });
  it('computes HP, proficiency and chakra points', () => {
    const d = computeDerived(human, D);
    expect(d.scores.cha).toBe(16);
    expect(d.mods.cha).toBe(3);
    expect(d.prof).toBe(2);
    // 8+CON(15->+2) at L1, then 3 levels of max(5,roll)+2
    expect(d.hp).toBe(10 + 3 * 7);
    expect(d.chakra).toBe(4 + 2);
  });
  it('level 1 has no chakra points', () => {
    expect(computeDerived({ ...human, level: 1 }, D).chakra).toBe(0);
  });
  it('variant human gives a free skill, a feat slot and +1/+1 of choice', () => {
    const v = race('human-variant--phb');
    expect(v.featCount).toBe(1);
    expect(v.skills.any).toBe(1);
    const c = { ...human, raceId: v.id, racePicks: ['dex' as const, 'con' as const] };
    expect(finalScores(c, D).dex).toBe(15);
  });
  it('saves: main ability + chosen; Resilient adds its pick', () => {
    const c = { ...human, saveChoice: 'str' as const };
    const d = computeDerived(c, D);
    expect(d.saves.cha.prof && d.saves.str.prof && !d.saves.dex.prof).toBe(true);
  });
});

describe('feat prerequisites', () => {
  const c = newCharacter({
    level: 4,
    calling: 'master',
    el1: 'fire',
    mainElement: 'fire',
    raceId: 'human--phb',
  });
  const ctx = (scores: Record<string, number>) => ({
    scores: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8, ...scores },
    race: race('human--phb'),
    level: 4,
    cls: D.cls,
    character: c,
    takenFeatNames: [],
  });
  const feat = (id: string) => D.feats.find((f) => f.id === id)!;
  it('checks ability scores', () => {
    expect(featEligibility(feat('ritual-caster--phb'), ctx({ int: 13 })).ok).toBe(true);
    expect(featEligibility(feat('ritual-caster--phb'), ctx({})).ok).toBe(false);
  });
  it('spellcasting prerequisites need Magic Initiate', () => {
    expect(featEligibility(feat('war-caster--phb'), ctx({ wis: 15 })).ok).toBe(false);
    expect(
      featEligibility(feat('war-caster--phb'), {
        ...ctx({ wis: 15 }),
        takenFeatNames: ['Magic Initiate'],
      }).ok,
    ).toBe(true);
  });
  it('heavy armor prerequisites fail without proficiency', () => {
    expect(featEligibility(feat('heavy-armor-master--phb'), ctx({})).ok).toBe(false);
  });
});

describe('validation, persistence, leveling', () => {
  it('a blank character lists missing steps', () => {
    const issues = validateCharacter(newCharacter(), D);
    expect(issues.map((i) => i.step)).toEqual(
      expect.arrayContaining(['basics', 'race', 'stats', 'background', 'skills', 'equipment']),
    );
  });
  it('a fully specified L1 character validates clean', () => {
    const c = newCharacter({
      name: 'Aria',
      calling: 'master',
      el1: 'fire',
      elementPicks: ['el1'],
      mainElement: 'fire',
      raceId: 'half-elf--phb',
      racePicks: ['dex', 'con'],
      raceSkills: ['stealth', 'perception'],
      baseScores: { str: 8, dex: 14, con: 14, int: 8, wis: 12, cha: 15 },
      backgroundId: 'acolyte--phb',
      classSkills: ['persuasion', 'deception'],
      extraSkills: [],
      saveChoice: 'int',
      equipment: [1, 0, 0, 0],
      weaponPicks: { '1': 'dagger--phb' },
      languages: ['dwarvish', 'giant', 'orc'], // half-elf: 1 standard; acolyte: 2 standard
    });
    expect(validateCharacter(c, D).map((i) => i.message)).toEqual([]);
    // Acolyte already grants Insight, so picking it again as a half-elf skill is flagged
    const dup = validateCharacter({ ...c, raceSkills: ['stealth', 'insight'] }, D);
    expect(dup.map((i) => i.message)).toContain('The same skill is granted twice');
  });
  it('round-trips through JSON and migrates the prototype shape (made legal as the store does)', () => {
    const c = newCharacter({ name: 'X', level: 7 });
    expect(loadCharacter(JSON.parse(JSON.stringify(c)))).toEqual(c);
    const loaded = loadCharacter({
      v: 1,
      name: 'Old',
      level: 5,
      subclass: 'spirit',
      el1: 'fire',
      el2: 'water',
      taken: ['start', 'inner-r1-00'],
    });
    expect(loaded).toMatchObject({ v: 4, calling: 'spirit', el1: 'fire' }); // shape only, not yet legal
    expect(loaded).not.toHaveProperty('subclass');
    expect(legal(loaded!)).toMatchObject({
      v: 4,
      name: 'Old',
      level: 5,
      calling: 'spirit',
      el1: 'light',
      el2: 'dark',
    });
    expect(loadCharacter({ nonsense: true, level: 99 })).toBeNull();
  });
  it('a save with the old rite flag loads with a Rite for its sub-element; one without loads with none', () => {
    const master = newCharacter({ calling: 'master', el1: 'fire', mainElement: 'fire', level: 10 });
    const withRite: Record<string, unknown> = {
      ...master,
      subElement: 'dragon',
      v: 3,
      riteDone: true,
    };
    delete withRite.riteSubElement;
    expect(loadCharacter(withRite)).toMatchObject({ v: 4, riteSubElement: 'dragon' });
    const noRite: Record<string, unknown> = {
      ...master,
      subElement: 'dragon',
      v: 3,
      riteDone: false,
    };
    delete noRite.riteSubElement;
    expect(loadCharacter(noRite)).toMatchObject({ v: 4, riteSubElement: null });
    expect(loadCharacter(withRite)).not.toHaveProperty('riteDone');
  });
  it('a version-2 save keeps its Calling (subclass field) and is written in the new shape', () => {
    const v2 = { ...JSON.parse(JSON.stringify(newCharacter({ level: 4 }))), v: 2 };
    delete v2.calling;
    v2.subclass = 'weaver';
    v2.el1 = 'fire';
    v2.el2 = 'earth';
    const loaded = loadCharacter(v2);
    expect(loaded).toMatchObject({ v: 4, calling: 'weaver', el1: 'fire', el2: 'earth' });
    expect(loaded).not.toHaveProperty('subclass');
    expect(loadCharacter(JSON.parse(JSON.stringify(loaded)))).toEqual(loaded);
  });
  it('lowering the level drops late ASIs, HP rolls and excess nodes', () => {
    const c = newCharacter({
      level: 12,
      hpRolls: Array(11).fill(6),
      asi: {
        '4': { kind: 'asi', picks: ['cha', 'cha'] },
        '8': { kind: 'asi', picks: ['cha', 'cha'] },
        '12': { kind: 'asi', picks: ['cha', 'cha'] },
      },
      taken: ['start', 'inner-r1-00', 'inner-r1-01', 'inner-r1-02', 'inner-r1-03'],
    });
    const { character } = makeLegal({ ...c, level: 5 }, T, D);
    expect(Object.keys(character.asi)).toEqual(['4']);
    expect(character.hpRolls).toHaveLength(4);
  });
  it('an ability at 20 cannot be raised by a later ASI', () => {
    const c = newCharacter({
      level: 8,
      baseScores: { ...defaultScores(), cha: 15 },
      asi: {
        '4': { kind: 'asi', picks: ['cha', 'cha'] },
        '8': { kind: 'asi', picks: ['cha', 'str'] },
      },
    });
    expect(scoresBeforeAsi(c, D, 4).cha).toBe(15);
    expect(scoresBeforeAsi(c, D, 8).cha).toBe(17);
    // with 19 before the slot, one point is fine but a second would exceed 20
    expect(asiAbilityFull({ ...defaultScores(), cha: 19 }, ['cha'], 0, 'cha')).toBe(false);
    expect(asiAbilityFull({ ...defaultScores(), cha: 19 }, ['cha', 'cha'], 1, 'cha')).toBe(true);
    expect(asiAbilityFull({ ...defaultScores(), cha: 20 }, [], 0, 'cha')).toBe(true);
    const over = newCharacter({
      level: 8,
      baseScores: { ...defaultScores(), cha: 15 },
      asi: {
        '4': { kind: 'asi', picks: ['cha', 'cha'] },
        '8': { kind: 'asi', picks: ['cha', 'cha'] },
      },
    });
    const msgs = validateCharacter({ ...over, baseScores: { ...over.baseScores, cha: 18 } }, D).map(
      (i) => i.message,
    );
    expect(msgs).toContain('Level 8: CHA cannot go above 20');
  });
  it('every race speaks Common', () => {
    expect(D.races.filter((r) => !r.languages.fixed.includes('common')).map((r) => r.id)).toEqual(
      [],
    );
  });
  it('bolts per Action: 1, then 3 at level 5, 4 at level 11', () => {
    expect([1, 4, 5, 10, 11, 20].map(boltsPerAction)).toEqual([1, 1, 3, 3, 4, 4]);
  });
  it('resistance and immunity follow the main element, with a Spirit choosing Light or Dark', () => {
    const earth = newCharacter({
      level: 18,
      calling: 'master',
      el1: 'earth',
      mainElement: 'earth',
    });
    expect(resistanceOf(earth, D)).toBeNull(); // three physical types: a choice is required
    expect(resistanceOf({ ...earth, resistanceType: 'slashing' }, D)).toBe('slashing');
    // One with the Element: the resistance becomes an immunity to the same type
    expect(immunitiesOf(earth, D)).toEqual([]);
    expect(immunitiesOf({ ...earth, resistanceType: 'slashing' }, D)).toEqual(['slashing']);
    // and the main element's other damage types become resistances (owner decision 2026-11-22)
    expect(resistancesOf({ ...earth, resistanceType: 'slashing' }, D).sort()).toEqual([
      'bludgeoning',
      'piercing',
    ]);
    expect(resistancesOf({ ...earth, level: 17, resistanceType: 'slashing' }, D)).toEqual([
      'slashing',
    ]);
    expect(validateCharacter(earth, D).map((m) => m.message)).toContain(
      'Level 6: choose your Elemental Resistance damage type',
    );
    const fire = newCharacter({ level: 18, el1: 'fire', mainElement: 'fire' });
    expect(resistanceOf(fire, D)).toBe('fire');
    const spirit = legal(newCharacter({ level: 18, calling: 'spirit' }));
    expect(resistanceOf({ ...spirit, resistanceType: 'necrotic' }, D)).toBe('necrotic');
    expect(immunitiesOf(spirit, D)).toEqual([]);
    expect(immunitiesOf({ ...spirit, resistanceType: 'radiant' }, D)).toEqual(['radiant']);
    expect(resistancesOf({ ...spirit, resistanceType: 'radiant' }, D)).toEqual([]);
    expect(resistanceOf({ ...earth, level: 5, resistanceType: 'slashing' }, D)).toBeNull();
  });
  it('chi tracking clamps to the maximum and old saves load with defaults', () => {
    const c = newCharacter({ level: 3, chiCurrent: 99 });
    expect(computeDerived(c, D).chi).toMatchObject({ max: 5, current: 5, shortRestUsed: false });
    expect(computeDerived({ ...c, chiCurrent: 1 }, D).chi.current).toBe(1);
    const old: Record<string, unknown> = { ...newCharacter({ name: 'Old save' }) };
    for (const k of ['chiCurrent', 'shortRestUsed', 'resistanceType', 'immunityElement'])
      delete old[k];
    expect(loadCharacter({ ...old, v: 2 })).toMatchObject({
      name: 'Old save',
      chiCurrent: null,
      shortRestUsed: false,
    });
  });
});

describe('equipment proficiency', () => {
  const cha = newCharacter({ calling: 'master', el1: 'fire', mainElement: 'fire' }); // Charisma: daggers, darts, shortswords
  const dex = newCharacter({ calling: 'master', el1: 'air', mainElement: 'air' }); // Dexterity: light armor, simple + finesse/ranged martial
  const str = newCharacter({ calling: 'master', el1: 'earth', mainElement: 'earth' });
  const [staff, armor] = [D.cls.equipment[0]!, D.cls.equipment[3]!];

  it('blocks starting gear the class is not proficient in', () => {
    expect(optionBlocked(cha, D, staff, 0)).not.toBeNull(); // quarterstaff
    expect(optionBlocked(cha, D, staff, 1)).toBeNull(); // dagger
    expect(optionBlocked(cha, D, armor, 1)).not.toBeNull(); // leather armor
    expect(optionBlocked(cha, D, armor, 0)).toBeNull(); // traveler's clothes
    expect(optionBlocked(dex, D, armor, 1)).toBeNull();
    expect(optionBlocked(str, D, armor, 1)).toBeNull(); // leather armor
    // owner decision 2026-11-22: Earth (Strength) and Metal (Constitution) wear Medium armor, so a chain shirt is a choice
    expect(armor.options[2]).toBe('a chain shirt');
    expect(optionBlocked(str, D, armor, 2)).toBeNull();
    expect(optionBlocked(dex, D, armor, 2)).not.toBeNull();
    const shirt = { ...str, baseScores: { ...str.baseScores, dex: 16 }, equipment: [0, 0, 0, 2] };
    expect(computeDerived(shirt, D).ac).toBe(15); // chain shirt: 13 + Dex modifier, at most 2
  });
  it('lists only weapons the character is proficient in, from the 5e.tools list', () => {
    expect(
      weaponChoices(cha, D, 'simple')
        .map((w) => w.name)
        .sort(),
    ).toEqual(['Dagger', 'Dart']);
    expect(weaponChoices(cha, D, 'martial').map((w) => w.name)).toEqual(['Shortsword']);
    const dexMartial = weaponChoices(dex, D, 'martial').map((w) => w.name);
    expect(dexMartial).toContain('Rapier');
    expect(dexMartial).toContain('Longbow');
    expect(dexMartial).not.toContain('Greatsword');
    const strMartial = weaponChoices(str, D, 'martial').map((w) => w.name);
    expect(strMartial).toContain('Greatsword');
    expect(strMartial).not.toContain('Longbow');
  });
  it('needs a specific weapon for "a simple weapon" and names it on the sheet', () => {
    const c = { ...str, equipment: [0, 0, 0, 0] };
    expect(equipmentIssues(c, D)).toEqual(['Weapon: choose which simple weapon you take']);
    const picked = { ...c, weaponPicks: { '1': 'spear--phb' } };
    expect(equipmentIssues(picked, D)).toEqual([]);
    expect(equipmentLabels(picked, D)).toContain('Spear');
    expect(equipmentIssues({ ...c, weaponPicks: { '1': 'longbow--phb' } }, D)).not.toEqual([]);
  });
});

describe('Elemental Stride speed (Round M: the same for every element)', () => {
  const speed = (el: 'air' | 'earth', level: number) =>
    computeDerived(newCharacter({ calling: 'master', el1: el, mainElement: el, level }), D).speed -
    computeDerived(newCharacter({ calling: 'master', el1: el, mainElement: el, level: 1 }), D)
      .speed;
  it('gives +10, 20 at level 5 and 30 at level 11, an Air Master included', () => {
    expect([2, 5, 11, 18].map((l) => speed('earth', l))).toEqual([10, 20, 30, 30]);
    expect([2, 5, 11, 18].map((l) => speed('air', l))).toEqual([10, 20, 30, 30]);
  });
  it('gives a Weaver the full Stride even when its main element is Air (Round J)', () => {
    const w = (l: number) =>
      computeDerived(
        newCharacter({ calling: 'weaver', el1: 'air', el2: 'fire', mainElement: 'air', level: l }),
        D,
      ).speed -
      computeDerived(
        newCharacter({ calling: 'weaver', el1: 'air', el2: 'fire', mainElement: 'air', level: 1 }),
        D,
      ).speed;
    expect([2, 5, 11, 18].map(w)).toEqual([10, 20, 30, 30]);
  });
});
