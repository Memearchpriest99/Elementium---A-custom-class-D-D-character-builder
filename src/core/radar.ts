/** Pure geometry for the six-axis radar chart (no React): ratio -> radius, polygon points, the 0.8-1.2 band. */
export interface RadarAxis {
  id: string;
  label: string;
  /** build score divided by the baseline mean for the same axis and level (1 = baseline) */
  ratio: number;
}

export const RADAR_MAX = 1.6;
export const RADAR_BAND = { lo: 0.8, hi: 1.2 } as const;

export type RadarStatus = 'low' | 'ok' | 'high';
export const radarStatus = (ratio: number): RadarStatus =>
  ratio < RADAR_BAND.lo ? 'low' : ratio > RADAR_BAND.hi ? 'high' : 'ok';

/** Ratio clamped to the drawable range. */
export const clampRatio = (r: number) =>
  Math.min(RADAR_MAX, Math.max(0, Number.isFinite(r) ? r : 0));

/** Point for axis `i` of `n` at `ratio`, centre (0,0), radius `R` for RADAR_MAX; axis 0 points straight up, clockwise. */
export function radarPoint(
  i: number,
  n: number,
  ratio: number,
  R: number,
): { x: number; y: number } {
  const a = (2 * Math.PI * i) / n - Math.PI / 2;
  const r = (clampRatio(ratio) / RADAR_MAX) * R;
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
}

const f = (n: number) => Math.round(n * 100) / 100;
/** SVG path of a closed polygon through the axis values. */
export function radarPath(ratios: number[], R: number): string {
  return (
    ratios
      .map((r, i) => {
        const p = radarPoint(i, ratios.length, r, R);
        return `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`;
      })
      .join('') + 'Z'
  );
}

/** Closed ring (n-gon) at a constant ratio. */
export const radarRing = (n: number, ratio: number, R: number) =>
  radarPath(new Array<number>(n).fill(ratio), R);

/** The 0.8-1.2 band as one even-odd path (outer n-gon plus inner n-gon). */
export const radarBandPath = (n: number, R: number) =>
  radarRing(n, RADAR_BAND.hi, R) + radarRing(n, RADAR_BAND.lo, R);

export const fmtRatio = (r: number) => `${r.toFixed(2)}×`;
