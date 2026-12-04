// Generates src/sim/v2/builds/wizard.json (13 Wizard subclass builds) from one shared class base.
// Run: node scripts/sim-builds-wizard.mjs   (then npx prettier --write src/sim/v2/builds/wizard.json)
import fs from 'node:fs';
import path from 'node:path';

const out = path.join(import.meta.dirname, '..', 'src', 'sim', 'v2', 'builds', 'wizard.json');

const CANTRIPS = ['Fire Bolt', 'Mage Hand', 'Prestidigitation', 'Minor Illusion', 'Light'];
const NECRO_CANTRIPS = ['Fire Bolt', 'Mage Hand', 'Prestidigitation', 'Chill Touch', 'Light'];
const ILLUSION_CANTRIPS = ['Fire Bolt', 'Mage Hand', 'Prestidigitation', 'Light', 'Message'];

const base = {
  chassis: { hitDie: 6, mainAbility: 'int', ac: 12, saves: ['int', 'wis'] },
  casting: { class: 'Wizard', progression: 'full', ability: 'int', recovery: 'ceil(level / 2)' },
  features: [
    {
      name: 'Wizard skills and ritual casting',
      per: { utility: '2 * skill + ritual' },
      source:
        'Wizard 1: two class skills (background excluded); Ritual Casting from the spellbook counts once (ritual rubric), so no ritual spell is listed below',
    },
  ],
};

// Prepared spells = level + Int mod = 18 + 5 = 23 at level 18, so every list has at most 23 leveled spells, about 40% damage,
// 30% control and support, 30% defence, utility and mobility.
const GENERIC = {
  1: ['Magic Missile', 'Burning Hands', 'Shield', 'Mage Armor'],
  2: ['Scorching Ray', 'Hold Person', 'Misty Step'],
  3: ['Fireball', 'Counterspell', 'Hypnotic Pattern', 'Haste'],
  4: ['Ice Storm', 'Banishment', 'Dimension Door'],
  5: ['Cone of Cold', 'Wall of Force'],
  6: ['Chain Lightning'],
  7: ['Finger of Death', 'Teleport'],
  8: ['Sunburst', 'Dominate Monster'],
  9: ['Meteor Swarm', 'Prismatic Wall'],
};

