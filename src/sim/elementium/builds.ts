import { buildTree } from '../../core/buildTree';
import type { Element } from '../../core/config';
import { pool, whyNot } from '../../core/rules';

/**
 * Elementium, as a pre-generated Master. The tree path is an ordered list of node ids: at level L the character has
 * the first `pool(L)` of them (Master: level + level/2 points). Numeric tree effects come from `abilities.json`
 * (`chiMax`, `boltAttack`); every other modelled node is listed in `NODES` below. `elementium.test.ts` checks that
 * each path is legal under the real `whyNot` rules, so a build cannot cheat the graph.
 */
export interface ElBuild {
  id: string;
  label: string;
  element: Element;
  /** Spirit builds take their points from the Spirit pool (level + one every third level) and keep the Light and Dark clumps; a Weaver has the baseline pool and no element clump. Default: Master. */
  calling?: 'master' | 'spirit' | 'weaver';
  /** Weaver: the second element (default earth); `element` is the first. */
  el2?: Element;
  order: string[];
  /** Metal: the Blade sub-element of the Master Calling (the Imprint, once the Rite is done at level 10). */
  blade?: { imprint: 'cleaver' | null };
  /** Wood: the Animal sub-element (Heartwood Beast); the Wolf Imprint once the Rite is done at level 10. */
  beast?: { imprint: 'wolf' | null };
  /** Wood: the Knowledge sub-element with the Archivist Imprint (level 10, Rite done). */
  archivist?: boolean;
}

/** Fire Master: the Damage clump, then the Boundary and the flame mastery clump. */
export const FIRE_BUILD: ElBuild = {
  id: 'elementium-fire',
  label: 'Elementium (Fire Master)',
  element: 'fire',
  order: [
    'inner-r1-00',
    'inner-r2-00',
    'inner-r3-00',
    'inner-r1-01',
    'inner-r2-03',
    'outer-fire-damage-b',
    'outer-fire-damage-a',
    'outer-fire-damage-e',
    'outer-fire-damage-c',
    'outer-fire-damage-h',
    'outer-fire-damage-d',
    'outer-fire-damage-f',
    'outer-fire-damage-g',
    'inner-r2-04',
    'element-ring-fire-3',
    'element-fire-flame-4',
    'element-fire-flame-3',
    'element-fire-flame-2',
    'element-fire-flame-1',
    'element-fire-flame-0',
    'element-fire-flame-5',
    'element-fire-flame-8',
    'element-fire-flame-7',
    'element-fire-flame-6',
    'element-ring-fire-4',
    'element-ring-fire-2',
    'element-ring-fire-1',
  ],
};

/**
 * Weaver (Fire + Earth) with no Calling: the same inner start and Fire Damage clump a Master takes, then the Boundary wedge of its own element.
 * The baseline pool (one point per level) stops it at the clump and the first ring nodes; no element clump is open to a Weaver.
 */
export const WEAVER_BASE_BUILD: ElBuild = {
  id: 'elementium-weaver-base',
  label: 'Elementium (Weaver, tree only)',
  element: 'fire',
  el2: 'earth',
  calling: 'weaver',
  order: FIRE_BUILD.order.slice(0, 15),
};

/** Metal Master, Blade sub-element: the Control clump to the Boundary, then the blade mastery clump. */
export const METAL_BLADE_BUILD: ElBuild = {
  id: 'elementium-metal-blade',
  label: 'Elementium (Metal Master, Blade)',
  element: 'metal',
  blade: { imprint: 'cleaver' },
  order: [
    'inner-r1-00',
    'inner-r2-01',
    'inner-r3-02',
    'inner-r1-01',
    'inner-r2-03',
    'outer-metal-control-a',
    'outer-metal-control-c',
    'outer-metal-control-f',
    'element-ring-metal-2',
    'element-ring-metal-1',
    'element-ring-metal-3',
    'element-metal-blade-8',
    'element-metal-blade-5',
    'element-metal-blade-2',
    'element-metal-blade-1',
    'element-metal-blade-0',
    'element-metal-blade-4',
    'element-metal-blade-3',
    'element-metal-blade-6',
    'element-metal-blade-7',
    'inner-r2-04',
    'inner-r3-01',
    'inner-r3-03',
    'inner-r2-02',
    'inner-r3-04',
    'inner-r2-05',
    'inner-r2-06',
  ],
};

