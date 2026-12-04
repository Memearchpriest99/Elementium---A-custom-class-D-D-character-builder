import { useRef, useState, type CSSProperties } from 'react';
import { useBodyScrollTop } from '../useBodyScrollTop';
import { CALLING_COLOR } from '../../keywords';
import { BASE_ELEMENTS, EL_NAME, CALLINGS, isWeaverPair, type Element } from '../../../core/config';
import type { Character } from '../../../core/character/character';
import { implementationFor } from '../../../core/character/calling';
import { type GameData } from '../../../core/character/derived';
import {
  EXPERT_BENDER_LEVEL,
  IMMUNITY_LEVEL,
  RESISTANCE_LEVEL,
  advancedBendsUnlocked,
  boltsPerAction,
  callingEntries,
  immunitiesOf,
  immunityUnlocked,
  resistanceOf,
  resistancesOf,
  resistanceOptions,
  resistanceUnlocked,
} from '../../../core/character/features';
import { setWeaverDeepening, weaverStep } from '../../../core/character/callingWeaver';
import { masterStep } from '../../../core/character/callingMaster';
import { capitalise } from '../../../core/character/callingText';
import { CALLING_BLURB } from '../../../core/character/callingBlurb';
import { setSpiritPick, spiritStep, type SpiritSide } from '../../../core/character/callingSpirit';
import { ABILITY_NAME } from '../../../core/character/skills';
import { classRuleId } from '../../../data/rulesText';
import { A, Field, Select, Text, type P } from '../fields';
import { ElementChoice } from '../ElementChoice';
import { Section } from '../Section';
import { BlurbText } from './calling/Glossary';
import { Keywords } from '../../keywords';
import './Calling.css';

type SubPage = 'calling' | 'element' | 'choices';
interface PageDef {
  ids: SubPage[];
  title: string;
}
/** Below level 3 there is little to choose, so the Element and Choices sub-pages share one page. */
const MERGE_BELOW_LEVEL = 3;
export const callingPages = (level: number): PageDef[] =>
  level < MERGE_BELOW_LEVEL
    ? [
        { ids: ['calling'], title: 'Calling' },
        { ids: ['element', 'choices'], title: 'Element and choices' },
      ]
    : [
        { ids: ['calling'], title: 'Calling' },
        { ids: ['element'], title: 'Element' },
        { ids: ['choices'], title: 'Calling choices' },
      ];

/**
 * The Calling step, in three sub-pages with its own Back / Continue (the global Next stays on the step's validation).
 * All pages stay mounted and only the others are hidden, so the pickers keep their state between pages.
 */
export function Affinity({ c, set, d }: P) {
  const [page, setPage] = useState(0);
  const PAGES = callingPages(c.level);
  const idx = Math.min(page, PAGES.length - 1);
  const cur = PAGES[idx]!.ids;
  const root = useRef<HTMLDivElement>(null);
  useBodyScrollTop(root, idx);
  return (
    <div className="calling-step" ref={root}>
      <div className="calling-pager">
        <span className="calling-pager-count">{`${idx + 1} of ${PAGES.length}`}</span>
        <b>{PAGES[idx]!.title}</b>
      </div>
      <CallingPage c={c} set={set} hidden={!cur.includes('calling')} />
      <ElementPage c={c} d={d} set={set} hidden={!cur.includes('element')} />
      <ChoicesPage c={c} d={d} set={set} hidden={!cur.includes('choices')} />
      <div className="calling-pager-nav">
        <button type="button" onClick={() => setPage(idx - 1)} disabled={idx === 0}>
          Back
        </button>
        {idx < PAGES.length - 1 && (
          <button type="button" onClick={() => setPage(idx + 1)}>
            Continue
          </button>
        )}
      </div>
    </div>
  );
}

