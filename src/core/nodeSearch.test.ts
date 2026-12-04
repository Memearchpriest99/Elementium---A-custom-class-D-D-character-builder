import { describe, expect, it } from 'vitest';
import { matchNodes } from './nodeSearch';
import abilitiesJson from '../data/abilities.json';
import type { Abilities } from '../data/schemas';

const A = abilitiesJson as unknown as Abilities;
const mk = (name: string, text: string, tags: string[]) => ({
  name,
  text,
  kind: 'upgrade' as const,
  tier: 'inner' as const,
  tags,
});
const small: Abilities = {
  a: mk('Alpha Bolt', 'Deals fire damage.', ['bolt', 'fire']),
  b: mk('Beta Ward', 'Grants a shield.', ['ward']),
  c: mk('Gamma', 'A bolt of water.', ['water']),
};

describe('matchNodes', () => {
  it('matches nothing when no text and no tags are given', () => {
    expect(matchNodes(small, '  ', []).size).toBe(0);
  });
  it('text matches name or text, ignoring case', () => {
    expect([...matchNodes(small, 'BOLT', [])].sort()).toEqual(['a', 'c']);
    expect([...matchNodes(small, 'shield', [])]).toEqual(['b']);
  });
  it('selected tags match any of them', () => {
    expect([...matchNodes(small, '', ['ward', 'water'])].sort()).toEqual(['b', 'c']);
  });
  it('text and tags combine with AND', () => {
    expect([...matchNodes(small, 'bolt', ['water'])]).toEqual(['c']);
    expect(matchNodes(small, 'shield', ['bolt']).size).toBe(0);
  });
  it('finds real nodes by tag', () => {
    expect(matchNodes(A, '', ['blast']).size).toBeGreaterThan(0);
  });
});
