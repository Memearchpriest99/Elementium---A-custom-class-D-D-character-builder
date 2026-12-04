// Generates src/sim/v2/builds/barbarian.json: the Berserker anchor (kept from the file, extended with the class features it lacked)
// plus one build per other Barbarian path.
// Run: node scripts/sim-builds-barbarian.mjs   (then npx prettier --write src/sim/v2/builds/barbarian.json)
import fs from 'node:fs';

const FILE = 'src/sim/v2/builds/barbarian.json';
const existing = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const berserker = existing.find((b) => b.id === 'barbarian-berserker');

const step = (...pairs) => pairs.map(([from, value]) => ({ from, value }));
const F = (name, from, per, source, extra = {}) => ({ name, from, ...extra, per, source });

// save DC 8 + prof + Str or + Con modifier against the benchmark save bonus
const SV_STR = 'clamp((7 + prof + mod - tgtSave) / 20, 0.05, 0.95)';
const SV_CON = 'clamp((7 + prof + conMod - tgtSave) / 20, 0.05, 0.95)';
const RB = 'if(level >= 16, 4, if(level >= 9, 3, 2))'; // Rage damage
const RAGES = 'if(level >= 17, 6, if(level >= 12, 5, if(level >= 6, 4, if(level >= 3, 3, 2))))';
const RC = '(min(1, ' + RAGES + ' / encounters))'; // share of fights with a rage (features that only work while raging)
const ANYHIT = '(1 - (1 - hit) ^ attacks)'; // chance at least one attack hits this round

const RAGE_SOURCE =
  'Barbarian 1: bonus action; +2/+3/+4 melee damage, resistance to bludgeoning, piercing and slashing (about 90% of what monsters deal), a fight, uses per long rest 2/3/4/5/6';
const rage = (extra = {}, source = '') => {
  const damage = ['attacks * hit * ' + RB, ...(extra.damage ?? [])].join(' + ');
  const per = {
    damage,
    survivability: ['0.5 * 0.9 * incoming', ...(extra.survivability ?? [])].join(' + '),
  };
  if (extra.support) per.support = extra.support.join(' + ');
  if (extra.control) per.control = extra.control.join(' + ');
  if (extra.mobility) per.mobility = extra.mobility.join(' + ');
  return F('Rage', 1, per, RAGE_SOURCE + source, { lane: 'bonus', pool: 'rage', rounds: 3 });
};

const base = (opts = {}) => [
  F(
    'Reckless Attack',
    2,
    {
      damage: '0.5 * attacks * (strikeAdv - strike)',
      survivability: '-0.5 * incoming * ((1 - (1 - enemyHit) ^ 2) / enemyHit - 1)',
    },
    'Barbarian 2: advantage on Strength melee attacks this turn, attacks against you have advantage until your next turn (used on half the turns, when it is safe: both sides of the trade halved)',
  ),
  F(
    'Danger Sense',
    2,
    { survivability: 'incoming * 0.03' },
    'Barbarian 2: advantage on Dex saves against effects you can see',
  ),
  F(
    'Brutal Critical',
    9,
    {
      damage:
        'attacks * critAdv * ' + (opts.critDie ?? 3.5) + ' * (1 + (level >= 13) + (level >= 17))',
    },
    'Barbarian 9/13/17: one, two, three extra weapon dice on a critical hit (Reckless gives advantage)',
  ),
  F(
    'Barbarian skills',
    1,
    { utility: '2 * skill' },
    'Barbarian 1: two skill proficiencies (background excluded)',
  ),
  F('Primal Knowledge', 3, { utility: 'skill' }, 'Barbarian 3: one more skill from the class list'),
  F('Primal Knowledge (10)', 10, { utility: 'skill' }, 'Barbarian 10: "and again at 10th level": one more skill from the class list'),
  F('Feral Instinct', 7, { utility: '0.5' }, 'Barbarian 7: advantage on initiative'),
  F(
    'Instinctive Pounce',
    7,
    { mobility: '1' },
    'Barbarian 7: move up to half your speed as part of the bonus action to rage (once a fight: +1 point)',
  ),
  F(
    'Relentless Rage',
    11,
    { survivability: 'level * 0.04' },
    'Barbarian 11: raging, at 0 hit points a Con save (DC 10, +5 each use, resets on a rest) drops you to 1 hit point instead (not 2 x level: that is the 2024 text): one more turn in about a quarter of fights, 85% success',
  ),
  F(
    'Indomitable Might',
    18,
    { utility: '0.5' },
    'Barbarian 18: a Strength check below your Strength score uses the score',
  ),
];
// Persistent Rage (15) and Primal Champion (20) are skipped: the rage already lasts the fight in the model, and 20 is not scored.

