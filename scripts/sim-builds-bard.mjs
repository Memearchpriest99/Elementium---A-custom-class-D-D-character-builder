// Generates src/sim/v2/builds/bard.json: one build per College (8, Lore is the anchor). Run: node scripts/sim-builds-bard.mjs
// A shared Bard base (chassis, full casting, Bardic Inspiration, Song of Rest, Jack of All Trades, skills, expertise, Countercharm,
// spells known per the class table with Magical Secrets) is spread into each College, which adds its own picks and features.
import { checkLists, gate, writeBuilds } from './sim-builds-lib.mjs';

const KNOWN = [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22]; // Bard table, Spells Known
const countAt = (L) => KNOWN[L - 1];
const maxSlotAt = (L) => Math.min(9, Math.ceil(L / 2));
const D = 'if(level >= 15, 6.5, if(level >= 10, 5.5, if(level >= 5, 4.5, 3.5)))'; // Bardic Inspiration die average
const THP = 'if(level >= 15, 14, if(level >= 10, 11, if(level >= 5, 8, 5)))'; // Glamour Mantle of Inspiration temporary hit points
const ARM = (...steps) => steps.map(([from, value]) => ({ from, value }));

const S = (n, lv, extra = {}) => ({ n, lv, ...extra });
// Magical Secrets: two spells from any list at 10, 14 and 18 (Lore: also two at 6); they are part of Spells Known
const MS = (n, lv, min) => S(n, lv, { min, any: true });

function picks(lore, swap = {}) {
  const ms = lore ? [6, 6, 10, 10, 14, 14] : [10, 10, 14, 14];
  const list = [
    S('Healing Word', 1),
    S('Faerie Fire', 1),
    S('Dissonant Whispers', 1),
    S("Tasha's Hideous Laughter", 1),
    S('Detect Magic', 1),
    S('Hold Person', 2),
    S('Invisibility', 2),
    S('Hypnotic Pattern', 3),
    lore ? MS('Counterspell', 3, ms[0]) : MS('Counterspell', 3, ms[0]),
    lore ? MS('Haste', 3, ms[1]) : MS('Fireball', 3, ms[1]),
    S('Mass Healing Word', 3),
    S('Dimension Door', 4),
    S('Shatter', 2),
    S('Dispel Magic', 3),
    S('Hold Monster', 5),
    S('Mass Cure Wounds', 5),
    MS('Wall of Force', 5, lore ? 10 : ms[2]),
    MS(lore ? 'Fireball' : 'Cone of Cold', lore ? 3 : 5, lore ? 10 : ms[3]),
    S('Freedom of Movement', 4),
    S("Heroes' Feast", 6),
    S('Mass Suggestion', 6),
    S('Teleport', 7),
  ];
  return list.map((p) => (swap[p.n] ? { ...p, ...swap[p.n] } : p));
}
// swap: replace one pick by another (same slot in the priority order)
function swapped(lore, map) {
  const base = picks(lore);
  return base.map((p) => (map[p.n] ? S(map[p.n][0], map[p.n][1], map[p.n][2] ?? {}) : p));
}

const inspirationLong = (extra = {}) => ({
  name: 'Bardic Inspiration (long rest)',
  until: 4,
  lane: 'bonus',
  pool: 'inspiration',
  per: { support: 'allyPerAttack * 3.5 / 20 / allyHit' },
  source:
    'Bard 1: bonus action, one ally adds a d6 to an attack roll, check or save within 10 minutes; Charisma modifier uses per long rest',
  ...extra,
});
const inspirationShort = (mult = '') => ({
  name: 'Bardic Inspiration (short rest)',
  from: 5,
  lane: 'bonus',
  pool: 'inspiration-short',
  per: { support: `allyPerAttack * ${D} / 20 / allyHit${mult}` },
  source:
    'Bard 5: Font of Inspiration, uses return on a short rest; die d8 at 5, d10 at 10, d12 at 15',
});

