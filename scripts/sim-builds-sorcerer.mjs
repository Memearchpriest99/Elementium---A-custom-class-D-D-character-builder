// Generates src/sim/v2/builds/sorcerer.json: one build per Sorcerous Origin (Draconic, Wild Magic, Divine Soul, Shadow, Storm,
// Aberrant Mind, Clockwork Soul, Lunar). Run: node scripts/sim-builds-sorcerer.mjs && npx prettier --write src/sim/v2/builds/sorcerer.json
// Contract: docs/sim-v2.md, src/sim/v2/BUILD_AUTHORING.md. Standard array, Cha 16 then +2 at 4 and 8, no feats, no items.
import { perLevel, plan, spellRecord, writeBuilds } from './sim-builds-druid-sorcerer-lib.mjs';

/** Spells known (Sorcerer table). Free origin spells do not count. */
const KNOWN = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15];
const known = (level) => KNOWN[level - 1];
/** Cantrips known: 4, 5 at level 4, 6 at level 10. */
const CANTRIPS = [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6];

const casting = (bonusCantrips = 0) => ({
  class: 'Sorcerer',
  progression: 'full',
  ability: 'cha',
  // Font of Magic, Flexible Casting: about a third of the sorcery points become slots
  recovery: 'floor(level / 4)',
  quicken: 3,
  ...(bonusCantrips ? { cantrips: perLevel((l) => CANTRIPS[l - 1] + bonusCantrips) } : {}),
});

const SP = (extra = '') => `level * 2 / 3${extra}`;
const pools = (...more) => [{ id: 'sorcery', per: 'long', n: SP(), from: 2 }, ...more];
const common = [
  {
    name: 'Sorcerer skills',
    per: { utility: '2 * skill' },
    source:
      'Sorcerer 1: two skills from the class list (background excluded); no tool, no language, no ritual casting',
  },
  {
    name: 'Magical Guidance',
    from: 5,
    per: { utility: '0.5' },
    source:
      'Sorcerer 5 (optional): spend 1 sorcery point to reroll a failed ability check; half a utility point',
  },
  {
    name: 'Twinned Spell',
    from: 3,
    lane: 'free',
    pool: 'sorcery',
    cost: 3,
    rounds: 3,
    per: { control: '0.3 * pFail * (enemyDpr + allies * allyDpr * (advGain + 0.15))' },
    source:
      'Sorcerer 3 Metamagic: a single-target spell hits a second creature for sorcery points equal to its level (a 2nd or 3rd level hold, slow, banishment or polymorph: 3 points); counted as a Hold Person-like effect at 0.3 of the pFail-weighted denial',
  },
  {
    name: 'Empowered Spell',
    from: 10,
    lane: 'free',
    pool: 'sorcery',
    rounds: 1,
    per: { damage: 'castMod * 0.5' },
    source:
      'Sorcerer 10 Metamagic: 1 sorcery point rerolls up to Charisma-modifier damage dice (the low ones: about 0.5 gained per die rerolled once dice that stay are counted)',
  },
  {
    name: 'Subtle Spell',
    from: 17,
    per: { utility: 'social' },
    source:
      'Sorcerer 17 Metamagic: casts without somatic or verbal components (social and stealth use, immune to counterspell); Quickened Spell is the casting.quicken entry (level 3)',
  },
];

const TAIL = [
  'Ice Storm',
  'Chromatic Orb',
  'Polymorph',
  'Hypnotic Pattern',
  'Fly',
  'Dimension Door',
];
const GENERIC = [
  'Shield',
  'Magic Missile',
  'Misty Step',
  'Hold Person',
  'Fireball',
  'Counterspell',
  'Haste',
  'Banishment',
  'Cone of Cold',
  'Chain Lightning',
  'Finger of Death',
  'Sunburst',
  'Meteor Swarm',
  'Dimension Door',
  'Polymorph',
  ...TAIL,
];
const lists = (front, drop = [], armor = true) => [
  ...(armor ? [...front.slice(0, 2), 'Mage Armor', ...front.slice(2)] : front),
  ...GENERIC.filter((n) => !front.includes(n) && !drop.includes(n) && n !== 'Mage Armor'),
];

