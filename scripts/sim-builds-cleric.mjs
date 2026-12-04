// Generates src/sim/v2/builds/cleric.json: the Life anchor (kept as is) plus one build per other Cleric domain.
// Run: node scripts/sim-builds-cleric.mjs   (then npx prettier --write src/sim/v2/builds/cleric.json)
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const OUT = path.join(root, 'src/sim/v2/builds/cleric.json');
const spells5e = JSON.parse(fs.readFileSync(path.join(root, 'src/data/5e/spells.json'), 'utf8'));
const levelOf = Object.fromEntries(spells5e.map((s) => [s.name, s.level]));
const classes = JSON.parse(fs.readFileSync(path.join(root, 'src/data/5e/classes.json'), 'utf8'));
const cleric = classes.find((c) => c.name === 'Cleric');

const anchor = JSON.parse(fs.readFileSync(OUT, 'utf8')).find((b) => b.id === 'cleric-life');

// ---- spell selection ---------------------------------------------------------------------------------------------
// Prepared spells = level + Wis mod (Wis 16 at 1, 18 at 4, 20 at 8). Non-domain spells are phased in with `from` so that the
// number listed at every level never exceeds that count; domain spells are free extras and come in at their domain level.
const wisMod = (l) => (l < 4 ? 3 : l < 8 ? 4 : 5);
const prepared = (l) => l + wisMod(l);
const slotFrom = [1, 1, 3, 5, 7, 9, 11, 13, 15, 17]; // index = spell level: first class level with a slot of that level
const TEMPLATE = [0, 3, 4, 4, 3, 3, 2, 2, 1, 1]; // non-domain spells per spell level (23 = prepared at level 18)

const CORE = [
  'Healing Word',
  'Bless',
  'Guiding Bolt',
  'Spiritual Weapon',
  'Hold Person',
  'Lesser Restoration',
  'Aid',
  'Spirit Guardians',
  'Dispel Magic',
  'Revivify',
  'Mass Healing Word',
  'Banishment',
  'Death Ward',
  'Freedom of Movement',
  'Flame Strike',
  'Greater Restoration',
  'Mass Cure Wounds',
  'Blade Barrier',
  'Heal',
  'Divine Word',
  'Regenerate',
  'Holy Aura',
  'Mass Heal',
];
const RESERVE = [
  'Cure Wounds',
  'Command',
  'Silence',
  'Shield of Faith',
  'Beacon of Hope',
  'Guardian of Faith',
  'Raise Dead',
  'Inflict Wounds',
  'Prayer of Healing',
  'Detect Magic',
  'Remove Curse',
  "Heroes' Feast",
  'Plane Shift',
  'Gate',
  'Antimagic Field',
  'Earthquake',
  'Sunburst',
  'Commune',
  'Insect Plague',
  'Harm',
  'Fire Storm',
  'Word of Recall',
];
// damage-leaning domains swap the big heals for damage
const DMG_PREFER = [
  'Inflict Wounds',
  'Insect Plague',
  'Harm',
  'Fire Storm',
  'Earthquake',
  'Sunburst',
];
const DMG_DROP = ['Mass Heal', 'Regenerate', 'Mass Cure Wounds', 'Heal', 'Mass Healing Word'];

function spellList(d) {
  const domain = new Set(
    Object.values(d.spells)
      .flat()
      .map((s) => (typeof s === 'string' ? s : s.name)),
  );
  const cand = [...(d.prefer ?? []), ...CORE, ...(d.reserve ?? []), ...RESERVE].filter(
    (n, i, a) => a.indexOf(n) === i && !domain.has(n) && !(d.drop ?? []).includes(n),
  );
  const chosen = [];
  for (let lvl = 1; lvl <= 9; lvl++)
    chosen.push(...cand.filter((n) => levelOf[n] === lvl).slice(0, TEMPLATE[lvl]));
  // priority order = candidate order; phase in with `from`
  const ordered = cand.filter((n) => chosen.includes(n));
  const from = {};
  const taken = [];
  for (const n of ordered) {
    const lvl = levelOf[n];
    for (let l = slotFrom[lvl]; l <= 20; l++) {
      const ok = Array.from({ length: 20 - l + 1 }, (_, i) => l + i).every(
        (x) => taken.filter((t) => from[t] <= x).length + 1 <= prepared(x),
      );
      if (ok) {
        from[n] = l;
        taken.push(n);
        break;
      }
    }
  }
  const out = {};
  for (const n of ordered) {
    if (from[n] === undefined) continue;
    const k = String(levelOf[n]);
    (out[k] ??= []).push(from[n] <= slotFrom[levelOf[n]] ? n : { name: n, from: from[n] });
  }
  for (const [gl, byLevel] of Object.entries(d.spells))
    // domain spells: free extras at the domain level
    for (const n of byLevel) {
      const name = typeof n === 'string' ? n : n.name;
      const f = typeof n === 'string' ? Number(gl) : n.from;
      (out[String(levelOf[name])] ??= []).unshift({ name, from: f });
    }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a - b));
}

