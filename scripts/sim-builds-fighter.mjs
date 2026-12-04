// Generates src/sim/v2/builds/fighter.json: the Champion anchor (kept from the file) plus one build per other Fighter subclass.
// Run: node scripts/sim-builds-fighter.mjs   (then npx prettier --write src/sim/v2/builds/fighter.json)
import fs from 'node:fs';

const FILE = 'src/sim/v2/builds/fighter.json';
const existing = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const champion = existing.find((b) => b.id === 'fighter-champion');

const step = (...pairs) => pairs.map(([from, value]) => ({ from, value }));
const F = (name, from, per, source, extra = {}) => ({ name, from, ...extra, per, source });

// ---- shared expressions -------------------------------------------------------------
// save DC 8 + prof + Str modifier (maneuvers, Ferocious Charger) or + Int 14 (Psi Warrior, Arcane Shot) against the benchmark save bonus
const SV_STR = 'clamp((7 + prof + mod - tgtSave) / 20, 0.05, 0.95)';
const SV_INT = 'clamp((7 + prof + 2 - tgtSave) / 20, 0.05, 0.95)';
const SV_CON = 'clamp((7 + prof + conMod - tgtSave) / 20, 0.05, 0.95)';
const HITDMG = 'enemyDpr / enemyAttacks'; // damage of one enemy hit

// ---- shared Fighter base --------------------------------------------------------------
const baseFeatures = () => [
  F(
    'Action Surge',
    2,
    { damage: 'action' },
    'Fighter 2: one additional action on your turn, 1 use (2 at 17), short rest',
    { lane: 'extra', pool: 'action-surge', maxPerFight: 1 },
  ),
  F(
    'Second Wind',
    1,
    { survivability: '(5.5 + level) * 0.8' },
    'Fighter 1: bonus action, regain 1d10 + fighter level hit points, short rest',
    { lane: 'bonus', pool: 'second-wind' },
  ),
  F(
    'Indomitable',
    9,
    { survivability: 'incoming * 0.02' },
    'Fighter 9/13/17: reroll a failed saving throw, 1/2/3 uses a long rest (about 2% of the damage taken)',
  ),
  F(
    'Fighter skills',
    1,
    { utility: '2 * skill' },
    'Fighter 1: two skill proficiencies (background excluded: equal for every build)',
  ),
];
const basePools = () => [
  { id: 'action-surge', per: 'short', n: 'if(level >= 17, 2, 1)', from: 2 },
  { id: 'second-wind', per: 'short', n: '1' },
];
const attacksProg = step([1, 1], [5, 2], [11, 3]);
// two-handed: chain mail 16, plate 18 at level 5 (as the Champion anchor); sword and board: +2
const AC_2H = step([1, 16], [5, 18]);
const AC_SB = step([1, 18], [5, 20]);
const chassis2h = () => ({
  hitDie: 10,
  mainAbility: 'str',
  ac: AC_2H,
  saves: ['str', 'con'],
  attacks: attacksProg,
  weapon: { die: 7.333 },
});
const chassisSB = (flat) => ({
  hitDie: 10,
  mainAbility: 'str',
  ac: AC_SB,
  saves: ['str', 'con'],
  attacks: attacksProg,
  weapon: { die: 4.5, flat },
});

const mk = (id, subclass, source, note, chassis, features, extra = {}) => ({
  id,
  class: 'Fighter',
  subclass,
  source,
  note,
  chassis,
  resources: {
    pools: [...basePools(), ...(extra.pools ?? [])],
    ...(extra.casting ? { casting: extra.casting } : {}),
  },
  ...(extra.spells ? { spells: extra.spells } : {}),
  features: [...baseFeatures(), ...features],
  ...(extra.riders ? { riders: extra.riders } : {}),
});

const builds = [];

