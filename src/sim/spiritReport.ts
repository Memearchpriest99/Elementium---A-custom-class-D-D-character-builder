import { DEFENDERS, evaluateDefender } from './durability';
import { SUPPORT_BUILDS, evaluateBuild } from './healers';
import { benchmark } from './index';
import {
  MIX_LIST,
  SPIRIT,
  evaluateSpirit,
  resetSpirit,
  spiritBuildIssues,
  type BaseElement,
  type SpiritBuild,
} from './spiritPlays';
import { SPIRIT_BOTH_BUILD, SPIRIT_DARK_BUILD, SPIRIT_LIGHT_BUILD } from './elementium';
import { LEVELS } from './scenario';
import type { Axis } from './engine';
import { f, at } from './reportUtil';

/** The Spirit builds the report compares: the tree alone, then a healer, two strikers and a Twilight hybrid. */
export const SPIRIT_BUILDS: (SpiritBuild | null)[] = [
  null,
  {
    id: 'dawn-lotus',
    label: 'Dawn (Light x3), Lotus, taste of Water',
    tree: 'light',
    picks: ['light', 'light', 'light'],
    turning: 'dawn',
    mix: 'lotus',
    taste: 'water',
  },
  {
    id: 'dawn-lightning',
    label: 'Dawn (Light x3), Lightning, taste of Fire',
    tree: 'light',
    picks: ['light', 'light', 'light'],
    turning: 'dawn',
    mix: 'lightning',
    taste: 'fire',
  },
  {
    id: 'dusk-hellfire',
    label: 'Dusk (Dark x3), Hellfire, taste of Fire',
    tree: 'dark',
    picks: ['dark', 'dark', 'dark'],
    turning: 'dusk',
    mix: 'hellfire',
    taste: 'fire',
  },
  {
    id: 'dusk-tomb',
    label: 'Dusk (Dark x3), Tomb, taste of Wood',
    tree: 'dark',
    picks: ['dark', 'dark', 'dark'],
    turning: 'dusk',
    mix: 'tomb',
    taste: 'wood',
  },
  {
    id: 'twilight',
    label: 'Twilight (Light, Dark, Light), Holy Nova, taste of Water (Light), both mastery clumps',
    tree: 'both',
    picks: ['light', 'dark', 'light'],
    turning: 'twilight',
    mix: 'holy-nova',
    taste: 'water',
    tasteSide: 'light',
  },
  {
    id: 'twilight-light',
    label: 'Twilight (Light, Dark, Light), Holy Nova, taste of Water (Light), Light mastery only',
    tree: 'light',
    picks: ['light', 'dark', 'light'],
    turning: 'twilight',
    mix: 'holy-nova',
    taste: 'water',
    tasteSide: 'light',
  },
];
export const label = (b: SpiritBuild | null) => (b ? b.label : 'Spirit (tree only, no Calling)');

/** Mean of the six healers, supporters and druids for a healing or support metric: the yardstick for those two axes. */
export const sixMean = (axis: Exclude<Axis, 'damage'>, level: number, targets: number) =>
  SUPPORT_BUILDS.reduce((a, b) => a + evaluateBuild(b, at(level, targets))[axis].sustained, 0) /
  SUPPORT_BUILDS.length;
/** Mean of the four damage classes (Fighter, Monk, Sorcerer, Wizard), sustained. */
export const damageYard = (level: number, targets: number) =>
  benchmark('sustained', level, targets, 0);
/** Mean share of hit points the three defenders lose in a three-round fight. */
export const defendersLoss = (level: number, targets: number) =>
  DEFENDERS.reduce((a, d) => a + evaluateDefender(d, at(level, targets)).fightLoss, 0) /
  DEFENDERS.length;

/** Best of the six for a healing or support metric (the Life cleric for healing). */
export const sixBest = (axis: Exclude<Axis, 'damage'>, level: number, targets: number) =>
  Math.max(...SUPPORT_BUILDS.map((b) => evaluateBuild(b, at(level, targets))[axis].sustained));

