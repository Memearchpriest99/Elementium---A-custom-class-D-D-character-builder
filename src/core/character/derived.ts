import {
  ABILITIES,
  type Abilities,
  type Ability,
  type Background,
  type ClassData,
  type Feat,
  type MasterCalling,
  type NodeEffect,
  type SpiritCalling,
  type WeaverCalling,
  type Race,
  type Weapon,
} from '../../data/schemas';
import { pool } from '../rules';
import { treeStateOf, type Character } from './character';
import { implementationFor } from './calling';
import { boltsPerAction, immunitiesOf, resistancesOf } from './features';
import { ABILITY_CAP, applyAbilityOption, asiSlotLevels, zeroScores } from './feats';
import { abilityMod, type Scores } from './pointBuy';
import { allSkills, classProficiencies, spellAbility } from './proficiencies';
import { SKILLS, SKILL_BY_ID, TOOL_MASTERY_NODE } from './skills';

export interface GameData {
  races: Race[];
  backgrounds: Background[];
  feats: Feat[];
  cls: ClassData;
  weapons: Weapon[];
  /** Skill-tree node text, keyed by node id. */
  abilities: Abilities;
  /** Master Elemental Calling: sub-elements and Imprints per element. */
  calling: MasterCalling;
  /** The Spirit's Calling: picks, Dip mixes, Turning, Apex, Equilibrium, second taste. */
  spirit: SpiritCalling;
  /** The Weaver's Calling: modes, 24 mix cards, Deepening menu, Bindings. */
  weaver: WeaverCalling;
}

export const lookup = {
  race: (d: GameData, id: string | null) => d.races.find((r) => r.id === id),
  background: (d: GameData, id: string | null) => d.backgrounds.find((b) => b.id === id),
  feat: (d: GameData, id: string | null) => d.feats.find((f) => f.id === id),
};

/** Feats the character has taken (racial slots + ASI slots up to their level). */
export function takenFeats(
  c: Character,
  d: GameData,
): { feat: Feat; pick: { abilityPicks: Ability[] } }[] {
  const out: { feat: Feat; pick: { abilityPicks: Ability[] } }[] = [];
  const race = lookup.race(d, c.raceId);
  for (const p of c.raceFeats.slice(0, race?.featCount ?? 0)) {
    const f = lookup.feat(d, p.featId);
    if (f) out.push({ feat: f, pick: p });
  }
  for (const lv of asiSlotLevels(c, d.cls)) {
    const a = c.asi[String(lv)];
    const f = a?.kind === 'feat' ? lookup.feat(d, a.featId) : undefined;
    if (a?.kind === 'feat' && f) out.push({ feat: f, pick: a });
  }
  return out;
}

/** Racial + feat + ASI bonuses on top of the point-buy scores. */
export function bonusScores(c: Character, d: GameData, skipSlot?: string): Scores {
  const bonus = zeroScores();
  const race = lookup.race(d, c.raceId);
  applyAbilityOption(bonus, race?.abilityOptions[c.raceOption], c.racePicks);
  c.raceFeats.slice(0, race?.featCount ?? 0).forEach((p, i) => {
    if (skipSlot === `race:${i}`) return;
    applyAbilityOption(bonus, lookup.feat(d, p.featId)?.abilityOptions[0], p.abilityPicks);
  });
  for (const lv of asiSlotLevels(c, d.cls)) {
    if (skipSlot === `lv:${lv}`) continue;
    const a = c.asi[String(lv)];
    if (!a) continue;
    if (a.kind === 'asi') a.picks.slice(0, 2).forEach((p) => (bonus[p] += 1));
    else applyAbilityOption(bonus, lookup.feat(d, a.featId)?.abilityOptions[0], a.abilityPicks);
  }
  return bonus;
}

/** Final scores: point buy + bonuses, capped at 20 (racial bonuses on <=15 base never exceed it). */
export function finalScores(c: Character, d: GameData, skipSlot?: string): Scores {
  const b = bonusScores(c, d, skipSlot);
  return Object.fromEntries(
    ABILITIES.map((a) => [a, Math.min(ABILITY_CAP, c.baseScores[a] + b[a])]),
  ) as Scores;
}

