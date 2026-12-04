import { attackDamage, failChance, saveDamage } from '../math';
import { ENEMY_ATTACKS, FRONT_SHARE, HEAL_EFFICIENCY as EFF } from '../party';
import { SPIRIT } from './rules';
import { disadvantage, disadvantageOnYou } from '../primitives';
import { acBuff, restrained, beyond, wardPlus, Mix, act } from './helpers';

export const MIX_LIST: Mix[] = [
  // Light
  {
    id: 'creation',
    side: 'light',
    element: 'earth',
    name: 'Creation',
    vessel: 'side',
    build: ({ g, R }) => ({
      // a crystal wall for a minute: +1 armor class for adjacent allies; level 15 heals the allies near it
      plays: act(
        'Creation',
        'bonus',
        {
          support: (c) =>
            acBuff(c, SPIRIT.nearAllies, 1) + (g >= 2 ? SPIRIT.nearAllies * R * EFF : 0),
          heal: () => (g >= 2 ? SPIRIT.nearAllies * R * EFF : 0),
        },
        { rounds: 3 },
      ),
    }),
  },
  {
    id: 'prism',
    side: 'light',
    element: 'earth',
    name: 'Prism',
    vessel: 'element',
    build: ({ g, R, ward }) => ({
      // a rider on the Ward: the source of the damage takes radiant damage equal to Rank x 1d4; from level 15 the first such Ward each combat costs no chi
      plays: wardPlus('Prism', g, { damage: () => R * SPIRIT.riderDie }, ward),
    }),
  },
  {
    id: 'holy-nova',
    side: 'light',
    element: 'fire',
    name: 'Holy Nova',
    vessel: 'side',
    build: ({ g, R }) => {
      // a pulse around you: allies regain dice + Rank, enemies take the same radiant damage (Constitution save for half)
      const dice = SPIRIT.novaDice[g];
      const allies = SPIRIT.novaAllies[g];
      return {
        plays: act('Holy Nova', 'bonus', {
          heal: (c) =>
            Math.min(allies, c.allies) *
            (3.5 * dice + R + (g >= 2 ? SPIRIT.novaTempShare * c.mod : 0)) *
            EFF,
          damage: (c) => c.T * saveDamage(3.5 * dice + R, c.pFail, true),
        }),
      };
    },
  },
  {
    id: 'radiance',
    side: 'light',
    element: 'fire',
    name: 'Radiance',
    vessel: 'element',
    build: ({ g, R, level }) => ({
      // rider: a creature your Dawn rider heals burns the melee attackers that hit it
      rider: {
        damage: (c) =>
          (SPIRIT.radianceRank * R + (g >= 1 ? c.prof : 0)) *
          SPIRIT.melee *
          ENEMY_ATTACKS *
          FRONT_SHARE *
          c.T *
          c.enemy.hit *
          (level >= 3 ? 1 : 0),
      },
    }),
  },
  {
    id: 'sacred-blade',
    side: 'light',
    element: 'metal',
    name: 'Sacred Blade',
    vessel: 'side',
    build: ({ g }) => ({
      // radiant damage on the first weapon hit each turn of one willing creature (two from level 10), for a minute
      plays: act(
        'Sacred Blade',
        'bonus',
        {
          support: (c) =>
            (g === 0 ? 1 : 2) *
            (1 - (1 - c.ally.hit) ** c.ally.attacks) *
            (c.mod + (g >= 2 ? c.prof : 0)),
        },
        { rounds: 3 },
      ),
    }),
  },
  {
    id: 'mirror',
    side: 'light',
    element: 'metal',
    name: 'Mirror',
    vessel: 'element',
    build: ({ g, ward }) => ({
      // a rider on the Ward: attacks by the source against you have disadvantage until the start of your next turn (ranged attacks only before level 15)
      plays: wardPlus(
        'Mirror',
        g,
        { defense: (c) => (g >= 2 ? 1 : SPIRIT.ranged) * disadvantageOnYou(c) },
        ward,
      ),
    }),
  },
  {
    id: 'holy-water',
    side: 'light',
    element: 'water',
    name: 'Holy Water',
    vessel: 'side',
    build: ({ g, R }) => ({
      // temporary hit points 2 x Rank + Wis to one creature
      plays: act('Holy Water', 'bonus', {
        heal: (c) => Math.min(SPIRIT.holyWaterCreatures[g], c.allies + 1) * (2 * R + c.mod) * EFF,
      }),
    }),
  },
  {
    id: 'cleansing',
    side: 'light',
    element: 'water',
    name: 'Cleansing',
    vessel: 'element',
    build: ({ g, R }) => ({
      // a Bonus Action (it was an Action, which never beat bolts with riders): allies in a 20-foot rain (30 from level 10) regain Rank x 1d4
      plays: act('Cleansing', 'bonus', {
        heal: (c) =>
          Math.min(SPIRIT.cleansingAllies[g], c.allies) * R * SPIRIT.cleansingPerRank * EFF,
      }),
    }),
  },
  {
    id: 'divination',
    side: 'light',
    element: 'wood',
    name: 'Divination',
    vessel: 'side',
    build: ({ g, ward }) => ({
      // a rider on the Ward: you glimpse what comes next, and the next attack roll against an ally within 30 feet has disadvantage
      plays: wardPlus(
        'Divination',
        g,
        { support: (c) => (1 - c.enemy.hit) * (c.enemy.per / ENEMY_ATTACKS) },
        ward,
      ),
    }),
  },
  {
    id: 'lotus',
    side: 'light',
    element: 'wood',
    name: 'Lotus',
    vessel: 'element',
    build: ({ g, R }) => ({
      // a blossom heals the lowest-health ally for Rank x 1d4 at the start of each of your turns (two allies from level 10, everyone from level 15)
      plays: act(
        'Lotus',
        'bonus',
        {
          heal: (c) =>
            (Math.min(SPIRIT.lotusAllies[g], c.allies) * R * SPIRIT.lotusPerRank +
              (g >= 2 ? SPIRIT.lotusTempShare * c.mod : 0)) *
            EFF,
        },
        { rounds: 3 },
      ),
    }),
  },
  {
    id: 'lightning',
    side: 'light',
    element: 'air',
    name: 'Lightning',
    vessel: 'side',
    build: ({ g, R, bolts }) => ({
      // rider: extra lightning damage on the first bolt that hits each turn (every bolt from level 15)
      rider: {
        damage: (c) =>
          (SPIRIT.mixRiderShare * R + (g >= 1 && SPIRIT.mixRiderPb ? c.prof : 0)) *
          (g >= 2 && SPIRIT.mixEveryBolt15 ? bolts.hits : bolts.anyHit),
      },
    }),
  },
  {
    id: 'aurora',
    side: 'light',
    element: 'air',
    name: 'Aurora',
    vessel: 'element',
    build: () => ({
      // an aurora for a minute: allies faster, enemies in it cannot see past 30 feet. Valued as a quarter of a Mirror against ranged attackers.
      plays: act(
        'Aurora',
        'bonus',
        {
          support: (c) =>
            0.25 *
            SPIRIT.ranged *
            c.T *
            (1 - c.enemy.hit) *
            (c.enemy.per / ENEMY_ATTACKS) *
            ENEMY_ATTACKS,
        },
        { rounds: 3 },
      ),
    }),
  },
  // Dark
  {
    id: 'undeath',
    side: 'dark',
    element: 'earth',
    name: 'Undeath',
    vessel: 'side',
    build: ({ g }) => ({
      // a servant that attacks as your bonus action (1d8 + Wis necrotic; two attacks from level 10): the summoning turn has no attack
      plays: act(
        'Undeath',
        'bonus',
        {
          damage: (c) =>
            (2 / 3) *
            attackDamage({ dice: 4.5 * SPIRIT.undeathDice[g], flat: c.mod }, c.atk, c.tgt.ac),
        },
        { rounds: 3, laneRounds: 3 },
      ),
    }),
  },
  {
    id: 'tomb',
    side: 'dark',
    element: 'earth',
    name: 'Tomb',
    vessel: 'element',
    build: ({ g, R, dis }) => ({
      // Strength save or restrained until the end of your next turn, plus Wis + Rank bludgeoning (and Rank necrotic from level 10); level 15 incapacitates on a bad failure
      plays: act('Tomb', 'bonus', {
        damage: (c) => c.pFail * (c.mod + R + (g >= 1 ? R : 0)),
        support: (c) =>
          c.pFail * (restrained(c) - disadvantage(c) + beyond(disadvantage(c), dis, c)) +
          (g >= 2 && SPIRIT.tombIncapacitates
            ? failChance(c.dc - 5, c.tgt.saveBonus) * c.enemy.per * c.enemy.hit
            : 0),
      }),
    }),
  },
  {
    id: 'hellfire',
    side: 'dark',
    element: 'fire',
    name: 'Hellfire',
    vessel: 'side',
    build: ({ g, R, bolts }) => ({
      // rider: extra fire damage on the first bolt that hits each turn, ignoring resistance (every bolt from level 15)
      rider: {
        damage: (c) =>
          (SPIRIT.mixRiderShare * R + (g >= 1 && SPIRIT.mixRiderPb ? c.prof : 0)) *
          (g >= 2 && SPIRIT.mixEveryBolt15 ? bolts.hits : bolts.anyHit),
      },
    }),
  },
  {
    id: 'brimstone',
    side: 'dark',
    element: 'fire',
    name: 'Brimstone',
    vessel: 'element',
    build: ({ g, R, dis }) => ({
      // a sulfur cloud for a minute: creatures that start in it and fail a save take Rank poison and are poisoned
      plays: act(
        'Brimstone',
        'bonus',
        {
          damage: (c) =>
            Math.min(c.T, SPIRIT.zoneCreatures) *
            c.pFail *
            (g >= 2 && SPIRIT.zonePb ? R + c.prof : R),
          support: (c) =>
            beyond(Math.min(c.T, SPIRIT.zoneCreatures) * c.pFail * disadvantage(c), dis, c),
        },
        { rounds: 3 },
      ),
    }),
  },
  {
    id: 'chains',
    side: 'dark',
    element: 'metal',
    name: 'Chains',
    vessel: 'side',
    build: ({ g, dis }) => ({
      // Strength save: speed 0 and disadvantage on attacks against anyone but you (two creatures from level 15)
      plays: act('Chains', 'bonus', {
        support: (c) =>
          beyond(
            (g >= 2 ? Math.min(2, c.T) : 1) * c.pFail * SPIRIT.chainsShare * disadvantage(c),
            dis,
            c,
          ),
      }),
    }),
  },
  {
    id: 'iron-maiden',
    side: 'dark',
    element: 'metal',
    name: 'Iron Maiden',
    vessel: 'element',
    build: ({ g, R, ward }) => ({
      // a rider on the Ward against a melee attack: spikes deal piercing damage equal to Wis + Rank; from level 10 its next attack against you also has disadvantage
      plays: wardPlus(
        'Iron Maiden',
        g,
        {
          damage: (c) => SPIRIT.melee * (SPIRIT.ironMaidenWis * c.mod + R),
          defense: (c) => (g >= 1 ? SPIRIT.melee * disadvantageOnYou(c) : 0),
        },
        ward,
      ),
    }),
  },
  {
    id: 'poison',
    side: 'dark',
    element: 'water',
    name: 'Poison',
    vessel: 'side',
    build: ({ g, R, bolts }) => ({
      // rider: the first bolt that hits poisons the creature (disadvantage on its attacks) and deals Rank poison damage
      rider: {
        damage: (c) => (g >= 2 && SPIRIT.poisonPb ? R + c.prof : R) * bolts.anyHit,
        dis: (c) => bolts.anyHit * (SPIRIT.poisonSave ? c.pFail : 1) * disadvantage(c),
      },
    }),
  },
  {
    id: 'stagnation',
    side: 'dark',
    element: 'water',
    name: 'Stagnation',
    vessel: 'element',
    build: ({ R }) => ({
      // a rotting pool for a minute: half speed and Rank necrotic damage to creatures at the start of their turns
      plays: act(
        'Stagnation',
        'bonus',
        {
          damage: (c) => Math.min(c.T, SPIRIT.zoneCreatures) * R,
          support: (c) => 0.1 * Math.min(c.T, SPIRIT.zoneCreatures) * c.enemy.per,
        },
        { rounds: 3 },
      ),
    }),
  },
  {
    id: 'fungus',
    side: 'dark',
    element: 'wood',
    name: 'Fungus',
    vessel: 'side',
    build: ({ g, R, bolts }) => ({
      // rider: spores on a creature a bolt hits: disadvantage against everyone but you, and allies' damage adds Rank necrotic once a round
      rider: {
        damage: (c) => bolts.anyHit * R * (g >= 1 ? Math.min(2, c.T) : 1),
        dis: (c) => bolts.anyHit * 0.5 * disadvantage(c) * (g >= 1 ? Math.min(2, c.T) : 1),
      },
    }),
  },
  {
    id: 'blight',
    side: 'dark',
    element: 'wood',
    name: 'Blight',
    vessel: 'element',
    build: ({ g, R }) => ({
      // a creature that fails a Constitution save loses Rank x proficiency maximum hit points and takes Rank necrotic damage each turn, for a minute (two from level 10)
      plays: act(
        'Blight',
        'bonus',
        { damage: (c) => (g >= 1 ? Math.min(2, c.T) : 1) * c.pFail * (R + (R * c.prof) / 3) },
        { rounds: 3 },
      ),
    }),
  },
  {
    id: 'storm',
    side: 'dark',
    element: 'air',
    name: 'Storm',
    vessel: 'side',
    build: ({ g, R, dis }) => ({
      // a black cloud around you for a minute: Rank lightning or thunder to creatures that start in it, and disadvantage on their ranged attacks
      plays: act(
        'Storm',
        'bonus',
        {
          damage: (c) =>
            Math.min(c.T, SPIRIT.zoneCreatures) *
            (SPIRIT.stormSave ? saveDamage(1, c.pFail, true) : 1) *
            (g >= 2 && SPIRIT.zonePb ? R + c.prof : R),
          support: (c) =>
            beyond(Math.min(c.T, SPIRIT.zoneCreatures) * SPIRIT.ranged * disadvantage(c), dis, c),
        },
        { rounds: 3 },
      ),
    }),
  },
  {
    id: 'vacuum',
    side: 'dark',
    element: 'air',
    name: 'Vacuum',
    vessel: 'element',
    build: ({ R, dis }) => ({
      // a Bonus Action (it was an Action): Constitution save, or Wis + Rank bludgeoning and no breath, speech or verbal spells until the end of your next turn
      plays: act('Vacuum', 'bonus', {
        damage: (c) =>
          Math.min(c.T, SPIRIT.vacuumCreatures) * c.pFail * SPIRIT.vacuumDamage * (c.mod + R),
        support: (c) =>
          SPIRIT.vacuumDisadvantage
            ? beyond(Math.min(c.T, SPIRIT.vacuumCreatures) * c.pFail * disadvantage(c), dis, c)
            : 0,
      }),
    }),
  },
];
export const MIXES: Record<string, Mix> = Object.fromEntries(MIX_LIST.map((m) => [m.id, m]));
