import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { migrateBuild } from '../../../scripts/sim-builds-core-migrate.mjs';
import { classes5e } from './data';
import { assertBuild } from './evaluate';
import { COUNT_EXEMPT, spellRuleViolations } from './spellRules';
import { SPELL_OVERRIDES } from './spells';
import { OVERRIDE_FILES } from './spellOverrides/index';
import { allBuilds } from './testSupport';
import { BuildSchema } from './spec';

const dir = import.meta.dirname;

describe('build coverage', () => {
  it('there is exactly one build per subclass of every class of the 5e snapshot, names matching, ids unique', () => {
    const ids = new Set<string>();
    let subclasses = 0;
    for (const cls of classes5e().values())
      for (const sub of cls.subclasses) {
        subclasses++;
        const found = allBuilds.filter((b) => b.class === cls.name && b.subclass === sub.name);
        expect(found.length, `${cls.name}: ${sub.name}`).toBe(1);
        expect(found[0]!.source, `${sub.name} source`).toBe(sub.source);
      }
    for (const b of allBuilds) {
      expect(ids.has(b.id), `duplicate id ${b.id}`).toBe(false);
      ids.add(b.id);
      const cls = classes5e().get(b.class);
      expect(cls, `${b.id}: unknown class ${b.class}`).toBeTruthy();
      expect(
        cls!.subclasses.some((s) => s.name === b.subclass),
        `${b.id}: unknown subclass ${b.subclass}`,
      ).toBe(true);
    }
    expect(allBuilds.length).toBe(subclasses);
  });
});

describe('spell list rules (assertBuild)', () => {
  const wizard = (spells: object, casting: object = {}) =>
    BuildSchema.parse({
      id: 'probe',
      class: 'Wizard',
      subclass: 'School of Evocation',
      source: 'PHB',
      chassis: { hitDie: 6, mainAbility: 'int', ac: 12, saves: ['int', 'wis'] },
      resources: { casting: { class: 'Wizard', progression: 'full', ability: 'int', ...casting } },
      spells,
    });
  const cantrips = ['Fire Bolt', 'Mage Hand', 'Ray of Frost', 'Light', 'Prestidigitation'];

  it('every build passes the rules, but the known count exemptions', () => {
    for (const b of allBuilds) expect(spellRuleViolations(b), b.id).toEqual([]);
  });

  it('the exemption list is honest: exactly the builds that still list more than the class table allows', () => {
    const strict = allBuilds
      .filter((b) => spellRuleViolations(b, true).length > 0)
      .map((b) => b.id)
      .sort();
    expect(strict).toEqual(Object.keys(COUNT_EXEMPT).sort());
  });

  it('counts the non-cantrip spells against the class table (prepared: level + modifier)', () => {
    // level 2 wizard with Int +3: 5 prepared spells
    const six = ['Magic Missile', 'Shield', 'Mage Armor', 'Sleep', 'Burning Hands', 'Thunderwave'];
    expect(() => assertBuild(wizard({ '0': cantrips, '1': six }))).toThrow(
      /6 spells listed but the class table allows 5/,
    );
    // the same six held only from level 5 (a window): at level 2 only one counts
    const window = six.map((n, i) => (i < 5 ? n : { name: n, from: 5 }));
    expect(() => assertBuild(wizard({ '0': cantrips, '1': window }))).not.toThrow();
  });

  it('cantrips listed: at least the class table count; "0x" cantrips are free', () => {
    expect(() => assertBuild(wizard({ '0': cantrips.slice(0, 3), '1': ['Shield'] }))).toThrow(
      /cantrips listed but the class table gives/,
    );
    expect(() =>
      assertBuild(wizard({ '0': cantrips, '0x': ['Guidance'], '1': ['Shield'] })),
    ).toThrow(/not on the Wizard list/);
    expect(() =>
      assertBuild(wizard({ '0': cantrips, '0x': ['Light'], '1': ['Shield'] })),
    ).not.toThrow();
  });

  it('no spell twice, and every spell on the class or subclass list', () => {
    expect(() => assertBuild(wizard({ '0': cantrips, '1': ['Shield', 'Shield'] }))).toThrow(
      /listed twice/,
    );
    expect(() => assertBuild(wizard({ '0': cantrips, '1': ['Cure Wounds'] }))).toThrow(
      /not on the Wizard list/,
    );
    // a subclass spell is on its list: Order of Scribes does not have Time Ravage, Chronurgy does
    const b = wizard({ '0': cantrips, '1': ['Shield'], '9': ['Time Ravage'] });
    expect(spellRuleViolations({ ...b, subclass: 'School of Evocation' }).join()).toMatch(
      /Time Ravage/,
    );
  });
});

describe('spell override files', () => {
  const files = [
    'spellOverrides.json',
    ...fs
      .readdirSync(path.join(dir, 'spellOverrides'))
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => `spellOverrides/${f}`),
  ];

  it('the static import index lists every JSON file of the folder, in merge order', () => {
    expect(OVERRIDE_FILES.map((f) => f.file)).toEqual(files);
  });

  it('no spell has different values in two files (the merge order must never decide a score)', () => {
    const seen = new Map<string, { file: string; json: string }>();
    const conflicts: string[] = [];
    for (const f of OVERRIDE_FILES)
      for (const [spell, value] of Object.entries(f.data)) {
        const json = JSON.stringify(value);
        const prev = seen.get(spell);
        if (prev && prev.json !== json) conflicts.push(`${spell}: ${prev.file} vs ${f.file}`);
        else if (!prev) seen.set(spell, { file: f.file, json });
      }
    expect(conflicts).toEqual([]);
    expect(Object.keys(SPELL_OVERRIDES).length).toBe(seen.size);
  });
});

describe('build JSON and the core-engine migration', () => {
  it('is already migrated: the migration (proportional cuts, needs, duplicate spells) changes nothing', () => {
    for (const f of fs.readdirSync(path.join(dir, 'builds')).filter((x) => x.endsWith('.json'))) {
      const builds = JSON.parse(fs.readFileSync(path.join(dir, 'builds', f), 'utf8')) as unknown[];
      for (const b of builds)
        expect(migrateBuild(structuredClone(b)), `${f} ${(b as { id: string }).id}`).toBe(0);
    }
  });
});
