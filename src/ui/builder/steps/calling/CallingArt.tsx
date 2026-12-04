import type { ReactNode } from 'react';
import type { Calling } from '../../../../core/config';
import { CALLING_COLOR, SPIRIT_GRADIENT } from '../../../keywords';

/**
 * Original vector background for each Calling (Ron review, ticket 20). Each piece shows the Calling's potential and what
 * sets it apart: Master is one element taken to its apex, Weaver is two elements woven together, Spirit is light and
 * dark held in balance. Pure SVG (no images, prints and scales cleanly); decorative, so hidden from assistive tech.
 * Slow motion only, switched off under prefers-reduced-motion (Calling.css).
 */

const rays = (n: number, r1: number, r2: number, cx: number, cy: number, off = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = off + (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return <line key={i} x1={cx + c * r1} y1={cy + s * r1} x2={cx + c * r2} y2={cy + s * r2} />;
  });

/** Master: concentric rings and ascending ridges converge on one blazing apex, a single element at its epitome. */
function MasterArt(): ReactNode {
  const col = CALLING_COLOR.master;
  return (
    <g stroke={col} fill="none" strokeLinecap="round">
      <defs>
        <radialGradient id="ca-master-glow" cx="50%" cy="38%" r="55%">
          <stop offset="0" stopColor={col} stopOpacity="0.55" />
          <stop offset="1" stopColor={col} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="300" cy="130" r="200" fill="url(#ca-master-glow)" stroke="none" />
      {[40, 80, 120, 160, 200].map((r, i) => (
        <circle
          key={r}
          className="ca-ring"
          cx="300"
          cy="130"
          r={r}
          strokeWidth="1.2"
          opacity={0.7 - i * 0.1}
        />
      ))}
      <g className="ca-rays" strokeWidth="1.5" opacity="0.6">
        {rays(24, 50, 230, 300, 130)}
      </g>
      <path d="M0 300 L120 220 L190 250 L300 40 L410 250 L480 220 L600 300" strokeWidth="2.5" />
      <path
        d="M300 40 L262 250 M300 40 L338 250 M300 40 L300 300"
        strokeWidth="1.5"
        opacity="0.7"
      />
      <path
        d="M215 300 L300 170 L385 300 M245 300 L300 215 L355 300"
        strokeWidth="1.5"
        opacity="0.5"
      />
      <path
        className="ca-flame"
        d="M300 8 C 286 30 280 46 300 70 C 320 46 314 30 300 8 Z"
        fill={col}
        stroke="none"
      />
      <circle cx="300" cy="40" r="6" fill="#fff" stroke="none" />
    </g>
  );
}

/** The paler Weaver blue of the second orbit and every other web node. */
const WEAVER_PALE = '#8fb4ff';
/** The vertical middle of the 600x300 art, where the Weaver orbits and lens sit. */
const MID_Y = 150;

/**
 * Weaver: two elements as interlocked rings that turn against each other with beads orbiting them, strands flowing
 * between them, a breathing lens where they meet, and a web of nodes that shimmer in turn. All motion is CSS (ca-w-*
 * classes in Calling.css) so reduced motion gives a still frame.
 */
function WeaverArt(): ReactNode {
  const col = CALLING_COLOR.weaver;
  const col2 = WEAVER_PALE;
  const nodes: [number, number][] = [
    [60, 60],
    [130, 220],
    [210, 40],
    [400, 40],
    [470, 220],
    [540, 60],
    [300, 280],
    [300, 20],
  ];
  const strand = (phase: number, amp: number) =>
    'M ' +
    Array.from({ length: 41 }, (_, i) => {
      const x = 100 + i * 10;
      const y = MID_Y + Math.sin(i * 0.32 + phase) * amp;
      return `${x} ${y.toFixed(1)}`;
    }).join(' L ');
  const orbit = (cx: number, cls: string, stroke: string) => (
    <g className={cls} style={{ transformOrigin: `${cx}px ${MID_Y}px` }}>
      <circle cx={cx + 95} cy={MID_Y} r="7" fill={stroke} stroke="none" />
      <circle cx={cx - 95} cy={MID_Y} r="5" fill="#fff" stroke="none" opacity="0.8" />
    </g>
  );
  return (
    <g stroke={col} fill="none" strokeLinecap="round">
      <defs>
        <radialGradient id="ca-weaver-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor={col} stopOpacity="0.5" />
          <stop offset="1" stopColor={col} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle
        className="ca-w-breathe"
        cx="300"
        cy={MID_Y}
        r="190"
        fill="url(#ca-weaver-glow)"
        stroke="none"
      />
      <circle
        className="ca-w-ring"
        style={{ transformOrigin: `245px ${MID_Y}px` }}
        cx="245"
        cy={MID_Y}
        r="95"
        strokeWidth="3"
        strokeDasharray="22 10"
      />
      <circle
        className="ca-w-ring ca-w-ring-rev"
        style={{ transformOrigin: `355px ${MID_Y}px` }}
        cx="355"
        cy={MID_Y}
        r="95"
        strokeWidth="3"
        stroke={col2}
        strokeDasharray="22 10"
      />
      {orbit(245, 'ca-w-orbit', col)}
      {orbit(355, 'ca-w-orbit ca-w-orbit-rev', col2)}
      <g className="ca-w-sway">
        <path className="ca-w-flow" d={strand(0, 60)} strokeWidth="2" strokeDasharray="14 8" />
        <path
          className="ca-w-flow ca-w-flow-rev"
          d={strand(Math.PI, 60)}
          strokeWidth="2"
          strokeDasharray="14 8"
          stroke={col2}
        />
      </g>
      <g className="ca-w-sway ca-w-sway-b">
        <path
          className="ca-w-flow"
          d={strand(1.6, 100)}
          strokeWidth="1"
          opacity="0.5"
          strokeDasharray="4 10"
        />
        <path
          className="ca-w-flow ca-w-flow-rev"
          d={strand(4.7, 100)}
          strokeWidth="1"
          opacity="0.5"
          strokeDasharray="4 10"
          stroke={col2}
        />
      </g>
      <g strokeWidth="1">
        {nodes.map(([x, y], k) => (
          <g key={`${x}-${y}`} className="ca-w-web" style={{ animationDelay: `-${k * 0.7}s` }}>
            <line x1={x} y1={y} x2={245} y2={MID_Y} />
            <line x1={x} y1={y} x2={355} y2={MID_Y} />
          </g>
        ))}
      </g>
      {nodes.map(([x, y], k) => (
        <circle
          key={`n${x}-${y}`}
          className="ca-w-node"
          style={{ animationDelay: `-${k * 0.55}s` }}
          cx={x}
          cy={y}
          r="6"
          fill={k % 2 ? col2 : col}
          stroke="none"
        />
      ))}
      <path
        className="ca-w-lens"
        d="M300 92 C 322 125 322 175 300 208 C 278 175 278 125 300 92 Z"
        fill={col}
        fillOpacity="0.35"
        strokeWidth="2"
      />
    </g>
  );
}

