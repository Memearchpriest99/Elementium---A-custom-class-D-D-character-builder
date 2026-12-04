import { z } from 'zod';
import type { Spell5e } from '../../data/schemas';
import { saveDamage } from '../math';
import { cover } from '../party';
import { DAY } from '../scenario';
import { AXES6, type Axis6, type Scores } from './axes';
import { evalExpr, type Vars } from './expr';
import type { Rider } from './spec';
import type { CastLane } from './engine';
import { OVERRIDE_FILES } from './spellOverrides/index';

/**
 * Automatic scoring of any spell in `src/data/5e/spells.json` from its tags and text (docs/sim-v2.md, "Spells").
 * Heuristic but deterministic: every spell gets a value on all six axes for every slot level it can be cast with.
 *  - damage / control / support / survivability: damage-equivalent per round of effect, with the number of rounds the
 *    effect is worth inside a three-round fight (`rounds`); `value * rounds` is the total of one casting.
 *  - mobility / utility: points (static, not per round).
 * Hand-valued spells live in `spellOverrides.json`: an expression replaces one axis, other fields fix the structure
 * (`parts`, `reach`, `lane`, `conc`, `daily`, `rounds`). Overrides read the same variables as feature expressions plus
 * `spellLevel`, `dmgAvg`, `parts`, `reach` and `healAvg`.
 */
export interface SpellCtx {
  vars: Vars;
  /** riders active for the build at this level (Empowered Evocation, Disciple of Life, ...) */
  riders: Rider[];
  /** dice at their maximum (Overchannel) */
  maxed?: boolean;
}

export interface SpellValue {
  /** per axis: value per round of effect (mobility, utility: points) */
  per: Scores;
  /** per axis: rounds of a fight the effect is worth */
  rounds: Scores;
  /** null = not usable in combat (long casting time) */
  lane: CastLane | null;
  laneRounds: number;
  conc: boolean;
  /** an 8-hour buff cast once a day: always on, costs no slot in the model */
  daily: boolean;
  /** share of all incoming damage the spell removes while it lasts (an AC bonus, a resistance): see `Feature.cut` */
  cut: number;
  /** a spell attack or a save cast of this spell makes this many damage rolls (beams, darts); 1 for most */
  rolls: number;
}

// -- overrides ------------------------------------------------------------------------------------------------------

const OverrideSchema = z
  .object({
    note: z.string().optional(),
    parts: z.string().optional(),
    reach: z.string().optional(),
    flat: z.string().optional(),
    autoHit: z.boolean().optional(),
    lane: z.enum(['action', 'bonus', 'reaction']).nullable().optional(),
    laneRounds: z.number().optional(),
    conc: z.boolean().optional(),
    daily: z.boolean().optional(),
    rounds: z.number().min(1).max(3).optional(),
    damage: z.string().optional(),
    survivability: z.string().optional(),
    /** share of all incoming damage removed while the spell lasts (a resistance, an AC bonus): see `Feature.cut`; the unit is per round of effect like the other axes */
    cut: z.string().optional(),
    support: z.string().optional(),
    control: z.string().optional(),
    mobility: z.string().optional(),
    utility: z.string().optional(),
  })
  .strict();
export type SpellOverride = z.infer<typeof OverrideSchema>;
/**
 * `spellOverrides.json` plus every `spellOverrides/*.json`, merged in the order of `spellOverrides/index.ts` (a plain static
 * import list, no glob: a glob result can be stale in the Vitest cache). A test fails when two files give the same spell
 * different values, so the order never decides a score.
 */
function loadOverrides(): Record<string, SpellOverride> {
  const all: Record<string, unknown> = {};
  for (const f of OVERRIDE_FILES) Object.assign(all, f.data);
  return z.record(z.string(), OverrideSchema).parse(all);
}
export const SPELL_OVERRIDES: Record<string, SpellOverride> = loadOverrides();

// -- parsing helpers ------------------------------------------------------------------------------------------------

