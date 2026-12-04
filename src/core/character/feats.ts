import {
  ABILITIES,
  type Ability,
  type AbilityOption,
  type ClassData,
  type Feat,
  type Race,
} from '../../data/schemas';
import type { Character, FeatPick } from './character';
import { classProficiencies } from './proficiencies';
import type { Scores } from './pointBuy';

export const ABILITY_CAP = 20;

/** True when pick `i` of an ASI cannot raise `ability` further: it would already be at the cap. */
export const asiAbilityFull = (
  before: Scores,
  picks: readonly (Ability | null)[],
  i: number,
  ability: Ability,
) => before[ability] + picks.filter((p, j) => j !== i && p === ability).length >= ABILITY_CAP;

/** Levels at which the character has an ASI slot (feat or +2). */
export const asiSlotLevels = (c: Character, cls: ClassData) =>
  cls.asiLevels.filter((l) => l <= c.level);

export interface Eligibility {
  ok: boolean;
  reasons: string[];
  manual: string[];
}

export interface FeatContext {
  scores: Scores;
  race: Race | undefined;
  level: number;
  cls: ClassData;
  character: Character;
  takenFeatNames: string[];
}

/** The class casts no spells; taking Magic Initiate is what makes a character a spellcaster. */
export const hasSpellcasting = (takenFeatNames: string[]) =>
  takenFeatNames.some((n) => /^magic initiate(\s|$)/i.test(n));

const ARMOR_RANK = ['light', 'medium', 'heavy'];

/** Checks the structured prerequisites; anything free-text is returned in `manual` for the player to confirm. */
export function featEligibility(feat: Feat, ctx: FeatContext): Eligibility {
  if (!feat.prerequisites.length) return { ok: true, reasons: [], manual: [] };
  const armors = classProficiencies(ctx.character, ctx.cls).armor.map((a) => a.toLowerCase());
  const weapons = classProficiencies(ctx.character, ctx.cls).weapons.join(' ').toLowerCase();
  const alternatives = feat.prerequisites.map((p) => {
    const reasons: string[] = [];
    if (
      p.ability.length &&
      !p.ability.some((o) =>
        Object.entries(o).every(([a, v]) => (ctx.scores[a as Ability] ?? 0) >= (v ?? 0)),
      )
    ) {
      reasons.push(
        `Needs ${p.ability
          .map((o) =>
            Object.entries(o)
              .map(([a, v]) => `${a.toUpperCase()} ${v}`)
              .join(' & '),
          )
          .join(' or ')}`,
      );
    }
    if (p.race.length) {
      const r = ctx.race;
      const hit =
        r &&
        p.race.some(
          (x) =>
            x.name.toLowerCase() === r.raceName.toLowerCase() &&
            (!x.subrace || x.subrace.toLowerCase() === (r.subraceName ?? '').toLowerCase()),
        );
      if (!hit)
        reasons.push(
          `Race: ${p.race.map((x) => (x.subrace ? `${x.subrace} ${x.name}` : x.name)).join(' or ')}`,
        );
    }
    if (p.level && ctx.level < p.level) reasons.push(`Level ${p.level}`);
    for (const pr of p.proficiency) {
      if (
        pr.armor &&
        !armors.some((a) => ARMOR_RANK.indexOf(a) >= ARMOR_RANK.indexOf(pr.armor!.toLowerCase()))
      ) {
        reasons.push(`${pr.armor} armor proficiency`);
      }
      if (pr.weapon === 'martial' && !weapons.includes('martial'))
        reasons.push('Martial weapon proficiency');
    }
    for (const f of p.feat) {
      if (!ctx.takenFeatNames.some((n) => n.toLowerCase() === f.toLowerCase()))
        reasons.push(`Feat: ${f}`);
    }
    // Elementium has no spellcasting of its own: the only way to meet a spellcasting prerequisite is Magic Initiate.
    if (p.spellcasting && !hasSpellcasting(ctx.takenFeatNames))
      reasons.push('Spellcasting (only via the Magic Initiate feat)');
    return { reasons, manual: p.unverified };
  });
  const passing = alternatives.find((a) => a.reasons.length === 0);
  if (passing) return { ok: true, reasons: [], manual: passing.manual };
  const first = alternatives[0]!;
  return { ok: false, reasons: first.reasons, manual: first.manual };
}

/** Bonus slots granted by the options of a race or feat: fixed + chosen abilities. */
export function chooseSlots(
  opt: AbilityOption | undefined,
): { from: Ability[]; count: number; amount: number }[] {
  return opt?.choose ?? [];
}

/** The abilities each chosen-bonus slot offers, one entry per slot in pick order (index-aligned with `racePicks`). */
export const bonusSlotsOf = (opt: AbilityOption | undefined): Ability[][] =>
  chooseSlots(opt).flatMap((g) => Array.from({ length: g.count }, () => g.from));

/** `picks` with `values` written from slot `offset`; earlier empty slots become null, never a gap a save cannot store. */
export function withSlots<T>(
  picks: readonly (T | null)[],
  offset: number,
  values: readonly (T | null)[],
): (T | null)[] {
  const next = Array.from(
    { length: Math.max(picks.length, offset + values.length) },
    (_, j): T | null => picks[j] ?? null,
  );
  values.forEach((v, i) => (next[offset + i] = v));
  return next;
}

/** Applies fixed bonuses of `opt` and distributes `picks` over its choose groups in order. */
export function applyAbilityOption(
  bonus: Scores,
  opt: AbilityOption | undefined,
  picks: readonly (Ability | null)[],
) {
  if (!opt) return;
  for (const [a, v] of Object.entries(opt.fixed)) bonus[a as Ability] += v ?? 0;
  let i = 0;
  for (const g of opt.choose) {
    for (let n = 0; n < g.count; n++) {
      const p = picks[i++];
      if (p && g.from.includes(p)) bonus[p] += g.amount;
    }
  }
}

export const zeroScores = (): Scores => Object.fromEntries(ABILITIES.map((a) => [a, 0])) as Scores;

/** Feat slots for the character: race feats (e.g. variant human) first, then ASI slots with kind 'feat'. */
export interface FeatSlot {
  key: string;
  label: string;
  pick: FeatPick | undefined;
}
export function featSlots(c: Character, race: Race | undefined, cls: ClassData): FeatSlot[] {
  const slots: FeatSlot[] = [];
  for (let i = 0; i < (race?.featCount ?? 0); i++)
    slots.push({ key: `race:${i}`, label: 'Racial feat', pick: c.raceFeats[i] });
  for (const lv of asiSlotLevels(c, cls)) {
    const a = c.asi[String(lv)];
    if (a?.kind === 'feat') slots.push({ key: `lv:${lv}`, label: `Level ${lv}`, pick: a });
  }
  return slots;
}
