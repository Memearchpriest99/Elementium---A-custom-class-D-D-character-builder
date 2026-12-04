// Generates src/sim/v2/builds/artificer.json: one build per Artificer specialist (4). Run: node scripts/sim-builds-artificer.mjs
// A shared Artificer base (chassis, artificer casting, prepared list by level + Int, Infuse Item with the usual infusions, class
// features) is spread into each specialist, which adds its always-prepared spells and its own features.
import { checkLists, gate, writeBuilds } from './sim-builds-lib.mjs';

const INT_MOD = (L) => (L < 4 ? 3 : L < 8 ? 4 : 5); // Int 16, 18 at 4, 20 at 8
const countAt = (L) => Math.max(1, Math.floor(L / 2) + INT_MOD(L)); // prepared: level / 2 + Int modifier
const maxSlotAt = (L) => (L < 5 ? 1 : L < 9 ? 2 : L < 13 ? 3 : L < 17 ? 4 : 5);
const ARM = (...steps) => steps.map(([from, value]) => ({ from, value }));
const S = (n, lv) => ({ n, lv });

const PICKS = [
  S('Cure Wounds', 1),
  S('Faerie Fire', 1),
  S('Absorb Elements', 1),
  S('Catapult', 1),
  S('Heat Metal', 2),
  S('Detect Magic', 1),
  S('Lesser Restoration', 2),
  S('Web', 2),
  S('Aid', 2),
  S('Haste', 3),
  S('Dispel Magic', 3),
  S('Freedom of Movement', 4),
  S('Summon Construct', 4),
  S('Greater Restoration', 5),
  S('Wall of Stone', 5),
];

const free = (pairs) =>
  pairs.flatMap(([from, a, b]) => [a, b].map((n) => ({ n, lv: LV[n], from })));
const LV = {
  'Healing Word': 1,
  'Ray of Sickness': 1,
  'Flaming Sphere': 2,
  "Melf's Acid Arrow": 2,
  'Gaseous Form': 3,
  'Mass Healing Word': 3,
  Blight: 4,
  'Death Ward': 4,
  Cloudkill: 5,
  'Raise Dead': 5,
  'Magic Missile': 1,
  Thunderwave: 1,
  'Mirror Image': 2,
  Shatter: 2,
  'Hypnotic Pattern': 3,
  'Lightning Bolt': 3,
  'Fire Shield': 4,
  'Greater Invisibility': 4,
  Passwall: 5,
  'Wall of Force': 5,
  Shield: 1,
  'Scorching Ray': 2,
  Fireball: 3,
  'Wind Wall': 3,
  'Ice Storm': 4,
  'Wall of Fire': 4,
  'Cone of Cold': 5,
  Heroism: 1,
  'Branding Smite': 2,
  'Warding Bond': 2,
  'Aura of Vitality': 3,
  'Conjure Barrage': 3,
  'Aura of Purity': 4,
  'Banishing Smite': 5,
  'Mass Cure Wounds': 5,
};

const SPELLS_FREE = {
  alchemist: free([
    [3, 'Healing Word', 'Ray of Sickness'],
    [5, 'Flaming Sphere', "Melf's Acid Arrow"],
    [9, 'Gaseous Form', 'Mass Healing Word'],
    [13, 'Blight', 'Death Ward'],
    [17, 'Cloudkill', 'Raise Dead'],
  ]),
  armorer: free([
    [3, 'Magic Missile', 'Thunderwave'],
    [5, 'Mirror Image', 'Shatter'],
    [9, 'Hypnotic Pattern', 'Lightning Bolt'],
    [13, 'Fire Shield', 'Greater Invisibility'],
    [17, 'Passwall', 'Wall of Force'],
  ]),
  artillerist: free([
    [3, 'Shield', 'Thunderwave'],
    [5, 'Scorching Ray', 'Shatter'],
    [9, 'Fireball', 'Wind Wall'],
    [13, 'Ice Storm', 'Wall of Fire'],
    [17, 'Cone of Cold', 'Wall of Force'],
  ]),
  'battle-smith': free([
    [3, 'Heroism', 'Shield'],
    [5, 'Branding Smite', 'Warding Bond'],
    [9, 'Aura of Vitality', 'Conjure Barrage'],
    [13, 'Aura of Purity', 'Fire Shield'],
    [17, 'Banishing Smite', 'Mass Cure Wounds'],
  ]),
};

