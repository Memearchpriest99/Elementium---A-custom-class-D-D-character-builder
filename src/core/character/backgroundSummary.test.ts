import { describe, expect, it } from 'vitest';
import backgroundsJson from '../../data/5e/backgrounds.json';
import { BackgroundSchema, type Background } from '../../data/schemas';
import {
  backgroundSummary,
  backgroundSummaryParts,
  gearWords,
  humanTool,
  languageCount,
} from './backgroundSummary';

const bgs = BackgroundSchema.array().parse(backgroundsJson);
const byId = (id: string) => bgs.find((b) => b.id === id)!;

const base: Background = {
  id: 'test--x',
  name: 'Test',
  source: 'X',
  skills: { fixed: [], any: 0 },
  tools: [],
  languages: { fixed: [], standard: 0, any: 0, choose: null, assumed: false },
  equipment: '',
  feature: null,
};

describe('backgroundSummary', () => {
  it('names skills, language count and gear for acolyte', () => {
    expect(backgroundSummary(byId('acolyte--phb'))).toBe(
      'Insight, Religion · 2 languages · holy symbol, prayer book',
    );
  });

  it('skips the purse and clothes for criminal and drops empty language parts', () => {
    expect(backgroundSummary(byId('criminal--phb'))).toBe('Deception, Stealth · crowbar');
  });

  it('shows picks as "of your choice" and counts a language choice', () => {
    const b = {
      ...base,
      skills: { fixed: ['history'], any: 0, choose: { from: ['arcana'], count: 1 } },
    };
    const p = backgroundSummaryParts(b);
    expect(p.skills).toBe('History, 1 of your choice');
    expect(p.languages).toBe('');
    const l = {
      ...b,
      languages: { ...b.languages, standard: 1, choose: { from: null, count: 1 } },
    };
    expect(languageCount(l)).toBe(2);
    expect(backgroundSummaryParts(l).languages).toBe('2 languages');
  });

  it('uses the singular for one language', () => {
    const one = { ...base, languages: { ...base.languages, standard: 1 } };
    expect(backgroundSummaryParts(one).languages).toBe('1 language');
  });

  it('gives the custom background its picks and equipment package', () => {
    expect(backgroundSummary(byId('custom-background--phb'))).toBe(
      '2 of your choice · 2 languages · equipment package',
    );
  });

  it('never returns a line for a background with nothing to show', () => {
    expect(backgroundSummary(base)).toBe('');
  });
});

describe('gearWords', () => {
  it('shortens items and keeps the first two notable ones', () => {
    expect(
      gearWords("A bronze discus or leather ball, a lucky charm, a set of traveler's clothes"),
    ).toEqual(['bronze discus', 'lucky charm']);
  });

  it('drops parentheses, commas inside them, and the "or" alternative', () => {
    expect(
      gearWords('A holy symbol (a gift to you, in faith), a prayer book or prayer wheel'),
    ).toEqual(['holy symbol', 'prayer book']);
  });
});

describe('humanTool', () => {
  it('labels any-tool and choice placeholders', () => {
    expect(humanTool('anyGamingSet ×1')).toBe('any gaming set ×1');
    expect(humanTool('choose ×[object Object]')).toBe('tool of your choice');
    expect(humanTool("thieves' tools")).toBe("thieves' tools");
  });
});
