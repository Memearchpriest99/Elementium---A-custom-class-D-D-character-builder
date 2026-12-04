// Generates src/sim/v2/builds/druid.json: one build per Druid circle (Land, Moon, Dreams, Shepherd, Spores, Stars, Wildfire).
// Run: node scripts/sim-builds-druid.mjs && npx prettier --write src/sim/v2/builds/druid.json
// Contract: docs/sim-v2.md, src/sim/v2/BUILD_AUTHORING.md. Standard array, Wis 16 then +2 at 4 and 8, no feats, no items.
import {
  modAt,
  perLevel,
  plan,
  prog,
  spellRecord,
  writeBuilds,
} from './sim-builds-druid-sorcerer-lib.mjs';

/** Druid prepared spells = level + Wisdom modifier. */
const prepared = (level) => level + modAt(level);
/** Cantrips known: 2, 3 at level 4, 4 at level 10 (Druid table). */
const CANTRIPS = [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4];

const casting = (extra = {}, bonusCantrips = 0) => ({
  class: 'Druid',
  progression: 'full',
  ability: 'wis',
  ...(bonusCantrips
    ? { cantrips: perLevel((l) => CANTRIPS[l - 1] + (l >= 2 ? bonusCantrips : 0)) }
    : {}),
  ...extra,
});

const WILD_SHAPE_POOL = { id: 'wild-shape', per: 'short', n: '2', from: 2 };

// -- features shared by every circle ---------------------------------------------------------------------------------------
const skills = {
  name: 'Druid skills, tool, language, ritual casting',
  per: { utility: '2 * skill + tool + language + ritual' },
  source:
    'Druid 1: two skills from the class list, herbalism kit, Druidic, ritual casting of prepared druid rituals (background excluded)',
};
/** Beast Wild Shape for the circles that do not fight in it: a second hit point pool, a scout, forms with climb, swim, fly. */
const beastWildShape = [
  {
    name: 'Wild Shape (hit point buffer)',
    from: 2,
    lane: 'bonus',
    pool: 'wild-shape',
    rounds: 3,
    per: { survivability: '(2 * level + 8) * 0.8 * (0.5 + 0.5 * (level >= 18)) / fightRounds' },
    source:
      'Druid 2: assume a beast form for hours, its hit points (about 2 x level + 8, CR 1/4 at 2, 1/2 at 4, 1 at 8) are a second pool; half value because the druid then cannot cast, full value from Beast Spells at 18',
  },
  {
    name: 'Wild Shape (movement)',
    from: 2,
    per: { mobility: '1 + (level >= 4) + (level >= 8) * fly60' },
    source:
      'Druid 2/4/8: beast forms with climb and swim speed (4), then fly speed (8); a giant eagle form counts as fly 60',
  },
  {
    name: 'Wild Shape (scouting)',
    from: 2,
    per: { utility: 'explore + (level >= 8) * explore' },
    source: 'Druid 2/8: scout as an animal, then as a flier (exploration features 1 each)',
  },
];

// -- spell lists -----------------------------------------------------------------------------------------------------------
const CANTRIPS_BASE = [
  'Produce Flame',
  'Guidance',
  'Druidcraft',
  'Thorn Whip',
  'Shillelagh',
  'Mending',
];

/** Value-ranked druid spells; a build moves some to the front, the free circle spells are removed from it. */
const BASE = [
  'Entangle',
  'Healing Word',
  'Faerie Fire',
  'Moonbeam',
  'Hold Person',
  'Barkskin',
  'Thunderwave',
  'Detect Magic',
  'Call Lightning',
  'Conjure Animals',
  'Dispel Magic',
  'Lesser Restoration',
  'Pass without Trace',
  'Spike Growth',
  'Plant Growth',
  'Polymorph',
  'Wall of Fire',
  'Freedom of Movement',
  'Greater Restoration',
  'Mass Cure Wounds',
  'Insect Plague',
  'Conjure Woodland Beings',
  'Tree Stride',
  'Heal',
  "Heroes' Feast",
  'Sunbeam',
  'Fire Storm',
  'Regenerate',
  'Earthquake',
  'Animal Shapes',
  'Storm of Vengeance',
  'Shapechange',
  'Wind Wall',
  'Sleet Storm',
  'Cure Wounds',
  'Ice Storm',
  'Stoneskin',
  'Conjure Elemental',
  'Wall of Stone',
];
const order = (front, drop = []) => [
  ...front,
  ...BASE.filter((n) => !front.includes(n) && !drop.includes(n)),
];

