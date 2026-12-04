import { spiritPicksAt, spiritRank, type SpiritSide } from '../../../core/character/callingSpirit';
import type { Axis6 } from '../axes';
import type { KitBuilder, Piece } from './kit';
import type { Extras } from './nodes';

/**
 * Spirit Calling (`spiritCalling.json`, `docs/design/Spirit_Draft.md`): the free Aspect toggle (Dawn heals Rank, Dusk deals Rank necrotic
 * damage and marks the creature, either one gives it disadvantage on its next attack roll, all of it per the six-axis pass in
 * `docs/class-design.md`), a Light or Dark pick at L3, L7 and L14, the Turning (L10: +1 Rank), one Dip mix (L7), the Apex, Equilibrium and a
 * second taste (L15). Formulas are the legacy `src/sim/spirit/{kit,mixes}.ts` translated to expressions (the draft's current numbers).
 * Healing counts as support; the legacy "defense" is `survivability`. Not modelled (as in the legacy sim): the Equilibrium drain,
 * condition removal, ranges, the Body forms. Disadvantage on the same creature counts once: the Aspect's own disadvantage is valued
 * first (`aspectCtl`) and the Dip mixes that give disadvantage only add what it has not (`beyond`); the tree nodes that repeat it
 * (Shield of Dawn, Blinding Burst, Dazzling Volley, Nightfall) are not de-duplicated (docs/sim-findings/spirit.md).
 */