const builds = [];
const stdChassis = (ac = 12) => ({ hitDie: 6, mainAbility: 'cha', ac, saves: ['con', 'cha'] });
const CANTRIPS_STD = [
  'Fire Bolt',
  'Prestidigitation',
  'Mage Hand',
  'Minor Illusion',
  'Light',
  'Message',
];

// ============================================================ Draconic (anchor, red dragon)
{
  const picks = plan(
    lists(
      [
        'Magic Missile',
        'Shield',
        'Burning Hands',
        'Scorching Ray',
        'Fireball',
        'Misty Step',
        'Hold Person',
        'Ice Storm',
        'Counterspell',
        'Cone of Cold',
        'Chain Lightning',
        'Finger of Death',
        'Sunburst',
        'Meteor Swarm',
        'Haste',
      ],
      [],
      false,
    ),
    known,
    ['Sorcerer'],
  );
  builds.push({
    id: 'sorcerer-draconic',
    class: 'Sorcerer',
    subclass: 'Draconic Bloodline',
    source: 'PHB',
    note: 'Anchor: red dragon ancestry, Charisma 16/18/20. Damage spells are the legacy casters.ts list (best damage spell per level, so it stays near the legacy sorcerer); the list now respects the spells-known table and keeps Shield, Misty Step, Hold Person, Counterspell. Metamagic: Quickened and Twinned at 3, Empowered at 10, Subtle at 17. Draconic Resilience is hpPerLevel 1 and AC 13 + Dex 15. Draconic Presence costs 5 sorcery points (control zone). Speaking Draconic and doubled Charisma checks with dragons are 0.5 utility.',
    chassis: { ...stdChassis(15), hpPerLevel: 1 },
    resources: {
      casting: casting(),
      pools: pools({ id: 'presence', per: 'long', n: '2', from: 18 }),
    },
    spells: spellRecord(CANTRIPS_STD, picks),
    features: [
      ...common,
      {
        name: 'Dragon Ancestor',
        per: { utility: 'language + 0.25' },
        source:
          'Draconic 1: speak, read and write Draconic; double proficiency on Charisma checks with dragons',
      },
      {
        name: 'Elemental Affinity (resistance)',
        from: 6,
        lane: 'free',
        pool: 'sorcery',
        cost: 0.5,
        rounds: 3,
        per: { survivability: 'incoming * 0.1' },
        source:
          'Draconic 6: 1 sorcery point for resistance to the ancestry damage type for an hour (fire: a tenth of the damage), once for about two fights',
      },
      {
        name: 'Dragon Wings',
        from: 14,
        per: { mobility: 'speed / 10 * 0.5' },
        source:
          'Draconic 14: wings as a bonus action give a flying speed equal to your walking speed (30) until dismissed (half: no armor, one bonus action)',
      },
      {
        name: 'Draconic Presence',
        from: 18,
        lane: 'action',
        pool: 'presence',
        conc: true,
        rounds: 3,
        per: { control: '0.55 * pFail * enemyDpr * T' },
        source:
          'Draconic 18: 5 sorcery points, an action, a 60 ft aura for a minute (concentration): each hostile that starts its turn there makes a Wisdom save or is charmed or frightened (repeated every turn; 0.55 of a lost enemy turn)',
      },
    ],
    riders: [
      {
        name: 'Elemental Affinity (red: fire)',
        from: 6,
        to: 'damage',
        damageType: ['fire'],
        add: 'castMod',
        source:
          'Draconic 6: add Charisma modifier to one damage roll of a spell that deals the ancestry damage type',
      },
    ],
  });
}

