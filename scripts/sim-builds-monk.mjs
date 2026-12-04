// Generates src/sim/v2/builds/monk.json: one build per Monk subclass of src/data/5e/classes.json (docs/sim-v2.md).
// Run: node scripts/sim-builds-monk.mjs   (then npx prettier --write src/sim/v2/builds/monk.json)
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, '..', 'src', 'sim', 'v2', 'builds', 'monk.json');

// Martial Arts die average (d4, d6 at 5, d8 at 11, d10 at 17: class table) and one unarmed strike with it
const MA = 'if(level >= 17, 5.5, if(level >= 11, 4.5, if(level >= 5, 3.5, 2.5)))';
const UN = `(hit * (${MA} + weaponFlat) + crit * ${MA})`;
const SAVE_HALF = '(pFail + 0.5 * (1 - pFail))';

const prog = (...steps) => steps.map(([from, value]) => ({ from, value }));
const f = (name, from, lane, extra, per, source) => ({
  name,
  ...(from > 1 ? { from } : {}),
  ...(lane && lane !== 'free' ? { lane } : {}),
  ...extra,
  per,
  source,
});

const chassis = (main, acSteps) => ({
  hitDie: 8,
  mainAbility: main,
  ac: prog(...acSteps),
  saves: ['str', 'dex'],
  speed: prog([1, 30], [2, 40], [6, 45], [10, 50], [14, 55], [18, 60]),
  attacks: prog([1, 1], [5, 2]),
  weapon: { die: prog([1, 2.5], [5, 3.5], [11, 4.5], [17, 5.5]) },
});
const DEX_AC = [
  [1, 15],
  [4, 16],
  [8, 17],
];

/**
 * Class features shared by every Monk build. `o.strike`: expected damage of one unarmed strike (the weapon `strike` unless a
 * kensei weapon is in the main hand), `o.pFail`: chance the target fails a ki save (a Wisdom-main build has a better DC than
 * the engine's secondary ability 14), `o.mod`: the modifier of Deflect Missiles (Dexterity; Wisdom-main builds use 2).
 */
