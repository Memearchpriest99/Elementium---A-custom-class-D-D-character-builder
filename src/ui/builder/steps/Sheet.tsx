import { pool, spentOf } from '../../../core/rules';
import { affinityLine, treeStateOf } from '../../../core/character/character';
import { computeDerived, lookup, takenFeats } from '../../../core/character/derived';
import { equipmentLabels } from '../../../core/character/equipment';
import { nodePickSummaries } from '../../../core/character/nodeChoices';
import { knownLanguages, languageName } from '../../../core/character/languages';
import { visibleSteps } from '../../../state/steps';
import { ABILITIES } from '../../../data/schemas';
import { useStore, type StepId } from '../../../state/store';
import { exportCharacterPdf, exportCharacterSvg } from '../../fileActions';
import '../../play/review.css';
import { A, type P } from '../fields';

interface ReviewSection {
  id: string;
  title: string;
  step: StepId;
  /** One line, shown while the section is closed. */
  line: string;
  /** Optional detail lines, shown when the section is opened. */
  details: string[];
}

/**
 * The final wizard stage: a short review of every choice, one collapsible section each. The summary line is the whole
 * section until it is opened; "Change" jumps back to the step that makes the choice.
 */
export function Sheet({ c, d }: P) {
  const setStep = useStore((s) => s.setStep);
  const x = computeDerived(c, d);
  const race = lookup.race(d, c.raceId);
  const bg = lookup.background(d, c.backgroundId);
  const feats = takenFeats(c, d);
  const steps = visibleSteps(c, d);
  const langs = knownLanguages(c, race, bg).map(languageName);
  const saves = ABILITIES.filter((a) => x.saves[a].prof).map(A);
  const skillCount = Object.values(x.skills).filter((s) => s.prof).length;
  const equipment = equipmentLabels(c, d);
  const spent = spentOf(c.taken);
  const total = pool(treeStateOf(c));
  const stars = c.taken.filter((id) => id !== 'start').length;

  const sections: ReviewSection[] = [
    {
      id: 'identity',
      title: 'Identity',
      step: 'basics',
      line: `${c.name.trim() || 'Unnamed'} · level ${c.level}`,
      details: [`Background: ${bg?.name ?? 'none chosen'}`],
    },
    {
      id: 'race',
      title: 'Race',
      step: 'race',
      line: race?.name ?? 'No race chosen',
      details: race ? [`Speed ${race.speed} ft`] : [],
    },
    {
      id: 'calling',
      title: 'Calling',
      step: 'affinity',
      line: affinityLine(c),
      details: [`Main ability: ${A(x.mainAbility)}`],
    },
    {
      id: 'abilities',
      title: 'Abilities',
      step: 'stats',
      line: ABILITIES.map((a) => `${A(a)} ${x.scores[a]}`).join(' · '),
      details: ABILITIES.map(
        (a) => `${A(a)} ${x.scores[a]} (${x.mods[a] >= 0 ? '+' : ''}${x.mods[a]})`,
      ),
    },
    {
      id: 'proficiencies',
      title: 'Proficiencies',
      step: 'skills',
      line: `Saves ${saves.join(' ') || 'none'} · ${skillCount} skills · ${langs.length} languages`,
      details: [
        `Languages: ${langs.join(', ') || 'none'}`,
        ...nodePickSummaries(c, d).map((s) => s.text),
        `Armor: ${x.armor.join(', ') || 'none'}`,
        `Weapons: ${x.weapons.join(', ') || 'none'}`,
      ],
    },
    {
      id: 'equipment',
      title: 'Equipment',
      step: 'equipment',
      line: equipment.join(', ') || 'Nothing chosen',
      details: bg?.equipment ? [`From ${bg.name}: ${bg.equipment}`] : [],
    },
    ...(steps.includes('feats') || feats.length > 0
      ? [
          {
            id: 'feats',
            title: 'Feats',
            step: 'feats' as StepId,
            line: feats.map((f) => f.feat.name).join(', ') || 'None',
            details: [],
          },
        ]
      : []),
    {
      id: 'chakra',
      title: 'Chakra',
      step: 'tree',
      line: `${spent} of ${total} chakra points spent · ${stars} star${stars === 1 ? '' : 's'}`,
      details: [],
    },
  ];

  return (
    <div className="review">
      <header className="review-head">
        <p className="review-stage">Final step: review</p>
        <h3>Review your character</h3>
        <p className="review-intro">
          Open a section to check it, or use Change to go back. Finish character opens the character
          page.
        </p>
        <div className="row review-export">
          <button type="button" onClick={() => void exportCharacterPdf()}>
            Export PDF
          </button>
          <button type="button" onClick={() => void exportCharacterSvg()}>
            Export tree SVG
          </button>
        </div>
      </header>
      {sections.map((s) => (
        <details
          key={s.id}
          className="review-section scroll-frame scroll-frame--hover scroll-frame--wide"
        >
          <summary>
            <span className="review-title">{s.title}</span>
            <span className="review-line">{s.line}</span>
          </summary>
          <div className="review-body">
            {s.details.map((line) => (
              <p key={line}>{line}</p>
            ))}
            <button type="button" className="link-button" onClick={() => setStep(s.step)}>
              Change {s.title.toLowerCase()}
            </button>
          </div>
        </details>
      ))}
    </div>
  );
}
