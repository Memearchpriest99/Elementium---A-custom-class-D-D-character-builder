import type { KeyboardEvent } from 'react';
import './LevelStars.css';

const MIN = 1,
  MAX = 20,
  STEP_X = 30,
  PAD = 18;
/** Star y offsets: a gentle wave, so the row reads as a constellation seen edge-on rather than a ruler. */
const yOf = (lvl: number) => 22 + Math.round(Math.sin(lvl * 1.7) * 6 + Math.cos(lvl * 0.6) * 3);
const xOf = (lvl: number) => PAD + (lvl - MIN) * STEP_X;
const STAR = 'M0 -6 L1.8 -1.8 L6 0 L1.8 1.8 L0 6 L-1.8 1.8 L-6 0 L-1.8 -1.8 Z';

/** Level picker: 20 stars joined like a constellation, the chosen level lit. */
export function LevelStars({
  value,
  onChange,
}: {
  value: number;
  onChange: (level: number) => void;
}) {
  const levels = Array.from({ length: MAX - MIN + 1 }, (_, i) => MIN + i);
  const go = (n: number) => {
    const v = Math.min(MAX, Math.max(MIN, n));
    if (v !== value) onChange(v);
  };
  const onKey = (e: KeyboardEvent) => {
    const next: Record<string, number> = {
      ArrowRight: value + 1,
      ArrowUp: value + 1,
      ArrowLeft: value - 1,
      ArrowDown: value - 1,
      Home: MIN,
      End: MAX,
      PageUp: value + 9,
      PageDown: value - 9,
    };
    if (!(e.key in next)) return;
    e.preventDefault();
    go(next[e.key]!);
  };
  const width = xOf(MAX) + PAD;
  return (
    <div className="level-stars">
      <div
        className="level-track"
        role="slider"
        tabIndex={0}
        aria-label="Character level"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={value}
        aria-valuetext={`Level ${value}`}
        onKeyDown={onKey}
      >
        <svg viewBox={`0 0 ${width} 44`} className="level-svg" aria-hidden="true">
          {levels.slice(1).map((l) => (
            <line
              key={l}
              className={`level-link${l <= value ? ' lit' : ''}`}
              x1={xOf(l - 1)}
              y1={yOf(l - 1)}
              x2={xOf(l)}
              y2={yOf(l)}
            />
          ))}
          {levels.map((l) => (
            <g
              key={l}
              className={`level-star${l <= value ? ' lit' : ''}${l === value ? ' current' : ''}`}
              data-level={l}
              transform={`translate(${xOf(l)} ${yOf(l)})`}
              onClick={() => go(l)}
            >
              <circle r="11" className="level-hit" />
              <path d={STAR} />
            </g>
          ))}
        </svg>
        <div className="level-now">Level {value}</div>
      </div>
    </div>
  );
}
