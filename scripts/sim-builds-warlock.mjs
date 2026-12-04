// Generates src/sim/v2/builds/warlock.json: one build per Warlock patron (9). Run: node scripts/sim-builds-warlock.mjs
// A shared class base (chassis, Pact Magic, Eldritch Blast + Agonizing Blast, invocations by table count, Mystic Arcanum,
// pact boon) is spread into each patron, which adds its own picks, invocations and patron features.
import { checkLists, gate, writeBuilds } from './sim-builds-lib.mjs';

const BEAMS = '(1 + (level >= 5) + (level >= 11) + (level >= 17))';
const KNOWN = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15]; // Warlock table, Spells Known
const countAt = (L) => KNOWN[L - 1];
const maxSlotAt = (L) => Math.min(5, Math.ceil(L / 2));
const INV_FROM = [2, 2, 5, 7, 9, 12, 15, 18]; // level at which the nth invocation is known (table: 2,2,3,4,5,6,7,8)

// -- invocations (value on the six axes) ------------------------------------------------------------------------------
const INV = {
  agonizing: null, // a rider, below
  thirsting: null, // chassis: a second weapon attack
  repelling: {
    f: { control: `0.65 * 0.08 * enemyDpr * ${BEAMS} * spHit` },
    s: 'Repelling Blast: each beam pushes the target 10 ft; forced movement worth 0.08 x one enemy round per beam, on the 65% of rounds Eldritch Blast is the action',
  },
  devils: {
    f: { utility: 'explore' },
    s: "Devil's Sight: see normally in darkness, magical or not, to 120 ft (exploration 1)",
  },
  beguiling: {
    f: { utility: '2 * skill' },
    s: 'Beguiling Influence: proficiency in Deception and Persuasion',
  },
  mask: { f: { utility: 'social' }, s: 'Mask of Many Faces: disguise self at will (social 1)' },
  book: {
    f: { utility: 'ritual' },
    s: 'Book of Ancient Secrets: ritual casting of any 1st-level ritual spell in the Book of Shadows (ritual rubric 3)',
  },
  sight: { f: { utility: '1.5' }, s: 'Eldritch Sight: detect magic at will (information, 1.5)' },
  vigor: {
    f: { survivability: '6.5 * 0.8 / fightRounds' },
    s: 'Fiendish Vigor: false life at will as a 1st-level spell, 1d4 + 4 temporary hit points (6.5) at the start of each fight',
  },
  smite: {
    lane: 'free',
    slot: 1,
    needs: 'attack',
    f: {
      damage: 'hit * (slotLevel + 1) * 4.5 + crit * (slotLevel + 1) * 4.5',
      control: '0.1 * enemyDpr * hit',
    },
    s: 'Eldritch Smite (Blade 5): on a hit expend a pact slot for (1 + slot level)d8 force damage and knock a Huge or smaller target prone',
  },
  lifedrinker: {
    needs: 'attack',
    f: { damage: 'max(1, attacks) * hit * castMod' },
    s: 'Lifedrinker (Blade 12): extra necrotic damage equal to the Charisma modifier on every pact weapon hit',
  },
  voice: {
    f: { utility: 'explore' },
    s: 'Voice of the Chain Master: speak, see and hear through the familiar at any distance (exploration 1)',
  },
  ascend: {
    f: { mobility: '1' },
    s: 'Ascendant Step (9): levitate on yourself at will, a 20 ft vertical move worth 1',
  },
  leap: {
    f: { mobility: '1' },
    s: 'Otherworldly Leap (9): jump on yourself at will, triple jump distance (mobility 1)',
  },
  whispers: {
    f: { utility: '1' },
    s: 'Whispers of the Grave (9): speak with dead at will (information 1)',
  },
  visions: {
    f: { utility: '2' },
    s: 'Visions of Distant Realms (15): arcane eye at will (scouting, utility 2)',
  },
  myriad: {
    f: { utility: '1.5' },
    s: 'Master of Myriad Forms (15): alter self at will (social and exploration 1.5)',
  },
  shroud: {
    f: { utility: '1.5' },
    s: 'Shroud of Shadow (15): invisibility at will, concentration (stealth 1.5)',
  },
  witch: {
    f: { utility: 'explore' },
    s: 'Witch Sight (15): see the true form of shapechangers and illusions to 30 ft (exploration 1)',
  },
};