// -- beast forms of the Moon druid (Monster Manual stat blocks, the CR limit of the Circle of the Moon table) ---------------
// hp, ac, to hit, attacks per round, average dice per hit, flat per hit
const MOON_FORMS = [
  { from: 2, name: 'brown bear (CR 1)', hp: 34, ac: 11, hit: 6, attacks: 2, die: 5.75, flat: 4 },
  { from: 6, name: 'polar bear (CR 2)', hp: 42, ac: 12, hit: 7, attacks: 2, die: 5.75, flat: 5 },
  { from: 9, name: 'ankylosaurus (CR 3)', hp: 68, ac: 15, hit: 6, attacks: 1, die: 14, flat: 4 },
  // elephant, triceratops and mammoth: gore plus a stomp that needs a prone target (trampling charge): the stomp counts half
  { from: 12, name: 'elephant (CR 4)', hp: 76, ac: 12, hit: 8, attacks: 2, die: 10.875, flat: 4.5 },
  {
    from: 15,
    name: 'triceratops (CR 5)',
    hp: 95,
    ac: 13,
    hit: 9,
    attacks: 2,
    die: 13.125,
    flat: 4.5,
  },
  { from: 18, name: 'mammoth (CR 6)', hp: 126, ac: 13, hit: 10, attacks: 2, die: 14.5, flat: 5.25 },
];
const formAt = (level) => [...MOON_FORMS].reverse().find((f) => f.from <= level) ?? MOON_FORMS[0];
const profAt = (level) => 2 + Math.floor((level - 1) / 4);

const builds = [];

// ======================================================= Land (anchor, forest circle) ==============================================
{
  const free = [
    { name: 'Barkskin', from: 3 },
    { name: 'Spider Climb', from: 3 },
    { name: 'Call Lightning', from: 5 },
    { name: 'Plant Growth', from: 5 },
    { name: 'Divination', from: 7 },
    { name: 'Freedom of Movement', from: 7 },
    { name: 'Commune with Nature', from: 9 },
    { name: 'Tree Stride', from: 9 },
  ];
  const freeNames = free.map((f) => f.name);
  const picks = plan(order([], freeNames), prepared, ['Druid']);
  builds.push({
    id: 'druid-land',
    class: 'Druid',
    subclass: 'Circle of the Land',
    source: 'PHB',
    note: 'Anchor, forest circle. Wis 16/18/20, hide armor and a wooden shield (AC 16). Control, zone and summon spells; Wild Shape as a hit point buffer and scout; Natural Recovery. Primal-strike-type features do not exist for Land. Changes against the first anchor: spells now respect the prepared-spell limit with the forest circle spells free, the Land bonus cantrip is a real cantrip slot, and the invented "Beast Speech" at 18 is replaced by Beast Spells (Wild Shape buffer at full value). Nature\'s Ward is worth a sliver of survivability and half a utility point.',
    chassis: { hitDie: 8, mainAbility: 'wis', ac: 16, saves: ['int', 'wis'] },
    resources: { casting: casting({ recovery: 'ceil(level / 2)' }, 1), pools: [WILD_SHAPE_POOL] },
    spells: spellRecord(CANTRIPS_BASE, picks, free),
    features: [
      skills,
      ...beastWildShape,
      {
        name: "Land's Stride",
        from: 6,
        per: { mobility: 'ignore' },
        source:
          'Land 6: moving through nonmagical difficult terrain costs no extra movement; advantage against magical plants',
      },
      {
        name: "Nature's Ward",
        from: 10,
        per: { survivability: 'incoming * 0.02', utility: '0.5' },
        source:
          'Land 10: immune to poison and disease; cannot be charmed or frightened by elementals and fey',
      },
      {
        name: "Nature's Sanctuary",
        from: 14,
        per: { survivability: 'incoming * 0.15' },
        source:
          'Land 14: beasts and plants must make a Wisdom save to attack you (about a third of enemies, half of them fail)',
      },
    ],
  });
}

