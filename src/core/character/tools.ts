import type { Background } from '../../data/schemas';
import type { Character } from './character';

export const ARTISANS_TOOLS = [
  "alchemist's supplies",
  "brewer's supplies",
  "calligrapher's supplies",
  "carpenter's tools",
  "cartographer's tools",
  "cobbler's tools",
  "cook's utensils",
  "glassblower's tools",
  "jeweler's tools",
  "leatherworker's tools",
  "mason's tools",
  "painter's supplies",
  "potter's tools",
  "smith's tools",
  "tinker's tools",
  "weaver's tools",
  "woodcarver's tools",
];
export const GAMING_SETS = [
  'dice set',
  'dragonchess set',
  'playing card set',
  'three-dragon ante set',
];
export const MUSICAL_INSTRUMENTS = [
  'bagpipes',
  'drum',
  'dulcimer',
  'flute',
  'lute',
  'lyre',
  'horn',
  'pan flute',
  'shawm',
  'viol',
];

export interface ToolSlot {
  label: string;
  from: string[];
}

const KINDS: Record<string, ToolSlot> = {
  anyGamingSet: { label: 'a gaming set', from: GAMING_SETS },
  anyMusicalInstrument: { label: 'a musical instrument', from: MUSICAL_INSTRUMENTS },
  anyArtisansTool: { label: "a set of artisan's tools", from: ARTISANS_TOOLS },
};
const ANY_TOOL: ToolSlot = {
  label: 'a tool',
  from: [...ARTISANS_TOOLS, ...GAMING_SETS, ...MUSICAL_INSTRUMENTS],
};

/** The slots one background grant string opens ("anyGamingSet ×2" is two), or null for a fixed tool. */
function slotsOfGrant(t: string): ToolSlot[] | null {
  if (t.startsWith('choose')) return [ANY_TOOL];
  const m = /^(any\w+?)(?:\s×(\d+))?$/.exec(t);
  const kind = m && KINDS[m[1]!];
  if (!kind) return null;
  return Array.from({ length: Number(m![2] ?? 1) }, () => kind);
}

/** Tools the background grants outright. */
export const fixedTools = (bg: Background | undefined): string[] =>
  (bg?.tools ?? []).filter((t) => !slotsOfGrant(t));

/** The tool choices the background asks for (picks are index-aligned with these). */
export const toolSlots = (bg: Background | undefined): ToolSlot[] =>
  (bg?.tools ?? []).flatMap((t) => slotsOfGrant(t) ?? []);

export function toolIssues(c: Character, bg: Background | undefined): string[] {
  const issues: string[] = [];
  toolSlots(bg).forEach((s, i) => {
    if (!c.backgroundTools[i]) issues.push(`Pick ${s.label} (background)`);
  });
  return issues;
}
