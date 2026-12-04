import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { unfilledLabel, unfilledSections, validateCharacter } from '../../core/character/validate';
import { DATA, useStore, type StepId } from '../../state/store';
import { usePrefs } from '../../state/prefs';
import type { P } from './fields';
import { Basics } from './steps/Basics';
import { scrollPageTo } from './useBodyScrollTop';
import { RaceStep } from './steps/Race';
import { Affinity } from './steps/Calling';
import { Stats } from './steps/Stats';
import { BackgroundStep } from './steps/Background';
import { SkillsStep } from './steps/Skills';
import { Equipment } from './steps/Equipment';
import { FeatsStep } from './steps/Feats';
import { TreeStep } from './steps/Tree';
import { Sheet } from './steps/Sheet';
import { CallingArt } from './steps/calling/CallingArt';
import { IssueList } from './IssueList';
import { STEP_LABELS, visibleSteps } from '../../state/steps';

// ---------------------------------------------------------------- shell
/** How long Next waits before leaving a step, so its lock-in effect (and Basics' name glow) is seen. */
const LOCK_IN_MS = 900;
const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const BODY: Record<StepId, (p: P) => ReactNode> = {
  basics: Basics,
  race: RaceStep,
  affinity: Affinity,
  stats: Stats,
  background: BackgroundStep,
  skills: SkillsStep,
  equipment: Equipment,
  feats: FeatsStep,
  tree: TreeStep,
  sheet: Sheet,
};

/** Where a step's page opens: the top, or the bottom once the page was visited and has no choices left. */
export const openAtBottom = (visited: boolean, issuesLeft: number) => visited && issuesLeft === 0;

/** The sidebar of the character wizard: a progress bar, the current step, and Next / Finish. */
export function Builder() {
  const {
    character: c,
    step,
    setStep,
    update,
    sources,
    message,
    notify,
    autosaveError,
    lockedSteps,
    lockStep,
    setScreen,
  } = useStore();
  const explain = usePrefs((s) => s.explain);
  const setExplain = usePrefs((s) => s.setExplain);
  const issues = useMemo(() => validateCharacter(c, DATA), [c]);
  const steps = useMemo(() => visibleSteps(c, DATA), [c]);
  const Body = BODY[step];
  const bodyRef = useRef<HTMLElement>(null);
  const idx = steps.indexOf(step);
  const last = idx === steps.length - 1;
  const stepIssues = issues.filter((i) => i.step === step);
  // Finish needs the whole character; Next needs only this step
  const blocked = last ? issues.length > 0 : stepIssues.length > 0;

  // a page opens at the top; a finished page (visited, nothing left to choose) opens at the bottom on return
  const entry = useRef({ visited: false, left: 0 });
  entry.current = { visited: lockedSteps.includes(step), left: stepIssues.length };
  useLayoutEffect(() => {
    scrollPageTo(openAtBottom(entry.current.visited, entry.current.left) ? 'bottom' : 'top');
  }, [step]);

  // while a lock-in plays, Next is disabled (no double advance) and the timer is dropped if the builder unmounts
  const [advancing, setAdvancing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const advance = () => {
    if (blocked || advancing) return;
    lockStep(step);
    // restart the lock-in animation on the body (no remount, so step state survives)
    const el = bodyRef.current;
    if (el) {
      el.classList.remove('lock-in');
      void el.offsetWidth;
      el.classList.add('lock-in');
    }
    const from = step;
    const go = () => {
      timer.current = null;
      setAdvancing(false);
      // the player may have jumped elsewhere with the progress bar meanwhile
      if (useStore.getState().step !== from) return;
      if (last) setScreen('play');
      else {
        const next = steps[idx + 1];
        if (next) setStep(next);
      }
    };
    if (reducedMotion()) return go();
    setAdvancing(true);
    timer.current = setTimeout(go, LOCK_IN_MS);
  };

  return (
    <aside className="builder">
      <header>
        <h1>Elementium</h1>
        <label
          className="row"
          title="Opens every explanation in the builder (an app setting, not saved in the character)"
        >
          <input type="checkbox" checked={explain} onChange={(e) => setExplain(e.target.checked)} />
          <span>Show explanations</span>
        </label>
      </header>
      <nav className="progress" aria-label="Character steps">
        {steps.map((id, i) => {
          const n = issues.filter((x) => x.step === id).length;
          const current = id === step;
          const visitable = current || lockedSteps.includes(id);
          const state = current ? 'current' : lockedSteps.includes(id) ? 'done' : 'todo';
          return (
            <button
              key={id}
              type="button"
              className={`progress-step ${state}`}
              disabled={!visitable}
              aria-current={current ? 'step' : undefined}
              onClick={() => setStep(id)}
              title={
                visitable ? STEP_LABELS[id] : `${STEP_LABELS[id]}: finish the earlier steps first`
              }
            >
              <span className="num">{i + 1}</span>
              <span className="label">{STEP_LABELS[id]}</span>
              {n > 0 && <i>{n}</i>}
            </button>
          );
        })}
      </nav>
      <div className="body-frame">
        {step === 'affinity' && <CallingArt calling={c.calling} />}
        <section className="body" ref={bodyRef}>
          <Body c={c} set={update} d={DATA} sources={sources} />
        </section>
      </div>
      <IssueList key={step} issues={stepIssues} />
      <div className="step-next">
        <button
          type="button"
          className="step-back"
          disabled={idx <= 0}
          onClick={() => {
            const prev = steps[idx - 1];
            if (prev) setStep(prev);
          }}
          title={idx > 0 ? `Back to ${STEP_LABELS[steps[idx - 1]!]}` : undefined}
        >
          <svg
            viewBox="0 0 24 24"
            width="1.2em"
            height="1.2em"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
          <span>Back</span>
        </button>
        <button
          type="button"
          className="primary"
          disabled={blocked || advancing}
          onClick={advance}
          title={
            blocked
              ? last
                ? `${issues.length} choice${issues.length > 1 ? 's' : ''} still to make`
                : `${stepIssues.length} choice${stepIssues.length > 1 ? 's' : ''} still to make on this step`
              : undefined
          }
        >
          <span>{last ? 'Finish character' : 'Next'}</span>
          <svg
            viewBox="0 0 24 24"
            width="1.2em"
            height="1.2em"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {last ? <path d="M5 12.5l4.5 4.5L19 7" /> : <path d="M9 5l7 7-7 7" />}
          </svg>
        </button>
      </div>
      <footer>
        {issues.length === 0 ? (
          <span className="ok">Character complete</span>
        ) : (
          <span>{unfilledLabel(unfilledSections(issues).length)}</span>
        )}
        {autosaveError && (
          <span
            className="autosave-warn"
            title={`Autosave failed: ${autosaveError}. Use Save file to keep this character.`}
          >
            Autosave off
          </span>
        )}
        {message && (
          <span className="msg" onClick={() => notify(null)}>
            {message}
          </span>
        )}
      </footer>
    </aside>
  );
}
