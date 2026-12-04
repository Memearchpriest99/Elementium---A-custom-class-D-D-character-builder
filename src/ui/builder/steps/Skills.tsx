import { useId, type ReactNode } from 'react';
import { lookup } from '../../../core/character/derived';
import {
  classSkillOptions,
  backgroundSkillSlots,
  duplicateCount,
  ownedBeforeClass,
  raceSkillSlots,
  saveChoiceOptions,
} from '../../../core/character/proficiencies';
import {
  proficiencySources,
  type AutoProficiency,
} from '../../../core/character/proficiencySources';
import { ABILITY_NAME, SKILL_BY_ID } from '../../../core/character/skills';
import { languageSlots } from '../../../core/character/languages';
import { openNodeChoices } from '../../../core/character/nodeChoices';
import { toolSlots } from '../../../core/character/tools';
import { LanguageRow } from '../LanguageRow';
import { BackgroundSkillPicks, NodePickRow, RaceSkillPicks, ToolRow } from '../ChoicePickers';
import { type Ability } from '../../../data/schemas';
import { Field, Select, SkillPicker, type P } from '../fields';
import { Help } from '../../Help';
import './Skills.css';

const pickedLabel = (need: number, picked: number) => `Choose ${need} — ${picked} picked`;

/** A category block: a sub-title, an optional counter in the header, and content under a dividing line. */
function ProfSection({
  id,
  title,
  counter,
  children,
}: {
  id: string;
  title: string;
  counter?: { need: number; picked: number };
  children: ReactNode;
}) {
  return (
    <section className="prof-section scroll-frame scroll-frame--wide" aria-labelledby={id}>
      <header className="prof-head">
        <h3 id={id}>{title}</h3>
        {counter && <span className="prof-count">{pickedLabel(counter.need, counter.picked)}</span>}
      </header>
      {children}
    </section>
  );
}

/** An automatic proficiency: greyed and locked, with an asterisk whose popup names the source. */
function LockedItem({ item }: { item: AutoProficiency }) {
  const tipId = useId();
  const text = `${item.name} — from ${item.sources.join(' and ')}`;
  return (
    <li className="prof-locked">
      <svg className="prof-lock" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <rect x="3" y="7" width="10" height="7" rx="1.5" />
        <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="prof-name">{item.name}</span>
      <span className="prof-star-wrap">
        <button
          type="button"
          className="prof-star"
          aria-label={`Source of ${item.name}`}
          aria-describedby={tipId}
        >
          *
        </button>
        <span role="tooltip" id={tipId} className="prof-tip">
          {text}
        </span>
      </span>
    </li>
  );
}

function LockedList({ items, empty = 'None' }: { items: AutoProficiency[]; empty?: string }) {
  if (!items.length) return <p className="muted prof-empty">{empty}</p>;
  return (
    <ul className="prof-list">
      {items.map((p) => (
        <LockedItem key={p.id} item={p} />
      ))}
    </ul>
  );
}