/** Wood Master path: the Support clump, the Boundary, then the tree mastery clump (shared by both sub-elements). */
const WOOD_ORDER = [
  'inner-r1-00',
  'inner-r1-02',
  'inner-r2-06',
  'inner-r3-10',
  'inner-r1-01',
  'inner-r2-03',
  'outer-wood-support-a',
  'outer-wood-support-c',
  'outer-wood-support-f',
  'element-ring-wood-2',
  'element-ring-wood-1',
  'element-wood-tree-0',
  'element-wood-tree-1',
  'element-wood-tree-2',
  'element-wood-tree-3',
  'element-ring-wood-3',
  'element-wood-tree-7',
  'element-wood-tree-8',
  'element-wood-tree-4',
  'element-wood-tree-5',
  'element-wood-tree-6',
  'element-ring-wood-4',
  'inner-r2-04',
  'inner-r2-05',
  'outer-wood-support-b',
  'outer-wood-support-d',
  'outer-wood-support-e',
];
/** Wood Master, Animal sub-element with the Wolf Imprint. */
export const WOOD_ANIMAL_BUILD: ElBuild = {
  id: 'elementium-wood-animal',
  label: 'Elementium (Wood Master, Animal)',
  element: 'wood',
  beast: { imprint: 'wolf' },
  order: WOOD_ORDER,
};
/** Wood Master, Knowledge sub-element with the Archivist Imprint. */
export const WOOD_KNOWLEDGE_BUILD: ElBuild = {
  id: 'elementium-wood-knowledge',
  label: 'Elementium (Wood Master, Knowledge)',
  element: 'wood',
  archivist: true,
  order: WOOD_ORDER,
};

/** Water Master with no Calling yet: the Healing clump, the Boundary, then the wave mastery clump. */
export const WATER_BASE_BUILD: ElBuild = {
  id: 'elementium-water-base',
  label: 'Elementium (Water Master, tree only)',
  element: 'water',
  order: [
    'inner-r1-01',
    'inner-r2-04',
    'inner-r3-08',
    'inner-r1-00',
    'inner-r2-03', // Mend is three nodes from the start: a healer has it at level 2
    'outer-water-healing-a',
    'outer-water-healing-c',
    'outer-water-healing-f',
    'outer-water-healing-g',
    'element-ring-water-2',
    'element-ring-water-1',
    'element-ring-water-3',
    'element-water-wave-2',
    'element-water-wave-1',
    'element-water-wave-0',
    'element-water-wave-3',
    'element-water-wave-4',
    'element-water-wave-5',
    'element-water-wave-6',
    'element-water-wave-7',
    'element-water-wave-8',
    'element-ring-water-4',
    'outer-water-healing-d',
    'outer-water-healing-h',
    'outer-water-healing-b',
    'outer-water-healing-e',
    'inner-r2-05',
  ],
};

/** Earth Master with no Calling yet: Barrier, the Defense clump, then into the mountain for Mountain Hammer. */
export const EARTH_BASE_BUILD: ElBuild = {
  id: 'elementium-earth-base',
  label: 'Elementium (Earth Master, tree only)',
  element: 'earth',
  order: [
    'inner-r1-00',
    'inner-r2-02',
    'inner-r3-04',
    'inner-r1-01',
    'inner-r2-03',
    'outer-earth-defense-a',
    'outer-earth-defense-d',
    'outer-earth-defense-g',
    'element-ring-earth-2',
    'element-earth-mountain-4',
    'element-earth-mountain-3',
    'element-earth-mountain-2',
    'element-earth-mountain-1',
    'element-earth-mountain-0',
    'element-ring-earth-3',
    'element-earth-mountain-5',
    'element-ring-earth-4',
    'element-ring-earth-1',
    'element-earth-mountain-6',
    'element-earth-mountain-7',
    'element-earth-mountain-8',
    'outer-earth-defense-c',
    'outer-earth-defense-h',
    'outer-earth-defense-b',
    'outer-earth-defense-e',
    'outer-earth-defense-f',
    'inner-r2-04',
  ],
};

