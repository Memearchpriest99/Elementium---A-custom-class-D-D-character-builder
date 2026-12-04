import { describe, expect, it } from 'vitest';
import { loadGameData } from '../../data';
import { buildTree } from '../buildTree';
import { staleChoices } from '../invariants';
import { whyNot } from '../rules';
import { loadCharacter, newCharacter, treeStateOf } from './character';
import { computeDerived } from './derived';
import { makeLegal } from './legal';
import { nodeChoiceOptions, nodePickSummaries } from './nodeChoices';
import { STUDENT_NODE, TOOL_MASTERY_NODE } from './skills';
import { proficiencySources } from './proficiencySources';
import { unfilledSections, validateCharacter } from './validate';
import { completeCharacter } from '../../testing/fixtures';

const D = loadGameData();
const T = buildTree();
/** A legal level-20 Spirit with both choice nodes taken, found by taking nodes the rules allow, the needed ones first. */
function fullCharacter() {
  let c = makeLegal(completeCharacter({ calling: 'spirit', level: 20 }), T, D).character;
  const wanted = (id: string) => (id.includes('light-utility') || id === STUDENT_NODE ? 0 : 1);
  for (let guard = 0; guard < 80; guard++) {
    if (c.taken.includes(STUDENT_NODE) && c.taken.includes(TOOL_MASTERY_NODE)) break;
    const next = [...T.byId.values()]
      .filter((n) => !c.taken.includes(n.id) && !whyNot(T, treeStateOf(c), n, c.taken))
      .sort((a, b) => wanted(a.id) - wanted(b.id))[0];
    if (!next) break;
    c = { ...c, taken: [...c.taken, next.id] };
  }
  return c;
}
const full = fullCharacter();
const base = () => full;

describe('node picks', () => {
  it('the fixture holds both nodes', () => {
    expect(full.taken).toContain(STUDENT_NODE);
    expect(full.taken).toContain(TOOL_MASTERY_NODE);
  });
  it('are saved and loaded', () => {
    const c = newCharacter({
      taken: ['start', STUDENT_NODE],
      nodePicks: { [STUDENT_NODE]: 'stealth' },
    });
    expect(loadCharacter(JSON.parse(JSON.stringify(c)))?.nodePicks).toEqual({
      [STUDENT_NODE]: 'stealth',
    });
    expect(loadCharacter({ ...c, nodePicks: undefined })?.nodePicks).toEqual({});
  });
  it('clear when the node is removed', () => {
    const c = {
      ...base(),
      taken: full.taken.filter((id) => id !== STUDENT_NODE),
      nodePicks: { [STUDENT_NODE]: 'stealth' },
    };
    expect(staleChoices(T, D, c).length).toBeGreaterThan(0);
    const r = makeLegal(c, T, D);
    expect(r.character.nodePicks).toEqual({});
    expect(staleChoices(T, D, r.character)).toEqual([]);
  });
  it('Tool Mastery clears when the proficiency is gone', () => {
    const skill = nodeChoiceOptions({ ...base(), taken: full.taken }, D, TOOL_MASTERY_NODE).find(
      (o) => o.kind === 'skill',
    )!;
    const c = {
      ...base(),
      taken: full.taken,
      nodePicks: { [TOOL_MASTERY_NODE]: skill.id },
    };
    expect(makeLegal(c, T, D).character.nodePicks[TOOL_MASTERY_NODE]).toBe(skill.id);
    const gone = {
      ...c,
      classSkills: [],
      raceSkills: [],
      backgroundSkills: [],
      extraSkills: [],
      backgroundId: null,
      raceId: null,
    };
    expect(staleChoices(T, D, gone).some((s) => s.startsWith('Tool Mastery'))).toBe(true);
    expect(makeLegal(gone, T, D).character.nodePicks).toEqual({});
  });
  it('an unmade pick is an unfilled Chakra section', () => {
    const c = base();
    const open = validateCharacter(c, D).filter((i) => i.message.startsWith('Student'));
    expect(open).toHaveLength(1);
    expect(unfilledSections(open)).toEqual(['tree']);
    const done = {
      ...c,
      nodePicks: { [STUDENT_NODE]: nodeChoiceOptions(c, D, STUDENT_NODE)[0]!.id },
    };
    expect(validateCharacter(done, D).filter((i) => i.message.startsWith('Student'))).toEqual([]);
  });
  it('feed derived proficiencies, sources and the doubled bonus', () => {
    const c0 = base();
    const skill = nodeChoiceOptions(c0, D, STUDENT_NODE)[0]!.id;
    const c = { ...c0, nodePicks: { [STUDENT_NODE]: skill, [TOOL_MASTERY_NODE]: skill } };
    expect(makeLegal(c, T, D).character.nodePicks).toEqual(c.nodePicks);
    const d = computeDerived(c, D);
    expect(d.skills[skill]!.prof).toBe(true);
    const plain = computeDerived({ ...c, nodePicks: { [STUDENT_NODE]: skill } }, D);
    expect(d.skills[skill]!.bonus - plain.skills[skill]!.bonus).toBe(d.prof);
    expect(d.mastery?.bonus).toBe(d.skills[skill]!.bonus);
    expect(proficiencySources(c, D).skills.find((p) => p.id === skill)?.sources).toEqual([
      'Student of the Elements',
      'Tool Mastery',
    ]);
  });
});

describe('node pick summaries (character page and PDF)', () => {
  it('lists each taken choice node, with the pick named and the doubling shown', () => {
    const c0 = base();
    expect(nodePickSummaries(c0, D).map((s) => s.pick)).toEqual([null, null]);
    const skill = nodeChoiceOptions(c0, D, STUDENT_NODE)[0]!.id;
    const c = { ...c0, nodePicks: { [STUDENT_NODE]: skill, [TOOL_MASTERY_NODE]: skill } };
    const d = computeDerived(c, D);
    const [student, mastery] = nodePickSummaries(c, D);
    expect(student!.text).toBe(`Student of the Elements: ${student!.pickName} (skill proficiency)`);
    expect(mastery!.doubled).toBe(true);
    expect(mastery!.text).toBe(
      `Tool Mastery: ${mastery!.pickName}, proficiency doubled (${d.mastery!.bonus >= 0 ? '+' : ''}${d.mastery!.bonus})`,
    );
  });
  it('shows the doubled tool bonus for a Tool Mastery pick that is a tool', () => {
    const c0 = { ...base(), backgroundTools: ["thieves' tools"] };
    const tool = nodeChoiceOptions(c0, D, TOOL_MASTERY_NODE).find((o) => o.kind === 'tool');
    expect(tool).toBeDefined();
    const c = { ...c0, nodePicks: { [TOOL_MASTERY_NODE]: tool!.id } };
    const d = computeDerived(c, D);
    expect(d.mastery).toEqual({ id: tool!.id, name: tool!.id, kind: 'tool', bonus: d.prof * 2 });
    const [summary] = nodePickSummaries(c, D).filter((s) => s.nodeId === TOOL_MASTERY_NODE);
    expect(summary!.doubled).toBe(true);
    expect(summary!.text).toBe(`Tool Mastery: ${tool!.name}, proficiency doubled (+${d.prof * 2})`);
  });
  it('lists nothing when neither node is taken', () => {
    expect(nodePickSummaries(newCharacter({}), D)).toEqual([]);
  });
});