// ---- domain spells straight from classes.json (the subclass's additionalSpells) -------------------------------------
function domainSpells(name) {
  const sub = cleric.subclasses.find((s) => s.name === name);
  const out = {};
  const prep = sub.additionalSpells[0].prepared;
  for (const [lvl, names] of Object.entries(prep))
    for (const n of names) {
      if (typeof n !== 'string') continue; // Arcane Mastery picks are listed by hand below
      const real =
        spells5e.find((s) => s.name.toLowerCase() === n.toLowerCase())?.name ??
        (() => {
          throw new Error(`domain spell ${n}`);
        })();
      (out[lvl] ??= []).push(real);
    }
  return out;
}

// ---- shared class base -------------------------------------------------------------------------------------------------
const CHANNEL = { id: 'channel', per: 'short', n: '1 + (level >= 6) + (level >= 18)', from: 2 };
const baseFeatures = () => [
  {
    name: 'Cleric skills and ritual casting',
    per: { utility: '2 * skill + ritual' },
    source: 'Cleric 1: two skills; ritual casting of prepared ritual spells',
  },
  {
    name: 'Turn Undead',
    from: 2,
    per: { utility: '0.5' },
    source: 'Cleric 2: Channel Divinity, undead flee (rarely the fight)',
  },
];
const BASE_NOTE_TAIL =
  ' Class: Wis 16/18/20, standard Cleric table (3-5 cantrips, prepared = level + Wis mod, domain spells free). Skipped class features (no per-round value on any axis): Destroy Undead (5), Divine Intervention (10, once a week).';
const CANTRIPS = ['Sacred Flame', 'Guidance', 'Spare the Dying', 'Thaumaturgy', 'Light'];
const HEAVY_AC = [
  { from: 1, value: 18 },
  { from: 5, value: 20 },
]; // chain mail + shield, plate from 5 (as the Life anchor)
const MEDIUM_AC = [
  { from: 1, value: 18 },
  { from: 5, value: 19 },
]; // scale mail then half plate, Dex 14, shield
// melee: Str 13 mace or longsword on a Wis caster: `weapon.mod` is the Strength modifier (+1)
const melee = (die) => ({ attacks: 1, weapon: { die, mod: 1 } });
const potent = (src) => ({
  name: 'Potent Spellcasting',
  from: 8,
  cantrip: true,
  add: 'castMod',
  source: src ?? 'Cleric domain 8: add the Wisdom modifier to the damage of any cleric cantrip',
});
const strike = (type, name = 'Divine Strike', note = '') => ({
  name,
  from: 8,
  lane: 'free',
  per: { damage: 'hit * (4.5 + 4.5 * (level >= 14))' },
  source: `Domain 8: once a turn, a weapon hit deals an extra 1d8 ${type} (2d8 at 14)${note}`,
});

// ---- the 13 other domains ---------------------------------------------------------------------------------------------
const D = [];
const add = (d) => D.push(d);

add({
  slug: 'knowledge',
  name: 'Knowledge Domain',
  src: 'PHB',
  ac: MEDIUM_AC,
  note: 'Medium armor (scale mail, then half plate) and a shield, no weapon attacks. Skipped: none (Visions of the Past 17 is counted as knowledge utility).',
  features: [
    {
      name: 'Blessings of Knowledge',
      per: { utility: '2 * skill + 2 * expertise + 2 * language' },
      source:
        'Knowledge 1: two languages; proficiency in two of Arcana/History/Nature/Religion with the proficiency bonus doubled',
    },
    {
      name: 'Channel Divinity: Knowledge of the Ages',
      from: 2,
      per: { utility: 'social' },
      source:
        'Knowledge 2: Channel Divinity, any skill or tool for 10 minutes (out of combat, one use buys a skill for a task)',
    },
    {
      name: 'Channel Divinity: Read Thoughts',
      from: 6,
      lane: 'action',
      pool: 'channel',
      rounds: 2,
      per: { control: 'pFail * enemyDpr * 0.3', utility: 'social' },
      source:
        'Knowledge 6: Wis save or the creature is read and commanded as Suggestion for 1 minute (one enemy denied about half a round for two rounds)',
    },
    {
      name: 'Visions of the Past',
      from: 17,
      per: { utility: '2 * social' },
      source:
        "Knowledge 17: meditate to see an object or room's past, 1 minute per use (knowledge feature)",
    },
  ],
  riders: [potent()],
});

