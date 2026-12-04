import { describe, expect, it } from 'vitest';
import { type Race } from '../../data/schemas';
import { raceAbilityPhrase, raceBenefit, raceGroups } from './raceSummary';

const race = (over: Partial<Race>): Race => ({
  id: 'x--phb',
  name: 'X',
  raceName: 'X',
  subraceName: null,
  source: 'PHB',
  size: ['M'],
  speed: 30,
  darkvision: 0,
  abilityOptions: [{ fixed: {}, choose: [] }],
  skills: { fixed: [], any: 0 },
  languages: { fixed: ['common'], standard: 0, any: 0, choose: null, assumed: false },
  featCount: 0,
  traits: [],
  ...over,
});

describe('raceAbilityPhrase', () => {
  it('lists fixed bonuses in ability order with signs', () => {
    const r = race({ abilityOptions: [{ fixed: { cha: 2, int: 1 }, choose: [] }] });
    expect(raceAbilityPhrase(r)).toBe('+1 Int, +2 Cha');
  });

  it('describes chosen bonuses in words', () => {
    const r = race({
      abilityOptions: [
        { fixed: {}, choose: [{ from: ['str', 'dex', 'con'], count: 2, amount: 1 }] },
      ],
    });
    expect(raceAbilityPhrase(r)).toBe('+1 to two chosen abilities');
  });

  it('combines fixed and chosen bonuses', () => {
    const r = race({
      abilityOptions: [
        { fixed: { dex: 2 }, choose: [{ from: ['str', 'con'], count: 1, amount: 1 }] },
      ],
    });
    expect(raceAbilityPhrase(r)).toBe('+2 Dex, +1 to one chosen ability');
  });

  it('is null for a race with no ability option', () => {
    expect(raceAbilityPhrase(race({ abilityOptions: [] }))).toBeNull();
  });
});

describe('raceBenefit', () => {
  it('builds one line: ability, Darkvision, then signature traits', () => {
    const r = race({
      abilityOptions: [{ fixed: { dex: 2 }, choose: [] }],
      darkvision: 60,
      traits: [
        { name: 'Languages', text: '' },
        { name: 'Fey Ancestry', text: '' },
        { name: 'Trance', text: '' },
        { name: 'Keen Senses', text: '' },
      ],
    });
    expect(raceBenefit(r)).toBe('+2 Dex, Darkvision, Fey Ancestry, Trance');
  });

  it('adds a non-standard speed last and caps the line at four parts', () => {
    const r = race({
      abilityOptions: [{ fixed: { dex: 2 }, choose: [] }],
      darkvision: 60,
      speed: 25,
      traits: [
        { name: 'A', text: '' },
        { name: 'B', text: '' },
        { name: 'C', text: '' },
      ],
    });
    expect(raceBenefit(r)).toBe('+2 Dex, Darkvision, A, B');
    const slow = race({ speed: 25, traits: [{ name: 'Brave', text: '' }] });
    expect(raceBenefit(slow)).toBe('Brave, Speed 25 ft');
  });

  it('falls back when nothing is listed', () => {
    expect(raceBenefit(race({ abilityOptions: [] }))).toBe('Standard race traits');
  });
});

describe('raceGroups', () => {
  const base = race({ id: 'h--phb', raceName: 'Human', name: 'Human' });
  const variant = race({
    id: 'h-variant--phb',
    raceName: 'Human',
    subraceName: 'Variant',
    name: 'Human',
  });
  const elfDrow = race({ id: 'e-drow--phb', raceName: 'Elf', subraceName: 'Drow' });
  const elfWood = race({ id: 'e-wood--phb', raceName: 'Elf', subraceName: 'Wood' });
  const dmgHuman = race({ id: 'h--dmg', raceName: 'Human', name: 'Human' });

  it('groups entries by main race and keeps the base as the default', () => {
    const human = raceGroups([variant, base]).find((g) => g.name === 'Human');
    expect(human?.base?.id).toBe('h--phb');
    expect(human?.subraces.map((s) => s.id)).toEqual(['h-variant--phb']);
    expect(human?.defaultRace.id).toBe('h--phb');
  });

  it('uses the first subrace as the default when the data has no base entry', () => {
    const elf = raceGroups([elfWood, elfDrow]).find((g) => g.name === 'Elf');
    expect(elf?.base).toBeNull();
    expect(elf?.defaultRace.id).toBe('e-wood--phb');
    expect(elf?.subraces.map((s) => s.id)).toEqual(['e-wood--phb', 'e-drow--phb']);
  });

  it('keeps the first base entry when two sources list one', () => {
    const human = raceGroups([base, dmgHuman]).find((g) => g.name === 'Human');
    expect(human?.base?.id).toBe('h--phb');
  });

  it('sorts groups by name and never changes an id', () => {
    const names = raceGroups([elfDrow, base]).map((g) => g.name);
    expect(names).toEqual(['Elf', 'Human']);
  });
});
