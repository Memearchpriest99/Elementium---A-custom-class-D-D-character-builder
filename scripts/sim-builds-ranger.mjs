// Generates src/sim/v2/builds/ranger.json: one build per Ranger subclass (2014 database, every source).
// Run: node scripts/sim-builds-ranger.mjs   (then npx prettier --write src/sim/v2/builds/ranger.json)
// Rules: docs/sim-v2.md and src/sim/v2/BUILD_AUTHORING.md. Standard array, Dex 16 (+2 at 4 and 8), Wis 14, Archery longbow,
// studded leather, no feats, no items. PHB class (Favored Enemy, Natural Explorer, Hunter's Mark); the 2014 Ranger has no cantrips.
// Spells known come from the class table (2 at 2, 4 at 5, 5 at 7, 7 at 11, 9 at 15, 10 at 17); subclass spells are free extras.
import fs from 'node:fs';
import path from 'node:path';

const pAny = 'if(attacks >= 2, 1 - (1 - hit) * (1 - hit), hit)'; // at least one weapon hit in the Attack action
const perHit = 'incoming / max(hitsTaken, 0.01)'; // damage of one enemy hit on the ranger
const f = (name, from, per, source, extra = {}) => ({ name, from, ...extra, per, source });

// [from, until, spells known, highest spell level]
const WINDOWS = [
  [2, 2, 2, 1],
  [3, 4, 3, 1],
  [5, 6, 4, 2],
  [7, 8, 5, 2],
  [9, 10, 6, 3],
  [11, 12, 7, 3],
  [13, 14, 8, 4],
  [15, 16, 9, 4],
  [17, 20, 10, 5],
];
const PRIORITY = [
  ["Hunter's Mark", 1],
  ['Cure Wounds', 1],
  ['Pass without Trace', 2],
  ['Spike Growth', 2],
  ['Lightning Arrow', 3],
  ['Conjure Animals', 3],
  ['Absorb Elements', 1],
  ['Freedom of Movement', 4],
  ['Conjure Woodland Beings', 4],
  ['Swift Quiver', 5],
];
function buildSpells(sub) {
  const granted = (lvl) => new Set(sub.filter((o) => o[2] <= lvl).map((o) => o[0]));
  const ranges = new Map();
  const add = (name, lvl, from, until) => {
    const key = `${name}|${lvl}`;
    const list = ranges.get(key) ?? [];
    const last = list[list.length - 1];
    if (last && last[1] + 1 === from) last[1] = until;
    else list.push([from, until]);
    ranges.set(key, list);
  };
  for (const [from, until, count, maxLvl] of WINDOWS) {
    const g = granted(from);
    let n = 0;
    for (const [name, lvl] of PRIORITY) {
      if (n >= count) break;
      if (lvl > maxLvl || g.has(name)) continue;
      add(name, lvl, from, until);
      n++;
    }
  }
  for (const [name, lvl, from] of sub) add(name, lvl, from, 20);
  const spells = {};
  for (const [key, list] of ranges) {
    const [name, lvl] = key.split('|');
    for (const [from, until] of list) {
      const ref =
        from === 1 && until === 20 ? name : { name, from, ...(until < 20 ? { until } : {}) };
      (spells[lvl] ??= []).push(ref);
    }
  }
  return Object.fromEntries(Object.entries(spells).sort(([a], [b]) => a - b));
}

