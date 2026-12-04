import type { Background } from '../../data/schemas';
import { SKILL_BY_ID } from './skills';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Tool label for display: "anyGamingSet ×1" -> "any gaming set ×1", "choose ×[object Object]" -> "tool of your choice". */
export function humanTool(t: string): string {
  if (t.startsWith('choose')) return 'tool of your choice';
  const m = /^any(.+?)(\s×\d+)?$/.exec(t);
  if (m) {
    const words = (m[1] ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
    return `any ${words}${m[2] ?? ''}`;
  }
  return t.replace(/([a-z])([A-Z])/g, '$1 $2');
}

/** Split on commas that are not inside parentheses. */
function splitTopLevel(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** Items that are not worth naming in a one-line summary (purses and clothes are always there). */
const SKIP_GEAR = /pouch|purse|\bgp\b|clothes|clothing/i;

/** The first `max` notable starting items, shortened: "A holy symbol (a gift...)" -> "holy symbol". */
export function gearWords(equipment: string, max = 2): string[] {
  const out: string[] = [];
  for (const raw of splitTopLevel(equipment)) {
    const s = raw
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\.$/, '')
      .replace(/^and\s+/i, '')
      .replace(/^(a|an|one|the|some)\s+/i, '')
      .replace(/^set of\s+/i, '')
      .replace(/^(a|an|one)\s+/i, '')
      .split(/\s(?:containing|stuffed|with|from|that|to|or|of your choice)\b/i)[0]!
      .trim()
      .toLowerCase();
    if (!s || SKIP_GEAR.test(s)) continue;
    out.push(s);
    if (out.length === max) break;
  }
  return out;
}

export function languageCount(bg: Background): number {
  const l = bg.languages;
  return l.fixed.length + l.standard + l.any + (l.choose?.count ?? 0);
}

export interface BackgroundSummaryParts {
  skills: string;
  languages: string;
  gear: string;
}

export function backgroundSummaryParts(bg: Background): BackgroundSummaryParts {
  const names = bg.skills.fixed.map((id) => SKILL_BY_ID.get(id)?.name ?? cap(id));
  const picks = bg.skills.any + (bg.skills.choose?.count ?? 0);
  if (picks > 0) names.push(`${picks} of your choice`);
  const n = languageCount(bg);
  return {
    skills: names.join(', '),
    languages: n > 0 ? `${n} language${n > 1 ? 's' : ''}` : '',
    gear: gearWords(bg.equipment).join(', '),
  };
}

/** One line for a background card, e.g. "Insight, Religion · 2 languages · holy symbol, prayer book". */
export function backgroundSummary(bg: Background): string {
  const p = backgroundSummaryParts(bg);
  return [p.skills, p.languages, p.gear].filter(Boolean).join(' · ');
}
