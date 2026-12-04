import { MIXES } from './mixes'; // circular with mixes.ts (which reads SPIRIT): safe, both only use the other inside functions

/**
 * The Spirit Calling (`docs/design/Spirit_Draft.md`, stages 1 and 2), as plays in the shared engine. A Spirit is Elementium's chassis (bolts, Blast,
 * Ward, Body: the damage model of `elementium.ts` with the Spirit tree path) plus: the free Aspect toggle (Dawn heals, Dusk burns, each
 * Rank x 1d4), a Light or Dark pick at levels 3, 7 and 14, a Turning at level 10, one Dip mix at level 7, Equilibrium and a second taste
 * at level 15. Everything the sim reads from the text lives in `SPIRIT` below so a proposed change can be priced by editing one place.
 *
 * Not modelled: the Light and Dark mastery nodes of the tree (Verdict, Dawn's Wrath, Sunburst, Eclipse), condition removal, light and
 * darkness, ranges, the extra free uses Equilibrium restores, the rank +1 and free chi a mix gets inside Elemental Body, the Ward Twists
 * (+1 chi for a few points: never worth it), Apex Nadir's no-healing rider and anything the draft marks as flavour.
 */
export type Side = 'light' | 'dark';
export type Turning = 'dawn' | 'dusk' | 'twilight';
export type BaseElement = 'earth' | 'fire' | 'metal' | 'water' | 'wood' | 'air';

export interface SpiritBuild {
  id: string;
  label: string;
  /** The Light or Dark feature taken at levels 3, 7 and 14. */
  picks: [Side, Side, Side];
  turning: Turning;
  /** The Dip mix taken at level 7 (a key of `MIXES`). */
  mix?: string;
  /** The element of the level-15 second taste, and the side it mixes with (default: the Turning's side; Twilight must say). */
  taste?: BaseElement;
  tasteSide?: Side;
  /** Which mastery clump the Spirit's points reach: 'light' (the sun), 'dark' (the crescent), 'both' (the sun to Verdict, then the crescent) or 'none' (the chassis only). */
  tree?: 'none' | Side | 'both';
  /** Sim only: leave Equilibrium out, to price it. */
  noEquilibrium?: boolean;
}