// ---- Champion (anchor, extended) -----------------------------------------------------
if (!champion.features.some((f) => f.name === 'Additional Fighting Style')) {
  champion.features.push(
    F(
      'Additional Fighting Style',
      10,
      { survivability: 'acValue' },
      'Champion 10: a second Fighting Style, Defense (+1 AC while wearing armor)',
    ),
  );
}
champion.features = champion.features.filter((f) => f.name !== 'Indomitable');
champion.features.push(
  F(
    'Indomitable',
    9,
    { survivability: 'incoming * 0.02' },
    'Fighter 9/13/17: reroll a failed saving throw, 1/2/3 uses a long rest (about 2% of the damage taken)',
  ),
);
champion.note =
  'Anchor build: greatsword with Great Weapon Fighting (2d6 rerolling 1s and 2s = 7.333), Strength 16 then 18 then 20, no feats; matches the legacy fighter() damage. Superior Critical is the critMin steps (19 at 3, 18 at 15); Champion 3 itself is that Improved Critical.';
builds.push(champion);

// ---- Battle Master ---------------------------------------------------------------------
{
  const D = 'if(level >= 18, 6.5, if(level >= 10, 5.5, 4.5))'; // superiority die average
  const MANEUVER_SHARE = { damage: 3, control: 1, support: 1, survivability: 1 };
  const per = {
    // dice are shared by every maneuver: the engine splits the pool between the axes (`poolShare`), no hand weights
    damage: `hit * ${D} + 0.5 * min(1 - hit, ${D} / 20) * strike / max(hit, 0.05)`,
    control: `${SV_STR} * 0.35 * ${'enemyDpr'}`,
    support: `allyPerAttack * advGain + 0.8 * ${D}`,
    survivability: `min(1, hitsTaken) * (${D} + 2)`,
  };
  builds.push(
    mk(
      'fighter-battle-master',
      'Battle Master',
      'PHB',
      "Greatsword with Great Weapon Fighting. Maneuvers known: Precision Attack, Trip Attack, Riposte, Menacing Attack, Parry, Rally, Commander's Strike (the table staples). Dice are spent on whichever maneuver fits the axis: the engine splits the pool between the axes (poolShare damage 3, others 1). Skipped (worth nothing on any axis): Student of War artisan tool counted as a tool, Know Your Enemy counted as 0.5 utility.",
      chassis2h(),
      [
        F(
          'Maneuvers (4 dice)',
          3,
          per,
          "Battle Master 3: four d8 superiority dice (short rest), maneuver DC 8 + prof + Str; Precision Attack +d8 to hit, Trip Attack +d8 and prone (Str save), Menacing Attack frightened, Parry reduces damage by d8 + Dex (+2), Rally temp HP d8, Commander's Strike lets an ally attack with +d8",
          { pool: 'superiority', until: 6, maxPerFight: 2, poolShare: MANEUVER_SHARE },
        ),
        F(
          'Maneuvers (5-6 dice)',
          7,
          per,
          'Battle Master 7/15: five then six superiority dice; d10 at 10, d12 at 18 (Improved Combat Superiority); about three dice a fight',
          { pool: 'superiority', maxPerFight: 3, poolShare: MANEUVER_SHARE },
        ),
        F(
          'Relentless',
          15,
          per,
          'Battle Master 15: when you roll initiative with no superiority dice left, regain one (once an encounter)',
          { pool: 'relentless', maxPerFight: 1, poolShare: MANEUVER_SHARE },
        ),
        F(
          'Student of War and Know Your Enemy',
          3,
          { utility: 'tool + (level >= 7) * 0.5' },
          'Battle Master 3: one artisan tool (0.5); 7: Know Your Enemy compares capabilities of a creature after a minute of study (0.5 knowledge)',
        ),
      ],
      {
        pools: [
          {
            id: 'superiority',
            per: 'short',
            n: 'if(level >= 15, 6, if(level >= 7, 5, 4))',
            from: 3,
          },
          { id: 'relentless', per: 'encounter', n: '0.5', from: 15 },
        ],
      },
    ),
  );
}

