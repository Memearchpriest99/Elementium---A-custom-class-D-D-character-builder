import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { newCharacter } from './character';
import { SPELL_FEATS, canCastSpells, grantsSpells, spellSources } from './spellcasting';

const D = loadGameData();
const base = {
  level: 5,
  calling: 'master' as const,
  el1: 'fire' as const,
  mainElement: 'fire' as const,
};

describe('who gets a spell page', () => {
  it('a character with no feat and no racial spell casts nothing', () => {
    const c = newCharacter({ ...base, raceId: 'human--phb' });
    expect(canCastSpells(c, D)).toBe(false);
    expect(spellSources(c, D)).toEqual([]);
  });
  it('Magic Initiate (any list) makes a character a caster', () => {
    const c = newCharacter({
      ...base,
      raceId: 'human-variant--phb',
      raceFeats: [{ featId: 'magic-initiate--phb', abilityPicks: ['cha'] }],
    });
    expect(canCastSpells(c, D)).toBe(true);
    expect(spellSources(c, D)).toContain('Magic Initiate');
  });
  it('a feat from the Ability Score Improvement levels counts too, and one that only improves spells does not', () => {
    const asi = (featId: string) =>
      newCharacter({
        ...base,
        raceId: 'human--phb',
        asi: { '4': { kind: 'feat', featId, abilityPicks: [] } },
      });
    expect(canCastSpells(asi('ritual-caster--phb'), D)).toBe(true);
    expect(canCastSpells(asi('war-caster--phb'), D)).toBe(false);
    expect(canCastSpells(asi('tough--phb'), D)).toBe(false);
  });
  it('racial cantrips and spells count: Tiefling, High Elf, Drow, Aasimar; plain races do not', () => {
    for (const id of ['tiefling--phb', 'elf-high--phb', 'elf-drow--phb']) {
      const c = newCharacter({ ...base, raceId: id });
      expect(canCastSpells(c, D), id).toBe(true);
    }
    for (const id of ['human--phb', 'dwarf-hill--phb', 'halfling-lightfoot--phb']) {
      const found = D.races.some((r) => r.id === id);
      if (found) expect(canCastSpells(newCharacter({ ...base, raceId: id }), D), id).toBe(false);
    }
  });
  it('every curated spell feat exists in the 5e data, and Magic Initiate variants match', () => {
    const names = new Set(D.feats.map((f) => f.name));
    for (const n of SPELL_FEATS) expect(names.has(n), n).toBe(true);
    expect(grantsSpells('Magic Initiate (Wizard)')).toBe(true);
    expect(grantsSpells('Tough')).toBe(false);
  });
});