// ======================================================= Moon ==================================================================
{
  const picks = plan(
    order(
      [
        'Healing Word',
        'Entangle',
        'Barkskin',
        'Faerie Fire',
        'Detect Magic',
        'Hold Person',
        'Conjure Animals', // one action before the change, then concentration while the bear fights
        'Spike Growth',
        'Lesser Restoration',
      ],
      ['Moonbeam', 'Call Lightning', 'Thunderwave', 'Wall of Fire', 'Fire Storm'],
    ),
    prepared,
    ['Druid'],
  );
  const L = (fn) => perLevel((l) => (l < 2 ? 0 : fn(formAt(l), l)));
  const hpExpr = MOON_FORMS.slice()
    .reverse()
    .reduce(
      (acc, f, i, arr) =>
        i === arr.length - 1 ? `${f.hp}` : `if(level >= ${f.from}, ${f.hp}, ${acc})`,
      '',
    );
  // build the nested if from the top form down
  const nest = (key) => {
    let s = `${MOON_FORMS[0][key]}`;
    for (let i = 1; i < MOON_FORMS.length; i++)
      s = `if(level >= ${MOON_FORMS[i].from}, ${MOON_FORMS[i][key]}, ${s})`;
    return s;
  };
  void hpExpr;
  builds.push({
    id: 'druid-moon',
    class: 'Druid',
    subclass: 'Circle of the Moon',
    source: 'PHB',
    note: 'Wis 16/18/20, fights in Wild Shape. Chassis AC, attacks and weapon are the typical combat beast of the Circle Forms table at that level (brown bear, polar bear, ankylosaurus, elephant, triceratops, mammoth; the attack action is generated from them; Moonbeam and Call Lightning, which need the action every round, are not prepared (judging fix: the engine cast them instead of attacking; Beast Spells at 18 is not scored), Conjure Animals is, cast before the change). The beast hit points are a pool (survivability), Combat Wild Shape slot healing, fly/swim/climb forms are mobility, scouting forms utility. AC is the beast AC; Barkskin (listed, overridden to raise AC to 16) is how a Moon druid fixes it. Primal Strike 6 (magic attacks) is worth nothing on the six axes; Elemental Wild Shape 10 is an AC bonus and, at 10-11 only, the earth elemental slams above the ankylosaurus (two uses); Beast Spells 18 and Timeless Body are not scored.',
    chassis: {
      hitDie: 8,
      mainAbility: 'wis',
      ac: L((f) => f.ac),
      saves: ['int', 'wis'],
      attacks: L((f) => f.attacks),
      weapon: {
        die: L((f) => f.die),
        flat: L((f, l) => f.flat - modAt(l)),
        atk: L((f, l) => f.hit - profAt(l) - modAt(l)),
      },
    },
    resources: { casting: casting(), pools: [WILD_SHAPE_POOL] },
    spells: spellRecord(
      ['Guidance', 'Druidcraft', 'Produce Flame', 'Thorn Whip', 'Shillelagh', 'Mending'],
      picks,
    ),
    features: [
      skills,
      {
        name: 'Combat Wild Shape (beast hit point pool)',
        from: 2,
        lane: 'bonus',
        pool: 'wild-shape',
        play: 'wild-shape-form',
        rounds: 3,
        per: { survivability: `(${nest('hp')}) * 0.8 / fightRounds` },
        source:
          'Moon 2: Wild Shape as a bonus action, Circle Forms CR 1 (CR level/3 from 6, 2 uses a short rest); hit points of the stat block: brown bear 34, polar bear 42 (6), ankylosaurus 68 (9), elephant 76 (12), triceratops 95 (15), mammoth 126 (18); the pool refreshes with each new form',
      },
      {
        name: 'Combat Wild Shape (slot healing)',
        from: 2,
        lane: 'bonus',
        slot: 1,
        per: { survivability: '4.5 * slotLevel * 0.8' },
        source:
          'Moon 2: while transformed, a bonus action spends one spell slot to regain 1d8 hit points per slot level',
      },
      {
        name: 'Wild Shape (movement)',
        from: 2,
        per: { mobility: '2 + (level >= 4) + (level >= 8) * fly60' },
        source:
          'Moon 2/4/8: panther-speed forms with climb (2: +10 for a form of 40-50 ft and climb, +1 from the bonus-action change), swim forms from 4, fly 60 forms from 8 (Circle Forms table: no flying below 8, no swimming below 4)',
      },
      {
        name: 'Wild Shape (scouting)',
        from: 2,
        per: { utility: 'explore + (level >= 8) * explore' },
        source: 'Druid 2/8: scout as an animal, then as a flier',
      },
      {
        name: 'Elemental Wild Shape',
        from: 10,
        per: { survivability: '2 * acValue', mobility: '1' },
        source:
          'Moon 10: two uses to become an air, earth, fire or water elemental (AC 15-17 against a beast AC of 12-13, used about half of the fights = +2 AC; burrow, swim or fly 90 counts 1 point on top of the beast forms)',
      },
      {
        name: 'Elemental Wild Shape (slams)',
        from: 10,
        until: 11, // from 12 the elephant, triceratops and mammoth match the elemental slams
        pool: 'wild-shape',
        play: 'wild-shape-form',
        cost: 2,
        rounds: 3,
        per: { damage: 'max(0, 2 * clamp((29 - tgtAc) / 20, 0.05, 0.95) * 14 - action)' },
        source:
          'Moon 10: two Wild Shape uses for an earth elemental (MM CR 5: two slams +8, 2d8 + 5) instead of the ankylosaurus (one tail, 4d6 + 4); the damage above the beast action, while uses last (a use costs two, about half of the fights)',
      },
      {
        name: 'Thousand Forms',
        from: 14,
        per: { utility: 'social', mobility: '0.5' },
        source:
          'Moon 14: alter self at will (disguise as a social tool, aquatic adaptation: swim speed)',
      },
    ],
  });
}