// ---- Eldritch Knight -------------------------------------------------------------------
builds.push(
  mk(
    'fighter-eldritch-knight',
    'Eldritch Knight',
    'PHB',
    'Longsword and shield with Dueling, Intelligence 14 (castMod 2). Spells known follow the class table (3 at 3, 4 at 4, 5 at 7, 6 at 8, 7 at 10, 8 at 11, 9 at 13, 10 at 14, 11 at 16), gained in the order listed through `from`; cantrips 2 at 3, 3 at 10; abjuration/evocation picks except Misty Step (level 8 any-school pick) and Haste (14). Skipped: Weapon Bond (cannot be disarmed, summon the weapon: about nothing on the six axes).',
    chassisSB(2),
    [
      F(
        'War Magic',
        7,
        { damage: '0.15 * strike' },
        'Eldritch Knight 7: after casting a cantrip as an action, one weapon attack as a bonus action (the cantrip replaces one attack, so the net is the cantrip rider only: Booming Blade or Green-Flame Blade extra damage, about 15% of a strike)',
        { lane: 'bonus', until: 17 },
      ),
      F(
        'Improved War Magic',
        18,
        { damage: '0.3 * strike' },
        'Eldritch Knight 18: after casting any spell as an action, one weapon attack as a bonus action (a leveled spell turn, about 80% as good as a full attack)',
        { lane: 'bonus' },
      ),
      F(
        'Eldritch Strike',
        10,
        { control: 'hit * 0.05 * enemyDpr' },
        'Eldritch Knight 10: a weapon hit gives the target disadvantage on its next save against your spell (a small lift to the few save spells)',
      ),
      F(
        'Arcane Charge',
        15,
        { mobility: 'teleport30 * 0.5' },
        'Eldritch Knight 15: teleport up to 30 ft when you use Action Surge (once a short rest, about every other fight)',
      ),
    ],
    {
      casting: {
        class: 'Fighter',
        progression: 'third',
        ability: 'int',
        cantrips: step([1, 0], [3, 2], [10, 3]),
      },
      spells: {
        0: ['Booming Blade', 'Green-Flame Blade', 'Mage Hand'],
        1: [
          { name: 'Shield', from: 3 },
          { name: 'Absorb Elements', from: 3 },
          { name: 'Magic Missile', from: 3 },
          { name: 'Thunderwave', from: 4 },
          { name: 'Burning Hands', from: 11 },
        ],
        2: [
          { name: 'Shatter', from: 7 },
          { name: 'Misty Step', from: 8 },
          { name: 'Scorching Ray', from: 10 },
        ],
        3: [
          { name: 'Fireball', from: 13 },
          { name: 'Haste', from: 14 },
          { name: 'Counterspell', from: 16 },
        ],
      },
    },
  ),
);

// ---- Purple Dragon Knight --------------------------------------------------------------
builds.push(
  mk(
    'fighter-purple-dragon-knight',
    'Purple Dragon Knight (Banneret)',
    'SCAG',
    'Longsword and shield with Dueling. Rallying Cry rides on Second Wind, Inspiring Surge on Action Surge (own pool so the two do not draw on one another).',
    chassisSB(2),
    [
      F(
        'Rallying Cry',
        3,
        { support: 'level * 3 * 0.8' },
        'Purple Dragon Knight 3: when you use Second Wind, up to three allies within 60 ft regain hit points equal to your fighter level',
        { lane: 'bonus', pool: 'second-wind', play: 'second-wind' },
      ),
      F(
        'Royal Envoy',
        7,
        { utility: 'skill + expertise' },
        'Purple Dragon Knight 7: Persuasion (or another listed skill) proficiency, double proficiency on Persuasion',
      ),
      F(
        'Inspiring Surge',
        10,
        { support: 'allyPerAttack * if(level >= 18, 2, 1)' },
        'Purple Dragon Knight 10/18: when you use Action Surge, one (two at 18) ally within 60 ft makes a weapon attack with its reaction',
        { pool: 'inspiring-surge', maxPerFight: 1 },
      ),
      F(
        'Bulwark',
        15,
        { support: 'incoming * 0.02' },
        'Purple Dragon Knight 15: share Indomitable with an ally that failed the same Int/Wis/Cha save (a small part of the damage that comes from those saves)',
      ),
    ],
    { pools: [{ id: 'inspiring-surge', per: 'short', n: 'if(level >= 17, 2, 1)', from: 10 }] },
  ),
);