function base(o = {}) {
  const strike = o.strike ?? 'strike';
  const pf = o.pFail ?? 'pFail';
  const dex = o.dexMod ?? 'mod';
  return [
    f(
      'Martial Arts bonus strike',
      1,
      'bonus',
      {},
      { damage: strike },
      'Monk 1: after the Attack action with an unarmed strike or monk weapon, one unarmed strike as a bonus action',
    ),
    f(
      'Flurry of Blows',
      2,
      'bonus',
      { pool: 'ki', poolShare: { damage: 8 } },
      { damage: `2 * ${strike}` },
      'Monk 2: 1 ki, two unarmed strikes as a bonus action',
    ),
    f(
      'Patient Defense',
      2,
      'bonus',
      { pool: 'ki' },
      { survivability: 'incoming * (1 - enemyHit)' },
      'Monk 2: 1 ki, Dodge as a bonus action (attacks against you have disadvantage)',
    ),
    f(
      'Deflect Missiles',
      3,
      'reaction',
      {},
      {
        survivability: `(1 / 3) * min(1, hitsTaken) * min(5.5 + ${dex} + level, enemyDpr / enemyAttacks)`,
      },
      'Monk 3: reaction, reduce ranged weapon damage by 1d10 + Dex + monk level (a third of attacks are ranged)',
    ),
    f(
      'Stunning Strike',
      5,
      'free',
      { pool: 'ki', cost: 1.5, poolShare: { control: 2 } },
      { control: `(1 - (1 - hit * ${pf}) * (1 - hit * ${pf})) * (enemyDpr + allies * allyDpr * (advGain + 0.15) * 0.5)` },
      'Monk 5: 1 ki on a hit, Con save or stunned until the end of your next turn (the enemy loses a round, allies have advantage)',
    ),
    f(
      'Evasion',
      7,
      'free',
      {},
      { survivability: 'incoming * 0.05' },
      'Monk 7: Dex saves for half become no damage on a success and half on a failure (a quarter of damage is saves, 40% of those Dex)',
    ),
    f(
      'Step of the Wind',
      2,
      'free',
      {},
      { mobility: 'speed / 10 + ignore' },
      'Monk 2: 1 ki, Dash (a full move more) or Disengage (no opportunity attacks) as a bonus action',
    ),
    f(
      'Slow Fall',
      4,
      'free',
      {},
      { mobility: '0.5', utility: '0.5' },
      'Monk 4: reaction, reduce falling damage by 5 x monk level',
    ),
    f(
      'Monk skills and tool',
      1,
      'free',
      {},
      { utility: '2 * skill + tool' },
      'Monk 1: two skills from the class list, one tool or instrument',
    ),
    f(
      'Tongue of the Sun and Moon',
      13,
      'free',
      {},
      { utility: '2 * social' },
      'Monk 13: understand all spoken languages, be understood by any creature that knows a language',
    ),
    f(
      'Unarmored Movement (walls and water)',
      9,
      'free',
      {},
      { mobility: '1' },
      'Monk 9: move along vertical surfaces and across liquids on your turn (climb and water counted as 1 point)',
    ),
    f(
      'Stillness of Mind',
      7,
      'free',
      {},
      { survivability: 'incoming * 0.03' },
      'Monk 7: action, end a charmed or frightened effect on yourself (rare: 3% of incoming)',
    ),
    f(
      'Purity of Body',
      10,
      'free',
      {},
      { survivability: 'incoming * 0.05' },
      'Monk 10: immune to disease and poison (half of the tenth of incoming that one named damage type is worth)',
    ),
    f(
      'Diamond Soul',
      14,
      'free',
      {},
      { survivability: 'incoming * 0.25 * (4 * prof / 20 / 6 / saveFail) + incoming * 0.03' },
      'Monk 14: proficiency in all saves (four more of six, saves are a quarter of incoming) and 1 ki to reroll a failed save',
    ),
    f(
      'Timeless Body',
      15,
      'free',
      {},
      { utility: '0.5' },
      'Monk 15: no aging frailty, no need for food or water',
    ),
    f(
      'Empty Body',
      18,
      'action',
      { pool: 'ki', cost: 4, maxPerFight: 1, rounds: 3 },
      { survivability: 'incoming / 3', utility: 'explore' },
      'Monk 18: action, 4 ki, invisible and resistance to all damage but force for 1 minute (a third of incoming); astral projection for utility',
    ),
  ];
}

const pools = (extra = []) => ({
  pools: [{ id: 'ki', per: 'short', n: 'level', from: 2 }, ...extra],
});

/** a discipline or spell-like feature whose ki cost grows with the level band: [from, until, cost, dice] */
function banded(name, lane, bands, per, source, extra = {}) {
  return bands.map(([from, until, cost, dice]) =>
    f(
      name,
      from,
      lane,
      { pool: 'ki', cost, ...(until ? { until } : {}), ...extra },
      Object.fromEntries(
        Object.entries(per).map(([k, v]) => [k, v.replaceAll('DICE', String(dice))]),
      ),
      source,
    ),
  );
}

const builds = [];

