import { useState } from 'react';
import { lookup } from '../../../core/character/derived';
import { backgroundSkillSlots } from '../../../core/character/proficiencies';
import { skillLabel } from '../../../core/character/skills';
import { languageSlots } from '../../../core/character/languages';
import { backgroundSummary } from '../../../core/character/backgroundSummary';
import { Field, Text, inSources, type P } from '../fields';
import { BackgroundSkillPicks, ToolRow } from '../ChoicePickers';
import { LanguageRow } from '../LanguageRow';
import { Section } from '../Section';
import { useStickyTop } from '../stickyTop';
import { BackgroundArt } from './backgroundArt';
import './Background.css';

const INTRO =
  'A background is where your character came from: it grants skills, tools and languages, a starting kit and a feature the story can lean on.';

export function BackgroundStep({ c, set, d, sources }: P) {
  const [q, setQ] = useState('');
  const detailRef = useStickyTop<HTMLDivElement>();
  const list = d.backgrounds.filter(
    (b) => inSources(b.source, sources) && b.name.toLowerCase().includes(q.toLowerCase()),
  );
  const bg = lookup.background(d, c.backgroundId);
  const slots = backgroundSkillSlots(bg);
  return (
    <>
      <p className="bg-intro">{INTRO}</p>
      <Field label="Search">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Background…" />
      </Field>
      <div className="bg-layout">
        <ul className="bg-grid">
          {list.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                className="bg-card scroll-frame scroll-frame--hover"
                aria-pressed={b.id === c.backgroundId}
                onClick={() => set((x) => ({ ...x, backgroundId: b.id }))}
              >
                <BackgroundArt id={b.id} />
                <span className="bg-card-name">{b.name}</span>
                <span className="bg-card-source">{b.source}</span>
                <span className="bg-card-summary">{backgroundSummary(b)}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="muted">No background matches.</li>}
        </ul>
        <div ref={detailRef} className="bg-detail scroll-frame scroll-frame--wide">
          {bg ? (
            <>
              <div className="bg-detail-head">
                <BackgroundArt id={bg.id} />
                <div>
                  <h3>{bg.name}</h3>
                  <span className="muted">{bg.source}</span>
                </div>
              </div>
              <p>
                Skills: <b>{slots.fixed.map(skillLabel).join(', ') || '-'}</b>
              </p>
              <BackgroundSkillPicks c={c} set={set} d={d} />
              {bg.tools.length > 0 && (
                <div className="bg-tools">
                  <h4 className="race-sub">Tools</h4>
                  <ToolRow c={c} set={set} d={d} />
                </div>
              )}
              {languageSlots(undefined, bg).length + bg.languages.fixed.length > 0 && (
                <div className="bg-languages">
                  <h4 className="race-sub">Languages</h4>
                  <LanguageRow c={c} set={set} d={d} source="background" />
                </div>
              )}
              {bg.equipment && <p className="muted">Equipment: {bg.equipment}</p>}
              {bg.feature && (
                <Section
                  kind="background-feature"
                  heading={`Feature: ${bg.feature.name}`}
                  rule={`background:${bg.id}`}
                  rules={bg.feature.text}
                >
                  <Text>{bg.feature.text}</Text>
                </Section>
              )}
            </>
          ) : (
            <p className="bg-detail-empty">
              Pick a background to see its skills, gear and feature.
            </p>
          )}
        </div>
      </div>
    </>
  );
}
