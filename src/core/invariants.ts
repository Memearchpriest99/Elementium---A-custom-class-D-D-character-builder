import { ELEMENTS, CALLINGS } from './config';
import { markerR, type Tree } from './buildTree';
import { revalidate } from './rules';
import { loadCharacter, treeStateOf, type Character } from './character/character';
import { lookup, type GameData } from './character/derived';
import { bonusSlotsOf } from './character/feats';
import { languageSlots } from './character/languages';
import { fixedTools, toolSlots } from './character/tools';
import { SKILL_BY_ID, STUDENT_NODE, TOOL_MASTERY_NODE } from './character/skills';
import {
  backgroundSkillSlots,
  allSkills,
  classSkillOptions,
  duplicateCount,
  ownedBeforeClass,
  raceSkillSlots,
  saveChoiceOptions,
} from './character/proficiencies';
import { IMMUNITY_LEVEL, RESISTANCE_LEVEL, resistanceOptions } from './character/features';
import { makeLegal } from './character/legal';

/** The stale choices a character still holds (GLOSSARY.md), written out per rule rather than read from makeLegal. */
export function staleChoices(T: Tree, d: GameData, c: Character): string[] {
  const out: string[] = [];
  if (
    c.calling !== 'spirit' &&
    (c.spiritPicks.length || c.spiritTurning || c.spiritMix || c.spiritTaste || c.spiritTasteSide)
  )
    out.push('Spirit choices off a Spirit');
  if (c.elementPicksFor !== null && c.elementPicksFor !== c.calling && c.elementPicks.length)
    out.push('element picks made under another Calling');
  if (
    c.elementPicks.some(
      (k) =>
        !(
          c.calling === 'weaver' ? ['el1', 'el2', 'main'] : c.calling === 'master' ? ['el1'] : []
        ).includes(k),
    )
  )
    out.push('element picks the Calling does not ask');
  if (c.spiritTasteSide && c.spiritTurning !== 'twilight') out.push('taste side off Twilight');
  if (c.calling !== 'weaver' && (c.weaverDeepening.length || c.weaverBinding))
    out.push('Weaver choices off a Weaver');
  if (c.calling !== 'master' && (c.subElement || c.riteSubElement || c.imprint))
    out.push('Master choices off a Master');
  // The Calling options below are restated from the data, not read from the Calling implementations: this is the checker.
  // A Master's sub-elements are its element's; a Spirit's Turning and Dip mix follow the lean of its first two picks
  // (an even split offers both sides, an uneven one only its own).
  const subOptions = c.calling === 'master' ? (d.calling.elements[c.el1]?.subElements ?? []) : [];
  const sub = subOptions.find((s) => s.id === c.subElement);
  if (c.subElement && !sub) out.push(`sub-element ${c.subElement}`);
  if (c.riteSubElement && c.riteSubElement !== sub?.id)
    out.push(`Rite ${c.riteSubElement} is not for the sub-element`);
  if (sub && c.imprint && !sub.imprints.some((i) => i.id === c.imprint))
    out.push(`Imprint ${c.imprint}`);
  const first = c.spiritPicks.slice(0, 2);
  const lightPicks = first.filter((p) => p === 'light').length;
  const turnings: string[] =
    first.length < 2
      ? []
      : lightPicks === 1
        ? ['dawn', 'dusk', 'twilight']
        : lightPicks === 2
          ? ['dawn']
          : ['dusk'];
  const mixSide = lightPicks === 2 ? 'light' : 'dark';
  const mixes =
    first.length < 2 ? [] : d.spirit.dip.filter((m) => lightPicks === 1 || m.side === mixSide);
  if (c.spiritTurning && !turnings.includes(c.spiritTurning))
    out.push(`Turning ${c.spiritTurning}`);
  if (c.spiritMix && !mixes.some((m) => m.id === c.spiritMix)) out.push(`Dip mix ${c.spiritMix}`);
  // Deepening: pick 1 from el1, pick 2 from el2, pick 3 from either, each a known id taken once.
  c.weaverDeepening.forEach((id, i) => {
    const el = id.split('-')[0];
    const ownElement =
      i === 0 ? el === c.el1 : i === 1 ? el === c.el2 : i === 2 && (el === c.el1 || el === c.el2);
    const known = d.weaver.deepening.features.some((f) => f.id === id);
    if (!known || !ownElement || c.weaverDeepening.indexOf(id) !== i) out.push(`Deepening ${id}`);
  });
  if (c.resistanceType && !resistanceOptions(c, d).includes(c.resistanceType))
    out.push(`Resistance ${c.resistanceType}`);
  // The Calling's elements, restated from the rules rather than read from the Calling interface.
  const primary: string[] =
    c.calling === 'master' ? [c.el1] : c.calling === 'weaver' ? [c.el1, c.el2] : ['light', 'dark'];
  if (c.immunityElement && !primary.includes(c.immunityElement))
    out.push(`immunity ${c.immunityElement}`);
  // Level gates, read from the Calling tables: nothing is held above the level that grants it.
  const L = c.level,
    S = d.spirit.levels,
    W = d.weaver.levels,
    M = d.calling.levels;
  if (c.spiritPicks.length > d.spirit.picks.filter((p) => p.level <= L).length)
    out.push(`${c.spiritPicks.length} Spirit picks at level ${L}`);
  if (c.spiritMix && L < S.deepening) out.push(`Dip mix at level ${L}`);
  if (c.spiritTurning && L < S.turning) out.push(`Turning at level ${L}`);
  if ((c.spiritTaste || c.spiritTasteSide) && L < S.apex) out.push(`second taste at level ${L}`);
  const deepening = L >= W.deepeningExtra ? 3 : L >= W.deepening ? 2 : 0;
  if (c.weaverDeepening.length > deepening)
    out.push(`${c.weaverDeepening.length} Deepening picks at level ${L}`);
  if (c.weaverBinding && L < W.binding) out.push(`Binding at level ${L}`);
  if (c.subElement && L < M.discovery) out.push(`sub-element at level ${L}`);
  if ((c.riteSubElement || c.imprint) && L < M.rite) out.push(`rite or Imprint at level ${L}`);
  if (c.resistanceType && L < RESISTANCE_LEVEL) out.push(`Resistance at level ${L}`);
  if (c.immunityElement && L < IMMUNITY_LEVEL) out.push(`immunity at level ${L}`);
  // Race and background: every pick fits a slot the current race or background offers.
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  if (c.raceOption > 0 && c.raceOption >= (race?.abilityOptions.length ?? 0))
    out.push(`ability option ${c.raceOption}`);
  const bonus = bonusSlotsOf(race?.abilityOptions[c.raceOption]);
  // Positional picks: a slot is null (not picked yet) or a pick its slot offers; a gap cannot be saved.
  const slotProblems = (label: string, picks: (string | null)[], slots: string[][]) => {
    for (let i = 0; i < picks.length; i++) {
      const p = picks[i];
      if (p === undefined) out.push(`${label} ${i}: gap`);
      else if (p !== null && !slots[i]?.includes(p)) out.push(`${label} ${i}: ${p}`);
    }
  };
  slotProblems('race bonus', c.racePicks, bonus);
  for (const [label, picks, slots] of [
    ['race skill', c.raceSkills, raceSkillSlots(race)],
    ['background skill', c.backgroundSkills, backgroundSkillSlots(bg)],
  ] as const) {
    if (picks.length > slots.picks) out.push(`${picks.length} ${label}s for ${slots.picks}`);
    for (const s of picks) if (slots.from && !slots.from.includes(s)) out.push(`${label} ${s}`);
  }
  if (c.raceFeats.length > (race?.featCount ?? 0)) out.push(`${c.raceFeats.length} race feats`);
  slotProblems(
    'language',
    c.languages,
    languageSlots(race, bg).map((s) => s.from),
  );
  slotProblems(
    'background tool',
    c.backgroundTools,
    toolSlots(bg).map((s) => s.from),
  );
  if (c.extraSkills.length > duplicateCount(race, bg))
    out.push(`${c.extraSkills.length} replacement skills`);
  const cs = classSkillOptions(c, d.cls, ownedBeforeClass(c, race, bg));
  if (c.classSkills.length > d.cls.skillPicks) out.push(`${c.classSkills.length} class skills`);
  for (const s of c.classSkills) if (!cs.options.includes(s)) out.push(`class skill ${s}`);
  if (c.saveChoice && !saveChoiceOptions(c, d.cls).includes(c.saveChoice))
    out.push(`second save ${c.saveChoice}`);
  // Chakra node picks, restated from the rules: a pick needs its taken node; Student a skill; Tool Mastery a proficiency.
  const student = c.nodePicks[STUDENT_NODE],
    mastery = c.nodePicks[TOOL_MASTERY_NODE];
  const skillsOwned = allSkills(c, race, bg);
  if (Object.keys(c.nodePicks).some((k) => k !== STUDENT_NODE && k !== TOOL_MASTERY_NODE))
    out.push('pick for a node that asks none');
  if (student !== undefined && !(c.taken.includes(STUDENT_NODE) && SKILL_BY_ID.has(student)))
    out.push(`Student of the Elements pick ${student}`);
  if (
    mastery !== undefined &&
    !(
      c.taken.includes(TOOL_MASTERY_NODE) &&
      (skillsOwned.has(mastery) ||
        [...fixedTools(bg), ...c.backgroundTools].some((t) => t === mastery))
    )
  )
    out.push(`Tool Mastery pick ${mastery}`);
  const { dropped } = revalidate(T, treeStateOf(c));
  if (dropped.length) out.push(`tree nodes ${dropped.join(', ')}`);
  return out;
}