/** Sub-page 1: the Calling, with its one-paragraph gameplay blurb. Hover and focus only brighten a tile; a click changes the text. */
function CallingPage({ c, set, hidden }: Pick<P, 'c' | 'set'> & { hidden: boolean }) {
  const shown = c.calling;
  return (
    <section className="calling-page" hidden={hidden} aria-label="Calling">
      <div className="calling-tiles" role="group" aria-label="Elemental Calling">
        {CALLINGS.map((k) => (
          <button
            key={k}
            type="button"
            className={`calling-tile${c.calling === k ? ' picked' : ''}`}
            aria-pressed={c.calling === k}
            data-calling={k}
            style={{ '--tile-color': CALLING_COLOR[k] } as CSSProperties}
            onClick={() => set((x) => ({ ...x, calling: k }))}
          >
            <span className={k === 'spirit' ? 'spirit-shimmer' : undefined}>
              {implementationFor(k).name}
            </span>
          </button>
        ))}
      </div>
      <div className="calling-stage">
        <BlurbText text={CALLING_BLURB[shown]} calling={shown} />
      </div>
    </section>
  );
}

const pick = (x: Character, k: 'el1' | 'el2' | 'main') => ({
  elementPicks: x.elementPicks.includes(k) ? x.elementPicks : [...x.elementPicks, k],
  elementPicksFor: x.calling,
});

/** Sub-page 2: the element or elements of the Calling, the main ability and the Bending rules for them. */
function ElementPage({ c, d, set, hidden }: Pick<P, 'c' | 'd' | 'set'> & { hidden: boolean }) {
  const impl = implementationFor(c.calling);
  const pickers = impl.affinityPickers(c);
  const elements = impl.primaryElements(c);
  return (
    <section className="calling-page" hidden={hidden} aria-label="Element">
      {pickers.elementsNote !== null ? (
        <p className="muted">
          <Keywords text={pickers.elementsNote} />
        </p>
      ) : (
        <>
          <ElementChoice
            label={pickers.elements === 'pair' ? 'First element' : 'Element'}
            value={c.el1}
            onChange={(v) => v && set((x) => ({ ...x, el1: v, ...pick(x, 'el1') }))}
            options={BASE_ELEMENTS.map((e) => ({ value: e, note: A(d.cls.elementAbility[e]!) }))}
          />
          {pickers.elements === 'pair' && (
            <>
              <ElementChoice
                label="Second element"
                value={c.el2}
                onChange={(v) => v && set((x) => ({ ...x, el2: v, ...pick(x, 'el2') }))}
                options={BASE_ELEMENTS.map((e) => ({
                  value: e,
                  note: A(d.cls.elementAbility[e]!),
                  disabled: !isWeaverPair(c.el1, e),
                }))}
              />
              <p className="note">
                Opposite elements (Fire/Water, Metal/Wood, Earth/Air) cannot be paired.
              </p>
            </>
          )}
          {pickers.mainElement && (
            <ElementChoice
              label="Main element: decides your main ability modifier for class rolls and ability checks. Both elements cannot be changed once chosen."
              value={c.mainElement}
              onChange={(v) => v && set((x) => ({ ...x, mainElement: v, ...pick(x, 'main') }))}
              options={elements.map((e) => ({ value: e }))}
            />
          )}
        </>
      )}
      <p>
        Main ability: <b>{ABILITY_NAME[impl.mainAbility(c, d.cls)]}</b>
      </p>
      {d.cls.features
        .filter((f) => f.name === 'Elemental Calling')
        .map((f) => (
          <Section
            key={f.name}
            kind="elemental-calling"
            heading={f.name}
            // the screen clips the feature to this Calling's clause, so no summary of the whole feature applies
            rule={null}
            rules={implementationFor(c.calling).clause(f.text)}
          >
            <Text>{implementationFor(c.calling).clause(f.text)}</Text>
          </Section>
        ))}
      <Bending c={c} d={d} />
    </section>
  );
}

