// Generates src/sim/v2/builds/rogue.json: one build per Rogue subclass of src/data/5e/classes.json (docs/sim-v2.md).
// Run: node scripts/sim-builds-rogue.mjs   (then npx prettier --write src/sim/v2/builds/rogue.json)
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(import.meta.dirname, '..', 'src', 'sim', 'v2', 'builds', 'rogue.json');

const SD = '(3.5 * ceil(level / 2))'; // Sneak Attack dice average: ceil(level / 2) d6 (class table)
const PD = 'if(level >= 17, 6.5, if(level >= 11, 5.5, if(level >= 5, 4.5, 3.5)))'; // Soulknife psionic die average
const PFAIL_DEX = 'pFail'; // a save DC from Dexterity: these builds set chassis.castMod = the Dexterity modifier
const SNEAK = `0.9 * (hit + crit) * ${SD}`; // sneak attack in 90% of rounds (an ally adjacent or advantage)

const prog = (...steps) => steps.map(([from, value]) => ({ from, value }));
const DEX_CAST = prog([1, 3], [4, 4], [8, 5]); // Dexterity 16/18/20: the save DC of Dexterity-based features
const f = (name, from, lane, extra, per, source) => ({
  name,
  ...(from > 1 ? { from } : {}),
  ...(lane && lane !== 'free' ? { lane } : {}),
  ...extra,
  per,
  source,
});

const chassis = (o = {}) => ({
  hitDie: 8,
  mainAbility: 'dex',
  // studded leather 12 + Dex (3, 4, 5 at 16, 18, 20)
  ac: prog([1, 15], [4, 16], [8, 17]),
  saves: ['dex', 'int'],
  attacks: 1,
  weapon: { die: 4.5 }, // rapier, no fighting style
  ...o,
});

/** `o.skills`: extra utility from the subclass's bonus proficiencies is added by the subclass itself. */
function base() {
  return [
    f(
      'Sneak Attack',
      1,
      'free',
      {},
      { damage: SNEAK },
      'Rogue 1: once a turn +ceil(level / 2) d6 on a hit with advantage or an ally within 5 ft of the target (available in 90% of rounds), dice double on a crit',
    ),
    f(
      'Cunning Action',
      2,
      'free',
      {},
      { mobility: 'speed / 10 + ignore', utility: 'explore' },
      'Rogue 2: bonus action Dash (a full move more), Disengage (no opportunity attacks) or Hide (stealth)',
    ),
    f(
      'Cunning Action: Hide or Steady Aim (advantage)',
      2,
      'bonus',
      {},
      {
        damage: `0.3 * ((strikeAdv - strike) + 0.9 * ((hitAdv + critAdv) - (hit + crit)) * ${SD})`,
      },
      'Rogue 2 (Cunning Action Hide) and the optional Steady Aim (3): bonus action, attack with advantage (hidden behind cover or standing still); cover or a still turn in about 30% of rounds, so the advantage is worth 0.3 of its full gain',
    ),
    f(
      'Uncanny Dodge',
      5,
      'reaction',
      {},
      { survivability: '0.5 * min(1, hitsTaken) * enemyDpr / enemyAttacks' },
      'Rogue 5: reaction, halve the damage of one attack that hits you',
    ),
    f(
      'Evasion',
      7,
      'free',
      {},
      { survivability: 'incoming * 0.05' },
      'Rogue 7: Dex saves for half become no damage on a success and half on a failure (a quarter of damage is saves, 40% of those Dex)',
    ),
    f(
      'Reliable Talent',
      11,
      'free',
      {},
      { utility: 'social' },
      'Rogue 11: a d20 of 9 or lower counts as 10 on proficient checks',
    ),
    f(
      'Blindsense',
      14,
      'free',
      {},
      { utility: 'explore' },
      'Rogue 14: aware of hidden or invisible creatures within 10 ft',
    ),
    f(
      'Slippery Mind',
      15,
      'free',
      {},
      { survivability: 'incoming * 0.25 * (prof / 20 / 6 / saveFail)' },
      'Rogue 15: Wisdom saving throw proficiency (one of six saves, saves are a quarter of incoming)',
    ),
    f(
      'Elusive',
      18,
      'free',
      {},
      { survivability: 'incoming * 0.03' },
      'Rogue 18: no attack roll has advantage against you (enemy advantage is rare: 3% of incoming)',
    ),
    f(
      'Rogue skills, expertise and cant',
      1,
      'free',
      {},
      { utility: '4 * skill + tool + language + 2 * expertise + (level >= 6) * 2 * expertise' },
      "Rogue 1 and 6: four skills from the class list, thieves' tools, thieves' cant, expertise in two proficiencies (four at 6)",
    ),
  ];
}