const poolRage = () => ({
  id: 'rage',
  per: 'long',
  n: 'if(level >= 17, 6, if(level >= 12, 5, if(level >= 6, 4, if(level >= 3, 3, 2))))',
});
const AC_UNARMORED = step([1, 16], [12, 17], [16, 18]); // 10 + Dex 2 + Con, shield: the anchor's numbers
const chassis = (over = {}) => ({
  hitDie: 12,
  mainAbility: 'str',
  ac: AC_UNARMORED,
  saves: ['str', 'con'],
  speed: step([1, 30], [5, 40]),
  attacks: step([1, 1], [5, 2]),
  weapon: { die: 7 },
  ...over,
});

const mk = (id, subclass, source, note, features, opts = {}) => ({
  id,
  class: 'Barbarian',
  subclass,
  source,
  note,
  chassis: opts.chassis ?? chassis(),
  resources: { pools: [poolRage(), ...(opts.pools ?? [])] },
  features: [...features, ...base({ critDie: opts.critDie })],
});

const builds = [];

// ---- Berserker (anchor, extended with class features it lacked) ---------------------------------
for (const f of base())
  if (!berserker.features.some((g) => g.name === f.name)) berserker.features.push(f);
berserker.note = berserker.note.replace(/^(Anchor build: )+/, '');
{ const k = berserker.note.indexOf(' Extended with Primal Knowledge'); if (k >= 0) berserker.note = berserker.note.slice(0, k); }
berserker.note =
  'Anchor build: ' +
  berserker.note +
  ' Extended with Primal Knowledge, Instinctive Pounce, Relentless Rage and Indomitable Might; Persistent Rage skipped (the rage already lasts the fight).';
// Judge fixes (docs/sim-findings/v2-judging-barbarian-fighter-paladin.md): patch features the anchor file already had
const patch = (name, fn) => {
  const f = berserker.features.find((g) => g.name === name);
  if (f) fn(f);
};
patch('Frenzy', (f) => {
  f.per.damage = '(strike + hit * ' + RB + ') * (2 / 3) * min(1, ' + RAGES + ' / encounters)';
  f.source += ' (the extra attack also carries the Rage damage bonus)';
});
patch('Intimidating Presence', (f) => {
  f.per.control = 'clamp((6 + prof - tgtSave) / 20, 0.05, 0.95) * 0.5 * enemyDpr';
  f.source += '. DC uses Charisma (a barbarian dump stat, -1), not the generic secondary 14';
});
patch('Relentless Rage', (f) => {
  f.per.survivability = 'level * 0.04';
  f.source = base().find((g) => g.name === 'Relentless Rage').source;
});
builds.push(berserker);

// ---- Totem Warrior (Wolf: 3, 6 and 14) ----------------------------------------------------------
builds.push(
  mk(
    'barbarian-totem-warrior',
    'Path of the Totem Warrior',
    'PHB',
    'Wolf at 3 and 14, Wolf aspect at 6 (the group-play choice; Bear resistance to every damage type but psychic adds only the other 10% of damage over the rage resistance). Greatsword 7, same chassis as the Berserker. The rituals are counted by the spell rubric (1 non-combat + 0.5 ritual + 1 for the information or social side).',
    [
      rage(
        {
          support: ['(level >= 3) * 0.6 * allies * allyDpr * advGain'],
          control: ['(level >= 14) * ' + ANYHIT + ' * 0.1 * enemyDpr'],
        },
        '. Wolf 3: while raging your allies have advantage on melee attacks against creatures within 5 ft of you (about 60% of the ally damage is melee against the adjacent target and not already advantaged); Wolf 14: bonus action, a hit knocks a Large or smaller creature prone (no save)',
      ),
      F(
        'Spirit Seeker',
        3,
        { utility: '2.5 + 1.5' },
        'Totem Warrior 3: beast sense and speak with animals as rituals (speak with animals: 1 + 0.5 ritual + 1 social; beast sense: 1 + 0.5 ritual + 0.5 information)',
      ),
      F(
        'Aspect of the Beast (Wolf)',
        6,
        { utility: '1 * explore' },
        'Totem Warrior 6 (Wolf): track at a fast pace, move stealthily at a normal pace (one travel feature)',
      ),
      F(
        'Spirit Walker',
        10,
        { utility: '2' },
        'Totem Warrior 10: commune with nature as a ritual (1 + 0.5 ritual + 1 information)',
      ),
    ],
    { pools: [] },
  ),
);

