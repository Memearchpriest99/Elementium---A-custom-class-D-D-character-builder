import { z } from 'zod';

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export const AbilitySchema = z.enum(ABILITIES);
export type Ability = z.infer<typeof AbilitySchema>;

const ChooseAbility = z.object({ from: z.array(AbilitySchema), count: z.number(), amount: z.number() });
export const AbilityOptionSchema = z.object({
  fixed: z.partialRecord(AbilitySchema, z.number()),
  choose: z.array(ChooseAbility),
});
export type AbilityOption = z.infer<typeof AbilityOptionSchema>;

const SkillsSchema = z.object({
  fixed: z.array(z.string()),
  any: z.number(),
  choose: z.object({ from: z.array(z.string()), count: z.number() }).optional(),
});
export type SkillGrant = z.infer<typeof SkillsSchema>;
const TraitSchema = z.object({ name: z.string(), text: z.string() });

const LanguagesSchema = z.object({
  fixed: z.array(z.string()),
  standard: z.number(),
  any: z.number(),
  choose: z.object({ from: z.array(z.string()).nullable(), count: z.number() }).nullable(),
  /** the data carried no language info for this race, so Common + one language of choice is assumed */
  assumed: z.boolean(),
});
export type Languages = z.infer<typeof LanguagesSchema>;

export const RaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  raceName: z.string(),
  subraceName: z.string().nullable(),
  source: z.string(),
  size: z.array(z.string()),
  speed: z.number(),
  darkvision: z.number(),
  abilityOptions: z.array(AbilityOptionSchema),
  skills: SkillsSchema,
  languages: LanguagesSchema,
  featCount: z.number(),
  traits: z.array(TraitSchema),
});
export type Race = z.infer<typeof RaceSchema>;

export const BackgroundSchema = z.object({
  id: z.string(),
  name: z.string(),
  source: z.string(),
  skills: SkillsSchema,
  tools: z.array(z.string()),
  languages: LanguagesSchema,
  equipment: z.string(),
  feature: TraitSchema.nullable(),
});
export type Background = z.infer<typeof BackgroundSchema>;

const PrereqSchema = z.object({
  ability: z.array(z.partialRecord(AbilitySchema, z.number())),
  race: z.array(z.object({ name: z.string(), subrace: z.string().nullable() })),
  level: z.number(),
  proficiency: z.array(z.record(z.string(), z.string())),
  spellcasting: z.boolean(),
  feat: z.array(z.string()),
  unverified: z.array(z.string()),
});
export type Prereq = z.infer<typeof PrereqSchema>;

export const FeatSchema = z.object({
  id: z.string(),
  name: z.string(),
  source: z.string(),
  prerequisites: z.array(PrereqSchema),
  abilityOptions: z.array(AbilityOptionSchema),
  text: z.string(),
});
export type Feat = z.infer<typeof FeatSchema>;

export const ElementBendingSchema = z.object({
  action: z.string(),
  range: z.number(),
  die: z.string(),
  /** the "How bending works" explanation (a section's text, not a Summary) */
  howItWorks: z.string(),
  bend: z.string(),
  bolt: z.string(),
  elementChoice: z.string(),
  guardrails: z.array(z.string()),
  elements: z.record(z.string(), z.object({ damage: z.array(z.string()), effect: z.string(), utilities: z.array(z.string()), advancedUtilities: z.array(z.string()).default([]) })),
});
export type ElementBending = z.infer<typeof ElementBendingSchema>;

export const WeaponSchema = z.object({
  id: z.string(),
  name: z.string(),
  source: z.string(),
  category: z.enum(['simple', 'martial']),
  ranged: z.boolean(),
  finesse: z.boolean(),
  damage: z.string(),
  range: z.string(),
});
export type Weapon = z.infer<typeof WeaponSchema>;

export const ClassDataSchema = z.object({
  hitDie: z.number(),
  levelTable: z.array(
    z.object({ level: z.number(), prof: z.number(), chakra: z.number(), features: z.array(z.string()) }),
  ),
  asiLevels: z.array(z.number()),
  elementAbility: z.record(z.string(), AbilitySchema),
  proficienciesByAbility: z.record(z.string(), z.object({ armor: z.array(z.string()), weapons: z.array(z.string()) })),
  saveChoices: z.array(AbilitySchema),
  skillPicks: z.number(),
  /** `tags` is index-aligned with `options`: 'armor:<tier>', 'weapon:<name>', 'pick:simple' | 'pick:martial' (choose a specific weapon), or '' (no restriction). */
  equipment: z.array(z.object({ label: z.string(), options: z.array(z.string()), tags: z.array(z.string()).optional() })),
  features: z.array(z.object({ name: z.string(), level: z.number(), text: z.string() })),
  elementBending: ElementBendingSchema,
  elementalWard: z.object({ level: z.number(), die: z.string(), cost: z.number(), text: z.string() }),
  chi: z.object({ level: z.number(), bonusActionCost: z.number(), freeBonusBelowLevel: z.number(), wardCost: z.number(), text: z.string() }),
});
export type ClassData = z.infer<typeof ClassDataSchema>;

