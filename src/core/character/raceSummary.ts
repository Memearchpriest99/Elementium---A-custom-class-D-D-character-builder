import { type Ability, type Race } from '../../data/schemas';

/** Short ability names for one-line summaries ("+2 Dex"). */
export const SHORT_ABILITY: Record<Ability, string> = {
  str: 'Str',
  dex: 'Dex',
  con: 'Con',
  int: 'Int',
  wis: 'Wis',
  cha: 'Cha',
};

const ABILITY_ORDER: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];

/**
 * Traits that say nothing a player needs in a one-line summary (languages, size, the choice of a variant and the like).
 * The detail panel still lists every trait.
 */
const GENERIC_TRAITS = new Set([
  '',
  'Language',
  'Languages',
  'Extra Language',
  'Creature Type',
  'Size',
  'Speed',
  'Age',
  'Alignment',
  'Skills',
  'Feat',
  'Appearance',
  'Darkvision',
  'Superior Darkvision',
  'Variable Trait',
  'Variant Feature (Choose 1)',
  'Shifting Feature',
]);

/** The ability bonus of the race's first ability option, e.g. "+2 Dex, +1 to one chosen ability". Null when none. */
export function raceAbilityPhrase(race: Race): string | null {
  const opt = race.abilityOptions[0];
  if (!opt) return null;
  const fixed = ABILITY_ORDER.flatMap((a) => {
    const v = opt.fixed[a];
    return v === undefined ? [] : [`${v > 0 ? '+' : ''}${v} ${SHORT_ABILITY[a]}`];
  });
  const chosen = opt.choose.map(
    (ch) =>
      `+${ch.amount} to ${COUNT_WORDS[ch.count] ?? ch.count} chosen ${ch.count === 1 ? 'ability' : 'abilities'}`,
  );
  const all = [...fixed, ...chosen];
  return all.length > 0 ? all.join(', ') : null;
}

/**
 * One line of benefits for a race card, built from its data: ability bonus, Darkvision, up to two signature traits,
 * then a non-standard speed. Capped at four parts. No full stop, like the other card lines.
 */
export function raceBenefit(race: Race): string {
  const parts: string[] = [];
  const ability = raceAbilityPhrase(race);
  if (ability) parts.push(ability);
  if (race.darkvision > 0) parts.push('Darkvision');
  const traits = race.traits.map((t) => t.name).filter((n) => !GENERIC_TRAITS.has(n));
  parts.push(...traits.slice(0, 2));
  if (race.speed !== 30 && race.speed > 0) parts.push(`Speed ${race.speed} ft`);
  return parts.length > 0 ? parts.slice(0, 4).join(', ') : 'Standard race traits';
}

/** A main race as the builder shows it: its base entry (if the data has one) and its subraces. */
export interface RaceGroup {
  /** the main race name (`raceName`), shared by every entry of the group */
  name: string;
  /** the entry with no subrace, or null when the data only lists subraces (Dwarf, Genasi, Elf) */
  base: Race | null;
  subraces: Race[];
  /** the entry stored as `raceId` when the main race is picked: the base, else the first subrace */
  defaultRace: Race;
}

/**
 * Groups race entries by main race. Keeps the data's own entries (ids are not changed), sorted by name. A group
 * with no entries cannot occur, so every group has a default race.
 */
export function raceGroups(races: Race[]): RaceGroup[] {
  const byName = new Map<string, Race[]>();
  for (const r of races) {
    const list = byName.get(r.raceName);
    if (list) list.push(r);
    else byName.set(r.raceName, [r]);
  }
  const groups: RaceGroup[] = [];
  for (const [name, entries] of byName) {
    const base = entries.find((e) => e.subraceName === null) ?? null;
    const subraces = entries.filter((e) => e.subraceName !== null);
    const defaultRace = base ?? subraces[0] ?? entries[0];
    if (defaultRace) groups.push({ name, base, subraces, defaultRace });
  }
  return groups.sort((a, b) => a.name.localeCompare(b.name));
}