export const SPIRIT = {
  /** Spirit wears light armor: studded leather (12) and a Dexterity modifier of +2. */
  ac: () => 14,
  /** Aspect riders: dice of 1d4 per Rank. */
  riderDie: 2.5,
  /** The Aspect rider's shape: 'dice' = Rank x 1d4 (the original draft), 'flat' = Rank + 1d4, 'cap3' = at most 3 dice, 'd3' = Rank x 1d3 (now). */
  aspectShape: 'd3' as 'dice' | 'flat' | 'cap3' | 'd3',
  /** Allies standing within 10 feet of the Spirit (Mantles, Creation, Holy Nova's allies at level 7-9). */
  nearAllies: 2,
  /** Share of enemy attacks that are ranged (Mirror, Storm, Aurora). */
  ranged: 0.5,
  /** Share that are melee (Radiance, Iron Maiden). */
  melee: 0.5,
  /** Equilibrium's drain: expected fights of the day the Aspect toggle is lost for. A player picks the last fight before a rest, but not always. */
  drainFights: 0.5,
  /** Zenith and Nadir apply the Dawn / Dusk rider on every bolt that hits (the original draft; now the first bolt only). */
  apexEveryBolt: false,
  /** Zenith heals every creature of your choice within 30 feet (you and the allies), not one. */
  zenithAll: true,
  /** At level 15 the Lightning and Hellfire riders apply to every bolt that hits (the original draft; now the first bolt only). */
  mixEveryBolt15: false,
  /** Lotus: allies healed each turn at level 7, 10 and 15 (the original draft: 1, 2 and everyone; now one). */
  lotusAllies: [1, 1, 1] as [number, number, number],
  /** Zenith: share of the Dawn rider every other creature within 30 feet gets (the original draft: 1, in full; first half, now a third). */
  zenithOthers: 1 / 3,
  /** Eclipse (Twilight Apex): Rank added to both sides' riders (the original draft: 0). */
  eclipseRank: 1,
  /** Eclipse: share of the rider the creatures beyond the first get, the Dawn rider's healing and the Dusk rider's splash (the original draft: 0, none; first 0.5, then a quarter, now a sixth). */
  eclipseOthers: 1 / 6,
  /** Lightning and Hellfire add the proficiency bonus to Rank from level 10 (the original draft; now Rank only). */
  mixRiderPb: false,
  /** Lightning and Hellfire: share of Rank dealt (1 = Rank). */
  mixRiderShare: 1,
  /** Nadir: share of the Dusk rider every other creature within 10 feet of the target takes (0 = the rider hits one creature, plus Long Shadow's half; now half). */
  nadirSplash: 0.5,
  /** Sim only: mastery nodes left out, to price one. */
  skipNodes: [] as string[],
  /** Sim only: a multiplier on a mastery node's effect (1 = as written in the data), to price a trim. */
  nodeScale: {} as Record<string, number>,
  /** Searing Mark: how many attack rolls against the marked creature have advantage. */
  markRolls: 3,
  /** Dazzling Volley and Shield of Dawn: attack rolls of the creature that have disadvantage. */
  dazzleRolls: 1,
  shieldRolls: 1,
  /** Dawn's Aegis: temporary hit points as a share of the Elementium level. */
  aegisShare: 0.5,
  /** Radiant Aura: the die allies add to attack rolls and saves (3.5 = 1d6). */
  auraDie: 3.5,
  /** Blinding Burst: a Blast gives the creatures that fail disadvantage on their next attack roll (the original text: blinded). */
  burstBlinds: false,
  /** Radiant Aura adds the proficiency bonus instead of the die. */
  auraPb: false,
  /** Soul Siphon: extra necrotic damage equal to the proficiency bonus times this, regained as hit points. */
  siphonPb: 0.5,
  /** Necrotic Decay: once per short rest, extra necrotic damage per Elementium level. */
  decayPerLevel: 1,
  /** Verdict: the extra damage (4d8) and the share of a fight's rounds the target is at or below half its hit points. */
  verdictDamage: 10.5,
  verdictHalfShare: 0.6,
  /** Dawn's Wrath: damage per Elementium level to every creature near you, once per long rest. */
  wrathPerLevel: 3,
  /** Sunburst: 8d6 radiant; Eclipse: 6d8 necrotic at the start of each enemy turn. */
  sunburstDamage: 28,
  eclipseDamage: 18,
  /** Soul Siphon: share of a dark bolt's damage regained. */
  siphonShare: 0.5,
  /** Temporary hit points from Dawn's Aegis are worth this share of their size (they do not stack and some are never used). */
  tempHpEfficiency: 0.5,
  /** Shadow Ward: share of Wards used in dim light or darkness. */
  dimShare: 0.5,
  /** Withering Gaze: share of Wis + proficiency bonus dealt (the original draft: all of it). */
  gazeDamageShare: 0.5,
  /** Brimstone, Storm and Stagnation: most creatures a zone affects each turn (the original draft: every creature in it). */
  zoneCreatures: 2,
  /** Tomb at level 15: a creature that fails by 5 or more is incapacitated (the original draft; now only blinded). */
  tombIncapacitates: false,
  /** Poison at level 15: Rank + PB poison damage (the original draft; now Rank). */
  poisonPb: false,
  /** Undeath: d8s of the servant's one attack at level 7, 10 and 15 (the original draft: one d8, two attacks from level 10). */
  undeathDice: [1, 2, 2] as [number, number, number],
  /** Iron Maiden: damage is Rank + this share of the Wisdom modifier (the original draft: all of it). */
  ironMaidenWis: 0.5,
  /** Tomb: share of the allies' advantage a restrained creature is worth (the others cannot all reach it). */
  restrainedAllyShare: 0.75,
  /** Chains: share of the disadvantage on attack rolls the creature suffers (0.5 = only against creatures other than you; now all attack rolls). */
  chainsShare: 1,
  /** Radiance: damage is this many times Rank (+ PB from level 10) to each melee attacker of the healed creature. */
  radianceRank: 2,
  /** Vacuum: most creatures it can affect (the original draft: every creature in the radius). */
  vacuumCreatures: 2,
  /** Holy Water: creatures given temporary hit points at level 7, 10 and 15 (the original draft: 1, 2, 2; now 1, then a second creature at half strength). */
  holyWaterCreatures: [1, 1.5, 1.5] as [number, number, number],
  /** Cleansing: allies healed at level 7, 10 and 15 (the original draft: 2, 3, 3) and the average per Rank (2.5 = Rank x 1d4, 2 = Rank x 1d3). */
  cleansingAllies: [2, 2, 2] as [number, number, number],
  cleansingPerRank: 2.5,
  /** Lotus: average healed per Rank each turn (2.5 = Rank x 1d4, 2 = Rank x 1d3; the original draft and now: 1d4). */
  lotusPerRank: 2.5,
  /** Brimstone and Storm add the proficiency bonus to Rank at level 15 (the original draft; now Rank only). */
  zonePb: false,
  /** Storm: a Constitution save for half damage (the original draft: no save; now a save). */
  stormSave: true,
  /** Vacuum: creatures that fail the save have disadvantage on attack rolls until the end of your next turn (the original draft: no; now yes). */
  vacuumDisadvantage: true,
  /** Vacuum: damage as a multiple of Wis + Rank (the original draft: 1; now 2). */
  vacuumDamage: 1,
  /** Duskveil: average dealt per Rank each turn to each creature it hurts (Dawnlight uses `mantlePerRank`). */
  duskveilPerRank: 1,
  /** The second taste of Water: d6s per Rank (3.5 = Rank x 1d6, 2.5 = Rank x 1d4; the original draft: 1d6). */
  waterTasteDie: 2.5,
  /** The Mantles (level 14): average dealt or healed per Rank each turn (the original draft: 1, a flat Rank; now 2, Rank x 1d3). */
  mantlePerRank: 2,
  /** Duskveil: most creatures it hurts each turn (the original draft: every creature within 10 feet; now two). */
  duskveilCap: 2,
  /** The Mantles: allies healed by Dawnlight each turn (the original draft: the two within 10 feet). */
  mantleAllies: 2,
  /** Holy Nova: d6s of healing and radiant damage at level 7, 10 and 15 (the original draft: 1, 2, 3; now 1, 2, 2). */
  novaDice: [1, 2, 2] as [number, number, number],
  /** Holy Nova: allies in the pulse at level 7, 10 and 15 (the original draft: the two near ones, then all three; now two of your choice). */
  novaAllies: [1, 1, 1] as [number, number, number],
  /** Holy Nova at level 15: temporary hit points to the allies as a share of the Wisdom modifier (the original draft: 1; now half). */
  novaTempShare: 0.5,
  /** Benediction: hit points restored besides the Wisdom modifier (1d8 = 4.5 in the original draft). */
  benedictionDie: 4.5,
  /** Benediction: the first use each combat costs no chi (the original draft; now every use costs 1 chi). */
  benedictionFreeFirst: false,
  /** Withering Gaze: the first use each combat costs no chi. */
  gazeFreeFirst: true,
  /** Lotus at level 15: the healed ally's temporary hit points as a share of the Wisdom modifier (1 = Wis; first the whole modifier, then half, now none). */
  lotusTempShare: 0,
  /** Poison: the creature poisoned by the rider must fail a Constitution save (the original draft: no save; now a save). */
  poisonSave: true,
};
export const DRAFT_RULES = { ...SPIRIT };
export const resetSpirit = () => Object.assign(SPIRIT, DRAFT_RULES);

