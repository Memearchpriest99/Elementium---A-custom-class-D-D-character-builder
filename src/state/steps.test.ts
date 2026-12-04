// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { newCharacter } from '../core/character/character';
import { loadGameData } from '../data';
import { completedSteps, visibleSteps } from './steps';

const D = loadGameData();

describe('visibleSteps', () => {
  it('hides Feats & ASI for a character with no feat pick and no ASI level yet', () => {
    const steps = visibleSteps(newCharacter({ level: 1, raceId: null }), D);
    expect(steps).not.toContain('feats');
    expect(steps[0]).toBe('basics');
    expect(steps.at(-1)).toBe('sheet');
  });

  it('shows Feats & ASI when the race grants a feat pick', () => {
    const steps = visibleSteps(newCharacter({ level: 1, raceId: 'human-variant--phb' }), D);
    expect(steps).toContain('feats');
  });

  it('keeps the wizard order', () => {
    const steps = visibleSteps(newCharacter({ level: 8, raceId: 'human-variant--phb' }), D);
    expect(steps).toEqual([
      'basics',
      'race',
      'affinity',
      'stats',
      'background',
      'skills',
      'equipment',
      'feats',
      'tree',
      'sheet',
    ]);
  });

  it('shows Feats & ASI from the first ASI level even without a racial feat', () => {
    const c = newCharacter({ level: 4, raceId: null });
    expect(visibleSteps(c, D)).toContain('feats');
  });
});

describe('completedSteps', () => {
  it('is empty for a new character with a blank name', () => {
    expect(completedSteps(newCharacter(), D)).toEqual([]);
  });
});
