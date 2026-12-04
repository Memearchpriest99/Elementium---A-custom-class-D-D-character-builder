import { describe, expect, it } from 'vitest';
import { whyNot } from '../../../core/rules';
import { pool } from '../../../core/rules';
import { loadGameData } from '../../../data';
import { SCORE_LEVELS } from '../axes';
import { assertBuildNoSpells } from './testUtil';
import { atLevel, elementiumBuilds } from './builds';
import { compileCharacter } from './compile';
import { theTree } from './path';
import { treeStateOf } from '../../../core/character/character';
import { evaluate } from '../evaluate';

const d = loadGameData();
const builds = elementiumBuilds(d);

describe('representative builds', () => {
  it('has 16+ Masters, 24 ordered Weavers, 4 Spirits with unique ids', () => {
    expect(builds.filter((b) => b.id.startsWith('master-')).length).toBeGreaterThanOrEqual(16);
    expect(builds.filter((b) => b.id.startsWith('weaver-')).length).toBe(24);
    const w = builds.filter((b) => b.id.startsWith('weaver-')).map((b) => b.id);
    for (const id of w) {
      const [, x, y] = id.split('-');
      expect(w, `${id} has its reverse`).toContain(`weaver-${y}-${x}`);
    }
    expect(builds.filter((b) => b.id.startsWith('spirit-')).length).toBe(4);
    expect(new Set(builds.map((b) => b.id)).size).toBe(builds.length);
  });
  it('every path is legal at each level 2..20 and within the pool', () => {
    const T = theTree();
    for (const b of builds)
      for (let level = 2; level <= 20; level++) {
        const c = atLevel(b.character, level);
        expect(c.taken.length - 1, `${b.id} L${level}`).toBeLessThanOrEqual(pool(treeStateOf(c)));
        const list: string[] = [];
        for (const id of c.taken) {
          expect(
            whyNot(T, treeStateOf(c), T.byId.get(id)!, list),
            `${b.id} L${level} ${id}`,
          ).toBeNull();
          list.push(id);
        }
      }
  });
  it('every compiled build is a valid v2 build at every scored level', () => {
    for (const b of builds)
      for (const level of SCORE_LEVELS) {
        const build = compileCharacter(atLevel(b.character, level), d);
        assertBuildNoSpells(build, level);
      }
  });
  it('a stronger path scores higher damage than the bare character', () => {
    const b = builds.find((x) => x.id.startsWith('master-fire'))!;
    const bare = { ...atLevel(b.character, 11), taken: ['start'] };
    const full = atLevel(b.character, 11);
    const s = (c: typeof bare) => evaluate(compileCharacter(c, d), { level: 11 }).scores.damage;
    expect(s(full)).toBeGreaterThan(s(bare));
  });
});