// ======================================================= Dreams ================================================================
{
  const picks = plan(
    order(
      [
        'Healing Word',
        'Cure Wounds',
        'Entangle',
        'Faerie Fire',
        'Healing Spirit',
        'Moonbeam',
        'Lesser Restoration',
        'Hold Person',
        'Aura of Vitality',
        'Call Lightning',
        'Dispel Magic',
        'Conjure Animals',
      ],
      ['Thunderwave', 'Wall of Fire', 'Insect Plague', 'Fire Storm'],
    ),
    prepared,
    ['Druid'],
  );
  builds.push({
    id: 'druid-dreams',
    class: 'Druid',
    subclass: 'Circle of Dreams',
    source: 'XGE',
    note: 'Wis 16/18/20. Healer-controller: Balm of the Summer Court, Hidden Paths teleport, party camp stealth; healing and control spell list; Wild Shape used as beast scouting buffer (no circle spells). Walker in Dreams is travel and information, valued as 2 utility points and no mobility (travel, not per round).',
    chassis: { hitDie: 8, mainAbility: 'wis', ac: 16, saves: ['int', 'wis'] },
    resources: {
      casting: casting(),
      pools: [
        WILD_SHAPE_POOL,
        { id: 'balm', per: 'long', n: 'level / floor(level / 2)', from: 2 },
        { id: 'hidden-paths', per: 'long', n: 'max(mod, 1)', from: 10 },
      ],
    },
    spells: spellRecord(CANTRIPS_BASE, picks),
    features: [
      skills,
      ...beastWildShape,
      {
        name: 'Balm of the Summer Court',
        from: 2,
        lane: 'bonus',
        pool: 'balm',
        per: {
          support: 'floor(level / 2) * 4.5 * 0.8',
          survivability: 'floor(level / 2) * 4.5 * 0.8 * 0.25',
        },
        source:
          'Dreams 2: pool of level d6, a bonus action spends up to half the druid level in dice from 120 ft away: heal their sum (3.5 each) and 1 temporary hit point per die (4.5 per die x 0.8); pool n = level / (level / 2) uses a day; one fourth of the uses go to the druid',
      },
      {
        name: 'Hearth of Moonlight and Shadow',
        from: 6,
        per: { utility: 'explore' },
        source:
          'Dreams 6: +5 Stealth and Perception to the party in a camp sphere on every rest (exploration, 1)',
      },
      {
        name: 'Hidden Paths (bonus action teleport)',
        from: 10,
        per: { mobility: '6 * min(1, max(mod, 1) / encounters)' },
        source:
          'Dreams 10: teleport 60 ft as a bonus action, Wisdom modifier (min 1) uses a day = 60 ft x uses per fight / 10; the 30 ft ally teleport (half) is covered by the same action',
      },
      {
        name: 'Walker in Dreams',
        from: 14,
        per: { utility: 'explore + social' },
        source:
          'Dreams 14: after a short rest cast dream, scrying or teleportation circle (to the last long rest place) without a slot',
      },
    ],
  });
}