// -- Open Hand (anchor, unchanged numbers) --------------------------------------------------------------------------
builds.push({
  id: 'monk-open-hand',
  class: 'Monk',
  subclass: 'Way of the Open Hand',
  source: 'PHB',
  note: 'Anchor build: unarmed strikes, Dexterity 16 then 18 then 20, Wisdom 14; matches the legacy monk() damage (Martial Arts bonus strike, every ki point on Flurry of Blows). Shared class extras (Stillness of Mind, Purity of Body, Diamond Soul, Timeless Body, Empty Body, walls and water) added on top; Quivering Palm is valued as control (the anchor damage test must not move). Skipped: Ki-Empowered Strikes, Dedicated Weapon, Focused Aim, Quickened Healing (worth nothing on any axis).',
  chassis: chassis('dex', DEX_AC),
  resources: pools([{ id: 'wholeness', per: 'long', n: '1', from: 6 }]),
  features: [
    ...base(),
    f(
      'Open Hand Technique',
      3,
      'bonus',
      { pool: 'ki' },
      { control: 'pFail * 0.25 * enemyDpr * (1 + (level >= 5))' },
      'Open Hand 3: each Flurry hit may knock prone (Dex save), push 15 ft or deny reactions',
    ),
    f(
      'Wholeness of Body',
      6,
      'action',
      { pool: 'wholeness' },
      { survivability: '3 * level * 0.8' },
      'Open Hand 6: action, regain 3 x monk level hit points, once per long rest',
    ),
    f(
      'Tranquility',
      11,
      'free',
      {},
      { survivability: 'incoming * pFail * 0.1' },
      'Open Hand 11: sanctuary on yourself after each long rest; it ends when you attack, so only the opening round (about a tenth of rounds) benefits',
    ),
    f(
      'Quivering Palm',
      17,
      'action',
      { pool: 'ki', cost: 3, maxPerFight: 1 },
      { control: 'pFail * enemyDpr * 1.5' },
      'Open Hand 17: 3 ki on a hit, then an action to end it: Con save or 0 hit points (10d10 necrotic on a save). Valued as removing one enemy for two rounds, bosses and legendary resistance discounted',
    ),
  ],
});

// -- Shadow --------------------------------------------------------------------------------------------------------
builds.push({
  id: 'monk-shadow',
  class: 'Monk',
  subclass: 'Way of Shadow',
  source: 'PHB',
  note: 'Dexterity monk, Wisdom 14. Shadow Arts spells valued as features (ki, not slots). Shadow Step teleport counted at half availability (needs dim light); its advantage is not added to damage because the bonus action replaces Flurry.',
  chassis: chassis('dex', DEX_AC),
  resources: pools(),
  features: [
    ...base(),
    f(
      'Shadow Arts: Darkness',
      3,
      'action',
      { pool: 'ki', cost: 2, conc: true, rounds: 3 },
      { control: '0.12 * enemyTotal' },
      'Shadow 3: action, 2 ki, cast darkness (obscurement 0.12 of enemy damage per round, concentration)',
    ),
    f(
      'Shadow Arts: utility spells and Minor Illusion',
      3,
      'free',
      {},
      { utility: '4.5 * explore + utilCantrip' },
      'Shadow 3: 2 ki each for pass without trace (2), darkvision (1), silence (1), darkness (0.5), and the minor illusion cantrip (0.5)',
    ),
    f(
      'Shadow Step',
      6,
      'free',
      {},
      { mobility: '2 * teleport30 * 0.5' },
      'Shadow 6: bonus action, teleport 60 ft between dim or dark spaces (60 ft once a fight at half availability), advantage on the first melee attack',
    ),
    f(
      'Cloak of Shadows',
      11,
      'free',
      {},
      { utility: '2 * explore' },
      'Shadow 11: action, invisible in dim light or darkness until you attack or cast',
    ),
    f(
      'Opportunist',
      17,
      'reaction',
      {},
      { damage: '0.7 * strike' },
      'Shadow 17: reaction, one melee attack when an enemy within 5 ft is hit by another creature (available in about 70% of rounds)',
    ),
  ],
});