export const NODE_FEATURES = ['bend', 'bolt', 'blast', 'ward', 'body', 'chi', 'general'] as const;
export type NodeFeature = (typeof NODE_FEATURES)[number];
/** Numeric effects the app applies to the sheet; all other node text stays descriptive. */
export const NodeEffectSchema = z.object({
  stat: z.enum(['chiMax', 'speed', 'hpPerLevel', 'boltAttack', 'unarmoredDefense', 'unarmoredAcBonus']),
  add: z.number(),
});
export type NodeEffect = z.infer<typeof NodeEffectSchema>;
/**
 * One skill-tree node. Ordinary nodes are `upgrade`s of class features; advanced (diamond) nodes are `ability`s:
 * new, element-specific actions with a chi cost whose per-element variants live in `elementModifiers`.
 */
export const NodeAbilitySchema = z.object({
  name: z.string(),
  text: z.string(),
  kind: z.enum(['upgrade', 'ability']),
  upgrades: z.array(z.enum(NODE_FEATURES)).optional(),
  tier: z.enum(['inner', 'outer-a', 'outer-b', 'outer-c', 'outer-exit', 'boundary', 'mastery']),
  cost: z.number().optional(),
  action: z.enum(['Action', 'Bonus Action', 'Reaction']).optional(),
  tags: z.array(z.string()),
  effects: z.array(NodeEffectSchema).optional(),
  elementModifiers: z.record(z.string(), z.string()).optional(),
});
export type NodeAbility = z.infer<typeof NodeAbilitySchema>;
export const AbilitiesSchema = z.record(z.string(), NodeAbilitySchema);
export type Abilities = z.infer<typeof AbilitiesSchema>;

const CallingFeatureSchema = z.object({ name: z.string(), text: z.string(), cost: z.string().optional() });
export const CallingImprintSchema = z.object({
  id: z.string(), name: z.string(), theme: z.string(), trait: z.string(), body: z.string(), apex: z.string(),
});
export type CallingImprint = z.infer<typeof CallingImprintSchema>;
/** A Master's sub-element: a physical Form (learned by Practice) or a spiritual Aspect (learned by Communion). */
export const SubElementSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(['form', 'aspect']),
  rite: z.enum(['practice', 'communion']),
  flavor: z.string(),
  signature: CallingFeatureSchema,
  twist: CallingFeatureSchema,
  deepening: CallingFeatureSchema,
  riteText: z.string(),
  body: CallingFeatureSchema,
  apex: CallingFeatureSchema,
  imprints: z.array(CallingImprintSchema),
});
export type SubElement = z.infer<typeof SubElementSchema>;
export const MasterCallingSchema = z.object({
  levels: z.object({ discovery: z.number(), deepening: z.number(), rite: z.number(), body: z.number(), apex: z.number() }),
  unawakened: z.string(),
  /** Elements not drafted yet are simply absent. */
  elements: z.record(z.string(), z.object({ subElements: z.array(SubElementSchema) })),
});
export type MasterCalling = z.infer<typeof MasterCallingSchema>;

/** The Spirit's Calling (Light + Dark): paired picks, a Dip mix, a Turning, an Apex, Equilibrium and a second taste. */
const SpiritFeatureSchema = z.object({
  name: z.string(), text: z.string(), cost: z.string().optional(),
  twist: z.object({ name: z.string(), text: z.string() }).optional(),
});
export const SpiritMixSchema = z.object({
  id: z.string(),
  side: z.enum(['light', 'dark']),
  element: z.enum(['earth', 'fire', 'metal', 'water', 'wood', 'air']),
  name: z.string(),
  /** 'side': the side carries the element (Holy Nova); 'element': the element carries the side (Radiance). */
  vessel: z.enum(['side', 'element']),
  /** 'feature' (a Bonus Action, 1 chi, first use free), or what else it is: 'rider', 'rider on Elemental Ward'... */
  kind: z.string(),
  text: z.string(),
});
export type SpiritMix = z.infer<typeof SpiritMixSchema>;
const SpiritTurningSchema = z.object({
  name: z.string(), requires: z.string(), prompt: z.string(), rank: z.string(), body: z.string(),
  apex: z.object({ name: z.string(), text: z.string() }),
});
export const SpiritCallingSchema = z.object({
  levels: z.object({ aspect: z.number(), deepening: z.number(), turning: z.number(), body: z.number(), apex: z.number() }),
  aspect: z.object({ name: z.string(), text: z.string() }),
  picks: z.array(z.object({ level: z.number(), title: z.string(), light: SpiritFeatureSchema, dark: SpiritFeatureSchema })).length(3),
  dip: z.array(SpiritMixSchema),
  dipIntro: z.string(),
  turnings: z.object({ dawn: SpiritTurningSchema, dusk: SpiritTurningSchema, twilight: SpiritTurningSchema }),
  turningIntro: z.string(),
  equilibrium: z.object({ name: z.string(), cost: z.string(), text: z.string() }),
  tasteIntro: z.string(),
  tastes: z.record(z.string(), z.string()),
  unawakened: z.string(),
});
export type SpiritCalling = z.infer<typeof SpiritCallingSchema>;

