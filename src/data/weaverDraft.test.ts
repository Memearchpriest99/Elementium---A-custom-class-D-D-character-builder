// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { diffText, parseWeaverDraft, toJsonText } from '../../scripts/weaverDraft';

const root = path.resolve(__dirname, '../..');
const draft = fs.readFileSync(path.join(root, 'docs/design/Weaver_Draft.md'), 'utf8');
const jsonText = fs.readFileSync(path.join(root, 'src/data/class/weaverCalling.json'), 'utf8');

describe('Weaver_Draft.md vs weaverCalling.json', () => {
  it('the JSON is exactly what the draft generates (run `pnpm gen:weaver` after editing the draft)', () => {
    const generated = toJsonText(parseWeaverDraft(draft, JSON.parse(jsonText).levels));
    if (generated !== jsonText) throw new Error('weaverCalling.json differs from the draft:\n' + diffText(jsonText, generated));
    expect(generated).toBe(jsonText);
  });

  it('a changed card line in the draft is detected', () => {
    const edited = draft.replace('have a +1 bonus until your next turn', 'have a +2 bonus until your next turn');
    expect(edited).not.toBe(draft);
    const generated = toJsonText(parseWeaverDraft(edited, JSON.parse(jsonText).levels));
    expect(generated).not.toBe(jsonText);
  });
});
