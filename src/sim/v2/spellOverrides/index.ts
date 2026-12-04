import base from '../spellOverrides.json';
import artificerBardWarlock from './artificer-bard-warlock.json';
import cleric from './cleric.json';
import core2 from './core2.json';
import druidSorcerer from './druid-sorcerer.json';
import wizard from './wizard.json';

/**
 * Every spell override file in merge order: the shared `spellOverrides.json` first, then `spellOverrides/*.json` by file name.
 * A plain static list instead of `import.meta.glob`, whose result Vitest can serve stale from its cache. A test
 * (`spells.test.ts`) fails when a JSON file of the folder is missing here and when two files give one spell different values,
 * so the order never decides a score; add a new file here and nowhere else.
 */
export const OVERRIDE_FILES: { file: string; data: Record<string, unknown> }[] = [
  { file: 'spellOverrides.json', data: base },
  { file: 'spellOverrides/artificer-bard-warlock.json', data: artificerBardWarlock },
  { file: 'spellOverrides/cleric.json', data: cleric },
  { file: 'spellOverrides/core2.json', data: core2 },
  { file: 'spellOverrides/druid-sorcerer.json', data: druidSorcerer },
  { file: 'spellOverrides/wizard.json', data: wizard },
];