// -- Four Elements -------------------------------------------------------------------------------------------------
builds.push({
  id: 'monk-four-elements',
  class: 'Monk',
  subclass: 'Way of the Four Elements',
  source: 'PHB',
  note: 'Dexterity monk, Wisdom 14. Disciplines are ki-paid features, not slots: Fist of Unbroken Air (3), Water Whip (6), Flames of the Phoenix (11), Wave of Rolling Earth (17), plus Elemental Attunement; from 5 each discipline spends one more ki (two at 9, three at 17) for one extra die (Disciple of the Elements, Spells and Ki Points table).',
  chassis: chassis('dex', DEX_AC),
  resources: pools(),
  features: [
    ...base(),
    f(
      'Elemental Attunement',
      3,
      'free',
      {},
      { utility: 'utilCantrip' },
      'Four Elements 3: minor elemental effects, like a cantrip',
    ),
    ...banded(
      'Fist of Unbroken Air',
      'action',
      [
        [3, 4, 2, 3],
        [5, 8, 3, 4],
        [9, 16, 4, 5],
        [17, 20, 5, 6],
      ],
      { damage: `DICE * 5.5 * ${SAVE_HALF}` },
      'Four Elements 3 discipline: 2 ki, Str save or 3d10 bludgeoning (half on a success), pushed 20 ft and prone on a failure; +1d10 per extra ki (5th level on). Push and prone are not valued as control: a ki point is worth ten times more in Stunning Strike, and the engine would spend the pool on the discipline first',
      { maxPerFight: 1 },
    ),
    ...banded(
      'Water Whip',
      'bonus',
      [
        [6, 8, 3, 4],
        [9, 16, 4, 5],
        [17, 20, 5, 6],
      ],
      { damage: `DICE * 5.5 * ${SAVE_HALF}` },
      'Four Elements 6 discipline: 2 ki as a bonus action, Dex save or 3d10 bludgeoning (half on a success), prone or pulled 25 ft on a failure; +1d10 per extra ki (control not valued, as for Fist of Unbroken Air)',
      { maxPerFight: 1 },
    ),
    ...banded(
      'Flames of the Phoenix',
      'action',
      [
        [11, 16, 4, 8],
        [17, 20, 5, 9],
      ],
      { damage: `T * DICE * 3.5 * ${SAVE_HALF}` },
      'Four Elements 11 discipline: 4 ki, fireball (8d6 fire, Dex save for half, 20 ft radius), +1d6 per extra ki',
      { maxPerFight: 1 },
    ),
    f(
      'Wave of Rolling Earth',
      17,
      'action',
      { pool: 'ki', cost: 6, conc: true, rounds: 3 },
      { control: '0.25 * enemyTotal' },
      'Four Elements 17 discipline: 6 ki, wall of stone (splits the enemy line), concentration',
    ),
  ],
});

// -- Long Death ----------------------------------------------------------------------------------------------------
builds.push({
  id: 'monk-long-death',
  class: 'Monk',
  subclass: 'Way of the Long Death',
  source: 'SCAG',
  note: 'Dexterity monk, Wisdom 14. Hour of Reaping valued as frightening one enemy turn (0.3 of its damage) twice a fight at most.',
  chassis: chassis('dex', DEX_AC),
  resources: pools([{ id: 'reaping', per: 'encounter', n: '2', from: 6 }]),
  features: [
    ...base(),
    f(
      'Touch of Death',
      3,
      'free',
      {},
      { survivability: '0.7 * (castMod + level) / fightRounds' },
      'Long Death 3: temporary hit points of Wis + monk level when you drop a creature to 0 (about one kill a fight, 70% in melee), spread over the next fight',
    ),
    f(
      'Hour of Reaping',
      6,
      'action',
      { pool: 'reaping', maxPerFight: 2 },
      { control: 'T * pFail * enemyDpr * 0.3' },
      'Long Death 6: action, creatures within 30 ft: Wis save or frightened until the end of your next turn (0.3 of one enemy turn each)',
    ),
    f(
      'Mastery of Death',
      11,
      'free',
      { pool: 'ki', cost: 0.1, maxPerFight: 1 },
      { survivability: '0.12 * hp' },
      'Long Death 11: 1 ki, drop to 1 hit point instead of 0 (a tenth of fights, worth about 12% of the hit point pool)',
    ),
    f(
      'Touch of the Long Death',
      17,
      'action',
      { pool: 'ki', cost: 5 },
      { damage: `55 * ${SAVE_HALF}` },
      'Long Death 17: action, up to 10 ki, 2d10 necrotic per ki, Con save for half (5 ki)',
    ),
  ],
});