export function SkillsStep({ c, set, d }: P) {
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  const owned = ownedBeforeClass(c, race, bg);
  const { options, keyed, keyedRequired, anyPicks } = classSkillOptions(c, d.cls, owned);
  // once the free picks are used up, the remaining picks must come from the keyed skills
  const freeChosen = c.classSkills.filter((s) => !keyed.includes(s)).length;
  const lockedToKeyed =
    freeChosen >= anyPicks
      ? options.filter((s) => !keyed.includes(s) && !c.classSkills.includes(s))
      : [];
  const dupes = duplicateCount(race, bg);
  const auto = proficiencySources(c, d);
  const saveOptions = saveChoiceOptions(c, d.cls);

  return (
    <div className="prof-step">
      <ProfSection
        id="prof-saves"
        title="Saving throws"
        counter={saveOptions.length ? { need: 1, picked: c.saveChoice ? 1 : 0 } : undefined}
      >
        <LockedList items={auto.saves} />
        {saveOptions.length > 0 && (
          <Field label="Second saving throw">
            <Select<Ability>
              value={c.saveChoice ?? ''}
              placeholder="Choose one…"
              onChange={(v) => set((x) => ({ ...x, saveChoice: v }))}
              options={saveOptions.map((a) => ({ value: a, label: ABILITY_NAME[a] }))}
            />
          </Field>
        )}
      </ProfSection>

      <ProfSection
        id="prof-skills"
        title="Skills"
        counter={{ need: d.cls.skillPicks, picked: c.classSkills.length }}
      >
        <LockedList items={auto.skills} />
        {(raceSkillSlots(race).picks > 0 || backgroundSkillSlots(bg).picks > 0) && (
          <div className="prof-group">
            <h4 className="prof-subhead">Race and background picks</h4>
            <RaceSkillPicks c={c} set={set} d={d} />
            <BackgroundSkillPicks c={c} set={set} d={d} />
          </div>
        )}
        <div className="prof-group">
          <p className="note">
            {anyPicks > 0
              ? `Pick ${keyedRequired} from your elements' skills and ${anyPicks} of any skill.`
              : 'Pick from the skills of your elemental attributes.'}{' '}
            {anyPicks > 0 && (
              <Help>
                Your elements have{' '}
                {keyedRequired === 0
                  ? 'no skills'
                  : keyedRequired === 1
                    ? 'only one skill'
                    : 'few skills'}{' '}
                available ({keyed.map((s) => SKILL_BY_ID.get(s)?.name).join(', ') || 'none'}), so{' '}
                {anyPicks === 1 ? 'one pick is' : 'the picks are'} unrestricted.
              </Help>
            )}
          </p>
          <SkillPicker
            count={d.cls.skillPicks}
            from={options}
            value={c.classSkills}
            blocked={[...owned, ...lockedToKeyed]}
            onChange={(v) => set((x) => ({ ...x, classSkills: v }))}
          />
        </div>
        {dupes > 0 && (
          <div className="prof-group">
            <h4 className="prof-subhead">
              Replacement skills
              <span className="prof-count">{pickedLabel(dupes, c.extraSkills.length)}</span>
            </h4>
            <p className="note">Race and background both grant the same skill.</p>
            <SkillPicker
              count={dupes}
              from={null}
              value={c.extraSkills}
              blocked={[...owned, ...c.classSkills]}
              onChange={(v) => set((x) => ({ ...x, extraSkills: v }))}
            />
          </div>
        )}
      </ProfSection>

      {openNodeChoices(c).length > 0 && (
        <ProfSection id="prof-nodes" title="Chakra node picks">
          <p className="note">Chosen on the Chakra page too: changing one here changes it there.</p>
          <NodePickRow c={c} set={set} d={d} />
        </ProfSection>
      )}

      <LanguagesSection c={c} set={set} d={d} auto={auto.languages} />

      <ProfSection id="prof-armor" title="Armor">
        <LockedList items={auto.armor} />
      </ProfSection>

      <ProfSection id="prof-weapons" title="Weapons">
        <LockedList items={auto.weapons} />
      </ProfSection>

      <ProfSection id="prof-tools" title="Tools">
        <LockedList items={auto.tools} />
        {toolSlots(bg).length > 0 && <ToolRow c={c} set={set} d={d} showFixed={false} />}
      </ProfSection>
    </div>
  );
}

/** Languages: the granted ones (locked) and a picker for each choice the race and background give. */
function LanguagesSection({ c, set, d, auto }: Omit<P, 'sources'> & { auto: AutoProficiency[] }) {
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  const slots = languageSlots(race, bg);
  const picked = slots.filter((_, i) => !!c.languages[i]).length;
  return (
    <ProfSection
      id="prof-languages"
      title="Languages"
      counter={slots.length ? { need: slots.length, picked } : undefined}
    >
      <LockedList items={auto} empty="None granted" />
      {race?.languages.assumed && (
        <p className="note">
          This race lists no languages in the data, so Common plus one language of your choice is
          assumed.
        </p>
      )}
      {!race && !bg && <p className="muted">Choose a race and background to see your languages.</p>}
      {(['race', 'background'] as const).map(
        (source) =>
          slots.some((s) => s.source === source) && (
            <div key={source} className="prof-group">
              <h4 className="prof-subhead">{source === 'race' ? 'Race' : 'Background'}</h4>
              <LanguageRow c={c} set={set} d={d} source={source} showFixed={false} />
            </div>
          ),
      )}
    </ProfSection>
  );
}