type Lines = Partial<Record<Axis6, string>>;
interface Mix {
  side: SpiritSide;
  kind: 'act' | 'ward' | 'rider';
  rounds?: number;
  laneRounds?: number;
  per: (R: number, g: 0 | 1 | 2) => Lines;
}
const dice = (g: number) => [1, 2, 2][g]!;
/** The Aspect's disadvantage on the creature hit: its next attack roll, at every level (one of the two attacks of the benchmark enemy; owner decision 2026-11-22, the level 7 and level 10 steps are gone). */
const aspectCtl = () => '$P1 * $ONE';
/** Disadvantage on the same creature counts once: a mix's own disadvantage only adds what the Aspect has not already given. */
const beyond = (x: string) => `max(0, ${x} - ${aspectCtl()})`;
const MIXES: Record<string, Mix> = {
  creation: {
    side: 'light',
    kind: 'act',
    rounds: 3,
    per: (R, g) => ({ support: `2 * acValue + ${g >= 2 ? `2 * ${R} * $EFF` : '0'}` }),
  },
  prism: { side: 'light', kind: 'ward', per: (R) => ({ damage: `${R} * 2.5` }) },
  'holy-nova': {
    side: 'light',
    kind: 'act',
    per: (R, g) => ({
      support: `3.5 * ${dice(g)} * $EFF`,
      damage: `T * (3.5 * ${dice(g)} + ${R}) * $SD`,
    }),
  },
  radiance: {
    side: 'light',
    kind: 'rider',
    per: (R, g) => ({ damage: `(2 * ${R} + ${g >= 1 ? 'prof' : '0'}) * 0.5 * T * enemyHit` }),
  },
  'sacred-blade': {
    side: 'light',
    kind: 'act',
    rounds: 3,
    per: (_R, g) => ({
      support: `${g === 0 ? 1 : 2} * (1 - (1 - allyHit) ^ allyAttacks) * (mod + ${g >= 2 ? 'prof' : '0'})`,
    }),
  },
  mirror: {
    side: 'light',
    kind: 'ward',
    per: (_R, g) => ({ survivability: `${g >= 2 ? 1 : 0.5} * $DISYOU` }),
  },
  'holy-water': {
    side: 'light',
    kind: 'act',
    per: (R, g) => ({ support: `${[1, 1.5, 1.5][g]} * (2 * ${R} + mod) * $EFF` }),
  },
  cleansing: { side: 'light', kind: 'act', per: (R) => ({ support: `2 * ${R} * 2.5 * $EFF` }) },
  divination: { side: 'light', kind: 'ward', per: () => ({ control: '(1 - enemyHit) * $DPA' }) },
  lotus: { side: 'light', kind: 'act', rounds: 3, per: (R) => ({ support: `${R} * $EFF` }) },
  // final audit 2: "cannot take reactions" 0.05, and from level 10 its speed halved 0.1 (neither was valued)
  lightning: {
    side: 'light',
    kind: 'rider',
    per: (R, g) => ({
      damage: `${R} * $P1`,
      control: `$P1 * ${g >= 1 ? 0.15 : 0.05} * enemyDpr`,
    }),
  },
  aurora: {
    side: 'light',
    kind: 'act',
    rounds: 3,
    per: () => ({ control: '0.25 * 0.5 * T * (1 - enemyHit) * enemyDpr' }),
  },
  undeath: {
    side: 'dark',
    kind: 'act',
    rounds: 3,
    laneRounds: 3,
    per: (_R, g) => ({
      damage: `(2 / 3) * (hit * (4.5 * ${dice(g)} + mod) + crit * 4.5 * ${dice(g)})`,
    }),
  },
  tomb: {
    side: 'dark',
    kind: 'act',
    per: (R, g) => ({
      damage: `pFail * (mod + ${R} + ${g >= 1 ? R : 0})`,
      control: 'pFail * $RESTRAINED',
    }),
  },
  hellfire: { side: 'dark', kind: 'rider', per: (R) => ({ damage: `${R} * $P1` }) },
  brimstone: {
    side: 'dark',
    kind: 'act',
    rounds: 3,
    per: (R) => ({
      damage: `min(T, 2) * pFail * ${R}`,
      control: beyond('min(T, 2) * pFail * $DIS'),
    }),
  },
  chains: {
    side: 'dark',
    kind: 'act',
    // speed 0 until the start of your next turn (0.2) is not in the Aspect's disadvantage (final audit 2: it was missing)
    per: (_R, g) => ({
      control: `${beyond(`${g >= 2 ? 'min(2, T)' : '1'} * pFail * $DIS`)} + ${g >= 2 ? 'min(2, T)' : '1'} * pFail * 0.2 * enemyDpr`,
    }),
  },
  'iron-maiden': {
    side: 'dark',
    kind: 'ward',
    per: (R, g) => ({
      damage: `0.5 * (0.5 * mod + ${R})`,
      ...(g >= 1 ? { survivability: '0.5 * $DISYOU' } : {}),
    }),
  },
  poison: {
    side: 'dark',
    kind: 'rider',
    per: (R) => ({ damage: `${R} * $P1`, control: beyond('$P1 * pFail * $DIS') }),
  },
  stagnation: {
    side: 'dark',
    kind: 'act',
    rounds: 3,
    per: (R) => ({ damage: `min(T, 2) * ${R}`, control: '0.1 * min(T, 2) * enemyDpr' }),
  },
  fungus: {
    side: 'dark',
    kind: 'rider',
    per: (R, g) => ({
      damage: `$P1 * ${R} * ${g >= 1 ? 'min(2, T)' : '1'}`,
      control: beyond(`$P1 * 0.5 * $DIS * ${g >= 1 ? 'min(2, T)' : '1'}`),
    }),
  },
  blight: {
    side: 'dark',
    kind: 'act',
    rounds: 3,
    per: (R, g) => ({ damage: `${g >= 1 ? 'min(2, T)' : '1'} * pFail * (${R} + ${R} * prof / 3)` }),
  },
  storm: {
    side: 'dark',
    kind: 'act',
    rounds: 3,
    per: (R) => ({
      damage: `min(T, 2) * $SD * ${R}`,
      control: beyond('min(T, 2) * 0.5 * $DIS'),
    }),
  },
  vacuum: {
    side: 'dark',
    kind: 'act',
    per: (R) => ({
      damage: `min(T, 2) * pFail * (mod + ${R})`,
      control: beyond('min(T, 2) * pFail * $DIS'),
    }),
  },
};

const TASTE: Record<string, (R: number, light: boolean) => Lines> = {
  earth: (R, l) =>
    l ? { support: `(allies + 1) * (${R} + mod) * $EFF` } : { damage: `T * (3 * ${R} + mod)` },
  fire: (R) => ({ damage: `$P1 * (2 * ${R} + prof + ${R})` }),
  metal: (R) => ({ survivability: '2 * acValue', damage: `(1 - enemyHit) * (${R} + mod)` }),
  water: (R, l) =>
    l ? { support: `(allies + 1) * ${R} * $EFF` } : { damage: `T * ${R} * 2.5 * $SD` },
  wood: () => ({ control: '0.26 * enemyDpr' }), // speed 0 (0.2) and disadvantage on Strength and Dexterity saves (0.06); final audit 2: it was 0.2
  // a 30 ft teleport once per short rest (3 points; the use limit halves it) and thunder damage to the creatures next to the space you leave
  air: (R) => ({ damage: `min(2, T) * (${R} + prof)`, mobility: '3' }),
};