const R = DAY.rounds;
const zero = (): Scores => ({
  damage: 0,
  survivability: 0,
  support: 0,
  control: 0,
  mobility: 0,
  utility: 0,
});
const NUM_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

/** Rounds of effect: 0 = instantaneous. */
export function durationRounds(spell: Spell5e): number {
  const t = spell.durationText;
  if (/^Instantaneous/i.test(t)) return 0;
  const m = /(\d+) (round|minute|hour|day)/i.exec(t);
  if (m) {
    const n = Number(m[1]);
    const unit = m[2]!.toLowerCase();
    return n * (unit === 'round' ? 1 : unit === 'minute' ? 10 : unit === 'hour' ? 600 : 14400);
  }
  if (/until dispelled/i.test(t)) return 100000;
  return 1;
}

export function laneOf(spell: Spell5e): CastLane | null {
  const t = spell.castTime;
  if (t.startsWith('1 action')) return 'action';
  if (t.startsWith('1 bonus')) return 'bonus';
  if (t.startsWith('1 reaction')) return 'reaction';
  return null;
}

const isArea = (s: Spell5e) => s.areaTags.some((t) => 'SNYHLQCRW'.includes(t) && t.length === 1);

const harmful = (s: Spell5e) =>
  s.damageInflict.length > 0 ||
  s.savingThrow.length > 0 ||
  s.spellAttack.length > 0 ||
  s.conditionInflict.some((c) => c !== 'invisible');

function diceStats(exprs: string[], levelsAbove = 0): { avg: number; max: number } {
  let avg = 0;
  let max = 0;
  for (const e of exprs) {
    for (const m of e.matchAll(/(\d+)d(\d+)/g)) {
      const n = Number(m[1]);
      const s = Number(m[2]);
      avg += (n * (s + 1)) / 2;
      max += n * s;
    }
    const flat = e
      .replace(/\d+d\d+/g, '')
      .split(/(?=[+-])/)
      .map((p) => Number(p.replace(/\s/g, '')))
      .filter((x) => !Number.isNaN(x))
      .reduce((a, b) => a + b, 0);
    avg += flat;
    max += flat;
  }
  void levelsAbove;
  return { avg, max };
}

/** Damage dice of one part at a slot level (cantrips: the tier of the character level). */
function damageDice(
  spell: Spell5e,
  slot: number,
  level: number,
): { avg: number; max: number } | null {
  const dd = spell.damageDice;
  if (!dd) return null;
  if (spell.level === 0) {
    const tiers = Object.keys(dd.cantripAverage ?? {})
      .map(Number)
      .filter((k) => k <= level)
      .sort((a, b) => a - b);
    const key = String(tiers[tiers.length - 1] ?? '');
    const dice = dd.cantripDice?.[key];
    if (dice && dd.cantripAverage?.[key] !== undefined)
      return { avg: dd.cantripAverage[key]!, max: diceStats([dice]).max };
    return { avg: dd.average, max: diceStats(dd.dice).max };
  }
  const rawAbove = Math.max(0, slot - spell.level);
  // "increases by 1d6 for every two slot levels above 2nd" (Flame Blade, Spirit Shroud): a step every second level
  const above = /for (?:every|each) two (?:slot )?levels? above/i.test(spell.atHigherLevels)
    ? Math.floor(rawAbove / 2)
    : rawAbove;
  const base = diceStats(dd.dice);
  const per = diceStats(dd.perSlotLevelDice);
  return { avg: dd.average + dd.perSlotLevelAverage * above, max: base.max + per.max * above };
}

function healAmount(spell: Spell5e, slot: number, castMod: number): number {
  const txt = spell.text;
  const m = /regains? (?:a number of )?hit points equal to ([^.]*)/i.exec(txt);
  let amount: number | undefined;
  if (m) {
    amount = diceStats([m[1]!.replace(/your spellcasting ability modifier/i, '')]).avg;
    if (/spellcasting ability modifier/i.test(m[1]!)) amount += castMod;
  } else {
    const f = /regains? (\d+) hit points/i.exec(txt);
    if (f) amount = Number(f[1]);
  }
  if (amount === undefined) return 0;
  const up = /(?:healing|hit points)[^.]*increases? by (\d+d\d+|\d+)/i.exec(spell.atHigherLevels);
  if (up) amount += diceStats([up[1]!]).avg * Math.max(0, slot - spell.level);
  return amount;
}

