import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { buildTree } from '../buildTree';
import { checkLegalInvariants, staleChoices } from '../invariants';
import { loadCharacter, newCharacter, type Character } from './character';
import { makeLegal } from './legal';
import { setSpiritPick } from './callingSpirit';
import { setWeaverDeepening } from './callingWeaver';

const D = loadGameData();
const T = buildTree();
const legal = (c: Character) => makeLegal(c, T, D);

const spirit = (over: Partial<Character> = {}) =>
  legal(
    newCharacter({
      calling: 'spirit',
      level: 15,
      spiritPicks: ['light', 'light', 'light'],
      spiritTurning: 'dawn',
      spiritMix: 'lotus',
      spiritTaste: 'fire',
      ...over,
    }),
  ).character;

describe('legal-character invariants', () => {
  /** Holds every Calling's choices at once and every tree node: as stale as a character can get. */
  const everything = newCharacter({
    level: 20,
    spiritPicks: ['light', 'dark', 'light'],
    spiritTurning: 'twilight',
    spiritTasteSide: 'dark',
    spiritMix: 'lotus',
    spiritTaste: 'water',
    subElement: D.calling.elements.fire!.subElements[0]!.id,
    riteSubElement: D.calling.elements.fire!.subElements[0]!.id,
    imprint: D.calling.elements.fire!.subElements[0]!.imprints[0]!.id,
    weaverDeepening: ['fire-off', 'earth-def', 'fire-util'],
    weaverBinding: 'fusion',
    resistanceType: 'slashing',
    immunityElement: 'earth',
    taken: T.nodes.map((n) => n.id),
    raceId: 'human-variant--phb',
    raceOption: 3,
    racePicks: ['str', 'cha', 'dex'],
    raceSkills: ['stealth', 'arcana'],
    raceFeats: [
      { featId: 'resilient--phb', abilityPicks: ['dex'] },
      { featId: 'alert--phb', abilityPicks: [] },
    ],
    backgroundId: 'acolyte--phb',
    backgroundSkills: ['nature'],
    languages: ['dwarvish', 'giant', 'orc', 'elvish'],
    extraSkills: ['athletics'],
    classSkills: ['persuasion', 'deception', 'arcana'],
    saveChoice: 'int',
  });

  it('the stale-choice check sees a stale character', () => {
    expect(staleChoices(T, D, everything).length).toBeGreaterThan(3);
  });

  it('every Calling, element, level, race and background switch ends legal, stays put when made legal again, and survives a save', () => {
    // picks made in a later dropdown first: the gaps a picker can leave
    const racePicks: Character['racePicks'] = [];
    racePicks[1] = 'str';
    const languages: Character['languages'] = [];
    languages[2] = 'orc';
    const gapped = newCharacter({
      raceId: 'half-elf--phb',
      backgroundId: 'acolyte--phb',
      racePicks,
      languages,
    });
    expect(
      checkLegalInvariants(T, D, [everything, newCharacter({ level: 3 }), spirit(), gapped]),
    ).toEqual([]);
  });
});

describe('makeLegal: within a Calling', () => {
  it('leaves a legal Spirit alone', () => {
    const c = spirit();
    expect(legal(c)).toEqual({ character: c, cleared: { nodes: [], choices: [] } });
  });

  it('drops a Turning and Dip mix the Spirit’s new picks no longer allow, and keeps the picks', () => {
    const { character, cleared } = legal({ ...spirit(), spiritPicks: ['dark', 'dark', 'dark'] });
    expect(character).toMatchObject({
      spiritPicks: ['dark', 'dark', 'dark'],
      spiritTurning: null,
      spiritMix: null,
    });
    expect(cleared.choices).toEqual(['Spirit Turning', 'Spirit Dip mix']);
  });
});

