import { useId } from 'react';
import {
  RADAR_BAND,
  RADAR_MAX,
  fmtRatio,
  radarBandPath,
  radarPath,
  radarPoint,
  radarRing,
  radarStatus,
  type RadarAxis,
} from '../core/radar';

const R = 100;
// room for the labels: wide on the sides (Survivability, Utility), less above and below
const PAD_X = 112,
  PAD_Y = 60;
const TICKS = [0.5, 1, 1.5];

/**
 * Six-axis balance radar. 1.00 (dashed) is the mean of the baseline builds; the shaded ring is the 0.8-1.2 design band.
 * Values outside the band are marked with a hollow dot (low) or a halo (high) as well as colour, so the print theme reads too.
 */
export function Radar({
  axes,
  title = 'Role profile',
  caption,
  showCaption = true,
}: {
  axes: RadarAxis[];
  title?: string;
  caption?: string;
  /** false hides the caption here (the caller shows it behind a "?") */
  showCaption?: boolean;
}) {
  const uid = useId();
  const n = axes.length;
  const ratios = axes.map((a) => a.ratio);
  const sx = R + PAD_X,
    sy = R + PAD_Y;
  const summary = axes.map((a) => `${a.label} ${fmtRatio(a.ratio)}`).join(', ');
  return (
    <figure className="radar">
      <figcaption>{title}</figcaption>
      <svg
        viewBox={`${-sx} ${-sy} ${sx * 2} ${sy * 2}`}
        role="img"
        aria-labelledby={`${uid}-t`}
        className="radar-svg"
      >
        <title
          id={`${uid}-t`}
        >{`${title}: ${summary}. Band ${RADAR_BAND.lo} to ${RADAR_BAND.hi} of the baseline.`}</title>
        <path d={radarBandPath(n, R)} className="radar-band" fillRule="evenodd" />
        {TICKS.map((t) => (
          <path key={t} d={radarRing(n, t, R)} className={t === 1 ? 'radar-base' : 'radar-ring'} />
        ))}
        <path d={radarRing(n, RADAR_MAX, R)} className="radar-ring" />
        {axes.map((a, i) => {
          const end = radarPoint(i, n, RADAR_MAX, R);
          return <line key={a.id} x1={0} y1={0} x2={end.x} y2={end.y} className="radar-spoke" />;
        })}
        <path d={radarPath(ratios, R)} className="radar-shape" />
        {axes.map((a, i) => {
          const p = radarPoint(i, n, a.ratio, R);
          const s = radarStatus(a.ratio);
          return (
            <g key={a.id}>
              {s === 'high' && <circle cx={p.x} cy={p.y} r={7} className="radar-halo" />}
              <circle cx={p.x} cy={p.y} r={s === 'low' ? 4.5 : 3.2} className={`radar-dot ${s}`}>
                <title>{`${a.label}: ${fmtRatio(a.ratio)} of the baseline`}</title>
              </circle>
            </g>
          );
        })}
        {axes.map((a, i) => {
          const p = radarPoint(i, n, RADAR_MAX, R + 22);
          const anchor = Math.abs(p.x) < 6 ? 'middle' : p.x > 0 ? 'start' : 'end';
          const s = radarStatus(a.ratio);
          return (
            <text key={a.id} x={p.x} y={p.y} textAnchor={anchor} className="radar-label">
              <tspan x={p.x} dy="-0.2em">
                {a.label}
              </tspan>
              <tspan x={p.x} dy="1.25em" className={`radar-value ${s}`}>
                {fmtRatio(a.ratio)}
              </tspan>
            </text>
          );
        })}
      </svg>
      {showCaption && (
        <p className="radar-note">
          {caption ??
            `Dashed ring = baseline mean (1.00). Shaded band = ${RADAR_BAND.lo}-${RADAR_BAND.hi}.`}
        </p>
      )}
    </figure>
  );
}