/** Teleport, flight, speed and the like: mobility points (1 per 10 ft of extra effective speed per round, capped). */
export function mobilityPoints(spell: Spell5e): number {
  const txt = spell.text;
  let pts = 0;
  if (spell.miscTags.includes('TP')) {
    const m = /teleport[^.]*?(\d+) feet/i.exec(txt);
    pts += Math.min(120, m ? Number(m[1]) : 30) / 10;
  }
  const fly = /fly(?:ing)? speed of (\d+) feet|gains? a fly(?:ing)? speed of (\d+)/i.exec(txt);
  if (fly) pts += Math.min(60, Number(fly[1] ?? fly[2])) / 10;
  else if (
    /\bfly\b|can fly|flying speed/i.test(txt) &&
    spell.level >= 3 &&
    /willing|you/i.test(txt) &&
    !harmful(spell)
  )
    pts += 6;
  const inc = /speed[^.]*?increases? by (\d+) feet/i.exec(txt);
  if (inc) pts += Number(inc[1]) / 10;
  if (/speed is doubled/i.test(txt)) pts += 3;
  if (/bonus action[^.]*\bDash\b/i.test(txt)) pts += 3;
  if (/climbing speed equal|spider climb/i.test(txt)) pts += 1;
  if (/swimming speed equal|walk on (?:water|liquid)/i.test(txt)) pts += 1;
  if (/(?:ignore|ignores|ignoring|unaffected by) difficult terrain/i.test(txt)) pts += 1;
  if (/opportunity attacks/i.test(txt) && !harmful(spell)) pts += 1;
  return Math.min(8, pts);
}

/** Out-of-combat points: 1 for a non-combat spell, +1 ritual, +1 information, +1 social, +0.5 objects; at most 2 (3 with a ritual). */
export function utilityPoints(spell: Spell5e): number {
  const txt = spell.text;
  const combatHarm =
    spell.damageInflict.length > 0 ||
    spell.spellAttack.length > 0 ||
    spell.conditionInflict.some((c) => c !== 'invisible' && c !== 'charmed');
  const longCast = laneOf(spell) === null;
  const restorative = /to life|resurrect|revive/i.test(txt);
  const combatBuff =
    !spell.ritual &&
    !longCast &&
    !restorative &&
    (spell.miscTags.some((t) => ['HL', 'MAC', 'ADV', 'THP'].includes(t)) ||
      laneOf(spell) === 'reaction' ||
      /\b(attack rolls?|bonus to (?:AC|armor class)|resistance to|temporary hit points|regains? )/i.test(
        txt,
      ));
  const movement =
    mobilityPoints(spell) > 0 && !(spell.miscTags.includes('TP') && spell.level >= 5);
  const noncombat =
    (!combatHarm && !combatBuff && !movement && spell.damageDice === null) || restorative;
  let pts = 0;
  if (noncombat) pts += 1;
  if (noncombat || spell.ritual) {
    if (spell.ritual) pts += 0.5;
    if (
      spell.school === 'Divination' ||
      /\b(detect|reveal|learn|locate|scry|identify|truth|sense)\b/i.test(txt)
    )
      pts += 1;
    if (/\b(language|speak|understand|telepath|message|comprehend)\b/i.test(txt)) pts += 1;
    if (spell.miscTags.includes('OBJ') && !spell.miscTags.includes('SGT')) pts += 0.5;
    if (spell.miscTags.includes('TP') && spell.level >= 5) pts += 1;
  } else if (spell.school === 'Divination' && spell.level >= 1) pts += 0.5;
  else if (spell.conditionInflict.includes('charmed')) pts += 0.5;
  return Math.min(3, pts);
}