// -- ranks and legality ---------------------------------------------------------------------------------------------

export const picksAt = (level: number) => (level >= 14 ? 3 : level >= 7 ? 2 : level >= 3 ? 1 : 0);

/** Your Rank in one side's Aspect: the features you picked from it, plus one if your Turning is on that side (Twilight: both). */
export function rankOf(b: SpiritBuild, side: Side, level: number): number {
  if (level < 3) return 0;
  const picks = b.picks.slice(0, picksAt(level)).filter((p) => p === side).length;
  const turning =
    level >= 10 && (b.turning === 'twilight' || (b.turning === 'dawn') === (side === 'light'))
      ? 1
      : 0;
  return picks + turning;
}

/** Every rule of the draft a build breaks: the Turning is gated by the split of the first two picks, the mix by the leaning side. */
export function spiritBuildIssues(b: SpiritBuild): string[] {
  const issues: string[] = [];
  const light = b.picks.slice(0, 2).filter((p) => p === 'light').length,
    dark = 2 - light;
  if (b.turning === 'dawn' && light < dark)
    issues.push('Dawn needs at least as many Light picks as Dark');
  if (b.turning === 'dusk' && dark < light)
    issues.push('Dusk needs at least as many Dark picks as Light');
  if (b.turning === 'twilight' && light !== dark) issues.push('Twilight needs an even split');
  const mix = b.mix ? MIXES[b.mix] : undefined;
  if (b.mix && !mix) issues.push(`no such mix: ${b.mix}`);
  if (mix && light !== dark && (mix.side === 'light') !== light > dark)
    issues.push(`the mix must be on the side you lean toward (${light > dark ? 'light' : 'dark'})`);
  if (b.taste && b.turning === 'twilight' && !b.tasteSide)
    issues.push('a Twilight Spirit has to say which side its taste mixes with');
  return issues;
}
