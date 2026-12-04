import { conMod } from '../durability';
import { HEAL_EFFICIENCY as EFF, FRONT_SHARE, hitsTaken, toHitBuff, type PCtx } from '../party';
import {
  damagePerHit,
  disadvantage,
  disadvantageOnYou,
  hitOnYouChance,
  wardSupport,
  wardOf,
  damagePerAttack,
} from '../primitives';
import { F, V, T3, add, e, scale, sup, wardAdd, wardAddS } from './helpers';
import { WEAVER, type WEl } from './rules';

/** A card line that is only a small rider on the Blast: value on the creatures that fail the save. */
export interface Card {
  id: string;
  name: string;
  vessel: WEl;
  payload: WEl;
  role: string;
  bolt: F;
  twBolt: F;
  twBlast: F;
  twWard: F;
  /** The Bolt effect as it rides on a Blast (default: the Bolt line). */
  blastBolt?: F;
}
export const card = (
  vessel: WEl,
  payload: WEl,
  name: string,
  role: string,
  bolt: F,
  twBolt: F,
  twBlast: F,
  twWard: F,
  blastBolt?: F,
): Card => ({
  id: `${vessel}>${payload}`,
  name,
  vessel,
  payload,
  role,
  bolt,
  twBolt,
  twBlast,
  twWard,
  blastBolt,
});
/** Rust: the target's weapon attacks deal `red` less damage per hit (a share of the enemy's damage comes from weapons). */
export const rustCut = (c: PCtx, red: number): V => {
  const v = (WEAVER.weaponShare * e(c) * Math.min(red, damagePerHit(c))) / damagePerHit(c);
  return { support: v, defense: v * FRONT_SHARE };
};

