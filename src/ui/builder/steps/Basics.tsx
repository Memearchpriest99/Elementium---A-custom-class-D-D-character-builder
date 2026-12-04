import { useEffect, useMemo, useRef, useState } from 'react';
import { rollHpRolls } from '../../../core/character/hpRoll';
import { useStore } from '../../../state/store';
import { Field, type P } from '../fields';
import { Help } from '../../Help';
import { Section } from '../Section';
import { LevelStars } from '../LevelStars';
import './Basics.css';

/** Screen 1 of the wizard: the name and the level. The name comes first and centered; level and sources sit below it. */
export function Basics({ c, set, d }: P) {
  const sources = useStore((s) => s.sources),
    setSources = useStore((s) => s.setSources);
  const locked = useStore((s) => s.lockedSteps.includes('basics'));
  // true while the player edits a locked name again (the Edit link); a blur returns to the title
  const [editing, setEditing] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wasLocked = useRef(locked);

  // the name glows once when this step becomes locked while it is on screen (not on mount)
  useEffect(() => {
    const justLocked = locked && !wasLocked.current;
    wasLocked.current = locked;
    const el = titleRef.current;
    if (!justLocked || !el) return;
    el.classList.remove('name-pulse');
    void el.offsetWidth; // restart the animation
    el.classList.add('name-pulse');
  }, [locked]);

  const all = useMemo(
    () => [...new Set([...d.races, ...d.backgrounds, ...d.feats].map((x) => x.source))].sort(),
    [d],
  );
  const phb = ['PHB'];
  const showTitle = locked && !editing;
  return (
    <>
      <div className="basics-hero">
        {showTitle ? (
          <div className="basics-locked">
            <h2 ref={titleRef} className="t-title basics-name">
              {c.name.trim() || 'Unnamed'}
            </h2>
            <button type="button" className="basics-edit" onClick={() => setEditing(true)}>
              Edit
            </button>
          </div>
        ) : (
          <>
            <h2 className="basics-cta t-title">Name your character</h2>
            <input
              className="basics-name-input"
              placeholder="Type a name to begin"
              aria-label="Character name"
              autoFocus
              autoComplete="off"
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              value={c.name}
              onChange={(e) => set((x) => ({ ...x, name: e.target.value }))}
            />
          </>
        )}
      </div>
      <div className="basics-details">
        <Field label="Level">
          <LevelStars value={c.level} onChange={(level) => set((x) => ({ ...x, level }))} />
        </Field>

        <section className="basics-extras">
          {c.level > 1 && (
            <Section
              kind="hit-point-rolls"
              heading="Hit point rolls (max of 5 or your d8)"
              rule={null}
            >
              <div className="row wrap">
                <button
                  type="button"
                  title="Resets every level to 5, then rolls a d8 per level and keeps it when higher"
                  onClick={() => set((x) => ({ ...x, hpRolls: rollHpRolls(x.level - 1) }))}
                >
                  Roll hit points
                </button>
                {Array.from({ length: c.level - 1 }, (_, i) => (
                  <label key={i} className="mini">
                    L{i + 2}
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={c.hpRolls[i] ?? 5}
                      onChange={(e) =>
                        set((x) => {
                          const r = x.hpRolls.slice();
                          for (let k = 0; k <= i; k++) r[k] ??= 5;
                          r[i] = Math.min(8, Math.max(1, +e.target.value || 5));
                          return { ...x, hpRolls: r };
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </Section>
          )}
          <Section
            kind="sources"
            heading={`Sources (${sources ? sources.length : 'all'})`}
            rule={null}
          >
            <div className="row wrap">
              <button onClick={() => setSources(null)}>All</button>
              <button onClick={() => setSources(phb)}>PHB only</button>
            </div>
            <div className="chips">
              {all.map((s) => (
                <label key={s} className="chip">
                  <input
                    type="checkbox"
                    checked={!sources || sources.includes(s)}
                    onChange={(e) => {
                      const cur = sources ?? all;
                      setSources(e.target.checked ? [...cur, s] : cur.filter((x) => x !== s));
                    }}
                  />
                  {s}
                </label>
              ))}
            </div>
          </Section>
          <div className="text">
            Races, backgrounds and feats come from the bundled 2014-rules 5e.tools snapshot.{' '}
            <Help>The source filter limits what is listed.</Help>
          </div>
        </section>
      </div>
    </>
  );
}