// ---- Arcane Archer -----------------------------------------------------------------------
{
  const dice = 'if(level >= 18, 14, 7)'; // 2d6 (4d6 at 18)
  builds.push(
    mk(
      'fighter-arcane-archer',
      'Arcane Archer',
      'XGE',
      'Longbow with Archery (+2 to hit), Dexterity 16/18/20 as the main ability, half plate 17 (Dex capped at +2) so AC does not grow. Arcane Shot options: Bursting (3), Enfeebling (3), Grasping (7), Banishing (10), Shadow (15), Seeking or Piercing (18). Shots: 2 per short rest, 1 more each fight from 15 (Ever-Ready Shot); dice shared across axes so control is valued at 60% of the best option. Skipped: Magic Arrow (overcomes resistance, the benchmark has none).',
      {
        hitDie: 10,
        mainAbility: 'dex',
        ac: 17,
        saves: ['str', 'con'],
        attacks: attacksProg,
        weapon: { die: 4.5, atk: 2 },
      },
      [
        F(
          'Arcane Shot (damage)',
          3,
          { damage: `hit * ${dice} * (1 + 0.5 * (T - 1))` },
          'Arcane Archer 3: once a turn an arrow carries an option; Bursting Arrow 2d6 force to the target and creatures within 10 ft (4d6 at 18), 2 uses a short rest',
          { pool: 'arcane-shot', maxPerFight: 2 },
        ),
        F(
          'Arcane Shot (control)',
          3,
          { control: `hit * ${SV_INT} * if(level >= 10, 1, 0.5) * enemyDpr` },
          'Arcane Archer 3-15: Enfeebling (Con save, half damage dealt), Grasping (speed -10, ongoing damage), Banishing 10 (Cha save, out of the fight a round), Shadow 15 (Wis save, blinded); Arcane Shot DC 8 + prof + Int (14)',
          { pool: 'arcane-shot', maxPerFight: 2 },
        ),
        F(
          'Ever-Ready Shot',
          15,
          {
            damage: `hit * ${dice} * (1 + 0.5 * (T - 1))`,
            control: `hit * ${SV_INT} * enemyDpr`,
          },
          'Arcane Archer 15: when you roll initiative with no Arcane Shot left, regain one (once an encounter)',
          { pool: 'ever-ready', maxPerFight: 1, poolShare: { damage: 1, control: 1 } },
        ),
        F(
          'Curving Shot',
          7,
          { damage: '0.5 * (1 - hit ^ attacks) * strike' },
          'Arcane Archer 7: bonus action, reroll a missed magic arrow at another target within 60 ft (half the turns have a target and a miss)',
          { lane: 'bonus' },
        ),
        F(
          'Arcane Archer Lore',
          3,
          { utility: 'skill + utilCantrip' },
          'Arcane Archer 3: Arcana or Nature proficiency and the prestidigitation or druidcraft cantrip',
        ),
      ],
      {
        pools: [
          { id: 'arcane-shot', per: 'short', n: '2', from: 3 },
          { id: 'ever-ready', per: 'encounter', n: '0.5', from: 15 },
        ],
      },
    ),
  );
}