const yard = (axis: Axis, level: number, targets: number) =>
  axis === 'damage' ? damageYard(level, targets) : sixMean(axis, level, targets);
/** One sustained value of a build on one axis. */
export const valueOf = (b: SpiritBuild | null, axis: Axis, level: number, targets: number) =>
  evaluateSpirit(at(level, targets), b)[axis].sustained;

const LV = (levels: readonly number[]) => [
  `| Build | ${levels.map((l) => `L${l}`).join(' | ')} |`,
  `|---|${levels.map(() => '---:').join('|')}|`,
];

export const MIX_LEVELS = [8, 11, 15, 18] as const;
/** A mix on the build that leans toward its own side, with nothing else at level 15 (no taste, no Equilibrium), and the same build without the mix. */
export function mixBuild(side: 'light' | 'dark', mix?: string): SpiritBuild {
  return side === 'light'
    ? {
        id: `lean-light-${mix ?? 'none'}`,
        label: 'Dawn lean',
        tree: 'light',
        picks: ['light', 'light', 'light'],
        turning: 'dawn',
        mix,
        noEquilibrium: true,
      }
    : {
        id: `lean-dark-${mix ?? 'none'}`,
        label: 'Dusk lean',
        tree: 'dark',
        picks: ['dark', 'dark', 'dark'],
        turning: 'dusk',
        mix,
        noEquilibrium: true,
      };
}
/** What a mix adds on each axis (sustained, in the axis's own units) and to a three-round fight's hit-point loss, at a level. */
export function mixGain(id: string, level: number, targets: number) {
  const m = MIX_LIST.find((x) => x.id === id)!;
  const withMix = evaluateSpirit(at(level, targets), mixBuild(m.side, id));
  const without = evaluateSpirit(at(level, targets), mixBuild(m.side));
  return {
    damage: withMix.damage.sustained - without.damage.sustained,
    heal: withMix.heal.sustained - without.heal.sustained,
    support: withMix.support.sustained - without.support.sustained,
    loss: without.defense.fightLoss - withMix.defense.fightLoss,
  };
}

export const TASTE_ELEMENTS: BaseElement[] = ['earth', 'fire', 'metal', 'water', 'wood', 'air'];
export function tasteGain(el: BaseElement, side: 'light' | 'dark', level: number, targets: number) {
  const base = mixBuild(side);
  const lean: SpiritBuild = { ...base, taste: el };
  const a = evaluateSpirit(at(level, targets), lean),
    z = evaluateSpirit(at(level, targets), base);
  return {
    damage: a.damage.sustained - z.damage.sustained,
    heal: a.heal.sustained - z.heal.sustained,
    support: a.support.sustained - z.support.sustained,
    loss: z.defense.fightLoss - a.defense.fightLoss,
  };
}

/** What one mastery node adds to a build, as ratio points (damage, healing, support) at a level: the build with the node and without it. */
export function nodeGain(b: SpiritBuild, id: string, level: number, targets: number) {
  const ratios = () => {
    const r = evaluateSpirit(at(level, targets), b);
    return [
      r.damage.sustained / damageYard(level, targets),
      r.heal.sustained / sixMean('heal', level, targets),
      r.support.sustained / sixMean('support', level, targets),
    ];
  };
  const withNode = ratios();
  SPIRIT.skipNodes = [id];
  const without = ratios();
  resetSpirit();
  return withNode.map((x, i) => x - without[i]!);
}
/** Mastery nodes that are utility by design: bending, light and darkness, movement and condition immunity. They have no combat number to model. */
export const UTILITY_NODES = [
  'element-light-sun-4',
  'element-light-sun-6',
  'element-light-sun-8',
  'element-ring-light-4',
  'element-dark-crescent-6',
  'element-dark-crescent-7',
  'element-ring-dark-4',
];
/**
 * How much a node matters to a build, as the largest of: its day-long gain on any axis (ratio points), its gain in a three-round fight (as a share of
 * the same yardstick) and the hit-point loss it saves (twice the fraction), over levels 11, 15 and 18 and one and three enemies. Below 0.05 it is dead.
 */