const LISTS = {
  evocation: GENERIC,
  abjuration: {
    1: ['Magic Missile', 'Shield', 'Mage Armor', 'Absorb Elements'],
    2: ['Scorching Ray', 'Hold Person', 'Misty Step'],
    3: ['Fireball', 'Counterspell', 'Dispel Magic', 'Hypnotic Pattern', 'Haste'],
    4: ['Ice Storm', 'Banishment', 'Stoneskin'],
    5: ['Cone of Cold', 'Wall of Force'],
    6: ['Chain Lightning', 'Globe of Invulnerability'],
    7: ['Finger of Death'],
    8: ['Sunburst'],
    9: ['Meteor Swarm', 'Prismatic Wall'],
  },
  conjuration: {
    1: ['Magic Missile', 'Shield', 'Mage Armor'],
    2: ['Scorching Ray', 'Web', 'Misty Step'],
    3: ['Fireball', 'Counterspell', 'Hypnotic Pattern', 'Haste'],
    4: ["Evard's Black Tentacles", 'Summon Construct', 'Banishment'],
    5: ['Cone of Cold', 'Cloudkill'],
    6: ['Chain Lightning', 'Arcane Gate'],
    7: ['Finger of Death', 'Teleport'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Meteor Swarm', 'Prismatic Wall'],
  },
  divination: {
    1: ['Magic Missile', 'Shield', 'Mage Armor'],
    2: ['Scorching Ray', 'Hold Person', 'Misty Step', 'Detect Thoughts'],
    3: ['Fireball', 'Counterspell', 'Hypnotic Pattern', 'Haste'],
    4: ['Ice Storm', 'Banishment', 'Arcane Eye'],
    5: ['Cone of Cold', 'Legend Lore', 'Wall of Force'],
    6: ['Chain Lightning'],
    7: ['Finger of Death'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Meteor Swarm', 'Foresight'],
  },
  enchantment: {
    1: ['Magic Missile', 'Shield', 'Mage Armor', "Tasha's Hideous Laughter"],
    2: ['Scorching Ray', 'Hold Person', 'Misty Step', 'Suggestion'],
    3: ['Fireball', 'Counterspell', 'Hypnotic Pattern', 'Haste'],
    4: ['Ice Storm', 'Banishment'],
    5: ['Cone of Cold', 'Hold Monster', 'Dominate Person'],
    6: ['Chain Lightning', 'Mass Suggestion'],
    7: ['Finger of Death'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Meteor Swarm'],
  },
  illusion: {
    1: ['Magic Missile', 'Shield', 'Mage Armor', 'Color Spray'],
    2: ['Scorching Ray', 'Mirror Image', 'Misty Step', 'Invisibility'],
    3: ['Fireball', 'Counterspell', 'Hypnotic Pattern', 'Haste'],
    4: ['Greater Invisibility', 'Phantasmal Killer', 'Ice Storm'],
    5: ['Cone of Cold', 'Seeming'],
    6: ['Chain Lightning'],
    7: ['Finger of Death', 'Simulacrum'],
    8: ['Sunburst'],
    9: ['Meteor Swarm', 'Weird'],
  },
  necromancy: {
    1: ['Magic Missile', 'Shield', 'Mage Armor'],
    2: ['Scorching Ray', 'Misty Step', 'Ray of Enfeeblement', 'Hold Person'],
    3: ['Fireball', 'Counterspell', 'Vampiric Touch', 'Hypnotic Pattern', 'Haste'],
    4: ['Blight', 'Banishment'],
    5: ['Cone of Cold', 'Wall of Force'],
    6: ['Chain Lightning', 'Eyebite'],
    7: ['Finger of Death'],
    8: ["Abi-Dalzim's Horrid Wilting", 'Dominate Monster'],
    9: ['Meteor Swarm', 'Prismatic Wall'],
  },
  transmutation: {
    1: ['Magic Missile', 'Shield', 'Mage Armor'],
    2: ['Scorching Ray', 'Misty Step', 'Enlarge/Reduce', 'Hold Person'],
    3: ['Fireball', 'Counterspell', 'Haste', 'Slow', 'Fly'],
    4: ['Polymorph', 'Ice Storm'],
    5: ['Cone of Cold', 'Telekinesis'],
    6: ['Disintegrate', 'Flesh to Stone'],
    7: ['Finger of Death'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Meteor Swarm', 'Prismatic Wall'],
  },
  'war-magic': {
    1: ['Magic Missile', 'Shield', 'Mage Armor', 'Absorb Elements'],
    2: ['Scorching Ray', 'Misty Step', 'Hold Person'],
    3: ['Fireball', 'Counterspell', 'Haste', 'Hypnotic Pattern'],
    4: ['Ice Storm', 'Banishment', 'Dimension Door'],
    5: ['Cone of Cold', 'Wall of Force'],
    6: ['Chain Lightning', 'Globe of Invulnerability'],
    7: ['Finger of Death'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Meteor Swarm', 'Prismatic Wall'],
  },
  chronurgy: {
    1: ['Magic Missile', 'Shield', 'Mage Armor'],
    2: ['Scorching Ray', 'Misty Step', 'Hold Person'],
    3: ['Fireball', 'Counterspell', 'Haste', 'Hypnotic Pattern'],
    4: ['Ice Storm', 'Banishment', 'Dimension Door'],
    5: ['Cone of Cold', 'Temporal Shunt', 'Wall of Force'],
    6: ['Chain Lightning'],
    7: ['Finger of Death', 'Teleport'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Time Ravage', 'Meteor Swarm'],
  },
  graviturgy: {
    1: ['Magic Missile', 'Shield', 'Mage Armor', 'Magnify Gravity'],
    2: ['Scorching Ray', 'Misty Step'],
    3: ['Fireball', 'Counterspell', 'Hypnotic Pattern', 'Haste'],
    4: ['Ice Storm', 'Banishment', 'Gravity Sinkhole'],
    5: ['Cone of Cold', 'Wall of Force'],
    6: ['Chain Lightning', 'Gravity Fissure'],
    7: ['Finger of Death', 'Reverse Gravity'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Meteor Swarm', 'Ravenous Void'],
  },
  bladesinging: {
    1: ['Magic Missile', 'Shield', 'Mage Armor', 'Absorb Elements'],
    2: ['Scorching Ray', 'Misty Step', 'Hold Person'],
    3: ['Fireball', 'Counterspell', 'Haste', 'Fly'],
    4: ['Ice Storm', 'Banishment', 'Dimension Door'],
    5: ['Cone of Cold', 'Wall of Force'],
    6: ['Chain Lightning', 'Globe of Invulnerability'],
    7: ['Finger of Death'],
    8: ['Sunburst', 'Dominate Monster'],
    9: ['Meteor Swarm', 'Prismatic Wall'],
  },
  scribes: GENERIC,
};

// -- prepared-spell planning --------------------------------------------------------------------------------------------------
// A Wizard prepares level + Int modifier spells again every day. LISTS below are candidate lists (what a table-ready subclass would
// like to have in the book); `planSpells` picks, at every level, the best-ranked candidates the slots allow, up to the class table,
// and writes the result as from/until windows. Judging fix: the old lists were the level-18 list with the high-level slots
// switched on, which put 1-3 spells over the table at levels 5, 8, 11 and 15 (COUNT_EXEMPT).
const modAt = (level) => (level < 4 ? 3 : level < 8 ? 4 : 5);
const prepared = (level) => level + modAt(level);
const maxSlotAt = (level) => Math.min(9, Math.ceil(level / 2));
/** Lower = prepared first. Identity spells of a subclass sit among the staples. */
const RANK = {
  Shield: 1,
  'Magic Missile': 2,
  'Mage Armor': 3,
  'Misty Step': 7,
  'Scorching Ray': 9.5,
  'Mirror Image': 5.5,
  Fireball: 4,
  Counterspell: 6,
  'Magnify Gravity': 7.5,
  'Absorb Elements': 8.2,
  'Vampiric Touch': 8.5,
  Haste: 9,
  "Tasha's Hideous Laughter": 9.5,
  'Hypnotic Pattern': 5,
  Web: 10.1,
  Slow: 10.2,
  Fly: 10.4,
  Suggestion: 10.5,
  'Hold Person': 8,
  'Enlarge/Reduce': 11,
  'Dispel Magic': 11.1,
  'Detect Thoughts': 11.2,
  Invisibility: 11.3,
  'Ray of Enfeeblement': 11.5,
  'Color Spray': 11.8,
  'Ice Storm': 12.5,
  Banishment: 10.5,
  'Greater Invisibility': 12.1,
  'Phantasmal Killer': 12.2,
  "Evard's Black Tentacles": 12.3,
  Blight: 12.4,
  Polymorph: 12.5,
  'Gravity Sinkhole': 12.6,
  'Summon Construct': 12.8,
  'Wall of Force': 13,
  'Arcane Eye': 13.3,
  Stoneskin: 13.5,
  'Cone of Cold': 14,
  'Temporal Shunt': 14,
  'Hold Monster': 14.1,
  Cloudkill: 14.2,
  'Dominate Person': 14.3,
  Seeming: 14.4,
  Telekinesis: 14.5,
  'Legend Lore': 14.6,
  'Dimension Door': 15,
  Disintegrate: 16.1,
  'Flesh to Stone': 16.2,
  'Mass Suggestion': 16.3,
  Eyebite: 16.4,
  'Globe of Invulnerability': 16.5,
  'Arcane Gate': 16.6,
  'Gravity Fissure': 16.7,
  'Chain Lightning': 16,
  'Finger of Death': 17,
  Simulacrum: 17.1,
  'Reverse Gravity': 17.2,
  Teleport: 18,
  "Abi-Dalzim's Horrid Wilting": 19.5,
  Sunburst: 19,
  'Dominate Monster': 20,
  'Time Ravage': 21.2,
  'Ravenous Void': 21.3,
  'Meteor Swarm': 21,
  'Prismatic Wall': 22,
  Weird: 21.5,
  Foresight: 21.6,
  'Burning Hands': 23,
};

/** Spell record from candidate lists: per level the top-ranked castable spells up to the prepared count minus `reserve`. */
function planSpells(lists, { reserve = () => 0, rank = {} } = {}) {
  const cand = [];
  for (const [l, names] of Object.entries(lists))
    for (const name of names) {
      const r = rank[name] ?? RANK[name];
      if (r === undefined) throw new Error(`no rank for "${name}"`);
      cand.push({ name, spellLevel: Number(l), rank: r });
    }
  cand.sort((a, b) => a.rank - b.rank);
  const levelsOf = new Map();
  for (let level = 1; level <= 20; level++) {
    const picks = cand
      .filter((c) => c.spellLevel <= maxSlotAt(level))
      .slice(0, Math.max(0, prepared(level) - reserve(level)));
    for (const c of picks) levelsOf.set(c.name, [...(levelsOf.get(c.name) ?? []), level]);
  }
  const SCORED = [2, 5, 8, 11, 15, 18];
  const rec = {};
  for (const c of cand) {
    const lv = levelsOf.get(c.name);
    if (!lv) continue;
    // a spell prepared, dropped and prepared again keeps one window: the run that covers most scored levels (the earlier on a tie)
    const runs = [];
    for (const l of lv) {
      const run = runs[runs.length - 1];
      if (run && run[run.length - 1] === l - 1) run.push(l);
      else runs.push([l]);
    }
    const score = (r) => r.filter((l) => SCORED.includes(l)).length;
    const best = runs.reduce((x, y) => (score(y) > score(x) ? y : x));
    const from = best[0];
    const until = best[best.length - 1];
    const entry =
      from === 1 && until === 20
        ? c.name
        : { name: c.name, from, ...(until < 20 ? { until } : {}) };
    (rec[c.spellLevel] ??= []).push(entry);
  }
  return rec;
}

// -- shared expression pieces
const HIT_DEX = 'clamp(spHit - 0.05 * (castMod - 2), 0.05, 0.95)'; // weapon attack with Dex +2 instead of Int
const SONG_UP = 'min(1, prof / encounters)'; // share of fights with Bladesong running (prof uses a day)
const SAVE_HALF = '(pFail + (1 - pFail) * 0.5)';
// share of rounds whose action is the Attack action or a cantrip, not a leveled spell (sustained day: 75% of the slots are cast, so
// 0.58 at 6, 0.5 at 8, 0.33 at 11, 0.25 at 15, 0.17 at 18): the only rounds where a Bladesinger's weapon attacks happen
const MELEE_ROUNDS = 'clamp(0.58 - 0.034 * (level - 6), 0.15, 0.6)';

const F = (name, from, per, source, extra = {}) => ({ name, from, ...extra, per, source });

const subs = {
  abjuration: {
    subclass: 'School of Abjuration',
    source: 'PHB',
    note: 'Skipped: Abjuration Savant (copy cost halved, no axis), Improved Abjuration (10: proficiency on Counterspell and Dispel checks; the model has no check rolls). Arcane Ward is valued as extra hit points per fight that Projected Ward then splits with allies.',
    features: [
      F(
        'Arcane Ward',
        2,
        {
          survivability: '(2 * level + mod + 4) / fightRounds * if(level >= 6, 0.6, 1)',
          support: 'if(level >= 6, (2 * level + mod + 4) / fightRounds * 0.4, 0)',
        },
        'Abjuration 2: ward of 2 x wizard level + Int mod hit points, regains 2 x spell level per abjuration spell (about 4 a fight); Projected Ward (6): the same pool absorbs damage to a creature within 30 ft, so 40% goes to allies',
      ),
      F(
        'Spell Resistance',
        14,
        { survivability: 'incoming * 0.17' },
        'Abjuration 14: advantage on saves against spells and resistance to spell damage; spells are about a quarter of incoming damage, resistance halves it and advantage cuts the save-based part',
      ),
    ],
  },
  conjuration: {
    rank: { Web: 7.9 },
    subclass: 'School of Conjuration',
    source: 'PHB',
    note: 'Skipped: Conjuration Savant (copy cost), Focused Conjuration (10: concentration cannot be broken by damage; the model never breaks concentration for any build). Minor Conjuration is a small craft utility.',
    features: [
      F(
        'Minor Conjuration',
        2,
        { utility: '0.5 * craft' },
        'Conjuration 2: conjure an inanimate object up to 3 ft and 10 lb for an hour (crafting rubric, half of the minimum)',
      ),
      F(
        'Benign Transposition',
        6,
        { mobility: 'teleport30' },
        'Conjuration 6: action, teleport 30 ft or swap with a willing creature; recharges on a long rest or any conjuration spell of level 1+, so once per fight (teleport30 = 30 ft x 1 use / 10); the swap is not counted extra',
      ),
      F(
        'Durable Summons',
        14,
        { support: '30 / fightRounds * 0.5' },
        'Conjuration 14: each summoned creature has 30 temporary hit points; half counted, summons are attacked only part of the time',
      ),
    ],
  },
  divination: {
    subclass: 'School of Divination',
    source: 'PHB',
    note: 'Skipped: Divination Savant (copy cost). Portent is valued as control only (a forced failed save: each use turns a passed save of the benchmark enemy into a lock of about 1.2 rounds); using it on ally attacks or checks is the same size and not added. Expert Divination (6) is Arcane Recovery +4 spell levels in the casting recovery.',
    recovery: 'ceil(level / 2) + if(level >= 6, 4, 0)',
    pools: [{ id: 'portent', per: 'long', n: 'if(level >= 14, 3, 2)', from: 2 }],
    features: [
      F(
        'Portent',
        2,
        { control: 'enemyDpr * 1.2 * (1 - pFail)' },
        'Divination 2: two d20 rolled each long rest replace any attack, save or check (three at 14, Greater Portent), one per turn',
        { pool: 'portent' },
      ),
      F(
        'The Third Eye',
        10,
        { utility: '1.5 * explore' },
        'Divination 10: darkvision 60 ft, ethereal sight, read any language or see invisibility 10 ft, one choice per rest',
      ),
    ],
  },
  enchantment: {
    subclass: 'School of Enchantment',
    source: 'PHB',
    note: 'Skipped: Enchantment Savant (copy cost). Split Enchantment is a partial credit (a second creature exists only in some fights, the benchmark has one target). The prepared list favours the school (Hideous Laughter and Suggestion before Scorching Ray and Haste).',
    rank: { "Tasha's Hideous Laughter": 5.5, Suggestion: 7.5, 'Scorching Ray': 11.5 },
    features: [
      F(
        'Hypnotic Gaze',
        2,
        { control: '0.3 * pFail * enemyDpr' },
        'Enchantment 2: action, Wis save or one creature within 5 ft is charmed, incapacitated, speed 0, maintained by the action each turn, ends on damage; about a third of a lock because allies must not hit it and it needs melee reach (5 ft)',
        { lane: 'action', rounds: 3, laneRounds: 3 },
      ),
      F(
        'Instinctive Charm',
        6,
        { survivability: 'pFail * incoming / enemyAttacks' },
        'Enchantment 6: reaction, an attacker within 30 ft makes a Wis save or must attack the nearest other creature; one attack diverted',
        { lane: 'reaction' },
      ),
      F(
        'Split Enchantment',
        10,
        { control: '0.3 * pFail * enemyDpr' },
        'Enchantment 10: a single-target enchantment spell of 1st level or higher targets a second creature; counted as 0.3 of a lock at the benchmark',
        { rounds: 2, maxPerFight: 1 },
      ),
      F(
        'Alter Memories',
        14,
        { utility: '2 * social' },
        'Enchantment 14: charmed creature unaware of the charm, can be made to forget time spent charmed (social 1-3 rubric: 2)',
      ),
    ],
  },
  evocation: {
    subclass: 'School of Evocation',
    source: 'PHB',
    note: 'Anchor build: Intelligence 16, 18 at 4, 20 at 8. Damage spells match the legacy casters.ts list; Empowered Evocation (10) adds Int to one damage roll, Overchannel (14) maximises one 5th-level-or-lower spell a day, Arcane Recovery once a day, Mage Armor cast every morning. Skipped: Evocation Savant, Sculpt Spells (2) and Potent Cantrip (6): the model has no friendly fire to sculpt away and the listed cantrips are attack rolls with no save to halve.',
    features: [],
    rank: {
      'Scorching Ray': 4.5,
      'Burning Hands': 7.5,
      Counterspell: 9.4,
      'Hypnotic Pattern': 9.2,
    }, // damage first: the evocation staples, one hold at 5
    casting: { maximize: { from: 14, maxSlot: 5 } },
    riders: [
      {
        name: 'Empowered Evocation',
        from: 10,
        to: 'damage',
        school: 'Evocation',
        add: 'castMod',
        source:
          'Evocation 10: add Intelligence modifier to one damage roll of any wizard evocation spell',
      },
    ],
  },
  illusion: {
    subclass: 'School of Illusion',
    source: 'PHB',
    note: 'Skipped: Illusion Savant (copy cost). Minor Illusion is the free extra cantrip, so it is not in the five-cantrip list (the cantrip count stays the class table).',
    cantrips: ILLUSION_CANTRIPS,
    pools: [{ id: 'illusory-self', per: 'short', n: '1', from: 10 }],
    features: [
      F(
        'Improved Minor Illusion',
        2,
        { utility: 'utilCantrip' },
        'Illusion 2: Minor Illusion known free of the cantrip count, sound and image in one casting',
      ),
      F(
        'Malleable Illusions',
        6,
        { utility: '0.5' },
        'Illusion 6: action to change an illusion of 1 minute or longer',
      ),
      F(
        'Illusory Self',
        10,
        { survivability: 'incoming / enemyAttacks' },
        'Illusion 10: reaction, one attack against you automatically misses; once per short or long rest (3 a day)',
        { lane: 'reaction', pool: 'illusory-self' },
      ),
      F(
        'Illusory Reality',
        14,
        { utility: '1.5' },
        'Illusion 14: bonus action, one inanimate nonmagical object of an illusion becomes real for 1 minute (bridge, door, wall; cannot harm)',
      ),
    ],
  },
  necromancy: {
    subclass: 'School of Necromancy',
    source: 'PHB',
    note: 'Animate Dead is not listed (it takes one of the prepared spells from level 6, a reserved slot): the feature below values the army directly. Skipped: Necromancy Savant, Command Undead (14: undead enemies are rare in the benchmark, worth about nothing on any axis). The undead are assumed to last about three fights (9 rounds) of a day before they fall and need a new slot.',
    cantrips: NECRO_CANTRIPS,
    // Animate Dead is prepared from 6 (Undead Thralls only adds it to the book): one prepared spell, valued by the feature below
    reserve: (level) => (level >= 6 ? 1 : 0),
    pools: [{ id: 'thralls', per: 'long', n: '9', from: 6 }],
    features: [
      F(
        'Grim Harvest',
        2,
        { survivability: '0.8 * 0.5 * 3 * maxSlot / fightRounds' },
        'Necromancy 2: once per turn on killing a creature with a spell of 1st level or higher regain 2 x spell level hit points, 3 x for necromancy spells; about one kill in two fights, a spell around the top slot level',
      ),
      F(
        'Undead Thralls',
        6,
        {
          damage:
            '(2 + (maxSlot >= 4) * 2) * clamp(0.05 * (25 - tgtAc), 0.05, 0.95) * (3.5 + 2 + prof)',
          support: '(2 + (maxSlot >= 4) * 2) * (13 + level) / fightRounds * 0.3',
        },
        'Necromancy 6: Animate Dead raises one extra undead (2 with a 3rd-level slot, 4 with a 4th), each with +wizard level hit points and +proficiency on weapon damage; skeleton +4 to hit, 1d6+2 damage, 13 + level hit points; 30% of the hit points count as protection of allies',
        { pool: 'thralls' },
      ),
      F(
        'Inured to Undeath',
        10,
        { survivability: 'incoming / 10' },
        'Necromancy 10: resistance to necrotic damage (one named type: a tenth of incoming); the hit point maximum clause is worth nothing here',
      ),
    ],
  },
  transmutation: {
    subclass: 'School of Transmutation',
    source: 'PHB',
    note: "Skipped: Transmutation Savant (copy cost). Transmuter's Stone is taken as damage resistance on yourself (a tenth of incoming) plus half a point of utility for the darkvision option; Master Transmuter is one use a day so Panacea and Restore Life are both half credit.",
    pools: [
      { id: 'shapechanger', per: 'short', n: '1', from: 10 },
      { id: 'panacea', per: 'long', n: '1', from: 14 },
    ],
    features: [
      F(
        'Minor Alchemy',
        2,
        { utility: '0.5 * craft' },
        'Transmutation 2: change one object between wood, stone, iron, copper, silver for an hour',
      ),
      F(
        "Transmuter's Stone",
        6,
        { survivability: 'incoming / 10', utility: '0.5 * explore' },
        'Transmutation 6: stone gives darkvision 60, +10 ft speed, Con save proficiency or resistance to one energy type; resistance taken, darkvision is the swap option',
      ),
      F(
        'Shapechanger',
        10,
        { survivability: '34 / fightRounds' },
        'Transmutation 10: Polymorph on yourself without a slot, CR 1 beast (brown bear 34 hit points as a temporary pool), once per short or long rest',
        { lane: 'action', pool: 'shapechanger', rounds: 3 },
      ),
      F(
        'Master Transmuter',
        14,
        { support: '0.8 * hp * 0.5', utility: '0.5 * 3' },
        'Transmutation 14: action, consume the stone: Panacea heals a creature fully, Restore Life casts raise dead, Major Transformation, Restore Youth; one a day, so half credit each',
        { lane: 'action', pool: 'panacea' },
      ),
    ],
  },
  'war-magic': {
    subclass: 'War Magic',
    source: 'XGE',
    note: 'Nothing skipped; Tactical Wit and Arcane Deflection are small. Power Surge is about three uses a day (one after a long rest, one per short rest ended with none).',
    pools: [{ id: 'power-surge', per: 'long', n: '3', from: 6 }],
    features: [
      F(
        'Arcane Deflection',
        2,
        { survivability: '0.12 * incoming' },
        'War Magic 2: reaction, +2 AC against one attack or +4 on one save, then only cantrips until the end of your next turn; once a fight',
        { lane: 'reaction', maxPerFight: 1 },
      ),
      F(
        'Tactical Wit',
        2,
        { survivability: '0.04 * incoming' },
        'War Magic 2: Int mod added to initiative (acting first more often)',
      ),
      F(
        'Power Surge',
        6,
        { damage: '0.85 * level / 2' },
        'War Magic 6: once per turn spend a surge for extra force damage equal to half the wizard level; about 3 surges a day',
        { pool: 'power-surge' },
      ),
      F(
        'Durable Magic',
        10,
        { survivability: '0.7 * (2 * acValue + 0.025 * incoming)' },
        'War Magic 10: +2 AC and +2 on all saves while concentrating (about 70% of rounds)',
      ),
      F(
        'Deflecting Shroud',
        14,
        { damage: 'level / 2 * T' },
        'War Magic 14: Arcane Deflection also deals force damage of half the wizard level to up to three creatures within 60 ft',
        { lane: 'reaction', maxPerFight: 1 },
      ),
    ],
  },
  chronurgy: {
    subclass: 'Chronurgy Magic',
    source: 'EGW',
    note: 'Nothing skipped. Chronal Shift and Convergent Future are valued as control (a rerolled passed save, a forced fail); Temporal Awareness as a small survivability share. Arcane Abeyance is one extra Fireball-class action per short rest.',
    pools: [
      { id: 'chronal-shift', per: 'long', n: '2', from: 2 },
      { id: 'stasis', per: 'long', n: 'max(1, mod)', from: 6 },
      { id: 'abeyance', per: 'short', n: '1', from: 10 },
      { id: 'convergent', per: 'long', n: '2', from: 14 },
    ],
    features: [
      F(
        'Chronal Shift',
        2,
        { control: '(1 - pFail) * pFail * enemyDpr * 1.2' },
        'Chronurgy 2: reaction, force a reroll of an attack, save or check after seeing it, twice per long rest; a passed enemy save (1 - pFail) turns into a fail on the reroll (pFail), about 1.2 rounds of denial (judging fix: it was pFail x 0.8, a forced fail)',
        { lane: 'reaction', pool: 'chronal-shift' },
      ),
      F(
        'Temporal Awareness',
        2,
        { survivability: '0.04 * incoming' },
        'Chronurgy 2: Int mod added to initiative',
      ),
      F(
        'Momentary Stasis',
        6,
        { control: '0.3 * pFail * enemyDpr' },
        'Chronurgy 6: action, Con save or a Large or smaller creature is incapacitated with speed 0 until the end of your next turn or until it takes damage (the party ends it); Int mod uses per long rest; 0.3 of a round like Hypnotic Gaze, which also ends on damage (judging fix: it was 0.6)',
        { lane: 'action', pool: 'stasis' },
      ),
      F(
        'Arcane Abeyance',
        10,
        { damage: 'max(0, (5 + slotLevel) * 3.5 * ' + SAVE_HALF + ' * T - 0.6 * allyDpr)' },
        'Chronurgy 10: store a spell cast with a 4th-level or lower slot in a bead; a creature holding it spends its ACTION to release it, so the Fireball-class spell is not a free action: worth the spell minus most of an ally action (0.6 allyDpr), once per short rest (judging fix: it was a whole extra action)',
        { lane: 'extra', slot: 3, pool: 'abeyance', maxPerFight: 1 },
      ),
      F(
        'Convergent Future',
        14,
        { control: 'enemyDpr * 1.0 * (1 - pFail)' },
        'Chronurgy 14: reaction, ignore a roll within 60 ft and set it to the needed number or one less; exhaustion per use limits it to about two a day',
        { lane: 'reaction', pool: 'convergent' },
      ),
    ],
  },
  graviturgy: {
    subclass: 'Graviturgy Magic',
    source: 'EGW',
    note: 'Nothing skipped. Adjust Density is static mobility and utility (its concentration is not modelled). Event Horizon is once per long rest or a 3rd-level slot: two uses a day.',
    pools: [
      { id: 'violent-attraction', per: 'long', n: 'max(1, mod)', from: 10 },
      { id: 'event-horizon', per: 'long', n: '2', from: 14 },
    ],
    features: [
      F(
        'Adjust Density',
        2,
        { mobility: '0.5', utility: '0.5' },
        'Graviturgy 2: action, halve (ally +10 ft speed, half credit as moving an ally) or double an object or creature weight for a minute',
      ),
      F(
        'Gravity Well',
        6,
        { control: '0.06 * enemyDpr' },
        'Graviturgy 6: whenever a spell hits or a save fails, move the target 5 ft (forced movement)',
      ),
      F(
        'Violent Attraction',
        10,
        { support: '5.5' },
        'Graviturgy 10: reaction, an ally weapon hit within 60 ft deals an extra 1d10 (or 2d10 to a fall); Int mod uses per long rest',
        { lane: 'reaction', pool: 'violent-attraction' },
      ),
      F(
        'Event Horizon',
        14,
        { damage: '11 * ' + SAVE_HALF + ' * T', control: '0.3 * pFail * enemyDpr * T' },
        'Graviturgy 14: action, concentration, 30 ft aura for a minute: 2d10 force on a failed Str save and speed 0, half and double movement cost on a save; one long-rest use plus one more from a 3rd-level slot',
        { lane: 'action', conc: true, rounds: 3, pool: 'event-horizon' },
      ),
    ],
  },
  bladesinging: {
    subclass: 'Bladesinging',
    source: 'TCE',
    note: 'Dex 14 (+2) weapon: a one-handed finesse sword (d8), no fighting style. Mage Armor (13 + Dex) in the spell list is the base AC, Bladesong adds Int mod. Bladesong has prof uses a day, so the AC share is min(1, prof / 6 fights). The concentration bonus is worth nothing here (concentration never breaks in the model).',
    pools: [{ id: 'bladesong', per: 'long', n: 'prof', from: 2 }],
    features: [
      F(
        'Training in War and Song',
        2,
        { utility: 'skill' },
        'Bladesinging 2: Performance skill proficiency (light armor and one weapon add nothing to the six axes)',
      ),
      F(
        'Bladesong',
        2,
        { survivability: 'mod * acValue' },
        'Bladesinging 2: bonus action, 1 minute, +Int mod AC (minimum 1), prof uses per long rest',
        { lane: 'bonus', pool: 'bladesong', rounds: 3 },
      ),
      F(
        'Bladesong speed',
        2,
        { mobility: SONG_UP },
        'Bladesinging 2: +10 ft walking speed while Bladesong runs (1 point, in the fights where it runs)',
      ),
      F(
        'Extra Attack',
        6,
        { damage: HIT_DEX + ' * (4.5 + 2) * ' + MELEE_ROUNDS },
        'Bladesinging 6: attack twice, one attack may be a cantrip: cantrip plus a d8 + Dex weapon attack on the rounds the Action is the Attack action, not a leveled spell (MELEE_ROUNDS: judging fix, it was counted every round)',
        { lane: 'extra' },
      ),
      F(
        'Song of Defense',
        10,
        { survivability: 'min(5 * slotLevel, incoming / hitsTaken) * ' + SONG_UP },
        'Bladesinging 10: reaction, spend a slot to reduce damage by 5 x slot level while Bladesong runs',
        { lane: 'reaction', slot: 1 },
      ),
      F(
        'Song of Victory',
        14,
        { damage: 'castMod * ' + HIT_DEX + ' * ' + SONG_UP + ' * ' + MELEE_ROUNDS },
        'Bladesinging 14: Int mod to melee weapon damage while Bladesong runs (one weapon attack a round, on the rounds the Action is the Attack action: MELEE_ROUNDS)',
      ),
    ],
  },
  scribes: {
    subclass: 'Order of Scribes',
    source: 'TCE',
    note: 'Skipped: Awakened Spellbook damage-type swap (the benchmark has no resistances), One with the Word Arcana advantage. Master Scrivener is the daily L1-2 scroll, valued as +2 recovered spell levels.',
    recovery: 'ceil(level / 2) + if(level >= 10, 2, 0)',
    pools: [{ id: 'one-with-the-word', per: 'long', n: '1', from: 14 }],
    features: [
      F(
        'Wizardly Quill and Awakened Spellbook',
        2,
        { utility: '0.5 * craft + 0.5' },
        'Order of Scribes 2: inkless quill (copy a spell in 2 minutes a level, erase text), book as focus, one ritual at the normal casting time per long rest',
      ),
      F(
        'Manifest Mind',
        6,
        { utility: '1.5 * explore', survivability: '0.05 * incoming' },
        'Order of Scribes 6: bonus action, a spectral mind 60 ft away that sees, hears and has darkvision, spells can be cast from its space (range and cover), prof uses a day',
      ),
      F(
        'One with the Word',
        14,
        { survivability: '2 * incoming / hitsTaken' },
        'Order of Scribes 14: reaction, prevent all damage from one hit while the mind is manifested, at the cost of spellbook spells for 1d6 days; once per long rest, kept for a big hit',
        { lane: 'reaction', pool: 'one-with-the-word' },
      ),
    ],
  },
};

const ORDER = [
  'abjuration',
  'conjuration',
  'divination',
  'enchantment',
  'evocation',
  'illusion',
  'necromancy',
  'transmutation',
  'war-magic',
  'chronurgy',
  'graviturgy',
  'bladesinging',
  'scribes',
];

const builds = ORDER.map((key) => {
  const s = subs[key];
  const lists = LISTS[key];
  const casting = { ...base.casting, ...(s.casting ?? {}) };
  if (s.recovery) casting.recovery = s.recovery;
  const spells = {
    0: s.cantrips ?? CANTRIPS,
    ...planSpells(lists, { reserve: s.reserve, rank: s.rank }),
  };
  return {
    id: `wizard-${key}`,
    class: 'Wizard',
    subclass: s.subclass,
    source: s.source,
    note: s.note,
    chassis: base.chassis,
    resources: { casting, pools: s.pools ?? [] },
    spells,
    features: [...base.features, ...s.features],
    riders: s.riders ?? [],
  };
});

fs.writeFileSync(out, JSON.stringify(builds, null, 2) + '\n');
console.log(`wrote ${builds.length} builds`);