// ======================================================= Shepherd ==============================================================
{
  const picks = plan(
    order(
      [
        'Entangle',
        'Healing Word',
        'Faerie Fire',
        'Summon Beast',
        'Barkskin',
        'Conjure Animals',
        'Summon Fey',
        'Moonbeam',
        'Call Lightning',
        'Dispel Magic',
        'Conjure Woodland Beings',
        'Summon Elemental',
        'Conjure Elemental',
        'Mass Cure Wounds',
        'Conjure Fey',
      ],
      ['Thunderwave', 'Wall of Fire', 'Fire Storm', 'Hold Person'],
    ),
    prepared,
    ['Druid'],
  );
  builds.push({
    id: 'druid-shepherd',
    class: 'Druid',
    subclass: 'Circle of the Shepherd',
    source: 'XGE',
    note: 'Wis 16/18/20. Summoner: Conjure Animals, Summon Beast/Fey/Elemental and Conjure Woodland Beings (spell overrides in spellOverrides/druid-sorcerer.json), Bear Spirit totem (temporary hit points for the party) once a short rest. Mighty Summoner (+2 hp per Hit Die, magic) is valued at 0.15 of an ally for the summons staying alive; Unicorn and Hawk spirits are not scored (the bear is the best of the three on these axes). Speech of the Woods: Sylvan and speaking to beasts.',
    chassis: { hitDie: 8, mainAbility: 'wis', ac: 16, saves: ['int', 'wis'] },
    resources: {
      casting: casting(),
      pools: [
        WILD_SHAPE_POOL,
        { id: 'spirit-totem', per: 'short', n: '1', from: 2 },
        { id: 'faithful-summons', per: 'long', n: '1', from: 14 },
      ],
    },
    spells: spellRecord(CANTRIPS_BASE, picks),
    features: [
      skills,
      ...beastWildShape,
      {
        name: 'Speech of the Woods',
        from: 2,
        per: { utility: 'language + social' },
        source: 'Shepherd 2: speak, read and write Sylvan, converse with beasts and many fey',
      },
      {
        name: 'Spirit Totem (Bear Spirit)',
        from: 2,
        lane: 'bonus',
        pool: 'spirit-totem',
        rounds: 1,
        per: {
          support: '(5 + level) * 0.8 * allies',
          survivability: '(5 + level) * 0.8',
        },
        source:
          'Shepherd 2: bonus action, once a short or long rest, a 30 ft aura; the bear spirit gives each creature of your choice 5 + druid level temporary hit points (3 allies and the druid, 0.8 each)',
      },
      {
        name: 'Mighty Summoner',
        from: 6,
        per: { support: '0.5 * 0.15 * allyDpr' },
        source:
          'Shepherd 6: summoned beasts and fey have 2 extra hit points per Hit Die and magical attacks; judgement: one summon survives one more round in about 15% of the fights where a summon is out, and a summon is out in about half the rounds (judging fix: it was counted every round)',
      },
      {
        name: 'Guardian Spirit',
        from: 10,
        per: { support: 'level / 2 * 3 * 0.8 * 0.25' },
        source:
          'Shepherd 10: summoned beasts and fey that end a turn in the totem aura regain half the druid level; about three summons, totem up and summons out in a quarter of the rounds',
      },
      {
        name: 'Faithful Summons',
        from: 14,
        lane: 'reaction',
        pool: 'faithful-summons',
        rounds: 3,
        per: { damage: '0.5 * allyDpr', survivability: 'incoming * 0.4' },
        source:
          'Shepherd 14: at 0 hit points (or incapacitated) conjure animals as a 9th level spell, four CR 2 beasts, 1 hour, no concentration, once a long rest; valued as an emergency summon that triggers in a minority of days: half an ally of damage and 40% of incoming absorbed for three rounds',
      },
    ],
  });
}

