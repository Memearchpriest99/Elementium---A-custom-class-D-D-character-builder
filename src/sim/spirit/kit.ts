import { type AnyAxis, type Play } from '../engine';
import { atLeast, hitDistribution, saveDamage } from '../math';
import {
  ENEMY_ATTACKS,
  HEAL_EFFICIENCY as EFF,
  cover,
  enemyHitChance,
  incoming,
  toHitBuff,
  type PCtx,
} from '../party';
import { Side, BaseElement, SpiritBuild, SPIRIT, picksAt, rankOf } from './rules';
import { disadvantage, disadvantageOnYou, damagePerHit } from '../primitives';
import { Per, Rider, Bolts, twice, plusFn, aspectValue, sumRiders, supportOf } from './helpers';
import { MIXES } from './mixes';

// -- the second taste (level 15) ------------------------------------------------------------------------------------

const tasteRider = (el: BaseElement, side: Side, R: number, bolts: Bolts): Per => {
  switch (el) {
    case 'earth':
      return side === 'light'
        ? { heal: (c) => (c.allies + 1) * (3 * R + c.mod) * EFF }
        : { damage: (c) => c.T * (3 * R + c.mod) };
    case 'fire':
      return { damage: (c) => bolts.anyHit * (2 * R + c.prof + R) };
    case 'metal':
      return {
        defense: (c) => incoming(c, c.selfAc) - incoming(c, c.selfAc + 2),
        damage: (c) => (1 - enemyHitChance(c, c.selfAc)) * (R + c.mod),
      };
    case 'water':
      return side === 'light'
        ? { heal: (c) => (c.allies + 1) * R * SPIRIT.waterTasteDie * EFF }
        : { damage: (c) => c.T * saveDamage(R * SPIRIT.waterTasteDie, c.pFail, true) };
    case 'wood':
      return { support: (c) => 0.2 * c.enemy.per };
    case 'air':
      return { damage: (c) => Math.min(2, c.T) * (R + c.prof) };
  }
};

// -- the Spirit's plays ---------------------------------------------------------------------------------------------

export interface TreeCtx {
  has: (id: string) => boolean;
}
export interface Kit {
  /** free every turn, on the same action as the bolts */
  riders: Rider;
  /** the Aspect alone, for the drain and the hybrid at-will pair */
  aspect: Rider;
  plays: Play[];
  /** what the mastery nodes add to every Elemental Ward */
  ward: Per;
  /** what Elemental Body adds, by axis (the Mantle and the Body nodes); one 5-chi play carries it */
  body: Per;
  /** a Blast that carries the mastery nodes' Blast riders, and the plain Blast it is measured against */
  blast: Play | null;
  blastPlain: Play | null;
}

export const none: Kit = {
  riders: {},
  aspect: {},
  plays: [],
  ward: {},
  body: {},
  blast: null,
  blastPlain: null,
};