add({
  slug: 'light',
  name: 'Light Domain',
  src: 'PHB',
  ac: MEDIUM_AC,
  cantrips: ['Sacred Flame', 'Guidance', 'Thaumaturgy', 'Spare the Dying', 'Resistance'],
  note: 'Medium armor, no weapon attacks; Light is free (counted as a feature, not a listed cantrip). Skipped: none.',
  pools: [{ id: 'flare', per: 'long', n: 'castMod', from: 1 }],
  prefer: ['Dispel Evil and Good'],
  drop: DMG_DROP,
  features: [
    {
      name: 'Bonus cantrip: Light',
      per: { utility: 'utilCantrip' },
      source: 'Light 1: you know the Light cantrip (free, in addition to the table)',
    },
    {
      name: 'Warding Flare',
      lane: 'reaction',
      pool: 'flare',
      per: { survivability: 'enemyDpr / enemyAttacks * (1 - enemyHit)' },
      source:
        'Light 1: reaction, Wis modifier uses a long rest, attacker has disadvantage on one attack (saves the miss share of one attack)',
    },
    {
      name: 'Improved Flare',
      from: 6,
      lane: 'reaction',
      pool: 'flare',
      per: { support: 'enemyDpr / enemyAttacks * (1 - enemyHit)' },
      source:
        'Light 6: Warding Flare also protects creatures within 30 ft, the same one attack for an ally',
    },
    {
      name: 'Channel Divinity: Radiance of the Dawn',
      from: 2,
      lane: 'action',
      pool: 'channel',
      per: { damage: 'T * (11 + level) * (0.5 + 0.5 * pFail)' },
      source:
        'Light 2: action, 2d10 + cleric level radiant to hostile creatures within 30 ft, Con save for half (also dispels magical darkness)',
    },
    {
      name: 'Corona of Light',
      from: 17,
      per: { damage: '0.1 * (11 + level) * T * 0.5' },
      source:
        "Light 17: 60 ft light, enemies have disadvantage on saves against fire or radiant spells (about +10% on the Light domain's save spells)",
    },
  ],
  riders: [potent()],
});

add({
  slug: 'nature',
  name: 'Nature Domain',
  src: 'PHB',
  ac: HEAVY_AC,
  chassisExtra: { attacks: 1, weapon: { die: 4.5 } },
  note: 'Heavy armor, Shillelagh mace (d8, Wis) as the weapon. Acolyte of Nature druid cantrip is Shillelagh (counted as the weapon). Skipped: Master of Nature 17 (commanding charmed beasts and plants; folded into Charm Animals and Plants).',
  prefer: ['Inflict Wounds'],
  features: [
    {
      name: 'Acolyte of Nature',
      per: { utility: 'skill + utilCantrip' },
      source:
        'Nature 1: one druid cantrip (Shillelagh is the weapon, a utility cantrip counted 0.5) and proficiency in one of Animal Handling, Nature, Survival',
    },
    {
      name: 'Channel Divinity: Charm Animals and Plants',
      from: 2,
      lane: 'action',
      pool: 'channel',
      rounds: 2,
      per: { control: '(0.1 + 0.1 * (level >= 17)) * pFail * enemyTotal' },
      source:
        'Nature 2: beasts and plants within 30 ft that fail a Wis save are charmed for a minute (a tenth of enemies are such; Master of Nature 17 doubles it)',
    },
    {
      name: 'Dampen Elements',
      from: 6,
      lane: 'reaction',
      per: { survivability: '0.04 * incoming', support: '0.06 * incoming' },
      source:
        'Nature 6: reaction, resistance to acid/cold/fire/lightning/thunder damage for you or a creature within 30 ft (a tenth of damage, a third on the cleric)',
    },
    strike('cold, fire or lightning'),
  ],
  riders: [],
});

