import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  BAND_EDGES,
  CLUMP_R,
  EL_NAME,
  ELEMENTS,
  SPECIALTY,
  deg,
  sectorCenter,
} from '../core/config';
import { markerR, nodeNumbers, type TreeNode } from '../core/buildTree';
import { treeStateOf } from '../core/character/character';
import { implementationFor } from '../core/character/calling';
import { whyNot, whyNotRemove } from '../core/rules';
import { variantsToShow } from '../core/character/features';
import { DATA, TREE, useStore } from '../state/store';
import { summaryFor } from '../data/summaries';
import { camera, resetCamera } from './camera';
import { withKeywords } from './keywords';
import { matchNodes } from '../core/nodeSearch';
import { TOPIC_TAGS } from '../data/nodeTags';

const NUMBERS = nodeNumbers(TREE);
const LABEL_R = 395;
/** World units the tree view shows at zoom 1: wide enough for the side labels (EARTH, AIR), the vertical extent of the tree. */
const VIEW_W = 1040,
  VIEW_H = 860;
const FOCUS = { radius: 275, scale: 2.1 };
const dash = { crossing: '4 4', weaver: undefined, normal: undefined } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Element colours: used for names, clump glows and node halos (the tree itself stays blue-white). */
const TINTS: Record<string, string> = {
  neutral: '#bcdcff',
  fire: '#ff9b6b',
  wood: '#94d97c',
  earth: '#d9b47c',
  light: '#ffe7a1',
  water: '#74c6ff',
  metal: '#cdd6e3',
  air: '#b9f2e7',
  dark: '#b9a0ff',
};
const tintOf = (n: TreeNode) => (n.sector === null ? 'neutral' : ELEMENTS[n.sector]!);

function Marker({ n, cls }: { n: TreeNode; cls: string }) {
  const r = markerR(n);
  if (n.kind === 'start') {
    return (
      <>
        <circle className={`ring-halo ${cls}`} cx={n.x} cy={n.y} r={r + 6} />
        <circle className={`node ${cls}`} cx={n.x} cy={n.y} r={r} />
      </>
    );
  }
  if (n.kind === 'advanced')
    return (
      <rect
        className={`node ${cls}`}
        x={n.x - r}
        y={n.y - r}
        width={2 * r}
        height={2 * r}
        transform={`rotate(45 ${n.x} ${n.y})`}
      />
    );
  if (n.band === 'ring' || n.band === 'element') {
    const side = n.band === 'ring' ? 10 : 8;
    return (
      <rect
        className={`node ${cls}`}
        x={n.x - side / 2}
        y={n.y - side / 2}
        width={side}
        height={side}
      />
    );
  }
  return <circle className={`node ${cls}`} cx={n.x} cy={n.y} r={r} />;
}

const BAND_NAME = {
  inner: 'Inner band',
  outer: 'Outer band',
  ring: 'Boundary',
  element: 'Elemental mastery',
} as const;

/** Human-readable facts about a node for the detail panel (ability text arrives later). */
function describeNode(n: TreeNode, elements: string) {
  const el = n.sector !== null ? EL_NAME[ELEMENTS[n.sector]!] : null;
  const where =
    n.band === 'outer'
      ? `${BAND_NAME.outer} - ${el} (${SPECIALTY[n.sector!]})`
      : el
        ? `${BAND_NAME[n.band]} - ${el}`
        : BAND_NAME[n.band];
  const kind =
    n.kind === 'start'
      ? 'Origin (free)'
      : n.role === 'entrance'
        ? 'Advanced node - entrance to the outer band'
        : n.role === 'exit'
          ? 'Advanced node - exit to the Boundary'
          : n.kind === 'advanced'
            ? 'Advanced node'
            : n.role === 'clump-entrance'
              ? 'Ordinary node - clump entrance'
              : 'Ordinary node';
  const note = n.kind === 'advanced' ? `Effect depends on your elements (${elements}).` : null;
  return { where, kind, note };
}