const CONDITION: Record<string, { deny: number; gain: number }> = {
  paralyzed: { deny: 1, gain: 1 },
  stunned: { deny: 1, gain: 1 },
  unconscious: { deny: 1, gain: 1 },
  petrified: { deny: 1, gain: 1 },
  incapacitated: { deny: 1, gain: 0.3 },
  charmed: { deny: 0.6, gain: 0 },
  frightened: { deny: 0.5, gain: 0 },
  restrained: { deny: 0.5, gain: 0.7 },
  blinded: { deny: 0.5, gain: 0.7 },
  prone: { deny: 0.25, gain: 0.3 },
  poisoned: { deny: 0.3, gain: 0 },
  exhaustion: { deny: 0.3, gain: 0 },
  deafened: { deny: 0, gain: 0 },
  invisible: { deny: 0, gain: 0 },
};

/** A held creature gets another try each round: a repeat save, or an action spent on a check to break free (Entangle, Web, Evard's). */
const REPEAT_SAVE_RE =
  /(?:at the end of each of its turns|end of each of its turns|repeat the saving throw|another saving throw|makes? the saving throw again|can make another)/i;
const ESCAPE_BY_ACTION = (txt: string) =>
  /use(?:s)? its action to (?:make|attempt|try)[^.]*(?:check|saving throw|free|escape)/i.test(
    txt,
  ) && /(?:frees? itself|escapes?|no longer restrained)/i.test(txt);
const REPEAT_SAVE = { test: (txt: string) => REPEAT_SAVE_RE.test(txt) || ESCAPE_BY_ACTION(txt) };
/** The effect on a creature ends when it takes damage (Hypnotic Pattern, Sleep): the allies' first hit frees it. */
const ENDS_ON_DAMAGE =
  /(?:ends? for (?:an |the )?(?:affected )?creature if it takes (?:any )?damage|until the spell ends, the sleeper takes damage|falls unconscious until[^.]*takes damage)/i;