const builds = [];
const NOTE_BASE =
  'Dexterity 16/18/20, studded leather, rapier, no fighting style, no feats; Sneak Attack in 90% of rounds. Skipped: Steady Aim (optional feature, trades the bonus action and movement), Stroke of Luck (level 20).';

// -- Arcane Trickster -----------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-arcane-trickster',
  class: 'Rogue',
  subclass: 'Arcane Trickster',
  source: 'PHB',
  note: `${NOTE_BASE} Third-caster Intelligence 14 (castMod 2). Spells known follow the Arcane Trickster table (3 at 3, 4 at 4, 5 at 7, 6 at 8, 7 at 10, 8 at 11, 9 at 13, 10 at 14, 11 at 16) and the enchantment-or-illusion rule at 3, 4, 7, 10, 11, 13 and 16 (any school at 8 and 14); cantrips 3 (4 at 10). Spell Thief is valued once a day.`,
  chassis: chassis(),
  resources: {
    casting: {
      class: 'Wizard',
      progression: 'third',
      ability: 'int',
      cantrips: prog([3, 3], [10, 4]),
    },
    pools: [{ id: 'spell-thief', per: 'long', n: '1', from: 17 }],
  },
  spells: {
    0: ['Mage Hand', 'Minor Illusion', 'Fire Bolt', 'Prestidigitation'],
    1: [
      { name: 'Disguise Self', from: 3 },
      { name: 'Sleep', from: 3 },
      { name: 'Find Familiar', from: 3 },
      { name: 'Charm Person', from: 4 },
      { name: 'Shield', from: 8 },
    ],
    2: [
      { name: 'Invisibility', from: 7 },
      { name: 'Mirror Image', from: 10 },
      { name: 'Suggestion', from: 11 },
    ],
    3: [
      { name: 'Hypnotic Pattern', from: 13 },
      { name: 'Counterspell', from: 14 },
      { name: 'Fear', from: 16 },
    ],
  },
  features: [
    ...base(),
    f(
      'Mage Hand Legerdemain',
      3,
      'free',
      {},
      { utility: 'explore' },
      'Arcane Trickster 3: invisible mage hand that stows, retrieves and picks locks at range, controlled with Cunning Action',
    ),
    f(
      'Magical Ambush',
      9,
      'free',
      {},
      { control: '0.25 * 0.3 * enemyDpr' },
      'Arcane Trickster 9: a creature has disadvantage on its save against your spell if you are hidden (about 30% of casts; disadvantage is worth about 25% more failures)',
    ),
    f(
      'Versatile Trickster',
      13,
      'bonus',
      {},
      {
        damage: `0.6 * ((strikeAdv - strike) + 0.9 * ((hitAdv + critAdv) - (hit + crit)) * ${SD})`,
      },
      'Arcane Trickster 13: bonus action, advantage on attacks against a creature near your mage hand until the end of the turn',
    ),
    f(
      'Spell Thief',
      17,
      'reaction',
      { pool: 'spell-thief' },
      { survivability: '0.5 * incoming', utility: '1' },
      'Arcane Trickster 17: reaction, a creature casting a spell on you makes a save or the spell fails against you and you steal it (once a day)',
    ),
  ],
});

