import { attackOdds, failChance, saveDamage, type Dice } from './math';
import {
  CASTER_DAMAGE_SLOT_SHARE,
  DAY_ROUNDS,
  itemBonus,
  mainModAt,
  profAt,
  targetAt,
  type ClassModel,
  type Scenario,
} from './scenario';

/** Full-caster spell slots per level, slot levels 1..9 (PHB). */
export const SLOTS: Record<number, number[]> = {
  2: [3],
  5: [4, 3, 2],
  8: [4, 3, 3, 2],
  11: [4, 3, 3, 3, 2, 1],
  15: [4, 3, 3, 3, 2, 1, 1, 1],
  18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
};

interface Spell {
  name: string;
  level: number;
  school: 'evocation' | 'other';
  fire: boolean;
  /** attack: one roll per part (ray); save: one save per target; auto: no roll (Magic Missile) */
  kind: 'attack' | 'save' | 'auto';
  half?: boolean;
  /** Dice per part at a given slot level; `parts` = rays or darts. */
  dice: (slot: number) => Dice;
  flat?: (slot: number) => number;
  parts?: (slot: number) => number;
  /** how many creatures one casting can reach */
  reach: (targets: number) => number;
}
const d = (n: number, sides: number): Dice => ({ avg: (n * (sides + 1)) / 2, max: n * sides });
const one = () => 1;
const area = (t: number) => t;

/** The damage spells both full casters pick from; the best option for each slot level is chosen by expected damage. */
const SPELLS: Spell[] = [
  {
    name: 'Magic Missile',
    level: 1,
    school: 'evocation',
    fire: false,
    kind: 'auto',
    dice: () => d(1, 4),
    flat: () => 1,
    parts: (s) => 2 + s,
    reach: one,
  },
  {
    name: 'Chromatic Orb',
    level: 1,
    school: 'evocation',
    fire: true,
    kind: 'attack',
    dice: (s) => d(2 + s, 8),
    parts: () => 1,
    reach: one,
  },
  {
    name: 'Burning Hands',
    level: 1,
    school: 'evocation',
    fire: true,
    kind: 'save',
    half: true,
    dice: (s) => d(2 + s, 6),
    reach: area,
  },
  {
    name: 'Scorching Ray',
    level: 2,
    school: 'evocation',
    fire: true,
    kind: 'attack',
    dice: () => d(2, 6),
    parts: (s) => 1 + s,
    reach: one,
  },
  {
    name: 'Fireball',
    level: 3,
    school: 'evocation',
    fire: true,
    kind: 'save',
    half: true,
    dice: (s) => d(5 + s, 6),
    reach: area,
  },
  {
    name: 'Ice Storm',
    level: 4,
    school: 'evocation',
    fire: false,
    kind: 'save',
    half: true,
    dice: (s) => ({ avg: 9 + 4.5 * (s - 4) + 14, max: 16 + 8 * (s - 4) + 24 }),
    reach: area,
  },
  {
    name: 'Cone of Cold',
    level: 5,
    school: 'evocation',
    fire: false,
    kind: 'save',
    half: true,
    dice: (s) => d(3 + s, 8),
    reach: area,
  },
  {
    name: 'Chain Lightning',
    level: 6,
    school: 'evocation',
    fire: false,
    kind: 'save',
    half: true,
    dice: () => d(10, 8),
    reach: (t) => Math.min(t, 4),
  },
  {
    name: 'Disintegrate',
    level: 6,
    school: 'other',
    fire: false,
    kind: 'save',
    half: false,
    dice: (s) => d(10 + 3 * (s - 6), 6),
    flat: () => 40,
    reach: one,
  },
  {
    name: 'Finger of Death',
    level: 7,
    school: 'other',
    fire: false,
    kind: 'save',
    half: true,
    dice: () => d(7, 8),
    flat: () => 30,
    reach: one,
  },
  {
    name: 'Sunburst',
    level: 8,
    school: 'evocation',
    fire: false,
    kind: 'save',
    half: true,
    dice: () => d(12, 6),
    reach: area,
  },
  {
    name: 'Meteor Swarm',
    level: 9,
    school: 'evocation',
    fire: true,
    kind: 'save',
    half: true,
    dice: () => d(40, 6),
    reach: area,
  },
];

interface Caster {
  /** casting ability modifier */
  mod: number;
  /** Draconic Elemental Affinity (sorcerer, L6) or Empowered Evocation (evoker, L10): bonus on one damage roll */
  rider: (spell: Pick<Spell, 'fire' | 'school'>, level: number) => boolean;
}

/** Expected damage of one casting (every creature it can reach; `maxed` = the dice come up at their maximum). */
function cast(spell: Spell, slot: number, c: Caster, s: Scenario, maxed = false): number {
  const { level, targets, acOffset } = s;
  const t = targetAt(level, acOffset);
  const prof = profAt(level);
  const dice = spell.dice(slot);
  const parts = spell.parts?.(slot) ?? 1;
  const bonus = c.rider(spell, level) ? c.mod : 0;
  const per = (maxed ? dice.max : dice.avg) + (spell.flat?.(slot) ?? 0);
  if (spell.kind === 'auto') return parts * per + bonus;
  if (spell.kind === 'attack') {
    const { pHit, pCrit } = attackOdds(prof + c.mod + itemBonus(s), t.ac);
    // the rider is one damage roll, so it is added to a single hit
    const hits = parts * pHit;
    return hits * per + parts * pCrit * dice.avg + bonus * Math.min(1, hits);
  }
  const pFail = failChance(8 + prof + c.mod + itemBonus(s), t.saveBonus);
  return spell.reach(targets) * saveDamage(per + bonus, pFail, spell.half ?? false);
}