/** Levels the invariant lowers each sample to: just below each Calling gate (3, 6, 7, 10, 14, 15, 18). */
const GATE_LEVELS = [1, 2, 5, 6, 9, 13, 14, 17];

/**
 * Legal-character checks: from each sample, switching to every Calling and every pair of elements (at its own level and
 * lowered to each gate level), and to every race and every background, then making the result legal leaves no stale
 * choice; making it legal again changes nothing.
 */
export function checkLegalInvariants(T: Tree, d: GameData, samples: Character[]): string[] {
  const problems: string[] = [];
  const check = (at: string, switched: Character) => {
    const once = makeLegal(switched, T, d);
    const stale = staleChoices(T, d, once.character);
    if (stale.length) problems.push(`${at}: stale ${stale.join('; ')}`);
    const twice = makeLegal(once.character, T, d);
    if (
      JSON.stringify(twice.character) !== JSON.stringify(once.character) ||
      twice.cleared.nodes.length ||
      twice.cleared.choices.length
    )
      problems.push(`${at}: not idempotent`);
    // What the store keeps must survive the autosave: a gap in a positional pick once made the save unreadable.
    const json = JSON.stringify(once.character);
    if (JSON.stringify(loadCharacter(JSON.parse(json))) !== json)
      problems.push(`${at}: does not survive a save and load`);
  };
  for (const [n, sample] of samples.entries()) {
    for (const level of [sample.level, ...GATE_LEVELS.filter((l) => l < sample.level)])
      for (const calling of CALLINGS)
        for (const el1 of ELEMENTS)
          for (const el2 of ELEMENTS)
            check(`sample ${n} -> level ${level} ${calling} ${el1}/${el2}`, {
              ...sample,
              level,
              calling,
              el1,
              el2,
              mainElement: el1,
            });
    for (const r of d.races) check(`sample ${n} -> race ${r.id}`, { ...sample, raceId: r.id });
    for (const b of d.backgrounds)
      check(`sample ${n} -> background ${b.id}`, { ...sample, backgroundId: b.id });
  }
  return problems;
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** Graph checks from CLAUDE.md "Invariants"; returns a list of problems (empty = healthy). */
export function checkInvariants(T: Tree): string[] {
  const problems: string[] = [];
  const count = (b: string) => T.nodes.filter((n) => n.band === b).length;
  const counts = {
    inner: count('inner'),
    outer: count('outer'),
    ring: count('ring'),
    element: count('element'),
  };
  if (counts.inner !== 30 || counts.outer !== 60 || counts.ring !== 32 || counts.element !== 72) {
    problems.push('node counts ' + JSON.stringify(counts));
  }
  for (const e of T.edges) {
    const a = T.byId.get(e.a)!,
      b = T.byId.get(e.b)!;
    const vis = dist(a, b) - markerR(a) - markerR(b);
    if (vis < 6) problems.push(`edge ${e.a} - ${e.b} visible length ${vis.toFixed(1)}`);
    if (e.kind !== 'weaver' && a.sector !== null && b.sector !== null && a.sector !== b.sector) {
      problems.push(`cross-sector edge ${e.a} - ${e.b}`);
    }
  }
  for (let s = 0; s < 8; s++) {
    const seen = new Set<string>();
    const stack = T.nodes.filter((n) => n.band === 'element' && n.sector === s);
    stack.forEach((n) => seen.add(n.id));
    while (stack.length) {
      const n = stack.pop()!;
      for (const id of n.edges) {
        const m = T.byId.get(id)!;
        if (m.band !== 'inner' && !seen.has(id)) {
          seen.add(id);
          stack.push(m);
        }
      }
    }
    if ([...seen].some((id) => T.byId.get(id)!.sector !== s))
      problems.push(`element ${ELEMENTS[s]} leaks into another sector`);
  }
  const reach = new Set(['start']),
    st = ['start'];
  while (st.length)
    for (const id of T.byId.get(st.pop()!)!.edges)
      if (!reach.has(id)) {
        reach.add(id);
        st.push(id);
      }
  if (reach.size !== T.nodes.length)
    problems.push(`${T.nodes.length - reach.size} nodes unreachable from start`);
  const ex = (r: number, role: string) =>
    T.nodes.filter((n) => n.ring === r && n.role === role).length;
  if (
    ex(3, 'entrance') !== 8 ||
    ex(6, 'exit') !== 8 ||
    T.edges.filter((e) => e.kind === 'weaver').length !== 16
  ) {
    problems.push('diamond / weaver counts');
  }
  return problems;
}