// ============================================================ Wild Magic
{
  const picks = plan(
    lists([
      'Magic Missile',
      'Shield',
      'Chaos Bolt',
      'Misty Step',
      'Hold Person',
      'Fireball',
      'Counterspell',
      'Haste',
      'Banishment',
      'Cone of Cold',
      'Chain Lightning',
      'Finger of Death',
      'Meteor Swarm',
      'Sunburst',
    ]),
    known,
    ['Sorcerer'],
  );
  builds.push({
    id: 'sorcerer-wild-magic',
    class: 'Sorcerer',
    subclass: 'Wild Magic',
    source: 'PHB',
    note: 'Cha 16/18/20, AC 12 (no armor), Shield. The surge table averages to about +0.4 damage a round (5% of leveled casts, a quarter of the table is damage near 25, a few entries hurt the caster; Controlled Chaos 14 chooses of two rolls). Tides of Chaos (advantage once, recharged by a surge) is worth under 0.1 a round and is not scored. Bend Luck: 2 points for d4 on an ally roll or against an enemy roll, split half support and half control. Spell Bombardment adds the average rerolled maximum die.',
    chassis: stdChassis(),
    resources: { casting: casting(), pools: pools() },
    spells: spellRecord(CANTRIPS_STD, picks),
    features: [
      ...common,
      {
        name: 'Wild Magic Surge',
        per: { damage: '0.4 + 0.3 * (level >= 14)' },
        source:
          'Wild Magic 1/14: surge on a natural 1 after a leveled cast (1 in 20), the table is mostly neutral with fireball, magic missile and other damage; Controlled Chaos rolls twice and picks',
      },
      {
        name: 'Bend Luck (ally roll)',
        from: 6,
        lane: 'reaction',
        pool: 'sorcery',
        cost: 2,
        rounds: 1,
        per: { support: '0.5 * allyPerAttack * 2.5 / 20 / allyHit * 1.3' },
        source:
          'Wild Magic 6: reaction, 2 sorcery points, 1d4 added to an ally attack, save or check; half of the uses',
      },
      {
        name: 'Bend Luck (enemy roll)',
        from: 6,
        lane: 'reaction',
        pool: 'sorcery',
        cost: 2,
        rounds: 1,
        per: { control: '0.5 * enemyDpr / enemyAttacks * 2.5 / 20' },
        source:
          'Wild Magic 6: reaction, 2 sorcery points, 1d4 subtracted from an enemy attack, save or check; half of the uses',
      },
    ],
    riders: [
      {
        name: 'Spell Bombardment',
        from: 18,
        add: '2.2',
        source:
          'Wild Magic 18: when a damage die rolls its maximum, roll it again and add it, once a turn (about 65% of a cast has a maximum die, d6 to d10: 2.2 on average)',
      },
    ],
  });
}

// ============================================================ Divine Soul
{
  const picks = plan(
    lists(
      [
        'Shield',
        'Healing Word',
        'Guiding Bolt',
        'Hold Person',
        'Spirit Guardians',
        'Misty Step',
        'Fireball',
        'Spiritual Weapon',
        'Haste',
        'Banishment',
        'Mass Cure Wounds',
        'Heal',
        'Chain Lightning',
        'Cone of Cold',
        'Finger of Death',
      ],
      ['Magic Missile', 'Counterspell'],
    ),
    known,
    ['Sorcerer', 'Cleric'],
  );
  builds.push({
    id: 'sorcerer-divine-soul',
    class: 'Sorcerer',
    subclass: 'Divine Soul',
    source: 'XGE',
    note: 'Cha 16/18/20, AC 12, good affinity (Cure Wounds free). Cleric list picks: Healing Word, Guiding Bolt, Spirit Guardians, Spiritual Weapon, Mass Cure Wounds, Heal. Favored by the Gods (2d4 on a failed save or missed attack, short rest) is split between damage and survivability with small values. Empowered Healing is a heal rider (reroll low dice). Wings (fly 30) 14, Unearthly Recovery 18 (half hit points, once a day).',
    chassis: stdChassis(),
    resources: {
      casting: casting(),
      pools: pools(
        { id: 'favored', per: 'short', n: '1', from: 1 },
        { id: 'recovery', per: 'long', n: '1', from: 18 },
      ),
    },
    spells: spellRecord(
      ['Toll the Dead', 'Guidance', 'Fire Bolt', 'Prestidigitation', 'Mage Hand', 'Light'],
      picks,
      [{ name: 'Cure Wounds', from: 1 }],
    ),
    features: [
      ...common,
      {
        name: 'Favored by the Gods (attack)',
        lane: 'free',
        pool: 'favored',
        rounds: 1,
        per: { damage: '3 + level / 2', survivability: 'incoming * 0.1' },
        source:
          'Divine Soul 1: add 2d4 (5) to a failed save or missed attack roll, once a short rest: a quarter of a missed attack (about 3 + level / 2 damage) and a tenth of a round of damage avoided',
      },
      {
        name: 'Otherworldly Wings',
        from: 14,
        per: { mobility: '3' },
        source: 'Divine Soul 14: spectral wings, fly 30 as a bonus action (3 points, fly 60 = 6)',
      },
      {
        name: 'Unearthly Recovery',
        from: 18,
        lane: 'bonus',
        pool: 'recovery',
        rounds: 3,
        per: { survivability: 'hp * 0.5 * 0.8 / fightRounds' },
        source:
          'Divine Soul 18: bonus action below half hit points regains half the maximum, once a long rest',
      },
    ],
    riders: [
      {
        name: 'Empowered Healing',
        from: 6,
        to: 'heal',
        add: 'slotLevel * 0.8',
        source:
          'Divine Soul 6: 1 sorcery point rerolls healing dice once a turn (about 1 per die below the average, one die per slot level for cure wounds)',
      },
    ],
  });
}