add({
  slug: 'tempest',
  name: 'Tempest Domain',
  src: 'PHB',
  ac: HEAVY_AC,
  chassisExtra: melee(4.5),
  note: 'Heavy armor, martial weapon (longsword), Str 13. Skipped: none (Stormborn 17 counted as outdoor flight).',
  prefer: DMG_PREFER,
  drop: DMG_DROP,
  pools: [{ id: 'wrath', per: 'long', n: 'castMod', from: 1 }],
  features: [
    {
      name: 'Wrath of the Storm',
      lane: 'reaction',
      pool: 'wrath',
      per: { damage: '9 * (0.5 + 0.5 * pFail)' },
      source:
        'Tempest 1: reaction when hit, 2d8 lightning or thunder to the attacker, Dex save for half, Wis modifier uses a long rest',
    },
    {
      name: 'Channel Divinity: Destructive Wrath',
      from: 2,
      lane: 'free',
      pool: 'channel',
      per: { damage: '(3 + level) * (0.5 + 0.5 * pFail)' },
      source:
        'Tempest 2: maximise the dice of one lightning or thunder roll (gain about half the die size times the dice; Thunderwave 2d8 at 2, Call Lightning 3d10 at 5, Destructive Wave later)',
    },
    {
      name: 'Thunderbolt Strike',
      from: 6,
      per: { control: '0.08 * enemyDpr' },
      source:
        'Tempest 6: lightning damage to a Large or smaller creature pushes it 10 ft (forced movement on the lightning spells)',
    },
    strike('thunder'),
    {
      name: 'Stormborn',
      from: 17,
      per: { mobility: '0.6 * fly60 / 2' },
      source:
        'Tempest 17: fly speed equal to walking speed (30 ft) outdoors and not underground (60% of the time)',
    },
  ],
  riders: [],
});

add({
  slug: 'trickery',
  name: 'Trickery Domain',
  src: 'PHB',
  ac: MEDIUM_AC,
  prefer: ['Silence', 'Detect Magic', 'Command', 'Remove Curse'],
  note: 'Medium armor, no weapon (Divine Strike poison needs one; the trickster plays with Guiding Bolt and cantrips, so it is not counted). Skipped: Divine Strike 8 (no weapon attacks in this build).',
  features: [
    {
      name: 'Blessing of the Trickster',
      per: { utility: '2 * explore' },
      source:
        'Trickery 1: action, a creature gains advantage on Stealth checks for an hour (stealth for the party)',
    },
    {
      name: 'Channel Divinity: Invoke Duplicity',
      from: 2,
      lane: 'bonus',
      pool: 'channel',
      conc: true,
      rounds: 3,
      per: { support: 'allies * allyDpr * advGain * if(level >= 17, 0.9, 0.6)' },
      source:
        'Trickery 2: concentration illusion for a minute; you and allies have advantage against a creature within 5 ft of it (needs the foe adjacent; improved at 17 to four duplicates)',
    },
    {
      name: 'Channel Divinity: Cloak of Shadows',
      from: 6,
      lane: 'action',
      pool: 'channel',
      rounds: 1,
      per: { survivability: '0.5 * incoming', utility: 'explore' },
      source:
        'Trickery 6: action, invisible until the end of your next turn (one round of disadvantage-grade evasion; also a stealth tool)',
    },
  ],
  riders: [
    {
      name: 'Blessed Strikes (cantrips)',
      from: 8,
      cantrip: true,
      add: '4.5',
      source:
        'Cleric optional feature 8 (replaces Divine Strike): +1d8 radiant once per turn when a cantrip damages a creature',
    },
  ],
});