// ---- Cavalier ------------------------------------------------------------------------------
builds.push(
  mk(
    'fighter-cavalier',
    'Cavalier',
    'XGE',
    'Longsword and shield with Protection and a purchased warhorse (speed 60: +3 mobility; the mount own attacks and hit points are not counted). Hold the Line and Vigilant Defender are valued on opportunity attacks only.',
    chassisSB(0),
    [
      F(
        'Protection',
        1,
        { support: 'enemyDpr / enemyAttacks * 0.12' },
        'Fighting Style Protection (Fighter 1): reaction, disadvantage on an attack against an ally within 5 ft (a hit of about 65% becomes about 42%, half the rounds have an adjacent ally attacked)',
        { lane: 'reaction' },
      ),
      F(
        'Bonus proficiency',
        3,
        { utility: 'skill' },
        'Cavalier 3: one skill (or a language, 0.25)',
      ),
      F(
        'Born to the Saddle (mounted)',
        3,
        { mobility: '3' },
        'Cavalier 3: mounted on a warhorse (speed 60 ft, bought equipment, not magic): +30 ft of effective speed = 3 points',
      ),
      F(
        'Unwavering Mark (control)',
        3,
        { control: 'hit * 0.4 * 0.35 * enemyDpr' },
        'Cavalier 3: a marked creature within 5 ft has disadvantage on attacks that do not target you (half of its attacks go to others)',
      ),
      F(
        'Unwavering Mark (strike)',
        3,
        { damage: '0.7 * (strikeAdv + hitAdv * floor(level / 2))' },
        'Cavalier 3: bonus action special attack with advantage, +half fighter level damage, when the marked creature damages another (Str modifier uses a long rest, 70% of uses taken)',
        { lane: 'bonus', pool: 'mark', maxPerFight: 1 },
      ),
      F(
        'Warding Maneuver',
        7,
        { survivability: `${HITDMG} * 0.6`, support: `0.7 * ${HITDMG} * 0.6` },
        'Cavalier 7: reaction, +d8 AC against a hit (about a 22% chance to turn it into a miss) otherwise resistance (half); Con modifier uses a long rest',
        { lane: 'reaction', pool: 'warding', maxPerFight: 1 },
      ),
      F(
        'Hold the Line',
        10,
        { control: 'hit * 0.06 * enemyDpr', damage: '0.3 * strike' },
        'Cavalier 10: opportunity attack when a creature moves within your reach; a hit sets its speed to 0 (an enemy held in place: speed 0 only matters for the creatures that wanted to move past, about 6% of an enemy round)',
      ),
      F(
        'Ferocious Charger',
        15,
        { control: `0.25 * hit * ${SV_STR} * 0.35 * enemyDpr` },
        'Cavalier 15: after moving 10 ft in a line a hit knocks the target prone (Str save, DC 8 + prof + Str), once a turn, on about a quarter of the rounds (the charge round of each fight)',
      ),
      F(
        'Vigilant Defender',
        18,
        { damage: '0.7 * strike', control: '0.05 * enemyDpr' },
        "Cavalier 18: an opportunity attack reaction on every creature's turn but your own",
      ),
    ],
    {
      pools: [
        { id: 'mark', per: 'long', n: 'max(1, mod)', from: 3 },
        { id: 'warding', per: 'long', n: 'max(1, conMod)', from: 7 },
      ],
    },
  ),
);

// ---- Samurai ---------------------------------------------------------------------------------
builds.push(
  mk(
    'fighter-samurai',
    'Samurai',
    'XGE',
    'Greatsword with Great Weapon Fighting. Fighting Spirit is a bonus action every fight it has uses for (3 a long rest, one more each fight from 10).',
    chassis2h(),
    [
      F(
        'Fighting Spirit',
        3,
        {
          damage: 'attacks * (strikeAdv - strike)',
          survivability: 'if(level >= 15, 15, if(level >= 10, 10, 5)) * 0.8',
        },
        'Samurai 3: bonus action, advantage on weapon attacks this turn and 5 temporary hit points (10 at 10, 15 at 15); 3 uses a long rest',
        { lane: 'bonus', pool: 'fighting-spirit', maxPerFight: 1 },
      ),
      F(
        'Tireless Spirit',
        10,
        {
          damage: 'attacks * (strikeAdv - strike)',
          survivability: 'if(level >= 15, 15, 10) * 0.8',
        },
        'Samurai 10: regain one use of Fighting Spirit when you roll initiative with none left (once an encounter)',
        { lane: 'bonus', pool: 'tireless', maxPerFight: 1 },
      ),
      F('Bonus proficiency', 3, { utility: 'skill' }, 'Samurai 3: one skill (or a language, 0.25)'),
      F(
        'Elegant Courtier',
        7,
        { utility: '0.5 * social', survivability: 'incoming * 0.003 * prof' },
        'Samurai 7: Wisdom added to Persuasion (0.5 social), proficiency in Wisdom saves (the saves that charm, frighten and hold: a quarter of save damage x prof / 20 x 0.25)',
      ),
      F(
        'Rapid Strike',
        15,
        { damage: '0.3 * strike' },
        'Samurai 15: forgo advantage on one attack for an extra attack against that target, once a turn (advantage from allies and conditions on about 30% of rounds)',
      ),
      F(
        'Strength before Death',
        18,
        { damage: '0.5 * action' },
        'Samurai 18: at 0 hit points, reaction for an immediate extra turn, once a long rest (one extra Attack action, only on the half of days that go that far)',
        { lane: 'reaction', pool: 'strength-before-death', maxPerFight: 1 },
      ),
    ],
    {
      pools: [
        { id: 'fighting-spirit', per: 'long', n: '3', from: 3 },
        { id: 'tireless', per: 'encounter', n: '0.5', from: 10 },
        { id: 'strength-before-death', per: 'long', n: '1', from: 18 },
      ],
    },
  ),
);