/** Air Master with no Calling yet: Slipstream, the Mobility clump, then the Boundary into the wind clump (Thunderclap, Tornado, Lightning Strike). */
export const AIR_BASE_BUILD: ElBuild = {
  id: 'elementium-air-base',
  label: 'Elementium (Air Master, tree only)',
  element: 'air',
  order: [
    'inner-r1-03',
    'inner-r2-07',
    'inner-r3-12',
    'inner-r1-01',
    'inner-r2-03',
    'outer-air-mobility-a',
    'outer-air-mobility-d',
    'outer-air-mobility-g',
    'element-ring-air-2',
    'element-ring-air-3',
    'element-air-wind-4',
    'element-air-wind-3',
    'element-air-wind-2',
    'element-air-wind-1',
    'element-air-wind-0',
    'element-ring-air-1',
    'element-air-wind-5',
    'element-air-wind-6',
    'element-air-wind-7',
    'element-air-wind-8',
    'outer-air-mobility-b',
    'outer-air-mobility-e',
    'outer-air-mobility-c',
    'outer-air-mobility-f',
    'outer-air-mobility-h',
    'element-ring-air-4',
    'inner-r2-08',
  ],
};

/**
 * Spirit (Light + Dark) with no Calling yet: the inner start the damage model reads (the +2 node), the Light Utility entrance and clump, then the
 * Boundary. The Light and Dark mastery nodes (Verdict, Dawn's Wrath, Sunburst, Eclipse...) are not modelled, so this is the Spirit's chassis only.
 */
export const SPIRIT_BASE_BUILD: ElBuild = {
  id: 'elementium-spirit-base',
  label: 'Elementium (Spirit, tree only)',
  element: 'light',
  calling: 'spirit',
  order: [
    'inner-r1-01',
    'inner-r2-04',
    'inner-r2-03',
    'inner-r1-00',
    'inner-r3-06',
    'outer-light-utility-a',
    'outer-light-utility-c',
    'outer-light-utility-f',
    'element-ring-light-2',
    'element-ring-light-1',
    'element-ring-light-3',
    'outer-light-utility-g',
    'outer-light-utility-d',
    'outer-light-utility-b',
    'outer-light-utility-e',
  ],
};

/**
 * Spirit routes into the mastery clumps. Light: the +2 inner node, the Light Utility clump to its exit, the Boundary wedge, then the sun
 * (Verdict first, then Searing Mark, Sunburst, Dawn's Wrath, Dawn's Aegis, Radiant Aura...). Dark: the same through the Summoning clump and
 * the crescent (Soul Harvest and Eclipse first). A Spirit may take both clumps, but only by walking back down the inner band, which these
 * routes do not pay for. Pool: level + one point every third level (6, 10, 14, 20 and 24 at levels 5, 8, 11, 15 and 18).
 */