describe('makeLegal: a Weaver’s Deepening and Binding', () => {
  const weaver = (over: Partial<Character> = {}) =>
    legal(
      newCharacter({
        calling: 'weaver',
        el1: 'fire',
        el2: 'earth',
        mainElement: 'fire',
        level: 14,
        weaverDeepening: ['fire-off', 'earth-def', 'fire-util'],
        weaverBinding: 'fusion',
        ...over,
      }),
    ).character;

  it('keeps a legal Weaver’s picks', () => {
    expect(weaver().weaverDeepening).toEqual(['fire-off', 'earth-def', 'fire-util']);
    expect(legal(weaver()).cleared.choices).toEqual([]);
  });

  it('keeps the legal prefix of the picks when an element changes', () => {
    const { character, cleared } = legal({ ...weaver(), el2: 'wood' });
    expect(character.weaverDeepening).toEqual(['fire-off']);
    expect(character.weaverBinding).toBe('fusion');
    expect(cleared.choices).toEqual(['Weaver Deepening']);
  });

  it('drops every pick when the first element changes, and a third pick from neither element', () => {
    expect(
      legal({ ...weaver(), el1: 'air', mainElement: 'air' }).character.weaverDeepening,
    ).toEqual([]);
    const third = legal({ ...weaver(), weaverDeepening: ['fire-off', 'earth-def', 'wood-off'] });
    expect(third.character.weaverDeepening).toEqual(['fire-off', 'earth-def']);
  });

  it('drops duplicate and unknown picks', () => {
    const dup = legal({ ...weaver(), weaverDeepening: ['fire-off', 'earth-def', 'earth-def'] });
    expect(dup.character.weaverDeepening).toEqual(['fire-off', 'earth-def']);
    const unknown = legal({ ...weaver(), weaverDeepening: ['fire-off', 'earth-def', 'fire-zzz'] });
    expect(unknown.character.weaverDeepening).toEqual(['fire-off', 'earth-def']);
    expect(unknown.cleared.choices).toEqual(['Weaver Deepening']);
  });

  it('clears the Deepening and Binding when the Weaver becomes a Master', () => {
    const { character, cleared } = legal({ ...weaver(), calling: 'master' });
    expect(character).toMatchObject({ weaverDeepening: [], weaverBinding: null });
    expect(cleared.choices).toEqual(['Weaver choices']);
  });
});

describe('makeLegal: choices that follow the Affinity', () => {
  it('keeps a Resistance type the main element offers, and clears one it does not', () => {
    const earth = newCharacter({
      calling: 'master',
      el1: 'earth',
      mainElement: 'earth',
      level: 6,
      resistanceType: 'slashing',
    });
    expect(legal(earth).character.resistanceType).toBe('slashing');
    const { character, cleared } = legal({ ...earth, el1: 'fire', mainElement: 'fire' });
    expect(character.resistanceType).toBeNull();
    expect(cleared.choices).toEqual(['Elemental Resistance type']);
  });

  it('keeps a Spirit’s radiant Resistance', () => {
    expect(spirit({ resistanceType: 'radiant' }).resistanceType).toBe('radiant');
  });

  it('clears an immunity element that is no longer one of the character’s elements', () => {
    const w = newCharacter({
      calling: 'weaver',
      el1: 'fire',
      el2: 'earth',
      mainElement: 'fire',
      level: 18,
      immunityElement: 'earth',
    });
    expect(legal(w).character.immunityElement).toBe('earth');
    const { character, cleared } = legal({ ...w, el2: 'wood' });
    expect(character.immunityElement).toBeNull();
    expect(cleared.choices).toEqual(['immunity element']);
  });
});

describe('makeLegal: switching race or background', () => {
  /** A variant human acolyte with every race and background pick made. */
  const human = newCharacter({
    raceId: 'human-variant--phb',
    racePicks: ['str', 'cha'],
    raceSkills: ['stealth'],
    raceFeats: [{ featId: 'resilient--phb', abilityPicks: ['dex'] }],
    backgroundId: 'acolyte--phb',
    languages: ['dwarvish', 'giant', 'orc'],
  });

  it('keeps a legal human acolyte as it is', () => {
    expect(legal(human).cleared.choices).toEqual([]);
  });

  it('a half-elf keeps the picks that still fit and loses the rest', () => {
    const { character, cleared } = legal({ ...human, raceId: 'half-elf--phb' });
    expect(character).toMatchObject({
      racePicks: ['str'], // a half-elf cannot put its +1 in Charisma
      raceSkills: ['stealth'],
      raceFeats: [],
      languages: ['dwarvish', 'giant', 'orc'],
    });
    expect(cleared.choices).toEqual(['race ability bonuses', 'race feats']);
  });

  it('trims an empty race-feat slot without reporting it', () => {
    const { character, cleared } = legal({
      ...human,
      raceId: 'half-elf--phb',
      racePicks: ['str'],
      raceFeats: [{ featId: null, abilityPicks: [] }],
    });
    expect(character.raceFeats).toEqual([]);
    expect(cleared.choices).toEqual([]);
  });

  it('a hill dwarf has no race picks, and only the background language slots remain', () => {
    const { character, cleared } = legal({ ...human, raceId: 'dwarf-hill--phb' });
    expect(character).toMatchObject({
      racePicks: [],
      raceSkills: [],
      raceFeats: [],
      languages: ['dwarvish', 'giant'],
    });
    expect(cleared.choices).toEqual([
      'race ability bonuses',
      'race skills',
      'race feats',
      'languages',
    ]);
  });
});