/** Centered while it fits on one line, left-aligned once it wraps. */
function AutoText({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [multi, setMulti] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 16;
    setMulti(el.getBoundingClientRect().height > lh * 1.5);
  }, [children]);
  return (
    <p ref={ref} className={`${className}${multi ? ' multi' : ''}`}>
      {withKeywords(children)}
    </p>
  );
}

export function TreeSvg() {
  const fx = useStore((st) => st.fx);
  const c = useStore((s) => s.character);
  const toggleNode = useStore((s) => s.toggleNode);
  const [hover, setHover] = useState<string | null>(null);
  // Shift held: the tooltip lists every element variant, not only the character's own
  const [shift, setShift] = useState(false);
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => setShift(ev.shiftKey);
    const onBlur = () => setShift(false);
    addEventListener('keydown', onKey);
    addEventListener('keyup', onKey);
    addEventListener('blur', onBlur);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('keyup', onKey);
      removeEventListener('blur', onBlur);
    };
  }, []);
  const [focused, setFocused] = useState(-1);
  const [query, setQuery] = useState('');
  const [chips, setChips] = useState<string[]>([]);
  const matches = useMemo(() => matchNodes(DATA.abilities, query, chips), [query, chips]);
  const searching = query.trim() !== '' || chips.length > 0;
  const svgRef = useRef<SVGSVGElement>(null);
  // eased camera: `cam` chases `tgt` every frame (zoom about the cursor, drag to pan, focus a sector)
  const cam = useRef({ cx: 0, cy: 40, s: 0.62 });
  const tgt = useRef({ cx: 0, cy: 0, s: 1 });
  const suppressClick = useRef(false);
  const taken = useMemo(() => new Set(c.taken), [c.taken]);
  const s = treeStateOf(c);
  // weaver-only connections exist (as solid lines) for a Weaver and are invisible to everyone else
  // they stay mounted for a moment after leaving Weaver so they can fade out
  const isWeaver = c.calling === 'weaver';
  const [weaverShown, setWeaverShown] = useState(isWeaver);
  useEffect(() => {
    if (isWeaver) {
      setWeaverShown(true);
      return;
    }
    const t = setTimeout(() => setWeaverShown(false), 600);
    return () => clearTimeout(t);
  }, [isWeaver]);
  const visibleEdges = useMemo(
    () => TREE.edges.filter((e) => e.kind !== 'weaver' || isWeaver || weaverShown),
    [isWeaver, weaverShown],
  );
  const leaving = (kind: string) => kind === 'weaver' && !isWeaver;

  const status = (n: TreeNode) =>
    taken.has(n.id) ? 'taken' : whyNot(TREE, s, n, c.taken) === null ? 'available' : 'locked';
  const hovered = hover ? TREE.byId.get(hover) : null;
  const tip = hovered
    ? taken.has(hovered.id)
      ? (whyNotRemove(TREE, s, hovered.id) ?? 'Taken - click to remove')
      : (whyNot(TREE, s, hovered, c.taken) ?? 'Available - click to take')
    : null;

  /** Smoothly zoom onto element `k` (0-7), or back to the overview with null. */
  const focus = useCallback((k: number | null) => {
    if (k === null) {
      Object.assign(tgt.current, { cx: 0, cy: 0, s: 1 });
      setFocused(-1);
      return;
    }
    const a = deg(sectorCenter(k));
    Object.assign(tgt.current, {
      cx: FOCUS.radius * Math.cos(a),
      cy: FOCUS.radius * Math.sin(a),
      s: FOCUS.scale,
    });
    setFocused(k);
  }, []);

  // camera loop: exponential easing of the viewBox (jumps straight there under reduced motion)
  useEffect(() => {
    let raf = 0,
      last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const k = still ? 1 : 1 - Math.exp(-dt * 3.2);
      const cm = cam.current,
        t = tgt.current;
      cm.cx += (t.cx - cm.cx) * k;
      cm.cy += (t.cy - cm.cy) * k;
      cm.s += (t.s - cm.s) * k;
      camera.cx = cm.cx;
      camera.cy = cm.cy;
      camera.s = cm.s;
      const w = VIEW_W / cm.s,
        h = VIEW_H / cm.s;
      svgRef.current?.setAttribute('viewBox', `${cm.cx - w / 2} ${cm.cy - h / 2} ${w} ${h}`);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      resetCamera(); // leaving the tree: the sky behind the next screen must not keep the tree's zoom
    };
  }, []);

  // dev-only: `#focus=4` opens already focused on element 4 (for screenshots)
  useEffect(() => {
    const k = import.meta.env.DEV ? Number(/focus=(\d)/.exec(location.hash)?.[1]) : NaN;
    if (k >= 1 && k <= 8) focus(k - 1);
  }, [focus]);

  // keyboard: 1-8 focus an element, Esc or 0 returns to the overview (ignored while typing in a field)
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'SELECT' ||
        tag === 'TEXTAREA' ||
        ev.ctrlKey ||
        ev.metaKey ||
        ev.altKey
      )
        return;
      if (ev.key === 'Escape' || ev.key === '0') return focus(null);
      const k = Number(ev.key);
      if (k >= 1 && k <= 8) focus(k - 1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [focus]);

  // wheel zoom about the cursor, and drag to pan (4 px threshold separates a drag from a click)
  useEffect(() => {
    const svg = svgRef.current!;
    const toWorld = (x: number, y: number) => {
      const p = svg.createSVGPoint();
      p.x = x;
      p.y = y;
      return p.matrixTransform(svg.getScreenCTM()!.inverse());
    };
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const p = toWorld(ev.clientX, ev.clientY),
        t = tgt.current;
      const ns = clamp(t.s * Math.exp(-ev.deltaY * 0.0015), 0.8, 5);
      t.cx = clamp(p.x - (p.x - t.cx) * (t.s / ns), -440, 440);
      t.cy = clamp(p.y - (p.y - t.cy) * (t.s / ns), -440, 440);
      t.s = ns;
    };
    let drag: { x: number; y: number; moved: boolean } | null = null;
    const onDown = (ev: PointerEvent) => {
      drag = { x: ev.clientX, y: ev.clientY, moved: false };
      suppressClick.current = false;
    };
    const onMove = (ev: PointerEvent) => {
      if (!drag) return;
      const dx = ev.clientX - drag.x,
        dy = ev.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      // world units per screen pixel (the viewBox is fitted inside the element, so the tighter axis decides)
      const u = Math.max(VIEW_W / svg.clientWidth, VIEW_H / svg.clientHeight) / cam.current.s;
      const cx = clamp(cam.current.cx - dx * u, -440, 440),
        cy = clamp(cam.current.cy - dy * u, -440, 440);
      cam.current.cx = tgt.current.cx = cx;
      cam.current.cy = tgt.current.cy = cy;
      drag.x = ev.clientX;
      drag.y = ev.clientY;
    };
    const onUp = () => {
      if (drag?.moved) suppressClick.current = true;
      drag = null;
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    svg.addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    return () => {
      svg.removeEventListener('wheel', onWheel);
      svg.removeEventListener('pointerdown', onDown);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
    };
  }, []);

  return (
    <div className="tree-wrap">
      <svg
        ref={svgRef}
        className="tree"
        viewBox={`${-VIEW_W / 0.62 / 2} ${40 - VIEW_H / 0.62 / 2} ${VIEW_W / 0.62} ${VIEW_H / 0.62}`}
      >
        <defs>
          {Object.entries(TINTS).map(([k, col]) => (
            <radialGradient key={k} id={`halo-${k}`}>
              <stop offset="0%" stopColor="#ffffff" stopOpacity={0.95} />
              <stop offset="22%" stopColor={col} stopOpacity={0.55} />
              <stop offset="60%" stopColor={col} stopOpacity={0.12} />
              <stop offset="100%" stopColor={col} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        {/* decorative layer, beneath connections: faint rings and dividers, plus a glow behind each symbol clump */}
        <g className="deco">
          {ELEMENTS.map((el, k) => {
            const a = deg(sectorCenter(k));
            return (
              <circle
                key={el}
                className={`clump-glow${focused === k ? ' focused' : ''}`}
                cx={CLUMP_R * Math.cos(a)}
                cy={CLUMP_R * Math.sin(a)}
                r={92}
                fill={`url(#halo-${el})`}
              />
            );
          })}
          {/* one tinted zone per region, so inner / outer / boundary / elemental mastery read as separate areas */}
          {(Object.entries(BAND_EDGES) as [string, readonly [number, number]][]).map(
            ([name, [r0, r1]]) =>
              r0 === 0 ? (
                <circle key={name} className={`band-zone ${name}`} cx={0} cy={0} r={r1} />
              ) : (
                <circle
                  key={name}
                  className={`band-zone ${name}`}
                  cx={0}
                  cy={0}
                  r={(r0 + r1) / 2}
                  style={{ strokeWidth: r1 - r0 }}
                />
              ),
          )}
          {[40, 70, 100, 148, 178, 208, 252].map((r) => (
            <circle key={r} cx={0} cy={0} r={r} />
          ))}
          {Array.from({ length: 8 }, (_, k) => {
            const a = ((-90 + 22.5 + 45 * k) * Math.PI) / 180;
            return (
              <line
                key={k}
                x1={Math.cos(a) * 130}
                y1={Math.sin(a) * 130}
                x2={Math.cos(a) * 362}
                y2={Math.sin(a) * 362}
              />
            );
          })}
        </g>
        {/* text sits under edges and nodes */}
        <g className="labels">
          {ELEMENTS.map((el, k) => {
            const a = deg(sectorCenter(k)),
              cos = Math.cos(a);
            // the sideways labels (Earth, Air) start beyond their symbol and run outwards instead of centring on it
            const side = Math.abs(cos) > 0.9;
            return (
              <text
                key={el}
                x={side ? Math.sign(cos) * (LABEL_R + 24) : cos * LABEL_R}
                y={Math.sin(a) * LABEL_R}
                textAnchor={side ? (cos > 0 ? 'start' : 'end') : undefined}
                className={`el-label${focused === k ? ' focused' : ''}`}
                style={{ '--tint': TINTS[el] } as CSSProperties}
                onClick={() => focus(k)}
              >
                {EL_NAME[el]}
              </text>
            );
          })}
        </g>
        <g className="edges">
          {/* soft glow under connections between taken stars (strokes, not SVG filters, so straight lines still show) */}
          {visibleEdges.map((e) => {
            const on = taken.has(e.a) && taken.has(e.b);
            const a = TREE.byId.get(e.a)!,
              b = TREE.byId.get(e.b)!;
            return (
              <line
                key={`g-${e.a}-${e.b}`}
                className={`edge-glow${on ? ' on' : ''}${leaving(e.kind) ? ' leaving' : ''}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
              />
            );
          })}
          {visibleEdges.map((e) => {
            const a = TREE.byId.get(e.a)!,
              b = TREE.byId.get(e.b)!;
            const both = taken.has(a.id) && taken.has(b.id);
            return (
              <line
                key={`${e.a}-${e.b}`}
                className={`edge ${e.kind} ${both ? 'on' : ''}${leaving(e.kind) ? ' leaving' : ''}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                style={{
                  animationDelay: leaving(e.kind)
                    ? '0ms'
                    : `${Math.hypot(a.x + b.x, a.y + b.y) * 1.2}ms`,
                }}
                strokeDasharray={dash[e.kind]}
              />
            );
          })}
        </g>
        <g className="nodes">
          {TREE.nodes.map((n) => {
            const st = status(n);
            return (
              <g
                key={`${n.id}-${fx?.kind === 'refuse' && fx.id === n.id ? fx.n : ''}`}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover((h) => (h === n.id ? null : h))}
                onClick={() => {
                  if (!suppressClick.current) toggleNode(n.id);
                }}
                className={`nd ${st}${matches.has(n.id) ? ' match' : ''}${focused >= 0 && n.sector === focused ? ' in-focus' : ''} ${fx?.kind === 'refuse' && fx.id === n.id ? 'shake' : ''}`}
                style={{ cursor: 'pointer', animationDelay: `${Math.hypot(n.x, n.y) * 2.4}ms` }}
              >
                <circle cx={n.x} cy={n.y} r={14} fill="transparent" />
                <circle
                  className="halo"
                  cx={n.x}
                  cy={n.y}
                  r={n.kind === 'start' ? 34 : markerR(n) * 2.6 + 6}
                  fill={`url(#halo-${tintOf(n)})`}
                />
                <Marker n={n} cls={st} />
                {st === 'taken' && n.kind !== 'start' && (
                  <path
                    className="spark"
                    d={`M${n.x} ${n.y - 11}L${n.x + 2} ${n.y - 2}L${n.x + 11} ${n.y}L${n.x + 2} ${n.y + 2}L${n.x} ${n.y + 11}L${n.x - 2} ${n.y + 2}L${n.x - 11} ${n.y}L${n.x - 2} ${n.y - 2}Z`}
                  />
                )}
              </g>
            );
          })}
        </g>
        {fx && TREE.byId.get(fx.id) && (
          <circle
            key={fx.n}
            className={`fx ${fx.kind}`}
            cx={TREE.byId.get(fx.id)!.x}
            cy={TREE.byId.get(fx.id)!.y}
            r={9}
          />
        )}
      </svg>
      <div className="tree-search">
        <input
          type="search"
          value={query}
          placeholder="Search nodes"
          aria-label="Search nodes"
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="chips">
          {TOPIC_TAGS.map((t) => (
            <button
              key={t}
              className={`chip${chips.includes(t) ? ' on' : ''}`}
              aria-pressed={chips.includes(t)}
              onClick={() =>
                setChips((cs) => (cs.includes(t) ? cs.filter((x) => x !== t) : [...cs, t]))
              }
            >
              {t}
            </button>
          ))}
        </div>
        {searching && (
          <div className="found">
            {matches.size} {matches.size === 1 ? 'node' : 'nodes'} found
          </div>
        )}
      </div>
      <div className="tree-tools">
        <button onClick={() => focus(null)}>Overview</button>
        <span title="Click an element name or press 1-8 to focus · Esc for the overview · F or Alt+Enter for fullscreen · scroll to zoom, drag to pan">
          1-8 or click a name to focus · Esc overview · F fullscreen · scroll zoom · drag pan
        </span>
      </div>
      {hovered &&
        (() => {
          const info = describeNode(hovered, implementationFor(c.calling).affinityLabel(c));
          const st = status(hovered);
          const ability = DATA.abilities[hovered.id];
          return (
            <div className="tooltip">
              {ability && <div className="name">{ability.name}</div>}
              <div className="kind">{info.kind}</div>
              <div className="where">{info.where}</div>
              {ability && summaryFor(`node:${hovered.id}`) && (
                <AutoText className="summary">{summaryFor(`node:${hovered.id}`)}</AutoText>
              )}
              {ability && <AutoText className="text">{ability.text}</AutoText>}
              {ability?.kind === 'ability' && (
                <div className="muted">
                  {ability.action}, {ability.cost} chi
                </div>
              )}
              {variantsToShow(c, ability, shift).map((v) => {
                // a long element variant shows its summary first, then the full text
                const sum = summaryFor(`node:${hovered.id}:${v.element}`);
                return (
                  <div key={v.element}>
                    {sum && (
                      <AutoText className="summary">
                        <b>{EL_NAME[v.element]}.</b> {sum}
                      </AutoText>
                    )}
                    <AutoText className="variant">
                      <b>{EL_NAME[v.element]}.</b> {v.text}
                    </AutoText>
                  </div>
                );
              })}
              {info.note && <div className="muted">{info.note}</div>}
              <div className={`status ${st}`}>{tip}</div>
              <div className="id">
                #{NUMBERS.get(hovered.id)} · {hovered.id}
              </div>
            </div>
          );
        })()}
    </div>
  );
}