// -- Assassin -------------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-assassin',
  class: 'Rogue',
  subclass: 'Assassin',
  source: 'PHB',
  note: `${NOTE_BASE} Assassinate acts in the first round of each fight (advantage; a critical hit when the target is surprised, assumed in 30% of fights). Death Strike uses a Dexterity DC (chassis.castMod = the Dexterity modifier).`,
  chassis: chassis({ castMod: DEX_CAST }),
  resources: {
    pools: [
      { id: 'ambush', per: 'encounter', n: '1', from: 3 },
      { id: 'deathstrike', per: 'encounter', n: '1', from: 17 },
    ],
  },
  features: [
    ...base(),
    f(
      'Assassinate',
      3,
      'free',
      { pool: 'ambush', maxPerFight: 1 },
      {
        damage: `(strikeAdv - strike) + 0.9 * ((hitAdv + critAdv) - (hit + crit)) * ${SD} + 0.3 * hitAdv * (weaponDie + ${SD})`,
      },
      'Assassin 3: advantage against creatures that have not acted; hits on surprised creatures are critical (first round of each fight)',
    ),
    f(
      'Assassin proficiencies',
      3,
      'free',
      {},
      { utility: '2 * tool' },
      "Assassin 3: disguise kit and poisoner's kit",
    ),
    f(
      'Infiltration Expertise',
      9,
      'free',
      {},
      { utility: '2 * social' },
      'Assassin 9: unfailing false identities',
    ),
    f(
      'Impostor',
      13,
      'free',
      {},
      { utility: '2 * social' },
      'Assassin 13: mimic speech, writing and behaviour, advantage on Deception to avoid detection',
    ),
    f(
      'Death Strike',
      17,
      'free',
      { pool: 'deathstrike', maxPerFight: 1 },
      { damage: `0.3 * ${PFAIL_DEX} * hitAdv * (2 * weaponDie + weaponFlat + 2 * ${SD})` },
      'Assassin 17: a hit on a surprised creature, Con save (DC 8 + Dex + prof) or double damage (surprise in 30% of fights)',
    ),
  ],
});

// -- Thief ----------------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-thief',
  class: 'Rogue',
  subclass: 'Thief',
  source: 'PHB',
  note: `${NOTE_BASE} Fast Hands valued as lock, trap and object utility; Second-Story Work as climbing and jumping mobility. Use Magic Device counted as crafting (magic items themselves are excluded). Thief's Reflexes: a whole extra turn (Attack action plus Sneak Attack) once per fight.`,
  chassis: chassis(),
  resources: { pools: [] },
  features: [
    ...base(),
    f(
      'Fast Hands',
      3,
      'free',
      {},
      { utility: 'explore' },
      "Thief 3: Cunning Action may be Sleight of Hand, thieves' tools (traps, locks) or Use an Object",
    ),
    f(
      'Second-Story Work',
      3,
      'free',
      {},
      { mobility: '0.75' },
      'Thief 3: climbing costs no extra movement (0.5), running jump +Dex ft (0.25)',
    ),
    f(
      'Supreme Sneak',
      9,
      'free',
      {},
      { utility: 'explore' },
      'Thief 9: advantage on Stealth when moving at most half speed',
    ),
    f(
      'Use Magic Device',
      13,
      'free',
      {},
      { utility: 'craft' },
      'Thief 13: ignore class, race and level requirements of magic items',
    ),
    f(
      "Thief's Reflexes",
      17,
      'extra',
      { maxPerFight: 1 },
      { damage: `action + ${SNEAK}` },
      'Thief 17: a second turn in the first round of combat (Attack action and a Sneak Attack)',
    ),
  ],
});