function invocations(list) {
  return list.flatMap((id, i) => {
    const t = INV[id];
    if (!t) return [];
    const from = INV_FROM[i];
    const f = {
      name: `Invocation: ${id}`,
      from,
      per: t.f,
      source: `${t.s}; invocation ${i + 1} of the class table (known from level ${from})`,
    };
    if (t.lane) {
      f.lane = t.lane;
      f.slot = t.slot;
    }
    if (t.needs) f.needs = t.needs;
    return [f];
  });
}

// -- the shared class base -----------------------------------------------------------------------------------------------
const AGONIZING = {
  name: 'Agonizing Blast',
  from: 2,
  to: 'damage',
  cantrip: true,
  damageType: ['force'],
  riderPer: 'roll',
  add: 'castMod',
  source:
    'Warlock 2, invocation Agonizing Blast: add the Charisma modifier to the damage of every Eldritch Blast beam that hits (riderPer roll: added to each beam, the engine counts the beams that hit)',
};
const ARCANUM = {
  name: 'Mystic Arcanum',
  from: 11,
  lane: 'action',
  pool: 'arcanum',
  rounds: 1,
  per: {
    damage: 'min(T, 3) * 31.5 * (0.5 + 0.5 * pFail) * 0.5',
    control: 'enemyTotal * 0.5 * pFail * 3 * 0.5',
  },
  source:
    'Warlock 11, 13, 15, 17: one 6th, 7th, 8th and 9th level spell each, once per long rest without a slot (pact slots top out at 5th, so the spell list cannot hold them). Modelled as half Circle of Death (8d6, half on a save, area) and half Mass Suggestion (control for three rounds)',
};

function base({
  id,
  sub,
  source,
  note,
  ac,
  pact,
  picks,
  any = [],
  inv,
  extraPools = [],
  features = [],
  riders = [],
  chassis = {},
  cantrips,
}) {
  const g = gate(picks, countAt, maxSlotAt);
  const boon = {
    chain: [
      {
        name: 'Pact of the Chain',
        from: 3,
        per: { utility: '2 * craft + explore' },
        source:
          'Warlock 3: find familiar as a ritual (imp, pseudodragon, quasit or sprite): a companion (craft 2) that scouts (exploration 1)',
      },
      {
        name: 'Chain familiar Help',
        from: 3,
        per: { damage: '((1 - (1 - spHit) * (1 - spHit)) - spHit) * (5.5 + castMod)' },
        source:
          'Warlock 3: the familiar uses its action to Help, so the first Eldritch Blast beam of the round has advantage',
      },
    ],
    tome: [
      {
        name: 'Pact of the Tome',
        from: 3,
        per: { utility: '3 * utilCantrip' },
        source:
          'Warlock 3: Book of Shadows, three cantrips from any class (Guidance and two utility cantrips)',
      },
    ],
    blade: [],
  }[pact];
  const build = {
    id: `warlock-${id}`,
    class: 'Warlock',
    subclass: sub,
    source,
    note: `Charisma 16/18/20, standard array, no feats. Pact of the ${pact[0].toUpperCase()}${pact.slice(1)}; Eldritch Blast with Agonizing Blast; spells known per the class table. ${note}`,
    chassis: { hitDie: 8, mainAbility: 'cha', ac, saves: ['wis', 'cha'], ...chassis },
    resources: {
      casting: { class: 'Warlock', progression: 'pact', ability: 'cha' },
      pools: [
        {
          id: 'arcanum',
          per: 'long',
          n: '(level >= 11) + (level >= 13) + (level >= 15) + (level >= 17)',
          from: 11,
        },
        ...extraPools,
      ],
    },
    spells: {
      0: cantrips ?? ['Eldritch Blast', 'Minor Illusion', 'Mage Hand', 'Prestidigitation'],
      ...g.spells,
    },
    features: [
      {
        name: 'Warlock skills',
        per: { utility: '2 * skill' },
        source: 'Warlock 1: two skills from the class list (the background is not counted)',
      },
      ...boon,
      ARCANUM,
      ...invocations(inv),
      ...features,
    ],
    riders: [AGONIZING, ...riders],
  };
  const bad = checkLists(build, 'Warlock', sub, any);
  if (bad.length) console.error(id, bad);
  if (g.warn.length) console.error(id, g.warn);
  return build;
}