// ======================================================= Spores ================================================================
{
  const free = [
    { name: 'Blindness/Deafness', from: 3 },
    { name: 'Gentle Repose', from: 3 },
    { name: 'Animate Dead', from: 5 },
    { name: 'Gaseous Form', from: 5 },
    { name: 'Blight', from: 7 },
    { name: 'Confusion', from: 7 },
    { name: 'Cloudkill', from: 9 },
    { name: 'Contagion', from: 9 },
  ];
  const picks = plan(
    order(
      [
        'Entangle',
        'Healing Word',
        'Faerie Fire',
        'Barkskin',
        'Moonbeam',
        'Detect Magic',
        'Call Lightning',
        'Conjure Animals',
        'Dispel Magic',
      ],
      ['Thunderwave', 'Insect Plague', 'Fire Storm', 'Hold Person'],
    ),
    prepared,
    ['Druid'],
  );
  const halo = '(2.5 + (level >= 6) + (level >= 10) + (level >= 14))';
  builds.push({
    id: 'druid-spores',
    class: 'Druid',
    subclass: 'Circle of Spores',
    source: 'TCE',
    note: 'Wis 16/18/20, melee druid: shillelagh quarterstaff (d8 + Wis, one attack), Barkskin, circle spells free. Symbiotic Entity is used every fight (one Wild Shape use of two, so Halo of Spores is always doubled). Halo of Spores damage is a reaction each round, Spreading Spores a bonus-action zone, Fungal Infestation a zombie (1 hp, one slam) Wisdom-modifier times a day.',
    chassis: {
      hitDie: 8,
      mainAbility: 'wis',
      ac: 16,
      saves: ['int', 'wis'],
      attacks: 1,
      weapon: { die: 4.5 },
    },
    resources: {
      casting: casting({}, 1),
      pools: [WILD_SHAPE_POOL, { id: 'infestation', per: 'long', n: 'max(mod, 1)', from: 6 }],
    },
    spells: spellRecord(
      ['Chill Touch', 'Shillelagh', 'Produce Flame', 'Guidance', 'Druidcraft', 'Thorn Whip'],
      picks,
      free,
    ),
    features: [
      skills,
      ...beastWildShape.slice(1),
      {
        name: 'Halo of Spores',
        from: 2,
        until: 9, // Spreading Spores (10): while the cube persists you cannot use the Halo reaction (the cube replaces it)
        lane: 'reaction',
        per: { damage: `${halo} * pFail` },
        source:
          'Spores 2: reaction, 1d4 necrotic (d6 at 6, d8 at 10, d10 at 14) to a creature that moves within 10 ft or starts its turn there, Con save negates',
      },
      {
        name: 'Symbiotic Entity (temporary hit points)',
        from: 2,
        lane: 'action',
        pool: 'wild-shape',
        play: 'symbiotic-entity', // temporary hit points and the damage bonus come from one use
        rounds: 3,
        per: { survivability: '4 * level * 0.8 / fightRounds' },
        source:
          'Spores 2: an action and a Wild Shape use give 4 temporary hit points per druid level for 10 minutes',
      },
      {
        name: 'Symbiotic Entity (Halo doubled)',
        from: 2,
        until: 9, // from 10 the doubled Halo damage is the cube's (Spreading Spores)
        lane: 'free',
        pool: 'wild-shape',
        play: 'symbiotic-entity',
        rounds: 3,
        per: { damage: `${halo} * pFail` },
        source:
          'Spores 2: the Halo damage die is rolled twice while the entity lasts (the Halo reaction, level 2-9)',
      },
      {
        name: 'Symbiotic Entity (melee)',
        from: 2,
        lane: 'free',
        pool: 'wild-shape',
        play: 'symbiotic-entity',
        needs: 'attack', // judging fix: the extra 1d6 needs a melee weapon hit, not a round spent on a spell
        rounds: 3,
        per: { damage: 'attacks * hit * 3.5' },
        source:
          'Spores 2: melee weapon hits deal an extra 1d6 necrotic (one quarterstaff attack a round, only on rounds the action is the Attack)',
      },
      {
        name: 'Fungal Infestation',
        from: 6,
        lane: 'reaction',
        pool: 'infestation',
        rounds: 2,
        per: {
          damage: 'clamp((21 - tgtAc + 3) / 20, 0.05, 0.95) * 4.5',
          control: '0.25 * enemyDpr',
        },
        source:
          'Spores 6: reaction, a dead Small or Medium creature within 10 ft becomes a zombie with 1 hp that makes one melee attack (+3, 1d6+1) for an hour; Wisdom modifier uses a day; it draws one enemy attack',
      },
      {
        name: 'Spreading Spores',
        from: 10,
        lane: 'bonus',
        rounds: 3,
        conc: false,
        per: { damage: `2 * ${halo} * pFail * min(T, 2)` },
        source:
          'Spores 10: bonus action, a 10 ft cube for a minute repeats the Halo damage (doubled by Symbiotic Entity) to creatures that enter or start there, Con save negates, once per turn per creature',
      },
      {
        name: 'Fungal Body',
        from: 14,
        per: { survivability: 'incoming * 0.05' },
        source:
          'Spores 14: cannot be blinded, deafened, frightened or poisoned; critical hits against you are normal hits (about 5% of the damage taken)',
      },
    ],
  });
}

