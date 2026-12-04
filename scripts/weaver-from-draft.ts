/**
 * Regenerates src/data/class/weaverCalling.json from docs/design/Weaver_Draft.md.
 *
 *   pnpm gen:weaver            # write the JSON
 *   pnpm gen:weaver --check    # exit 1 with a diff if the JSON differs from what the draft generates
 *
 * Only `levels` is not in the draft: it is read from the existing JSON and kept as is.
 */
import fs from 'node:fs';
import path from 'node:path';
import { diffText, parseWeaverDraft, toJsonText } from './weaverDraft.ts';

const root = path.resolve(import.meta.dirname, '..');
const DRAFT = path.join(root, 'docs/design/Weaver_Draft.md');
const JSON_PATH = path.join(root, 'src/data/class/weaverCalling.json');

const existing = fs.readFileSync(JSON_PATH, 'utf8');
const generated = toJsonText(
  parseWeaverDraft(fs.readFileSync(DRAFT, 'utf8'), JSON.parse(existing).levels),
);

if (process.argv.includes('--check')) {
  if (generated === existing) {
    console.log('weaverCalling.json matches Weaver_Draft.md');
  } else {
    console.error(
      'weaverCalling.json differs from what Weaver_Draft.md generates:\n' +
        diffText(existing, generated),
    );
    console.error('\nEdit the draft and run `pnpm gen:weaver`, never the JSON by hand.');
    process.exit(1);
  }
} else {
  fs.writeFileSync(JSON_PATH, generated);
  console.log(
    generated === existing ? 'weaverCalling.json unchanged' : 'weaverCalling.json written',
  );
}