/** Sub-page 3: the Calling's own choices (Master, Spirit or Weaver), then Resistance, Immunity and Chi. */
function ChoicesPage({ c, d, set, hidden }: Pick<P, 'c' | 'd' | 'set'> & { hidden: boolean }) {
  return (
    <section className="calling-page" hidden={hidden} aria-label="Calling choices">
      <MasterCalling c={c} d={d} set={set} />
      <SpiritCalling c={c} d={d} set={set} />
      <WeaverCalling c={c} d={d} set={set} />
      {resistanceUnlocked(c) && (
        <Field label={`Elemental Resistance (level ${RESISTANCE_LEVEL}): resist which damage?`}>
          {resistanceOptions(c, d).length > 1 ? (
            <Select<string>
              value={resistanceOf(c, d) ?? ''}
              placeholder="Choose…"
              onChange={(v) => set((x) => ({ ...x, resistanceType: v }))}
              options={resistanceOptions(c, d).map((t) => ({ value: t, label: t }))}
            />
          ) : (
            <b>{resistanceOptions(c, d)[0]}</b>
          )}
        </Field>
      )}
      {immunityUnlocked(c) && (
        <Field
          label={`One with the Element (level ${IMMUNITY_LEVEL}): your resistance becomes immunity`}
        >
          <b>{immunitiesOf(c, d)[0] ?? 'choose your Elemental Resistance type'}</b>
          {resistancesOf(c, d).length > 0 && (
            <>
              {' '}
              (resistance to <b>{resistancesOf(c, d).join(', ')}</b>)
            </>
          )}
        </Field>
      )}
      {d.cls.features
        .filter((f) => f.name === 'Chi')
        .map((f) => (
          <Section
            key={f.name}
            kind="chi"
            heading={`${f.name} (level ${f.level})`}
            rule={classRuleId(f.name)}
            rules={f.text}
          >
            <Text>{f.text}</Text>
          </Section>
        ))}
    </section>
  );
}

/** Master Calling: sub-element (L3), the Practice/Communion and Imprint (L10), with every unlocked feature spelled out. */
export function MasterCalling({ c, d, set }: Pick<P, 'c' | 'd' | 'set'>) {
  const L = d.calling.levels;
  const view = masterStep(c, d);
  if (!view) return null;
  const opts = view.options;
  if (!opts.length)
    return (
      <p className="muted">{`${EL_NAME[c.el1]} Masters' sub-elements are not designed yet.`}</p>
    );
  const st = view.state;
  const sub = st?.sub;
  return (
    <fieldset className="scroll-frame scroll-frame--wide">
      <legend>{`Master Calling (level ${L.discovery}): sub-element`}</legend>
      <Field label="Sub-element">
        <Select<string>
          value={sub?.id ?? ''}
          placeholder="Choose…"
          onChange={(v) => set((x) => ({ ...x, subElement: v }))}
          options={opts.map((o) => ({
            value: o.id,
            label: `${o.name} (${o.kind === 'form' ? 'Form, Practice' : 'Aspect, Communion'})`,
          }))}
        />
      </Field>
      {sub && (
        <p className="muted">
          <Keywords text={sub.flavor} />
        </p>
      )}
      {sub && view.showRite && (
        <>
          <label className="row">
            <input
              type="checkbox"
              checked={view.riteDone}
              onChange={(e) =>
                set((x) => ({ ...x, riteSubElement: e.target.checked ? sub.id : null }))
              }
            />
            <span>{`${view.riteLabel} completed`}</span>
          </label>
          <Section
            kind="master-rite"
            heading={`${view.riteLabel} (Rite, level ${L.rite})`}
            rule={`calling:master:${c.el1}:${sub.id}:rite`}
            rules={sub.riteText}
          >
            <Text>{sub.riteText}</Text>
          </Section>
          {view.showImprint && (
            <Field label="Imprint">
              <Select<string>
                value={st?.imprint?.id ?? ''}
                placeholder="Choose…"
                onChange={(v) => set((x) => ({ ...x, imprint: v }))}
                options={view.imprints.map((i) => ({
                  value: i.id,
                  label: `${i.name} (${i.theme})`,
                }))}
              />
            </Field>
          )}
        </>
      )}
      {callingEntries(c, d).map((e) => (
        <Section
          key={e.heading}
          kind="master-calling-entry"
          heading={e.heading}
          rule={e.rule}
          rules={e.text}
        >
          <Text>{e.text}</Text>
        </Section>
      ))}
    </fieldset>
  );
}