export function spiritFeatures(kb: KitBuilder, extras: Extras): void {
  const x = kb.x;
  const c = x.c;
  const d = x.d;
  if (x.level < 3) return;
  const rL = spiritRank(c, d, 'light');
  const rD = spiritRank(c, d, 'dark');
  const picks = spiritPicksAt(c, d);
  const g = (x.level >= 15 ? 2 : x.level >= 10 ? 1 : 0) as 0 | 1 | 2;
  const apex = x.level >= 15 ? c.spiritTurning : null;
  const ecl = apex === 'twilight' ? 1 : 0;
  const longShadow = picks[1] === 'dark';
  const zenith =
    apex === 'dawn' ? '(1 + min(1, allies) / 3)' : ecl ? '(1 + min(1, allies) / 4)' : '1';
  const dawn = `${rL + ecl} * $P1 * ${zenith} * $EFF`;
  const nad = apex === 'dusk' ? 0.5 : ecl ? 1 / 4 : 0;
  const others = `max(if(T >= 2, ${longShadow ? 0.5 : 0}, 0), (T - 1) * ${nad.toFixed(4)})`;
  const dusk = `${rD + ecl} * $P1 * (1 + ${others})`;
  const mark = `${g >= 1 ? '' : 'pFail * '}$P1 * min(1, allies * allyAttacks) * allyPerAttack * advGain`;
  if (rL > 0 || rD > 0) {
    kb.add({
      name: 'Aspect: Dawn',
      from: 3,
      per: { support: `max(${dawn}, ${mark})`, survivability: `0.3 * ${dawn}` },
      source: 'Aspect: the Dawn rider heals one creature',
    });
    kb.add({
      name: 'Aspect: Dusk',
      from: 3,
      per: { damage: dusk },
      source: 'Aspect: the Dusk rider deals necrotic damage',
    });
  }
  kb.add({
    name: 'Aspect: disadvantage',
    from: 3,
    // its next attack roll, whoever it targets, at every level (owner decision 2026-11-22: the flat one-roll version)
    per: { control: aspectCtl() },
    source: 'Aspect: the creature hit has disadvantage',
  });
  // the Grace and Hollow Ward Twists (+1 chi on the Ward): the base Ward plus the twist's own line (judge fix: both were missing)
  const wardTwist = (name: string, extra: Lines) => {
    const w: Lines = { survivability: '$WARDF', support: '0.4 * $WARDS' };
    for (const [a, e] of Object.entries(extra) as [Axis6, string][])
      w[a] = w[a] ? `(${w[a]}) + (${e})` : e;
    for (const [a, xs] of Object.entries(extras.ward) as [Axis6, string[]][])
      w[a] = [w[a], ...xs]
        .filter(Boolean)
        .map((t) => `(${t})`)
        .join(' + ');
    kb.add({ name, from: 3, lane: 'reaction', chi: 2, per: w, source: name });
  };
  // L3 pick
  if (picks[0] === 'light') {
    // Grace, Ward: also reduce the damage to an ally within 30 ft by your proficiency bonus
    wardTwist('Grace (Ward Twist)', {
      support: '0.5 * (min($WARD + prof, $DPH) - min($WARD, $DPH))',
    });
    kb.add({
      name: 'Benediction',
      from: 3,
      lane: 'bonus',
      chi: 1,
      // survivability is left out on purpose: a self-heal of 0.9 a use that the engine's chi allocation spent before the 1-chi Ward
      // (removing it raised a chassis build's level 18 survivability by 0.06), see docs/sim-findings/spirit.md
      per: { support: '4.5 * $EFF' },
      source: 'Benediction: 1d8 to you or an ally, 1 chi',
    });
    kb.add({
      name: 'Bolt and Grace',
      from: 3,
      lane: 'action',
      chi: 1,
      per: { support: 'mod * $EFF' }, // Round M: Wisdom modifier (was half, rounded up)
      source: 'Grace: temporary hit points to an ally on a bolt',
    });
  } else if (picks[0] === 'dark') {
    // Hollow, Ward: the attacker takes necrotic damage equal to your Wisdom modifier
    wardTwist('Hollow (Ward Twist)', { damage: '$HOY * mod' });
    kb.add({
      name: 'Withering Gaze',
      from: 3,
      lane: 'bonus',
      chi: 1,
      freeFirst: true,
      per: {
        damage: 'pFail * 0.5 * (mod + prof)',
      },
      source: 'Withering Gaze: half of Wisdom + proficiency necrotic damage',
    });
    kb.add({
      name: 'Blast and Hollow',
      from: 5,
      lane: 'action',
      chi: 2,
      per: { control: beyond('T * pFail * $DIS') },
      source: 'Hollow: a Blast frightens (disadvantage on a creature the Aspect hit counts once)',
    });
  }
  // L7 pick (utility skills) and the Dip
  if (picks[1])
    kb.add({
      name: picks[1] === 'light' ? 'Clear Sight' : 'Long Shadow',
      from: 7,
      per: {
        utility: picks[1] === 'light' ? '1.5' : '1',
      },
      source: 'Deepening: one skill, expertise, reach',
    });
  // L14 Mantle
  if (picks[2] === 'light')
    kb.add({
      name: 'Dawnlight Mantle',
      from: 14,
      lane: 'bonus',
      chi: 5,
      rounds: 3,
      maxPerFight: 1,
      per: { support: `min(2, allies) * ${rL} * $EFF` },
      source: 'Light Mantle',
    });
  else if (picks[2] === 'dark')
    kb.add({
      name: 'Duskveil Mantle',
      from: 14,
      lane: 'bonus',
      chi: 5,
      rounds: 3,
      maxPerFight: 1,
      per: { damage: `min(T, 2) * ${rD}` },
      source: 'Dark Mantle',
    });
  // Dip mix
  const mix = c.spiritMix ? MIXES[c.spiritMix] : undefined;
  if (mix && x.level >= 7) {
    const R = mix.side === 'light' ? rL : rD;
    const per = mix.per(R, g);
    const name = `Dip: ${c.spiritMix}`;
    if (mix.kind === 'rider') kb.add({ name, from: 7, per, source: name });
    else if (mix.kind === 'ward') {
      const w: Lines = { survivability: '$WARDF', ...per };
      for (const [a, xs] of Object.entries(extras.ward) as [Axis6, string[]][])
        w[a] = [w[a], ...xs]
          .filter(Boolean)
          .map((s) => `(${s})`)
          .join(' + ');
      kb.add({ name, from: 7, lane: 'reaction', chi: 1, freeFirst: g >= 2, per: w, source: name });
    } else {
      const p: Piece = {
        name,
        from: 7,
        lane: 'bonus',
        chi: 1,
        freeFirst: true,
        per,
        ...(mix.rounds ? { rounds: mix.rounds } : {}),
        ...(mix.laneRounds ? { laneRounds: mix.laneRounds } : {}),
        source: name,
      };
      kb.add(p);
    }
  }
  // L15: the second taste (a short rest, a Bonus Action) and Equilibrium
  if (c.spiritTaste && x.level >= 15) {
    const side: SpiritSide = c.spiritTasteSide ?? (c.spiritTurning === 'dusk' ? 'dark' : 'light');
    const R = side === 'light' ? rL : rD;
    kb.add({
      name: `Taste of ${c.spiritTaste}`,
      from: 15,
      lane: 'bonus',
      uses: { per: 'short' },
      per: TASTE[c.spiritTaste]!(R, side === 'light'),
      source: 'Second taste',
    });
  }
  if (x.level >= 15) {
    const bonus = apex === 'twilight' ? 3 : 2;
    kb.add({
      name: 'Equilibrium',
      from: 15,
      lane: 'bonus',
      rounds: 3,
      uses: { per: 'long' },
      per: {
        damage: `${bonus} * $P1 * (1 + ${others})`,
        support: `${bonus} * $P1 * ${zenith} * $EFF`,
        survivability: '0.8 * (level + 2 * prof) / 3', // Round J: plus your Elementium level (was twice PB alone). Round I (final 5): temporary hit points equal to twice PB once per use; the piece lasts 3 rounds and every other line is per round, so the lump is divided by 3 (as Body 2 x level / 3, Mirage / 3); self temporary hit points 0.8
      },
      source: 'Equilibrium: both riders at Rank +2 for three rounds',
    });
  }
}