// ======================================================= Stars =================================================================
{
  const free = [{ name: 'Guiding Bolt', from: 2 }];
  const picks = plan(
    order(
      [
        'Healing Word',
        'Entangle',
        'Faerie Fire',
        'Cure Wounds',
        'Moonbeam',
        'Hold Person',
        'Barkskin',
        'Lesser Restoration',
      ],
      ['Thunderwave', 'Insect Plague', 'Fire Storm'],
    ),
    prepared,
    ['Druid'],
  );
  const die = '(4.5 + 4.5 * (level >= 10))';
  builds.push({
    id: 'druid-stars',
    class: 'Druid',
    subclass: 'Circle of Stars',
    source: 'TCE',
    note: 'Wis 16/18/20. Starry Form is used every fight (one Wild Shape use); Archer (bonus action arrow) is the damage choice, Chalice is a heal rider counted at half (the choice is made per form until 10, when it can change each turn, so a flat half for both), Dragon is a concentration bonus counted as 2% of the damage taken and, from 10, a fly 20 hover half of the time. Cosmic Omen: weal (support) or woe (control), each half of the days. Guiding Bolt is the free circle spell and is also cast free prof times a day (Star Map).',
    chassis: { hitDie: 8, mainAbility: 'wis', ac: 16, saves: ['int', 'wis'] },
    resources: {
      casting: casting({}, 1),
      pools: [
        WILD_SHAPE_POOL,
        { id: 'star-map', per: 'long', n: 'prof', from: 2 },
        { id: 'omen', per: 'long', n: 'prof', from: 6 },
      ],
    },
    spells: spellRecord(
      ['Guidance', 'Produce Flame', 'Druidcraft', 'Thorn Whip', 'Shillelagh', 'Mending'],
      picks,
      free,
    ),
    features: [
      skills,
      ...beastWildShape,
      {
        name: 'Starry Form (Archer, Dragon, Full of Stars)',
        from: 2,
        lane: 'bonus',
        pool: 'wild-shape',
        rounds: 3,
        per: {
          damage: `(${die} + mod) * spHit + spCrit * ${die}`,
          survivability: 'incoming * (0.02 + 0.3 * (level >= 14))',
        },
        source:
          'Stars 2/10/14: Wild Shape use, 10 minutes; Archer: bonus action ranged spell attack 1d8 + Wis radiant (2d8 at 10); Dragon: concentration saves treat 9 or lower as 10; Full of Stars 14: resistance to bludgeoning, piercing and slashing (a third of the damage)',
      },
      {
        name: 'Guiding Bolt (Star Map free casts)',
        from: 2,
        lane: 'action',
        pool: 'star-map',
        rounds: 1,
        per: { damage: '14 * spHit + 14 * spCrit', support: 'allyPerAttack * advGain' },
        source:
          'Stars 2: guiding bolt (4d6 radiant, next attack against the target has advantage) without a slot, proficiency bonus times a long rest',
      },
      {
        name: 'Twinkling Constellations (flight)',
        from: 10,
        per: { mobility: '1' },
        source:
          'Stars 10: Dragon constellation grants fly 20 hover (2 points) in about half of the turns (the form can change each turn)',
      },
      {
        name: 'Cosmic Omen (weal)',
        from: 6,
        lane: 'reaction',
        pool: 'omen',
        rounds: 1,
        per: { support: '0.5 * allyPerAttack * 3.5 / 20 / allyHit * 1.3' },
        source:
          'Stars 6: weal (even die, half of the days): reaction adds d6 to an ally attack, save or check within 30 ft; prof uses; x1.3 for saves and checks',
      },
      {
        name: 'Cosmic Omen (woe)',
        from: 6,
        lane: 'reaction',
        pool: 'omen',
        rounds: 1,
        per: { control: '0.5 * enemyDpr / enemyAttacks * 3.5 / 20' },
        source:
          'Stars 6: woe (odd die, half of the days): reaction subtracts d6 from an enemy roll within 30 ft; one attack is 3.5/20 less likely to hit',
      },
    ],
    riders: [
      {
        name: 'Chalice (Starry Form)',
        from: 2,
        to: 'heal',
        add: `(${die} + mod) * 0.5`,
        source:
          'Stars 2/10: whenever a slot spell restores hit points, you or a creature within 30 ft regain 1d8 + Wis (2d8 at 10); counted at half (not the constellation every fight)',
      },
    ],
  });
}

