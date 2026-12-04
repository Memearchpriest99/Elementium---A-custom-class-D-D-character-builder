// Generates src/sim/v2/builds/paladin.json: one build per Paladin subclass (2014 database, every source).
// Run: node scripts/sim-builds-paladin.mjs   (then npx prettier --write src/sim/v2/builds/paladin.json)
// Rules: docs/sim-v2.md and src/sim/v2/BUILD_AUTHORING.md. Standard array, Str 16 (+2 at 4 and 8), Cha 14, Dueling, chain mail and
// shield (plate from 5), no feats, no items. Prepared = level / 2 + Cha mod (2); oath spells are free extras.
import fs from 'node:fs';
import path from 'node:path';

// -- shared expressions ------------------------------------------------------------------------------------------------
const pAny = 'if(attacks >= 2, 1 - (1 - hit) * (1 - hit), hit)'; // at least one weapon hit in the Attack action
const pCritAny = 'if(attacks >= 2, 1 - (1 - crit) * (1 - crit), crit)';
const perHit = 'incoming / max(hitsTaken, 0.01)'; // damage of one enemy hit on the paladin
const allyShare = 'allies * enemyTotal / 4'; // enemy damage that lands on the three allies
const f = (name, from, per, source, extra = {}) => ({ name, from, ...extra, per, source });