// -- Inquisitive ----------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-inquisitive',
  class: 'Rogue',
  subclass: 'Inquisitive',
  source: 'XGE',
  note: `${NOTE_BASE} Insightful Fighting makes Sneak Attack available in every round (90% to 100%).`,
  chassis: chassis(),
  resources: { pools: [] },
  features: [
    ...base(),
    f(
      'Ear for Deceit',
      3,
      'free',
      {},
      { utility: 'social' },
      'Inquisitive 3: a d20 of 7 or lower counts as 8 on Insight checks against lies',
    ),
    f(
      'Eye for Detail',
      3,
      'free',
      {},
      { utility: 'explore' },
      'Inquisitive 3: bonus action Perception or Investigation check',
    ),
    f(
      'Insightful Fighting',
      3,
      'free',
      {},
      { damage: `0.1 * (hit + crit) * ${SD}` },
      'Inquisitive 3: bonus action Insight check, Sneak Attack without advantage for a minute (raises availability from 90% to 100%)',
    ),
    f(
      'Steady Eye',
      9,
      'free',
      {},
      { utility: 'explore' },
      'Inquisitive 9: advantage on Perception and Investigation when moving at most half speed',
    ),
    f(
      'Unerring Eye',
      13,
      'free',
      {},
      { utility: 'explore' },
      'Inquisitive 13: action, sense illusions and shapechangers within 30 ft, Wisdom modifier times a day',
    ),
    f(
      'Eye for Weakness',
      17,
      'free',
      {},
      { damage: '0.9 * (hit + crit) * 10.5' },
      'Inquisitive 17: +3d6 Sneak Attack damage while Insightful Fighting applies',
    ),
  ],
});

// -- Mastermind -----------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-mastermind',
  class: 'Rogue',
  subclass: 'Mastermind',
  source: 'XGE',
  note: `${NOTE_BASE} Help as a bonus action is valued as one ally attack with advantage each round (allyPerAttack x advGain).`,
  chassis: chassis(),
  resources: { pools: [] },
  features: [
    ...base(),
    f(
      'Master of Intrigue',
      3,
      'free',
      {},
      { utility: '3 * tool + 2 * language + social' },
      'Mastermind 3: disguise kit, forgery kit, a gaming set, two languages, mimic accents',
    ),
    f(
      'Master of Tactics',
      3,
      'bonus',
      {},
      { support: 'allyPerAttack * advGain' },
      'Mastermind 3: Help as a bonus action from 30 ft: one ally attack with advantage',
    ),
    f(
      'Insightful Manipulator',
      9,
      'free',
      {},
      { utility: 'social' },
      "Mastermind 9: learn a creature's relative Int, Wis, Cha or levels after a minute",
    ),
    f(
      'Misdirection',
      13,
      'reaction',
      {},
      { survivability: '0.4 * min(1, hitsTaken) * enemyDpr / enemyAttacks' },
      'Mastermind 13: reaction, an attack on you hits the creature granting you cover instead (a whole hit, a creature granting cover within 5 ft in about 40% of rounds)',
    ),
    f(
      'Soul of Deceit',
      17,
      'free',
      {},
      { utility: '2 * social' },
      'Mastermind 17: thoughts cannot be read, magic cannot detect lies',
    ),
  ],
});