/** The Weaver's Calling: four modes, 24 mix cards, a Deepening menu, three Bindings. */
const WeaverElementSchema = z.enum(['earth', 'fire', 'metal', 'water', 'wood', 'air']);
export const WeaverMixSchema = z.object({
  /** `vessel>payload`, for example `fire>earth`. */
  id: z.string(),
  number: z.number(),
  name: z.string(),
  vessel: WeaverElementSchema,
  payload: WeaverElementSchema,
  role: z.string(),
  verb: z.string(),
  bolt: z.string(),
  twistBolt: z.string(),
  twistBlast: z.string(),
  twistWard: z.string(),
  bend: z.string(),
});
export type WeaverMix = z.infer<typeof WeaverMixSchema>;
export const WeaverFeatureSchema = z.object({
  /** `<element>-<off|def|util>`, for example `earth-off`. */
  id: z.string(),
  element: WeaverElementSchema,
  role: z.enum(['off', 'def', 'util']),
  name: z.string(),
  text: z.string(),
});
export type WeaverFeature = z.infer<typeof WeaverFeatureSchema>;
const WeaverNamedTextSchema = z.object({ name: z.string(), text: z.string() });
export const WeaverBindingSchema = z.object({
  id: z.enum(['harmony', 'tension', 'fusion']),
  name: z.string(),
  prompt: z.string(),
  feature: WeaverNamedTextSchema,
  body: WeaverNamedTextSchema,
  apex: WeaverNamedTextSchema,
});
export type WeaverBinding = z.infer<typeof WeaverBindingSchema>;
export const WeaverCallingSchema = z.object({
  levels: z.object({ weave: z.number(), deepening: z.number(), binding: z.number(), body: z.number(), apex: z.number(), deepeningExtra: z.number() }),
  vocabulary: z.array(z.string()),
  weave: z.object({ name: z.string(), text: z.string(), combo: WeaverNamedTextSchema, focus: WeaverNamedTextSchema }),
  cardConventions: z.string(),
  mixes: z.array(WeaverMixSchema),
  deepening: z.object({ intro: z.string(), note: z.string(), extra: z.string(), features: z.array(WeaverFeatureSchema) }),
  bindingIntro: z.string(),
  bodyIntro: z.string(),
  bindings: z.object({ harmony: WeaverBindingSchema, tension: WeaverBindingSchema, fusion: WeaverBindingSchema }),
});
export type WeaverCalling = z.infer<typeof WeaverCallingSchema>;

// ---------- 5e class / subclass / spell snapshot (src/data/5e/classes.json, spells.json; sim and scripts only) ----------
export const Feature5eSchema = z.object({ name: z.string(), level: z.number(), text: z.string() });
const TableRow5e = z.object({
  level: z.number(),
  profBonus: z.number(),
  /** class-specific columns by label (Rages, Sneak Attack, Ki Points, Cantrips Known, ...), values as text */
  columns: z.record(z.string(), z.string()),
  /** spell slots for spell levels 1-5 (half/third casters) or 1-9; null when the table has no slot columns */
  slots: z.array(z.number()).nullable(),
});
const OptionalFeatures5e = z.array(
  z.object({ name: z.string(), featureType: z.array(z.string()), progression: z.array(z.number()) }),
);
export const CasterProgressionSchema = z.enum(['full', 'half', 'third', 'pact', 'artificer']);
export const Subclass5eSchema = z.object({
  name: z.string(),
  shortName: z.string(),
  source: z.string(),
  features: z.array(Feature5eSchema),
  additionalSpells: z.array(z.record(z.string(), z.unknown())).optional(),
  spellcastingAbility: AbilitySchema.optional(),
  casterProgression: CasterProgressionSchema.optional(),
  cantripProgression: z.array(z.number()).optional(),
  spellsKnownProgression: z.array(z.number()).optional(),
  /** class whose spell list a caster subclass uses (Eldritch Knight / Arcane Trickster: Wizard) */
  spellList: z.string().optional(),
  table: z.array(TableRow5e).optional(),
  optionalFeatures: OptionalFeatures5e,
});
export type Subclass5e = z.infer<typeof Subclass5eSchema>;
export const Class5eSchema = z.object({
  name: z.string(),
  source: z.string(),
  hitDie: z.number(),
  primaryAbility: z.array(AbilitySchema),
  spellcastingAbility: AbilitySchema.nullable(),
  savingThrows: z.array(AbilitySchema),
  startingProficiencies: z.object({
    armor: z.array(z.string()),
    weapons: z.array(z.string()),
    tools: z.array(z.string()),
    /** `from` empty means any skill */
    skills: z.object({ count: z.number(), from: z.array(z.string()) }).nullable(),
  }),
  casterProgression: CasterProgressionSchema.nullable(),
  preparedSpells: z.string().nullable(),
  cantripProgression: z.array(z.number()).nullable(),
  spellsKnownProgression: z.array(z.number()).nullable(),
  optionalFeatures: OptionalFeatures5e,
  table: z.array(TableRow5e),
  features: z.array(Feature5eSchema),
  subclassTitle: z.string().nullable(),
  subclasses: z.array(Subclass5eSchema),
});
export type Class5e = z.infer<typeof Class5eSchema>;