describe('makeLegal: positional picks with an empty slot', () => {
  it('keeps a pick made in a later slot first, with the empty slot as null', () => {
    const c = newCharacter({
      raceId: 'half-elf--phb',
      racePicks: [null, 'str'],
      backgroundId: 'acolyte--phb',
      languages: [null, null, 'orc'],
    });
    const { character, cleared } = legal(c);
    expect(character.racePicks).toEqual([null, 'str']);
    expect(character.languages).toEqual([null, null, 'orc']);
    expect(cleared.choices).toEqual([]);
  });

  it('turns a gap left by the picker into null, and a pick that no longer fits into null', () => {
    const languages: (string | null)[] = [];
    languages[2] = 'orc';
    const human = newCharacter({
      raceId: 'human-variant--phb',
      racePicks: ['cha', 'str'],
      backgroundId: 'acolyte--phb',
      languages,
    });
    expect(legal(human).character.languages).toEqual([null, null, 'orc']);
    const { character, cleared } = legal({ ...human, raceId: 'half-elf--phb' });
    expect(character.racePicks).toEqual([null, 'str']); // no +1 to Charisma for a half-elf
    expect(cleared.choices).toEqual(['race ability bonuses']);
  });

  it('a save with an empty slot loads', () => {
    const c = legal(newCharacter({ raceId: 'half-elf--phb', racePicks: [null, 'str'] })).character;
    expect(loadCharacter(JSON.parse(JSON.stringify(c)))?.racePicks).toEqual([null, 'str']);
  });
});

describe('makeLegal: switching background', () => {
  const scholar = newCharacter({
    raceId: 'human-variant--phb',
    racePicks: ['str', 'cha'],
    raceSkills: ['stealth'],
    raceFeats: [{ featId: 'resilient--phb', abilityPicks: ['dex'] }],
    backgroundId: 'cloistered-scholar--scag',
    backgroundSkills: ['nature'],
    languages: ['dwarvish', 'giant', 'orc'],
  });

  it('keeps a background skill the new background still offers', () => {
    const { character } = legal({ ...scholar, backgroundId: 'faction-agent--scag' });
    expect(character.backgroundSkills).toEqual(['nature']);
  });

  it('clears background skills and language picks a criminal does not offer', () => {
    const { character, cleared } = legal({ ...scholar, backgroundId: 'criminal--phb' });
    expect(character).toMatchObject({ backgroundSkills: [], languages: ['dwarvish'] });
    expect(cleared.choices).toEqual(['languages', 'background skills']);
  });

  it('keeps replacement skills only while race and background overlap', () => {
    // a high elf (Perception) who was a scholar keeps no replacement pick: nothing overlaps
    const elf = newCharacter({
      raceId: 'elf-high--phb',
      backgroundId: 'cloistered-scholar--scag',
      extraSkills: ['athletics'],
    });
    const { character, cleared } = legal(elf);
    expect(character.extraSkills).toEqual([]);
    expect(cleared.choices).toEqual(['replacement skills']);
    // a high elf far traveler gets Perception twice, so one replacement pick stays
    expect(
      legal({ ...elf, backgroundId: 'far-traveler--scag', extraSkills: ['athletics', 'arcana'] })
        .character.extraSkills,
    ).toEqual(['athletics']);
  });
});

