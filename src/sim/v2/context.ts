import { attackOdds, failChance } from '../math';
import { enemyHitChance, hitsTaken, incoming, partyCtx, type PCtx } from '../party';
import { DAY, DAY_ROUNDS, WINDOWS, itemBonus, mainModAt, profAt, type Scenario } from '../scenario';
import { conMod } from '../durability';
import { at, type Build } from './spec';
import type { Vars } from './expr';

/**
 * The expression context: every number a `per` expression, a pool size or a spell override can read.
 * `VARIABLES` is the documented list (docs/sim-v2.md "Variables"; a test keeps the doc and this list in step).
 */
export const VARIABLES: Record<string, string> = {
  // character
  level: 'class level (2, 5, 8, 11, 15 or 18 when scored)',
  prof: 'proficiency bonus',
  mod: 'main ability modifier (16 at level 1, +2 at 4 and 8: +3/+4/+5)',
  castMod:
    'spellcasting ability modifier: `mod` when it is the main ability, otherwise 2 (a secondary 14)',
  conMod: 'Constitution modifier (+2, +3 at 12, +4 at 16)',
  dc: 'save DC of the spellcasting ability (or the secondary ability for a non-caster): 8 + prof + castMod',
  atk: 'spell attack bonus: prof + castMod',
  hp: 'hit points: hit die at level 1, average per level after, plus Con and `hpPerLevel`',
  selfAc: 'armor class from the chassis',
  speed: 'walking speed in feet from the chassis',
  slotLevel:
    'level of the slot a spell or slot feature is cast with (0 for features without a slot)',
  cantrips: 'cantrips known',
  maxSlot: 'highest spell slot level (0 for no slots)',
  // the target
  pFail: 'chance the benchmark enemy fails a save against `dc`',
  tgtAc: 'benchmark enemy armor class at this level (plus the scenario AC offset)',
  tgtSave: 'benchmark enemy save bonus (prof + 2)',
  T: 'enemies an area effect can reach (1 or 3)',
  spHit: 'chance a spell attack hits the benchmark target (a natural 20 always hits)',
  spCrit: 'chance a spell attack is a critical hit',
  // enemy damage (the front line takes half of it)
  enemyDpr:
    'damage per round of one enemy if every attack hits (DMG by CR; 0.6 of it each when T = 3)',
  enemyTotal: 'damage per round of all enemies if every attack hits: enemyDpr x T',
  enemyHit: 'chance an enemy attack hits `selfAc`',
  enemyAtk: 'enemy attack bonus',
  enemyDc: 'enemy save DC',
  enemyHp: 'hit points of one enemy',
  enemyAttacks: 'attack rolls an enemy makes per round (2)',
  incoming:
    'damage per round the character takes at `selfAc` before any mitigation (half the enemy total, the front-line share)',
  hitsTaken: 'enemy hits per round on the character',
  acValue: 'damage per round avoided by +1 AC (0.05 x the front-line share of enemyTotal)',
  acCut:
    'share of the damage taken avoided by +1 AC (0.05 / enemyHit): the unit of a feature `cut` that is an AC bonus',
  saveShare: 'share of the damage taken that comes from saving-throw effects (0.25)',
  saveFail:
    'chance the character fails a save without proficiency or bonus against an enemy effect (0.55)',
  // the party
  allies: 'allies (3)',
  allyDpr: 'damage per round of one Fighter-damage ally (what a buff multiplies)',
  allyAttacks: 'attacks per round of that ally (1, 2, 3)',
  allyHit: 'its chance to hit',
  allyPerAttack: 'allyDpr / allyAttacks',
  advGain: 'fraction of extra damage an ally deals with advantage',
  // weapon (0 when the chassis has none)
  attacks: 'attacks per Attack action',
  weaponDie: 'average dice damage of one hit',
  weaponMod: 'ability modifier of the weapon: chassis `weapon.mod`, else the main modifier `mod`',
  weaponFlat: 'flat damage of one hit: `weaponMod` + chassis `weapon.flat`',
  hit: 'chance one weapon attack hits the benchmark target',
  crit: 'chance of a critical hit',
  hitAdv: 'chance to hit with advantage',
  critAdv: 'critical chance with advantage',
  strike: 'expected damage of one weapon attack (dice double on a crit)',
  strikeAdv: 'the same with advantage',
  action: 'expected damage of a full Attack action: attacks x strike',
  // day
  fightRounds: 'rounds of a fight (3)',
  dayRounds: 'rounds of the day (18)',
  encounters: 'encounters of the day (6)',
  windows: 'short-rest windows of the day (3)',
  // rubric constants (mobility and utility points)
  skill: 'rubric: a skill proficiency = 1',
  expertise: 'rubric: expertise on a skill = 1 more',
  tool: 'rubric: a tool proficiency = 0.5',
  language: 'rubric: a language = 0.25',
  ritual: 'rubric: ritual casting = 3',
  utilCantrip: 'rubric: a utility cantrip = 0.5',
  utilSpell: 'rubric: a utility spell known at its level = 1',
  explore:
    'rubric: one exploration feature (darkvision, senses, stealth, detection, travel) = 1 to 3; this constant is 1',
  social: 'rubric: one social or knowledge feature = 1 to 3; this constant is 1',
  craft: 'rubric: crafting or a companion = 1 to 3; this constant is 1',
  fly60:
    'rubric: a fly speed of 60 ft = 6 (also: 1 point per 10 ft of extra effective speed per round)',
  ignore: 'rubric: ignoring difficult terrain or opportunity attacks = 1 each',
  teleport30: 'rubric: a 30 ft teleport once a fight = 3 (feet x uses per fight / 10)',
};

