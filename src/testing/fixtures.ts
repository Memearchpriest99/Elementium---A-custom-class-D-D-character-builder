// Test-only helpers: a complete character and a DOM mount for the React tests.
import { act, createElement, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { newCharacter, treeStateOf, type Character } from '../core/character/character';
import { STUDENT_NODE, TOOL_MASTERY_NODE } from '../core/character/skills';
import { whyNot } from '../core/rules';
import { lookup } from '../core/character/derived';
import { optionBlocked, pickCategory, weaponChoices } from '../core/character/equipment';
import {
  classSkillOptions,
  ownedBeforeClass,
  saveChoiceOptions,
} from '../core/character/proficiencies';
import { languageSlots } from '../core/character/languages';
import { makeLegal } from '../core/character/legal';
import { buildTree } from '../core/buildTree';
import { validateCharacter } from '../core/character/validate';
import { loadGameData } from '../data';

export const D = loadGameData();

/** A level-1 Master with every choice made (no issues from validateCharacter). */
export function completeCharacter(over: Partial<Character> = {}): Character {
  let c = newCharacter({
    name: 'Aria',
    level: 1,
    calling: 'master',
    el1: 'fire',
    mainElement: 'fire',
    elementPicks: ['el1', 'el2', 'main'],
    raceId: 'dwarf-hill--phb',
    backgroundId: 'acolyte--phb',
    baseScores: { str: 15, dex: 8, con: 15, int: 8, wis: 15, cha: 8 },
    ...over,
  });
  const race = lookup.race(D, c.raceId),
    bg = lookup.background(D, c.backgroundId);
  const skills = classSkillOptions(c, D.cls, ownedBeforeClass(c, race, bg));
  c = { ...c, classSkills: skills.options.slice(0, D.cls.skillPicks) };
  c = { ...c, saveChoice: saveChoiceOptions(c, D.cls)[0] ?? null };
  const fixed = new Set([...(race?.languages.fixed ?? []), ...(bg?.languages.fixed ?? [])]);
  const languages: (string | null)[] = [];
  for (const s of languageSlots(race, bg)) {
    const l = s.from.find((x) => !fixed.has(x) && !languages.includes(x)) ?? null;
    languages.push(l);
  }
  c = { ...c, languages };
  const equipment: number[] = [];
  const weaponPicks: Record<string, string> = {};
  D.cls.equipment.forEach((g, i) => {
    const j = g.options.findIndex((_, k) => !optionBlocked(c, D, g, k));
    equipment[i] = Math.max(0, j);
    const cat = pickCategory(g, equipment[i]!);
    const w = cat ? weaponChoices(c, D, cat)[0] : undefined;
    if (w) weaponPicks[String(i)] = w.id;
  });
  c = { ...c, equipment, weaponPicks };
  return makeLegal(c, buildTree(), D).character;
}

/** A legal level-20 Spirit that has taken both Chakra choice nodes (Student of the Elements, Tool Mastery), no pick made yet. */
export function characterWithChoiceNodes(): Character {
  const tree = buildTree();
  let c = makeLegal(completeCharacter({ calling: 'spirit', level: 20 }), tree, D).character;
  const wanted = (id: string) => (id.includes('light-utility') || id === STUDENT_NODE ? 0 : 1);
  for (let guard = 0; guard < 80; guard++) {
    if (c.taken.includes(STUDENT_NODE) && c.taken.includes(TOOL_MASTERY_NODE)) break;
    const next = [...tree.byId.values()]
      .filter((n) => !c.taken.includes(n.id) && !whyNot(tree, treeStateOf(c), n, c.taken))
      .sort((a, b) => wanted(a.id) - wanted(b.id))[0];
    if (!next) break;
    c = { ...c, taken: [...c.taken, next.id] };
  }
  return c;
}

export const hasNoIssues = (c: Character) => validateCharacter(c, D).length === 0;

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];
/** Renders `node` into the document and returns its host element. */
export function mountNode(node: ReactElement): HTMLElement {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(node));
  return host;
}
export { createElement };
/** Call from afterEach. */
export function unmountAll(): void {
  act(() => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = '';
}
export const byText = (host: ParentNode, sel: string, text: string) =>
  [...host.querySelectorAll<HTMLElement>(sel)].find((e) => e.textContent?.trim() === text);
export const click = (el: Element | undefined | null) => {
  if (!el) throw new Error('element not found');
  act(() => {
    (el as HTMLElement).click();
  });
};
