// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import abilities from './abilities.json';

/**
 * docs/design/Skill_Tree.md is the readable copy of abilities.json. Ordinary nodes are table rows
 * `| # | `id` | Name | Upgrades | Effect |`; diamonds are `**#N Name** (`id`): C chi, Action. text` followed by an
 * element table `| Element | Variant |`. This test fails when the two disagree (edit both, or fix the markdown).
 */
interface Node {
  name: string;
  text: string;
  kind: string;
  upgrades?: string[];
  cost?: number;
  action?: string;
  elementModifiers?: Record<string, string>;
}
const nodes = abilities as unknown as Record<string, Node>;

const md = fs.readFileSync(path.resolve(__dirname, '../../docs/design/Skill_Tree.md'), 'utf8').replace(/\r\n/g, '\n');
const norm = (s: string) => s.replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface MdNode {
  id: string;
  name: string;
  upgrades?: string;
  text: string;
  cost?: number;
  action?: string;
  variants?: Record<string, string>;
}
const found = new Map<string, MdNode>();
const dupes: string[] = [];
const add = (n: MdNode) => {
  if (found.has(n.id)) dupes.push(n.id);
  found.set(n.id, n);
};

const lines = md.split('\n');
for (let i = 0; i < lines.length; i++) {
  const line = lines[i]!;
  const row = /^\| (\d+) \| `([^`]+)` \| (.+?) \| (.+?) \| (.*) \|$/.exec(line);
  if (row) {
    add({ id: row[2]!, name: norm(row[3]!), upgrades: norm(row[4]!), text: norm(row[5]!) });
    continue;
  }
  const dia = /^\*\*#\d+ (.+?)\*\* \(`([^`]+)`\): (\d+) chi, ([^.]+)\. (.*)$/.exec(line);
  if (dia) {
    const variants: Record<string, string> = {};
    for (let j = i + 1; j < lines.length && !lines[j]!.startsWith('**#') && !lines[j]!.startsWith('#'); j++) {
      const v = /^\| (\w+) \| (.*) \|$/.exec(lines[j]!);
      if (v && v[1] !== 'Element') variants[v[1]!.toLowerCase()] = norm(v[2]!);
    }
    add({ id: dia[2]!, name: norm(dia[1]!), cost: Number(dia[3]), action: norm(dia[4]!), text: norm(dia[5]!), variants });
  }
}

describe('Skill_Tree.md vs abilities.json', () => {
  it('lists each node exactly once', () => {
    expect(dupes).toEqual([]);
  });

  it('lists no node that abilities.json lacks, and lacks none that it has', () => {
    const json = new Set(Object.keys(nodes));
    expect([...found.keys()].filter((id) => !json.has(id))).toEqual([]);
    expect([...json].filter((id) => !found.has(id))).toEqual([]);
  });

  it('every node has the same name, kind data and text', () => {
    const problems: string[] = [];
    for (const [id, n] of Object.entries(nodes)) {
      const m = found.get(id);
      if (!m) continue;
      if (norm(n.name) !== m.name) problems.push(`${id}: name json "${n.name}" md "${m.name}"`);
      if (norm(n.text) !== m.text) problems.push(`${id}: text\n  json: ${norm(n.text)}\n  md:   ${m.text}`);
      if (n.kind === 'upgrade') {
        if (m.upgrades === undefined) problems.push(`${id}: json upgrade node is not a table row in the markdown`);
        else if ((n.upgrades ?? []).join(', ') !== m.upgrades) problems.push(`${id}: upgrades json "${(n.upgrades ?? []).join(', ')}" md "${m.upgrades}"`);
      } else {
        if (m.cost === undefined) problems.push(`${id}: json ability node is not a diamond entry in the markdown`);
        else {
          if (n.cost !== m.cost) problems.push(`${id}: cost json ${n.cost} md ${m.cost}`);
          if (n.action !== m.action) problems.push(`${id}: action json "${n.action}" md "${m.action}"`);
          const jv = Object.entries(n.elementModifiers ?? {}).map(([k, v]) => [k, norm(v)]);
          const mv = Object.entries(m.variants ?? {});
          if (JSON.stringify(jv) !== JSON.stringify(mv)) {
            for (const [k, v] of jv) if (m.variants?.[k!] !== v) problems.push(`${id}: ${cap(k!)} variant\n  json: ${v}\n  md:   ${m.variants?.[k!]}`);
            if (jv.length !== mv.length) problems.push(`${id}: variant count json ${jv.length} md ${mv.length}`);
          }
        }
      }
    }
    expect(problems.join('\n')).toBe('');
  });
});