export const DamageDice5eSchema = z.object({
  /** every {@damage} dice expression of the text (several damage types add up in `average`) */
  dice: z.array(z.string()),
  average: z.number(),
  perSlotLevelDice: z.array(z.string()),
  perSlotLevelAverage: z.number(),
  cantripDice: z.record(z.string(), z.string()).optional(),
  cantripAverage: z.record(z.string(), z.number()).optional(),
});
export const Spell5eSchema = z.object({
  name: z.string(),
  source: z.string(),
  level: z.number().int().min(0).max(9),
  school: z.string(),
  castTime: z.string(),
  range: z.string(),
  components: z.string(),
  concentration: z.boolean(),
  ritual: z.boolean(),
  durationText: z.string(),
  text: z.string(),
  atHigherLevels: z.string(),
  damageInflict: z.array(z.string()),
  conditionInflict: z.array(z.string()),
  savingThrow: z.array(z.string()),
  spellAttack: z.array(z.string()),
  areaTags: z.array(z.string()),
  miscTags: z.array(z.string()),
  abilityCheck: z.array(z.string()),
  /** class spell lists (including optional XGE/TCE additions) */
  classes: z.array(z.string()),
  /** "Class: Subclass" entries whose spell list or granted spells include this spell (Fighter: Eldritch Knight, Cleric: Light Domain, ...) */
  subclassLists: z.array(z.string()),
  damageDice: DamageDice5eSchema.nullable(),
});
export type Spell5e = z.infer<typeof Spell5eSchema>;

/** One optional feature (eldritch invocation, maneuver, metamagic, infusion, discipline, fighting style, pact boon, ...) of `src/data/5e/options.json`. */
export const Option5eSchema = z.object({
  name: z.string(),
  source: z.string(),
  /** 5e.tools feature type codes: EI invocation, MV:B maneuver, MM metamagic, AI infusion, ED elemental discipline, FS:* fighting style, PB pact boon, AS arcane shot, RN rune */
  featureType: z.array(z.string()),
  text: z.string(),
  prerequisite: z.string().optional(),
  /** the resource it spends (Superiority Die, ...) */
  consumes: z.string().optional(),
});
export type Option5e = z.infer<typeof Option5eSchema>;

// ---------- Summaries (src/data/summaries.json): one summary per long rules text, keyed by entry id ----------
/** Rules text longer than this gets a summary; shorter rules text is shown in full (see `rulesText.ts`). */
export const LONG_RULES_TEXT_LENGTH = 60;
export const SUMMARY_MAX_LENGTH = 80;
export const SummaryRecordSchema = z.object({
  id: z.string().min(1),
  summary: z.string().min(1).max(SUMMARY_MAX_LENGTH),
  /** the rules text the summary was written for; a different current text makes the summary out of date */
  text: z.string().min(1),
});
export type SummaryRecord = z.infer<typeof SummaryRecordSchema>;
export const SummariesSchema = z.array(SummaryRecordSchema).superRefine((records, ctx) => {
  const seen = new Set<string>();
  for (const r of records) {
    if (seen.has(r.id)) ctx.addIssue({ code: 'custom', message: `duplicate summary id ${r.id}` });
    seen.add(r.id);
  }
});
/** One entry of a drafted batch (`pnpm summaries apply <file>`): the text is stamped from the data, not the batch. */
export const SummaryInputSchema = z.object({
  id: z.string().min(1),
  summary: z.string().trim().min(1).max(SUMMARY_MAX_LENGTH),
});
export type SummaryInput = z.infer<typeof SummaryInputSchema>;
