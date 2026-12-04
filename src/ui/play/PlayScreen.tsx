import { useState } from 'react';
import { computeDerived } from '../../core/character/derived';
import { nodePickSummaries } from '../../core/character/nodeChoices';
import type { Character } from '../../core/character/character';
import { validateCharacter } from '../../core/character/validate';
import { DATA, useStore } from '../../state/store';
import { exportCharacterPdf, saveCharacterFile } from '../fileActions';
import { PlayChakra } from './PlayChakra';
import { PlayGear } from './PlayGear';
import { PlayHeader } from './PlayHeader';
import { PlayNotes } from './PlayNotes';
import { PortraitDialog } from './PortraitDialog';
import { PlayStats } from './PlayStats';
import { PlayVitals } from './PlayVitals';
import './PlayScreen.css';

/** Applies a change to the character (the store autosaves it). */
export type Update = (fn: (c: Character) => Character) => void;

const TABS = [
  { id: 'stats', label: 'Abilities & skills' },
  { id: 'gear', label: 'Gear & feats' },
  { id: 'chakra', label: 'Chakra & chi' },
  { id: 'notes', label: 'Backstory & notes' },
] as const;
type TabId = (typeof TABS)[number]['id'];

/**
 * The character page of a finished character: a live play sheet. Vitals and the tabs read the derived stats; every edit
 * goes through the store's `update`, so it autosaves like the builder does.
 */
export function PlayScreen() {
  const c = useStore((s) => s.character);
  const update = useStore((s) => s.update);
  const message = useStore((s) => s.message);
  const notify = useStore((s) => s.notify);
  const setScreen = useStore((s) => s.setScreen);
  const setStep = useStore((s) => s.setStep);
  const [tab, setTab] = useState<TabId>('stats');
  const x = computeDerived(c, DATA);

  const backToBuilder = () => {
    setStep('sheet');
    setScreen('build');
  };

  // a level up that leaves choices open (a new ASI, a Calling pick) takes the player to the first of them in the builder
  const levelUp = () => {
    const before = c.level;
    useStore.getState().levelUp();
    const st = useStore.getState();
    if (st.character.level === before) return;
    const issues = validateCharacter(st.character, DATA);
    if (issues.length > 0) {
      st.setStep(issues[0]!.step);
      st.setScreen('build');
    }
  };

  return (
    <div className="play-screen">
      <div className="play-top">
        <PlayHeader c={c} d={DATA} update={update} />
        <PlayVitals c={c} x={x} update={update} />
      </div>

      <nav className="play-tabs" role="tablist" aria-label="Character sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`play-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="play-panel"
            className={tab === t.id ? 'is-on' : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <section
        id="play-panel"
        role="tabpanel"
        aria-labelledby={`play-tab-${tab}`}
        className="play-panel"
      >
        {tab === 'stats' && <PlayStats x={x} picks={nodePickSummaries(c, DATA)} />}
        {tab === 'gear' && <PlayGear c={c} d={DATA} x={x} />}
        {tab === 'chakra' && <PlayChakra c={c} d={DATA} x={x} update={update} />}
        {tab === 'notes' && <PlayNotes c={c} update={update} />}
      </section>

      <footer className="play-actions">
        <button type="button" onClick={backToBuilder}>
          Back to builder
        </button>
        <button type="button" onClick={levelUp} disabled={c.level >= 20}>
          Level up
        </button>
        <button type="button" onClick={() => void exportCharacterPdf()}>
          Export PDF
        </button>
        <button type="button" onClick={() => void saveCharacterFile()}>
          Save file
        </button>
        {message && (
          <button type="button" className="play-msg" onClick={() => notify(null)} title="Dismiss">
            {message}
          </button>
        )}
      </footer>
      <PortraitDialog />
    </div>
  );
}
