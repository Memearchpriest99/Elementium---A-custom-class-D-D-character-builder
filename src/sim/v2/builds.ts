import fs from 'node:fs';
import path from 'node:path';
import './data'; // registers the Node loader of the 5e snapshot with the browser-safe engine
import { BuildFileSchema, type Build } from './spec';

/** Loads and validates every `builds/*.json` (an array of builds per class file), sorted by file then order. */
export function loadBuilds(dir = path.join(import.meta.dirname, 'builds')): Build[] {
  const out: Build[] = [];
  for (const file of fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const raw: unknown = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    const parsed = BuildFileSchema.safeParse(raw);
    if (!parsed.success) throw new Error(`${file}: ${parsed.error.message}`);
    out.push(...parsed.data);
  }
  const ids = new Set<string>();
  for (const b of out) {
    if (ids.has(b.id)) throw new Error(`duplicate build id "${b.id}"`);
    ids.add(b.id);
  }
  return out;
}
