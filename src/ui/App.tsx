import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { pool, spentOf } from '../core/rules';
import { treeStateOf } from '../core/character/character';
import { toggleFullscreen } from '../platform/files';
import { DATA, useStore } from '../state/store';
import { Builder } from './builder/Builder';
import { BurgerMenu, SaveBeforeLeaving, useCloseGuard } from './BurgerMenu';
import { MainMenu } from './MainMenu';
import { PlayScreen } from './play/PlayScreen';
import { Music } from './Music';
import { RoleProfile } from './RoleProfile';
import { Starfield } from './Starfield';
import { TreeSvg } from './TreeSvg';
import { ChakraLocked, chakraLocked } from './ChakraLocked';
import { dockFits } from './layout';
import './shell.css';
import './builder/steps/Tree.css';

// the sidebar width is kept as a fraction of the window, so a width chosen on one screen fits any other
const WIDTH_KEY = 'elementium.sidebarFraction';
const PROFILE_KEY = 'elementium.profileOpen';
/** The root font size in px (fluid, see `html` in styles.css); UI sizes below are in these units. */
const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
/** Default sidebar: 32 rem (640 px on a 1920 px screen), but never more than 40% of the window. */
const defaultFraction = () => Math.min(0.4, (32 * remPx()) / innerWidth);
const clampFraction = (f: number) =>
  Math.max(Math.min(0.6, (17 * remPx()) / innerWidth), Math.min(0.6, f));
const storedFraction = () => {
  try {
    const f = Number(localStorage.getItem(WIDTH_KEY));
    return f > 0 && f < 1 ? f : null;
  } catch {
    return null;
  }
};

/** A dock beside the tree: the six-axis radar of the current character, recomputed after every node click. */
function ProfileDock({ open, setOpen }: { open: boolean; setOpen: (o: boolean) => void }) {
  const c = useStore((s) => s.character);
  return (
    <div className="profile-dock">
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? 'Hide profile' : 'Role profile'}
      </button>
      {open && <RoleProfile c={c} d={DATA} compact />}
    </div>
  );
}

export function App() {
  const c = useStore((s) => s.character);
  const step = useStore((s) => s.step);
  const screen = useStore((s) => s.screen);
  // only the Chakra step has the tree beside the builder; other build steps use the full width
  const locked = chakraLocked(c);
  const showTree = screen === 'build' && step === 'tree';
  useCloseGuard();
  // null = never dragged: follow the default, which itself follows the window
  const [fraction, setFraction] = useState<number | null>(storedFraction);
  const [, setWinW] = useState(innerWidth);
  const side = Math.round(clampFraction(fraction ?? defaultFraction()) * innerWidth);
  const [dragging, setDragging] = useState(false);

  // profile dock: the user's choice wins; with no choice yet it opens only where it fits beside the tree
  const mainRef = useRef<HTMLElement>(null);
  const [dockChoice, setDockChoice] = useState<boolean | null>(() => {
    try {
      const v = localStorage.getItem(PROFILE_KEY);
      return v === '1' ? true : v === '0' ? false : null;
    } catch {
      return null;
    }
  });
  const [dockRoom, setDockRoom] = useState(true);
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setDockRoom(dockFits(el.clientWidth, el.clientHeight, remPx())),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, [showTree]);
  const chooseDock = (o: boolean) => {
    setDockChoice(o);
    try {
      localStorage.setItem(PROFILE_KEY, o ? '1' : '0');
    } catch {
      /* best-effort */
    }
  };
  const showDock = showTree;
  const dockOpen = showDock && (dockChoice ?? dockRoom);
  // F or Alt+Enter toggles fullscreen (F is ignored while typing in a field); the window starts fullscreen
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.repeat) return;
      if (ev.key === 'Enter' && ev.altKey && !ev.ctrlKey && !ev.metaKey) {
        ev.preventDefault();
        void toggleFullscreen();
        return;
      }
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
      if (ev.key.toLowerCase() === 'f') void toggleFullscreen();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  // drag the sidebar's right edge to resize it
  useEffect(() => {
    if (!dragging) return;
    const onMove = (ev: PointerEvent) => setFraction(clampFraction(ev.clientX / innerWidth));
    const onUp = () => setDragging(false);
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    return () => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
    };
  }, [dragging]);
  useEffect(() => {
    if (dragging) return;
    try {
      if (fraction === null) localStorage.removeItem(WIDTH_KEY);
      else localStorage.setItem(WIDTH_KEY, String(fraction));
    } catch {
      /* best-effort */
    }
  }, [dragging, fraction]);
  // re-render on resize so the sidebar (a fraction of the window, with rem-based limits) follows it
  useEffect(() => {
    const onResize = () => setWinW(innerWidth);
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, []);

  const total = pool(treeStateOf(c)),
    left = total - spentOf(c.taken);
  // one Music for every screen, always at the same place in the tree, so a screen change never restarts the track
  const shell = (body: ReactNode) => (
    <>
      <Starfield dimStrings={showTree} />
      {body}
      <Music />
      <SaveBeforeLeaving />
    </>
  );

  if (screen !== 'build' || !showTree)
    return shell(
      <div className="app solo">
        {screen !== 'menu' && <BurgerMenu />}
        {screen === 'menu' ? <MainMenu /> : screen === 'play' ? <PlayScreen /> : <Builder />}
      </div>,
    );

  return shell(
    <div
      className="app"
      style={
        { '--side-w': `${side}px`, userSelect: dragging ? 'none' : undefined } as CSSProperties
      }
    >
      <BurgerMenu />
      <Builder />
      <div
        className={`resizer${dragging ? ' drag' : ''}`}
        onPointerDown={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDoubleClick={() => setFraction(null)}
        title="Drag to resize the sidebar (double-click to reset)"
      />
      <main ref={mainRef} className={dockOpen ? 'dock-open' : undefined}>
        <div className="hud">
          <span className={left > 0 ? 'hud-glow' : undefined}>
            Chakra points <b>{left}</b>
          </span>
        </div>
        <TreeSvg />
        {locked && <ChakraLocked />}
        {showDock && <ProfileDock open={dockOpen} setOpen={chooseDock} />}
      </main>
    </div>,
  );
}