/** Spirit: a disc half lit and half dark, each half carrying a seed of the other, with rays of dawn and stars of dusk. */
function SpiritArt(): ReactNode {
  const { light, dark } = SPIRIT_GRADIENT;
  const stars: [number, number][] = [
    [380, 40],
    [450, 90],
    [520, 50],
    [560, 150],
    [500, 220],
    [420, 260],
    [470, 160],
    [400, 120],
  ];
  return (
    <g fill="none" strokeLinecap="round">
      <defs>
        <linearGradient id="ca-spirit-fade" x1="0" x2="1">
          <stop offset="0" stopColor={light} stopOpacity="0.5" />
          <stop offset="1" stopColor={dark} stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <circle cx="300" cy="150" r="150" fill="url(#ca-spirit-fade)" stroke="none" opacity="0.35" />
      <g className="ca-rays" stroke={light} strokeWidth="2" opacity="0.7">
        {rays(14, 112, 190, 300, 150, Math.PI / 2).slice(0, 7)}
      </g>
      <path
        d="M300 38 A 112 112 0 0 0 300 262 A 56 56 0 0 1 300 150 A 56 56 0 0 0 300 38 Z"
        fill={light}
        stroke="none"
      />
      <path
        d="M300 38 A 112 112 0 0 1 300 262 A 56 56 0 0 0 300 150 A 56 56 0 0 1 300 38 Z"
        fill={dark}
        stroke="none"
      />
      <circle cx="300" cy="94" r="14" fill={dark} stroke="none" />
      <circle cx="300" cy="206" r="14" fill={light} stroke="none" />
      <circle cx="300" cy="150" r="112" stroke="url(#ca-spirit-fade)" strokeWidth="3" />
      <g stroke={dark} strokeWidth="1.2" opacity="0.7">
        <path d="M380 40 L450 90 L520 50 L560 150 L500 220 L420 260 M450 90 L470 160 L400 120 L380 40 M470 160 L500 220" />
      </g>
      {stars.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          className="ca-node"
          cx={x}
          cy={y}
          r="4"
          fill={'#d9c2ff'}
          stroke="none"
        />
      ))}
      <circle className="ca-halo" cx="300" cy="150" r="130" stroke={light} strokeWidth="1.5" />
      <circle
        className="ca-halo ca-halo-b"
        cx="300"
        cy="150"
        r="130"
        stroke={dark}
        strokeWidth="1.5"
      />
      {Array.from({ length: 20 }, (_, i) => {
        const isLight = i % 2 === 0;
        const x = 20 + ((i * 97) % 560);
        const y = 20 + ((i * 53) % 260);
        return (
          <circle
            key={`d${i}`}
            className={`ca-drift ${isLight ? 'ca-drift-light' : 'ca-drift-dark'}`}
            cx={x}
            cy={y}
            r={2 + (i % 3)}
            fill={isLight ? light : '#2a1646'}
            stroke={isLight ? 'none' : '#b79cff'}
            strokeWidth="0.8"
            style={{
              animationDelay: `-${(i * 2.3).toFixed(1)}s`,
              animationDuration: `${14 + (i % 5) * 3}s, ${5 + (i % 4)}s`,
            }}
          />
        );
      })}
    </g>
  );
}

const ART: Record<Calling, () => ReactNode> = {
  master: MasterArt,
  weaver: WeaverArt,
  spirit: SpiritArt,
};

/** The Calling's background art; fills its positioned parent and sits behind the text. */
export function CallingArt({ calling }: { calling: Calling }) {
  const Piece = ART[calling];
  return (
    <svg
      className="calling-art"
      data-calling={calling}
      viewBox="0 0 600 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <Piece />
    </svg>
  );
}