add({
  slug: 'war',
  name: 'War Domain',
  src: 'PHB',
  ac: HEAVY_AC,
  chassisExtra: melee(4.5),
  prefer: ['Inflict Wounds', ...DMG_PREFER],
  drop: DMG_DROP,
  note: 'Heavy armor and martial weapons, longsword and shield, Str 13. Skipped: none (Avatar of Battle counted as weapon-damage resistance).',
  pools: [{ id: 'war-priest', per: 'long', n: 'castMod', from: 1 }],
  features: [
    {
      name: 'War Priest',
      lane: 'bonus',
      pool: 'war-priest',
      per: { damage: 'strike' },
      source: 'War 1: bonus action weapon attack, Wis modifier uses per long rest',
    },
    {
      name: 'Channel Divinity: Guided Strike',
      from: 2,
      lane: 'free',
      pool: 'channel',
      per: { damage: '(1 - hit) * 0.85 * (weaponDie + weaponFlat)' },
      source: 'War 2: +10 on an attack roll after seeing the roll (turns a miss into a hit)',
    },
    {
      name: "Channel Divinity: War God's Blessing",
      from: 6,
      lane: 'reaction',
      pool: 'channel',
      per: { support: '(1 - allyHit) * 0.85 * allyPerAttack / allyHit' },
      source:
        "War 6: reaction, +10 to an ally's attack roll within 30 ft (turns an ally miss into a hit)",
    },
    strike('weapon type'),
    {
      name: 'Avatar of Battle',
      from: 17,
      per: { survivability: '0.2 * incoming' },
      source:
        'War 17: resistance to bludgeoning, piercing and slashing damage from nonmagical attacks (a third of damage)',
    },
  ],
  riders: [],
});
// War's Divine Strike keeps the weapon's own type (it is the weapon type): fix wording
D[D.length - 1].features.find((f) => f.name === 'Divine Strike').source =
  "War 8: once a turn, a weapon hit deals an extra 1d8 of the weapon's damage type (2d8 at 14)";

add({
  slug: 'death',
  name: 'Death Domain',
  src: 'DMG',
  ac: MEDIUM_AC,
  chassisExtra: melee(4.5),
  cantrips: ['Sacred Flame', 'Toll the Dead', 'Guidance', 'Spare the Dying', 'Thaumaturgy'],
  prefer: DMG_PREFER,
  drop: DMG_DROP,
  note: 'Medium armor and martial weapons (no heavy armor), Str 13, Toll the Dead as the necromancy cantrip. Skipped: Inescapable Destruction 6 (ignoring necrotic resistance is rare), the bonus Reaper cantrip beyond Toll the Dead (Chill Touch would only replace Sacred Flame).',
  features: [
    {
      name: 'Reaper',
      per: {
        damage: '(1 + (level >= 5) + (level >= 11) + (level >= 17)) * 6.5 * pFail * 0.5 * (T > 1)',
      },
      source:
        'Death 1: a necromancy cantrip aimed at one creature can also hit a second within 5 ft (Toll the Dead d12 on the wounded, only when there are several enemies)',
    },
    {
      name: 'Channel Divinity: Touch of Death',
      from: 2,
      lane: 'free',
      pool: 'channel',
      per: { damage: 'hit * (5 + 2 * level)' },
      source:
        'Death 2: Channel Divinity on a melee hit, extra necrotic damage 5 + twice the cleric level',
    },
    strike('necrotic'),
    {
      name: 'Improved Reaper',
      from: 17,
      per: { damage: '0.3 * (3 + 3) * spHit' },
      source:
        'Death 17: a single-target necromancy spell of 1st to 5th level can hit two creatures (about a third of casts, the rest of the damage is in the spell list)',
    },
  ],
  riders: [],
});

add({
  slug: 'arcana',
  name: 'Arcana Domain',
  src: 'SCAG',
  ac: MEDIUM_AC,
  note: 'Medium armor, no weapon attacks. Arcane Initiate cantrips are Fire Bolt and Mage Hand (outside the table count, modeled as features); Arcane Mastery 17 adds Chain Lightning, Finger of Death, Sunburst and Meteor Swarm as free domain spells. Skipped: none.',
  prefer: [],
  drop: DMG_DROP.filter((n) => n === 'Regenerate'),
  extraSpells: {
    6: ['Chain Lightning'],
    7: ['Finger of Death'],
    8: ['Sunburst'],
    9: ['Meteor Swarm'],
  },
  features: [
    {
      name: 'Arcane Initiate',
      per: { utility: 'skill + utilCantrip' },
      source:
        'Arcana 1: proficiency in Arcana; two wizard cantrips (Fire Bolt and Mage Hand, the second a utility cantrip)',
    },
    {
      name: 'Arcane Initiate: Fire Bolt',
      lane: 'action',
      per: { damage: 'spHit * 5.5 * (1 + (level >= 5) + (level >= 11) + (level >= 17))' },
      source:
        'Arcana 1: the wizard cantrip Fire Bolt, 1d10 scaling with level (not boosted by Potent Spellcasting)',
    },
    {
      name: 'Channel Divinity: Arcane Abjuration',
      from: 2,
      per: { utility: '0.5' },
      source:
        'Arcana 2: Channel Divinity, a celestial, elemental, fey or fiend within 30 ft that fails a Wis save is turned (rare targets, like Turn Undead)',
    },
    {
      name: 'Spell Breaker',
      from: 6,
      per: { utility: '0.5', support: '0.1 * enemyDpr' },
      source:
        'Arcana 6: healing an ally can also end one spell on them of the slot level or lower (ends enemy conditions)',
    },
  ],
  riders: [potent()],
});