// -- Scout ----------------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-scout',
  class: 'Rogue',
  subclass: 'Scout',
  source: 'XGE',
  note: `${NOTE_BASE} Superior Mobility is in the chassis speed (40 ft from 9). Skirmisher is a reaction shared with Uncanny Dodge, so it only shows where it beats it.`,
  chassis: chassis({ speed: prog([1, 30], [9, 40]) }),
  resources: { pools: [{ id: 'ambushmaster', per: 'encounter', n: '1', from: 13 }] },
  features: [
    ...base(),
    f(
      'Skirmisher',
      3,
      'reaction',
      {},
      { survivability: '0.05 * incoming', mobility: '0.5 * speed / 10' },
      'Scout 3: reaction, move up to half your speed without opportunity attacks when an enemy ends its turn within 5 ft (the enemy walks back and still attacks, so little damage is avoided; Disengage is already counted in Cunning Action)',
    ),
    f(
      'Survivalist',
      3,
      'free',
      {},
      { utility: '2 * skill + 2 * expertise' },
      'Scout 3: Nature and Survival, with expertise',
    ),
    f(
      'Ambush Master',
      13,
      'free',
      { pool: 'ambushmaster', maxPerFight: 1 },
      { support: 'allies * allyDpr * advGain' },
      'Scout 13: advantage on initiative; the first creature you hit in round 1 is attacked with advantage by everyone until your next turn',
    ),
    f(
      'Sudden Strike',
      17,
      'bonus',
      {},
      { damage: `strike + if(T > 1, 0.9, 0.15) * (hit + crit) * ${SD}` },
      'Scout 17: bonus action attack after the Attack action, with a second Sneak Attack on another target (half the time)',
    ),
  ],
});

// -- Swashbuckler ---------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-swashbuckler',
  class: 'Rogue',
  subclass: 'Swashbuckler',
  source: 'XGE',
  note: `${NOTE_BASE} Rakish Audacity's initiative bonus is skipped (initiative is not an axis); its Sneak Attack rule raises availability from 90% to 100%.`,
  chassis: chassis(),
  resources: {
    pools: [
      { id: 'duelist', per: 'short', n: '1', from: 17 },
      { id: 'panache', per: 'encounter', n: '1', from: 9 },
    ],
  },
  features: [
    ...base(),
    f(
      'Fancy Footwork',
      3,
      'free',
      {},
      { mobility: '0.5 * ignore' },
      'Swashbuckler 3: a creature you attack in melee cannot make opportunity attacks against you (frees the bonus action Disengage: half a point)',
    ),
    f(
      'Rakish Audacity',
      3,
      'free',
      {},
      { damage: `0.1 * (hit + crit) * ${SD}` },
      'Swashbuckler 3: Sneak Attack when alone with the target within 5 ft, no advantage needed',
    ),
    f(
      'Panache',
      9,
      'action',
      { pool: 'panache', maxPerFight: 1, rounds: 3 },
      { control: '0.7 * 0.25 * 0.5 * enemyDpr' },
      'Swashbuckler 9: action, Persuasion against Insight (70%): a hostile creature has disadvantage against others and no opportunity attacks against others for a minute',
    ),
    f(
      'Elegant Maneuver',
      13,
      'free',
      {},
      { mobility: '0.5', utility: '0.5' },
      'Swashbuckler 13: bonus action, advantage on the next Acrobatics or Athletics check',
    ),
    f(
      'Master Duelist',
      17,
      'free',
      { pool: 'duelist' },
      { damage: `(1 - hit) * hitAdv * (weaponDie + weaponFlat + 0.9 * ${SD})` },
      'Swashbuckler 17: reroll a missed attack with advantage, once a short rest',
    ),
  ],
});

// -- Phantom --------------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-phantom',
  class: 'Rogue',
  subclass: 'Phantom',
  source: 'TCE',
  note: `${NOTE_BASE} Wails from the Grave pool: proficiency bonus uses, plus about three more a day from soul trinkets (from 9). Ghost Walk: once a long rest plus two trinkets; Death's Friend doubles the Wails damage.`,
  chassis: chassis(),
  resources: {
    pools: [
      { id: 'wails', per: 'long', n: 'prof + (level >= 9) * 3', from: 3 },
      { id: 'ghost', per: 'long', n: '3', from: 13 },
    ],
  },
  features: [
    ...base(),
    f(
      'Whispers of the Dead',
      3,
      'free',
      {},
      { utility: 'skill' },
      'Phantom 3: after a rest gain one skill or tool proficiency you lack',
    ),
    f(
      'Wails from the Grave',
      3,
      'free',
      { pool: 'wails' },
      { damage: 'ceil(ceil(level / 2) / 2) * 3.5 * (if(T > 1, 0.9, 0.2) + (level >= 17))' },
      'Phantom 3: after Sneak Attack damage, a second creature within 30 ft takes half the sneak dice of necrotic damage (no roll to hit); at 17 the first creature takes it too',
    ),
    f(
      'Tokens of the Departed',
      9,
      'free',
      {},
      { survivability: 'incoming * 0.03', utility: 'social' },
      'Phantom 9: soul trinkets give advantage on death and Constitution saves, and the spirit answers a question',
    ),
    f(
      'Ghost Walk',
      13,
      'bonus',
      { pool: 'ghost', rounds: 3, maxPerFight: 1 },
      { survivability: 'incoming * (1 - enemyHit)', mobility: '0.5' },
      'Phantom 13: bonus action, 10 minutes of spectral form: fly 10 ft, attack rolls against you have disadvantage, move through creatures',
    ),
  ],
});