// ---- Echo Knight -----------------------------------------------------------------------------
builds.push(
  mk(
    'fighter-echo-knight',
    'Echo Knight',
    'EGW',
    'Greatsword with Great Weapon Fighting; echo kept up every fight. Skipped: the echo as a flanking or opportunity-attack source beyond Unleash Incarnation (no flanking rule assumed); Reclaim Potential counted once a fight.',
    chassis2h(),
    [
      F(
        'Unleash Incarnation',
        3,
        { damage: 'strike' },
        'Echo Knight 3: one additional melee attack from the echo with the Attack action, Con modifier (min 1) uses a long rest',
        { pool: 'unleash', maxPerFight: 1 },
      ),
      F(
        'Legion of One (regain)',
        18,
        { damage: 'strike' },
        'Echo Knight 18: regain one Unleash Incarnation when you roll initiative with none left (once an encounter)',
        { pool: 'unleash-regain', maxPerFight: 1 },
      ),
      F(
        'Manifest Echo swap',
        3,
        { mobility: 'teleport30' },
        'Echo Knight 3: bonus action, swap places with the echo (up to 30 ft away) for 15 ft of movement: a 30 ft teleport once a fight',
      ),
      F(
        'Echo Avatar',
        7,
        { utility: '2 * explore' },
        'Echo Knight 7: see and hear through the echo up to 1000 ft for 10 minutes (scouting)',
      ),
      F(
        'Shadow Martyr',
        10,
        { support: 'enemyDpr / enemyAttacks * 0.7' },
        'Echo Knight 10: reaction, the echo takes an attack aimed at another creature (an attack is wasted), once a short rest',
        { lane: 'reaction', pool: 'shadow-martyr', maxPerFight: 1 },
      ),
      F(
        'Reclaim Potential',
        15,
        { survivability: '(7 + conMod) * 0.8' },
        'Echo Knight 15: when the echo is destroyed gain 2d6 + Con temporary hit points, Con modifier uses a long rest',
        { pool: 'reclaim', maxPerFight: 1 },
      ),
    ],
    {
      pools: [
        { id: 'unleash', per: 'long', n: 'max(1, conMod)', from: 3 },
        { id: 'unleash-regain', per: 'encounter', n: '1 - min(1, max(1, conMod) / encounters)', from: 18 },
        { id: 'shadow-martyr', per: 'short', n: '1', from: 10 },
        { id: 'reclaim', per: 'long', n: 'max(1, conMod)', from: 15 },
      ],
    },
  ),
);

