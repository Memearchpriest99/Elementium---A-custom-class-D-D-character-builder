import { FEATURES } from './features'; // circular with features.ts (which reads WEAVER): safe, both only use the other inside functions

export type WEl = 'earth' | 'air' | 'metal' | 'water' | 'wood' | 'fire';
export type Binding = 'harmony' | 'tension' | 'fusion';
export type ModeId = 'a' | 'b' | 'ab' | 'ba';
export type Role = 'off' | 'def' | 'util';
/** A Deepening feature id: `<element>-<role>` (the 18 of the menu). */
export type FeatureId = `${WEl}-${Role}`;

export const EL_LIST: WEl[] = ['earth', 'air', 'metal', 'water', 'wood', 'fire'];
export const OPPOSITES: Record<WEl, WEl> = {
  fire: 'water',
  water: 'fire',
  metal: 'wood',
  wood: 'metal',
  earth: 'air',
  air: 'earth',
};
/** The 12 legal pairs, first-named element as A (the order of `docs/design/Weaver_Draft.md`). */
export const PAIRS: [WEl, WEl][] = [
  ['earth', 'metal'],
  ['earth', 'wood'],
  ['earth', 'water'],
  ['earth', 'fire'],
  ['air', 'metal'],
  ['air', 'wood'],
  ['air', 'water'],
  ['air', 'fire'],
  ['metal', 'water'],
  ['metal', 'fire'],
  ['wood', 'water'],
  ['wood', 'fire'],
];

export interface WeaverBuild {
  id: string;
  label: string;
  a: WEl;
  b: WEl;
  /** The L10 Binding; none = a Weaver that has not reached it (the level gates do the rest). */
  binding?: Binding;
  /** Deepening features: the first two at level 7, the third at level 14. */
  deepening?: FeatureId[];
  /** Sim only: only these modes are offered (a mode priced alone). */
  only?: ModeId[];
  /** Sim only: leave the Twists out (a Weaver that never pays the extra chi). */
  noTwists?: boolean;
  /** Sim only: leave the Binding's L14 Body line / L15 Apex out, to price each beat on its own. */
  skip?: ('body' | 'apex')[];
}

