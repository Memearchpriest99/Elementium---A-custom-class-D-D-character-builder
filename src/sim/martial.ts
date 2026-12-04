import { attackDamage } from './math';
import {
  DAY_ROUNDS,
  ROUNDS_PER_WINDOW,
  WINDOWS,
  itemBonus,
  mainModAt,
  profAt,
  targetAt,
  type ClassModel,
} from './scenario';

/**
 * Fighter (Champion), greatsword with Great Weapon Fighting, Strength main. No feats; magic items only through the `items` sensitivity.
 * Attack action: 1 attack, 2 at level 5, 3 at level 11. Action Surge (short rest, 2 uses from level 17, once per turn)
 * gives a second Attack action. Champion crits on 19-20 from level 3 and 18-20 from level 15.
 */
const GWF_2D6 = 7.333; // 2d6 rerolling 1s and 2s once
export const fighter: ClassModel = (s) => {
  const { level } = s;
  const { ac } = targetAt(level, s.acOffset);
  const mod = mainModAt(level),
    item = itemBonus(s);
  const attacks = level >= 11 ? 3 : level >= 5 ? 2 : 1;
  const crit = level >= 15 ? 18 : level >= 3 ? 19 : 20;
  const perAttack = attackDamage(
    { dice: GWF_2D6, flat: mod + item },
    profAt(level) + mod + item,
    ac,
    crit,
  );
  const action = attacks * perAttack;
  const surgeUses = level >= 17 ? 2 : 1;
  return {
    burst: 2 * action,
    nova: (2 * action + action + action) / 3,
    sustained: action * (1 + (WINDOWS * surgeUses) / DAY_ROUNDS),
    atWill: action,
  };
};

/**
 * Monk (Way of the Open Hand), Dexterity main, unarmed strikes. Martial Arts die d4/d6/d8/d10 at levels 1/5/11/17.
 * Attack action: 1 attack, 2 at level 5. The Martial Arts bonus-action strike is free; Flurry of Blows (1 ki) makes two
 * strikes instead. Ki = monk level, back on a short rest, and every point is spent on Flurry (an upper bound: real
 * monks also buy Stunning Strike and Step of the Wind).
 */
export const monk: ClassModel = (s) => {
  const { level } = s;
  const { ac } = targetAt(level, s.acOffset);
  const mod = mainModAt(level),
    item = itemBonus(s);
  const die = level >= 17 ? 5.5 : level >= 11 ? 4.5 : level >= 5 ? 3.5 : 2.5;
  const strike = attackDamage({ dice: die, flat: mod + item }, profAt(level) + mod + item, ac);
  const attackAction = (level >= 5 ? 2 : 1) * strike;
  const atWill = attackAction + strike;
  const ki = level;
  return {
    burst: atWill + strike,
    nova: atWill + strike * Math.min(1, ki / 3),
    sustained: atWill + strike * Math.min(1, ki / ROUNDS_PER_WINDOW),
    atWill,
  };
};