export interface Body {
  mod: number;
  /** ability modifier of the weapon (attack and damage), `mod` when the weapon uses the main ability */
  weaponMod: number;
  castMod: number;
  ac: number;
  hp: number;
  speed: number;
  cantrips: number;
  maxSlot: number;
  /** Constitution modifier when the build overrides the standard one */
  con?: number;
}

export interface Ctx {
  c: PCtx;
  vars: Vars;
}

export interface CtxInput {
  scenario: Scenario;
  body: Body;
  /** weapon pieces, already resolved at this level (zeros when none) */
  weapon?: { attacks: number; die: number; flat: number; atk: number; critMin: number };
}

/** Share of the damage taken that comes from saving-throw effects, and the chance of failing such a save without any bonus. */
export const SAVE_SHARE = 0.25;
export const SAVE_FAIL = 0.55;

/** The levels the benchmark tables (`party.ts`: enemy by CR, monster AC) are written for. */
const ANCHORS = [2, 5, 8, 11, 15, 18];

/**
 * `partyCtx` for any level 1-20. The benchmark tables exist only at the scored levels, so in between (a real character
 * at level 7) the enemy, target and ally figures are interpolated linearly between the neighbouring scored levels and
 * clamped to 2..18 outside; proficiency, DC and save chance are recomputed for the real level. At a scored level this
 * is exactly `partyCtx` (every authored build is unchanged).
 */
function partyCtxAny(s: Scenario, mod: number): PCtx {
  if (ANCHORS.includes(s.level)) return partyCtx(s, mod);
  const lv = Math.min(18, Math.max(2, s.level));
  const lo = [...ANCHORS].reverse().find((a) => a <= lv)!;
  const hi = ANCHORS.find((a) => a >= lv)!;
  const a = partyCtx({ ...s, level: lo }, mod);
  const b = partyCtx({ ...s, level: hi }, mod);
  const t = hi === lo ? 0 : (lv - lo) / (hi - lo);
  const L = (x: number, y: number) => x + (y - x) * t;
  const prof = profAt(s.level);
  const dc = 8 + prof + mod + itemBonus(s);
  const tgt = { ac: L(a.tgt.ac, b.tgt.ac), saveBonus: prof + 2 };
  const per = L(a.enemy.per, b.enemy.per);
  return {
    ...a,
    level: s.level,
    prof,
    mod,
    dc,
    atk: prof + mod + itemBonus(s),
    tgt,
    pFail: failChance(dc, tgt.saveBonus),
    enemy: {
      per,
      total: per * s.targets,
      hit: L(a.enemy.hit, b.enemy.hit),
      hp: L(a.enemy.hp, b.enemy.hp),
      dc: L(a.enemy.dc, b.enemy.dc),
      atk: L(a.enemy.atk, b.enemy.atk),
    },
    ally: {
      dpr: L(a.ally.dpr, b.ally.dpr),
      attacks: Math.round(L(a.ally.attacks, b.ally.attacks)),
      hit: L(a.ally.hit, b.ally.hit),
      perAttack: L(a.ally.perAttack, b.ally.perAttack),
    },
    advGain: L(a.advGain, b.advGain),
  };
}