// ======================================================= Wildfire ==============================================================
{
  const free = [
    { name: 'Burning Hands', from: 2 },
    { name: 'Cure Wounds', from: 2 },
    { name: 'Flaming Sphere', from: 3 },
    { name: 'Scorching Ray', from: 3 },
    { name: 'Plant Growth', from: 5 },
    { name: 'Revivify', from: 5 },
    { name: 'Aura of Life', from: 7 },
    { name: 'Fire Shield', from: 7 },
    { name: 'Flame Strike', from: 9 },
    { name: 'Mass Cure Wounds', from: 9 },
  ];
  const freeNames = free.map((f) => f.name);
  const picks = plan(
    order(
      [
        'Entangle',
        'Healing Word',
        'Faerie Fire',
        'Moonbeam',
        'Hold Person',
        'Call Lightning',
        'Conjure Animals',
        'Dispel Magic',
        'Wall of Fire',
      ],
      ['Thunderwave', 'Insect Plague', ...freeNames],
    ),
    prepared,
    ['Druid'],
  );
  builds.push({
    id: 'druid-wildfire',
    class: 'Druid',
    subclass: 'Circle of Wildfire',
    source: 'TCE',
    note: 'Wis 16/18/20. Wildfire spirit summoned every fight (one Wild Shape use); the spirit attacks on a bonus action (Flame Seed: spell attack, 1d6 + proficiency fire) and draws attacks. Enhanced Bond is two riders (d8 on one fire damage or healing roll, always while the spirit is out). Cauterizing Flames is split half damage and half healing because one use is one or the other. The circle spells (burning hands, cure wounds, flaming sphere, scorching ray, plant growth, revivify, aura of life, fire shield, flame strike, mass cure wounds) are free extras. Spirit teleport moving allies 15 ft is counted as 0.75 mobility.',
    chassis: { hitDie: 8, mainAbility: 'wis', ac: 16, saves: ['int', 'wis'] },
    resources: {
      casting: casting(),
      pools: [
        WILD_SHAPE_POOL,
        { id: 'cauterizing', per: 'long', n: 'prof', from: 10 },
        { id: 'blazing-revival', per: 'long', n: '1', from: 14 },
      ],
    },
    spells: spellRecord(
      ['Produce Flame', 'Guidance', 'Druidcraft', 'Thorn Whip', 'Shillelagh', 'Mending'],
      picks,
      free,
    ),
    features: [
      skills,
      ...beastWildShape.slice(1),
      {
        name: 'Summon Wildfire Spirit',
        from: 2,
        lane: 'action',
        pool: 'wild-shape',
        rounds: 3,
        per: { damage: '7 * pFail * T / 3', control: '0.12 * enemyDpr' },
        source:
          'Wildfire 2: an action and one Wild Shape use; creatures within 10 ft of the spirit make a Dex save or take 2d6 fire (once, spread over the three rounds of the effect); the spirit (AC 13, 5 + 5 x level hp, Dodge by default) draws one enemy: 0.12 of an enemy round',
      },
      {
        name: 'Wildfire Spirit (Flame Seed)',
        from: 2,
        lane: 'bonus',
        rounds: 1,
        per: { damage: '(3.5 + prof) * spHit', mobility: '0.75' },
        source:
          'Wildfire 2: bonus action command, Flame Seed is a spell attack for 1d6 + proficiency fire; Fiery Teleportation moves the spirit and allies 15 ft (half of 1.5)',
      },
      {
        name: 'Cauterizing Flames',
        from: 10,
        lane: 'reaction',
        pool: 'cauterizing',
        rounds: 1,
        per: {
          damage: '(11 + mod) * 0.5',
          support: '(11 + mod) * 0.8 * 0.5',
          survivability: '(11 + mod) * 0.8 * 0.5 * 0.25',
        },
        source:
          'Wildfire 10: a creature dying within 30 ft leaves a flame that heals or burns 2d10 + Wis (reaction, prof times a day); half of the uses each',
      },
      {
        name: 'Blazing Revival',
        from: 14,
        lane: 'reaction',
        pool: 'blazing-revival',
        rounds: 3,
        per: { survivability: 'hp * 0.5 * 0.8 / fightRounds' },
        source:
          'Wildfire 14: at 0 hit points the spirit drops to 0 and you regain half your hit points and stand up, once a long rest',
      },
    ],
    riders: [
      {
        name: 'Enhanced Bond (fire damage)',
        from: 6,
        to: 'damage',
        damageType: ['fire'],
        add: '4.5',
        source:
          'Wildfire 6: a spell that deals fire damage while the spirit is out adds a d8 to one damage roll',
      },
      {
        name: 'Enhanced Bond (healing)',
        from: 6,
        to: 'heal',
        add: '4.5',
        source:
          'Wildfire 6: a spell that restores hit points while the spirit is out adds a d8 to one healing roll',
      },
    ],
  });
}

// the Land anchor keeps its position first
writeBuilds('src/sim/v2/builds/druid.json', builds);
console.log(`druid.json: ${builds.length} builds`);
void prog;
