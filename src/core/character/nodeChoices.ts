// Chakra nodes that ask the player for a character choice, stored per node id on the character (`nodePicks`).
// Only these two store a pick; the other "choose" nodes are choices made in play (spec: Ron review 2).
import type { Background } from '../../data/schemas';
import type { Character } from './character';
import type { GameData } from './derived';
import { computeDerived, lookup } from './derived';
import { humanTool } from './backgroundSummary';
import { allSkills } from './proficiencies';
import { SKILLS, SKILL_BY_ID, STUDENT_NODE, TOOL_MASTERY_NODE } from './skills';
import { fixedTools } from './tools';

export interface NodeChoiceDef {
  nodeId: string;
  /** The node's name, the title of its box on the Chakra page. */
  name: string;
  prompt: string;
}
export interface NodeChoiceOption {
  id: string;
  name: string;
  kind: 'skill' | 'tool';
}

export const NODE_CHOICES: NodeChoiceDef[] = [
  { nodeId: STUDENT_NODE, name: 'Student of the Elements', prompt: 'Choose a skill' },
  {
    nodeId: TOOL_MASTERY_NODE,
    name: 'Tool Mastery',
    prompt: 'Choose a skill or tool you are proficient with',
  },
];

/** The one wording of a node-pick dropdown, shared by the Chakra page and the Proficiencies step. */
export const nodePickLabel = (n: NodeChoiceDef) => `${n.name} (Chakra node): ${n.prompt}`;
export const NODE_PICK_PLACEHOLDER = 'Choose…';
export const nodeOptionLabel = (o: NodeChoiceOption) =>
  o.kind === 'tool' ? `${o.name} (tool)` : o.name;

/** The one place a node pick is written: the character with `nodeId` set to `pick`. */
export const withNodePick = (c: Character, nodeId: string, pick: string): Character => ({
  ...c,
  nodePicks: { ...c.nodePicks, [nodeId]: pick },
});

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Tools the character is proficient with: the background's fixed tools and its tool picks. */
export function ownedTools(c: Character, bg: Background | undefined): string[] {
  return [
    ...new Set([
      ...fixedTools(bg).filter((t) => !t.startsWith('choose') && !t.startsWith('any')),
      ...c.backgroundTools.filter((t): t is string => !!t),
    ]),
  ];
}

/** The pick stored for a node, or null when the node is not taken or nothing is picked. */
export function nodePickOf(c: Character, nodeId: string): string | null {
  return c.taken.includes(nodeId) ? (c.nodePicks[nodeId] ?? null) : null;
}

/** The taken nodes that ask for a pick, in tree-rule order. */
export const openNodeChoices = (c: Character): NodeChoiceDef[] =>
  NODE_CHOICES.filter((n) => c.taken.includes(n.nodeId));

/** What a node's picker offers: Student any skill not already owned; Tool Mastery a skill or tool already proficient. */
export function nodeChoiceOptions(c: Character, d: GameData, nodeId: string): NodeChoiceOption[] {
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  const skill = (id: string): NodeChoiceOption => ({
    id,
    name: SKILL_BY_ID.get(id)?.name ?? id,
    kind: 'skill',
  });
  if (nodeId === STUDENT_NODE) {
    const rest = Object.fromEntries(
      Object.entries(c.nodePicks).filter(([k]) => k !== STUDENT_NODE),
    );
    const owned = allSkills({ ...c, nodePicks: rest }, race, bg);
    return SKILLS.filter((s) => !owned.has(s.id)).map((s) => skill(s.id));
  }
  if (nodeId === TOOL_MASTERY_NODE) {
    const owned = allSkills(c, race, bg);
    return [
      ...SKILLS.filter((s) => owned.has(s.id)).map((s) => skill(s.id)),
      ...ownedTools(c, bg).map((t): NodeChoiceOption => ({
        id: t,
        name: capitalise(humanTool(t)),
        kind: 'tool',
      })),
    ];
  }
  return [];
}

/** Messages for the taken nodes whose pick is missing (an open choice on the Chakra step). */
export function nodeChoiceIssues(c: Character): string[] {
  return openNodeChoices(c)
    .filter((n) => !c.nodePicks[n.nodeId])
    .map((n) => `${n.name}: ${n.prompt.charAt(0).toLowerCase()}${n.prompt.slice(1)}`);
}

/** Drops a pick whose node is gone, whose skill is unknown, or (Tool Mastery) whose proficiency is lost. Returns the labels cleared. */
export function clearStaleNodePicks(
  c: Character,
  d: GameData,
): { character: Character; cleared: string[] } {
  let cur = c;
  const cleared: string[] = [];
  // Student first: Tool Mastery may point at the skill it gave.
  for (const n of NODE_CHOICES) {
    const pick = cur.nodePicks[n.nodeId];
    if (pick === undefined) continue;
    const ok =
      cur.taken.includes(n.nodeId) &&
      (n.nodeId === STUDENT_NODE
        ? SKILL_BY_ID.has(pick)
        : nodeChoiceOptions(cur, d, n.nodeId).some((o) => o.id === pick));
    if (ok) continue;
    const rest = Object.fromEntries(Object.entries(cur.nodePicks).filter(([k]) => k !== n.nodeId));
    cur = { ...cur, nodePicks: rest };
    cleared.push(`${n.name} choice`);
  }
  // A key that belongs to no choice node goes without a report.
  const known = new Set(NODE_CHOICES.map((n) => n.nodeId));
  if (Object.keys(cur.nodePicks).some((k) => !known.has(k)))
    cur = {
      ...cur,
      nodePicks: Object.fromEntries(Object.entries(cur.nodePicks).filter(([k]) => known.has(k))),
    };
  return { character: cur, cleared };
}

export interface NodePickSummary {
  nodeId: string;
  /** The node's name, the source shown on every page. */
  name: string;
  pick: string | null;
  pickName: string;
  kind: 'skill' | 'tool';
  /** Tool Mastery: the proficiency bonus is doubled for this pick. */
  doubled: boolean;
  /** One line for the character page, the review and the PDF. */
  text: string;
}

/** The taken choice nodes with their picks, worded once for the character page, the review and the PDF. */
export function nodePickSummaries(c: Character, d: GameData): NodePickSummary[] {
  const x = computeDerived(c, d);
  return openNodeChoices(c).map((n) => {
    const pick = c.nodePicks[n.nodeId] ?? null;
    const isSkill = pick !== null && SKILL_BY_ID.has(pick);
    const pickName =
      pick === null ? '' : isSkill ? SKILL_BY_ID.get(pick)!.name : capitalise(humanTool(pick));
    const doubled = n.nodeId === TOOL_MASTERY_NODE && pick !== null;
    const bonus = x.mastery?.bonus ?? 0;
    const text =
      pick === null
        ? `${n.name}: not chosen yet`
        : doubled
          ? `${n.name}: ${pickName}, proficiency doubled (${bonus >= 0 ? '+' : ''}${bonus})`
          : `${n.name}: ${pickName} (${isSkill ? 'skill' : 'tool'} proficiency)`;
    return {
      nodeId: n.nodeId,
      name: n.name,
      pick,
      pickName,
      kind: isSkill ? 'skill' : 'tool',
      doubled,
      text,
    };
  });
}