export const WEAVER = {
  /** Weaver wears light armor: studded leather (12) and a Dexterity modifier of +2. */
  ac: () => 14,
  /** Chi a Twist costs on top of the use (in Elemental Body it costs nothing, which roughly repays the Body's 5 chi, so it is not counted). */
  twistChi: 1,
  /** Share of enemy attacks that are ranged / made with metal weapons / made with a natural weapon / that come from a spell, and the share of a Blast's targets in metal armor. */
  ranged: 0.5,
  metalWeapon: 0.5,
  natural: 0.3,
  spell: 0.3,
  armored: 0.4,
  /** Share of enemy damage that comes from weapon attacks (Rust), of attackers within 5 feet of you (melee), and of targets next to a wall, a creature or a large object (Explosion). */
  weaponShare: 0.7,
  melee: 0.5,
  confined: 0.9,
  /** Pure-mode additional effects (Fire ignite, Water slow, Air push, Earth difficult terrain, Metal pull), each worth this share of one enemy's round of damage; Wood's temporary hit points are the proficiency bonus times `woodTemp`. */
  pureEffect: 0.04,
  woodTemp: 0.6,
  /** Hit Dice (Life): the share of a Hit Die that is a tempo gain in combat (the short-rest dice are spent anyway). */
  hitDieShare: 0.5,
  /** Deepening offense: chance the trigger is met when the bolt hits. */
  trigger: { earth: 0.9, air: 0.6, metal: 0.35, water: 0.75, wood: 0.7, fire: 0.6 } as Record<
    WEl,
    number
  >,
  /** Deepening offense: half the proficiency bonus (the draft). */
  offenseHalfPb: 0.5,
  /** Deepening defense: extra Ward reduction as a share of the proficiency bonus (the draft: half). */
  defenseHalfPb: 0.5,
  /** Clash (Tension): share of a Twist's value that doubling adds (some numbers do not double), and what the PB damage costs on each axis. */
  clashScale: 0.7,
  clashCostAxis: { damage: 0.5, support: 0.5, heal: 0.5, defense: 1 },
  /** Breaking Point (Tension, L15): the first Clash each combat costs nothing, a second Clash a turn adds this share of one Clash's gain. */
  cataclysmSecond: 0.25,
  /** Concord (Harmony, L15): Duet applies on each hit target, and a pure bolt also takes the best blend's Bolt effect; the share of extra targets that is real. */
  concordSpread: 0.6,
  /** Harmony Body (L14): modes mix inside one Action; share of the extra riders that stack on the same target (they differ, but some overlap). */
  harmonyStack: 0.8,
  /** Fusion Body / Convergence: the second Twist is the best of two (a free choice), not a sum; Convergence adds both Twists. */
  convergenceBoth: true,
  /** Convergence: when both Twists deal damage only the larger applies (Fusion Body, a three-round window, keeps both). */
  fusionOneDamage: true,
  /** Convergence also gives both Bolt Twists (false = the draft: Blast and Ward only). */
  convergenceBolt: true,
  /** Pure modes (A, B): a free bonus of this share of the proficiency bonus in damage once per turn on a bolt that hits (0 = the draft; the sim's proposed parity fix is 0.5). */
  pureFocus: 0.5,
  /** Fusion Body (L14): the Twist is the best of either mix (false, the draft) or both mixes' Twists at once (true). */
  fusionBodyBoth: true,
  /** Fusion Body (L14): also on a Ward Twist (true = the first adopted text, Bolt, Blast or Ward; false = the trimmed text, the Action's Bolt and Blast Twists only). A what-if that measures the trim. */
  fusionBodyWard: false,
  /** Concord (Harmony, L15): a pure bolt also takes the Bolt effect of one blend (true, the draft) or only Duet applies to every bolt (false). */
  concordBlend: true,
  /** Convergence (Fusion, L15): chi a Twist costs (null = the usual 1, or the Body's average; 0 = free). */
  convergenceChi: null as number | null,
  /** Weave (L3): the Twist on a Bolt costs no chi (the first Twist each turn is free; false, the draft: every Twist costs 1 chi). */
  freeBoltTwist: false,
  /** Clash (Tension): the Twist costs no chi, the PB damage is the price (false, the draft: the Twist costs its usual chi and Clash only doubles it). */
  clashFreeChi: false,
  /** Fuse (Fusion): the Bolt Twist of a blend bolt costs no chi (false, the draft). */
  fuseFreeTwist: false,
  /** Harmony Body (L14): how many different modes' Bolt effects one Action can carry (4 = the draft: a mode for each use). */
  harmonyModes: 4,
  /** Combo: share of Weave Twists that cost no chi because the previous use was in a different mode (0 = the draft; strict alternation of two mixes pays every other Twist, 0.5). */
  comboFree: 0.5,
  /** Tension Body: the share of Clash's damage you still take in Elemental Body (0.5 = the old draft, halved; 0 = none). */
  tensionBodyShare: 0,
  /** Combo also makes a Ward Twist cheaper (true) or only the Action's Bolt and Blast Twists (false). */
  comboWard: false,
  /**
   * What-if (default off, the reports are priced without it): the Binding's Body line is not a second 5-chi purchase. A Weaver who enters Elemental Body pays 5 chi once and
   * gets the line, the Body's temporary hit points and free Weave Twists for the three rounds. Priced as one play: 5 chi minus the Twist chi it saves
   * (`bodyTwistRefund` of three rounds of one Bolt/Blast Twist plus one Ward Twist), carrying the line's value and the chassis defense, with no second Body on the defense axis.
   */
  bodyShared: false,
  /** bodyShared only: share of the three rounds' Twist chi that the free Twists inside Elemental Body refund (1 = a Twist every round on both lanes). */
  bodyTwistRefund: 1,
};
/** The stage-2 draft's rules, before the combo, the pure focus and the new Bodies (for the report's before/after). */
export const FIRST_DRAFT: Partial<typeof WEAVER> = {
  comboFree: 0,
  comboWard: true,
  pureFocus: 0,
  fusionBodyBoth: false,
  convergenceBolt: false,
  fusionOneDamage: false,
  tensionBodyShare: 0.5,
  cataclysmSecond: 0.5,
};
export const DRAFT_RULES = {
  ...WEAVER,
  trigger: { ...WEAVER.trigger },
  clashCostAxis: { ...WEAVER.clashCostAxis },
};
export const resetWeaver = () =>
  Object.assign(WEAVER, DRAFT_RULES, {
    trigger: { ...DRAFT_RULES.trigger },
    clashCostAxis: { ...DRAFT_RULES.clashCostAxis },
  });

export const weaverBuildIssues = (b: WeaverBuild): string[] => {
  const issues: string[] = [];
  if (b.a === b.b) issues.push('a Weaver needs two different elements');
  if (OPPOSITES[b.a] === b.b) issues.push('a Weaver cannot pair opposite elements');
  const f = b.deepening ?? [];
  if (f.length > 3) issues.push('at most three Deepening features');
  if (new Set(f).size < f.length) issues.push('the same Deepening feature twice');
  f.slice(0, 2).forEach((id, i) => {
    const el = FEATURES.find((x) => x.id === id)?.el;
    if (el !== (i === 0 ? b.a : b.b))
      issues.push(`Deepening pick ${i + 1} must be from ${i === 0 ? b.a : b.b}`);
  });
  const third = f[2] ? FEATURES.find((x) => x.id === f[2])?.el : undefined;
  if (f[2] && third !== b.a && third !== b.b)
    issues.push('the L14 Deepening feature must be from one of your elements');
  return issues;
};

/** The first two Deepening picks are one per element (A then B); the third from either (`third`), and never one already taken. */
export const lean = (
  a: WEl,
  b: WEl,
  roles: [Role, Role, Role?] = ['off', 'off'],
  third: 'a' | 'b' = 'a',
): FeatureId[] => {
  const picks: FeatureId[] = [`${a}-${roles[0]}`, `${b}-${roles[1]}`];
  if (roles[2]) {
    const t = `${third === 'a' ? a : b}-${roles[2]}` as FeatureId;
    if (!picks.includes(t)) picks.push(t);
  }
  return picks;
};