/** Spirit Calling: a Light or Dark feature at levels 3, 7 and 14, the Dip mix, the Turning and the second taste, with every unlocked feature spelled out. */
export function SpiritCalling({ c, d, set }: Pick<P, 'c' | 'd' | 'set'>) {
  const S = d.spirit;
  const view = spiritStep(c, d);
  if (!view) return null;
  return (
    <fieldset className="scroll-frame scroll-frame--wide">
      <legend>{`Spirit Calling (level ${S.levels.aspect})`}</legend>
      <p className="muted">{`Rank: Dawn ${view.rank.light}, Dusk ${view.rank.dark}. ${view.picksNeeded} of ${S.picks.length} picks available.`}</p>
      {view.beats.map(({ index, beat, pick, enabled }) => (
        <Field key={beat.level} label={`Level ${beat.level}: ${beat.title}`}>
          <Select<string>
            value={pick ?? ''}
            placeholder="Light or Dark…"
            onChange={(v) => set((x) => setSpiritPick(x, index, (v || null) as SpiritSide | null))}
            options={[
              { value: 'light', label: `Light: ${beat.light.name}`, disabled: !enabled },
              { value: 'dark', label: `Dark: ${beat.dark.name}`, disabled: !enabled },
            ]}
          />
        </Field>
      ))}
      {view.showMix && (
        <Field label={`Level ${S.levels.deepening}: Dip mix`}>
          <Select<string>
            value={c.spiritMix ?? ''}
            placeholder="Choose…"
            onChange={(v) => set((x) => ({ ...x, spiritMix: v }))}
            options={view.mixOptions.map((m) => ({
              value: m.id,
              label: `${m.name} (${m.element[0]!.toUpperCase()}${m.element.slice(1)}, ${m.side})`,
            }))}
          />
        </Field>
      )}
      {view.showTurning && (
        <Field label={`Level ${S.levels.turning}: Turning (${S.turningIntro.split('.')[0]})`}>
          <Select<string>
            value={c.spiritTurning ?? ''}
            placeholder="Not played yet"
            onChange={(v) =>
              set((x) => ({ ...x, spiritTurning: (v || null) as Character['spiritTurning'] }))
            }
            options={view.turningOptions.map((t) => ({
              value: t,
              label: `${S.turnings[t].name}: ${S.turnings[t].prompt}`,
            }))}
          />
        </Field>
      )}
      {view.showTaste && (
        <>
          <ElementChoice
            label={`Level ${S.levels.apex}: second taste (element)`}
            value={c.spiritTaste ?? ''}
            onChange={(v) =>
              v && set((x) => ({ ...x, spiritTaste: v as Character['spiritTaste'] }))
            }
            options={(Object.keys(S.tastes) as Element[]).map((e) => ({ value: e }))}
          />
          {view.showTasteSide && (
            <ElementChoice
              label="Second taste mixes with"
              value={view.tasteSide ?? ''}
              onChange={(v) =>
                v && set((x) => ({ ...x, spiritTasteSide: v as Character['spiritTasteSide'] }))
              }
              options={[{ value: 'light' }, { value: 'dark' }]}
            />
          )}
        </>
      )}
      {callingEntries(c, d).map((e) => (
        <Section
          key={e.heading}
          kind="spirit-calling-entry"
          heading={e.heading}
          rule={e.rule}
          rules={e.text}
        >
          <Text>{e.text}</Text>
        </Section>
      ))}
    </fieldset>
  );
}

const ROLE_NAME = { off: 'offense', def: 'defense', util: 'utility' } as const;