add({
  slug: 'forge',
  name: 'Forge Domain',
  src: 'XGE',
  ac: [
    { from: 1, value: 19 },
    { from: 5, value: 21 },
    { from: 6, value: 22 },
  ],
  chassisExtra: melee(3.5),
  prefer: DMG_PREFER,
  drop: DMG_DROP,
  note: 'Heavy armor (Blessing of the Forge +1 on the armor: 19/21, Soul of the Forge +1 more at 6), mace, Str 13. Skipped: none.',
  features: [
    {
      name: "Forge proficiencies and Artisan's Blessing",
      from: 1,
      per: { utility: 'tool' },
      source: "Forge 1: heavy armor and smith's tools",
    },
    {
      name: "Channel Divinity: Artisan's Blessing",
      from: 2,
      per: { utility: '2 * craft' },
      source:
        'Forge 2: an hour-long ritual crafts a metal item (weapon, armor, tools) of 100 gp value or less; crafting feature',
    },
    {
      name: 'Soul of the Forge',
      from: 6,
      per: { survivability: '0.1 * incoming' },
      source: 'Forge 6: resistance to fire damage (a tenth); the +1 AC is in the chassis',
    },
    strike('fire'),
    {
      name: 'Saint of Forge and Fire',
      from: 17,
      per: { survivability: '0.25 * incoming' },
      source:
        'Forge 17: immunity to fire (extra tenth over resistance) and resistance to nonmagical weapon damage in heavy armor (a third)',
    },
  ],
  riders: [],
});

add({
  slug: 'grave',
  name: 'Grave Domain',
  src: 'XGE',
  ac: MEDIUM_AC,
  cantrips: ['Sacred Flame', 'Guidance', 'Thaumaturgy', 'Light', 'Resistance'],
  note: 'Medium armor, no weapon attacks; Spare the Dying is free and a bonus action (counted as a feature). Skipped: Keeper of Souls beyond a healing estimate.',
  features: [
    {
      name: 'Circle of Mortality',
      per: { support: '0.5', utility: 'utilCantrip' },
      source:
        'Grave 1: Spare the Dying free as a bonus action at 30 ft; healing spells on a creature at 0 hp use maximum dice (small extra healing)',
    },
    {
      name: 'Eyes of the Grave',
      per: { utility: '0.5 * explore' },
      source: 'Grave 1: detect undead within 60 ft, proficiency bonus uses per long rest',
    },
    {
      name: 'Channel Divinity: Path to the Grave',
      from: 2,
      lane: 'action',
      pool: 'channel',
      per: { support: 'allyPerAttack * 1.5' },
      source:
        "Grave 2: the next hit on the cursed creature (you or an ally) does vulnerable (double) damage to all of that attack's damage",
    },
    {
      name: "Sentinel at Death's Door",
      from: 6,
      per: { survivability: '0.03 * enemyDpr', support: '0.06 * enemyDpr' },
      source:
        'Grave 6: reaction, a critical hit on you or a creature within 30 ft becomes a normal hit, Wis modifier uses (a critical hit costs about half a hit more, 5% of attacks)',
    },
    {
      name: 'Keeper of Souls',
      from: 17,
      per: { support: '0.8 * (level + 2) * 0.3' },
      source:
        'Grave 17: when an enemy dies within 60 ft, heal you or an ally by its Hit Dice (about one kill per three rounds)',
    },
  ],
  riders: [potent()],
});