export function nodeReach(b: SpiritBuild, id: string): number {
  let best = 0;
  for (const targets of [1, 3])
    for (const level of [11, 15, 18]) {
      const sc = at(level, targets);
      const a = evaluateSpirit(sc, b);
      SPIRIT.skipNodes = [id];
      const z = evaluateSpirit(sc, b);
      resetSpirit();
      const yards = [
        damageYard(level, targets),
        sixMean('heal', level, targets),
        sixMean('support', level, targets),
      ];
      best = Math.max(
        best,
        Math.abs(a.damage.sustained - z.damage.sustained) / yards[0]!,
        Math.abs(a.heal.sustained - z.heal.sustained) / yards[1]!,
        Math.abs(a.support.sustained - z.support.sustained) / yards[2]!,
        Math.abs(a.damage.nova - z.damage.nova) / yards[0]!,
        Math.abs(a.heal.nova - z.heal.nova) / Math.max(yards[1]!, 5),
        Math.abs(a.support.nova - z.support.nova) / yards[2]!,
        Math.abs(z.defense.fightLoss - a.defense.fightLoss) * 2,
      );
    }
  return best;
}
export const MASTERY_ROUTES = [
  { build: SPIRIT_BUILDS.find((b) => b?.id === 'dawn-lotus')!, route: SPIRIT_LIGHT_BUILD },
  { build: SPIRIT_BUILDS.find((b) => b?.id === 'dusk-hellfire')!, route: SPIRIT_DARK_BUILD },
  { build: SPIRIT_BUILDS.find((b) => b?.id === 'twilight')!, route: SPIRIT_BOTH_BUILD },
];

/** Equilibrium on and off for one build: what it adds on each axis, burst and sustained. */
export function equilibriumGain(b: SpiritBuild, level: number, targets: number) {
  const on = evaluateSpirit(at(level, targets), { ...b, noEquilibrium: false }),
    off = evaluateSpirit(at(level, targets), { ...b, noEquilibrium: true });
  return {
    damageNova: on.damage.nova - off.damage.nova,
    damageSustained: on.damage.sustained - off.damage.sustained,
    healNova: on.heal.nova - off.heal.nova,
    healSustained: on.heal.sustained - off.heal.sustained,
  };
}