// -- Drunken Master ------------------------------------------------------------------------------------------------
builds.push({
  id: 'monk-drunken-master',
  class: 'Monk',
  subclass: 'Way of the Drunken Master',
  source: 'XGE',
  note: 'Dexterity monk, Wisdom 14. Redirect Attack and Intoxicated Frenzy depend on a second enemy within 5 ft and different targets, so they are discounted when the benchmark is one enemy.',
  chassis: chassis('dex', DEX_AC),
  resources: pools(),
  features: [
    ...base(),
    f(
      'Bonus Proficiencies',
      3,
      'free',
      {},
      { utility: 'skill + tool' },
      "Drunken Master 3: Performance and brewer's supplies",
    ),
    f(
      'Drunken Technique',
      3,
      'free',
      {},
      { mobility: '1 + ignore' },
      'Drunken Master 3: Flurry of Blows also gives Disengage and +10 ft speed this turn',
    ),
    f(
      'Leap to Your Feet',
      6,
      'free',
      {},
      { mobility: '0.25' },
      'Drunken Master 6: stand from prone for 5 ft of movement',
    ),
    f(
      'Redirect Attack',
      6,
      'reaction',
      { pool: 'ki', cost: 0.5 },
      { damage: 'if(T > 1, 0.6, 0.2) * (1 - enemyHit * enemyHit) * enemyDpr / enemyAttacks' },
      'Drunken Master 6: 1 ki reaction, a melee attack that misses you hits another creature within 5 ft (needs a second enemy: 0.2 of rounds, 0.6 against a group)',
    ),
    f(
      "Drunkard's Luck",
      11,
      'free',
      { pool: 'ki', cost: 0.4 },
      { damage: '0.2 * attacks * (hitAdv - hit) * (weaponDie + weaponFlat)' },
      'Drunken Master 11: 2 ki to cancel disadvantage on a roll (about one round in five, 0.4 ki expected per round)',
    ),
    f(
      'Intoxicated Frenzy',
      17,
      'bonus',
      { pool: 'ki' },
      { damage: 'if(T > 1, 5, 2) * strike' },
      'Drunken Master 17: Flurry of Blows up to five attacks, each at a different creature (two against one enemy)',
    ),
  ],
});

// -- Kensei --------------------------------------------------------------------------------------------------------
{
  const k = base({ strike: UN });
  builds.push({
    id: 'monk-kensei',
    class: 'Monk',
    subclass: 'Way of the Kensei',
    source: 'XGE',
    note: "Dexterity monk, Wisdom 14, longsword (d8) as the kensei melee weapon in the Attack action; bonus strikes and Flurry are unarmed with the Martial Arts die (the longsword beats the d4/d6 until level 11, equals the d8 and loses to the d10 at 17). Kensei's Shot is ranged only, so it is valued at half availability. Skipped: One with the Blade magic weapons (no magic items), extra kensei weapon types.",
    chassis: { ...chassis('dex', DEX_AC), weapon: { die: prog([1, 2.5], [3, 4.5], [17, 5.5]) } },
    resources: pools(),
    features: [
      ...k,
      f(
        'Agile Parry',
        5,
        'free',
        {},
        { survivability: '2 * acValue' },
        'Kensei 3: +2 AC until your next turn when an unarmed strike is part of the Attack action while holding a kensei weapon (one Extra Attack strike is unarmed from level 5)',
      ),
      f(
        "Kensei's Shot",
        3,
        'bonus',
        {},
        { damage: '0.5 * attacks * (hit + crit) * 2.5' },
        'Kensei 3: bonus action, ranged kensei weapon hits deal +1d4 this turn (half availability: ranged turns only)',
      ),
      f(
        'Way of the Brush',
        3,
        'free',
        {},
        { utility: 'tool' },
        "Kensei 3: calligrapher's or painter's supplies",
      ),
      f(
        'Deft Strike',
        6,
        'free',
        { pool: 'ki' },
        { damage: `hit * ${MA} + crit * ${MA}` },
        'Kensei 6: 1 ki, a hit with a kensei weapon deals +1 Martial Arts die, once a turn',
      ),
      f(
        'Sharpen the Blade',
        11,
        'bonus',
        { pool: 'ki', cost: 3, rounds: 3 },
        { damage: 'attacks * (3 * min(0.95, hit + 0.15) + 0.15 * (weaponDie + weaponFlat))' },
        'Kensei 11: bonus action, up to 3 ki, +3 to attack and damage rolls with one kensei weapon for 1 minute',
      ),
      f(
        'Unerring Accuracy',
        17,
        'free',
        {},
        { damage: '(1 - hit * hit * hit) * hit * (weaponDie + weaponFlat)' },
        'Kensei 17: reroll one missed monk weapon attack each turn (any of the three or four attacks of the turn: Attack action and Flurry strikes are monk weapon attacks)',
      ),
    ],
  });
}