const COMMON = [
  inspirationLong(),
  inspirationShort(),
  {
    name: 'Song of Rest',
    from: 2,
    pool: 'song',
    per: {
      support:
        'allies * if(level >= 17, 5.5, if(level >= 13, 4.5, if(level >= 9, 3.5, 2.5))) * 0.8',
    },
    source:
      'Bard 2: on a short rest allies spend a hit die and regain an extra d6 (d8 at 9, d10 at 13, d12 at 17)',
  },
  {
    name: 'Jack of All Trades',
    from: 2,
    per: { utility: '1' },
    source: 'Bard 2: half proficiency on every ability check you are not proficient in',
  },
  {
    name: 'Bard skills and instruments',
    per: { utility: '3 * skill + 3 * tool' },
    source: 'Bard 1: three skills of your choice and three musical instruments',
  },
  {
    name: 'Expertise',
    from: 3,
    per: { utility: '2 * expertise + (level >= 10) * 2 * expertise' },
    source: 'Bard 3 and 10: expertise in two skills, two more at 10',
  },
  {
    name: 'Countercharm',
    from: 6,
    per: { support: '0.1 * allyDpr', utility: '0.5' },
    source: 'Bard 6: action, advantage against being charmed or frightened for allies within 30 ft',
  },
];
const COMMON_COUNTER = { cutting: null };
void COMMON_COUNTER;

const POOLS = [
  { id: 'inspiration', per: 'long', n: 'max(1, castMod)' },
  { id: 'inspiration-short', per: 'short', n: 'max(1, castMod)', from: 5 },
  { id: 'song', per: 'short', n: '1', from: 2 },
];

function base({
  id,
  sub,
  source,
  note,
  ac,
  pick,
  features,
  extraPools = [],
  any = [],
  chassis = {},
  riders = [],
  dropCommon = [],
}) {
  const g = gate(pick, countAt, maxSlotAt);
  const build = {
    id: `bard-${id}`,
    class: 'Bard',
    subclass: sub,
    source,
    note: `Charisma 16/18/20, standard array, no feats. Spells known per the class table (Magical Secrets inside the count). ${note}`,
    chassis: { hitDie: 8, mainAbility: 'cha', ac, saves: ['dex', 'cha'], ...chassis },
    resources: {
      casting: { class: 'Bard', progression: 'full', ability: 'cha' },
      pools: [...POOLS, ...extraPools],
    },
    spells: {
      0: ['Vicious Mockery', 'Minor Illusion', 'Mage Hand', 'Prestidigitation'],
      ...g.spells,
    },
    features: [...COMMON.filter((f) => !dropCommon.includes(f.name)), ...features],
    riders,
  };
  const bad = checkLists(
    build,
    'Bard',
    sub,
    pick
      .filter((p) => p.any)
      .map((p) => p.n)
      .concat(any),
  );
  if (bad.length) console.error(id, bad);
  if (g.warn.length) console.error(id, g.warn);
  return build;
}

// offsets: a weapon build attacks with Dex 14 (+2) while `mod` is the Charisma modifier (+3, +4 at 4, +5 at 8)
// Dexterity 14 (+2) weapon on a Charisma bard: `weapon.mod` replaces the old atk / flat offsets (-1, -2, -3 against Cha 3, 4, 5)
const DEX_MOD = 2;
const DUEL_FLAT = ARM([1, 0], [3, 2]); // Dueling +2 from level 3 (Swords)

const builds = [];