// ============================================================ Shadow Magic
{
  const free = [{ name: 'Darkness', from: 3 }];
  const picks = plan(
    lists(
      [
        'Shield',
        'Magic Missile',
        'Misty Step',
        'Hold Person',
        'Vampiric Touch',
        'Fireball',
        'Counterspell',
        'Blight',
        'Greater Invisibility',
        'Banishment',
        'Enervation',
        'Circle of Death',
        'Finger of Death',
        'Dominate Monster',
        'Meteor Swarm',
      ],
      ['Cone of Cold', 'Chain Lightning', 'Sunburst', 'Haste'],
    ),
    known,
    ['Sorcerer'],
  );
  builds.push({
    id: 'sorcerer-shadow',
    class: 'Sorcerer',
    subclass: 'Shadow Magic',
    source: 'XGE',
    note: 'Cha 16/18/20, AC 12. Necrotic and darkness list (Vampiric Touch, Blight, Enervation, Circle of Death, Finger of Death, Greater Invisibility), Darkness free at 3. Hound of Ill Omen is a 3-point summon (dire wolf bite and disadvantage on saves near it). Shadow Walk is a 120 ft teleport in dim light or darkness (three quarters of the fights). Umbral Form 6 points.',
    chassis: stdChassis(),
    resources: { casting: casting(), pools: pools({ id: 'grave', per: 'long', n: '1', from: 1 }) },
    spells: spellRecord(
      ['Chill Touch', 'Fire Bolt', 'Minor Illusion', 'Prestidigitation', 'Mage Hand', 'Light'],
      picks,
      free,
    ),
    features: [
      ...common,
      {
        name: 'Eyes of the Dark',
        per: { utility: 'explore + 0.5' },
        source:
          'Shadow 1: darkvision 120 ft (exploration 1.5); darkness is the free spell (see spells)',
      },
      {
        name: 'Strength of the Grave',
        lane: 'reaction',
        pool: 'grave',
        rounds: 1,
        per: { survivability: 'incoming * 0.5' },
        source:
          'Shadow 1: at 0 hit points a Charisma save (DC 5 + damage) leaves 1 hit point, once a long rest (not against radiant or a critical hit): half a round of damage once a day',
      },
      {
        name: 'Hound of Ill Omen',
        from: 6,
        lane: 'bonus',
        pool: 'sorcery',
        cost: 3,
        rounds: 3,
        maxPerFight: 1,
        per: {
          damage: 'clamp((26 - tgtAc) / 20, 0.05, 0.95) * 10 + 0.5 * (1 - pFail) * (level + 5)',
          control: '0.12 * enemyDpr',
        },
        source:
          'Shadow 6: 3 sorcery points, bonus action, a dire wolf (bite +5, 2d6 + 3) hunts one creature for five minutes; the target has disadvantage on saves against your spells while the hound is next to it (about half the save spell damage: 0.5 x (1 - pFail) x (level + 5))',
      },
      {
        name: 'Shadow Walk',
        from: 14,
        per: { mobility: '9' },
        source:
          'Shadow 14: bonus action teleport 120 ft in dim light or darkness (12 points, three quarters of the time)',
      },
      {
        name: 'Umbral Form',
        from: 18,
        lane: 'bonus',
        pool: 'sorcery',
        cost: 6,
        rounds: 3,
        per: { survivability: 'incoming * 0.45', mobility: 'ignore' },
        source:
          'Shadow 18: 6 sorcery points, resistance to all damage except force and radiant (about 45% of the damage) for a minute, move through creatures and objects (ignore terrain 1)',
      },
    ],
  });
}

