import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { newCharacter } from './character';
import { proficiencySources } from './proficiencySources';

const d = loadGameData();
const names = (list: { name: string }[]) => list.map((p) => p.name);
const sourcesOf = (list: { id: string; sources: string[] }[], id: string) =>
  list.find((p) => p.id === id)?.sources;

describe('proficiencySources', () => {
  it('gives a Dragonborn Draconic from the race', () => {
    const c = newCharacter({ raceId: 'dragonborn--phb', mainElement: 'fire', el1: 'fire' });
    const s = proficiencySources(c, d);
    expect(sourcesOf(s.languages, 'draconic')).toEqual(['Dragonborn']);
    expect(sourcesOf(s.languages, 'common')).toEqual(['Dragonborn']);
    expect(names(s.languages)).toContain('Draconic');
  });

  it('lists a background fixed skill, language and tool with the background as source', () => {
    const acolyte = d.backgrounds.find((b) => b.name === 'Acolyte');
    expect(acolyte).toBeDefined();
    const c = newCharacter({
      raceId: 'dragonborn--phb',
      backgroundId: acolyte!.id,
      el1: 'fire',
    });
    const s = proficiencySources(c, d);
    for (const sk of acolyte!.skills.fixed) {
      expect(sourcesOf(s.skills, sk)).toEqual(['Acolyte']);
    }
    for (const t of acolyte!.tools) expect(sourcesOf(s.tools, t)).toEqual(['Acolyte']);
    for (const l of acolyte!.languages.fixed) {
      expect(sourcesOf(s.languages, l)).toEqual(['Acolyte']);
    }
  });

  it('merges a skill granted by both race and background into one entry with two sources', () => {
    const bg = d.backgrounds.find((b) => b.skills.fixed.length > 0)!;
    const race = {
      ...d.races.find((r) => r.id === 'dragonborn--phb')!,
      skills: { fixed: [bg.skills.fixed[0]!], any: 0 },
    };
    const c = newCharacter({ raceId: race.id, backgroundId: bg.id });
    const dd = { ...d, races: d.races.map((r) => (r.id === race.id ? race : r)) };
    const s = proficiencySources(c, dd);
    const hits = s.skills.filter((p) => p.id === bg.skills.fixed[0]);
    expect(hits).toHaveLength(1);
    expect(hits[0]!.sources).toEqual([race.name, bg.name]);
  });

  it('grants the class armor, weapons and main-ability save to every character', () => {
    const c = newCharacter({ el1: 'fire', calling: 'master' });
    const s = proficiencySources(c, d);
    expect(s.armor.length + s.weapons.length).toBeGreaterThan(0);
    for (const a of s.armor) expect(a.sources).toEqual(['Elementium class']);
    for (const w of s.weapons) expect(w.sources).toEqual(['Elementium class']);
    expect(s.saves.map((p) => p.id)).toHaveLength(1);
    expect(s.saves[0]!.sources).toEqual(['Elementium class']);
  });

  it('does not include the choices the player makes on the step', () => {
    const c = newCharacter({
      raceId: 'dragonborn--phb',
      classSkills: ['stealth'],
      extraSkills: ['history'],
      saveChoice: 'con',
      languages: ['elvish'],
    });
    const s = proficiencySources(c, d);
    expect(s.skills.map((p) => p.id)).not.toContain('stealth');
    expect(s.skills.map((p) => p.id)).not.toContain('history');
    expect(s.saves.map((p) => p.id)).not.toContain('con');
    expect(s.languages.map((p) => p.id)).not.toContain('elvish');
  });
});
