import { z } from 'zod';
import { AXES6 } from './axes';

/**
 * Build specs (docs/sim-v2.md, src/sim/v2/BUILD_AUTHORING.md): data, not code. One JSON file per class in `builds/`,
 * an array of builds. Every `per` value is an expression string (`expr.ts`) over the variables in `evaluate.ts` (`VARIABLES`).
 */
export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export const LANES = ['action', 'bonus', 'reaction', 'extra', 'free'] as const;
export type SpecLane = (typeof LANES)[number];

/** A number, or a step function of class level: [{from: 1, value: 1}, {from: 5, value: 2}] (the last step with from <= level wins). */
export const ProgSchema = z.union([
  z.number(),
  z.array(z.object({ from: z.number().int().min(1).max(20), value: z.number() }).strict()).min(1),
]);
export type Prog = z.infer<typeof ProgSchema>;

const AxisExprSchema = z
  .object({
    damage: z.string().min(1).optional(),
    survivability: z.string().min(1).optional(),
    support: z.string().min(1).optional(),
    control: z.string().min(1).optional(),
    mobility: z.string().min(1).optional(),
    utility: z.string().min(1).optional(),
  })
  .strict();
// keeps AXES6 and the schema in step: a new axis must be added above
void AXES6;

export const FeatureSchema = z
  .object({
    name: z.string().min(1),
    from: z.number().int().min(1).max(20).default(1),
    until: z.number().int().min(1).max(20).optional(),
    /** `free` = no action cost, applies every round it is affordable (riders); `extra` = an extra Action (Action Surge) */
    lane: z.enum(LANES).default('free'),
    /** units of `pool` one use costs (default 1) */
    cost: z.number().positive().optional(),
    /** id of an entry of `resources.pools` this feature spends */
    pool: z.string().optional(),
    /** spends a spell slot of at least this level; `slotLevel` is the level paid (smites) */
    slot: z.number().int().min(1).max(9).optional(),
    conc: z.boolean().optional(),
    /** rounds of a three-round fight the effect is worth (1 = instant, 3 = the whole fight) */
    rounds: z.number().min(1).max(3).default(1),
    /** rounds of its lane it takes up (a spell used every turn, like Spiritual Weapon) */
    laneRounds: z.number().min(1).max(3).optional(),
    /** at most this many uses in one fight (Action Surge: 1). A use is one apply of the feature: it counts everywhere (atWill, burst, nova, sustained). */
    maxPerFight: z.number().int().min(1).optional(),
    /** features of one pool with the same `play` name are one use that serves all their axes at once (default: the feature name) */
    play: z.string().min(1).optional(),
    /**
     * How a pool shared by several plays is split between the axes (docs/sim-v2.md, "Pools"): `{ support: 0.5, control: 0.5 }`
     * weights of the axes this feature's uses go to. A pool with one feature that declares no `poolShare` serves every axis
     * of that feature at once (Rage: damage and resistance in the same use); a pool with several features, or any feature
     * with a `poolShare`, is split between the axes where its plays have value (weights default to 1).
     */
    poolShare: z
      .object({
        damage: z.number().min(0).optional(),
        survivability: z.number().min(0).optional(),
        support: z.number().min(0).optional(),
        control: z.number().min(0).optional(),
      })
      .strict()
      .optional(),
    /**
     * Applies only on rounds where this action type happens (a rider): `attack` = the round's action (or Action Surge) was
     * the weapon Attack, `spell` = it was a spell, `bonus-free` = no bonus action was spent on another cast that round.
     */
    needs: z.enum(['attack', 'spell', 'bonus-free']).optional(),
    /**
     * Proportional mitigation: the fraction (0-1) of all incoming damage this feature removes while it is active (resistance
     * to a share of the damage, an AC bonus, a save bonus). Multiplies with armor class and the other cuts; the
     * `survivability` expression stays for damage prevented or restored in absolute amounts.
     */
    cut: z.string().min(1).optional(),
    /** damage, survivability, support, control: value per round of effect (damage-equivalent). mobility, utility: points. */
    per: AxisExprSchema,
    /** the feature text or rule the numbers come from */
    source: z.string().min(3),
  })
  .strict();
export type Feature = z.infer<typeof FeatureSchema>;

/** A flat bonus on spells: Empowered Evocation, Elemental Affinity, Disciple of Life. */
export const RiderSchema = z
  .object({
    name: z.string().min(1),
    from: z.number().int().min(1).max(20).default(1),
    until: z.number().int().min(1).max(20).optional(),
    /** `damage` adds to one damage roll of the spell, `heal` to one healing roll */
    to: z.enum(['damage', 'heal']).default('damage'),
    /**
     * `cast` (default): added once per casting (Empowered Evocation, Disciple of Life); `roll`: added to every damage roll of
     * the spell, so a spell that makes several rolls (the beams of Eldritch Blast, Scorching Ray darts) gets it each time
     * (Agonizing Blast, Hex).
     */
    riderPer: z.enum(['roll', 'cast']).default('cast'),
    school: z.string().optional(),
    damageType: z.array(z.string()).optional(),
    /** true = cantrips only, false = leveled spells only, omitted = both */
    cantrip: z.boolean().optional(),
    /** expression (variables as in features, plus `slotLevel`) */
    add: z.string().min(1),
    source: z.string().min(3),
  })
  .strict();
export type Rider = z.infer<typeof RiderSchema>;