const ZONE =
  /(?:starts? (?:its|their|the creature's) turn|enters? the area|enters? (?:the wall|a space)|ends? its turn|at the start of each of your turns|when a creature (?:enters|moves into|starts)|each time a creature|each creature in the (?:area|wall))/i;

// -- the scorer -----------------------------------------------------------------------------------------------------

export function scoreSpell(spell: Spell5e, slot: number, ctx: SpellCtx): SpellValue {
  const ov = SPELL_OVERRIDES[spell.name];
  const base = ctx.vars;
  const level = base['level']!;
  const T = base['T']!;
  const castMod = base['castMod']!;
  const totals = zero();
  const rd = zero();
  const addTotal = (axis: Axis6, total: number, rounds: number) => {
    totals[axis] += total;
    rd[axis] = Math.max(rd[axis], rounds);
  };

  const lane = ov?.lane !== undefined ? ov.lane : laneOf(spell);
  const conc = ov?.conc ?? spell.concentration;
  const dur = durationRounds(spell);
  const lasting = dur >= 2;
  const fightRounds = lasting ? Math.min(R, dur) : 1;
  const daily = ov?.daily ?? (dur >= 4800 && !conc && !harmful(spell));
  const txt = spell.text;
  const combat = lane !== null;
  const vars: Vars = { ...base, slotLevel: slot, spellLevel: spell.level };
  const exprOf = (e: string) => evalExpr(e, vars);

  // reach: how many creatures one casting touches
  const scaleTargets =
    /(?:one|an?) additional (?:creature|target|humanoid|beast)|additional creatures?/i.test(
      spell.atHigherLevels,
    );
  let reach = 1;
  if (isArea(spell)) reach = T;
  else if (spell.areaTags.includes('MT') && spell.savingThrow.length > 0) reach = Math.min(T, 3);
  if (scaleTargets && spell.level > 0) reach = Math.min(T, reach + Math.max(0, slot - spell.level));
  vars['reach'] = reach;
  if (ov?.reach) reach = exprOf(ov.reach);
  vars['reach'] = reach;
  const upTo = /up to (\w+) (?:willing )?(?:creatures|allies|humanoids|targets)/i.exec(txt);
  const upToN = upTo ? (NUM_WORDS[upTo[1]!.toLowerCase()] ?? 1) : 1;
  const selfOnly = /^Self/.test(spell.range) && !upTo;

  // --- damage
  const dice = damageDice(spell, slot, level);
  const healBase = healAmount(spell, slot, castMod);
  const healRiders = ctx.riders
    .filter((r) => r.to === 'heal')
    .reduce((a, r) => a + evalExpr(r.add, vars), 0);
  // what a heal can use: a creature is healed up to its maximum, and mid-fight it has lost about 60% of it at most. Allies are
  // Fighter-sized (12 + 8 per level after the first); the caster's own hit points are its own
  vars['allyHp'] = 12 + 8 * (level - 1);
  const healCapAlly = 0.6 * vars['allyHp'];
  const healCapSelf = 0.6 * vars['hp']!;
  vars['healAvg'] = healBase > 0 ? healBase + healRiders : 0;
  vars['dmgAvg'] = dice ? dice.avg : 0;
  if (dice && combat) {
    const parts = ov?.parts ? exprOf(ov.parts) : 1;
    vars['parts'] = parts;
    const unit = ctx.maxed ? dice.max : dice.avg;
    let flat = 0;
    if (ov?.flat) flat = exprOf(ov.flat);
    else if (/\d+d\d+ \+ your spellcasting ability modifier/i.test(txt)) flat = castMod;
    const riderBonus = (perRoll: boolean) =>
      ctx.riders
        .filter(
          (r) =>
            r.to === 'damage' &&
            (r.riderPer === 'roll') === perRoll &&
            (r.school === undefined || r.school.toLowerCase() === spell.school.toLowerCase()) &&
            (r.damageType === undefined ||
              r.damageType.some((t) => spell.damageInflict.includes(t))) &&
            (r.cantrip === undefined || r.cantrip === (spell.level === 0)),
        )
        .reduce((a, r) => a + evalExpr(r.add, vars), 0);
    const bonusCast = riderBonus(false);
    // a `roll` rider is added to each of the spell's damage rolls (Agonizing Blast on every beam, Hex on every hit)
    const bonusRoll = riderBonus(true);
    const bonus = bonusCast + bonusRoll * (spell.spellAttack.length > 0 ? 0 : parts);
    const per = unit + flat;
    let dmg: number;
    if (ov?.autoHit || (spell.spellAttack.length === 0 && spell.savingThrow.length === 0)) {
      dmg = parts * per + bonus;
    } else if (spell.spellAttack.length > 0) {
      const hits = parts * base['spHit']!;
      dmg =
        hits * per +
        parts * base['spCrit']! * unit +
        bonusCast * Math.min(1, hits) +
        bonusRoll * hits;
    } else {
      const half = /half as much damage|half damage|half the damage/i.test(txt);
      dmg = reach * parts * saveDamage(per + bonus / parts, base['pFail']!, half);
    }
    const useAction = /you can use your action (?:on each of your turns )?to/i.test(txt);
    const bonusRepeat = /bonus action[^.]*(?:move|attack)/i.test(txt);
    const zone = lasting && (ZONE.test(txt) || spell.miscTags.includes('UBA'));
    const recurring = zone || useAction || bonusRepeat;
    addTotal('damage', dmg * (recurring ? fightRounds : 1), recurring ? fightRounds : 1);
    if (recurring && ov?.laneRounds === undefined)
      vars['laneRoundsAuto'] = useAction || bonusRepeat ? fightRounds : 1;
  }

  // --- control
  if (combat) {
    const conds = spell.conditionInflict.filter((c) => CONDITION[c]);
    // a spell with no save and no attack roll that works on a willing creature (Feign Death) is a ward, not an enemy lock
    const willingOnly =
      spell.savingThrow.length === 0 && spell.spellAttack.length === 0 && /\bwilling\b/i.test(txt);
    if (conds.length > 0 && harmful(spell) && !willingOnly) {
      const den = Math.max(...conds.map((c) => CONDITION[c]!.deny));
      const gain = Math.max(...conds.map((c) => CONDITION[c]!.gain));
      const pf = spell.savingThrow.length
        ? base['pFail']!
        : spell.spellAttack.length
          ? base['spHit']!
          : 0.6;
      // rounds one creature stays held: a repeat save or escape check each round (sum of the chances of still being held),
      // damage ending the effect (the allies' first hit frees the target they focus, a spread of targets frees one in `reach`), else the whole fight
      const held = REPEAT_SAVE.test(txt)
        ? cover(pf, fightRounds)
        : ENDS_ON_DAMAGE.test(txt)
          ? pf * Math.min(fightRounds, 1 + (fightRounds - 1) * (1 - 1 / reach))
          : pf * fightRounds;
      // a lock is worth the enemy rounds it removes (`held` is already weighted by the fail chance, so at most pFail x rounds
      // of the whole enemy damage) plus what the allies gain against a helpless target, capped at a quarter of an enemy round
      const gainTerm = Math.min(
        gain * base['allies']! * base['allyDpr']! * (base['advGain']! + 0.15),
        0.25 * base['enemyDpr']! * reach,
      );
      const total = held * (den * base['enemyDpr']! * reach + gainTerm);
      addTotal('control', total, fightRounds);
    }
    const slow = /speed is halved|speed becomes 0|speed to 0/i.test(txt) ? 1 : 0;
    const terrain =
      spell.miscTags.includes('DFT') ||
      (isArea(spell) && /difficult terrain/i.test(txt) && !/ignor|without/i.test(txt));
    const zoneControl = (terrain ? 0.1 : 0) + slow * 0.1;
    if (zoneControl > 0)
      addTotal('control', zoneControl * base['enemyDpr']! * reach * fightRounds, fightRounds);
    if (spell.miscTags.includes('OBS'))
      addTotal('control', 0.12 * base['enemyTotal']! * fightRounds, fightRounds);
    if (spell.miscTags.includes('FMV')) addTotal('control', 0.08 * base['enemyDpr']! * reach, 1);
  }

  // --- healing, temporary hit points, buffs
  let cutValue = 0;
  if (combat) {
    if (healBase > 0) {
      const amount = healBase + healRiders;
      const allies = Math.min(base['allies']!, upTo ? upToN : isArea(spell) ? base['allies']! : 1);
      addTotal('support', Math.min(amount, healCapAlly) * 0.8 * allies, 1);
      addTotal('survivability', Math.min(amount, healCapSelf) * 0.8, 1);
    }
    if (spell.miscTags.includes('THP')) {
      const m = /(\d+d\d+(?: \+ \d+)?|\d+) temporary hit points/i.exec(txt);
      const thp = m ? diceStats([m[1]!]).avg : 5 * Math.max(1, slot);
      addTotal('support', thp * 0.8, 1);
      addTotal('survivability', thp * 0.8, 1);
    }
    if (!harmful(spell)) {
      const rb = daily ? 1 : fightRounds;
      if (spell.miscTags.includes('MAC')) {
        const n = /\+(\d+) bonus to (?:AC|armor class)/i.exec(txt);
        const bonusAc = n ? Number(n[1]) : 2;
        const value = bonusAc * base['acValue']! * rb;
        // the caster's own share is proportional (an AC bonus multiplies with armor class); allies still count in damage
        cutValue += bonusAc * base['acCut']!;
        rd.survivability = Math.max(rd.survivability, rb);
        if (!selfOnly) addTotal('support', value * Math.min(base['allies']!, upToN), rb);
      }
      if (spell.miscTags.includes('ADV')) {
        const value = base['allyDpr']! * base['advGain']! * rb;
        if (!selfOnly) addTotal('support', value, rb);
        addTotal('survivability', value * 0.5, rb);
      }
      if (/resistance to/i.test(txt)) {
        // all damage or the weapon types monsters mostly deal: a third; one named energy type: a tenth
        const broad = /resistance to (?:all|nonmagical|bludgeoning, piercing)/i.test(txt);
        const value = (broad ? 0.3 : 0.1) * base['incoming']! * rb;
        cutValue += broad ? 0.3 : 0.1;
        rd.survivability = Math.max(rd.survivability, rb);
        if (!selfOnly) addTotal('support', value, rb);
      }
    } else if (spell.miscTags.includes('ADV') && spell.savingThrow.length > 0) {
      // faerie-fire style: allies attack the affected enemies with advantage
      addTotal(
        'support',
        base['allies']! * base['allyDpr']! * base['advGain']! * base['pFail']! * fightRounds,
        fightRounds,
      );
    }
    if (
      spell.miscTags.includes('SMN') &&
      !spell.ritual &&
      lasting &&
      !/can't attack|cannot attack|can't make attacks/i.test(txt)
    ) {
      addTotal('damage', 0.5 * base['allyDpr']! * fightRounds, fightRounds);
      addTotal('control', 0.12 * base['enemyDpr']! * fightRounds, fightRounds);
    }
  }

  // --- mobility and utility: points
  const mob = mobilityPoints(spell);
  const util = utilityPoints(spell);

  // --- overrides replace single axes
  const per = zero();
  for (const axis of AXES6) {
    const e = ov?.[axis];
    if (e !== undefined && axis !== 'mobility' && axis !== 'utility') {
      const rounds = ov?.rounds ?? (daily ? 1 : lasting ? fightRounds : 1);
      per[axis] = exprOf(e);
      rd[axis] = rounds;
      totals[axis] = per[axis] * rounds;
    }
  }
  if (ov?.cut !== undefined)
    rd.survivability = Math.max(
      rd.survivability,
      ov.rounds ?? (daily ? 1 : lasting ? fightRounds : 1),
    );
  for (const axis of ['damage', 'survivability', 'support', 'control'] as const) {
    if (ov?.[axis] === undefined) per[axis] = rd[axis] > 0 ? totals[axis] / rd[axis] : 0;
    if (rd[axis] === 0) rd[axis] = 1;
  }
  per.mobility = ov?.mobility !== undefined ? exprOf(ov.mobility) : mob;
  per.utility = ov?.utility !== undefined ? exprOf(ov.utility) : util;
  // an override that replaces survivability replaces the automatic cut too (the hand value says what the spell is worth)
  const cutFinal =
    ov?.cut !== undefined ? exprOf(ov.cut) : ov?.survivability !== undefined ? 0 : cutValue;
  // every spell is worth something: the minimum is half a utility point
  if (
    cutFinal === 0 &&
    AXES6.every((a) => a === 'utility' || per[a] === 0) &&
    per.utility === 0 &&
    ov?.utility === undefined
  )
    per.utility = 0.5;
  rd.mobility = 1;
  rd.utility = 1;

  if (daily) {
    // an 8-hour buff: always on, one round of it counts per round
    for (const axis of ['damage', 'survivability', 'support', 'control'] as const) rd[axis] = 1;
  }
  return {
    per,
    rounds: rd,
    lane,
    laneRounds: ov?.laneRounds ?? vars['laneRoundsAuto'] ?? 1,
    conc,
    daily,
    cut: cutFinal,
    rolls: vars['parts'] ?? 1,
  };
}

/** The six numbers of one casting: damage-equivalent totals for the four combat axes, points for mobility and utility. */
export function spellSix(spell: Spell5e, slot: number, ctx: SpellCtx): Scores {
  const v = scoreSpell(spell, slot, ctx);
  return {
    damage: v.per.damage * v.rounds.damage,
    // the proportional cut counts as the damage it removes at the character's own armor class (a diagnostic figure: the evaluator multiplies instead)
    survivability:
      v.per.survivability * v.rounds.survivability +
      v.cut * v.rounds.survivability * ctx.vars['incoming']!,
    support: v.per.support * v.rounds.support,
    control: v.per.control * v.rounds.control,
    mobility: v.per.mobility,
    utility: v.per.utility,
  };
}