// ============================================================ Storm Sorcery
{
  const picks = plan(
    lists(
      [
        'Shield',
        'Thunderwave',
        'Misty Step',
        'Lightning Bolt',
        'Shatter',
        'Thunder Step',
        'Fly',
        'Counterspell',
        'Storm Sphere',
        'Banishment',
        'Control Winds',
        'Chain Lightning',
        'Whirlwind',
        'Sunburst',
        'Meteor Swarm',
      ],
      ['Magic Missile', 'Hold Person', 'Fireball', 'Cone of Cold', 'Finger of Death', 'Haste'],
    ),
    known,
    ['Sorcerer'],
  );
  builds.push({
    id: 'sorcerer-storm',
    class: 'Sorcerer',
    subclass: 'Storm Sorcery',
    source: 'XGE',
    note: "Cha 16/18/20, AC 12. Thunder and lightning list (Thunderwave, Shatter, Lightning Bolt, Thunder Step, Storm Sphere, Chain Lightning, Whirlwind). Tempestuous Magic is a 10 ft free fly (mobility 1 plus no opportunity attacks). Heart of the Storm: resistance and half-level damage to adjacent creatures on half of the thunder casts. Storm's Fury a reaction. Wind Soul: fly 60 and immunity at 18.",
    chassis: stdChassis(),
    resources: { casting: casting(), pools: pools() },
    spells: spellRecord(
      ['Shocking Grasp', 'Lightning Lure', 'Gust', 'Prestidigitation', 'Mage Hand', 'Light'],
      picks,
    ),
    features: [
      ...common,
      {
        name: 'Wind Speaker',
        per: { utility: '3 * language' },
        source:
          'Storm 1: speak Primordial and understand Aquan, Auran, Ignan and Terran (four dialects at one quarter point)',
      },
      {
        name: 'Tempestuous Magic',
        per: { mobility: '1 + ignore' },
        source:
          'Storm 1: bonus action around a leveled spell: fly 10 ft without opportunity attacks (10 ft = 1 point, ignoring opportunity attacks 1)',
      },
      {
        name: 'Heart of the Storm',
        from: 6,
        per: { damage: 'level / 2 * min(T, 2) * 0.5', survivability: 'incoming * 0.12' },
        source:
          'Storm 6: resistance to lightning and thunder (about 12% of the damage); a lightning or thunder spell damages creatures within 10 ft for half the sorcerer level (in half of the casts, up to two creatures)',
      },
      {
        name: 'Storm Guide',
        from: 6,
        per: { utility: '0.5 * explore' },
        source:
          'Storm 6: stop rain in a 20 ft sphere, choose the wind direction in 100 ft (a half point)',
      },
      {
        name: "Storm's Fury",
        from: 14,
        lane: 'reaction',
        rounds: 1,
        per: {
          damage: 'level * min(1, hitsTaken) * 0.35',
          control: '0.15 * enemyDpr * pFail * min(1, hitsTaken) * 0.35',
        },
        source:
          'Storm 14: reaction when hit by a melee attack: lightning damage equal to the sorcerer level and a Strength save or pushed 20 ft',
      },
      {
        name: 'Wind Soul',
        from: 18,
        per: { mobility: 'fly60 + 1.5', survivability: 'incoming * 0.15' },
        source:
          'Storm 18: immunity to lightning and thunder (15% of the damage), magical fly 60 (6 points), and an hour of fly 30 for 3 + Cha allies once a rest (half of 3 points)',
      },
    ],
  });
}

