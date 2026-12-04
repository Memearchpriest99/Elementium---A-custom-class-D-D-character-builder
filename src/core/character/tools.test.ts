import { describe, expect, it } from 'vitest';
import { newCharacter } from './character';
import { toolSlots, fixedTools, toolIssues } from './tools';
import { proficiencySources } from './proficiencySources';
import { makeLegal } from './legal';
import { buildTree } from '../buildTree';
import { D } from '../../testing/fixtures';

const bg = (id: string) => D.backgrounds.find((b) => b.id === id)!;

describe('background tool choices', () => {
  it('turns "any X" tool grants into choice slots and keeps the rest fixed', () => {
    const b = bg('baldur-s-gate-criminal--bgdia');
    expect(toolSlots(b)).toHaveLength(1);
    expect(toolSlots(b)[0]!.from).toContain('dice set');
    expect(fixedTools(b)).toEqual(["thieves' tools"]);
    expect(toolSlots(bg('acolyte--phb'))).toEqual([]);
  });

  it('feeds the picks to the proficiency sources and reports unpicked slots', () => {
    const b = bg('baldur-s-gate-criminal--bgdia');
    const c = newCharacter({ backgroundId: b.id, backgroundTools: ['dice set'] });
    const tools = proficiencySources(c, D).tools;
    expect(tools.map((t) => t.name)).toEqual(["Thieves' tools", 'Dice set']);
    expect(toolIssues(newCharacter({ backgroundId: b.id }), b)).toHaveLength(1);
    expect(toolIssues(c, b)).toEqual([]);
  });

  it('drops picks that no slot offers', () => {
    const c = newCharacter({ backgroundId: 'acolyte--phb', backgroundTools: ['dice set'] });
    expect(makeLegal(c, buildTree(), D).character.backgroundTools).toEqual([]);
  });
});
