import { z } from 'zod';
import { ELEMENTS, CALLINGS, type Calling } from '../config';
import type { TreeState } from '../rules';
import { AbilitySchema, type Ability } from '../../data/schemas';
import { defaultScores, type Scores } from './pointBuy';
import { implementationFor } from './calling';

export const SAVE_VERSION = 4;

const FeatPickSchema = z.object({
  featId: z.string().nullable(),
  abilityPicks: z.array(AbilitySchema),
});
export type FeatPick = z.infer<typeof FeatPickSchema>;
/** One ASI slot (levels 4/8/12/16/19): either +2 split across abilities, or a feat. */
const AsiPickSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('asi'), picks: z.array(AbilitySchema) }),
  z.object({
    kind: z.literal('feat'),
    featId: z.string().nullable(),
    abilityPicks: z.array(AbilitySchema),
  }),
]);
export type AsiPick = z.infer<typeof AsiPickSchema>;

const ScoresSchema = z.object({
  str: z.number(),
  dex: z.number(),
  con: z.number(),
  int: z.number(),
  wis: z.number(),
  cha: z.number(),
});

export const CharacterSchema = z.object({
  v: z.literal(SAVE_VERSION),
  name: z.string(),
  level: z.number().int().min(1).max(20),
  // elemental affinity + skill tree (same fields the prototype saved)
  calling: z.enum(CALLINGS),
  el1: z.enum(ELEMENTS),
  el2: z.enum(ELEMENTS),
  taken: z.array(z.string()),
  /** The element pickers the player has actually answered (the defaults above are not choices): el1, el2, main. */
  elementPicks: z.array(z.enum(['el1', 'el2', 'main'])).default([]),
  /** The Calling the picks above were answered under (null: unknown, e.g. an old save); makeLegal clears picks made under another Calling. */
  elementPicksFor: z.enum(CALLINGS).nullable().default(null),
  /** Weaver: which of el1/el2 sets the main ability. Master: el1. Spirit: ignored (Wisdom). */
  mainElement: z.enum(ELEMENTS),
  // race + ability scores
  raceId: z.string().nullable(),
  raceOption: z.number().int().min(0),
  /** index-aligned with the chosen option's choose slots; null = slot not picked yet */
  racePicks: z.array(AbilitySchema.nullable()),
  raceSkills: z.array(z.string()),
  raceFeats: z.array(FeatPickSchema),
  baseScores: ScoresSchema,
  // background + proficiencies
  backgroundId: z.string().nullable(),
  backgroundSkills: z.array(z.string()),
  /** index-aligned with the background's tool choice slots (see tools.ts); null = not picked yet */
  backgroundTools: z.array(z.string().nullable()),
  classSkills: z.array(z.string()),
  extraSkills: z.array(z.string()),
  saveChoice: AbilitySchema.nullable(),
  equipment: z.array(z.number().int().min(0)),
  /** specific weapon (id) chosen for each 'a simple / martial weapon' equipment group, keyed by group index */
  weaponPicks: z.record(z.string(), z.string()).default({}),
  /** language picks, index-aligned with languageSlots(race, background); null = slot not picked yet */
  languages: z.array(z.string().nullable()),
  // hit points: roll for level n is hpRolls[n - 2]; the class takes max(5, roll)
  hpRolls: z.array(z.number().int().min(1).max(8)),
  asi: z.record(z.string(), AsiPickSchema),
  /** Elemental Resistance (L6): damage type, when the element (or a Spirit's Light/Dark) offers several. */
  resistanceType: z.string().nullable().default(null),
  /** One with the Element (L18): which of your elements the immunity follows (Weaver / Spirit). */
  immunityElement: z.enum(ELEMENTS).nullable().default(null),
  /** Master Calling: chosen sub-element (L3), the sub-element its Practice/Communion was completed for (L10, null = no Rite) and the Imprint it gave. */
  subElement: z.string().nullable().default(null),
  riteSubElement: z.string().nullable().default(null),
  /** Picks of the Chakra nodes that ask for one (Student of the Elements, Tool Mastery), keyed by node id. */
  nodePicks: z.record(z.string(), z.string()).default({}),
  imprint: z.string().nullable().default(null),
  /** Spirit Calling: the Light or Dark feature taken at levels 3, 7 and 14, the Turning (L10), the Dip mix (L7) and the second taste (L15). */
  spiritPicks: z.array(z.enum(['light', 'dark'])).default([]),
  spiritTurning: z.enum(['dawn', 'dusk', 'twilight']).nullable().default(null),
  spiritMix: z.string().nullable().default(null),
  spiritTaste: z.enum(['earth', 'fire', 'metal', 'water', 'wood', 'air']).nullable().default(null),
  /** Twilight only: the side the second taste mixes with (Dawn and Dusk follow the Turning). */
  spiritTasteSide: z.enum(['light', 'dark']).nullable().default(null),
  /** Weaver Calling: Deepening feature ids (L7: one per element, el1 then el2; L14: one more from either menu) and the Binding (L10). */
  weaverDeepening: z.array(z.string()).default([]),
  weaverBinding: z.enum(['harmony', 'tension', 'fusion']).nullable().default(null),
  /** Play tracking: chi currently available (null = full) and whether this day's short-rest recovery is spent. */
  chiCurrent: z.number().int().min(0).nullable().default(null),
  shortRestUsed: z.boolean().default(false),
  /** Play page: portrait as a data URL ('' = none), free text, and hit points (currentHp null = full). */
  portrait: z.string().default(''),
  appearance: z.string().default(''),
  notes: z.string().default(''),
  /** Free-text backstory (character page and PDF). */
  backstory: z.string().default(''),
  currentHp: z.number().int().min(0).nullable().default(null),
  tempHp: z.number().int().min(0).default(0),
  savedAt: z.string().optional(),
});
export type Character = z.infer<typeof CharacterSchema>;

