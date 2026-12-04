import type { Background, Languages, Race } from '../../data/schemas';
import type { Character } from './character';

/** The 8 standard languages of the 2014 Player's Handbook ("anyStandard" picks come from these). */
export const STANDARD_LANGUAGES = [
  'common',
  'dwarvish',
  'elvish',
  'giant',
  'gnomish',
  'goblin',
  'halfling',
  'orc',
];
/** Every language a player may pick when a feature says "any" (standard, exotic, and the elemental dialects). */
export const ALL_LANGUAGES = [
  ...STANDARD_LANGUAGES,
  'abyssal',
  'celestial',
  'deep speech',
  'draconic',
  'infernal',
  'primordial',
  'sylvan',
  'undercommon',
  'aquan',
  'auran',
  'ignan',
  'terran',
];

export const languageName = (id: string) => id.replace(/\b\w/g, (m) => m.toUpperCase());

export interface LanguageSlot {
  source: 'race' | 'background';
  label: string;
  from: string[];
}

function slotsOf(l: Languages | undefined, source: LanguageSlot['source']): LanguageSlot[] {
  if (!l) return [];
  const out: LanguageSlot[] = [];
  for (let i = 0; i < l.standard; i++)
    out.push({ source, label: 'a standard language', from: STANDARD_LANGUAGES });
  for (let i = 0; i < l.any; i++) out.push({ source, label: 'any language', from: ALL_LANGUAGES });
  for (let i = 0; i < (l.choose?.count ?? 0); i++) {
    out.push({
      source,
      label: l.choose!.from
        ? `one of ${l.choose!.from.map(languageName).join(', ')}`
        : 'any language',
      from: l.choose!.from ?? ALL_LANGUAGES,
    });
  }
  return out;
}

/** Languages the race and background grant outright. */
export function fixedLanguages(race: Race | undefined, bg: Background | undefined): string[] {
  return [...new Set([...(race?.languages.fixed ?? []), ...(bg?.languages.fixed ?? [])])];
}

/** The language choices the character has to make, race first, then background (picks are index-aligned). */
export function languageSlots(race: Race | undefined, bg: Background | undefined): LanguageSlot[] {
  return [...slotsOf(race?.languages, 'race'), ...slotsOf(bg?.languages, 'background')];
}

/** Everything the character can speak: granted languages plus their picks. */
export function knownLanguages(
  c: Character,
  race: Race | undefined,
  bg: Background | undefined,
): string[] {
  const slots = languageSlots(race, bg);
  const picks = slots.map((s, i) => c.languages[i]).filter((p): p is string => !!p);
  return [...new Set([...fixedLanguages(race, bg), ...picks])];
}

/** Problems with the picks: missing, not allowed for the slot, or already known. */
export function languageIssues(
  c: Character,
  race: Race | undefined,
  bg: Background | undefined,
): string[] {
  const slots = languageSlots(race, bg),
    fixed = fixedLanguages(race, bg),
    issues: string[] = [];
  const seen = new Set(fixed);
  slots.forEach((s, i) => {
    const p = c.languages[i];
    if (!p) return void issues.push(`Pick ${s.label} (${s.source})`);
    if (!s.from.includes(p)) issues.push(`${languageName(p)} is not allowed for ${s.label}`);
    else if (seen.has(p))
      issues.push(`${languageName(p)} is already known: pick a different language`);
    seen.add(p);
  });
  return issues;
}