// spell priority lists (14 picks reach level 18's 14 known; Mystic Arcanum is a feature)
const S = (n, lv, extra = {}) => ({ n, lv, ...extra });
const HEX = S('Hex', 1);
const AGATHYS = S('Armor of Agathys', 1);
const MISTY = S('Misty Step', 2);
const HOLDP = S('Hold Person', 2);
const COUNTER = S('Counterspell', 3);
const HUNGER = S('Hunger of Hadar', 3);
const BANISH = S('Banishment', 4);
const DDOOR = S('Dimension Door', 4);
const VAMP = S('Vampiric Touch', 3);
const FEAR = S('Fear', 3);
const HOLDM = S('Hold Monster', 5);
const DARK = S('Darkness', 2);

const PICKS = {
  archfey: [
    S('Faerie Fire', 1),
    HEX,
    MISTY,
    HOLDP,
    S('Hypnotic Pattern', 3),
    COUNTER,
    S('Greater Invisibility', 4),
    BANISH,
    S('Dominate Person', 5),
    VAMP,
    DDOOR,
    FEAR,
    S('Dispel Magic', 3),
    DARK,
  ],
  fiend: [
    HEX,
    AGATHYS,
    S('Scorching Ray', 2),
    MISTY,
    S('Fireball', 3),
    COUNTER,
    S('Wall of Fire', 4),
    BANISH,
    S('Fire Shield', 4),
    S('Flame Strike', 5),
    HOLDM,
    HUNGER,
    DDOOR,
    FEAR,
  ],
  goo: [
    HEX,
    S('Dissonant Whispers', 1),
    MISTY,
    HOLDP,
    HUNGER,
    COUNTER,
    S("Evard's Black Tentacles", 4),
    BANISH,
    S('Telekinesis', 5),
    FEAR,
    S('Dominate Person', 5),
    DDOOR,
    VAMP,
    S('Clairvoyance', 3),
  ],
  undying: [
    HEX,
    AGATHYS,
    MISTY,
    HOLDP,
    COUNTER,
    HUNGER,
    S('Death Ward', 4),
    BANISH,
    S('Contagion', 5),
    VAMP,
    HOLDM,
    DDOOR,
    FEAR,
    S('Feign Death', 3),
  ],
  celestial: [
    S('Guiding Bolt', 1),
    S('Cure Wounds', 1),
    S('Lesser Restoration', 2),
    HEX,
    MISTY,
    COUNTER,
    S('Revivify', 3),
    S('Daylight', 3),
    S('Guardian of Faith', 4),
    BANISH,
    S('Wall of Fire', 4),
    S('Flame Strike', 5),
    S('Greater Restoration', 5),
    HOLDM,
  ],
  hexblade: [
    S('Shield', 1),
    HEX,
    S('Blur', 2),
    MISTY,
    COUNTER,
    S('Elemental Weapon', 3),
    BANISH,
    S('Phantasmal Killer', 4),
    S('Cone of Cold', 5),
    S('Staggering Smite', 4),
    S('Blink', 3),
    S('Banishing Smite', 5),
    DDOOR,
    HOLDM,
  ],
  fathomless: [
    S('Thunderwave', 1),
    HEX,
    MISTY,
    HOLDP,
    COUNTER,
    S('Lightning Bolt', 3),
    S('Sleet Storm', 3),
    BANISH,
    S('Blight', 4),
    S('Cone of Cold', 5),
    HOLDM,
    DDOOR,
    HUNGER,
    S('Gust of Wind', 2),
  ],
  genie: [
    S('Burning Hands', 1),
    HEX,
    S('Scorching Ray', 2),
    MISTY,
    COUNTER,
    S('Fireball', 3),
    BANISH,
    S('Fire Shield', 4),
    S('Flame Strike', 5),
    HOLDM,
    HUNGER,
    S('Dispel Magic', 3),
    DDOOR,
    FEAR,
  ],
  undead: [
    HEX,
    S('Bane', 1),
    MISTY,
    HOLDP,
    COUNTER,
    HUNGER,
    BANISH,
    S('Death Ward', 4),
    S('Cloudkill', 5),
    VAMP,
    HOLDM,
    S('Greater Invisibility', 4),
    FEAR,
    S('Antilife Shell', 5),
  ],
};