add({
  slug: 'order',
  name: 'Order Domain',
  src: 'TCE',
  ac: HEAVY_AC,
  chassisExtra: melee(3.5),
  note: 'Heavy armor, mace, Str 13. Skipped: none.',
  pools: [{ id: 'law', per: 'long', n: 'castMod', from: 6 }],
  features: [
    {
      name: 'Order proficiencies',
      per: { utility: 'skill' },
      source: 'Order 1: heavy armor, Intimidation or Persuasion proficiency',
    },
    {
      name: 'Voice of Authority',
      per: { support: '0.5 * allyPerAttack' },
      source:
        'Order 1: a spell cast on an ally with a slot lets that ally make a weapon attack as a reaction (half of the casts target an ally)',
    },
    {
      name: "Channel Divinity: Order's Demand",
      from: 2,
      lane: 'action',
      pool: 'channel',
      per: { control: 'pFail * enemyTotal * 0.25' },
      source:
        'Order 2: creatures within 30 ft that fail a Wis save are charmed until the end of your next turn or until hurt, and may drop what they hold (a quarter round denied: the charm breaks on damage)',
    },
    {
      name: 'Embodiment of the Law',
      from: 6,
      lane: 'bonus',
      pool: 'law',
      rounds: 2,
      per: { control: 'pFail * enemyDpr * 0.3' },
      source:
        'Order 6: an enchantment spell cast as a bonus action, Wis modifier uses per long rest (a second control spell in the round)',
    },
    strike('psychic'),
    {
      name: "Order's Wrath",
      from: 17,
      per: { damage: 'hit * 9 * 0.7' },
      source:
        'Order 17: curse a creature you Divine Strike; the next ally hit adds 2d8 psychic (most turns)',
    },
  ],
  riders: [],
});

add({
  slug: 'peace',
  name: 'Peace Domain',
  src: 'TCE',
  ac: MEDIUM_AC,
  prefer: ['Prayer of Healing'],
  note: 'Medium armor, no weapon attacks. Skipped: none.',
  pools: [{ id: 'bond', per: 'long', n: 'prof', from: 1 }],
  features: [
    {
      name: 'Implement of Peace',
      per: { utility: 'skill' },
      source: 'Peace 1: Insight, Performance or Persuasion proficiency',
    },
    {
      name: 'Emboldening Bond',
      lane: 'action',
      pool: 'bond',
      rounds: 3,
      per: {
        support: '0.5 * min(allies, 3) * allyDpr * (2.5 / 20 / allyHit)',
        survivability: 'incoming * 0.25 * (2.5 / 20)',
      },
      source:
        'Peace 1: up to prof bonus creatures within 30 ft of each other add 1d4 to attack rolls, ability checks and saves for 10 minutes, prof uses per long rest (Bless-like, no concentration; x0.5 because the bonded creatures must stay within 30 ft of each other)',
    },
    {
      name: 'Channel Divinity: Balm of Peace',
      from: 2,
      lane: 'action',
      pool: 'channel',
      per: { support: '1.5 * (7 + castMod) * 0.8', mobility: 'ignore' },
      source:
        'Peace 2: move up to your speed without opportunity attacks, heal 2d6 + Wis to each creature you pass (one and a half allies: it needs them within reach of the path)',
    },
    {
      name: 'Protective Bond',
      from: 6,
      lane: 'reaction',
      per: { mobility: '0.5 * teleport30 / 2' },
      source:
        "Peace 6: a bonded creature within 30 ft teleports to take another bonded creature's damage (5 ft teleport, damage shared to the tougher ally)",
    },
    {
      name: 'Expansive Bond',
      from: 17,
      lane: 'reaction',
      per: { support: '0.15 * enemyDpr' },
      source:
        'Peace 17: bond range 60 ft, and the creature taking the damage has resistance (halves a transferred hit)',
    },
  ],
  riders: [potent()],
});