const INFUSED = 'Infused items: 2 at 2, 3 at 6, 4 at 10, 5 at 14, 6 at 18 (class table)';

const COMMON = [
  {
    name: 'Magical Tinkering',
    per: { utility: '0.5 * craft' },
    source:
      'Artificer 1: give a Tiny object a small magical property (light, a message, a smell, a picture); craft 0.5',
  },
  {
    name: 'Artificer skills and tools',
    per: { utility: '2 * skill + 3 * tool' },
    source:
      "Artificer 1: two skills, thieves' tools, tinker's tools and one artisan's tool (the background is not counted)",
  },
  {
    name: 'Ritual casting',
    per: { utility: 'ritual' },
    source:
      'Artificer 1: cast prepared artificer spells with the ritual tag as rituals (ritual rubric 3)',
  },
  {
    name: 'Infuse Item (crafting)',
    from: 2,
    per: { utility: '2 * craft' },
    source: `Artificer 2: four infusions known (6 at 6, 8 at 10, 10 at 14, 12 at 18) turn mundane items into magic items; ${INFUSED}; crafting 2`,
  },
  {
    name: 'The Right Tool for the Job',
    from: 3,
    per: { utility: '0.5 * craft' },
    source: "Artificer 3: create a set of artisan's tools in an hour (craft 0.5)",
  },
  {
    name: 'Tool Expertise',
    from: 6,
    per: { utility: 'expertise' },
    source: 'Artificer 6: double proficiency on tool checks (expertise 1 across the tool set)',
  },
  {
    name: 'Flash of Genius',
    from: 7,
    lane: 'reaction',
    pool: 'flash',
    per: {
      support: 'castMod / 20 * 0.25 * incoming * fightRounds * 0.6',
      survivability: 'castMod / 20 * 0.25 * incoming * fightRounds * 0.4',
    },
    source:
      "Artificer 7: reaction, add the Int modifier to your or a visible creature's check or save, Int modifier uses a long rest; about a quarter of damage is from saves, a swing of modifier / 20 on one save",
  },
  {
    name: 'Magic Item Adept',
    from: 10,
    per: { utility: 'craft' },
    source:
      'Artificer 10: four attuned items (not counted), common and uncommon items crafted in a quarter of the time and half the gold (craft 1)',
  },
  {
    name: 'Spell-Storing Item',
    from: 11,
    lane: 'action',
    pool: 'spell-store',
    conc: true,
    rounds: 2,
    per: { control: 'min(T, 3) * pFail * 0.4 * enemyDpr' },
    source:
      'Artificer 11: after a long rest store a 1st or 2nd level spell (Web) in an item; it can be cast 2 x Int modifier times by anyone holding it',
  },
  {
    name: 'Magic Item Savant',
    from: 14,
    per: { utility: '0.5' },
    source:
      'Artificer 14: five attuned items (not counted) and ignore attunement requirements (utility 0.5)',
  },
  // infusions every artificer takes
  {
    name: 'Boots of the Winding Path',
    from: 10,
    per: { mobility: '3' },
    source:
      'Infusion (known 8 at 10): bonus action teleport 15 ft to a space you occupied this turn, about two uses a fight: 15 ft x 2 / 10 = 3 points',
  },
  {
    name: 'Homunculus Servant',
    from: 14,
    lane: 'bonus',
    per: { damage: 'spHit * (2.5 + prof)', utility: 'craft' },
    source:
      'Infusion (known 10 at 14): a homunculus with its own turn, force strike on your spell attack modifier of 1d4 + proficiency bonus commanded as a bonus action; companion craft 1',
  },
];

const AC_SHIELD = ARM([1, 17], [2, 18], [6, 19], [10, 20]);
const REPULSION = {
  name: 'Repulsion Shield',
  from: 6,
  lane: 'reaction',
  pool: 'repulsion',
  per: { control: '0.1 * enemyDpr' },
  source:
    'Infusion (known 6 at 6): +1 AC (in the chassis) and a reaction after a melee hit to push the attacker 15 ft, 4 charges a day',
};
const ENH_FOCUS = {
  name: 'Enhanced Arcane Focus',
  from: 2,
  per: {
    damage: '(1 + (level >= 10)) * 0.05 * 5.5 * (1 + (level >= 5) + (level >= 11) + (level >= 17))',
  },
  source:
    'Infusion (known 4 at 2): a rod, staff or wand with +1 to spell attack rolls (+2 at 10), valued on the attack cantrip',
};
const ENH_WEAPON = (from) => ({
  name: 'Enhanced Weapon',
  from,
  per: { damage: 'attacks * (1 + (level >= 10)) * (hit + 0.05 * (weaponDie + weaponFlat))' },
  source: 'Infusion (known 4 at 2): a magic weapon with +1 to attack and damage rolls (+2 at 10)',
});