// -- Soulknife ------------------------------------------------------------------------------------------------------
builds.push({
  id: 'rogue-soulknife',
  class: 'Rogue',
  subclass: 'Soulknife',
  source: 'TCE',
  note: `${NOTE_BASE} Psychic Blades (d6 psychic, finesse, thrown) replace the rapier, with the d4 bonus-action blade after the Attack action. Psionic dice: 2 x proficiency bonus a day plus three bonus-action recoveries. Rend Mind uses a Dexterity DC (chassis.castMod = the Dexterity modifier).`,
  // the rapier (d8) until Psychic Blades at 3, then the d6 psychic blade
  chassis: chassis({ weapon: { die: prog([1, 4.5], [3, 3.5]) }, castMod: DEX_CAST }),
  resources: {
    pools: [
      { id: 'psi', per: 'long', n: '2 * prof + 3', from: 3 },
      { id: 'rend', per: 'long', n: '2', from: 17 },
    ],
  },
  features: [
    ...base(),
    f(
      'Psychic Blades (second blade)',
      3,
      'bonus',
      {},
      { damage: 'hit * (2.5 + weaponFlat) + crit * 2.5' },
      'Soulknife 3: bonus action, a second psychic blade (d4 + Dex) after the Attack action',
    ),
    f(
      'Psi-Bolstered Knack and Psychic Whispers',
      3,
      'free',
      {},
      { utility: '0.5 * social + social' },
      'Soulknife 3: add a psionic die to a failed proficient check; telepathy for proficiency bonus creatures',
    ),
    f(
      'Homing Strikes',
      9,
      'free',
      { pool: 'psi' },
      { damage: `1.8 * min(1 - hit, 0.05 * ${PD}) * (weaponDie + weaponFlat + 0.4 * ${SD})` },
      'Soulknife 9: add a psionic die to a missed blade attack roll (two blades a round; converts misses by 5% a point)',
    ),
    f(
      'Psychic Teleportation',
      9,
      'free',
      {},
      { mobility: PD },
      'Soulknife 9: bonus action, teleport 10 ft times a psionic die (one use a fight: 10 x die average / 10 points)',
    ),
    f(
      'Psychic Veil',
      13,
      'free',
      {},
      { utility: '2 * explore' },
      'Soulknife 13: action, invisible for an hour, once a long rest or for a die',
    ),
    f(
      'Rend Mind',
      17,
      'free',
      { pool: 'rend', maxPerFight: 1, rounds: 2 },
      { control: `hit * ${PFAIL_DEX} * (enemyDpr + allies * allyDpr * (advGain + 0.15) * 0.5)` },
      'Soulknife 17: Sneak Attack with the blades, Wis save or stunned for a minute (about two rounds with the repeat save), once a long rest or for 3 dice',
    ),
  ],
});

fs.writeFileSync(OUT, JSON.stringify(builds, null, 2) + '\n');
console.log(`wrote ${builds.length} rogue builds to ${path.relative(process.cwd(), OUT)}`);