// -- prepared list (non-oath) by window ----------------------------------------------------------------------------------
// [from, until, prepared count, highest spell level]; prepared = floor(level / 2) + 2 (Cha 14), taken at the window start.
const WINDOWS = [
  [2, 4, 3, 1],
  [5, 7, 4, 2],
  [8, 10, 6, 2],
  [11, 14, 7, 3],
  [15, 17, 9, 4],
  [18, 20, 11, 5],
];
const PRIORITY = [
  ['Bless', 1],
  ['Command', 1],
  ['Cure Wounds', 1],
  ['Aid', 2],
  ['Revivify', 3],
  ['Dispel Magic', 3],
  ['Shield of Faith', 1],
  ['Lesser Restoration', 2],
  ['Banishment', 4],
  ['Death Ward', 4],
  ['Circle of Power', 5],
  ['Destructive Wave', 5],
];
// oath spells: [spell, level, granted at paladin level]
function buildSpells(oath) {
  const granted = (lvl) => new Set(oath.filter((o) => o[2] <= lvl).map((o) => o[0]));
  const ranges = new Map(); // "name|level" -> [[from, until]]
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
  for (const [name, lvl, from] of oath) add(name, lvl, from, 20);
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

// -- shared base ------------------------------------------------------------------------------------------------------
function base(id, subclass, source, note, oath, extraFeatures, extraPools = []) {
  return {
    id,
    class: 'Paladin',
    subclass,
    source,
    note,
    chassis: {
      hitDie: 10,
      mainAbility: 'str',
      ac: [
        { from: 1, value: 18 },
        { from: 5, value: 20 },
      ],
      saves: ['wis', 'cha'],
      attacks: [
        { from: 1, value: 1 },
        { from: 5, value: 2 },
      ],
      weapon: { die: 4.5, flat: 2, atk: 0 },
    },
    resources: {
      casting: { class: 'Paladin', progression: 'half', ability: 'cha' },
      pools: [
        { id: 'lay-on-hands', per: 'long', n: '6', from: 1 },
        { id: 'channel', per: 'short', n: '1', from: 3 },
        ...extraPools,
      ],
    },
    spells: buildSpells(oath),
    features: [
      f(
        'Paladin skills',
        1,
        { utility: '2 * skill' },
        'Paladin 1: two skills from the class list (tools and armor are not scored)',
      ),
      f(
        'Divine Sense',
        1,
        { utility: 'explore' },
        'Paladin 1: detect celestials, fiends and undead within 60 ft, 1 + Cha mod uses (detection feature = 1)',
      ),
      f(
        'Lay on Hands',
        1,
        { support: '5 * level / 6 * 0.8 * 0.75', survivability: '5 * level / 6 * 0.8 * 0.25' },
        'Paladin 1: pool of 5 x level hit points; six equal uses over the day; three quarters to allies, a quarter to itself',
        { lane: 'action', pool: 'lay-on-hands' },
      ),
      f(
        'Divine Smite',
        2,
        { damage: `(1 + min(slotLevel, 4)) * 4.5 * (${pAny} + ${pCritAny})` },
        'Paladin 2: expend a slot after a weapon hit, 2d8 radiant at 1st level + 1d8 per slot level above 1st (max 5d8), dice doubled on a crit; once a round',
        { slot: 1 },
      ),
      f(
        'Aura of Protection',
        6,
        {
          survivability: 'incoming * 0.25 * castMod * 0.05 * 2',
          support: `${allyShare} * 0.25 * castMod * 0.05 * 2`,
        },
        'Paladin 6: +Cha mod (2 at Cha 14) to saves for self and friends within 10 ft (30 ft at 18); a quarter of damage is saves, each +1 is 5%, doubled for the conditions a save avoids',
      ),
      f(
        'Aura of Courage',
        10,
        { survivability: 'incoming * 0.03', support: `${allyShare} * 0.03` },
        'Paladin 10: you and friends within 10 ft (30 ft at 18) cannot be frightened; fear is rare, so a small share of enemy damage',
      ),
      f(
        'Improved Divine Smite',
        11,
        { damage: `attacks * (hit + crit) * 4.5` },
        'Paladin 11: every melee weapon hit deals +1d8 radiant (dice doubled on a crit)',
      ),
      ...extraFeatures,
    ],
  };
}

const turn = (cond, name, level, source) =>
  f(
    name,
    level,
    { control: `T * enemyDpr * pFail * 0.3 * ${cond}`, survivability: `incoming * 0.05 * ${cond}` },
    source,
    { lane: 'action', pool: 'channel', rounds: 3 },
  );

const builds = [
  base(
    'paladin-devotion',
    'Oath of Devotion',
    'PHB',
    'Dueling longsword and shield. Skipped as worth nothing on the six axes: Holy Nimbus (level 20, out of scored range). Purity of Spirit is a permanent protection from evil and good (disadvantage from six creature types, about a third of enemies).',
    [
      ['Protection from Evil and Good', 1, 3],
      ['Sanctuary', 1, 3],
      ['Lesser Restoration', 2, 5],
      ['Zone of Truth', 2, 5],
      ['Beacon of Hope', 3, 9],
      ['Dispel Magic', 3, 9],
      ['Freedom of Movement', 4, 13],
      ['Guardian of Faith', 4, 13],
      ['Commune', 5, 17],
      ['Flame Strike', 5, 17],
    ],
    [
      f(
        'Sacred Weapon',
        3,
        { damage: 'action * castMod * 0.05 / max(hit, 0.05)' },
        'Devotion 3 (Channel Divinity): +Cha mod to attack rolls with the weapon for 1 minute; each +1 is 5% more hits',
        { lane: 'action', pool: 'channel', rounds: 3 },
      ),
      turn(
        '0.3',
        'Turn the Unholy',
        3,
        'Devotion 3 (Channel Divinity): fiends and undead within 30 ft, Wis save, turned 1 minute; about 30% of enemies are those types',
      ),
      f(
        'Aura of Devotion',
        7,
        { survivability: 'incoming * 0.03', support: `${allyShare} * 0.03` },
        'Devotion 7: you and friends within 10 ft (30 ft at 18) cannot be charmed',
      ),
      f(
        'Purity of Spirit',
        15,
        { survivability: 'incoming * 0.3 * 0.25' },
        'Devotion 15: always under protection from evil and good: disadvantage on attacks from aberrations, celestials, elementals, fey, fiends and undead (about 30% of enemies, disadvantage worth about a quarter of their damage)',
      ),
    ],
  ),
  base(
    'paladin-ancients',
    'Oath of the Ancients',
    'PHB',
    'Dueling longsword and shield. Skipped as worth nothing: Elder Champion (level 20). Undying Sentinel also ends aging, which is worth nothing here.',
    [
      ['Ensnaring Strike', 1, 3],
      ['Speak with Animals', 1, 3],
      ['Moonbeam', 2, 5],
      ['Misty Step', 2, 5],
      ['Plant Growth', 3, 9],
      ['Protection from Energy', 3, 9],
      ['Ice Storm', 4, 13],
      ['Stoneskin', 4, 13],
      ['Commune with Nature', 5, 17],
      ['Tree Stride', 5, 17],
    ],
    [
      f(
        "Nature's Wrath",
        3,
        { control: 'enemyDpr * pFail * 0.8 * 0.6' },
        'Ancients 3 (Channel Divinity): one creature within 10 ft, Str or Dex save (its choice, so the better save is used: 0.8 of the fail chance), restrained with repeat saves',
        { lane: 'action', pool: 'channel', rounds: 2 },
      ),
      turn(
        '0.15',
        'Turn the Faithless',
        3,
        'Ancients 3 (Channel Divinity): fey and fiends within 30 ft, Wis save, turned; only about 15% of enemies are those types',
      ),
      f(
        'Aura of Warding',
        7,
        {
          survivability: 'incoming * 0.2 * 0.5',
          support: `${allyShare} * 0.2 * 0.5`,
        },
        'Ancients 7: you and friends within 10 ft (30 ft at 18) have resistance to spell damage; spell damage is part of the 25% that comes from saving-throw effects (saveShare), so it is about 20% of enemy damage (was 30%, above the whole save share); resistance halves it',
      ),
      f(
        'Undying Sentinel',
        15,
        { survivability: 'hp * 0.3 / dayRounds' },
        'Ancients 15: once per long rest drop to 1 hit point instead of 0; worth about a third of the hit point pool spread over the day',
      ),
    ],
  ),
  base(
    'paladin-vengeance',
    'Oath of Vengeance',
    'PHB',
    'Dueling longsword and shield; Vow of Enmity is the Channel Divinity used every fight. Skipped as worth nothing: Avenging Angel (level 20).',
    [
      ['Bane', 1, 3],
      ["Hunter's Mark", 1, 3],
      ['Hold Person', 2, 5],
      ['Misty Step', 2, 5],
      ['Haste', 3, 9],
      ['Protection from Energy', 3, 9],
      ['Banishment', 4, 13],
      ['Dimension Door', 4, 13],
      ['Hold Monster', 5, 17],
      ['Scrying', 5, 17],
    ],
    [
      f(
        'Abjure Enemy',
        3,
        { control: 'enemyDpr * pFail * 0.5' },
        'Vengeance 3 (Channel Divinity): one creature within 60 ft, Wis save (disadvantage for fiends and undead), frightened with speed 0 for 1 minute or until damaged; half a round of its damage denied while it is held',
        { lane: 'action', pool: 'channel', rounds: 2 },
      ),
      f(
        'Vow of Enmity',
        3,
        { damage: 'attacks * (strikeAdv - strike)' },
        'Vengeance 3 (Channel Divinity, bonus action): advantage on attack rolls against one creature for 1 minute',
        { lane: 'bonus', pool: 'channel', rounds: 3 },
      ),
      f(
        'Relentless Avenger',
        7,
        { mobility: 'speed / 2 / 10 * 0.5' },
        'Vengeance 7: after an opportunity attack hit, move up to half speed without provoking; one use a fight at best (half)',
      ),
      f(
        'Soul of Vengeance',
        15,
        { damage: 'strikeAdv * 0.5' },
        'Vengeance 15: reaction melee attack when the creature under your Vow of Enmity attacks (advantage from the Vow); about half the rounds it is in reach',
        { lane: 'reaction', rounds: 1 },
      ),
    ],
  ),
  base(
    'paladin-oathbreaker',
    'Oathbreaker',
    'DMG',
    'Dueling longsword and shield, Dreadful Aspect as the Channel Divinity. Skipped as worth nothing: Control Undead (target CR must be below the paladin level and undead are rare minions), Dread Lord (level 20).',
    [
      ['Hellish Rebuke', 1, 3],
      ['Inflict Wounds', 1, 3],
      ['Crown of Madness', 2, 5],
      ['Darkness', 2, 5],
      ['Animate Dead', 3, 9],
      ['Bestow Curse', 3, 9],
      ['Blight', 4, 13],
      ['Confusion', 4, 13],
      ['Contagion', 5, 17],
      ['Dominate Person', 5, 17],
    ],
    [
      f(
        'Dreadful Aspect',
        3,
        { control: 'enemyTotal * pFail * 0.4' },
        'Oathbreaker 3 (Channel Divinity): all creatures of your choice within 30 ft, Wis save, frightened for 1 minute (disadvantage on attacks while it sees you); 0.4 of their damage denied',
        { lane: 'action', pool: 'channel', rounds: 3 },
      ),
      f(
        'Aura of Hate',
        7,
        { damage: 'attacks * hit * max(castMod, 1)' },
        'Oathbreaker 7: melee weapon damage + Cha mod (min 1) for you (and fiends and undead within 10 ft, ignored); 30 ft at 18',
      ),
      f(
        'Supernatural Resistance',
        15,
        { survivability: 'incoming / 3 * 0.75' },
        'Oathbreaker 15: resistance to bludgeoning, piercing and slashing from nonmagical weapons; rubric: weapon damage is a third of incoming, 0.75 because some enemy attacks are magical',
      ),
    ],
  ),
  base(
    'paladin-crown',
    'Oath of the Crown',
    'SCAG',
    'Dueling longsword and shield, the Crown as a protector: Turn the Tide healing and Divine Allegiance. Skipped as worth nothing: Exalted Champion (level 20).',
    [
      ['Command', 1, 3],
      ['Compelled Duel', 1, 3],
      ['Warding Bond', 2, 5],
      ['Zone of Truth', 2, 5],
      ['Aura of Vitality', 3, 9],
      ['Spirit Guardians', 3, 9],
      ['Banishment', 4, 13],
      ['Guardian of Faith', 4, 13],
      ['Circle of Power', 5, 17],
      ['Geas', 5, 17],
    ],
    [
      f(
        'Champion Challenge',
        3,
        { control: 'enemyTotal * pFail * 0.1' },
        'Crown 3 (Channel Divinity, bonus action): creatures within 30 ft, Wis save, cannot willingly move more than 30 ft away; keeps enemies engaged, a tenth of their damage denied',
        { lane: 'bonus', pool: 'channel', rounds: 3 },
      ),
      f(
        'Turn the Tide',
        3,
        {
          support: '(3.5 + castMod) * 0.8 * allies * 0.5 * 0.75',
          survivability: '(3.5 + castMod) * 0.8 * 0.5',
        },
        'Crown 3 (Channel Divinity, bonus action): creatures within 30 ft with half hit points or fewer regain 1d6 + Cha mod; half of the creatures qualify',
        { lane: 'bonus', pool: 'channel' },
      ),
      f(
        'Divine Allegiance',
        7,
        { support: 'enemyDpr / enemyAttacks * 0.2' },
        'Crown 7: reaction, take the damage of a creature within 5 ft instead; the paladin has the largest pool and healing, so net value is 0.2 of one enemy attack (half the rounds an adjacent ally is hit, 0.65 hit chance, the rest because the paladin pays)',
        { lane: 'reaction' },
      ),
      f(
        'Unyielding Spirit',
        15,
        { survivability: 'incoming * 0.05' },
        'Crown 15: advantage on saving throws against paralyzed and stunned (rare but deadly)',
      ),
    ],
  ),
  base(
    'paladin-conquest',
    'Oath of Conquest',
    'XGE',
    'Dueling longsword and shield, fear-control paladin. Skipped as worth nothing: Invincible Conqueror (level 20).',
    [
      ['Armor of Agathys', 1, 3],
      ['Command', 1, 3],
      ['Hold Person', 2, 5],
      ['Spiritual Weapon', 2, 5],
      ['Bestow Curse', 3, 9],
      ['Fear', 3, 9],
      ['Dominate Beast', 4, 13],
      ['Stoneskin', 4, 13],
      ['Cloudkill', 5, 17],
      ['Dominate Person', 5, 17],
    ],
    [
      f(
        'Conquering Presence',
        3,
        { control: 'enemyTotal * pFail * 0.4' },
        'Conquest 3 (Channel Divinity): creatures of your choice within 30 ft, Wis save, frightened for 1 minute (repeat saves): 0.4 of their damage denied',
        { lane: 'action', pool: 'channel', rounds: 3 },
      ),
      f(
        'Guided Strike',
        3,
        { damage: 'strike * (1 - hit) / max(hit, 0.05)' },
        'Conquest 3 (Channel Divinity): +10 to one attack roll after seeing it, turning a miss into a hit; one use a fight',
        { pool: 'channel', maxPerFight: 1 },
      ),
      f(
        'Aura of Conquest',
        7,
        { damage: 'floor(level / 2) * 0.4', control: 'enemyDpr * 0.15' },
        'Conquest 7: frightened creatures within 10 ft (30 ft at 18) have speed 0 and take psychic damage equal to half the paladin level each turn; applies when Conquering Presence or Fear is active, about 40% of the rounds',
      ),
      f(
        'Scornful Rebuke',
        15,
        { damage: 'max(castMod, 1) * hitsTaken' },
        'Conquest 15: a creature that hits you takes psychic damage equal to your Cha mod (min 1)',
      ),
    ],
  ),
  base(
    'paladin-redemption',
    'Oath of Redemption',
    'XGE',
    'Dueling longsword and shield, the healer-protector paladin. Skipped as worth nothing: Emissary of Redemption (level 20).',
    [
      ['Sanctuary', 1, 3],
      ['Sleep', 1, 3],
      ['Calm Emotions', 2, 5],
      ['Hold Person', 2, 5],
      ['Counterspell', 3, 9],
      ['Hypnotic Pattern', 3, 9],
      ["Otiluke's Resilient Sphere", 4, 13],
      ['Stoneskin', 4, 13],
      ['Hold Monster', 5, 17],
      ['Wall of Force', 5, 17],
    ],
    [
      f(
        'Emissary of Peace',
        3,
        { utility: 'social' },
        'Redemption 3 (Channel Divinity): +5 to Persuasion checks for 10 minutes (social feature = 1)',
      ),
      f(
        'Rebuke the Violent',
        3,
        { damage: 'enemyDpr / enemyAttacks * (0.5 + 0.5 * pFail) * 0.5' },
        'Redemption 3 (Channel Divinity, reaction): an attacker within 30 ft that damaged another creature takes the same radiant damage (half on a save); half the attacks are aimed at allies',
        { lane: 'reaction', pool: 'channel' },
      ),
      f(
        'Aura of the Guardian',
        7,
        { support: 'enemyDpr / enemyAttacks * 0.2' },
        'Redemption 7: reaction, take the damage of a creature within 10 ft (30 ft at 18) instead; net 0.2 of one enemy attack, as Divine Allegiance',
        { lane: 'reaction' },
      ),
      f(
        'Protective Spirit',
        15,
        { survivability: '(3.5 + level / 2) * 0.8 * 0.5' },
        'Redemption 15: regain 1d6 + half the paladin level at the end of your turn when below half hit points; about half the rounds',
      ),
    ],
  ),
  base(
    'paladin-glory',
    'Oath of Glory',
    'TCE',
    'Dueling longsword and shield, the athletic leader. Skipped as worth nothing: Living Legend (level 20).',
    [
      ['Guiding Bolt', 1, 3],
      ['Heroism', 1, 3],
      ['Enhance Ability', 2, 5],
      ['Magic Weapon', 2, 5],
      ['Haste', 3, 9],
      ['Protection from Energy', 3, 9],
      ['Compulsion', 4, 13],
      ['Freedom of Movement', 4, 13],
      ['Commune', 5, 17],
      ['Flame Strike', 5, 17],
    ],
    [
      f(
        'Peerless Athlete',
        3,
        { mobility: '0.5', utility: '0.5' },
        'Glory 3 (Channel Divinity, bonus action): 10 minutes of advantage on Athletics and Acrobatics, double lifting, +10 ft jumps (half a point of mobility and of utility)',
      ),
      f(
        'Inspiring Smite',
        3,
        { support: '(9 + level) * 0.8 * 0.75', survivability: '(9 + level) * 0.8 * 0.25' },
        'Glory 3 (Channel Divinity, bonus action after a Divine Smite): 2d8 + paladin level temporary hit points divided among creatures within 30 ft; three quarters to allies',
        { lane: 'bonus', pool: 'channel' },
      ),
      f(
        'Aura of Alacrity',
        7,
        { mobility: '1 + 0.5 * if(level >= 18, 3, 2)' },
        'Glory 7: walking speed +10 ft (1 point); allies that start within 5 ft (30 ft at 18) gain +10 ft, counted half for two allies (three at 18)',
      ),
      f(
        'Glorious Defense',
        15,
        {
          survivability: 'castMod * 0.05 * enemyDpr / enemyAttacks * 0.5',
          damage: 'strike * 0.4 * 0.5',
        },
        'Glory 15: reaction, +Cha mod to the AC of you or an ally within 10 ft against one hit, and a weapon attack at the attacker if it misses; Cha mod uses a long rest',
        { lane: 'reaction' },
      ),
    ],
  ),
  base(
    'paladin-watchers',
    'Oath of the Watchers',
    'TCE',
    'Dueling longsword and shield, the extraplanar hunter. Skipped as worth nothing: Mortal Bulwark (level 20). Watchers oath spells include rituals (Alarm, Detect Magic) that a paladin must cast with a slot.',
    [
      ['Alarm', 1, 3],
      ['Detect Magic', 1, 3],
      ['Moonbeam', 2, 5],
      ['See Invisibility', 2, 5],
      ['Counterspell', 3, 9],
      ['Nondetection', 3, 9],
      ['Aura of Purity', 4, 13],
      ['Banishment', 4, 13],
      ['Hold Monster', 5, 17],
      ['Scrying', 5, 17],
    ],
    [
      f(
        "Watcher's Will",
        3,
        {
          survivability: 'incoming * 0.1',
          support: `${allyShare} * 0.1 * max(0, min(castMod, allies) - 1)`,
        },
        'Watchers 3 (Channel Divinity): up to Cha mod creatures (2) have advantage on Int, Wis and Cha saves for 1 minute; mental saves are a small share of damage but carry the worst conditions',
        { lane: 'action', pool: 'channel', rounds: 3 },
      ),
      turn(
        '0.3',
        'Abjure the Extraplanar',
        3,
        'Watchers 3 (Channel Divinity): aberrations, celestials, elementals, fey and fiends within 30 ft, Wis save, turned; about 30% of enemies',
      ),
      f(
        'Aura of the Sentinel',
        7,
        { support: 'allies * allyDpr * prof / 20 * 0.5 / fightRounds' },
        'Watchers 7: you and chosen creatures within 10 ft (30 ft at 18) add the proficiency bonus to initiative; acting first is worth half a round of ally damage a fight at prof/20',
      ),
      f(
        'Vigilant Rebuke',
        15,
        { damage: '(9 + castMod) * 0.3' },
        'Watchers 15: reaction when you or a creature within 30 ft succeeds on an Int, Wis or Cha save, 2d8 + Cha mod force to the cause; prof times a long rest, about a third of fights have such a save',
        { lane: 'reaction' },
      ),
    ],
  ),
];

const out = path.join(import.meta.dirname, '..', 'src', 'sim', 'v2', 'builds', 'paladin.json');
fs.writeFileSync(out, JSON.stringify(builds, null, 2) + '\n');
console.log(`wrote ${builds.length} builds to ${out}`);