// ============================================================ Aberrant Mind
{
  const free = [
    { name: 'Arms of Hadar', from: 1 },
    { name: 'Dissonant Whispers', from: 1 },
    { name: 'Calm Emotions', from: 3 },
    { name: 'Detect Thoughts', from: 3 },
    { name: 'Hunger of Hadar', from: 5 },
    { name: 'Sending', from: 5 },
    { name: "Evard's Black Tentacles", from: 7 },
    { name: 'Summon Aberration', from: 7 },
    { name: "Rary's Telepathic Bond", from: 9 },
    { name: 'Telekinesis', from: 9 },
  ];
  const picks = plan(
    lists(
      [
        'Shield',
        'Magic Missile',
        'Misty Step',
        'Hold Person',
        'Fireball',
        'Counterspell',
        'Haste',
        'Banishment',
        'Cone of Cold',
        'Chain Lightning',
        'Finger of Death',
        'Sunburst',
        'Meteor Swarm',
      ],
      ['Dimension Door'],
    ),
    known,
    ['Sorcerer'],
  );
  builds.push({
    id: 'sorcerer-aberrant-mind',
    class: 'Sorcerer',
    subclass: 'Aberrant Mind',
    source: 'TCE',
    note: 'Cha 16/18/20, AC 12. The ten psionic spells are free extras, mind sliver a free cantrip. Psionic Sorcery (cast them with sorcery points, no components) is 1 utility point, Revelation in Flesh 14 is fly, swim and squeeze for 4 points (counted at 0.7), Warping Implosion 18 is a 120 ft teleport with a 3d10 force burst twice a day (once free, once for 5 points).',
    chassis: stdChassis(),
    resources: {
      casting: casting(1),
      pools: pools({ id: 'implosion', per: 'long', n: '2', from: 18 }),
    },
    spells: spellRecord(
      [
        'Mind Sliver',
        'Fire Bolt',
        'Mage Hand',
        'Prestidigitation',
        'Minor Illusion',
        'Message',
        'Light',
      ],
      picks,
      free,
    ),
    features: [
      ...common,
      {
        name: 'Telepathic Speech',
        per: { utility: 'social' },
        source:
          'Aberrant Mind 1: telepathic link with a creature within 30 ft for sorcerer-level minutes, Cha-modifier miles (social 1)',
      },
      {
        name: 'Psionic Sorcery',
        from: 6,
        per: { utility: '1' },
        source:
          'Aberrant Mind 6: psionic spells cast with sorcery points equal to their level, no verbal, somatic or material components (a point of utility, the slot saving is Flexible Casting)',
      },
      {
        name: 'Psychic Defenses',
        from: 6,
        per: { survivability: 'incoming * 0.05' },
        source:
          'Aberrant Mind 6: resistance to psychic damage and advantage against charmed and frightened (5% of the damage)',
      },
      {
        name: 'Revelation in Flesh',
        from: 14,
        per: { mobility: '3.5', utility: '0.6 * explore' },
        source:
          'Aberrant Mind 14: bonus action, 1 point per boon for 10 minutes: fly equal to speed (3), swim 60 (1), squeeze and escape bonds (1), see invisible; about 4 points, usable in 70% of the fights',
      },
      {
        name: 'Warping Implosion (teleport)',
        from: 18,
        per: { mobility: '12 * min(1, 2 / encounters)' },
        source:
          'Aberrant Mind 18: action, teleport 120 ft (12 points); once a long rest plus once for 5 sorcery points: two of six fights',
      },
      {
        name: 'Warping Implosion (burst)',
        from: 18,
        lane: 'action',
        pool: 'implosion',
        rounds: 1,
        maxPerFight: 1,
        per: {
          damage: '16.5 * (pFail + (1 - pFail) * 0.5) * T',
          control: '0.1 * enemyDpr * T * pFail',
        },
        source:
          'Aberrant Mind 18: creatures within 30 ft of the space left make a Strength save: 3d10 force (half on a success) and pulled toward the point',
      },
    ],
  });
}