export function makeContext({ scenario: s, body, weapon }: CtxInput): Ctx {
  const { level } = s;
  const c: PCtx = { ...partyCtxAny(s, body.castMod), selfAc: body.ac };
  const w = weapon ?? { attacks: 0, die: 0, flat: 0, atk: 0, critMin: 20 };
  const atkBonus = profAt(level) + w.atk;
  const odds = attackOdds(atkBonus, c.tgt.ac, w.critMin);
  const oddsAdv = attackOdds(atkBonus, c.tgt.ac, w.critMin, true);
  const strike = w.attacks > 0 ? odds.pHit * (w.die + w.flat) + odds.pCrit * w.die : 0;
  const strikeAdv = w.attacks > 0 ? oddsAdv.pHit * (w.die + w.flat) + oddsAdv.pCrit * w.die : 0;
  const sp = attackOdds(c.atk, c.tgt.ac);
  const inc = incoming(c, body.ac);
  const vars: Vars = {
    level,
    prof: c.prof,
    mod: body.mod,
    castMod: body.castMod,
    weaponMod: body.weaponMod,
    conMod: body.con ?? conMod(level),
    dc: c.dc,
    atk: c.atk,
    hp: body.hp,
    selfAc: body.ac,
    speed: body.speed,
    slotLevel: 0,
    cantrips: body.cantrips,
    maxSlot: body.maxSlot,
    pFail: c.pFail,
    tgtAc: c.tgt.ac,
    tgtSave: c.tgt.saveBonus,
    T: c.T,
    spHit: sp.pHit,
    spCrit: sp.pCrit,
    enemyDpr: c.enemy.per,
    enemyTotal: c.enemy.total,
    enemyHit: enemyHitChance(c, body.ac),
    enemyAtk: c.enemy.atk,
    enemyDc: c.enemy.dc,
    enemyHp: c.enemy.hp,
    enemyAttacks: 2,
    incoming: inc,
    hitsTaken: hitsTaken(c, body.ac),
    acValue: 0.05 * 0.5 * c.enemy.total,
    acCut: 0.05 / Math.max(enemyHitChance(c, body.ac), 0.05),
    saveShare: SAVE_SHARE,
    saveFail: SAVE_FAIL,
    allies: c.allies,
    allyDpr: c.ally.dpr,
    allyAttacks: c.ally.attacks,
    allyHit: c.ally.hit,
    allyPerAttack: c.ally.perAttack,
    advGain: c.advGain,
    attacks: w.attacks,
    weaponDie: w.die,
    weaponFlat: w.flat,
    hit: odds.pHit,
    crit: odds.pCrit,
    hitAdv: oddsAdv.pHit,
    critAdv: oddsAdv.pCrit,
    strike,
    strikeAdv,
    action: w.attacks * strike,
    fightRounds: DAY.rounds,
    dayRounds: DAY_ROUNDS,
    encounters: DAY.encounters,
    windows: WINDOWS,
    skill: 1,
    expertise: 1,
    tool: 0.5,
    language: 0.25,
    ritual: 3,
    utilCantrip: 0.5,
    utilSpell: 1,
    explore: 1,
    social: 1,
    craft: 1,
    fly60: 6,
    ignore: 1,
    teleport30: 3,
  };
  return { c, vars };
}

/** Body and weapon of a build at a level (no casting detail: `cantrips` and `maxSlot` come from the caller). */
export function bodyOf(
  build: Build,
  level: number,
  caster: { cantrips: number; maxSlot: number },
): Pick<CtxInput, 'body' | 'weapon'> {
  const ch = build.chassis;
  const mod = at(ch.mod, level, mainModAt(level));
  const cast = build.resources.casting;
  const castMod =
    ch.castMod !== undefined
      ? at(ch.castMod, level)
      : cast && cast.ability === ch.mainAbility
        ? mod
        : 2;
  const die = ch.hitDie;
  const con = at(ch.conMod, level, conMod(level));
  const hp =
    die + con + (level - 1) * (Math.floor(die / 2) + 1 + con) + level * at(ch.hpPerLevel, level);
  const w = ch.weapon;
  const attacks = at(ch.attacks, level);
  const weaponMod = at(w?.mod, level, mod);
  return {
    body: {
      mod,
      weaponMod,
      castMod,
      ac: at(ch.ac, level),
      hp,
      speed: at(ch.speed, level, 30),
      cantrips: caster.cantrips,
      maxSlot: caster.maxSlot,
      ...(ch.conMod !== undefined ? { con } : {}),
    },
    weapon:
      w && attacks > 0
        ? {
            attacks,
            die: at(w.die, level),
            flat: weaponMod + at(w.flat, level),
            atk: weaponMod + at(w.atk, level),
            critMin: at(w.critMin, level, 20),
          }
        : undefined,
  };
}