/** Scores as they stand just before the ASI slot at `level` (only earlier ASI slots count). */
export function scoresBeforeAsi(c: Character, d: GameData, level: number): Scores {
  const asi = Object.fromEntries(Object.entries(c.asi).filter(([lv]) => Number(lv) < level));
  return finalScores({ ...c, asi }, d);
}

/** AC from the starting armor choice (the only armor the class sheet grants); unarmored otherwise. */
/** Elemental Stride (level 2): +10 ft of speed, 20 at level 5, 30 at level 11 (the same for every element since Round M). */
export const strideSpeed = (level: number): number =>
  level >= 11 ? 30 : level >= 5 ? 20 : level >= 2 ? 10 : 0;

/** Sums the numeric effects of the skill-tree nodes the character has taken. */
export function treeEffects(c: Character, d: GameData): Record<NodeEffect['stat'], number> {
  const fx: Record<NodeEffect['stat'], number> = {
    chiMax: 0,
    speed: 0,
    hpPerLevel: 0,
    boltAttack: 0,
    unarmoredDefense: 0,
    unarmoredAcBonus: 0,
  };
  for (const id of c.taken) for (const e of d.abilities[id]?.effects ?? []) fx[e.stat] += e.add;
  return fx;
}

export function armorClass(
  c: Character,
  d: GameData,
  dexMod: number,
  mainMod = 0,
  fx?: Record<NodeEffect['stat'], number>,
): number {
  const chosen = d.cls.equipment
    .map((g, i) => g.options[c.equipment[i] ?? -1] ?? '')
    .join(' ')
    .toLowerCase();
  if (chosen.includes('chain shirt')) return 13 + Math.min(dexMod, 2);
  if (chosen.includes('leather armor')) return 11 + dexMod;
  // no armor: Elemental Guard (skill tree) adds the main modifier (capped), Second Skin adds a flat bonus
  if (fx && fx.unarmoredDefense > 0)
    return 10 + dexMod + Math.min(Math.max(mainMod, 0), fx.unarmoredDefense) + fx.unarmoredAcBonus;
  return 10 + dexMod;
}

export const profBonus = (level: number, cls: ClassData) => cls.levelTable[level - 1]?.prof ?? 2;

export interface Derived {
  scores: Scores;
  mods: Scores;
  prof: number;
  mainAbility: Ability;
  spellAbility: Ability;
  chakra: number;
  hp: number;
  speed: number;
  initiative: number;
  /** Armor class from the chosen starting armor (clothes 10 + Dex, leather 11 + Dex, chain shirt 13 + Dex max 2). */
  ac: number;
  passivePerception: number;
  /** Elemental Bending bolt: proficiency bonus + main ability modifier. */
  /** Chi: maximum = level + proficiency bonus; a short rest raises you to `shortRestFloor`. */
  chi: { max: number; current: number; shortRestFloor: number; shortRestUsed: boolean };
  /** Bolts or Bends one Action of Elemental Bending allows (Advanced / Expert Bender). */
  boltsPerAction: number;
  /**
   * Class resistances and immunities: the Elemental Resistance (L6) type, which One with the Element (L18) turns into an
   * immunity while the main element's other damage types become resistances; empty until chosen / unlocked.
   */
  resistances: string[];
  immunities: string[];
  boltAttack: number;
  /** Elemental Ward (level 2+): reduction is `die` + flat (main modifier + level), or + matchFlat vs damage types in `wardTypes`. */
  ward: { flat: number; matchFlat: number; wardTypes: string[] } | null;
  /** Tool Mastery: the doubled-proficiency pick (`bonus` is the skill's full bonus, or twice the proficiency bonus for a tool). */
  mastery: { id: string; name: string; kind: 'skill' | 'tool'; bonus: number } | null;
  saves: Record<Ability, { prof: boolean; bonus: number }>;
  skills: Record<string, { prof: boolean; bonus: number }>;
  armor: string[];
  weapons: string[];
}