function base({
  id,
  sub,
  source,
  note,
  ac = AC_SHIELD,
  free: freeSpells,
  features,
  pools = [],
  riders = [],
  chassis = {},
  cantrips,
  pick = PICKS,
}) {
  const g = gate(pick, countAt, maxSlotAt, freeSpells);
  const build = {
    id: `artificer-${id}`,
    class: 'Artificer',
    subclass: sub,
    source,
    note: `Intelligence 16/18/20, standard array, no feats; scale mail and shield, Enhanced Defense then Repulsion Shield then Enhanced Defense +2 in the AC. Prepared spells = level / 2 + Int modifier (always-prepared specialist spells are extra). ${note}`,
    chassis: { hitDie: 8, mainAbility: 'int', ac, saves: ['con', 'int'], ...chassis },
    resources: {
      casting: { class: 'Artificer', progression: 'artificer', ability: 'int' },
      pools: [
        { id: 'flash', per: 'long', n: 'max(1, castMod)', from: 7 },
        { id: 'spell-store', per: 'long', n: 'max(2, 2 * castMod)', from: 11 },
        ...pools,
      ],
    },
    spells: { 0: cantrips ?? ['Fire Bolt', 'Guidance', 'Mending', 'Message'], ...g.spells },
    features: [...COMMON, ...features],
    riders,
  };
  const bad = checkLists(build, 'Artificer', sub);
  if (bad.length) console.error(id, bad);
  if (g.warn.length) console.error(id, g.warn);
  return build;
}

const builds = [];

builds.push(
  base({
    id: 'alchemist',
    sub: 'Alchemist',
    source: 'TCE',
    free: SPELLS_FREE.alchemist,
    pools: [
      { id: 'repulsion', per: 'long', n: '4', from: 6 },
      { id: 'elixir', per: 'long', n: '1 + (level >= 6) + (level >= 15)', from: 3 },
      { id: 'reagent-heal', per: 'long', n: '1', from: 15 },
    ],
    note: "Tasha's Caustic Brew replaces Catapult (acid benefits Alchemical Savant). Experimental Elixir is the average of the six table results; Restorative Reagents adds temporary hit points to each elixir.",
    features: [
      ENH_FOCUS,
      REPULSION,
      {
        name: "Alchemist's supplies",
        from: 3,
        per: { utility: 'tool' },
        source: "Alchemist 3: proficiency with alchemist's supplies",
      },
      {
        name: 'Experimental Elixir',
        from: 3,
        pool: 'elixir',
        rounds: 3,
        per: {
          support:
            '((5 + castMod) * 0.8 + 3 * acValue + 3 * allyPerAttack * 2.5 / 20 / allyHit + (level >= 9) * (7 + castMod) * 0.8) / 18',
          mobility: '0.2',
          utility: '0.2',
        },
        source:
          'Alchemist 3 and 6 and 15, 9: one elixir a long rest (two at 6, three at 15), d6 table: healing 2d4 + Int, swiftness, +1 AC, d4 to attacks and saves, flight, alter self; drinker gets 2d6 + Int temporary hit points at 9',
      },
      {
        name: 'Lesser Restoration (free)',
        from: 9,
        per: { utility: '1' },
        source:
          'Restorative Reagents 9: lesser restoration without a slot, Int modifier times a long rest (utility spell 1)',
      },
      {
        name: 'Chemical Mastery (resistance)',
        from: 15,
        per: { survivability: '0.15 * incoming' },
        source:
          'Alchemist 15: resistance to acid and poison damage and immunity to poisoned (poison is common: 0.15 of incoming)',
      },
      {
        name: 'Chemical Mastery (Heal)',
        from: 15,
        lane: 'action',
        pool: 'reagent-heal',
        per: { support: '70 * 0.8 * 0.75', survivability: '70 * 0.8 * 0.25', utility: '1' },
        source:
          'Alchemist 15: heal and greater restoration without a slot, each once a long rest (Heal restores 70 hit points; utility spell 1)',
      },
    ],
    riders: [
      {
        name: 'Alchemical Savant (damage)',
        from: 5,
        to: 'damage',
        damageType: ['acid', 'fire', 'necrotic', 'poison'],
        add: 'castMod',
        source:
          "Alchemist 5: with alchemist's supplies as the focus add the Int modifier to one acid, fire, necrotic or poison damage roll of a spell",
      },
      {
        name: 'Alchemical Savant (healing)',
        from: 5,
        to: 'heal',
        add: 'castMod',
        source:
          'Alchemist 5: add the Int modifier to one healing roll of a spell cast through the supplies',
      },
    ],
    pick: PICKS.map((p) => (p.n === 'Catapult' ? S("Tasha's Caustic Brew", 1) : p)),
  }),
);