// ============================================================ Clockwork Soul
{
  const free = [
    { name: 'Alarm', from: 1 },
    { name: 'Protection from Evil and Good', from: 1 },
    { name: 'Aid', from: 3 },
    { name: 'Lesser Restoration', from: 3 },
    { name: 'Dispel Magic', from: 5 },
    { name: 'Protection from Energy', from: 5 },
    { name: 'Freedom of Movement', from: 7 },
    { name: 'Summon Construct', from: 7 },
    { name: 'Greater Restoration', from: 9 },
    { name: 'Wall of Force', from: 9 },
  ];
  const picks = plan(
    lists(
      [
        'Shield',
        'Magic Missile',
        'Misty Step',
        'Hold Person',
        'Fireball',
        'Haste',
        'Counterspell',
        'Banishment',
        'Cone of Cold',
        'Chain Lightning',
        'Finger of Death',
        'Sunburst',
        'Meteor Swarm',
      ],
      ['Dimension Door'],
    ),
    known,
    ['Sorcerer'],
  );
  builds.push({
    id: 'sorcerer-clockwork-soul',
    class: 'Sorcerer',
    subclass: 'Clockwork Soul',
    source: 'TCE',
    note: 'Cha 16/18/20, AC 12. The ten clockwork spells are free extras. Restore Balance (cancel advantage or disadvantage, prof times a day), Bastion of Law (1-5 d8 ward, counted at 5 points), Trance of Order (once, plus 5 points) and Clockwork Cavalcade (100 hit points, once, plus 7 points) are modelled with their pools.',
    chassis: stdChassis(),
    resources: {
      casting: casting(),
      pools: pools(
        { id: 'restore', per: 'long', n: 'prof', from: 1 },
        { id: 'trance', per: 'long', n: '2', from: 14 },
        { id: 'cavalcade', per: 'long', n: '2', from: 18 },
      ),
    },
    spells: spellRecord(CANTRIPS_STD, picks, free),
    features: [
      ...common,
      {
        name: 'Restore Balance',
        lane: 'reaction',
        pool: 'restore',
        rounds: 1,
        per: { support: 'allyPerAttack * advGain * 1.5' },
        source:
          'Clockwork Soul 1: reaction within 60 ft, a creature about to roll with advantage or disadvantage rolls without it; prof times a long rest; counted as the advantage gain of one ally attack (x1.5 for saves)',
      },
      {
        name: 'Bastion of Law',
        from: 6,
        lane: 'action',
        pool: 'sorcery',
        cost: 5,
        rounds: 3,
        per: {
          support: '5 * 4.5 * 0.8 / fightRounds',
          survivability: '5 * 4.5 * 0.8 * 0.4 / fightRounds',
        },
        source:
          'Clockwork Soul 6: 1-5 sorcery points create a ward of that many d8s on you or a creature within 30 ft until a long rest; the creature spends dice to reduce damage (5 points: 22.5 damage prevented at 0.8; two fifths of the wards go on the sorcerer)',
      },
      {
        name: 'Trance of Order',
        from: 14,
        lane: 'bonus',
        pool: 'trance',
        rounds: 3,
        per: { survivability: 'incoming * 0.1', damage: '(1 - spHit) * (level + 5) * 0.5' },
        source:
          'Clockwork Soul 14: for a minute attack rolls against you cannot have advantage and rolls of 9 or less count as 10 for your attacks, checks and saves; once a long rest, again for 5 points: spell attacks that miss become hits half of the time',
      },
      {
        name: 'Clockwork Cavalcade',
        from: 18,
        lane: 'action',
        pool: 'cavalcade',
        rounds: 1,
        per: { support: '100 * 0.8 * 0.7', survivability: '100 * 0.8 * 0.7 * 0.25' },
        source:
          'Clockwork Soul 18: 30 ft cube restores up to 100 hit points among creatures of your choice, repairs objects and ends spells of 6th level or lower; once a long rest, again for 7 points (70% of the healing is used)',
      },
    ],
  });
}