// -- Sun Soul ------------------------------------------------------------------------------------------------------
builds.push({
  id: 'monk-sun-soul',
  class: 'Monk',
  subclass: 'Way of the Sun Soul',
  source: 'XGE',
  note: 'Dexterity monk, Wisdom 14. Radiant Sun Bolt is a ranged unarmed-strike equivalent (same d4/d6/d8/d10 and Dexterity), so it adds no damage over the generated Attack action and the Flurry of Blows bonus action; its range is valued as a small survivability gain. Searing Arc Strike spends 3 ki at 6, 4 at 11, 5 at 17 (half the monk level is the cap).',
  chassis: chassis('dex', DEX_AC),
  resources: pools(),
  features: [
    ...base(),
    f(
      'Radiant Sun Bolt',
      3,
      'free',
      {},
      { survivability: 'incoming * 0.05' },
      'Sun Soul 3: 30 ft ranged spell attack with Martial Arts die + Dex (same damage as an unarmed strike; range lets you stay out of melee about one round in twenty)',
    ),
    ...banded(
      'Searing Arc Strike',
      'bonus',
      [
        [6, 10, 3, 4],
        [11, 16, 4, 5],
        [17, 20, 5, 6],
      ],
      { damage: `T * DICE * 3.5 * ${SAVE_HALF}` },
      'Sun Soul 6: after the Attack action, 2 ki cast burning hands as a bonus action (3d6 fire, Dex half), +1 spell level per extra ki',
    ),
    ...banded(
      'Searing Sunburst',
      'action',
      [[11, 20, 3, 8]],
      { damage: 'T * DICE * 3.5 * pFail' },
      'Sun Soul 11: action, 20 ft radius at 150 ft, Con save or 2d6 radiant, +2d6 per ki up to 3 (8d6 for 3 ki)',
    ),
    f(
      'Sun Shield',
      17,
      'reaction',
      {},
      { damage: '0.7 * min(1, hitsTaken) * (5 + castMod)' },
      'Sun Soul 17: reaction, 5 + Wis radiant damage to a creature that hits you in melee (a third of the hits are ranged or from spells)',
    ),
  ],
});