// ---- Battlerager --------------------------------------------------------------------------------
builds.push(
  mk(
    'barbarian-battlerager',
    'Path of the Battlerager',
    'SCAG',
    'Dwarf in spiked armor (medium armor, 14 + Dex max 2 = AC 16 with no shield, since the greatsword is two-handed), greatsword 7. Medium armor means no Unarmored Defense but Rage and Fast Movement still work (speed 40 from 5). The armour-spike attack is a bonus action each round of the rage (the first round is spent raging, a small overcount). Skipped: the 3 piercing damage on a successful grapple (no grapples assumed).',
    [
      rage(
        {
          damage: ['(level >= 3) * hit * (2.5 + mod + ' + RB + ')'],
          survivability: ['(level >= 6) * 0.5 * conMod * 0.8'],
        },
        '. Battlerager 3: while raging in spiked armor, bonus action attack with the spikes, d4 + Str; 6: Reckless Attack gives Con modifier temporary hit points (half the turns)',
      ),
      F(
        'Battlerager Charge',
        10,
        { mobility: 'speed / 10 * ' + RC },
        'Battlerager 10: Dash as a bonus action while raging (+speed ft effective speed, only on the fights that have a rage)',
      ),
      F(
        'Spiked Retribution',
        14,
        { damage: 'min(hitsTaken, 2) * 3 * ' + RC },
        'Battlerager 14: a creature that hits you with a melee attack within 5 ft takes 3 piercing damage while you rage',
      ),
    ],
    {
      chassis: chassis({ ac: 16 }),
    },
  ),
);

// ---- Ancestral Guardian ---------------------------------------------------------------------------
{
  const dice = 'if(level >= 14, 14, if(level >= 10, 10.5, 7))'; // 2d6, 3d6, 4d6
  builds.push(
    mk(
      'barbarian-ancestral-guardian',
      'Path of the Ancestral Guardian',
      'XGE',
      "Greatsword 7. Half of the marked creature's attacks are assumed to go to allies (that half is what the disadvantage and the resistance are worth). Spirit Shield is one reaction a round for the protected ally.",
      [
        rage(
          {
            control: ['(level >= 3) * ' + ANYHIT + ' * 0.175 * enemyDpr'],
            support: [
              '(level >= 3) * ' + ANYHIT + ' * 0.08 * enemyDpr',
              '(level >= 6) * ' + dice + ' * 0.65',
            ],
            damage: ['(level >= 14) * ' + dice + ' * 0.65'],
          },
          '. Ancestral Protectors 3: the first creature you hit has disadvantage on attacks that are not against you and its hits on others do half damage; Spirit Shield 6 (2d6, 3d6 at 10, 4d6 at 14): reaction, reduce damage to an ally within 30 ft; Vengeful Ancestors 14: the attacker takes the prevented damage as force',
        ),
        F(
          'Consult the Spirits',
          10,
          { utility: '2' },
          'Ancestral Guardian 10: augury or clairvoyance without a slot, once a short rest (information 1 + information 1)',
        ),
      ],
    ),
  );
}