export const SPIRIT_LIGHT_BUILD: ElBuild = {
  id: 'elementium-spirit-light',
  label: 'Elementium (Spirit, Light mastery)',
  element: 'light',
  calling: 'spirit',
  order: [
    'inner-r1-01',
    'inner-r2-04',
    'inner-r2-03',
    'inner-r1-00',
    'inner-r3-06',
    'outer-light-utility-a',
    'outer-light-utility-c',
    'outer-light-utility-f',
    'element-ring-light-2',
    'element-light-sun-0',
    'element-light-sun-1',
    'element-ring-light-1',
    'element-light-sun-3',
    'element-light-sun-2',
    'element-light-sun-5',
    'element-light-sun-7',
    'element-ring-light-3',
    'element-light-sun-8',
    'element-ring-light-4',
    'element-light-sun-4',
    'element-light-sun-6',
  ],
};
export const SPIRIT_DARK_BUILD: ElBuild = {
  id: 'elementium-spirit-dark',
  label: 'Elementium (Spirit, Dark mastery)',
  element: 'dark',
  calling: 'spirit',
  order: [
    'inner-r1-01',
    'inner-r2-04',
    'inner-r1-03',
    'inner-r2-07',
    'inner-r2-08',
    'inner-r3-14',
    'outer-dark-summoning-a',
    'outer-dark-summoning-c',
    'outer-dark-summoning-f',
    'element-ring-dark-2',
    'element-ring-dark-3',
    'element-dark-crescent-5',
    'element-dark-crescent-4',
    'element-dark-crescent-3',
    'element-ring-dark-1',
    'element-dark-crescent-8',
    'element-dark-crescent-2',
    'element-dark-crescent-1',
    'element-dark-crescent-0',
    'element-dark-crescent-7',
    'element-dark-crescent-6',
    'element-ring-dark-4',
  ],
};

/**
 * Both clumps: the Light route to Verdict, then back across the inner band to the Dark entrance (four more inner points: the Dark route's
 * own inner nodes), the Summoning clump to its exit, and into the crescent. Every point spent on the second route is a point not spent in
 * the first, which is the whole cost of taking both.
 */
export const SPIRIT_BOTH_BUILD: ElBuild = {
  id: 'elementium-spirit-both',
  label: 'Elementium (Spirit, Light then Dark mastery)',
  element: 'light',
  calling: 'spirit',
  order: [
    'inner-r1-01',
    'inner-r2-04',
    'inner-r2-03',
    'inner-r1-00',
    'inner-r3-06',
    'outer-light-utility-a',
    'outer-light-utility-c',
    'outer-light-utility-f',
    'element-ring-light-2',
    'element-light-sun-0',
    'element-light-sun-1',
    'inner-r1-03',
    'inner-r2-07',
    'inner-r2-08',
    'inner-r3-14',
    'outer-dark-summoning-a',
    'outer-dark-summoning-c',
    'outer-dark-summoning-f',
    'element-ring-dark-2',
    'element-ring-dark-3',
    'element-dark-crescent-5',
    'element-dark-crescent-4',
    'element-dark-crescent-3',
    'element-dark-crescent-8',
    'element-ring-dark-1',
    'element-light-sun-3',
  ],
};

const TREE = buildTree();

/** The nodes a Master of this build has at `level` (the start node is free). */
export const takenAt = (b: ElBuild, level: number): string[] => [
  'start',
  ...b.order.slice(0, pool({ level, calling: b.calling ?? 'master' })),
];

/** Every reason a build is illegal under the real rules (empty when the path is legal and fits the level-20 pool). */
export function buildIssues(b: ElBuild): string[] {
  const issues: string[] = [];
  const calling = b.calling ?? 'master';
  const state = {
    level: 20,
    calling,
    el1: b.element,
    el2:
      calling === 'spirit'
        ? ('dark' as Element)
        : calling === 'weaver'
          ? (b.el2 ?? 'earth')
          : b.element,
    taken: [] as string[],
  };
  const list = ['start'];
  for (const id of b.order) {
    const node = TREE.byId.get(id);
    if (!node) {
      issues.push(`${id}: no such node`);
      continue;
    }
    const why = whyNot(TREE, { ...state, taken: list }, node, list);
    if (why) issues.push(`${id}: ${why}`);
    list.push(id);
  }
  const cap = pool({ level: 20, calling });
  if (b.order.length > cap)
    issues.push(`path has ${b.order.length} nodes but the level-20 pool is ${cap}`);
  return issues;
}