// ---- Psi Warrior -----------------------------------------------------------------------------
{
  const P = 'if(level >= 17, 6.5, if(level >= 11, 5.5, if(level >= 5, 4.5, 3.5)))';
  builds.push(
    mk(
      'fighter-psi-warrior',
      'Psi Warrior',
      'TCE',
      'Greatsword with Great Weapon Fighting, Intelligence 14 (+2). Psionic dice: twice proficiency, plus the bonus action regain once a short rest (two rests a day: +2); the engine splits the pool between the axes (poolShare). Telekinetic Movement counted as 1.5 mobility and 1 utility.',
      chassis2h(),
      [
        F(
          'Psionic powers',
          3,
          {
            damage: `(1 - (1 - hit) ^ attacks) * (${P} + 2)`,
            survivability: `min(1, hitsTaken) * (${P} + 2)`,
            support: `min(1, hitsTaken) * (${P} + 2)`,
          },
          'Psi Warrior 3: Psionic Strike (once a turn, d6 force + Int on a hit), Protective Field (reaction, reduce damage to you or an ally by the die + Int); dice d6, d8 at 5, d10 at 11, d12 at 17',
          { pool: 'psi', maxPerFight: 2, poolShare: { damage: 2, survivability: 1, support: 1 } },
        ),
        F(
          'Telekinetic Thrust',
          7,
          { control: `hit * ${SV_INT} * 0.35 * enemyDpr` },
          'Psi Warrior 7: on a Psionic Strike hit, Str save (8 + prof + Int) or prone or moved 10 ft',
          { pool: 'psi', maxPerFight: 1 },
        ),
        F(
          'Telekinetic Movement',
          3,
          { mobility: '1.5', utility: 'explore' },
          'Psi Warrior 3: action, move a loose object or a willing creature 30 ft (once a short rest, again for a die): moving an ally 30 ft is half of 3 points, plus one use outside the fight',
        ),
        F(
          'Psi-Powered Leap',
          7,
          { mobility: 'fly60 * 0.5' },
          'Psi Warrior 7: bonus action, fly speed of twice your walking speed this turn (60 ft: once a short rest, again for a die)',
        ),
        F(
          'Guarded Mind',
          10,
          { survivability: 'incoming * 0.03' },
          'Psi Warrior 10: resistance to psychic damage, end charmed or frightened for a die',
        ),
        F(
          'Bulwark of Force',
          15,
          { survivability: '2 * acValue', support: '2 * acValue' },
          'Psi Warrior 15: bonus action, half cover (+2 AC and Dex saves) to you and up to Int modifier (2) creatures for a minute, once a fight (a short rest or a die)',
          { lane: 'bonus', pool: 'bulwark', rounds: 3, maxPerFight: 1 },
        ),
        F(
          'Telekinetic Master',
          18,
          { damage: 'strike', control: `${SV_INT} * 0.5 * enemyDpr` },
          'Psi Warrior 18: cast telekinesis (concentration, Int save to restrain a creature) with no components, one weapon attack as a bonus action each turn while concentrating, once a long rest or for a die',
          { lane: 'action', conc: true, rounds: 3, pool: 'telekinetic-master', maxPerFight: 1 },
        ),
      ],
      {
        pools: [
          { id: 'psi', per: 'long', n: '2 * prof + 2', from: 3 },
          { id: 'bulwark', per: 'short', n: '1', from: 15 },
          { id: 'telekinetic-master', per: 'long', n: '1', from: 18 },
        ],
      },
    ),
  );
}