export function computeDerived(c: Character, d: GameData): Derived {
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  const scores = finalScores(c, d);
  const mods = Object.fromEntries(ABILITIES.map((a) => [a, abilityMod(scores[a])])) as Scores;
  const prof = profBonus(c.level, d.cls);
  const main = implementationFor(c.calling).mainAbility(c, d.cls),
    spell = spellAbility(c, d.cls);
  const fx = treeEffects(c, d);

  const saveProf = new Set<Ability>([main]);
  if (c.saveChoice) saveProf.add(c.saveChoice);
  const feats = takenFeats(c, d);
  for (const { feat, pick } of feats)
    if (feat.name === 'Resilient') pick.abilityPicks.forEach((a) => saveProf.add(a));
  const saves = Object.fromEntries(
    ABILITIES.map((a) => [
      a,
      { prof: saveProf.has(a), bonus: mods[a] + (saveProf.has(a) ? prof : 0) },
    ]),
  ) as Derived['saves'];

  const owned = allSkills(c, race, bg);
  // Tool Mastery doubles the proficiency bonus for one skill or tool the character is proficient with.
  const masteryPick = c.taken.includes(TOOL_MASTERY_NODE)
    ? c.nodePicks[TOOL_MASTERY_NODE]
    : undefined;
  const skills = Object.fromEntries(
    SKILLS.map((s) => [
      s.id,
      {
        prof: owned.has(s.id),
        bonus: mods[s.ability] + (owned.has(s.id) ? prof * (masteryPick === s.id ? 2 : 1) : 0),
      },
    ]),
  );
  let mastery: Derived['mastery'] = null;
  if (masteryPick) {
    const skill = SKILL_BY_ID.get(masteryPick);
    mastery = skill
      ? { id: masteryPick, name: skill.name, kind: 'skill', bonus: skills[masteryPick]!.bonus }
      : { id: masteryPick, name: masteryPick, kind: 'tool', bonus: prof * 2 };
  }

  // HP: 8 + CON at level 1, then max(5, d8 roll) + CON per level (rolls default to the floor of 5)
  let hp = d.cls.hitDie + mods.con;
  for (let lv = 2; lv <= c.level; lv++) hp += Math.max(5, c.hpRolls[lv - 2] ?? 5) + mods.con;
  if (race?.traits.some((t) => t.name === 'Dwarven Toughness')) hp += c.level;
  if (feats.some((f) => f.feat.name === 'Tough')) hp += 2 * c.level;
  // Hardy: one hit point per Elementium level for each point of `hpPerLevel` (Round M: back from two thirds)
  hp += fx.hpPerLevel * c.level;

  const prog = classProficiencies(c, d.cls);
  return {
    scores,
    mods,
    prof,
    mainAbility: main,
    spellAbility: spell,
    chakra: pool(treeStateOf(c)),
    hp,
    speed: (race?.speed ?? 30) + strideSpeed(c.level) + fx.speed,
    initiative: mods.dex,
    ac: armorClass(c, d, mods.dex, mods[main], fx),
    chi: {
      max: c.level + prof + fx.chiMax,
      current: Math.min(c.level + prof + fx.chiMax, c.chiCurrent ?? c.level + prof + fx.chiMax),
      shortRestFloor: Math.ceil((c.level + prof + fx.chiMax) / 2),
      shortRestUsed: c.shortRestUsed,
    },
    boltsPerAction: boltsPerAction(c.level),
    resistances: resistancesOf(c, d),
    immunities: immunitiesOf(c, d),
    boltAttack: prof + mods[main] + fx.boltAttack,
    ward:
      c.level >= d.cls.elementalWard.level
        ? {
            flat: mods[main] + c.level,
            matchFlat: mods[main] + c.level + prof,
            wardTypes: implementationFor(c.calling).damageTypes(c, d),
          }
        : null,
    passivePerception: 10 + (skills.perception?.bonus ?? 0),
    saves,
    mastery,
    skills,
    armor: prog.armor,
    weapons: prog.weapons,
  };
}