/** Weaver Calling: the Weave rules and the pair's two mix cards (L3), Deepening picks (L7, L14), the Binding (L10) with its Body and Apex. */
export function WeaverCalling({ c, d, set }: Pick<P, 'c' | 'd' | 'set'>) {
  const W = d.weaver,
    L = W.levels;
  const step = weaverStep(c, d);
  if (!step) return null;
  // Slots are in order: a slot takes its own index only once the earlier ones are filled; clearing it clears the later ones.
  const setSlot = (slot: number, id: string) => set((x) => setWeaverDeepening(x, slot, id || null));
  return (
    <fieldset className="scroll-frame scroll-frame--wide">
      <legend>{`Weaver Calling (level ${L.weave})`}</legend>
      <Section
        kind="weaver-weave"
        heading={`${W.weave.name} (level ${L.weave})`}
        rule="calling:weaver:weave:text"
        rules={W.weave.text}
      >
        <Text>{W.weave.text}</Text>
        <Section
          kind="weaver-weave-part"
          heading={W.weave.combo.name}
          rule="calling:weaver:weave:combo"
          rules={capitalise(W.weave.combo.text)}
        >
          <Text>{capitalise(W.weave.combo.text)}</Text>
        </Section>
        <Section
          kind="weaver-weave-part"
          heading={W.weave.focus.name}
          rule="calling:weaver:weave:focus"
          rules={capitalise(W.weave.focus.text)}
        >
          <Text>{capitalise(W.weave.focus.text)}</Text>
        </Section>
      </Section>
      {step.mixes.map((m) => (
        // a mix card has one rules text per line; each line is its own section with its own summary
        <Section
          key={m.id}
          kind="weaver-mix"
          heading={`${m.name} (${capitalise(m.vessel)} > ${capitalise(m.payload)}, ${m.role})`}
          rule={null}
        >
          {(
            [
              ['Verb', m.verb, 'verb'],
              ['Bolt', m.bolt, 'bolt'],
              ['Twist, Bolt (+1 chi)', m.twistBolt, 'twistBolt'],
              ['Twist, Blast (+1 chi)', m.twistBlast, 'twistBlast'],
              ['Twist, Ward (+1 chi)', m.twistWard, 'twistWard'],
              ['Bend', m.bend, 'bend'],
            ] as const
          ).map(([label, text, field]) => (
            <Section
              key={field}
              kind="weaver-mix-line"
              heading={label}
              rule={`calling:weaver:mix:${m.id}:${field}`}
              rules={text}
            >
              <Text>{text}</Text>
            </Section>
          ))}
        </Section>
      ))}
      {step.deepening.length > 0 && (
        <fieldset className="scroll-frame scroll-frame--wide">
          <legend>{`Deepening (level ${L.deepening}${step.hasExtraDeepening ? `, ${L.deepeningExtra}` : ''})`}</legend>
          <Section
            kind="weaver-deepening-intro"
            heading="About Deepening"
            rule="calling:weaver:deepening:intro"
            rules={W.deepening.intro}
          >
            <Text>{W.deepening.intro}</Text>
          </Section>
          {step.deepening.map((slot) => (
            <Field
              key={slot.slot}
              label={
                slot.element === null
                  ? `Level ${slot.level}: one more, either element`
                  : `Level ${slot.level}: ${EL_NAME[slot.element]} feature`
              }
            >
              <Select<string>
                value={slot.chosen ?? ''}
                placeholder="Choose…"
                onChange={(v) => setSlot(slot.slot, v)}
                options={slot.options.map((f) => ({
                  value: f.id,
                  label: `${f.name} (${capitalise(f.element)}, ${ROLE_NAME[f.role]})`,
                  disabled: !slot.enabled,
                }))}
              />
            </Field>
          ))}
          {step.picked.map((f) => (
            <Section
              key={f.id}
              kind="weaver-deepening-pick"
              heading={`${f.name} (${capitalise(f.element)}, ${ROLE_NAME[f.role]})`}
              rule={`calling:weaver:deepening:${f.id}`}
              rules={capitalise(f.text)}
            >
              <Text>{capitalise(f.text)}</Text>
            </Section>
          ))}
          <Section
            kind="weaver-deepening-menu"
            heading="All Deepening options for your elements"
            rule={null}
          >
            {step.menu.map((f) => (
              <Section
                key={f.id}
                kind="weaver-deepening-option"
                heading={`${f.name} (${capitalise(f.element)}, ${ROLE_NAME[f.role]})`}
                rule={`calling:weaver:deepening:${f.id}`}
                rules={capitalise(f.text)}
              >
                <Text>{capitalise(f.text)}</Text>
              </Section>
            ))}
          </Section>
        </fieldset>
      )}
      {step.bindings.length > 0 && (
        <fieldset className="scroll-frame scroll-frame--wide">
          <legend>{`Binding (level ${L.binding})`}</legend>
          <Section
            kind="weaver-binding-intro"
            heading="About the Binding"
            rule="calling:weaver:binding:intro"
            rules={W.bindingIntro}
          >
            <Text>{W.bindingIntro}</Text>
          </Section>
          <Field label="Binding">
            <Select<string>
              value={c.weaverBinding ?? ''}
              placeholder="Choose…"
              onChange={(v) =>
                set((x) => ({ ...x, weaverBinding: (v || null) as Character['weaverBinding'] }))
              }
              options={step.bindings.map((b) => ({
                value: b.id,
                label: `${b.name}: ${b.prompt}`,
              }))}
            />
          </Field>
          {step.binding && (
            <>
              <Section
                kind="weaver-binding"
                heading={`${step.binding.feature.name} (level ${L.binding})`}
                rule={`calling:weaver:binding:${step.binding.id}:feature`}
                rules={capitalise(step.binding.feature.text)}
              >
                <Text>{capitalise(step.binding.feature.text)}</Text>
              </Section>
              {step.bodyShown && (
                <Section
                  kind="weaver-binding-body"
                  heading={`${step.binding.body.name} (Elemental Body, level ${L.body})`}
                  rule={`calling:weaver:binding:${step.binding.id}:body`}
                  rules={capitalise(step.binding.body.text)}
                >
                  <Text>{capitalise(step.binding.body.text)}</Text>
                </Section>
              )}
              {step.apexShown && (
                <Section
                  kind="weaver-binding-apex"
                  heading={`${step.binding.apex.name} (Apex, level ${L.apex})`}
                  rule={`calling:weaver:binding:${step.binding.id}:apex`}
                  rules={capitalise(step.binding.apex.text)}
                >
                  <Text>{capitalise(step.binding.apex.text)}</Text>
                </Section>
              )}
            </>
          )}
        </fieldset>
      )}
    </fieldset>
  );
}