builds.push(
  base({
    id: 'armorer',
    sub: 'Armorer',
    source: 'TCE',
    free: SPELLS_FREE.armorer,
    ac: ARM([1, 17], [2, 18], [3, 18], [8, 19], [10, 20]),
    chassis: { attacks: ARM([1, 0], [3, 1], [5, 2]), weapon: { die: 4.5, flat: 0, atk: 0 } },
    pools: [
      { id: 'defensive-field', per: 'long', n: 'prof', from: 3 },
      { id: 'pull', per: 'long', n: 'prof', from: 15 },
    ],
    note: 'Guardian model: Thunder Gauntlets (d8 thunder, Int), splint then plate (no shield: the gauntlets are the hands), Defensive Field. Extra Attack 5 is the chassis attacks. The second infused item before 9 is not counted (no useful infusion for the armor), Repulsion Shield is absent (no shield); Enhanced Weapon arrives with Armor Modifications at 9. Infiltrator is not taken.',
    features: [
      {
        name: "Smith's tools and heavy armor",
        from: 3,
        per: { utility: 'tool' },
        source: "Armorer 3: proficiency with smith's tools (heavy armor is in the chassis)",
      },
      {
        name: 'Thunder Gauntlets',
        from: 3,
        per: { control: 'hit * 0.5 * 0.25 * enemyDpr' },
        source:
          'Armorer 3, Guardian: once per turn a gauntlet hit gives the target disadvantage on attacks against anyone but you (half of its attacks, a quarter damage each)',
      },
      {
        name: 'Defensive Field',
        from: 3,
        lane: 'bonus',
        pool: 'defensive-field',
        per: { survivability: 'level * 0.8' },
        source:
          'Armorer 3, Guardian: bonus action, temporary hit points equal to your artificer level, proficiency bonus uses a long rest',
      },
      ENH_WEAPON(9),
      {
        name: 'Perfected Armor (Guardian)',
        from: 15,
        lane: 'reaction',
        pool: 'pull',
        per: { damage: 'strike', control: 'pFail * 0.3 * enemyDpr' },
        source:
          'Armorer 15, Guardian: reaction, a creature ending its turn within 30 ft makes a Strength save or is pulled up to 25 ft and you may make a melee attack; proficiency bonus uses a long rest',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'artillerist',
    sub: 'Artillerist',
    source: 'TCE',
    free: SPELLS_FREE.artillerist,
    pools: [
      { id: 'repulsion', per: 'long', n: '4', from: 6 },
      { id: 'detonate', per: 'long', n: '2', from: 9 },
    ],
    note: 'Flamethrower or Force Ballista (the better each round) and Protector (temporary hit points) share the bonus action; the cannon is recreated with a slot, so it is up every fight. Two cannons at 15 double the damage.',
    features: [
      ENH_FOCUS,
      REPULSION,
      {
        name: "Woodcarver's tools",
        from: 3,
        per: { utility: 'tool' },
        source: "Artillerist 3: proficiency with woodcarver's tools",
      },
      {
        name: 'Eldritch Cannon (Flamethrower or Force Ballista)',
        from: 3,
        lane: 'bonus',
        per: {
          damage:
            '(1 + (level >= 15)) * max(spHit * 4.5 * (2 + (level >= 9)), T * 4.5 * (2 + (level >= 9)) * (0.5 + 0.5 * pFail))',
        },
        source:
          'Artillerist 3 and 9, 15: bonus action to activate; flamethrower 15 ft cone 2d8 fire (Dex save half) or force ballista 2d8 ranged spell attack; +1d8 at 9 (Explosive Cannon); two cannons at 15',
      },
      {
        name: 'Eldritch Cannon (Protector)',
        from: 3,
        lane: 'bonus',
        per: {
          support: '(4.5 + castMod) * 0.8 * allies * 0.5',
          survivability: '(4.5 + castMod) * 0.8 * 0.5',
        },
        source:
          'Artillerist 3: bonus action, creatures of your choice within 10 ft gain 1d8 + Int temporary hit points (half of them absorbed; temporary hit points do not stack, so a second cannon adds nothing)',
      },
      {
        name: 'Explosive Cannon (detonate)',
        from: 9,
        lane: 'action',
        pool: 'detonate',
        per: { damage: 'min(T, 3) * 13.5 * (0.5 + 0.5 * pFail)' },
        source:
          'Artillerist 9: action, the cannon explodes for 3d8 force in 20 ft (Dex save half); the cannon is rebuilt with a slot, two a day',
      },
      {
        name: 'Fortified Position',
        from: 15,
        per: { survivability: '2 * acValue', support: 'allies * 2 * acValue * 0.6' },
        source:
          'Artillerist 15: you and allies within 10 ft of a cannon have cover (+2 AC and Dexterity saves)',
      },
    ],
    riders: [
      {
        name: 'Arcane Firearm',
        from: 5,
        to: 'damage',
        add: '4.5',
        source:
          'Artillerist 5: a d8 bonus to one damage roll of every artificer spell cast through the wand, staff or rod',
      },
    ],
  }),
);

builds.push(
  base({
    id: 'battle-smith',
    sub: 'Battle Smith',
    source: 'TCE',
    free: SPELLS_FREE['battle-smith'],
    chassis: { attacks: ARM([1, 0], [3, 1], [5, 2]), weapon: { die: 4.5, flat: 0, atk: 0 } },
    pools: [
      { id: 'repulsion', per: 'long', n: '4', from: 6 },
      { id: 'jolt', per: 'long', n: 'max(1, castMod)', from: 9 },
    ],
    note: 'Longsword and shield with Int (Battle Ready), Enhanced Weapon as the second infused item (a magic weapon is required). Steel Defender: strike on a bonus action plus Deflect Attack on its reaction. Arcane Jolt is the damage mode (healing is the alternative).',
    features: [
      ENH_WEAPON(3),
      REPULSION,
      {
        name: "Smith's tools",
        from: 3,
        per: { utility: 'tool' },
        source:
          "Battle Smith 3: proficiency with smith's tools (martial weapons are in the chassis)",
      },
      {
        name: 'Steel Defender (strike)',
        from: 3,
        lane: 'bonus',
        per: { damage: 'spHit * (4.5 + prof) + spCrit * 4.5', control: '0.08 * enemyDpr' },
        source:
          'Battle Smith 3: command the defender as a bonus action, force-empowered rend on your spell attack modifier, 1d8 + proficiency bonus; it also blocks a lane (0.08 of an enemy round)',
      },
      {
        name: 'Steel Defender (Deflect Attack)',
        from: 3,
        per: {
          survivability: '0.5 * (enemyDpr / enemyAttacks) * (enemyHit - enemyHit * enemyHit)',
          support: '0.5 * (enemyDpr / enemyAttacks) * (enemyHit - enemyHit * enemyHit)',
        },
        source:
          "Battle Smith 3: the defender's reaction imposes disadvantage on an attack against a creature within 5 ft of it each round (half the time you, half an ally)",
      },
      {
        name: 'Arcane Jolt',
        from: 9,
        lane: 'free',
        pool: 'jolt',
        per: { damage: 'hit * if(level >= 15, 14, 7)' },
        source:
          'Battle Smith 9 and 15: once a turn when you or the defender hit, 2d6 extra force damage (4d6 at 15); Int modifier uses a long rest',
      },
      {
        name: 'Improved Defender',
        from: 15,
        per: { survivability: '0.1 * acValue', damage: '(2.5 + castMod) * 0.5' },
        source:
          'Battle Smith 15: the defender gets +2 AC and Deflect Attack deals 1d4 + Int force to the attacker (half the rounds); the AC is a small extra defence',
      },
    ],
  }),
);

writeBuilds('artificer.json', builds);
console.log(`artificer.json: ${builds.length} builds`);