// -- Mercy ---------------------------------------------------------------------------------------------------------
builds.push({
  id: 'monk-mercy',
  class: 'Monk',
  subclass: 'Way of Mercy',
  source: 'TCE',
  note: 'Dexterity monk, Wisdom 14 (castMod 2 in Hand of Healing and Hand of Harm). Healing is worth 0.8 per point as for every healer. From 11 Hand of Harm is free inside Flurry of Blows (cost 0.3 ki for the turns without a Flurry). Hand of Ultimate Mercy: one revive a day, valued once.',
  chassis: chassis('dex', DEX_AC),
  resources: pools([{ id: 'mercy', per: 'long', n: '1', from: 17 }]),
  features: [
    ...base(),
    f(
      'Implements of Mercy',
      3,
      'free',
      {},
      { utility: '2 * skill + tool' },
      'Mercy 3: Insight and Medicine, herbalism kit',
    ),
    f(
      'Hand of Healing',
      3,
      'action',
      { pool: 'ki' },
      { support: `0.8 * (${MA} + castMod)` },
      'Mercy 3: action, 1 ki, touch heals Martial Arts die + Wis',
    ),
    f(
      'Hand of Healing in Flurry',
      3,
      'bonus',
      { pool: 'ki', until: 10 },
      { support: `0.8 * (${MA} + castMod)` },
      'Mercy 3: a Flurry of Blows strike may be replaced by Hand of Healing without the healing ki (one heal per Flurry)',
    ),
    f(
      'Flurry of Healing and Harm',
      11,
      'bonus',
      { pool: 'ki' },
      { support: `0.8 * 2 * (${MA} + castMod)` },
      'Mercy 11: each Flurry strike may be a free Hand of Healing (two heals for 1 ki)',
    ),
    f(
      'Hand of Harm',
      3,
      'free',
      { pool: 'ki', until: 10 },
      {
        damage: `hit * (${MA} + castMod) + crit * ${MA}`,
        control: '(level >= 6) * hit * 0.25 * enemyDpr',
      },
      "Mercy 3: 1 ki on a hit, +Martial Arts die + Wis necrotic once a turn; Physician's Touch (6) also poisons the target until your next turn (disadvantage, 0.25 of its damage)",
    ),
    f(
      'Hand of Harm in Flurry',
      11,
      'free',
      { pool: 'ki', cost: 0.3 },
      { damage: `hit * (${MA} + castMod) + crit * ${MA}`, control: 'hit * 0.25 * enemyDpr' },
      'Mercy 11: Hand of Harm costs no ki on a Flurry strike (cost 0.3 ki for turns without a Flurry)',
    ),
    f(
      "Physician's Touch (cure)",
      6,
      'free',
      {},
      { support: '0.1 * allyDpr' },
      'Mercy 6: Hand of Healing also ends a disease or blinded, deafened, paralyzed, poisoned or stunned (a tenth of an ally round)',
    ),
    f(
      'Hand of Ultimate Mercy',
      17,
      'action',
      { pool: 'mercy' },
      { support: `0.8 * (22 + castMod) + allyDpr * 3` },
      "Mercy 17: action, 5 ki, raise a creature dead under 24 hours with 4d10 + Wis hit points, once a long rest (the ally's next three rounds counted)",
    ),
  ],
});

// -- Astral Self ---------------------------------------------------------------------------------------------------
{
  // Wisdom is the main ability (astral arms strike with Wisdom): Wisdom 16/18/20, Dexterity 14, AC 10 + Dex 2 + Wis
  const pw = 'pFail'; // ki DC uses Wisdom: chassis.castMod = the Wisdom modifier (the engine would give a non-caster 2)
  builds.push({
    id: 'monk-astral-self',
    class: 'Monk',
    subclass: 'Way of the Astral Self',
    source: 'TCE',
    note: 'Wisdom monk: Wisdom 16/18/20 and Dexterity 14 (arms strike with Wisdom, AC 10 + Dex 2 + Wis = 15/16/17). Ki save DCs use Wisdom (chassis.castMod = the Wisdom modifier). Arms are summoned before the fight: 1 ki per two fights; their burst is spread over three rounds. Forms of the astral self (cosmetic), Astral Sight at 6 counted as exploration.',
    chassis: { ...chassis('wis', DEX_AC), castMod: prog([1, 3], [4, 4], [8, 5]) },
    resources: pools(),
    features: [
      ...base({ pFail: pw, dexMod: '2' }),
      f(
        'Arms of the Astral Self',
        3,
        'free',
        { pool: 'ki', cost: 0.5, rounds: 3, maxPerFight: 1 },
        { damage: `T * 2 * ${MA} * ${pw} / 3` },
        'Astral Self 3: 1 ki, creatures within 10 ft: Dex save or two Martial Arts dice of force (burst spread over three rounds); arms strike with Wisdom with 5 ft more reach',
      ),
      f(
        'Visage of the Astral Self',
        6,
        'free',
        {},
        { utility: 'explore + 1.5 * social' },
        'Astral Self 6: 120 ft darkvision, advantage on Insight and Intimidation, directed speech',
      ),
      f(
        'Deflect Energy',
        11,
        'reaction',
        {},
        { survivability: '0.25 * min(1, hitsTaken) * min(5.5 + mod, enemyDpr / enemyAttacks)' },
        'Astral Self 11: reaction, reduce acid, cold, fire, force, lightning or thunder damage by 1d10 + Wis (a quarter of hits)',
      ),
      f(
        'Empowered Arms',
        11,
        'free',
        {},
        { damage: `hit * ${MA} + crit * ${MA}` },
        'Astral Self 11: once a turn a hit with the arms deals +1 Martial Arts die',
      ),
      f(
        'Awakened Astral Self',
        17,
        'free',
        { pool: 'ki', cost: 2.5, rounds: 3, maxPerFight: 1 },
        { survivability: '2 * acValue', damage: 'strike' },
        'Astral Self 17: bonus action, 5 ki (every second fight), +2 AC and a third attack when all attacks are made with the arms',
      ),
    ],
  });
}