describe('makeLegal: lowering the level', () => {
  const weaver = newCharacter({
    calling: 'weaver',
    el1: 'fire',
    el2: 'earth',
    mainElement: 'fire',
    level: 14,
    weaverDeepening: ['fire-off', 'earth-def', 'fire-util'],
    weaverBinding: 'fusion',
  });

  it('a Weaver dropped from 14 to 9 keeps two Deepening picks and loses the third and the Binding', () => {
    expect(legal(weaver).cleared.choices).toEqual([]);
    const { character, cleared } = legal({ ...weaver, level: 9 });
    expect(character.weaverDeepening).toEqual(['fire-off', 'earth-def']);
    expect(character.weaverBinding).toBeNull();
    expect(cleared.choices).toEqual(['Weaver Deepening', 'Weaver Binding']);
  });

  it('a Spirit dropped from 15 to 13 keeps two picks, its Turning and Dip mix, and loses the second taste', () => {
    const { character, cleared } = legal({ ...spirit(), level: 13 });
    expect(character).toMatchObject({
      spiritPicks: ['light', 'light'],
      spiritTurning: 'dawn',
      spiritMix: 'lotus',
      spiritTaste: null,
    });
    expect(cleared.choices).toEqual(['Spirit picks', 'Spirit second taste']);
  });

  it('a Spirit dropped to 6 keeps one pick and loses the Turning and Dip mix', () => {
    const { character, cleared } = legal({ ...spirit(), level: 6 });
    expect(character).toMatchObject({
      spiritPicks: ['light'],
      spiritTurning: null,
      spiritMix: null,
      spiritTaste: null,
    });
    expect(cleared.choices).toEqual([
      'Spirit picks',
      'Spirit Turning',
      'Spirit Dip mix',
      'Spirit second taste',
    ]);
  });

  const master = newCharacter({
    calling: 'master',
    el1: 'earth',
    mainElement: 'earth',
    level: 18,
    subElement: D.calling.elements.earth!.subElements[0]!.id,
    riteSubElement: D.calling.elements.earth!.subElements[0]!.id,
    imprint: D.calling.elements.earth!.subElements[0]!.imprints[0]!.id,
    resistanceType: 'slashing',
    immunityElement: 'earth',
  });

  it('a Master dropped below the rite keeps its sub-element and loses the rite and Imprint', () => {
    expect(legal(master).cleared.choices).toEqual([]);
    const { character, cleared } = legal({ ...master, level: 9 });
    expect(character).toMatchObject({
      subElement: master.subElement,
      riteSubElement: null,
      imprint: null,
      resistanceType: 'slashing',
      immunityElement: null,
    });
    expect(cleared.choices).toEqual(['Master Rite and Imprint', 'immunity element']);
  });

  it('a Master dropped below 3 loses its sub-element, and below 6 its Resistance type', () => {
    const { character, cleared } = legal({ ...master, level: 2 });
    expect(character).toMatchObject({ subElement: null, riteSubElement: null, imprint: null });
    expect(character.resistanceType).toBeNull();
    expect(cleared.choices).toEqual([
      'Master sub-element',
      'Elemental Resistance type',
      'immunity element',
    ]);
  });

  it('a Weaver dropped below 7 keeps no Deepening picks', () => {
    expect(legal({ ...weaver, level: 6 }).character.weaverDeepening).toEqual([]);
  });
});

describe('makeLegal: class skills and the second save follow the Affinity', () => {
  // a Fire Master's main ability is Charisma: both class skills come from Charisma, the save from the others
  const fire = newCharacter({
    calling: 'master',
    el1: 'fire',
    mainElement: 'fire',
    classSkills: ['persuasion', 'deception'],
    saveChoice: 'int',
  });

  it('keeps them while the element still offers them', () => {
    expect(legal(fire).cleared.choices).toEqual([]);
    // an Earth Master has a free class-skill pick, so any skill stays on offer
    expect(legal({ ...fire, el1: 'earth', mainElement: 'earth' }).character.classSkills).toEqual([
      'persuasion',
      'deception',
    ]);
  });

  it('an Air Master (Dexterity skills only) loses Charisma class skills', () => {
    const { character, cleared } = legal({ ...fire, el1: 'air', mainElement: 'air' });
    expect(character.classSkills).toEqual([]);
    expect(cleared.choices).toEqual(['class skills']);
  });

  it('a Water Master (main Intelligence) loses Intelligence as its second save', () => {
    const { character, cleared } = legal({ ...fire, el1: 'water', mainElement: 'water' });
    expect(character.saveChoice).toBeNull();
    expect(cleared.choices).toContain('second saving throw');
  });
});