const ARM = (...steps) => steps.map(([from, value]) => ({ from, value }));
const builds = [];

builds.push(
  base({
    id: 'archfey',
    sub: 'The Archfey',
    source: 'PHB',
    pact: 'chain',
    ac: 14,
    picks: PICKS.archfey,
    inv: ['agonizing', 'repelling', 'mask', 'beguiling', 'voice', 'leap', 'shroud', 'myriad'],
    extraPools: [
      { id: 'fey-presence', per: 'short', n: '1' },
      { id: 'misty-escape', per: 'short', n: '1', from: 6 },
      { id: 'dark-delirium', per: 'short', n: '1', from: 14 },
    ],
    note: 'Expanded spells are choices (Faerie Fire, Greater Invisibility, Dominate Person taken). Beguiling Defenses is counted as a small defence only.',
    features: [
      {
        name: 'Fey Presence',
        lane: 'action',
        pool: 'fey-presence',
        rounds: 2,
        per: { control: 'enemyTotal * 0.35 * pFail' },
        source:
          'Archfey 1: action, 10 ft cube, Wisdom save or charmed or frightened until the end of your next turn (two rounds), short rest, one use',
      },
      {
        name: 'Misty Escape',
        from: 6,
        lane: 'reaction',
        pool: 'misty-escape',
        per: { survivability: '0.4 * incoming', mobility: '3' },
        source:
          'Archfey 6: reaction when damaged, invisible and teleport 60 ft, short rest; later attacks that round are avoided (0.4 of incoming), 60 ft x half a use per fight / 10 = 3 points',
      },
      {
        name: 'Beguiling Defenses',
        from: 10,
        per: { survivability: '0.04 * incoming' },
        source:
          'Archfey 10: immune to charm, a failed Wisdom save charms the charmer; charm is a rare threat so 0.04 of incoming',
      },
      {
        name: 'Dark Delirium',
        from: 14,
        lane: 'action',
        pool: 'dark-delirium',
        conc: true,
        rounds: 3,
        per: { control: 'enemyDpr * 0.8 * pFail' },
        source:
          'Archfey 14: action, Wisdom save, one creature charmed or frightened for a minute (concentration), ends if it takes damage; short rest, one use; a single-target removal',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'fiend',
    sub: 'The Fiend',
    source: 'PHB',
    pact: 'tome',
    ac: 14,
    picks: PICKS.fiend,
    inv: ['agonizing', 'book', 'repelling', 'vigor', 'devils', 'whispers', 'ascend', 'myriad'],
    extraPools: [
      { id: 'own-luck', per: 'short', n: '1', from: 6 },
      { id: 'hurl', per: 'long', n: '1', from: 14 },
    ],
    note: 'Fire expanded spells taken (Scorching Ray, Fireball, Wall of Fire, Fire Shield, Flame Strike). Fiendish Resilience is valued at 0.15 of incoming because the type is chosen each rest.',
    features: [
      {
        name: "Dark One's Blessing",
        per: { survivability: '(level + castMod) * 0.8 / fightRounds' },
        source:
          'Fiend 1: temporary hit points equal to Charisma modifier + warlock level when you reduce a hostile creature to 0; one kill a fight, spread over the fight',
      },
      {
        name: "Dark One's Own Luck",
        from: 6,
        pool: 'own-luck',
        per: { survivability: '0.2 * incoming', utility: '0.5' },
        source:
          'Fiend 6: add d10 (5.5) to a check or save, short rest; a save fails 27.5% less often, about a quarter of damage is from saves, three rounds: 0.2 x incoming per use',
      },
      {
        name: 'Fiendish Resilience',
        from: 10,
        per: { survivability: '0.15 * incoming' },
        source:
          'Fiend 10: resistance to one damage type chosen each rest (rubric tenth of incoming for a named type, raised to 0.15 because it is chosen to fit the day)',
      },
      {
        name: 'Hurl Through Hell',
        from: 14,
        pool: 'hurl',
        per: { damage: 'max(hit, spHit) * 55', control: 'enemyDpr * 0.8' },
        source:
          'Fiend 14: on a hit the target is removed for a round and takes 10d10 (55) psychic damage; long rest, one use',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'great-old-one',
    sub: 'The Great Old One',
    source: 'PHB',
    pact: 'chain',
    ac: 14,
    picks: PICKS.goo,
    inv: ['agonizing', 'repelling', 'devils', 'voice', 'sight', 'whispers', 'visions', 'witch'],
    extraPools: [{ id: 'entropic-ward', per: 'short', n: '1', from: 6 }],
    note: "Control-heavy expanded picks (Dissonant Whispers, Evard's Black Tentacles, Telekinesis, Dominate Person, Clairvoyance). Create Thrall is scored as social 1 (rarely usable).",
    features: [
      {
        name: 'Awakened Mind',
        per: { utility: 'social' },
        source: 'Great Old One 1: telepathy with any creature in 30 ft (social 1)',
      },
      {
        name: 'Entropic Ward',
        from: 6,
        lane: 'reaction',
        pool: 'entropic-ward',
        per: {
          survivability: '(enemyDpr / enemyAttacks) * (enemyHit - enemyHit * enemyHit)',
          damage: '(hitAdv - hit) * (5.5 + castMod) * 0.5',
        },
        source:
          'Great Old One 6: reaction, disadvantage on an attack against you, your next attack against it has advantage if it misses; short rest',
      },
      {
        name: 'Thought Shield',
        from: 10,
        per: { survivability: '0.05 * incoming', utility: 'explore' },
        source:
          'Great Old One 10: thoughts cannot be read, resistance to psychic damage and reflect it (rare, 0.05 of incoming; thoughts safe = exploration 1)',
      },
      {
        name: 'Create Thrall',
        from: 14,
        per: { utility: 'social' },
        source: 'Great Old One 14: charm an incapacitated humanoid until it is cured (social 1)',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'undying',
    sub: 'The Undying',
    source: 'SCAG',
    pact: 'tome',
    ac: 14,
    picks: PICKS.undying,
    inv: ['agonizing', 'book', 'repelling', 'vigor', 'whispers', 'sight', 'ascend', 'visions'],
    extraPools: [{ id: 'indestructible', per: 'short', n: '1', from: 14 }],
    note: 'Necromancy and death-ward expanded picks. Defy Death (healing only on a death save or stabilising) is worth nothing in a fight and is skipped.',
    features: [
      {
        name: 'Among the Dead',
        per: { utility: 'utilCantrip', survivability: '0.04 * incoming' },
        source:
          'Undying 1: spare the dying cantrip (0.5), undead must make a Wisdom save to target you (0.04 of incoming: few undead foes)',
      },
      {
        name: 'Undying Nature',
        from: 10,
        per: { utility: 'explore' },
        source:
          'Undying 10: no food, water or sleep needed, hold breath indefinitely, ages slowly (survival and travel, exploration 1)',
      },
      {
        name: 'Indestructible Life',
        from: 14,
        lane: 'bonus',
        pool: 'indestructible',
        per: { survivability: '(4.5 + level) * 0.8' },
        source: 'Undying 14: bonus action, regain 1d8 + warlock level hit points, short rest',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'celestial',
    sub: 'The Celestial',
    source: 'XGE',
    pact: 'chain',
    ac: 14,
    picks: PICKS.celestial,
    inv: ['agonizing', 'repelling', 'voice', 'beguiling', 'devils', 'leap', 'shroud', 'witch'],
    extraPools: [
      { id: 'healing-light', per: 'long', n: 'max(1, floor((1 + level) / castMod))' },
      { id: 'resilience-start', per: 'short', n: '1', from: 10 },
      { id: 'searing', per: 'long', n: '1', from: 14 },
    ],
    note: 'Healing Light plus Guiding Bolt, Cure Wounds, Revivify and fire and radiant spells. The free Sacred Flame and Light cantrips are only counted as Light (0.5): Eldritch Blast beats Sacred Flame.',
    features: [
      {
        name: 'Bonus cantrips',
        per: { utility: 'utilCantrip' },
        source:
          'Celestial 1: light (0.5) and sacred flame, which do not count against cantrips known',
      },
      {
        name: 'Healing Light',
        lane: 'bonus',
        pool: 'healing-light',
        per: { support: '3.5 * castMod * 0.8 * 0.75', survivability: '3.5 * castMod * 0.8 * 0.25' },
        source:
          'Celestial 1: pool of 1 + level d6, bonus action, up to Charisma modifier dice at once on a creature within 60 ft; long rest. Uses = pool / dice per use; three quarters of the healing to allies',
      },
      {
        name: 'Radiant Soul',
        from: 6,
        per: { survivability: '0.03 * incoming' },
        source:
          'Celestial 6: resistance to radiant damage (rare, 0.03 of incoming); the damage bonus is the Radiant Soul rider',
      },
      {
        name: 'Celestial Resilience',
        from: 10,
        pool: 'resilience-start',
        rounds: 3,
        per: {
          survivability: '(level + castMod) * 0.8 / fightRounds',
          support: '(level / 2 + castMod) * allies * 0.8 / fightRounds',
        },
        source:
          'Celestial 10: after a short or long rest, temporary hit points level + Charisma modifier for you and half level + Charisma modifier for five creatures; one fight in each rest window',
      },
      {
        name: 'Searing Vengeance',
        from: 14,
        lane: 'reaction',
        pool: 'searing',
        per: { survivability: 'hp * 0.5 * 0.8', control: 'min(T, 3) * 0.2 * enemyDpr' },
        source:
          'Celestial 14: instead of a death save spring up with half your hit points and blind creatures in 30 ft for a turn; long rest',
      },
    ],
    riders: [
      {
        name: 'Radiant Soul',
        from: 6,
        to: 'damage',
        damageType: ['radiant', 'fire'],
        add: 'castMod',
        source:
          'Celestial 6: add the Charisma modifier to one radiant or fire damage roll of a spell',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'hexblade',
    sub: 'The Hexblade',
    source: 'XGE',
    pact: 'blade',
    ac: ARM([1, 17], [5, 18]),
    picks: PICKS.hexblade,
    inv: [
      'agonizing',
      'beguiling',
      'thirsting',
      'smite',
      'vigor',
      'lifedrinker',
      'devils',
      'ascend',
    ],
    cantrips: ['Eldritch Blast', 'Booming Blade', 'Minor Illusion', 'Mage Hand'],
    chassis: { attacks: ARM([1, 1], [5, 2]), weapon: { die: 4.5, flat: 0, atk: 0 } },
    extraPools: [{ id: 'curse', per: 'short', n: '1' }],
    note: 'Longsword and shield, scale mail then half plate; expanded picks are Shield, Blur, Elemental Weapon, Phantasmal Killer, Cone of Cold and smites. Thirsting Blade is the second attack at 5. Master of Hexes only adds uptime to the Curse (counted as 0.3 of it).',
    features: [
      {
        name: "Hexblade's Curse",
        pool: 'curse',
        lane: 'bonus',
        rounds: 3,
        per: {
          damage:
            'max(attacks, ' +
            BEAMS +
            ') * max(hit, spHit) * prof + 0.05 * attacks * (weaponDie + weaponFlat + prof)',
          survivability: '(level + castMod) * 0.8 / fightRounds',
        },
        source:
          'Hexblade 1: bonus action curse for a minute; + proficiency bonus damage on every hit (each Eldritch Blast beam too), crit on 19-20, heal level + Charisma modifier when the target dies; short rest',
      },
      {
        name: 'Accursed Specter',
        from: 6,
        per: { damage: '0.3 * 10.5 * 0.7' },
        source:
          'Hexblade 6: a slain humanoid becomes a specter (3d6 life drain) until the next long rest; humanoids are about 0.3 of the foes',
      },
      {
        name: 'Armor of Hexes',
        from: 10,
        lane: 'reaction',
        per: { survivability: '0.5 * enemyDpr / enemyAttacks * enemyHit' },
        source:
          'Hexblade 10: reaction when the cursed target hits you, a d6 of 4 or more turns it into a miss (half the hits of one enemy)',
      },
      {
        name: 'Master of Hexes',
        from: 14,
        per: { damage: '0.5 * 0.3 * max(attacks, ' + BEAMS + ') * max(hit, spHit) * prof' },
        source:
          'Hexblade 14: spread the Curse to another creature within 30 ft when the cursed one dies: more uptime, 0.3 of the Curse damage while the Curse is up (the Curse is one use a short rest: about half of the rounds)',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'fathomless',
    sub: 'The Fathomless',
    source: 'TCE',
    pact: 'tome',
    ac: 14,
    picks: PICKS.fathomless,
    inv: ['agonizing', 'book', 'repelling', 'vigor', 'devils', 'whispers', 'ascend', 'myriad'],
    extraPools: [
      { id: 'tentacle', per: 'long', n: 'prof' },
      { id: 'evard', per: 'long', n: '1', from: 10 },
      { id: 'plunge', per: 'long', n: '1', from: 14 },
    ],
    note: "Thunderwave, Lightning Bolt, Sleet Storm, Cone of Cold from the expanded list; Evard's Black Tentacles is the free level 10 cast (a feature, not a pick). Oceanic Soul underwater speech is worth 0.",
    features: [
      {
        name: 'Tentacle of the Deeps',
        lane: 'bonus',
        pool: 'tentacle',
        rounds: 3,
        laneRounds: 3,
        per: {
          damage: 'spHit * 4.5 * if(level >= 10, 2, 1) + spCrit * 4.5 * if(level >= 10, 2, 1)',
          control: '0.1 * enemyDpr',
        },
        source:
          'Fathomless 1: bonus action tentacle for a minute, a melee spell attack of 1d8 cold (2d8 at 10) and -10 ft speed each turn on a bonus action; proficiency bonus uses, long rest',
      },
      {
        name: 'Gift of the Sea',
        per: { mobility: '0.5', utility: 'explore' },
        source: 'Fathomless 1: swim 40 ft and breathe water (mobility 0.5 by use, exploration 1)',
      },
      {
        name: 'Oceanic Soul',
        from: 6,
        per: { survivability: '0.03 * incoming' },
        source: 'Fathomless 6: resistance to cold (named type, rare 0.03 of incoming)',
      },
      {
        name: 'Guardian Coil',
        from: 6,
        lane: 'reaction',
        per: {
          support: 'if(level >= 10, 9, 4.5) * 0.5 * 0.6',
          survivability: 'if(level >= 10, 9, 4.5) * 0.5 * 0.6',
        },
        source:
          'Fathomless 6: reaction, reduce damage to you or a creature near the tentacle by 1d8 (2d8 at 10); the tentacle is up in about 0.6 of the fights',
      },
      {
        name: "Grasping Tentacles (Evard's Black Tentacles)",
        from: 10,
        lane: 'action',
        pool: 'evard',
        conc: true,
        rounds: 3,
        per: {
          control: 'min(T, 3) * pFail * 0.5 * enemyDpr',
          damage: 'min(T, 3) * pFail * 10.5',
          survivability: 'level * 0.8 / fightRounds',
        },
        source:
          "Fathomless 10: Evard's black tentacles once free per long rest, level temporary hit points, damage cannot break the concentration (3d6 and restrained, area)",
      },
      {
        name: 'Fathomless Plunge',
        from: 14,
        lane: 'action',
        pool: 'plunge',
        per: { mobility: '2', utility: '2 * explore' },
        source:
          'Fathomless 14: teleport yourself and five others up to a mile to a body of water, long rest (travel, exploration 2; combat mobility 2: 120 ft cap, once a day = 1/6 per fight)',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'genie',
    sub: 'The Genie',
    source: 'TCE',
    pact: 'tome',
    ac: 14,
    picks: PICKS.genie,
    inv: ['agonizing', 'book', 'repelling', 'mask', 'devils', 'whispers', 'visions', 'shroud'],
    extraPools: [{ id: 'gift-fly', per: 'long', n: 'prof', from: 6 }],
    note: 'Efreeti patron (fire): Burning Hands, Scorching Ray, Fireball, Fire Shield, Flame Strike. Limited Wish is scored as utility 2 (once per 1d4 long rests).',
    features: [
      {
        name: "Genie's Vessel",
        per: { utility: 'explore' },
        source:
          'Genie 1: Bottled Respite, a refuge in the vessel (hear outside, rest in safety, exploration 1)',
      },
      {
        name: 'Elemental Gift',
        from: 6,
        lane: 'bonus',
        pool: 'gift-fly',
        rounds: 3,
        per: { survivability: '0.04 * incoming', mobility: '3' },
        source:
          'Genie 6: fire resistance (efreeti, rare 0.04) and a bonus-action 30 ft fly for 10 minutes, proficiency bonus uses (30 ft fly = 3 points)',
      },
      {
        name: 'Sanctuary Vessel',
        from: 10,
        per: { utility: '2 * explore' },
        source:
          'Genie 10: up to five allies shelter in the vessel, and 10 minutes inside give a short rest (once between long rests; exploration 2)',
      },
      {
        name: 'Limited Wish',
        from: 14,
        per: { utility: '2' },
        source:
          'Genie 14: cast any 6th-level or lower one-action spell, once per 1d4 long rests (utility 2)',
      },
    ],
    riders: [
      {
        name: "Genie's Wrath",
        to: 'damage',
        add: 'prof',
        source:
          'Genie 1: once per turn extra damage equal to proficiency bonus (fire for the efreeti) on a hit or failed save',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'undead',
    sub: 'The Undead',
    source: 'VRGR',
    pact: 'chain',
    ac: 14,
    picks: PICKS.undead,
    inv: ['agonizing', 'repelling', 'voice', 'vigor', 'devils', 'whispers', 'shroud', 'witch'],
    extraPools: [
      { id: 'form-of-dread', per: 'long', n: 'prof' },
      { id: 'spirit-projection', per: 'long', n: '1', from: 14 },
    ],
    note: 'Pact of the Chain (a Blade pact needs Strength). Bane, Death Ward, Cloudkill, Antilife Shell from the expanded list. Grave Touched damage type swap and the Necrotic Husk 0 hit points reaction (once per 1d4 long rests, exhaustion) are skipped.',
    features: [
      {
        name: 'Form of Dread',
        lane: 'bonus',
        pool: 'form-of-dread',
        rounds: 3,
        per: {
          survivability: '(5.5 + level) * 0.8 / 3',
          control: '0.25 * enemyDpr * spHit * pFail',
        },
        source:
          'Undead 1: bonus action for a minute, 1d10 + level temporary hit points, frighten on a hit once a turn (Wisdom save), immune to frightened; proficiency bonus uses',
      },
      {
        name: 'Grave Touched',
        from: 6,
        per: { damage: '5.5 * spHit * 0.5', utility: 'explore' },
        source:
          'Undead 6: while in Form of Dread one extra die of necrotic damage once a turn (half the rounds), no need to eat, drink or breathe (exploration 1)',
      },
      {
        name: 'Necrotic Husk',
        from: 10,
        per: { survivability: '0.05 * incoming' },
        source:
          'Undead 10: resistance (immunity in Form of Dread) to necrotic damage, rare 0.05 of incoming',
      },
      {
        name: 'Spirit Projection',
        from: 14,
        lane: 'action',
        pool: 'spirit-projection',
        conc: true,
        rounds: 3,
        per: { survivability: 'incoming / 3', mobility: '3' },
        source:
          'Undead 14: for an hour, concentration, resistance to weapon damage (a third of incoming), fly equal to walking speed (30 ft fly = 3), long rest',
      },
    ],
  }),
);

writeBuilds('warlock.json', builds);
console.log(`warlock.json: ${builds.length} builds`);