// -- Ascendant Dragon ----------------------------------------------------------------------------------------------
builds.push({
  id: 'monk-ascendant-dragon',
  class: 'Monk',
  subclass: 'Way of the Ascendant Dragon',
  source: 'FTD',
  note: 'Dexterity monk, Wisdom 14. Breath of the Dragon replaces one attack (pool proficiency bonus + 2 a day: the two extra stand for 2 ki top-ups) and counts only when it beats that attack. Aspect of the Wyrm modelled as Frightful Presence (the Resistance option is not added: one choice). Skipped: Draconic Strike (damage type switch), Draconic Presence reroll.',
  chassis: chassis('dex', DEX_AC),
  resources: pools([
    { id: 'breath', per: 'long', n: 'prof + 2', from: 3 },
    { id: 'wings', per: 'long', n: 'prof', from: 6 },
    { id: 'aspect', per: 'long', n: '3', from: 11 },
  ]),
  features: [
    ...base(),
    f(
      'Draconic Disciple',
      3,
      'free',
      {},
      { utility: 'language + 0.5 * social' },
      'Ascendant Dragon 3: Draconic or one other language, a reroll of a failed Intimidation or Persuasion check',
    ),
    f(
      'Breath of the Dragon',
      3,
      'free',
      { pool: 'breath' },
      { damage: `max(0, T * (2 + (level >= 11) + (level >= 17)) * ${MA} * ${SAVE_HALF} - strike)` },
      'Ascendant Dragon 3: replace one attack with a 20 ft cone or 30 ft line, Dex save for half, two Martial Arts dice (three at 11, four with Augment Breath at 17), minus the attack it replaces',
    ),
    f(
      'Wings Unfurled',
      6,
      'free',
      {},
      { mobility: 'speed / 10 * min(1, prof / encounters)' },
      'Ascendant Dragon 6: with Step of the Wind a fly speed equal to walking speed, proficiency bonus uses a long rest',
    ),
    f(
      'Aspect of the Wyrm: Frightful Presence',
      11,
      'bonus',
      { pool: 'aspect', rounds: 3 },
      { control: 'pFail * 0.3 * enemyDpr * 0.8' },
      'Ascendant Dragon 11: bonus action, 10 ft aura for 1 minute, a creature in it each turn: Wis save or frightened (0.3 of its damage), once a long rest or for 3 ki more',
    ),
    f(
      'Blindsight',
      17,
      'free',
      {},
      { utility: 'explore' },
      'Ascendant Dragon 17: blindsight 10 ft',
    ),
    f(
      'Explosive Fury',
      17,
      'free',
      { pool: 'aspect', maxPerFight: 1 },
      { damage: 'T * 16.5 * pFail' },
      'Ascendant Dragon 17: on activating the aura, creatures in it: Dex save or 3d10 elemental damage',
    ),
  ],
});

fs.writeFileSync(OUT, JSON.stringify(builds, null, 2) + '\n');
console.log(`wrote ${builds.length} monk builds to ${path.relative(process.cwd(), OUT)}`);