// ---- Rune Knight -------------------------------------------------------------------------------
{
  const G = 'if(level >= 18, 5.5, if(level >= 10, 4.5, 3.5))';
  builds.push(
    mk(
      'fighter-rune-knight',
      'Rune Knight',
      'TCE',
      'Longsword and shield with Dueling. Runes known (2 at 3, 3 at 7, 4 at 10, 5 at 15): Fire, Hill (3), Cloud (7), Stone (10), Storm (15); each invoked once a short rest, twice from 15. Skipped: the passive rune bonuses (Fire: tool expertise, Cloud: Deception and Sleight of Hand advantage, Frost: Animal Handling and Intimidation, Stone: Insight advantage) are counted as one skill-advantage point in total; Great Stature (growth) worth nothing beyond the damage die.',
      chassisSB(2),
      [
        F(
          "Giant's Might",
          3,
          { damage: `(1 - (1 - hit) ^ attacks) * ${G}` },
          'Rune Knight 3/10/18: bonus action, Large and advantage on Str checks and saves, once a turn +1d6 damage (1d8 at 10, 1d10 at 18) for a minute; proficiency bonus uses a long rest',
          { lane: 'bonus', pool: 'giants-might', rounds: 3 },
        ),
        F(
          'Fire Rune',
          3,
          { damage: `hit * 7 * (1 + 1.5 * ${SV_CON})`, control: `${SV_CON} * 0.35 * enemyDpr` },
          'Rune Knight 3: on a weapon hit +2d6 fire and the target is restrained by flames for a minute (Str save, 8 + prof + Con, 2d6 fire each turn it stays restrained)',
          { pool: 'rune-fire', rounds: 2, maxPerFight: 1 },
        ),
        F(
          'Hill Rune',
          3,
          { survivability: 'incoming / 3' },
          'Rune Knight 3: bonus action, resistance to bludgeoning, piercing and slashing for a minute (a third of what hits), plus resistance and advantage against poison',
          { lane: 'bonus', pool: 'rune-hill', rounds: 3, maxPerFight: 1 },
        ),
        F(
          'Cloud Rune',
          7,
          { survivability: `min(1, hitsTaken) * ${HITDMG}` },
          'Rune Knight 7: reaction, when you or a creature within 30 ft is hit, redirect the attack to another creature within 30 ft',
          { lane: 'reaction', pool: 'rune-cloud', maxPerFight: 1 },
        ),
        F(
          'Stone Rune',
          10,
          { control: `${SV_CON} * 0.5 * enemyDpr` },
          'Rune Knight 10: reaction when a creature within 30 ft ends its turn: Wis save (8 + prof + Con) or charmed, incapacitated and speed 0 for a minute (repeats the save each turn)',
          { lane: 'reaction', pool: 'rune-stone', rounds: 2, maxPerFight: 1 },
        ),
        F(
          'Storm Rune',
          15,
          { control: '0.1 * enemyDpr', support: '0.05 * enemyDpr' },
          "Rune Knight 15: bonus action, for a minute use your reaction to give advantage or disadvantage on a creature's attack, save or check within 60 ft",
          { lane: 'bonus', pool: 'rune-storm', rounds: 3, maxPerFight: 1 },
        ),
        F(
          'Runic Shield',
          7,
          { support: `0.7 * ${HITDMG} * 0.5` },
          'Rune Knight 7: reaction, an attacker rerolls its d20 against an ally within 60 ft; proficiency bonus uses a long rest',
          { lane: 'reaction', pool: 'runic-shield', maxPerFight: 1 },
        ),
        F(
          'Rune Knight proficiencies',
          3,
          { utility: 'tool + language' },
          "Rune Knight 3: smith's tools (0.5), Giant (0.25); darkvision comes with the Stone Rune below",
        ),
        F(
          'Stone Rune darkvision',
          10,
          { utility: '0.5 * explore' },
          'Rune Knight 10 (Stone Rune): darkvision 120 ft',
        ),
      ],
      {
        pools: [
          { id: 'giants-might', per: 'long', n: 'prof', from: 3 },
          { id: 'rune-fire', per: 'short', n: 'if(level >= 15, 2, 1)', from: 3 },
          { id: 'rune-hill', per: 'short', n: 'if(level >= 15, 2, 1)', from: 3 },
          { id: 'rune-cloud', per: 'short', n: 'if(level >= 15, 2, 1)', from: 7 },
          { id: 'rune-stone', per: 'short', n: 'if(level >= 15, 2, 1)', from: 10 },
          { id: 'rune-storm', per: 'short', n: '2', from: 15 },
          { id: 'runic-shield', per: 'long', n: 'prof', from: 7 },
        ],
      },
    ),
  );
}

// Judge fix: Rallying Cry rides on the Second Wind use, so both are one play of the shared pool (otherwise the pool is split in two)
for (const f of builds.find((b) => b.id === 'fighter-purple-dragon-knight').features)
  if (f.name === 'Second Wind') f.play = 'second-wind';

fs.writeFileSync(FILE, JSON.stringify(builds, null, 2) + '\n');
console.log(`wrote ${builds.length} builds to ${FILE}`);