describe('makeLegal: element picks follow the Calling', () => {
  it('asks for el1 again when a Master becomes a Weaver, and keeps picks made under the same Calling', () => {
    const m = newCharacter({
      calling: 'master',
      el1: 'fire',
      elementPicks: ['el1'],
      elementPicksFor: 'master',
      level: 3,
    });
    expect(legal(m).character.elementPicks).toEqual(['el1']);
    const w = legal({ ...m, calling: 'weaver' });
    expect(w.character.elementPicks).toEqual([]);
    expect(w.cleared.choices).toContain('element choices');
    expect(staleChoices(T, D, { ...m, calling: 'weaver' })).toContain(
      'element picks made under another Calling',
    );
    expect(staleChoices(T, D, w.character)).toEqual([]);
  });
  it('drops picks the Calling no longer asks (a Spirit has none)', () => {
    const s = legal(
      newCharacter({
        calling: 'spirit',
        elementPicks: ['el1', 'el2'],
        elementPicksFor: 'spirit',
        level: 3,
      }),
    );
    expect(s.character.elementPicks).toEqual([]);
  });
});

describe('makeLegal: switching Calling', () => {
  it('clears a Spirit’s choices when it becomes a Master, and says so', () => {
    const before = spirit();
    expect(before.spiritPicks).toEqual(['light', 'light', 'light']);
    const { character, cleared } = legal({ ...before, calling: 'master' });
    expect(character).toMatchObject({
      calling: 'master',
      spiritPicks: [],
      spiritTurning: null,
      spiritMix: null,
      spiritTaste: null,
      spiritTasteSide: null,
    });
    expect(cleared.choices).toContain('Spirit choices');
  });

  const fireSub = D.calling.elements.fire!.subElements[0]!;
  const master = (over: Partial<Character> = {}) =>
    legal(
      newCharacter({
        calling: 'master',
        el1: 'fire',
        level: 10,
        subElement: fireSub.id,
        riteSubElement: fireSub.id,
        imprint: fireSub.imprints[0]!.id,
        ...over,
      }),
    ).character;

  it('keeps a Master’s sub-element, rite and Imprint while they still apply', () => {
    expect(master()).toMatchObject({ subElement: fireSub.id, riteSubElement: fireSub.id });
    expect(legal(master()).cleared.choices).toEqual([]);
  });

  it('clears a Master’s sub-element, rite and Imprint when it becomes a Weaver', () => {
    const { character, cleared } = legal({ ...master(), calling: 'weaver' });
    expect(character).toMatchObject({ subElement: null, riteSubElement: null, imprint: null });
    expect(cleared.choices).toContain('Master choices');
  });

  it('clears the sub-element when the Master’s element changes', () => {
    const { character, cleared } = legal({ ...master(), el1: 'water', mainElement: 'water' });
    expect(character).toMatchObject({ subElement: null, riteSubElement: null, imprint: null });
    expect(cleared.choices).toContain('Master sub-element');
  });

  it('clears only an Imprint its sub-element does not offer', () => {
    const { character, cleared } = legal({ ...master(), imprint: 'no-such-imprint' });
    expect(character).toMatchObject({
      subElement: fireSub.id,
      riteSubElement: fireSub.id,
      imprint: null,
    });
    expect(cleared.choices).toEqual(['Master Imprint']);
  });

  it('changing the sub-element clears the Rite and Imprint, and the choices name the Rite', () => {
    const otherSub = D.calling.elements.fire!.subElements[1]!;
    const { character, cleared } = legal({ ...master(), subElement: otherSub.id });
    expect(character).toMatchObject({
      subElement: otherSub.id,
      riteSubElement: null,
      imprint: null,
    });
    expect(cleared.choices).toEqual(['Master Rite and Imprint']);
  });

  it('any other edit keeps the Rite and Imprint of an unchanged sub-element', () => {
    const { character, cleared } = legal({ ...master(), level: 11 });
    expect(character).toMatchObject({
      riteSubElement: fireSub.id,
      imprint: fireSub.imprints[0]!.id,
    });
    expect(cleared.choices).not.toContain('Master Rite and Imprint');
  });

  it('a Rite held for another sub-element is stale to the invariant', () => {
    const otherSub = D.calling.elements.fire!.subElements[1]!;
    const stale = staleChoices(T, D, { ...master(), riteSubElement: otherSub.id });
    expect(stale.join()).toMatch(/Rite .* sub-element/);
    expect(staleChoices(T, D, master())).toEqual([]);
  });
});

