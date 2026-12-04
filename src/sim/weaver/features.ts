import { atLeast } from '../math';
import { HEAL_EFFICIENCY as EFF, FRONT_SHARE, type PCtx } from '../party';
import { F, V, Bolts, add, e, sup, wardAdd } from './helpers';
import { WEAVER, type FeatureId, type Role, type WEl, type WeaverBuild } from './rules'; // circular with rules.ts: see there

/** The pure element's additional effect on a Bolt. */
export const pureBolt =
  (el: WEl): F =>
  ({ c }) =>
    el === 'wood'
      ? { defense: WEAVER.woodTemp * c.prof, heal: WEAVER.woodTemp * c.prof * EFF }
      : sup(WEAVER.pureEffect * e(c));

// -- Deepening ------------------------------------------------------------------------------------------------------

/** Offense: once per turn, extra damage when the bolt hits and the trigger is met (Air needs a second hit). */
export const offenseValue = (el: WEl, c: PCtx, k: Bolts): number => {
  const dmg = Math.max(1, Math.floor(c.prof * WEAVER.offenseHalfPb));
  const p = el === 'air' ? atLeast(k.dist, 2) : k.anyHit;
  return dmg * p * WEAVER.trigger[el];
};
/** Defense: extra Ward reduction (half PB) plus the small rider each carries. */
export const defenseValue = (el: WEl, c: PCtx): V => {
  const pts = Math.max(1, Math.floor(c.prof * WEAVER.defenseHalfPb));
  const base = wardAdd(c, pts);
  if (el === 'metal') return add(base, { defense: 0.05 * FRONT_SHARE * c.enemy.total, support: 0 }); // +1 AC until the next turn
  if (el === 'water')
    return add(base, {
      heal: Math.max(1, Math.floor(c.prof / 2)) * EFF,
      defense: Math.max(1, Math.floor(c.prof / 2)) * EFF,
    });
  return base;
};

export const FEATURES: { id: FeatureId; el: WEl; role: Role; name: string }[] = [
  { id: 'earth-off', el: 'earth', role: 'off', name: 'Fault Line' },
  { id: 'earth-def', el: 'earth', role: 'def', name: 'Stoneheart' },
  { id: 'earth-util', el: 'earth', role: 'util', name: 'Quarrymaster' },
  { id: 'air-off', el: 'air', role: 'off', name: 'Crosswind' },
  { id: 'air-def', el: 'air', role: 'def', name: 'Featherstep' },
  { id: 'air-util', el: 'air', role: 'util', name: 'Skybound' },
  { id: 'metal-off', el: 'metal', role: 'off', name: 'Edgewise' },
  { id: 'metal-def', el: 'metal', role: 'def', name: 'Plated' },
  { id: 'metal-util', el: 'metal', role: 'util', name: 'Smithcraft' },
  { id: 'water-off', el: 'water', role: 'off', name: 'Undertow' },
  { id: 'water-def', el: 'water', role: 'def', name: 'Ebb and Flow' },
  { id: 'water-util', el: 'water', role: 'util', name: 'Wellspring Hands' },
  { id: 'wood-off', el: 'wood', role: 'off', name: 'Packbond' },
  { id: 'wood-def', el: 'wood', role: 'def', name: 'Heartwood Skin' },
  { id: 'wood-util', el: 'wood', role: 'util', name: 'Green Thumb' },
  { id: 'fire-off', el: 'fire', role: 'off', name: 'Close Burn' },
  { id: 'fire-def', el: 'fire', role: 'def', name: 'Cinder Cloak' },
  { id: 'fire-util', el: 'fire', role: 'util', name: 'Hearth-Keeper' },
];
export const featuresAt = (b: WeaverBuild, level: number): FeatureId[] =>
  (b.deepening ?? []).slice(0, level >= 14 ? 3 : level >= 7 ? 2 : 0);
