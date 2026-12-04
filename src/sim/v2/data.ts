import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { Class5eSchema, Spell5eSchema } from '../../data/schemas';
import { registerData5e } from './dataStore';

/**
 * Sim-only loaders for the 5e snapshot (docs/sim-data.md). Read from disk on purpose: the files are ~1.4 MB and must
 * never reach the app bundle. Parsed once, cached. Importing this module registers the loader with `dataStore.ts`,
 * which is what the (browser-safe) engine reads through.
 */
const dir = path.join(import.meta.dirname, '..', '..', 'data', '5e');
const read = (n: string): unknown => JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'));

registerData5e(() => ({
  classes: new Map(
    z
      .array(Class5eSchema)
      .parse(read('classes.json'))
      .map((c) => [c.name, c]),
  ),
  spells: new Map(
    z
      .array(Spell5eSchema)
      .parse(read('spells.json'))
      .map((s) => [s.name.toLowerCase(), s]),
  ),
}));

export { class5e, classes5e, spell5e, spells5e } from './dataStore';