describe('ordered slot operations, through makeLegal', () => {
  const spiritAt14 = (picks: ('light' | 'dark')[]) =>
    newCharacter({
      calling: 'spirit',
      el1: 'light',
      el2: 'dark',
      mainElement: 'light',
      level: 14,
      spiritPicks: picks,
    });
  const weaverAt14 = (picks: string[]) =>
    newCharacter({
      calling: 'weaver',
      el1: 'fire',
      el2: 'earth',
      mainElement: 'fire',
      level: 14,
      weaverDeepening: picks,
    });
  /** What the player keeps after a slot operation: the operation, then makeLegal. */
  const applied = (c: Character, op: (x: Character) => Character) => legal(op(c)).character;

  it('a Spirit pick writes only its own index', () => {
    expect(applied(spiritAt14(['dark']), (x) => setSpiritPick(x, 1, 'light')).spiritPicks).toEqual([
      'dark',
      'light',
    ]);
  });

  it('a Spirit pick past the open slot is refused, and makeLegal keeps it refused', () => {
    expect(applied(spiritAt14([]), (x) => setSpiritPick(x, 1, 'dark')).spiritPicks).toEqual([]);
  });

  it('changing an earlier Spirit pick keeps the later one', () => {
    expect(
      applied(spiritAt14(['dark', 'light']), (x) => setSpiritPick(x, 0, 'light')).spiritPicks,
    ).toEqual(['light', 'light']);
  });

  it('clearing a Spirit pick clears it and the later picks', () => {
    expect(
      applied(spiritAt14(['dark', 'light', 'dark']), (x) => setSpiritPick(x, 0, null)).spiritPicks,
    ).toEqual([]);
    expect(
      applied(spiritAt14(['dark', 'light']), (x) => setSpiritPick(x, 1, null)).spiritPicks,
    ).toEqual(['dark']);
  });

  it('a Weaver Deepening slot writes only its own index', () => {
    expect(
      applied(weaverAt14(['fire-off']), (x) => setWeaverDeepening(x, 1, 'earth-def'))
        .weaverDeepening,
    ).toEqual(['fire-off', 'earth-def']);
  });

  it('a Weaver Deepening slot past the open slot is refused', () => {
    expect(
      applied(weaverAt14([]), (x) => setWeaverDeepening(x, 1, 'earth-def')).weaverDeepening,
    ).toEqual([]);
  });

  it('changing an earlier Weaver slot to a pick a later slot repeats: makeLegal drops the repeat and what follows', () => {
    const { character, cleared } = legal(
      setWeaverDeepening(weaverAt14(['fire-off', 'earth-def', 'fire-util']), 0, 'fire-util'),
    );
    expect(character.weaverDeepening).toEqual(['fire-util', 'earth-def']);
    expect(cleared.choices).toEqual(['Weaver Deepening']);
  });

  it('clearing a Weaver slot clears it and the later ones', () => {
    expect(
      applied(weaverAt14(['fire-off', 'earth-def', 'fire-util']), (x) =>
        setWeaverDeepening(x, 0, null),
      ).weaverDeepening,
    ).toEqual([]);
    expect(
      applied(weaverAt14(['fire-off', 'earth-def', 'fire-util']), (x) =>
        setWeaverDeepening(x, 2, null),
      ).weaverDeepening,
    ).toEqual(['fire-off', 'earth-def']);
  });
});