// ---- Storm Herald (Sea) -----------------------------------------------------------------------------
{
  const dice = 'if(level >= 20, 4, if(level >= 15, 3, if(level >= 10, 2, 1)))'; // Sea: 1d6, 2d6 at 10, 3d6 at 15, 4d6 at 20
  builds.push(
    mk(
      'barbarian-storm-herald',
      'Path of the Storm Herald',
      'XGE',
      'Sea (the damage environment; Desert 2-6 fire to everything in 10 ft and Tundra temporary hit points are the other two choices). Storm Soul swimming and water breathing counted once, lightning resistance as a sliver (cut 0.01). The aura strike is free on the round the rage starts and a bonus action on later rounds, valued every round.',
      [
        rage(
          {
            damage: [
              '(level >= 3) * ' + dice + ' * 3.5 * (' + SV_CON + ' + 0.5 * (1 - ' + SV_CON + '))',
            ],
            control: ['(level >= 14) * ' + ANYHIT + ' * ' + SV_STR + ' * 0.35 * enemyDpr'],
          },
          '. Storm Aura (Sea) 3: one creature in 10 ft, Dex save (8 + prof + Con) or 1d6 lightning (2d6 at 5, 3d6 at 10, 4d6 at 15), half on a save; Raging Storm (Sea) 14: reaction when you hit a creature in the aura, Str save or prone',
        ),
        F(
          'Storm Soul (Sea)',
          6,
          { mobility: '0.5', utility: 'explore' },
          'Storm Herald 6 (Sea): resistance to lightning damage (half of lightning, about a sixth of the 10% of damage that is not physical: cut 0.01), swim speed 30 ft (0.5), breathe underwater (1 exploration)',
          { cut: '0.01' },
        ),
        F(
          'Shielding Storm',
          10,
          { support: 'incoming * 0.02' },
          'Storm Herald 10: allies in your aura share the lightning resistance (a tenth of one third of the damage allies take)',
        ),
      ],
    ),
  );
}

// ---- Zealot -------------------------------------------------------------------------------------------
builds.push(
  mk(
    'barbarian-zealot',
    'Path of the Zealot',
    'XGE',
    'Greatsword 7, necrotic or radiant divine fury. Skipped: Warrior of the Gods (free raise dead components: no axis).',
    [
      rage(
        {
          damage: ['(level >= 3) * ' + ANYHIT + ' * (3.5 + floor(level / 2))'],
          survivability: ['(level >= 6) * incoming * 0.04', '(level >= 14) * 0.08 * hp'],
        },
        '. Divine Fury 3: the first creature you hit each turn takes 1d6 + half your barbarian level extra; Fanatical Focus 6: reroll a failed save once a rage (about 4% of the damage taken); Rage beyond Death 14: 0 hit points does not drop you while raging (a quarter of one fight of extra hit points)',
      ),
      F(
        'Zealous Presence',
        10,
        { support: 'allies * allyDpr * advGain' },
        'Zealot 10: bonus action, up to ten creatures within 60 ft have advantage on attacks and saves until your next turn, once a long rest',
        { lane: 'bonus', pool: 'zealous', maxPerFight: 1 },
      ),
    ],
    { pools: [{ id: 'zealous', per: 'long', n: '1', from: 10 }] },
  ),
);

// ---- Beast (Claws) -----------------------------------------------------------------------------------------
builds.push(
  mk(
    'barbarian-beast',
    'Path of the Beast',
    'TCE',
    'Claws (d6, one extra claw attack with the Attack action: 2 attacks, 3 from 5). Bite (d8 and healing below half HP) and Tail (reach, reaction AC) are the other forms. Bestial Soul climbing counted once. Brutal Critical dice are d6.',
    [
      rage(
        {},
        '. Form of the Beast 3: claws, one extra claw attack as part of the Attack action (in the chassis: 2 attacks, 3 from level 5 with Extra Attack)',
      ),
      F(
        'Bestial Soul',
        6,
        { mobility: '1', utility: '0.5 * explore' },
        'Beast 6: natural weapons count as magical; a climb speed (1 point) or swim speed (water breathing 0.5), or a longer jump',
      ),
      F(
        'Infectious Fury',
        10,
        { damage: ANYHIT + ' * ' + SV_CON + ' * 13' },
        'Beast 10: on a hit while raging, Wis save (8 + prof + Con) or 2d12 psychic (or the target attacks another creature); proficiency bonus uses a long rest',
        { pool: 'infectious', maxPerFight: 1 },
      ),
      F(
        'Call the Hunt',
        14,
        { support: 'allies * allyHit * 3.5', survivability: '5 * 3 * 0.8 / 3' },
        'Beast 14: on rage up to Con modifier (min 1) willing creatures within 30 ft each give you 5 temporary hit points (three allies) and add a d6 to their damage once a turn for the rage; proficiency bonus uses a long rest',
        { pool: 'hunt', rounds: 3, maxPerFight: 1 },
      ),
    ],
    {
      chassis: chassis({
        attacks: step([1, 1], [3, 2], [5, 3]),
        weapon: { die: step([1, 7], [3, 3.5]) },
      }),
      pools: [
        { id: 'infectious', per: 'long', n: 'prof', from: 10 },
        { id: 'hunt', per: 'long', n: 'prof', from: 14 },
      ],
    },
  ),
);