function base(id, subclass, source, note, subSpells, extraFeatures, extraPools = []) {
  return {
    id,
    class: 'Ranger',
    subclass,
    source,
    note,
    chassis: {
      hitDie: 10,
      mainAbility: 'dex',
      ac: [
        { from: 1, value: 15 },
        { from: 4, value: 16 },
        { from: 8, value: 17 },
      ],
      saves: ['str', 'dex'],
      attacks: [
        { from: 1, value: 1 },
        { from: 5, value: 2 },
      ],
      weapon: { die: 4.5, atk: 2 },
    },
    resources: {
      casting: { class: 'Ranger', progression: 'half', ability: 'wis' },
      pools: [...extraPools],
    },
    spells: buildSpells(subSpells),
    features: [
      f(
        'Ranger skills',
        1,
        { utility: '3 * skill' },
        'Ranger 1: three skills from the class list (armor, weapons and tools are not scored)',
      ),
      f(
        'Favored Enemy',
        1,
        { utility: 'language * (1 + (level >= 6) + (level >= 14)) + 0.5 * social' },
        'Ranger 1 (PHB): advantage on Survival to track and Intelligence checks to recall the chosen type, one language; a new type and language at 6 and 14',
      ),
      f(
        'Natural Explorer',
        1,
        {
          utility: 'explore * (1.5 + 0.5 * (level >= 6) + 0.5 * (level >= 10))',
          mobility: 'ignore * 0.5',
        },
        'Ranger 1 (PHB): favored terrain doubles proficiency on Int and Wis checks, ignores difficult terrain, no getting lost, double foraging, stealth at normal pace; more terrains at 6 and 10; the terrain is one of several, so half a point of ignored terrain',
      ),
      f(
        'Primeval Awareness',
        3,
        { utility: 'explore' },
        'Ranger 3 (PHB): expend a slot to sense aberrations, celestials, dragons, elementals, fey, fiends and undead within 1 mile (detection feature = 1)',
      ),
      f(
        'Land’s Stride',
        8,
        { mobility: 'ignore' },
        'Ranger 8: moving through nonmagical difficult terrain costs no extra movement and plants do not hinder you (ignore terrain = 1)',
      ),
      f(
        'Hide in Plain Sight',
        10,
        { utility: 'explore * 2' },
        'Ranger 10: camouflage for +10 to Stealth when still, after a minute of preparation (stealth feature, between 1 and 3)',
      ),
      f(
        'Vanish',
        14,
        { utility: 'explore * 1.5', damage: 'attacks * (strikeAdv - strike) * 0.35' },
        'Ranger 14: Hide as a bonus action and cannot be tracked by nonmagical means; the hidden attack has advantage when cover is available, about a third of the rounds',
      ),
      f(
        'Feral Senses',
        18,
        { utility: 'explore * 1.5' },
        'Ranger 18: no disadvantage against creatures you cannot see within 30 ft and you know where invisible creatures are (senses feature)',
      ),
      ...extraFeatures,
    ],
  };
}