export const MIX_LIST: Card[] = [
  // Earth + Metal
  card(
    'earth',
    'metal',
    'Magnetism',
    'control',
    ({ c }) => sup(0.8 * toHitBuff(c, 1)),
    ({ c }) => sup(0.04 * e(c)),
    ({ c }) => ({ damage: T3(c) * WEAVER.armored * 0.25 * 3.5 }),
    ({ c }) => wardAdd(c, WEAVER.metalWeapon * c.prof),
  ),
  card(
    'metal',
    'earth',
    'Shielding',
    'defense',
    ({ c }) => {
      const v = hitOnYouChance(c) * Math.min(c.mod, damagePerHit(c));
      return { support: v, defense: v };
    },
    ({ c }) => {
      const v = Math.min(2, hitsTaken(c, c.selfAc)) * Math.min(c.mod, damagePerHit(c));
      return { support: v, defense: v };
    },
    ({ c }) => sup(c.allies * hitOnYouChance(c) * Math.min(c.mod, damagePerHit(c)) * 0.5),
    ({ c }) => {
      const v = hitOnYouChance(c) * Math.min(c.mod, damagePerHit(c));
      return { support: v, defense: v };
    },
  ),
  // Earth + Wood
  card(
    'earth',
    'wood',
    'Roots',
    'control',
    ({ c }) => sup(0.06 * e(c)),
    ({ c }) => sup(0.05 * e(c)),
    ({ c }) => sup(T3(c) * c.pFail * 0.2 * e(c)),
    ({ c }) => ({
      support: 0.35 * damagePerHit(c) * 0.5,
      defense: hitOnYouChance(c) * 0.35 * damagePerHit(c) * 0.5,
    }),
  ),
  card(
    'wood',
    'earth',
    'Control',
    'control',
    ({ c }) => sup(0.05 * e(c)),
    ({ c }) => sup(0.07 * e(c)),
    ({ c }) => sup(T3(c) * c.pFail * 0.1 * e(c)),
    ({ c }) => ({
      support: 0.15 * damagePerHit(c),
      defense: hitOnYouChance(c) * 0.15 * damagePerHit(c),
    }),
  ),
  // Earth + Water
  card(
    'earth',
    'water',
    'Mud',
    'control',
    ({ c }) => sup(0.03 * e(c)),
    ({ c }) => sup(0.09 * e(c)),
    ({ c }) => sup(T3(c) * c.pFail * disadvantage(c) * WEAVER.ranged * 0.5),
    ({ c }) => wardAdd(c, 0.25 * c.prof),
  ),
  card(
    'water',
    'earth',
    'Growth',
    'support',
    ({ c }) => sup(0.08 * c.ally.dpr),
    ({ c }) => ({ support: 0.03 * e(c) + 0.5 * (c.prof + c.mod), defense: 0.5 * (c.prof + c.mod) }),
    ({ c }) => sup(c.allies * 0.08 * c.ally.dpr),
    ({ c }) => sup(0.05 * e(c)),
  ),
  // Earth + Fire
  card(
    'earth',
    'fire',
    'Magma/Lava',
    'damage',
    ({ c }) => sup(0.03 * e(c)),
    ({ c }) => ({ damage: 0.8 * c.prof }),
    ({ c }) => ({ damage: T3(c) * 0.8 * c.prof }),
    ({ c }) => ({ damage: Math.min(c.T, 2) * 0.5 * c.prof * 0.7 }),
  ),
  card(
    'fire',
    'earth',
    'Meteor',
    'damage',
    ({ c }) => sup(0.03 * e(c)),
    ({ c }) => ({ damage: c.pFail * c.prof * Math.min(c.T, 2) }),
    ({ c }) => sup(0.03 * e(c)),
    ({ c }) => ({ damage: c.prof * (c.T > 1 ? 0.8 : 0.5) }),
  ),
  // Air + Metal
  card(
    'air',
    'metal',
    'Acoustics',
    'utility and support',
    ({ c }) => sup(0.05 * e(c)),
    ({ c }) => ({ damage: 0.7 * c.prof * Math.min(1, 0.4 + 0.3 * (c.T - 1)) }),
    ({ c }) => ({ damage: T3(c) * 0.8 }),
    ({ c }) => add(wardAdd(c, c.prof), sup(0.02 * e(c))),
  ),
  card(
    'metal',
    'air',
    'Antimagic',
    'defense',
    ({ c }) => sup(0.05 * e(c)),
    ({ c }) => sup(0.05 * e(c)),
    ({ c }) => sup(T3(c) * c.pFail * 0.02 * e(c)),
    ({ c }) => wardAdd(c, (1 + WEAVER.spell) * c.prof),
  ),
  // Air + Wood
  card(
    'air',
    'wood',
    'Luck',
    'support',
    ({ c }) => sup(0.07 * e(c)),
    ({ c }) => sup(c.ally.perAttack * 0.2),
    ({ c }) => sup(T3(c) * c.pFail * 0.05 * e(c)),
    ({ c }) => wardAdd(c, c.prof + 0.1 * c.prof),
  ),
  card(
    'wood',
    'air',
    'Time',
    'control',
    ({ c }) => sup(0.02 * e(c)),
    ({ c }) => sup(0.1 * e(c)),
    ({ c }) => sup(T3(c) * c.pFail * 0.15 * e(c)),
    ({ c }) => ({
      support: 0.15 * wardSupport(c),
      defense: 0.15 * hitOnYouChance(c) * Math.min(wardOf(c), damagePerAttack(c)),
    }),
  ),
  // Air + Water
  card(
    'air',
    'water',
    'Mist',
    'defense',
    ({ c }) => ({
      defense: WEAVER.ranged * 0.6 * disadvantageOnYou(c),
      support: WEAVER.ranged * 0.6 * disadvantageOnYou(c),
    }),
    ({ c }) => ({
      defense: WEAVER.ranged * disadvantageOnYou(c) + 0.04 * e(c),
      support: WEAVER.ranged * disadvantageOnYou(c) + 0.04 * e(c),
    }),
    ({ c }) => ({
      defense: WEAVER.ranged * disadvantageOnYou(c),
      support: WEAVER.ranged * disadvantageOnYou(c),
    }),
    ({ c }) =>
      add({
        defense: WEAVER.ranged * disadvantageOnYou(c),
        support: WEAVER.ranged * disadvantageOnYou(c),
      }),
  ),
  card(
    'water',
    'air',
    'Illusion',
    'utility',
    ({ c }) => sup(0.02 * e(c)),
    ({ c }) => sup(0.3 * damagePerHit(c) * 0.5),
    ({ c }) => sup(T3(c) * c.pFail * 0.1 * e(c)),
    ({ c }) => add(wardAdd(c, c.prof), { defense: 0.15 * disadvantageOnYou(c) }),
  ),
  // Air + Fire
  card(
    'air',
    'fire',
    'Friction',
    'damage',
    ({ c }) => sup(0.02 * e(c)),
    ({ c }) => ({ damage: 0.4 * (c.prof + c.mod) }),
    ({ c }) => ({ damage: T3(c) * c.pFail * 0.4 * c.prof }),
    ({ c, w }) => add(wardAdd(c, c.prof), { damage: (w / 3) * c.advGain }),
  ),
  card(
    'fire',
    'air',
    'Enchantment',
    'control',
    ({ c }) => sup(0.02 * e(c)),
    ({ c }) => ({ support: 0.12 * e(c), defense: 0.12 * e(c) * FRONT_SHARE }),
    ({ c }) => sup(T3(c) * c.pFail * 0.2 * e(c)),
    ({ c }) =>
      add(wardAdd(c, c.prof), {
        support: c.pFail * e(c) * c.enemy.hit * 0.25,
        defense: c.pFail * e(c) * c.enemy.hit * 0.25 * FRONT_SHARE,
      }),
  ),
  // Metal + Water
  card(
    'metal',
    'water',
    'Rust',
    'control',
    ({ c }) => rustCut(c, c.prof),
    ({ c }) => {
      // the reduction grows from PB to one and a half PB and lasts a minute; the -1 penalty to weapon attack rolls is a fifth of what disadvantage is worth
      return add(
        scale(add(rustCut(c, Math.floor(1.5 * c.prof)), scale(rustCut(c, c.prof), -1)), 1.2),
        { support: 0.04 * e(c), defense: 0.04 * e(c) * FRONT_SHARE },
      );
    },
    ({ c }) => sup(T3(c) * c.pFail * 0.05 * e(c)),
    ({ c }) => add(wardAdd(c, c.prof), sup(0.05 * e(c))),
  ),
  card(
    'water',
    'metal',
    'Acid',
    'damage',
    ({ w }) => ({ damage: w * 0.03 }),
    ({ c }) => ({ damage: c.prof }),
    ({ c }) => sup(0.03 * e(c)),
    ({ c }) => add(wardAdd(c, c.prof), { defense: WEAVER.natural * 0.5 * disadvantageOnYou(c) }),
  ),
  // Metal + Fire
  // Shrapnel: a hit gives the next bolt of the Action advantage (a chain; it means nothing on a Blast, so `blastBolt` is empty)
  card(
    'metal',
    'fire',
    'Shrapnel',
    'damage and support',
    ({ k, w }) => ({
      damage: (0.5 * w * (k.uses - 1) * k.p * (1 - k.p)) / k.uses / Math.max(k.anyHit, 1e-9),
    }),
    ({ c, k }) => ({ damage: (k.uses - 1) * k.p * Math.max(1, Math.floor(c.prof / 2)) }),
    ({ c }) => ({ damage: T3(c) * c.pFail * 0.8 * Math.max(1, Math.floor(c.prof / 2)) }),
    ({ c }) => add(wardAdd(c, c.prof), sup(c.ally.perAttack * c.advGain)),
    () => ({}),
  ),
  card(
    'fire',
    'metal',
    'Explosion',
    'damage',
    ({ c }) => sup(0.01 * e(c)),
    ({ c }) => ({
      damage:
        WEAVER.confined * c.prof + (1 - WEAVER.confined) * Math.max(1, Math.floor(c.prof / 2)),
    }),
    ({ c }) => sup(T3(c) * c.pFail * 0.08 * e(c)),
    ({ c }) => add(wardAdd(c, c.prof), sup(0.06 * e(c))),
  ),
  // Wood + Water
  card(
    'wood',
    'water',
    'Sap',
    'support',
    ({ c }) => sup(0.01 * e(c)),
    ({ c }) => ({ support: 0.08 * e(c), heal: c.prof * EFF }),
    ({ c }) => sup(T3(c) * c.pFail * 0.17 * e(c)),
    ({ c }) => add(wardAdd(c, c.prof), { support: wardAddS(c, c.prof) }),
  ),
  card(
    'water',
    'wood',
    'Life',
    'healing',
    ({ c }) => ({ heal: WEAVER.hitDieShare * (4.5 + conMod(c.level)) * EFF }),
    ({ c }) => ({ heal: WEAVER.hitDieShare * c.mod * EFF }),
    ({ c }) => ({ heal: c.allies * WEAVER.hitDieShare * (4.5 + conMod(c.level)) * EFF }),
    ({ c }) =>
      add(wardAdd(c, c.prof), { heal: WEAVER.hitDieShare * (4.5 + conMod(c.level)) * EFF }),
  ),
  // Wood + Fire
  card(
    'wood',
    'fire',
    'Charcoal',
    'damage and support',
    ({ c }) => sup(0.05 * e(c)),
    ({ c }) => ({ damage: Math.max(1, Math.floor(c.prof / 2)) }),
    ({ c }) => ({ damage: T3(c) * Math.max(1, Math.floor(c.prof / 2)) * 0.7 }),
    ({ c }) => add(wardAdd(c, c.prof), sup(0.05 * e(c))),
  ),
  card(
    'fire',
    'wood',
    'Smoke',
    'control and defense',
    ({ c }) => ({ defense: 0.3 * disadvantageOnYou(c), support: 0.3 * disadvantageOnYou(c) }),
    ({ c }) => sup(0.25 * disadvantage(c)),
    ({ c }) => sup(0.12 * e(c)),
    ({ c }) => add(wardAdd(c, c.prof), { defense: 0.2 * disadvantageOnYou(c) }),
  ),
];
export const MIXES: Record<string, Card> = Object.fromEntries(MIX_LIST.map((m) => [m.id, m]));
export const mixOf = (vessel: WEl, payload: WEl) => MIXES[`${vessel}>${payload}`];
