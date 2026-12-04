import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SCORE_LEVELS } from './axes';
import { slotsAt } from './chassis';
import { VARIABLES } from './context';
import { class5e } from './data';
import { assertBuild } from './evaluate';
import { exprVariables } from './expr';
import { loadBuilds } from './builds';
import { BuildSchema, ProgSchema, at, spellRefName, type BuildInput } from './spec';

const builds = loadBuilds();
const SPELL_ONLY = ['slotLevel', 'spellLevel', 'dmgAvg', 'parts', 'reach', 'healAvg'];
const KNOWN = new Set([...Object.keys(VARIABLES), ...SPELL_ONLY]);

const minimal = (): BuildInput => ({
  id: 'test',
  class: 'Fighter',
  subclass: 'Test',
  source: 'PHB',
  chassis: { hitDie: 10, mainAbility: 'str', ac: 16, saves: ['str'] },
});

describe('build spec schema', () => {
  it('loads every builds/*.json and every build passes assertBuild', () => {
    expect(builds.length).toBeGreaterThanOrEqual(8);
    for (const b of builds) assertBuild(b);
  });

  it('accepts a minimal build and fills the defaults', () => {
    const b = BuildSchema.parse(minimal());
    expect(b.features).toEqual([]);
    expect(b.chassis.speed).toBe(30);
    expect(b.resources.pools).toEqual([]);
  });

  it('is strict: unknown keys, bad enums and missing fields are rejected', () => {
    expect(BuildSchema.safeParse({ ...minimal(), surprise: 1 }).success).toBe(false);
    expect(
      BuildSchema.safeParse({ ...minimal(), chassis: { ...minimal().chassis, hitDie: 7 } }).success,
    ).toBe(false);
    const { id: _id, ...noId } = minimal();
    void _id;
    expect(BuildSchema.safeParse(noId).success).toBe(false);
    expect(BuildSchema.safeParse({ ...minimal(), id: 'Bad Id' }).success).toBe(false);
    const feature = (extra: object) => ({
      ...minimal(),
      features: [{ name: 'f', per: { damage: '1' }, source: 'text', ...extra }],
    });
    expect(BuildSchema.safeParse(feature({})).success).toBe(true);
    expect(BuildSchema.safeParse(feature({ lane: 'standard' })).success).toBe(false);
    expect(BuildSchema.safeParse(feature({ per: { healing: '1' } })).success).toBe(false);
    expect(BuildSchema.safeParse(feature({ source: '' })).success).toBe(false);
    expect(BuildSchema.safeParse(feature({ rounds: 5 })).success).toBe(false);
  });

  it('step functions pick the last step at or below the level', () => {
    const p = ProgSchema.parse([
      { from: 1, value: 1 },
      { from: 5, value: 2 },
      { from: 11, value: 3 },
    ]);
    expect([1, 4, 5, 10, 11, 20].map((l) => at(p, l))).toEqual([1, 1, 2, 2, 3, 3]);
    expect(at(7, 3)).toBe(7);
    expect(at(undefined, 3, 9)).toBe(9);
  });

  it('fails loudly on an unknown variable, function or spell, and says where', () => {
    const base = minimal();
    const withFeature = (per: object): ReturnType<typeof BuildSchema.parse> =>
      BuildSchema.parse({
        ...base,
        features: [{ name: 'Bad', per, source: 'text' }],
      });
    expect(() => assertBuild(withFeature({ damage: 'strik * 2' }))).toThrow(
      /unknown variable "strik"/,
    );
    expect(() => assertBuild(withFeature({ damage: 'sqrt(4)' }))).toThrow(/unknown function sqrt/);
    expect(() => assertBuild(withFeature({ damage: '2 +' }))).toThrow(/expression/);
    const spellBuild = BuildSchema.parse({
      ...base,
      resources: { casting: { class: 'Wizard', progression: 'full', ability: 'int' } },
      spells: { '3': ['Fireballl'] },
    });
    expect(() => assertBuild(spellBuild)).toThrow(/unknown spell "Fireballl"/);
    const wrongLevel = BuildSchema.parse({
      ...spellBuild,
      spells: { '2': ['Fireball'] },
    });
    expect(() => assertBuild(wrongLevel)).toThrow(/level 3 but listed under "2"/);
    const noPool = BuildSchema.parse({
      ...base,
      features: [{ name: 'F', pool: 'ki', per: { damage: '1' }, source: 'text' }],
    });
    expect(() => assertBuild(noPool)).toThrow(/unknown pool "ki"/);
  });

  it('every expression in every build only reads documented variables', () => {
    for (const b of builds) {
      const exprs: string[] = [];
      for (const f of b.features) exprs.push(...(Object.values(f.per) as string[]));
      for (const r of b.riders) exprs.push(r.add);
      for (const p of b.resources.pools) exprs.push(p.n);
      if (b.resources.casting?.recovery) exprs.push(b.resources.casting.recovery);
      for (const e of exprs)
        for (const v of exprVariables(e))
          expect(KNOWN.has(v), `${b.id}: variable "${v}" in "${e}"`).toBe(true);
    }
  });

  it('spell lists use real spell names under the right level', () => {
    for (const b of builds)
      for (const [lvl, refs] of Object.entries(b.spells))
        expect(refs.length, `${b.id} level ${lvl}`).toBeGreaterThan(0);
    // spellRefName handles both forms
    expect(spellRefName('Fireball')).toBe('Fireball');
    expect(spellRefName({ name: 'Fireball', from: 5 })).toBe('Fireball');
  });

  it('the slot tables match the class tables of the snapshot', () => {
    for (const [name, prog] of [
      ['Wizard', 'full'],
      ['Cleric', 'full'],
      ['Druid', 'full'],
      ['Bard', 'full'],
      ['Sorcerer', 'full'],
      ['Paladin', 'half'],
      ['Ranger', 'half'],
      ['Artificer', 'artificer'],
    ] as const)
      for (let level = 1; level <= 20; level++) {
        const row = class5e(name).table[level - 1]!.slots ?? [];
        const want = [...row];
        while (want.length > 0 && want[want.length - 1] === 0) want.pop();
        expect(slotsAt(prog, level).slots, `${name} ${level}`).toEqual(want);
      }
    expect(slotsAt('pact', 5)).toEqual({ slots: [0, 0, 2], pact: true });
    expect(slotsAt('pact', 11).slots).toEqual([0, 0, 0, 0, 3]);
    expect(slotsAt('third', 7).slots).toEqual([4, 2]);
    expect(slotsAt('third', 2).slots).toEqual([]);
  });

  it('the builds directory only holds valid JSON arrays with unique ids', () => {
    const dir = path.join(import.meta.dirname, 'builds');
    for (const f of fs.readdirSync(dir))
      expect(Array.isArray(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))).toBe(true);
    expect(new Set(builds.map((b) => b.id)).size).toBe(builds.length);
    expect(SCORE_LEVELS.length).toBe(6);
  });
});

describe('docs', () => {
  it('the JSON examples of BUILD_AUTHORING.md are valid builds', () => {
    const md = fs.readFileSync(path.join(import.meta.dirname, 'BUILD_AUTHORING.md'), 'utf8');
    const fence = '`'.repeat(3);
    const blocks = md
      .split(fence + 'json\n')
      .slice(1)
      .map((part) => part.split(fence)[0]!);
    expect(blocks.length).toBe(3);
    for (const b of blocks) assertBuild(BuildSchema.parse(JSON.parse(b)));
  });

  it('docs/sim-v2.md documents every expression variable', () => {
    const doc = fs.readFileSync(
      path.join(import.meta.dirname, '..', '..', '..', 'docs', 'sim-v2.md'),
      'utf8',
    );
    expect(doc).toContain('## Variables');
    for (const name of Object.keys(VARIABLES)) expect(doc, name).toContain('`' + name + '`');
  });
});