export const newCharacter = (over: Partial<Character> = {}): Character => ({
  v: SAVE_VERSION,
  name: '',
  level: 1,
  calling: 'master',
  el1: 'fire',
  el2: 'water',
  taken: ['start'],
  elementPicks: [],
  elementPicksFor: null,
  mainElement: 'fire',
  raceId: null,
  raceOption: 0,
  racePicks: [],
  raceSkills: [],
  raceFeats: [],
  baseScores: defaultScores(),
  backgroundId: null,
  backgroundSkills: [],
  backgroundTools: [],
  classSkills: [],
  extraSkills: [],
  saveChoice: null,
  equipment: [],
  weaponPicks: {},
  languages: [],
  hpRolls: [],
  asi: {},
  resistanceType: null,
  immunityElement: null,
  subElement: null,
  riteSubElement: null,
  nodePicks: {},
  imprint: null,
  spiritPicks: [],
  spiritTurning: null,
  spiritMix: null,
  spiritTaste: null,
  spiritTasteSide: null,
  weaverDeepening: [],
  weaverBinding: null,
  chiCurrent: null,
  shortRestUsed: false,
  portrait: '',
  appearance: '',
  notes: '',
  backstory: '',
  currentHp: null,
  tempHp: 0,
  ...over,
});

export const treeStateOf = (c: Character): TreeState => ({
  level: c.level,
  calling: c.calling,
  el1: c.el1,
  el2: c.el2,
  taken: c.taken,
});

/** The one Affinity line the review sheet, the PDF and the play header share: "Weaver (Fire + Earth, main Fire)", "Master (Fire)". */
export function affinityLine(c: Character): string {
  const impl = implementationFor(c.calling);
  const note = impl.mainElementNote(c);
  return `${impl.name} (${impl.affinityLabel(c)}${note ? `, ${note}` : ''})`;
}

/**
 * Loads a v4 save, a v3 save, a v2 save or the prototype's v1 shape. Versions 1 and 2 called the Calling `subclass`; it
 * maps to `calling`. Versions 1-3 had a `riteDone` flag: a set flag becomes a Rite for the save's sub-element. The
 * result is always written in the v4 shape. Shape and version only: the result may hold stale
 * choices, and the store makes it legal with `makeLegal` (legal.ts).
 */
export function loadCharacter(raw: unknown): Character | null {
  if (!raw || typeof raw !== 'object') return null;
  const { subclass: legacyCalling, riteDone, ...o } = raw as Record<string, unknown>;
  const base = newCharacter();
  const merged = {
    ...base,
    ...o,
    calling: o.calling ?? legacyCalling ?? base.calling,
    riteSubElement:
      o.riteSubElement ??
      (riteDone === true && typeof o.subElement === 'string' ? o.subElement : null),
    // saves from before the picks were tracked had every element already settled
    elementPicks: o.elementPicks ?? ['el1', 'el2', 'main'],
    v: SAVE_VERSION,
    baseScores: { ...base.baseScores, ...((o.baseScores as object) ?? {}) },
  };
  const parsed = CharacterSchema.safeParse(merged);
  if (!parsed.success) return null;
  const c = parsed.data;
  if (!c.taken.includes('start')) c.taken = ['start', ...c.taken];
  return c;
}

export type { Ability, Scores, Calling };