export function renderSpiritReport(): string {
  const out: string[] = [
    '# Spirit Calling against the four damage classes and the six healers',
    '',
    'Generated by `src/sim/spirit.test.ts` (run `pnpm vitest run src/sim`). Expected values per round; do not edit by hand. Source of the numbers: `docs/design/Spirit_Draft.md` (stages 1 and 2).',
    '',
    `**Yardsticks.** Damage: the mean of the Fighter, Monk, Sorcerer and Wizard (as in \`Balance_Report.md\`). Healing and support: the mean of the six bards, clerics and druids (as in \`Support_Report.md\`), healing counted x0.8. Durability: share of hit points lost in one three-round fight, against the mean of a Fighter, a Barbarian and a Paladin; the Spirit wears studded leather (armor class ${SPIRIT.ac()}) and takes half of what the enemies deal. Every axis reads "if the day were spent on this role": 75% of the day's chi goes to the axis in question.`,
    '',
    `**Chassis.** The Spirit's bolts, Blast, Ward and Elemental Body are the damage model of \`elementium.ts\` with the Spirit tree path (\`SPIRIT_BASE_BUILD\`, ${'level + one point every third level'}). The Light and Dark mastery nodes of the tree (Verdict, Dawn's Wrath, Sunburst, Eclipse...) are not modelled, so every row here is the Calling plus the chassis only. Equilibrium's drain is priced at ${SPIRIT.drainFights} of a fight a day (\`SPIRIT.drainFights\`).`,
    '',
  ];
  for (const targets of [1, 3]) {
    out.push(`## ${targets === 1 ? 'One enemy' : 'Three enemies'}`, '');
    for (const axis of ['damage', 'heal', 'support'] as const) {
      const title = axis === 'damage' ? 'Damage' : axis === 'heal' ? 'Healing' : 'Support';
      out.push(`### ${title}: sustained`, '', ...LV(LEVELS));
      out.push(
        `| *${axis === 'damage' ? 'Mean of the four' : 'Mean of the six'}* | ${LEVELS.map((l) => f(yard(axis, l, targets))).join(' | ')} |`,
      );
      for (const b of SPIRIT_BUILDS)
        out.push(
          `| ${label(b)} | ${LEVELS.map((l) => f(valueOf(b, axis, l, targets))).join(' | ')} |`,
        );
      if (axis !== 'damage')
        out.push(
          `| *Best of the six* | ${LEVELS.map((l) => f(sixBest(axis, l, targets))).join(' | ')} |`,
        );
      for (const b of SPIRIT_BUILDS)
        out.push(
          `| *${label(b)}, ratio to the mean* | ${LEVELS.map((l) => (valueOf(b, axis, l, targets) / yard(axis, l, targets)).toFixed(2)).join(' | ')} |`,
        );
      if (axis !== 'damage')
        for (const b of SPIRIT_BUILDS)
          out.push(
            `| *${label(b)}, ratio to the best* | ${LEVELS.map((l) => (valueOf(b, axis, l, targets) / sixBest(axis, l, targets)).toFixed(2)).join(' | ')} |`,
          );
      out.push('');
    }
    for (const m of ['burst', 'nova'] as const) {
      out.push(
        `### Damage: ${m}`,
        '',
        ...LV(LEVELS),
        `| *Mean of the four* | ${LEVELS.map((l) => f(benchmark(m, l, targets, 0))).join(' | ')} |`,
      );
      for (const b of SPIRIT_BUILDS)
        out.push(
          `| *${label(b)}, ratio* | ${LEVELS.map((l) => (evaluateSpirit(at(l, targets), b).damage[m] / benchmark(m, l, targets, 0)).toFixed(2)).join(' | ')} |`,
        );
      out.push('');
    }
    out.push('### Durability: share of hit points lost in a three-round fight', '', ...LV(LEVELS));
    out.push(
      `| *Mean of Fighter, Barbarian, Paladin* | ${LEVELS.map((l) => `${Math.round(100 * defendersLoss(l, targets))}%`).join(' | ')} |`,
    );
    for (const b of SPIRIT_BUILDS)
      out.push(
        `| ${label(b)} | ${LEVELS.map((l) => `${Math.round(100 * evaluateSpirit(at(l, targets), b).defense.fightLoss)}%`).join(' | ')} |`,
      );
    out.push('');
    out.push(
      '### Healing and damage in the same turn (at-will Aspect rider, no chi)',
      '',
      'Dawn and Dusk are alternatives each turn; only Eclipse (Twilight at the Apex) has both. Values are the rider alone, damage + healing, per round.',
      '',
      ...LV([5, 8, 11, 15, 18]),
    );
    for (const b of SPIRIT_BUILDS.filter((x): x is SpiritBuild => !!x)) {
      out.push(
        `| ${label(b)} | ${[5, 8, 11, 15, 18]
          .map((l) => {
            const p = evaluateSpirit(at(l, targets), b).pair;
            return `${f(p.damage)} + ${f(p.heal)}${p.both ? ' (both)' : ''}`;
          })
          .join(' | ')} |`,
      );
    }
    out.push('');

    out.push(
      '### The Dip mixes: what each adds, as a share of the yardstick',
      '',
      'Each mix is added to a Spirit that leans toward its side (Dawn x3 for Light mixes, Dusk x3 for Dark), with no taste and no Equilibrium. Cells are sustained gain / yardstick (damage: mean of the four, healing and support: mean of the six); the last block is percentage points of hit points no longer lost in a three-round fight.',
      '',
    );
    for (const axis of ['damage', 'heal', 'support', 'loss'] as const) {
      out.push(
        `#### ${axis === 'loss' ? 'Durability (points of hit points)' : axis === 'damage' ? 'Damage' : axis === 'heal' ? 'Healing' : 'Support'}`,
        '',
        ...LV(MIX_LEVELS),
      );
      for (const m of MIX_LIST) {
        const cells = MIX_LEVELS.map((l) => {
          const g = mixGain(m.id, l, targets)[axis];
          return axis === 'loss'
            ? `${(100 * g).toFixed(1)}`
            : `${(100 * (g / yard(axis, l, targets))).toFixed(0)}%`;
        });
        out.push(`| ${m.name} (${m.side}, ${m.element}) | ${cells.join(' | ')} |`);
      }
      out.push('');
    }

    out.push(
      '### The second taste (level 15 and 18)',
      '',
      'Each taste added to the lean build, gain as a share of the yardstick (damage / healing / support) and points of hit points saved.',
      '',
      '| Taste | side | L15 damage | L15 healing | L15 support | L15 durability | L18 damage | L18 healing | L18 support | L18 durability |',
      '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|',
    );
    for (const side of ['light', 'dark'] as const)
      for (const el of TASTE_ELEMENTS) {
        const cells = [15, 18].flatMap((l) => {
          const g = tasteGain(el, side, l, targets);
          return [
            `${(100 * (g.damage / yard('damage', l, targets))).toFixed(0)}%`,
            `${(100 * (g.heal / yard('heal', l, targets))).toFixed(0)}%`,
            `${(100 * (g.support / yard('support', l, targets))).toFixed(0)}%`,
            `${(100 * g.loss).toFixed(1)}`,
          ];
        });
        out.push(`| ${el} | ${side} | ${cells.join(' | ')} |`);
      }
    out.push('');

    out.push(
      '### Equilibrium: what it adds, with its drain',
      '',
      'Per round averaged over the first three rounds (nova) and over the day (sustained, after the drain).',
      '',
      '| Build | L15 damage nova | L15 damage sustained | L15 healing nova | L15 healing sustained | L18 damage nova | L18 damage sustained | L18 healing nova | L18 healing sustained |',
      '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
    );
    for (const b of SPIRIT_BUILDS.filter((x): x is SpiritBuild => !!x)) {
      const cells = [15, 18].flatMap((l) => {
        const g = equilibriumGain(b, l, targets);
        return [g.damageNova, g.damageSustained, g.healNova, g.healSustained].map(f);
      });
      out.push(`| ${b.label} | ${cells.join(' | ')} |`);
    }
    out.push('');
  }
  out.push(
    '## Mastery nodes: what each adds',
    '',
    'Ratio points of the yardstick (damage / healing / support, sustained) that a node adds to the Dawn (Light route) or Dusk (Dark route) build, found by leaving it out. Only nodes that move something are listed. Nodes are coded by id in `spiritPlays.ts` (none has a numeric effect in the data); `SPIRIT.skipNodes` and `SPIRIT.nodeScale` price a change.',
    '',
  );
  for (const targets of [1, 3])
    for (const { build, route } of MASTERY_ROUTES) {
      out.push(
        `### ${build!.id}, ${targets === 1 ? 'one enemy' : 'three enemies'}`,
        '',
        '| Node | L11 | L15 | L18 |',
        '|---|---|---|---|',
      );
      for (const id of route.order.filter((x) => x.startsWith('element-'))) {
        const cells = [11, 15, 18].map((l) => nodeGain(build!, id, l, targets));
        if (cells.some((g) => g.some((x) => Math.abs(x) > 0.004)))
          out.push(
            `| ${id} | ${cells.map((g) => g.map((x) => x.toFixed(2)).join(' / ')).join(' | ')} |`,
          );
      }
      out.push('');
    }
  const bad = SPIRIT_BUILDS.filter((b): b is SpiritBuild => !!b).flatMap((b) =>
    spiritBuildIssues(b).map((i) => `${b.id}: ${i}`),
  );
  if (bad.length) out.push('## Build problems', '', ...bad.map((x) => `- ${x}`), '');
  return out.join('\n');
}
