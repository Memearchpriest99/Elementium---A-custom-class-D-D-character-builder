import { lookup } from '../../core/character/derived';
import { backgroundSkillSlots, raceSkillSlots } from '../../core/character/proficiencies';
import { fixedTools, toolSlots } from '../../core/character/tools';
import { withSlots } from '../../core/character/feats';
import {
  NODE_PICK_PLACEHOLDER,
  nodeChoiceOptions,
  nodeOptionLabel,
  nodePickLabel,
  openNodeChoices,
  withNodePick,
  type NodeChoiceDef,
} from '../../core/character/nodeChoices';
import { Dropdown } from '../Dropdown';
import { Field, SkillDropdowns, type P } from './fields';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The race and background choices that also appear on the Proficiencies step. Each reads and writes the same
 * Character field wherever it is mounted, so the pages can never disagree.
 */
export function RaceSkillPicks({ c, set, d }: Omit<P, 'sources'>) {
  const slots = raceSkillSlots(lookup.race(d, c.raceId));
  if (slots.picks <= 0) return null;
  return (
    <Field label={`Racial skills (${slots.picks})`}>
      <SkillDropdowns
        count={slots.picks}
        from={slots.from}
        value={c.raceSkills}
        blocked={[...c.backgroundSkills, ...c.classSkills, ...c.extraSkills, ...slots.fixed]}
        onChange={(v) => set((x) => ({ ...x, raceSkills: v }))}
      />
    </Field>
  );
}

export function BackgroundSkillPicks({ c, set, d }: Omit<P, 'sources'>) {
  const slots = backgroundSkillSlots(lookup.background(d, c.backgroundId));
  if (slots.picks <= 0) return null;
  return (
    <Field label={`Choose ${slots.picks} more skill${slots.picks > 1 ? 's' : ''}`}>
      <SkillDropdowns
        count={slots.picks}
        from={slots.from}
        value={c.backgroundSkills}
        blocked={[
          ...slots.fixed,
          ...raceSkillSlots(lookup.race(d, c.raceId)).fixed,
          ...c.raceSkills,
          ...c.classSkills,
          ...c.extraSkills,
        ]}
        onChange={(v) => set((x) => ({ ...x, backgroundSkills: v }))}
      />
    </Field>
  );
}

/**
 * The Chakra node picks (Student of the Elements, Tool Mastery), each named by its node. Reads and writes
 * `Character.nodePicks`, the same field the Chakra page edits, so the pages cannot disagree.
 */
export function NodePickRow({ c, set, d }: Omit<P, 'sources'>) {
  const nodes = openNodeChoices(c);
  if (!nodes.length) return null;
  return (
    <div className="language-row">
      {nodes.map((n) => (
        <NodePickField key={n.nodeId} node={n} c={c} set={set} d={d} />
      ))}
    </div>
  );
}

/** One node's picker, the same on the Chakra page and the Proficiencies step: shared label, placeholder and "(tool)" suffix. */
export function NodePickField({ node, c, set, d }: Omit<P, 'sources'> & { node: NodeChoiceDef }) {
  return (
    <Field label={nodePickLabel(node)}>
      <Dropdown
        value={c.nodePicks[node.nodeId] ?? ''}
        placeholder={NODE_PICK_PLACEHOLDER}
        options={nodeChoiceOptions(c, d, node.nodeId).map((o) => ({
          value: o.id,
          label: nodeOptionLabel(o),
        }))}
        onChange={(v) => set((x) => withNodePick(x, node.nodeId, v))}
      />
    </Field>
  );
}

/** The background's tools side by side: the granted ones locked (unless `showFixed` is off), then a dropdown per choice. */
export function ToolRow({
  c,
  set,
  d,
  showFixed = true,
}: Omit<P, 'sources'> & { showFixed?: boolean }) {
  const bg = lookup.background(d, c.backgroundId);
  const slots = toolSlots(bg);
  return (
    <div className="language-row">
      {showFixed &&
        fixedTools(bg).map((t) => (
          <Field key={t} label="Granted">
            <Dropdown
              value={t}
              locked
              options={[{ value: t, label: cap(t) }]}
              onChange={() => {}}
            />
          </Field>
        ))}
      {slots.map((slot, i) => (
        <Field key={i} label={`Choose ${slot.label}`}>
          <Dropdown
            value={c.backgroundTools[i] ?? ''}
            placeholder="Choose a tool…"
            options={slot.from.map((t) => ({
              value: t,
              label: cap(t),
              disabled: c.backgroundTools.some((p, j) => j !== i && p === t),
            }))}
            onChange={(v) =>
              set((x) => ({ ...x, backgroundTools: withSlots(x.backgroundTools, i, [v]) }))
            }
          />
        </Field>
      ))}
    </div>
  );
}