builds.push(
  base({
    id: 'lore',
    sub: 'College of Lore',
    source: 'PHB',
    ac: ARM([1, 14], [8, 15]),
    pick: picks(true),
    dropCommon: [],
    note: 'Anchor build kept: Cutting Words, Bonus Proficiencies, Additional Magical Secrets at 6 (Counterspell, Haste), Peerless Skill. The spell list is now held to the class table (it was longer before).',
    features: [
      {
        name: 'Cutting Words',
        from: 3,
        lane: 'reaction',
        pool: 'inspiration-short',
        per: { support: `enemyDpr / enemyAttacks * ${D} / 20` },
        source:
          "Lore 3: reaction, spend an inspiration die to subtract it from an enemy's attack roll, ability check or damage roll",
      },
      {
        name: 'Bonus Proficiencies',
        from: 3,
        per: { utility: '3 * skill' },
        source: 'Lore 3: three more skill proficiencies',
      },
      {
        name: 'Peerless Skill',
        from: 14,
        per: { utility: '1' },
        source: 'Lore 14: spend an inspiration die on your own ability check',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'valor',
    sub: 'College of Valor',
    source: 'PHB',
    ac: ARM([1, 14], [3, 18]),
    pick: swapped(false, { "Tasha's Hideous Laughter": ['Heroism', 1] }),
    chassis: { attacks: ARM([1, 1], [6, 2]), weapon: { die: 4.5, mod: DEX_MOD } },
    note: 'Longsword and shield, scale mail at 3 (Dex 14). Skipped: martial weapon and shield proficiency beyond the chassis (0 on the axes).',
    features: [
      {
        name: 'Combat Inspiration (damage)',
        from: 3,
        until: 4,
        lane: 'bonus',
        pool: 'inspiration',
        per: { support: D },
        source:
          'Valor 3: an ally adds the inspiration die to a weapon damage roll after a hit (3.5 on a hit, no waste), or to AC against one attack',
      },
      {
        name: 'Combat Inspiration (damage, short rest)',
        from: 5,
        lane: 'bonus',
        pool: 'inspiration-short',
        per: { support: D },
        source:
          'Valor 3 and Bard 5: the same, die d8 at 5, d10 at 10, d12 at 15, uses back on a short rest',
      },
      {
        name: 'Battle Magic',
        from: 14,
        lane: 'bonus',
        per: { damage: 'strike' },
        source:
          'Valor 14: after casting a bard spell with your action, one weapon attack as a bonus action',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'glamour',
    sub: 'College of Glamour',
    source: 'XGE',
    ac: 14,
    pick: swapped(false, { 'Detect Magic': ['Charm Person', 1], Invisibility: ['Suggestion', 2] }),
    extraPools: [
      { id: 'majesty', per: 'long', n: '1', from: 6 },
      { id: 'unbreakable', per: 'short', n: '1', from: 14 },
    ],
    note: 'Charm Person and Suggestion replace Detect Magic and Invisibility. Enthralling Performance is scored as social 2 (out of combat).',
    features: [
      {
        name: 'Mantle of Inspiration (long rest)',
        from: 3,
        until: 4,
        lane: 'bonus',
        pool: 'inspiration',
        per: {
          support: '5 * (min(allies + 1, castMod) - 1) * 0.8',
          survivability: '5 * 0.8',
          mobility: '0.5',
        },
        source:
          'Glamour 3: bonus action and an inspiration use, up to Charisma modifier creatures within 60 ft gain 5 temporary hit points (not twice the die) and move without provoking (half of ignore opportunity attacks = 0.5)',
      },
      {
        name: 'Mantle of Inspiration (short rest)',
        from: 5,
        lane: 'bonus',
        pool: 'inspiration-short',
        per: {
          support: `${THP} * (min(allies + 1, castMod) - 1) * 0.8`,
          survivability: `${THP} * 0.8`,
          mobility: '0.5',
        },
        source: 'Glamour 3: the same with 8 temporary hit points at 5, 11 at 10, 14 at 15',
      },
      {
        name: 'Enthralling Performance',
        from: 3,
        per: { utility: '2 * social' },
        source:
          'Glamour 3: a one minute performance charms up to 5 + Charisma modifier listeners for an hour, once a short rest (social 2)',
      },
      {
        name: 'Mantle of Majesty',
        from: 6,
        lane: 'bonus',
        pool: 'majesty',
        conc: true,
        rounds: 3,
        per: { control: '0.5 * pFail * enemyDpr' },
        source:
          'Glamour 6: command each turn as a bonus action for a minute without a slot (concentration, long rest); one enemy loses about half a round when it fails',
      },
      {
        name: 'Unbreakable Majesty',
        from: 14,
        lane: 'bonus',
        pool: 'unbreakable',
        rounds: 3,
        per: { survivability: 'pFail * incoming' },
        source:
          'Glamour 14: for a minute each attacker must pass a Charisma save before its first attack of a turn or choose another target; short rest',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'swords',
    sub: 'College of Swords',
    source: 'XGE',
    ac: ARM([1, 14], [3, 16]),
    pick: swapped(false, { 'Dissonant Whispers': ['Heroism', 1] }),
    chassis: {
      attacks: ARM([1, 1], [6, 2]),
      weapon: { die: 4.5, mod: DEX_MOD, flat: DUEL_FLAT },
    },
    note: "Rapier with Dueling (+2), scale mail at 3 (Dex 14, no shield proficiency). Defensive and Mobile Flourish are not counted (Slashing damage is the best use). Master's Flourish adds a free d6 only when the pool is empty (about 0).",
    features: [
      {
        name: 'Blade Flourish (long rest)',
        from: 3,
        until: 4,
        lane: 'free',
        pool: 'inspiration',
        per: { damage: 'hit * 3.5', mobility: '1' },
        source:
          'Swords 3: speed +10 ft when you attack (mobility 1); once a turn on a weapon hit spend an inspiration use for the die as extra damage',
      },
      {
        name: 'Blade Flourish (short rest)',
        from: 5,
        lane: 'free',
        pool: 'inspiration-short',
        per: { damage: `hit * ${D}`, mobility: '1' },
        source: 'Swords 3 and Bard 5: the same with the d8, d10, d12 die',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'whispers',
    sub: 'College of Whispers',
    source: 'XGE',
    ac: 14,
    pick: swapped(false, { 'Detect Magic': ['Disguise Self', 1], Invisibility: ['Suggestion', 2] }),
    chassis: { attacks: 1, weapon: { die: 4.5, mod: DEX_MOD } },
    extraPools: [{ id: 'shadow-lore', per: 'long', n: '1', from: 14 }],
    note: 'Rapier for Psychic Blades (no Extra Attack); Disguise Self and Suggestion instead of Detect Magic and Invisibility. Mantle of Whispers and Words of Terror are social utility.',
    features: [
      {
        name: 'Psychic Blades (long rest)',
        from: 3,
        until: 4,
        lane: 'free',
        pool: 'inspiration',
        per: { damage: 'hit * 7' },
        source:
          'Whispers 3: once a turn on a weapon hit spend an inspiration use for 2d6 psychic damage (3d6 at 5, 5d6 at 10, 8d6 at 15)',
      },
      {
        name: 'Psychic Blades (short rest)',
        from: 5,
        lane: 'free',
        pool: 'inspiration-short',
        per: { damage: 'hit * if(level >= 15, 28, if(level >= 10, 17.5, 10.5))' },
        source:
          'Whispers 3 and Bard 5: the same, 3d6 at 5, 5d6 at 10, 8d6 at 15, uses back on a short rest',
      },
      {
        name: 'Words of Terror',
        from: 3,
        per: { utility: '1.5 * social' },
        source:
          'Whispers 3: a minute of talk leaves a humanoid frightened for an hour (social 1.5)',
      },
      {
        name: 'Mantle of Whispers',
        from: 6,
        per: { utility: '2 * social' },
        source:
          'Whispers 6: capture the shadow of a dead humanoid and wear its persona and common knowledge (social 2)',
      },
      {
        name: 'Shadow Lore',
        from: 14,
        lane: 'action',
        pool: 'shadow-lore',
        rounds: 3,
        per: { control: '0.7 * pFail * enemyDpr', utility: '2 * social' },
        source:
          'Whispers 14: action, a Wisdom save charms one creature for 8 hours (it fears you know its secret); long rest (control while it lasts, social 2)',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'creation',
    sub: 'College of Creation',
    source: 'TCE',
    ac: 14,
    pick: swapped(false, { 'Mass Cure Wounds': ['Animate Objects', 5] }),
    extraPools: [{ id: 'dancing-item', per: 'long', n: '2', from: 6 }],
    note: 'Animate Objects replaces Mass Cure Wounds. Animating Performance is two uses a long rest (an hour each covers about two fights; it also costs a 3rd-level slot to repeat).',
    features: [
      {
        name: 'Mote of Potential (long rest)',
        from: 3,
        until: 4,
        lane: 'bonus',
        pool: 'inspiration',
        per: { support: 'allyPerAttack * 3.5 / 20 / allyHit', damage: 'T * pFail * 3.5' },
        source:
          'Creation 3: an inspired attack roll also shatters the mote, thunder damage equal to the die to the target and creatures beside it (Constitution save)',
      },
      {
        name: 'Mote of Potential (short rest)',
        from: 5,
        lane: 'bonus',
        pool: 'inspiration-short',
        per: { support: `allyPerAttack * ${D} / 20 / allyHit`, damage: `T * pFail * ${D}` },
        source: 'Creation 3 and Bard 5: the same with the d8, d10, d12 die',
      },
      {
        name: 'Performance of Creation',
        from: 3,
        per: { utility: '2 * craft' },
        source:
          'Creation 3: create a nonmagical item worth up to 20 x level gp, once a long rest (craft 2)',
      },
      {
        name: 'Animating Performance',
        from: 6,
        lane: 'bonus',
        pool: 'dancing-item',
        rounds: 3,
        laneRounds: 3,
        per: {
          damage: 'spHit * (5.5 + prof) + spCrit * 5.5',
          control: '0.1 * enemyDpr',
          utility: 'craft',
        },
        source:
          'Creation 6: a dancing item with its own turn for an hour, force slam of 1d10 + proficiency bonus on your spell attack modifier, commanded as a bonus action (companion, craft 1)',
      },
      {
        name: 'Creative Crescendo',
        from: 14,
        per: { utility: '1' },
        source: 'Creation 14: several items at once, no gp cap (utility 1 more)',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'eloquence',
    sub: 'College of Eloquence',
    source: 'TCE',
    ac: 14,
    pick: swapped(false, {
      Invisibility: ['Suggestion', 2],
      'Mass Cure Wounds': ['Dominate Person', 5],
    }),
    extraPools: [{ id: 'infectious', per: 'long', n: 'max(1, castMod)', from: 14 }],
    dropCommon: ['Bardic Inspiration (short rest)'],
    note: 'Suggestion and Dominate Person replace Invisibility and Mass Cure Wounds. Unfailing Inspiration (keep a failed die) is a x1.2 on Bardic Inspiration from 6. Universal Speech is social 1.',
    features: [
      inspirationShort(' * if(level >= 6, 1.2, 1)'),
      {
        name: 'Silver Tongue',
        from: 3,
        per: { utility: 'social' },
        source: 'Eloquence 3: treat a Persuasion or Deception roll of 9 or less as 10 (social 1)',
      },
      {
        name: 'Unsettling Words',
        from: 3,
        lane: 'bonus',
        pool: 'inspiration-short',
        per: { control: `${D} / 20 * enemyDpr * 0.4` },
        source:
          'Eloquence 3: bonus action and an inspiration use, one enemy subtracts the die from its next saving throw (0.4 enemy rounds of extra control per 20 points of save: it only lifts the fail chance of one of your save spells)',
      },
      {
        name: 'Universal Speech',
        from: 6,
        per: { utility: 'social' },
        source:
          'Eloquence 6: up to Charisma modifier creatures understand you for an hour (social 1)',
      },
      {
        name: 'Infectious Inspiration',
        from: 14,
        lane: 'reaction',
        pool: 'infectious',
        per: { support: `0.7 * allyPerAttack * ${D} / 20 / allyHit` },
        source:
          'Eloquence 14: when an inspired roll succeeds, a second creature gets a die free; Charisma modifier uses a long rest',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'spirits',
    sub: 'College of Spirits',
    source: 'VRGR',
    ac: 14,
    pick: picks(false),
    any: ['Guidance'],
    note: 'Standard list. Tales from Beyond is an action plus a bonus action for one of six tales (about a temporary hit point or damage effect); Mystical Connection (roll twice) is skipped, about +0.5 tales.',
    features: [
      {
        name: 'Guiding Whispers',
        from: 3,
        per: { utility: 'utilCantrip', support: '0.05 * allyDpr' },
        source:
          'Spirits 3: guidance cantrip that does not count against the cantrips known, 60 ft range',
      },
      {
        name: 'Tales from Beyond',
        from: 3,
        lane: 'action',
        pool: 'inspiration-short',
        per: {
          support: `(${D} + castMod) * 1.6 * 0.8`,
          survivability: `(${D} + castMod) * 0.8 * 0.4`,
        },
        source:
          'Spirits 3: a bonus action rolls a tale with an inspiration die, an action bestows it (temporary hit points die + Charisma modifier on two creatures, duelist strike, reflected damage and other tales)',
      },
      {
        name: 'Spirit Session',
        from: 6,
        per: { utility: '2' },
        source:
          'Spirits 6: an hour-long ritual during a rest gives one temporary divination or necromancy spell of any class (speak with dead, clairvoyance...); utility 2',
      },
    ],
    riders: [
      {
        name: 'Spiritual Focus (damage)',
        from: 6,
        to: 'damage',
        add: '3.5',
        source:
          'Spirits 6: roll a d6 and add it to one damage roll of a bard spell cast through the Spiritual Focus',
      },
      {
        name: 'Spiritual Focus (healing)',
        from: 6,
        to: 'heal',
        add: '3.5',
        source:
          'Spirits 6: roll a d6 and add it to one healing roll of a bard spell cast through the Spiritual Focus',
      },
    ],
  }),
);

writeBuilds('bard.json', builds);
console.log(`bard.json: ${builds.length} builds`);
