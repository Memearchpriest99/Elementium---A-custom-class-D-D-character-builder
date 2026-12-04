import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { clipIds } from './clipTokenizer';
import {
  acceptAppearance,
  appearanceBudget,
  portraitPrompt,
  TRAINED_CLASSES,
  TRAINED_RACES,
  trainedClass,
  trainedRace,
} from './portraitPrompt';

const DATA = loadGameData();

describe('portrait prompt mapping', () => {
  it('maps every race and subrace to a trained race word', () => {
    for (const r of DATA.races)
      expect(TRAINED_RACES, r.id).toContain(trainedRace(r.raceName, r.subraceName));
  });
  it('maps every background to a trained class word', () => {
    for (const b of DATA.backgrounds)
      expect(TRAINED_CLASSES, b.name).toContain(trainedClass(b.name));
  });
  it('picks the elemental genasi, drow and the nearest race', () => {
    expect(trainedRace('Genasi', 'Fire')).toBe('fire_genasi');
    expect(trainedRace('Elf', 'Drow')).toBe('drow');
    expect(trainedRace('Half-Orc', null)).toBe('orc');
    expect(trainedRace('Dragonborn (Gem)', null)).toBe('dragonborn');
    expect(trainedClass('Acolyte')).toBe('Cleric');
    expect(trainedClass('Criminal')).toBe('Rogue');
  });
});

describe('appearance budget', () => {
  it('shares the 77 tokens with the fixed race and background part', () => {
    const b = appearanceBudget('elf', 'Cleric', '');
    const prompt = portraitPrompt('elf', 'Cleric', 'x '.repeat(b.limit).trim());
    expect(clipIds(prompt).length).toBeLessThanOrEqual(77);
    expect(clipIds(prompt + ' x').length).toBe(78);
  });
  it('counts words left, flags over-limit text and stops typing at the limit', () => {
    const full = 'tall '.repeat(60).trim();
    const b = appearanceBudget('elf', 'Cleric', full);
    expect(b.over).toBe(true);
    expect(b.wordsLeft).toBe(0);
    expect(b.wordsOver).toBeGreaterThan(0);
    expect(b.wordsOver).toBeLessThanOrEqual(60);
    expect(appearanceBudget('elf', 'Cleric', 'tall').wordsOver).toBe(0);
    expect(appearanceBudget('elf', 'Cleric', 'tall').wordsLeft).toBeGreaterThan(10);
    expect(acceptAppearance('elf', 'Cleric', 'tall', 'tall scarred')).toBe(true);
    expect(acceptAppearance('elf', 'Cleric', full, full + ' more')).toBe(false);
    expect(acceptAppearance('elf', 'Cleric', full, full.slice(5))).toBe(true);
  });
});