// ============================================================ Lunar Sorcery
{
  const free = [
    { name: 'Shield', from: 1 },
    { name: 'Ray of Sickness', from: 1 },
    { name: 'Color Spray', from: 1 },
    { name: 'Lesser Restoration', from: 3 },
    { name: 'Blindness/Deafness', from: 3 },
    { name: 'Alter Self', from: 3 },
    { name: 'Dispel Magic', from: 5 },
    { name: 'Vampiric Touch', from: 5 },
    { name: 'Phantom Steed', from: 5 },
    { name: 'Death Ward', from: 7 },
    { name: 'Confusion', from: 7 },
    { name: 'Hallucinatory Terrain', from: 7 },
    { name: "Rary's Telepathic Bond", from: 9 },
    { name: 'Hold Monster', from: 9 },
    { name: 'Mislead', from: 9 },
  ];
  const picks = plan(
    lists(
      [
        'Magic Missile',
        'Misty Step',
        'Hold Person',
        'Fireball',
        'Counterspell',
        'Haste',
        'Banishment',
        'Cone of Cold',
        'Chain Lightning',
        'Finger of Death',
        'Sunburst',
        'Meteor Swarm',
      ],
      ['Shield', 'Hold Monster', 'Dimension Door'],
    ),
    known,
    ['Sorcerer'],
  );
  builds.push({
    id: 'sorcerer-lunar',
    class: 'Sorcerer',
    subclass: 'Lunar Sorcery',
    source: 'DSotDQ',
    note: 'Cha 16/18/20, AC 12. All fifteen lunar spells are free extras and Sacred Flame a free cantrip (two targets within 5 ft is not scored). New Moon is the chosen phase (free 1st level cast Ray of Sickness, the 14 feature a stealth and darkness defence, the 18 phenomenon a 3d10 burst). Lunar Boons give 0.6 x proficiency bonus extra sorcery points.',
    chassis: stdChassis(),
    resources: {
      casting: casting(1),
      pools: [
        { id: 'sorcery', per: 'long', n: SP(' + (level >= 6) * 0.6 * prof'), from: 2 },
        { id: 'lunar-free', per: 'long', n: '1 + 2 * (level >= 6)', from: 1 },
        { id: 'phenomenon', per: 'long', n: '3', from: 18 },
      ],
    },
    spells: spellRecord(
      [
        'Sacred Flame',
        'Fire Bolt',
        'Prestidigitation',
        'Mage Hand',
        'Minor Illusion',
        'Light',
        'Message',
      ],
      picks,
      free,
    ),
    features: [
      ...common,
      {
        name: 'Lunar Embodiment (free 1st level casts)',
        lane: 'action',
        pool: 'lunar-free',
        rounds: 1,
        per: { damage: '9 * spHit * 0.5', survivability: '5 * acValue * 0.5' },
        source:
          'Lunar 1/6: once a long rest cast a 1st level spell of the current phase without a slot; from 6, Waxing and Waning changes the phase for 1 point so all three phases once: half Ray of Sickness (2d8), half Shield (+5 AC)',
      },
      {
        name: 'Lunar Empowerment (new moon)',
        from: 14,
        per: { survivability: 'incoming * 0.08', utility: 'explore' },
        source:
          'Lunar 14: new moon: advantage on Stealth, attacks against you in full darkness have disadvantage (8% of the damage, exploration 1)',
      },
      {
        name: 'Lunar Phenomenon (new moon)',
        from: 18,
        lane: 'bonus',
        pool: 'phenomenon',
        rounds: 1,
        per: { damage: '16.5 * pFail * T', control: '0.1 * enemyDpr * T * pFail' },
        source:
          'Lunar 18: bonus action, creatures within 30 ft make a Dexterity save or take 3d10 necrotic and speed 0 until their next turn end; once a long rest, again for 5 points: three uses',
      },
    ],
  });
}

writeBuilds('src/sim/v2/builds/sorcerer.json', builds);
console.log(`sorcerer.json: ${builds.length} builds`);