const builds = [
  base(
    'ranger-beast-master',
    'Beast Master',
    'PHB',
    'Longbow, Archery, a wolf as the Ranger’s Companion (the original PHB companion, the one Exceptional Training, Bestial Fury and Share Spells are written for). The companion needs the ranger to give up attacks to command it, so net damage is small until Bestial Fury. Skipped as worth nothing: Share Spells (level 15, hardly any self-target spell on the list).',
    [],
    [
      f(
        "Ranger's Companion (attack)",
        3,
        {
          damage:
            'max(0, 0.9 * (1 + (level >= 11)) * ((hit - 0.1 + 0.5 * (hitAdv - hit)) * (7 + prof) + (crit + 0.5 * (critAdv - crit)) * 5) - (strike + max(hit, spHit) * 3.5) * max(1, attacks - 1))',
          control: 'hitAdv * 0.35 * enemyDpr * 0.25',
        },
        "Beast Master 3, 11: wolf bite 2d4+2 plus the proficiency bonus (added to attacks and damage) with Pack Tactics advantage half the time (it needs an ally next to the target), prone on a failed DC 11 Str save (about a third fail, prone worth a quarter of a round of enemy damage); commanding it costs the ranger's action before level 5 and all but one attack at 5+ (with that attack's Hunter's Mark die), two bites from 11 (Bestial Fury); the wolf has no Archery bonus (hit - 0.1) and is down about one round in ten (hit points 4 x level)",
      ),
      f(
        "Ranger's Companion (presence)",
        3,
        { survivability: 'incoming * 0.1', utility: '2 * craft' },
        'Beast Master 3: hit points 4 x ranger level, the beast draws a tenth of the attacks; scout, carrier and tracker, a companion (rubric 1-3, counted 2)',
      ),
      f(
        'Exceptional Training',
        7,
        { damage: 'attacks * (strikeAdv - strike) * 0.3' },
        'Beast Master 7: bonus action to command Dash, Disengage or Help on turns the beast does not attack; Help gives the ranger advantage when it is adjacent, about a third of the rounds',
        { lane: 'bonus' },
      ),
    ],
  ),
  base(
    'ranger-hunter',
    'Hunter',
    'PHB',
    'Longbow, Archery. Hunter’s Prey: Colossus Slayer; Defensive Tactics: Multiattack Defense; Multiattack: Volley; Superior Hunter’s Defense: Evasion (the usual picks, damage focused). The untaken options (Giant Killer, Horde Breaker, Escape the Horde, Steel Will, Whirlwind Attack, Stand Against the Tide, Uncanny Dodge) are alternatives and not scored.',
    [],
    [
      f(
        'Colossus Slayer',
        3,
        { damage: `${'(' + 'if(attacks >= 2, 1 - (1 - hit) * (1 - hit), hit)' + ')'} * 4.5 * 0.9` },
        'Hunter 3: +1d8 once a turn on a weapon hit against a creature below its maximum hit points (all but the first attack of a fight)',
      ),
      f(
        'Multiattack Defense',
        7,
        { survivability: `0.2 * (enemyAttacks - 1) * enemyHit * ${perHit}` },
        'Hunter 7: after a creature hits you, +4 AC against its other attacks that turn; each of its later attacks hits 20% less often',
      ),
      f(
        'Volley',
        11,
        { damage: 'max(0, T - attacks) * strike' },
        'Hunter 11: action, one ranged attack against every creature within 10 ft of a point; only better than the Attack action when there are more targets than attacks (group fights; nothing against one target)',
      ),
      f(
        'Evasion',
        15,
        { survivability: 'incoming * 0.25 * 0.4 * 0.5' },
        'Hunter 15: no damage on a successful Dex save and half on a failure; a quarter of damage is saves, 40% of them Dex, evasion removes half of that damage',
      ),
    ],
  ),
  base(
    'ranger-gloom-stalker',
    'Gloom Stalker',
    'XGE',
    'Longbow, Archery, ambush opener. Skipped as worth nothing: Iron Mind is counted as extra Wis save proficiency; Umbral Sight invisibility only in darkness (counted as the darkvision feature).',
    [
      ['Disguise Self', 1, 3],
      ['Rope Trick', 2, 5],
      ['Fear', 3, 9],
      ['Greater Invisibility', 4, 13],
      ['Seeming', 5, 17],
    ],
    [
      f(
        'Dread Ambusher',
        3,
        { damage: 'strike + hit * 4.5', mobility: '0.3' },
        'Gloom Stalker 3: first turn of each combat +10 ft speed and one more weapon attack that deals +1d8; a fight of three rounds counts it once; initiative +Wis mod (not scored)',
        { rounds: 1, maxPerFight: 1 },
      ),
      f(
        'Umbral Sight',
        3,
        { utility: 'explore * 2', survivability: 'incoming * 0.03' },
        'Gloom Stalker 3: darkvision 60 ft and invisible to darkvision creatures while in darkness (senses and stealth features)',
      ),
      f(
        'Iron Mind',
        7,
        { survivability: 'incoming * 0.25 * prof / 40 / saveFail' },
        'Gloom Stalker 7: proficiency in Wisdom saves, the most dangerous save (a sixth of save proficiencies, counted double)',
      ),
      f(
        "Stalker's Flurry",
        11,
        {
          damage:
            'if(attacks >= 3, 1 - hit * hit * hit, if(attacks >= 2, 1 - hit * hit, 1 - hit)) * strike',
        },
        'Gloom Stalker 11: once a turn, a miss with a weapon attack lets you make another weapon attack',
      ),
      f(
        'Shadowy Dodge',
        15,
        { survivability: `${perHit} * (enemyHit - enemyHit * enemyHit)` },
        'Gloom Stalker 15: reaction, impose disadvantage on an attack roll without advantage (one attack a round; a hit chance p falls to p squared)',
        { lane: 'reaction' },
      ),
    ],
  ),
  base(
    'ranger-horizon-walker',
    'Horizon Walker',
    'XGE',
    'Longbow, Archery. Skipped as worth nothing: Detect Portal is a half-point exploration feature (counted). Distant Strike is melee-and-ranged agnostic (10 ft teleport before each attack).',
    [
      ['Protection from Evil and Good', 1, 3],
      ['Misty Step', 2, 5],
      ['Haste', 3, 9],
      ['Banishment', 4, 13],
      ['Teleportation Circle', 5, 17],
    ],
    [
      f(
        'Detect Portal',
        3,
        { utility: 'explore * 0.5' },
        'Horizon Walker 3: sense the nearest planar portal within 1 mile, once a short rest (rare detection, half a point)',
      ),
      f(
        'Planar Warrior',
        3,
        {
          damage: `${'if(attacks >= 2, 1 - (1 - hit) * (1 - hit), hit)'} * 4.5 * (1 + (level >= 11))`,
        },
        'Horizon Walker 3, 11: bonus action, the next hit this turn against a creature within 30 ft is force damage with +1d8 (2d8 at 11)',
        { lane: 'bonus' },
      ),
      f(
        'Ethereal Step',
        7,
        { mobility: 'ignore * 2 * 0.5' },
        'Horizon Walker 7: bonus action etherealness until the end of the turn once a short rest; moves through creatures and objects (ignore terrain and opportunity attacks, 2 points, used in about half the fights: one use a short rest, three rests over six fights)',
        { lane: 'bonus', maxPerFight: 1 },
      ),
      f(
        'Distant Strike',
        11,
        { mobility: 'attacks + ignore', damage: '(T - 1) / 2 * strike' },
        'Horizon Walker 11: teleport up to 10 ft before each attack (10 ft x attacks, and opportunity attacks ignored); a third attack against a third creature when two different creatures are attacked (group fights only)',
      ),
      f(
        'Spectral Defense',
        15,
        { survivability: `${perHit} * 0.5 * min(1, hitsTaken)` },
        'Horizon Walker 15: reaction, resistance to all damage of one attack that turn',
        { lane: 'reaction' },
      ),
    ],
  ),
  base(
    'ranger-monster-slayer',
    'Monster Slayer',
    'XGE',
    "Longbow, Archery. Slayer's Prey is renewed every fight (bonus action). Skipped as worth nothing: Hunter's Sense beyond the knowledge point.",
    [
      ['Protection from Evil and Good', 1, 3],
      ['Zone of Truth', 2, 5],
      ['Magic Circle', 3, 9],
      ['Banishment', 4, 13],
      ['Hold Monster', 5, 17],
    ],
    [
      f(
        'Hunter’s Sense',
        3,
        { utility: 'social' },
        'Monster Slayer 3: learn the immunities, resistances and vulnerabilities of a creature within 60 ft, Wis mod uses (knowledge feature = 1)',
      ),
      f(
        "Slayer's Prey",
        3,
        { damage: `${'if(attacks >= 2, 1 - (1 - hit) * (1 - hit), hit)'} * 3.5` },
        'Monster Slayer 3: bonus action, the first weapon hit each turn on the chosen target deals +1d6; lasts until a rest, redesignated once a fight',
        { lane: 'bonus', pool: 'prey', rounds: 3 },
      ),
      f(
        'Supernatural Defense',
        7,
        { survivability: 'incoming * 0.25 * 3.5 / 20 * 0.5' },
        'Monster Slayer 7: +1d6 on saves forced by your prey and on escaping its grapple (a quarter of damage is saves, half of it from the prey)',
      ),
      f(
        "Magic-User's Nemesis",
        11,
        { control: '0.25 * enemyDpr * pFail' },
        'Monster Slayer 11: reaction, Wis save against your DC or a spell or teleport fails; once a short rest; enemy casters are rare (same as the Counterspell valuation, weighted by the fail chance)',
        { lane: 'reaction', maxPerFight: 1 },
      ),
      f(
        "Slayer's Counter",
        15,
        { damage: 'strike * 0.3', survivability: 'incoming * 0.25 * 3.5 / 20 * 0.25' },
        'Monster Slayer 15: when the prey forces a save, reaction attack just before the save, and a hit adds to it; saves from the prey are rare, a third of the rounds',
        { lane: 'reaction' },
      ),
    ],
    [{ id: 'prey', per: 'encounter', n: '1', from: 3 }],
  ),
  base(
    'ranger-fey-wanderer',
    'Fey Wanderer',
    'TCE',
    'Longbow, Archery. Summon Fey from Fey Reinforcements is scored by a feature, not as a spell. Skipped as worth nothing: the Feywild gift (cosmetic).',
    [
      ['Charm Person', 1, 3],
      ['Misty Step', 2, 5],
      ['Dispel Magic', 3, 9],
      ['Dimension Door', 4, 13],
      ['Mislead', 5, 17],
    ],
    [
      f(
        'Dreadful Strikes',
        3,
        { damage: `${'if(attacks >= 2, 1 - (1 - hit) * (1 - hit), hit)'} * (2.5 + (level >= 11))` },
        'Fey Wanderer 3, 11: +1d4 psychic once a turn on a weapon hit, 1d6 from level 11',
      ),
      f(
        'Otherworldly Glamour',
        3,
        { utility: 'skill + social' },
        'Fey Wanderer 3: Charisma checks gain the Wis modifier, and one more skill (Deception, Performance or Persuasion): a skill and a social feature',
      ),
      f(
        'Beguiling Twist',
        7,
        { survivability: 'incoming * 0.03', control: '0.15 * enemyDpr * pFail' },
        'Fey Wanderer 7: advantage on saves against charm and fear; reaction, when a creature within 120 ft saves against charm or fear, charm or frighten another creature (Wis save); needs such a save first, so a seventh of the rounds',
        { lane: 'reaction' },
      ),
      f(
        'Fey Reinforcements',
        11,
        { damage: 'spHit * 9.5', control: '0.1 * enemyTotal' },
        'Fey Wanderer 11: summon fey once a long rest with no slot and no concentration for 1 minute; a 3rd-level fey spirit, 1d6 + 3 + 3 per hit; it occupies attackers (a tenth of enemy damage)',
        { lane: 'action', pool: 'reinforce', rounds: 3 },
      ),
      f(
        'Misty Wanderer',
        15,
        { mobility: '30 * max(1, castMod) / encounters / 10 * 1.5' },
        'Fey Wanderer 15: misty step without a slot Wis mod times a long rest, and one willing creature within 5 ft comes along (30 ft x uses per fight, allies counted half)',
      ),
    ],
    [{ id: 'reinforce', per: 'long', n: '1', from: 11 }],
  ),
  base(
    'ranger-swarmkeeper',
    'Swarmkeeper',
    'TCE',
    'Longbow, Archery; Gathered Swarm used for its damage. Skipped as worth nothing: Mighty Swarm half cover (the swarm is used once a turn, for damage).',
    [
      ['Faerie Fire', 1, 3],
      ['Web', 2, 5],
      ['Gaseous Form', 3, 9],
      ['Arcane Eye', 4, 13],
      ['Insect Plague', 5, 17],
    ],
    [
      f(
        'Gathered Swarm',
        3,
        { damage: `${'if(attacks >= 2, 1 - (1 - hit) * (1 - hit), hit)'} * (3.5 + (level >= 11))` },
        'Swarmkeeper 3, 11: once a turn after a hit the swarm adds 1d6 piercing (1d8 at 11); the other options (push 15 ft, move yourself 5 ft) are not scored',
      ),
      f(
        'Mage Hand (swarm)',
        3,
        { utility: 'utilCantrip' },
        'Swarmkeeper 3: learn mage hand (utility cantrip = 0.5)',
      ),
      f(
        'Writhing Tide',
        7,
        { mobility: '1 * min(1, prof / encounters)' },
        'Swarmkeeper 7: bonus action, fly 10 ft and hover for 1 minute, prof times a long rest (10 ft of effective speed = 1 point, used in prof of six fights)',
        { lane: 'bonus' },
      ),
      f(
        'Mighty Swarm',
        11,
        { control: '0.05 * enemyDpr' },
        'Swarmkeeper 11: a creature that fails the Strength save against the swarm is also knocked prone (only when the push option is chosen, so a twentieth of enemy damage)',
      ),
      f(
        'Swarming Dispersal',
        15,
        {
          survivability: `${perHit} * 0.5 * min(1, hitsTaken) * min(1, prof / encounters)`,
          mobility: '30 / 10 * min(1, prof / encounters)',
        },
        'Swarmkeeper 15: reaction, resistance to one instance of damage and teleport 30 ft, prof times a long rest (used in prof of six fights)',
        { lane: 'reaction' },
      ),
    ],
  ),
  base(
    'ranger-drakewarden',
    'Drakewarden',
    'FTD',
    'Longbow, Archery, the drake commanded as a bonus action every round (the stat block is not in the snapshot: a Small dragon with a bite of 1d6 + 2 + proficiency piercing at the spell attack modifier). The summon itself is one action a day and is not scored. Thaumaturgy and Draconic are the Draconic Gift.',
    [],
    [
      f(
        'Drake Companion',
        3,
        {
          damage:
            'spHit * (3.5 + 2 + prof + 3.5 * ((level >= 7) + (level >= 15))) + spCrit * (3.5 + 3.5 * ((level >= 7) + (level >= 15)))',
          survivability: 'incoming * 0.1',
          utility: 'craft',
        },
        'Drakewarden 3, 7, 15: bonus action to command the drake to bite, 1d6 + 2 + PB, plus 1d6 elemental (Magic Fang, 7), 2d6 in all with Empowered Bite (15, "for a total of 2d6 extra damage"); hit points 5 + 5 x ranger level soak a tenth of the attacks; a companion (rubric 1-3, counted 1)',
        { lane: 'bonus' },
      ),
      f(
        'Draconic Gift',
        3,
        { utility: 'utilCantrip + language' },
        'Drakewarden 3: thaumaturgy (utility cantrip) and Draconic or another language',
      ),
      f(
        'Bond of Fang and Scale',
        7,
        { mobility: '1', survivability: 'incoming / 10' },
        'Drakewarden 7: the winged drake is a mount (40 ft, 1 point; it cannot fly while ridden before 15) and you resist one chosen damage type (rubric: one named type is a tenth of incoming)',
      ),
      f(
        "Drake's Breath",
        11,
        { damage: 'T * 7 * (4 + (level >= 15)) * (pFail + (1 - pFail) * 0.5)' },
        'Drakewarden 11, 15: action, 30-ft cone, Dex save, 8d6 (10d6 at 15), half on a success; once a long rest, again with a 3rd-level slot (only the free use is scored)',
        { lane: 'action', pool: 'breath' },
      ),
      f(
        'Perfected Bond',
        15,
        {
          mobility: '4',
          survivability: `${perHit} * 0.5 * min(1, hitsTaken) * min(1, prof / encounters)`,
        },
        'Drakewarden 15: Large drake can fly while ridden (40 ft fly = 4 points); Reflexive Resistance, reaction, resistance to one instance of damage, prof times a long rest',
      ),
    ],
    [{ id: 'breath', per: 'long', n: '1', from: 11 }],
  ),
];

const out = path.join(import.meta.dirname, '..', 'src', 'sim', 'v2', 'builds', 'ranger.json');
fs.writeFileSync(out, JSON.stringify(builds, null, 2) + '\n');
console.log(`wrote ${builds.length} builds to ${out}`);