// ---- Wild Magic --------------------------------------------------------------------------------------------
{
  const wild = 'if(level >= 14, 1.3, 1)';
  builds.push(
    mk(
      'barbarian-wild-magic',
      'Path of Wild Magic',
      'TCE',
      'Greatsword 7. The Wild Magic table (d8) is valued as one blended effect each round of the rage: about 2.5 damage, a few temporary hit points and a sliver of control (the effects range from 1d12 necrotic in 30 ft with temporary hit points, teleport 30 ft, a force-explosion spirit, to light, speed and weapon flares); Controlled Surge (14) lifts it by 30%. Trust the table value least of this build.',
      [
        rage(
          {
            damage: ['(level >= 3) * ' + wild + ' * 2.5'],
            survivability: ['(level >= 3) * ' + wild + ' * 0.8 * (3.5 + level / 2) / 3'],
            control: ['(level >= 3) * ' + wild + ' * 0.05 * ' + SV_CON + ' * enemyDpr'],
          },
          '. Wild Surge 3 (d8 table at each rage, DC 8 + prof + Con); Unstable Backlash 10 adds the effect again as a reaction, counted inside the blend',
        ),
        F(
          'Magic Awareness',
          3,
          { utility: 'explore' },
          'Wild Magic 3: action, sense spells and magic items within 60 ft until your next turn, proficiency bonus uses a long rest (detect magic-like: 1 detection)',
        ),
        F(
          'Wild Surge teleport',
          3,
          { mobility: 'teleport30 * 0.125' },
          'Wild Magic 3: table result 2 (1 in 8): teleport up to 30 ft as a bonus action, reusable each turn',
        ),
        F(
          'Bolstering Magic',
          6,
          { damage: '0.1 * action', support: '0.1 * allyDpr' },
          'Wild Magic 6: action, touch a creature (yourself or one ally): d3 (+2) on attack rolls and checks for 10 minutes, proficiency bonus uses a long rest',
          { pool: 'bolster', rounds: 3, maxPerFight: 1 },
        ),
        F(
          'Unstable Backlash',
          10,
          { damage: 'min(1, hitsTaken) * 3.5 * ' + SV_CON },
          'Wild Magic 10: a reaction after damage or a failed save, roll the table again',
          { lane: 'reaction' },
        ),
      ],
      { pools: [{ id: 'bolster', per: 'long', n: 'prof', from: 6 }] },
    ),
  );
}

// ---- Giant -------------------------------------------------------------------------------------------------
{
  const cleaver = 'if(level >= 14, 7, 3.5)';
  builds.push(
    mk(
      'barbarian-giant',
      'Path of the Giant',
      'BGG',
      "Greatsword 7 (the infused weapon is thrown when a target is beyond reach; Giant's Havoc reach +5 ft, +10 at 14, and Large size are not valued: no reach or size rubric). Skipped: Crushing Throw (rage damage on thrown weapons: a ranged option, valued as the same melee damage).",
      [
        rage(
          {
            damage: ['(level >= 6) * attacks * hit * ' + cleaver],
          },
          '. Elemental Cleaver 6: extra 1d6 (2d6 at 14) damage of the chosen type on every hit while raging',
        ),
        F(
          'Giant Power',
          3,
          { utility: 'language + utilCantrip' },
          'Giant 3: Giant (or another language) and druidcraft or thaumaturgy',
        ),
        F(
          'Mighty Impel',
          10,
          { control: SV_STR + ' * 0.25 * enemyDpr', mobility: '1' },
          'Giant 10 (Large at 14): bonus action while raging, throw a Medium or smaller creature up to 30 ft (Str save for unwilling): displaces an enemy about 25% of an enemy round, or flings an ally 30 ft (half of 3 points: 1)',
          { lane: 'bonus', maxPerFight: 1 },
        ),
      ],
    ),
  );
}

fs.writeFileSync(FILE, JSON.stringify(builds, null, 2) + '\n');
console.log(`wrote ${builds.length} builds to ${FILE}`);