export function spiritKit(
  b: SpiritBuild,
  level: number,
  bolts: Bolts,
  tree: TreeCtx | null = null,
  atWill = 0,
): Kit {
  if (level < 3) return none;
  const rL = rankOf(b, 'light', level),
    rD = rankOf(b, 'dark', level);
  const g = (level >= 15 ? 2 : level >= 10 ? 1 : 0) as 0 | 1 | 2;
  const picks = b.picks.slice(0, picksAt(level));
  const has = (side: Side, i: number) => picks[i] === side;
  const apex = level >= 15 ? b.turning : null;
  const N = (apexSide: boolean) => (apexSide && SPIRIT.apexEveryBolt ? bolts.hits : bolts.anyHit);
  const eclipse = apex === 'twilight';
  const RL = rL + (eclipse ? SPIRIT.eclipseRank : 0),
    RD = rD + (eclipse ? SPIRIT.eclipseRank : 0);
  const zenith = (c: PCtx) =>
    apex === 'dawn' && SPIRIT.zenithAll
      ? 1 + SPIRIT.zenithOthers * c.allies
      : eclipse
        ? 1 + SPIRIT.eclipseOthers * c.allies
        : 1;

  // Aspect: Dawn heals one creature (every creature on every hit from Zenith; a second for half as much with Clear Sight), Dusk burns (every bolt from Nadir; a second creature for half with Long Shadow)
  const dawn = (c: PCtx) =>
    aspectValue(RL) *
    N(apex === 'dawn') *
    (zenith(c) + (has('light', 1) && apex !== 'dawn' ? 0.5 : 0)) *
    EFF;
  const others = (c: PCtx) =>
    Math.max(
      has('dark', 1) && c.T >= 2 ? 0.5 : 0,
      apex === 'dusk'
        ? (c.T - 1) * SPIRIT.nadirSplash
        : eclipse
          ? (c.T - 1) * SPIRIT.eclipseOthers
          : 0,
    );
  const dusk = (c: PCtx) => aspectValue(RD) * N(apex === 'dusk') * (1 + others(c));
  const aspect: Rider = { heal: dawn, damage: dusk };
  const riders: Rider[] = [aspect];
  const plays: Play[] = [];

  // L3 picks
  if (has('light', 0)) {
    const benediction: Play = {
      name: 'Benediction',
      lane: 'bonus',
      from: 3,
      rounds: 1,
      per: { heal: (c) => (SPIRIT.benedictionDie + c.mod) * EFF },
    };
    plays.push(
      ...(SPIRIT.benedictionFreeFirst ? twice(benediction) : [{ ...benediction, chi: 1 }]),
    );
    // Grace (Bolt): one more chi gives an ally temporary hit points equal to Wisdom; it rides on the bolts action
    plays.push({
      name: 'Bolts and Grace',
      lane: 'action',
      from: 3,
      chi: 1,
      rounds: 1,
      per: { heal: (c) => dawn(c) + c.mod * EFF },
    });
  } else {
    const gaze: Play = {
      name: 'Withering Gaze',
      lane: 'bonus',
      from: 3,
      rounds: 1,
      per: {
        damage: (c) => c.pFail * SPIRIT.gazeDamageShare * (c.mod + c.prof),
        support: (c) => c.pFail * (c.enemy.per / ENEMY_ATTACKS) * (1 - c.enemy.hit),
      },
    };
    plays.push(...(SPIRIT.gazeFreeFirst ? twice(gaze) : [{ ...gaze, chi: 1 }]));
    // Hollow (Blast): one more chi frightens every creature that fails the save until the end of your next turn
    plays.push({
      name: 'Blast and Hollow',
      lane: 'action',
      from: 5,
      chi: 2,
      rounds: 1,
      per: { support: (c) => c.T * c.pFail * disadvantage(c) },
    });
  }

  // L14: a Mantle, only inside Elemental Body (5 chi, the fight); the Body play at the end carries it with the Body nodes of the tree
  const body: Per = {};
  const addBody = (axis: AnyAxis, f: (c: PCtx) => number) => {
    body[axis] = plusFn(body[axis], f);
  };
  if (level >= 14) {
    if (picks[2] === 'light')
      addBody(
        'heal',
        (c) => Math.min(SPIRIT.mantleAllies, c.allies) * SPIRIT.mantlePerRank * rL * EFF,
      );
    else addBody('damage', (c) => Math.min(c.T, SPIRIT.duskveilCap) * SPIRIT.duskveilPerRank * rD);
  }
  const ward: Per = {};
  const addWard = (axis: AnyAxis, f: (c: PCtx) => number) => {
    ward[axis] = plusFn(ward[axis], f);
  };

  // The mastery nodes the points reach (coded by id from their text; none of them has a numeric effect in the data)
  const blastExtra: { damage: ((c: PCtx) => number)[]; support: ((c: PCtx) => number)[] } = {
    damage: [],
    support: [],
  };
  let hasBlastNode = false;
  if (tree && level >= 5) {
    const h = tree.has;
    // every node's effect goes through its scale, so a trim can be priced without editing the data
    const sf = (id: string, f: (c: PCtx) => number) => (c: PCtx) =>
      (SPIRIT.nodeScale[id] ?? 1) * f(c);
    // a blinded creature: disadvantage on its attacks, advantage on attacks against it (one round)
    const blinded = (c: PCtx) => disadvantage(c) + c.allies * c.ally.dpr * c.advGain;
    // disadvantage on one attack roll of the creature, and of the creature's attacks on you
    const oneRoll = (c: PCtx) => (c.enemy.per / ENEMY_ATTACKS) * (1 - c.enemy.hit);
    const oneRollOnYou = (c: PCtx) => {
      const hh = enemyHitChance(c, c.selfAc);
      return (hh - hh * hh) * damagePerHit(c);
    };
    // damage that rides on the first bolt that hits, or an extra once-per-rest effect on a turn you also fire bolts
    const withBolts = (c: PCtx) => atWill + sumRiders(riders, 'damage')(c);

    // Light: the Boundary wedge and the sun
    if (h('element-light-sun-0')) {
      // Dazzling Volley: three or more bolts hit, and the creature must save or have disadvantage on its next attack roll
      const p3 =
        bolts.uses >= 3
          ? atLeast(hitDistribution(Array.from({ length: bolts.uses }, () => bolts.p)), 3)
          : 0;
      riders.push({
        dis: sf('element-light-sun-0', (c) => p3 * c.pFail * SPIRIT.dazzleRolls * oneRoll(c)),
      });
    }
    // Verdict: the first light bolt that hits a creature at or below half its hit points deals extra radiant damage
    if (h('element-light-sun-1'))
      riders.push({
        damage: sf(
          'element-light-sun-1',
          () => SPIRIT.verdictDamage * SPIRIT.verdictHalfShare * bolts.anyHit,
        ),
      });
    // Searing Mark: a creature a light bolt hits is marked, and the next few attack rolls against it have advantage
    if (h('element-ring-light-1')) {
      riders.push({
        adv: sf(
          'element-ring-light-1',
          (c) =>
            bolts.anyHit *
            Math.min(SPIRIT.markRolls, c.allies * c.ally.attacks) *
            c.ally.perAttack *
            c.advGain,
        ),
      });
    }
    // Shield of Dawn: a Ward against a creature within 30 feet gives it disadvantage on its next attack roll unless it saves
    if (h('element-ring-light-2')) {
      addWard(
        'support',
        sf('element-ring-light-2', (c) => c.pFail * SPIRIT.shieldRolls * oneRoll(c)),
      );
      addWard(
        'defense',
        sf('element-ring-light-2', (c) => c.pFail * SPIRIT.shieldRolls * oneRollOnYou(c)),
      );
    }
    // Blinding Burst: a Blast blinds the creatures that fail the save
    if (h('element-ring-light-3')) {
      hasBlastNode = true;
      blastExtra.support.push(
        sf(
          'element-ring-light-3',
          (c) => c.T * c.pFail * (SPIRIT.burstBlinds ? blinded(c) : oneRoll(c)),
        ),
      );
    }
    // Dawn's Aegis: a Ward gives allies within 15 feet temporary hit points equal to half your level
    if (h('element-light-sun-5')) {
      addWard(
        'heal',
        sf(
          'element-light-sun-5',
          (c) => SPIRIT.nearAllies * c.level * SPIRIT.aegisShare * EFF * SPIRIT.tempHpEfficiency,
        ),
      );
      addWard(
        'support',
        sf(
          'element-light-sun-5',
          (c) => SPIRIT.nearAllies * c.level * SPIRIT.aegisShare * SPIRIT.tempHpEfficiency,
        ),
      );
    }
    // Radiant Aura: in Elemental Body allies within 30 feet add 1d6 to attack rolls and saving throws
    if (h('element-light-sun-7') && level >= 14)
      addBody(
        'support',
        sf('element-light-sun-7', (c) => toHitBuff(c, SPIRIT.auraPb ? c.prof : SPIRIT.auraDie)),
      );
    // Dawn's Wrath: once per long rest, with Bending as an Action, every creature near you takes three times your level
    if (h('element-light-sun-2')) {
      plays.push({
        name: "Dawn's Wrath",
        lane: 'action',
        rounds: 1,
        pool: { id: 'wrath', per: 'long', n: () => 1 },
        per: {
          damage: (c) =>
            withBolts(c) +
            sf('element-light-sun-2', (cc) => cc.T * SPIRIT.wrathPerLevel * cc.level)(c),
        },
      });
    }
    // Sunburst: 5 chi, a Bonus Action, once per long rest: 8d6 radiant to a 30-foot burst and blinded for a minute (a save each turn)
    if (h('element-light-sun-3')) {
      plays.push({
        name: 'Sunburst',
        lane: 'bonus',
        chi: 5,
        rounds: 1,
        pool: { id: 'sunburst', per: 'long', n: () => 1 },
        per: {
          damage: sf(
            'element-light-sun-3',
            (c) => c.T * saveDamage(SPIRIT.sunburstDamage, c.pFail, true),
          ),
          support: sf('element-light-sun-3', (c) => c.T * cover(c.pFail, 3) * blinded(c)),
        },
      });
    }
    // Dark: the Boundary wedge and the crescent
    if (h('element-ring-dark-1'))
      riders.push({
        dis: sf('element-ring-dark-1', (c) => bolts.anyHit * SPIRIT.ranged * disadvantage(c)),
      }); // Gloom Bolts
    if (h('element-ring-dark-2'))
      addWard(
        'defense',
        sf('element-ring-dark-2', (c) => disadvantageOnYou(c)),
      ); // Veil Ward: heavily obscured to the attacker
    if (h('element-ring-dark-3')) {
      hasBlastNode = true;
      blastExtra.support.push(sf('element-ring-dark-3', (c) => c.T * c.pFail * disadvantage(c)));
    } // Nightfall: a Blast frightens
    if (h('element-dark-crescent-5'))
      addWard(
        'defense',
        sf(
          'element-dark-crescent-5',
          (c) => SPIRIT.dimShare * Math.min(c.T, 3) * disadvantageOnYou(c),
        ),
      ); // Shadow Ward: invisible in dim light
    if (h('element-dark-crescent-4')) {
      hasBlastNode = true;
      blastExtra.damage.push(sf('element-dark-crescent-4', (c) => c.T * c.pFail * c.level));
    } // Soul Harvest: a Blast adds the level in necrotic damage
    // Soul Siphon: once per turn a dark bolt that hits deals extra necrotic damage equal to your proficiency bonus, and you regain that many hit points
    if (h('element-dark-crescent-0')) {
      const siphon = (c: PCtx) => SPIRIT.siphonPb * c.prof * bolts.anyHit;
      riders.push({
        damage: sf('element-dark-crescent-0', siphon),
        heal: sf('element-dark-crescent-0', (c) => siphon(c) * EFF),
        defense: sf('element-dark-crescent-0', (c) => siphon(c) * EFF),
      });
    }
    // Gloom Volley: with Bending as an Action each creature a dark bolt hits has disadvantage on its next attack roll
    if (h('element-dark-crescent-1'))
      riders.push({ dis: sf('element-dark-crescent-1', (c) => bolts.anyHit * oneRoll(c)) });
    // Necrotic Decay: once per short rest, a dark bolt that hits deals extra necrotic damage (twice your level) and cuts the target's hit point maximum by the same amount
    if (h('element-dark-crescent-2')) {
      plays.push({
        name: 'Necrotic Decay',
        lane: 'action',
        rounds: 1,
        pool: { id: 'decay', per: 'short', n: () => 1 },
        per: {
          damage: (c) =>
            withBolts(c) +
            sf(
              'element-dark-crescent-2',
              (cc) => SPIRIT.decayPerLevel * cc.level * bolts.anyHit,
            )(c),
        },
      });
    }
    // Hollow Heart: in Elemental Body a creature dying within 30 feet gives you hit points equal to your level
    if (h('element-dark-crescent-8') && level >= 14) {
      addBody(
        'heal',
        sf('element-dark-crescent-8', (c) => (c.level * EFF) / 3),
      );
      addBody(
        'defense',
        sf('element-dark-crescent-8', (c) => (c.level * EFF) / 3),
      );
    }
    // Eclipse: 5 chi, a Bonus Action, once per long rest: a minute of darkness in 60 feet, 6d8 at the start of each enemy turn, blinded unless it saves
    if (h('element-dark-crescent-3')) {
      plays.push({
        name: 'Eclipse',
        lane: 'bonus',
        chi: 5,
        rounds: 3,
        pool: { id: 'eclipse', per: 'long', n: () => 1 },
        per: {
          damage: sf('element-dark-crescent-3', (c) => c.T * SPIRIT.eclipseDamage),
          support: sf('element-dark-crescent-3', (c) => c.T * c.pFail * blinded(c)),
        },
      });
    }
  }

  // L7: the Dip
  const mix = b.mix ? MIXES[b.mix] : undefined;
  if (mix && level >= 7) {
    const out = mix.build({
      b,
      level,
      bolts,
      R: mix.side === 'light' ? rL : rD,
      g,
      ward,
      dis: sumRiders(riders, 'dis'),
    });
    plays.push(...(out.plays ?? []));
    if (out.rider) riders.push(out.rider);
  }

  // L15: the second taste, once per long rest, no chi
  if (b.taste && level >= 15) {
    const side = b.tasteSide ?? (b.turning === 'dusk' ? 'dark' : 'light');
    plays.push({
      name: `Taste of ${b.taste}`,
      lane: 'bonus',
      from: 15,
      rounds: 1,
      pool: { id: 'taste', per: 'short', n: () => 1 },
      per: tasteRider(b.taste, side, side === 'light' ? rL : rD, bolts),
    });
  }

  // L15: Equilibrium, 5 chi, once per long rest: both riders every turn for three rounds at Rank +2 (+3 for Twilight)
  if (level >= 15 && !b.noEquilibrium) {
    const bonus = b.turning === 'twilight' ? 3 : 2;
    plays.push({
      name: 'Equilibrium',
      lane: 'bonus',
      from: 15,
      chi: 5,
      rounds: 3,
      pool: { id: 'equilibrium', per: 'long', n: () => 1 },
      per: {
        damage: (c) =>
          (aspectValue(rD + bonus) - aspectValue(rD)) * N(apex === 'dusk') * (1 + others(c)),
        heal: (c) =>
          (aspectValue(rL + bonus) - aspectValue(rL)) *
          N(apex === 'dawn') *
          (zenith(c) + (has('light', 1) && apex !== 'dawn' ? 0.5 : 0)) *
          EFF,
      },
    });
  }

  // Elemental Body: one 5-chi play carries the Mantle and the Body nodes
  if (Object.keys(body).length > 0) {
    plays.push({
      name: 'Elemental Body',
      lane: 'bonus',
      from: 14,
      chi: 5,
      rounds: 3,
      pool: { id: 'body', per: 'encounter', n: () => 1 },
      per: body,
    });
  }
  // a Blast that carries the nodes' Blast riders (1 chi, an Action), and the plain Blast it is measured against
  let blast: Play | null = null,
    blastPlain: Play | null = null;
  if (hasBlastNode || blastExtra.damage.length > 0) {
    const base = (c: PCtx) => c.T * saveDamage(7, c.pFail, true);
    blastPlain = {
      name: 'Blast',
      lane: 'action',
      chi: 1,
      from: 5,
      rounds: 1,
      per: { damage: base },
    };
    blast = {
      name: 'Blast (mastery riders)',
      lane: 'action',
      chi: 1,
      from: 5,
      rounds: 1,
      per: {
        damage: (c) => base(c) + blastExtra.damage.reduce((a, f) => a + f(c), 0),
        support: (c) => blastExtra.support.reduce((a, f) => a + f(c), 0),
      },
    };
  }

  return {
    riders: {
      damage: sumRiders(riders, 'damage'),
      heal: sumRiders(riders, 'heal'),
      support: supportOf(riders),
      defense: sumRiders(riders, 'defense'),
    },
    aspect,
    plays,
    ward,
    body,
    blast,
    blastPlain,
  };
}