export const PoolSchema = z
  .object({
    id: z.string().min(1),
    per: z.enum(['encounter', 'short', 'long']),
    /** uses (or points) per refresh, an expression of the level variables */
    n: z.string().min(1),
    from: z.number().int().min(1).max(20).default(1),
  })
  .strict();
export type Pool = z.infer<typeof PoolSchema>;

export const CastingSchema = z
  .object({
    /** class whose table gives cantrips known and (full/half/artificer) the slots: "Wizard", "Paladin", ... */
    class: z.string().min(1),
    progression: z.enum(['full', 'half', 'third', 'pact', 'artificer']),
    ability: z.enum(ABILITIES),
    /** cantrips known; default: the class table of `class` */
    cantrips: ProgSchema.optional(),
    /** spell levels recovered once a day by Arcane / Natural Recovery: an expression of the level */
    recovery: z.string().optional(),
    /** Quickened Spell from this level: round 1 may carry a leveled spell plus the cantrip (damage burst only) */
    quicken: z.number().int().min(1).max(20).optional(),
    /** Overchannel: one spell of this level or lower per long rest does maximum damage */
    maximize: z
      .object({ from: z.number().int().min(1).max(20), maxSlot: z.number().int().min(1).max(9) })
      .strict()
      .optional(),
  })
  .strict();
export type Casting = z.infer<typeof CastingSchema>;

export const WeaponSchema = z
  .object({
    /** average dice damage of one hit (2d6 with Great Weapon Fighting 7.333, a d6 martial arts die 3.5) */
    die: ProgSchema,
    /** ability modifier of the weapon (attack and damage) when it is not the main ability: a Dex finesse weapon of a Charisma bard, a Wisdom Astral Self arm */
    mod: ProgSchema.optional(),
    /** damage added besides the ability modifier (Dueling +2) */
    flat: ProgSchema.optional(),
    /** to-hit bonus besides proficiency and the main ability modifier (Archery +2) */
    atk: ProgSchema.optional(),
    /** lowest d20 that is a critical hit */
    critMin: ProgSchema.optional(),
  })
  .strict();

export const ChassisSchema = z
  .object({
    hitDie: z.union([z.literal(6), z.literal(8), z.literal(10), z.literal(12)]),
    mainAbility: z.enum(ABILITIES),
    /** armor class as a step function of the level (armor and shield, Unarmored Defense, Mage Armor already included) */
    ac: ProgSchema,
    /** saving throw proficiencies (class table) */
    saves: z.array(z.enum(ABILITIES)).max(6),
    speed: ProgSchema.default(30),
    /** attacks per Attack action (Extra Attack); omit for a build without weapon attacks */
    attacks: ProgSchema.optional(),
    weapon: WeaponSchema.optional(),
    /** extra hit points per level (Draconic Resilience +1) */
    hpPerLevel: ProgSchema.optional(),
    /**
     * Ability-modifier overrides for a build that is a real character (Elementium `compileCharacter`): the standard array
     * (`mainModAt`, Con +2/+3/+4) is used when absent, so every authored subclass build is unchanged.
     */
    mod: ProgSchema.optional(),
    conMod: ProgSchema.optional(),
    /** spellcasting modifier (spell DC and attack) when it is not the main one nor the default 2 (Dex-DC rogue, Wis monk): see `weapon.mod` for the weapon */
    castMod: ProgSchema.optional(),
  })
  .strict();
export type Chassis = z.infer<typeof ChassisSchema>;

/** A spell by name, or with the class level it is gained at (Magical Secrets, domain and circle spells). */
export const SpellRefSchema = z.union([
  z.string().min(1),
  z
    .object({
      name: z.string().min(1),
      from: z.number().int().min(1).max(20).optional(),
      until: z.number().int().min(1).max(20).optional(),
    })
    .strict(),
]);
export type SpellRef = z.infer<typeof SpellRefSchema>;
export const spellRefName = (r: SpellRef) => (typeof r === 'string' ? r : r.name);

export const BuildSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    class: z.string().min(1),
    subclass: z.string().min(1),
    /** the book the subclass is from ('PHB', 'XGE', 'TCE', ...); the PHB-only baseline keeps `PHB` */
    source: z.string().min(2),
    note: z.string().default(''),
    chassis: ChassisSchema,
    resources: z
      .object({
        casting: CastingSchema.optional(),
        pools: z.array(PoolSchema).default([]),
      })
      .strict()
      .default({ pools: [] }),
    /**
     * spells by spell level ("0" = cantrips, the first N of the class table count): the table-ready picks. A spell is usable once the build
     * has a slot of its level (or any slot for cantrips). "0x" = free cantrips that do not count against the cantrips known (subclass
     * cantrips such as Light Domain's Light); every one is always available. Pact builds may list "6"-"9": Mystic Arcanum,
     * one use of each per long rest from level 11, 13, 15, 17.
     */
    spells: z.record(z.string().regex(/^[0-9]x?$/), z.array(SpellRefSchema)).default({}),
    features: z.array(FeatureSchema).default([]),
    riders: z.array(RiderSchema).default([]),
  })
  .strict();
export type Build = z.infer<typeof BuildSchema>;
export type BuildInput = z.input<typeof BuildSchema>;

export const BuildFileSchema = z.array(BuildSchema).min(1);

/** Value of a step function at a level. */
export function at(p: Prog | undefined, level: number, dflt = 0): number {
  if (p === undefined) return dflt;
  if (typeof p === 'number') return p;
  let v: number | undefined;
  let best = -1;
  for (const s of p)
    if (s.from <= level && s.from > best) {
      best = s.from;
      v = s.value;
    }
  return v ?? dflt;
}
