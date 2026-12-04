import type { Weapon } from '../../data/schemas';
import type { Character } from './character';
import type { GameData } from './derived';
import { classProficiencies } from './proficiencies';

type Group = GameData['cls']['equipment'][number];

/**
 * Does a class weapon proficiency line cover this weapon? Lines are "Simple", "Martial (melee only)",
 * "Martial (Finesse & Ranged only)" or a plural weapon name ("Daggers", "Light crossbows").
 */
export function weaponProficient(w: Weapon, profs: string[]): boolean {
  return profs.some((raw) => {
    const p = raw.toLowerCase();
    if (p.startsWith('simple')) return w.category === 'simple';
    if (p.startsWith('martial')) {
      if (w.category !== 'martial') return false;
      if (p.includes('melee only')) return !w.ranged;
      if (p.includes('finesse')) return w.finesse || w.ranged;
      return true;
    }
    return p.replace(/s$/, '') === w.name.toLowerCase();
  });
}

export const armorProficient = (tier: string, profs: string[]) =>
  profs.some((p) => p.toLowerCase() === tier.toLowerCase());

/** Specific weapons of a category the character may pick (proficient only), as listed by 2014.5e.tools. */
export function weaponChoices(c: Character, d: GameData, category: string): Weapon[] {
  const profs = classProficiencies(c, d.cls).weapons;
  return d.weapons.filter((w) => w.category === category && weaponProficient(w, profs));
}

/** Why option `j` of equipment group `g` cannot be taken, or null when it is allowed. */
export function optionBlocked(c: Character, d: GameData, g: Group, j: number): string | null {
  const [kind, arg = ''] = (g.tags?.[j] ?? '').split(':');
  const profs = classProficiencies(c, d.cls);
  if (kind === 'armor')
    return armorProficient(arg, profs.armor)
      ? null
      : `Not proficient with ${arg.toLowerCase()} armor`;
  if (kind === 'weapon') {
    const w = d.weapons.find((x) => x.name === arg);
    return w && weaponProficient(w, profs.weapons)
      ? null
      : `Not proficient with ${arg.toLowerCase()}s`;
  }
  if (kind === 'pick')
    return weaponChoices(c, d, arg).length ? null : `No ${arg} weapon you are proficient in`;
  return null;
}

/** The weapon category when option `j` is "choose a specific weapon", else null. */
export function pickCategory(g: Group, j: number): string | null {
  const [kind, arg = ''] = (g.tags?.[j] ?? '').split(':');
  return kind === 'pick' ? arg : null;
}

/** Chosen starting equipment, with "a simple / martial weapon" replaced by the specific weapon. */
export function equipmentLabels(c: Character, d: GameData): string[] {
  return d.cls.equipment.flatMap((g, i) => {
    const j = c.equipment[i];
    if (j === undefined || !g.options[j]) return [];
    if (pickCategory(g, j) === null) return [g.options[j]!];
    const w = d.weapons.find((x) => x.id === c.weaponPicks[String(i)]);
    return [w ? w.name : g.options[j]!];
  });
}

export function equipmentIssues(c: Character, d: GameData): string[] {
  const out: string[] = [];
  d.cls.equipment.forEach((g, i) => {
    const j = c.equipment[i];
    if (j === undefined || !g.options[j]) return;
    const blocked = optionBlocked(c, d, g, j);
    if (blocked) return void out.push(`${g.label}: ${blocked}; choose another`);
    const cat = pickCategory(g, j);
    if (cat === null) return;
    const w = d.weapons.find((x) => x.id === c.weaponPicks[String(i)]);
    if (!w) out.push(`${g.label}: choose which ${cat} weapon you take`);
    else if (!weaponChoices(c, d, cat).some((x) => x.id === w.id))
      out.push(`${g.label}: you are not proficient with the ${w.name}`);
  });
  return out;
}

/** A starting-equipment option as a readable name: "a quarterstaff" -> "Quarterstaff", "an explorer's pack" -> "Explorer's pack". */
export function itemName(text: string): string {
  const t = text.trim().replace(/^(an?|one)\s+/i, '');
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Split a background's free-text equipment line into its items. Commas and "and" split items only outside
 * parentheses, so "(a, b or c)" stays one item. Trailing full stops are dropped.
 */
export function backgroundItems(text: string): string[] {
  const masked = text.replace(/\([^)]*\)/g, (m) => '\u0000'.repeat(m.length));
  const items: string[] = [];
  let start = 0;
  for (const m of masked.matchAll(/,|\s+and\s+/g)) {
    items.push(text.slice(start, m.index ?? 0));
    start = (m.index ?? 0) + m[0].length;
  }
  items.push(text.slice(start));
  return items
    .map((s) => s.trim().replace(/\.$/, '').trim())
    .filter((s) => s.length > 0)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1));
}
