import { describe, expect, it } from 'vitest';
import { buildTree } from '../buildTree';
import { pool, spentOf, whyNot } from '../rules';
import { completeCharacter, D } from '../../testing/fixtures';
import { treeStateOf } from './character';
import { nodeChoiceOptions, openNodeChoices } from './nodeChoices';
import { validateCharacter } from './validate';

const tree = buildTree();
const chakraIssues = (c: Parameters<typeof validateCharacter>[0]) =>
  validateCharacter(c, D).filter((i) => i.step === 'tree');

describe('character complete: chakra points', () => {
  it('is complete at level 1, where there is nothing to spend', () => {
    expect(validateCharacter(completeCharacter(), D)).toEqual([]);
  });

  it('is incomplete while chakra points are unspent, and names how many', () => {
    const c = completeCharacter({ level: 2 });
    const left = pool(treeStateOf(c)) - spentOf(c.taken);
    expect(left).toBeGreaterThan(0);
    const issues = chakraIssues(c);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain(String(left));
  });

  it('is complete again once every point is spent', () => {
    let c = completeCharacter({ level: 2 });
    for (let guard = 0; guard < 60 && pool(treeStateOf(c)) - spentOf(c.taken) > 0; guard++) {
      const next = [...tree.byId.values()].find(
        (n) => !c.taken.includes(n.id) && !whyNot(tree, treeStateOf(c), n, c.taken),
      );
      if (!next) break;
      c = { ...c, taken: [...c.taken, next.id] };
    }
    expect(pool(treeStateOf(c)) - spentOf(c.taken)).toBe(0);
    for (const n of openNodeChoices(c))
      c = {
        ...c,
        nodePicks: { ...c.nodePicks, [n.nodeId]: nodeChoiceOptions(c, D, n.nodeId)[0]!.id },
      };
    expect(chakraIssues(c)).toEqual([]);
  });
});