/** Elemental Bending (level 1): shows the rules and, per element the character can use, its options. */
export function Bending({ c, d }: { c: Character; d: GameData }) {
  const b = d.cls.elementBending;
  const impl = implementationFor(c.calling);
  const usable = impl.primaryElements(c);
  const pickers = impl.affinityPickers(c);
  return (
    <Section kind="bending" heading="Elemental Bending (level 1)" rule={null}>
      <Text>{b.bend}</Text>
      <Text>{b.bolt}</Text>
      <Text>{`Bolts or Bends per Action: ${boltsPerAction(c.level)} (Bonus Action: 1).`}</Text>
      <Text>{implementationFor(c.calling).clause(b.elementChoice)}</Text>
      {usable.map((e) => {
        const el = b.elements[e];
        if (!el) return null;
        return (
          <fieldset key={e} className="scroll-frame scroll-frame--wide">
            <legend>{EL_NAME[e]}</legend>
            <p className="muted">
              Additional effect: <Keywords text={el.effect} />
            </p>
          </fieldset>
        );
      })}
      <Section kind="bending-how" heading="How bending works" rule={null}>
        <Text>{b.howItWorks}</Text>
        {usable.map((e) => {
          const el = b.elements[e];
          if (!el) return null;
          return (
            <fieldset key={e} className="scroll-frame scroll-frame--wide">
              <legend>{EL_NAME[e]}</legend>
              <p className="muted">
                Bolt damage (choose one): <b>{el.damage.join(', ')}</b>
              </p>
              <p className="muted">Bend: {el.utilities.join('; ')}</p>
              {advancedBendsUnlocked(c) && el.advancedUtilities.length > 0 && (
                <p className="muted">
                  Advanced Bend (level {EXPERT_BENDER_LEVEL}): {el.advancedUtilities.join('; ')}
                </p>
              )}
            </fieldset>
          );
        })}
        {pickers.blendNote !== null && (
          <p className="muted">
            <Keywords text={pickers.blendNote} />
          </p>
        )}
        <Section kind="bending-limits" heading="Limits on bending" rule={null}>
          <ul className="text">
            {b.guardrails.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </Section>
      </Section>
    </Section>
  );
}