add({
  slug: 'twilight',
  name: 'Twilight Domain',
  src: 'TCE',
  ac: HEAVY_AC,
  chassisExtra: melee(4.5),
  note: 'Heavy armor and martial weapons, longsword, Str 13. Skipped: none.',
  pools: [{ id: 'steps', per: 'long', n: 'prof', from: 6 }],
  features: [
    {
      name: 'Eyes of Night',
      per: { utility: '2 * explore' },
      source:
        'Twilight 1: darkvision 300 ft, shared with Wis modifier allies for an hour (exploration; shared senses)',
    },
    {
      name: 'Vigilant Blessing',
      per: { support: '0.1 * allyDpr' },
      source:
        'Twilight 1: action, a creature has advantage on its next initiative roll (allies act first, a round-one gain)',
    },
    {
      name: 'Channel Divinity: Twilight Sanctuary',
      from: 2,
      lane: 'action',
      pool: 'channel',
      rounds: 3,
      per: {
        support:
          'min(0.3 * allies * (3.5 + level) * 0.8, 0.25 * enemyTotal) + (level >= 17) * 2 * acValue * allies * 0.5',
        survivability: '(3.5 + level) * 0.8 + (level >= 17) * 2 * acValue',
      },
      source:
        'Twilight 2: 30 ft sphere for 1 minute, each creature ending its turn gains 1d6 + level temporary hit points (or ends charm/fright); 17: half cover (+2 AC) inside',
    },
    {
      name: 'Steps of Night',
      from: 6,
      per: { mobility: '0.6 * fly60 / 2' },
      source:
        'Twilight 6: bonus action fly speed equal to walking speed (30 ft) in dim light or darkness, prof uses (needs dim light: 60% of the time)',
    },
    strike('radiant'),
  ],
  riders: [],
});

// ---- assemble -------------------------------------------------------------------------------------------------------------
function build(d) {
  const spellsDomain = domainSpells(d.name);
  const spells = spellList({ ...d, spells: spellsDomain });
  spells['0'] = d.cantrips ?? CANTRIPS;
  for (const [lvl, names] of Object.entries(d.extraSpells ?? {}))
    spells[lvl] = [...(spells[lvl] ?? []), ...names.map((name) => ({ name, from: 17 }))];
  const sorted = Object.fromEntries(Object.entries(spells).sort(([a], [b]) => a - b));
  return {
    id: `cleric-${d.slug}`,
    class: 'Cleric',
    subclass: d.name,
    source: d.src,
    note: d.note + BASE_NOTE_TAIL,
    chassis: {
      hitDie: 8,
      mainAbility: 'wis',
      ac: d.ac,
      saves: ['wis', 'cha'],
      ...(d.chassisExtra ?? {}),
    },
    resources: {
      casting: { class: 'Cleric', progression: 'full', ability: 'wis' },
      pools: [CHANNEL, ...(d.pools ?? [])],
    },
    spells: sorted,
    features: [...baseFeatures(), ...d.features],
    riders: (d.riders ?? []).map((r) => ({ ...r, to: 'damage' })),
  };
}

// Life: the anchor's features and cantrips are kept, but its hand-written spell list ran 12 spells over the prepared count; it is
// regenerated through the same gated list as the other domains (heals first, domain spells free).
const lifeSpells = spellList({
  ...{ prefer: ['Prayer of Healing'] },
  spells: domainSpells('Life Domain'),
});
lifeSpells['0'] = anchor.spells['0'];
anchor.spells = Object.fromEntries(Object.entries(lifeSpells).sort(([a], [b]) => a - b));
// Arcana: the four Arcane Mastery picks (6th to 9th level, free) are not names the rule check can see, so the four lowest
// non-domain picks are left off at 18 to stay inside the prepared count (see docs/sim-findings/v2-judging-bard-artificer-warlock-cleric.md)
const builds = [anchor, ...D.map(build)];
{
  const arcana = builds.find((b) => b.id === 'cleric-arcana');
  const sub = domainSpells('Arcana Domain');
  const free = new Set([
    ...Object.values(sub).flat(),
    ...Object.values(D.find((d) => d.slug === 'arcana').extraSpells ?? {}).flat(),
  ]);
  const cand = [];
  for (const refs of Object.values(arcana.spells))
    for (const r of refs) {
      const name = typeof r === 'string' ? r : r.name;
      const from = typeof r === 'string' ? 1 : (r.from ?? 1);
      if (
        !free.has(name) &&
        !(typeof r !== 'string' && r.until) &&
        from <= 18 &&
        Number(levelOf[name]) > 0
      )
        cand.push({ r, name, from });
    }
  cand.sort((a, b) => b.from - a.from);
  for (const c of cand.slice(0, 4)) {
    const list = arcana.spells[String(levelOf[c.name])];
    const i = list.indexOf(c.r);
    const keep = c.from <= 17 ? { name: c.name, from: c.from, until: 17 } : null;
    if (keep) list[i] = keep;
    else list.splice(i, 1);
  }
}
for (const b of builds) if (!b.riders?.length) delete b.riders;
fs.writeFileSync(OUT, JSON.stringify(builds, null, 2) + '\n');
process.stdout.write(`wrote ${builds.length} builds to ${path.relative(root, OUT)}
`);