/** Fire Bolt: 1d10 per die at levels 1, 5, 11, 17 as 1/2/3/4 dice, attack roll, crits double the dice. */
function cantrip(c: Caster, s: Scenario): number {
  const { level, acOffset } = s;
  const t = targetAt(level, acOffset);
  const n = level >= 17 ? 4 : level >= 11 ? 3 : level >= 5 ? 2 : 1;
  const { pHit, pCrit } = attackOdds(profAt(level) + c.mod + itemBonus(s), t.ac);
  const bonus = c.rider({ fire: true, school: 'evocation' }, level) ? c.mod : 0;
  return pHit * (5.5 * n + bonus) + pCrit * 5.5 * n;
}

const bestAt = (slot: number, c: Caster, s: Scenario, maxed = false) =>
  SPELLS.filter((sp) => sp.level <= slot)
    .map((sp) => ({ sp, dmg: cast(sp, slot, c, s, maxed) }))
    .sort((a, b) => b.dmg - a.dmg)[0]!;

const slotsOf = (level: number): number[] => SLOTS[level] ?? [];
/** One entry per slot, highest level first. */
const allSlots = (level: number) =>
  slotsOf(level)
    .flatMap((n, i) => Array<number>(n).fill(i + 1))
    .sort((a, b) => b - a);

interface Extras {
  quicken?: boolean;
  overchannel?: boolean;
  arcaneRecovery?: boolean;
}

function build(c: Caster, extra: Extras, s: Scenario) {
  const slots = allSlots(s.level);
  const atWill = cantrip(c, s);
  const top = slots.map((sl) => bestAt(sl, c, s).dmg);

  // Overchannel (wizard, L14, once per long rest): one 5th-level-or-lower spell at maximum damage.
  const overchannel = extra.overchannel && s.level >= 14;
  let overchannelGain = 0;
  if (overchannel) {
    for (const sl of slots.filter((x) => x <= 5))
      overchannelGain = Math.max(
        overchannelGain,
        bestAt(sl, c, s, true).dmg - bestAt(sl, c, s).dmg,
      );
  }

  // Burst: the best leveled spell; a sorcerer with Quickened Spell adds the cantrip as the action.
  let burst = Math.max(atWill, top[0] ?? 0);
  if (extra.quicken && s.level >= 3 && slots.length > 0)
    burst = Math.max(burst, (top[0] ?? 0) + atWill);
  if (overchannel) {
    const low = slots.filter((x) => x <= 5)[0];
    if (low) burst = Math.max(burst, bestAt(low, c, s, true).dmg);
  }

  // Nova: the three biggest spells, one per round, cantrips if slots run out.
  const nova =
    [0, 1, 2].reduce(
      (a, i) => a + Math.max(atWill, top[i] ?? 0) + (i === 0 ? overchannelGain : 0),
      0,
    ) / 3;

  // Sustained: a fixed share of the day's slots become leveled damage spells (best spell for each slot), all other rounds are cantrips.
  const counts = [...slotsOf(s.level)];
  if (extra.arcaneRecovery) {
    // Arcane Recovery: once per day on a short rest, recover slots worth up to half the wizard level (rounded up), none above 5th.
    let budget = Math.ceil(s.level / 2);
    for (let lv = 5; lv >= 1 && budget > 0;) {
      if (lv <= budget && (counts[lv - 1] ?? 0) > 0) {
        counts[lv - 1] = (counts[lv - 1] ?? 0) + 1;
        budget -= lv;
      } else lv--;
    }
  }
  let leveled = 0,
    total = 0;
  counts.forEach((n, i) => {
    const used = n * (s.slotShare ?? CASTER_DAMAGE_SLOT_SHARE);
    leveled += used;
    total += used * bestAt(i + 1, c, s).dmg;
  });
  total += Math.max(0, DAY_ROUNDS - leveled) * atWill + overchannelGain;
  return { burst, nova, sustained: total / DAY_ROUNDS, atWill };
}

/**
 * Sorcerer (Draconic, red): Charisma main. Elemental Affinity (L6) adds Charisma to one damage roll of a fire spell.
 * Quickened Spell lets round 1 carry a leveled spell and the cantrip. No other metamagic, no sorcery-point conversion.
 */
export const sorcerer: ClassModel = (s) =>
  build({ mod: mainModAt(s.level), rider: (sp, lv) => lv >= 6 && sp.fire }, { quicken: true }, s);

/**
 * Wizard (School of Evocation): Intelligence main. Empowered Evocation (L10) adds Intelligence to one damage roll of an
 * evocation spell or cantrip. Overchannel (L14) maximises one 5th-level-or-lower spell per long rest. Arcane Recovery
 * restores slots once per day. Sculpt Spells and Potent Cantrip do not change the damage numbers here.
 */
export const wizard: ClassModel = (s) =>
  build(
    { mod: mainModAt(s.level), rider: (sp, lv) => lv >= 10 && sp.school === 'evocation' },
    { overchannel: true, arcaneRecovery: true },
    s,
  );

/** Exposed for tests: the per-slot best spell (name and expected damage) for a caster class. */
export const bestSpell = (cls: 'sorcerer' | 'wizard', slot: number, s: Scenario) => {
  const c: Caster =
    cls === 'sorcerer'
      ? { mod: mainModAt(s.level), rider: (sp, lv) => lv >= 6 && sp.fire }
      : { mod: mainModAt(s.level), rider: (sp, lv) => lv >= 10 && sp.school === 'evocation' };
  const best = bestAt(slot, c, s);
  return { name: best.sp.name, damage: best.dmg };
};
