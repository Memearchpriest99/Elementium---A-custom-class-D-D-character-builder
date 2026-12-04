import { useEffect, useRef, useState } from 'react';
import { listMusic, musicSrc } from '../platform/music';

const AUTO_FADE = 5; // seconds of overlap when a track ends on its own
const SKIP_FADE = 1.5; // seconds of overlap when skipping with the buttons

interface Track {
  url: string;
  title: string;
}

/** Titles come from the file name without its extension ("Insight XX.mp3" -> "Insight XX"). */
const toTrack = (path: string): Track => ({
  url: musicSrc(path),
  title: (path.split(/[\\/]/).pop() ?? path).replace(/\.mp3$/i, ''),
});

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
const PATHS = {
  prev: 'M6 6h2v12H6zM20 6v12L9.5 12z',
  next: 'M16 6h2v12h-2zM4 6l10.5 6L4 18z',
  play: 'M7 4.5v15l13-7.5z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  sound:
    'M3 9v6h4l5 4V5L7 9zM15.5 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2zM18 6a8.5 8.5 0 0 1 0 12l-1.4-1.4a6.5 6.5 0 0 0 0-9.2z',
  muted:
    'M3 9v6h4l5 4V5L7 9zM16 9.4l1.4-1.4 2.1 2.1 2.1-2.1L23 9.4 20.9 11.5 23 13.6l-1.4 1.4-2.1-2.1L17.4 15 16 13.6l2.1-2.1z',
};

/**
 * Background music from the bgm folder: shuffled once at launch, played in that order with a cross-fade
 * between tracks (two audio elements swap roles), and looped back to the first track after the last.
 */
export function Music() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const els = useRef<(HTMLAudioElement | null)[]>([null, null]);
  const live = useRef(0); // which element carries the current track
  const fade = useRef<{ timer: number } | null>(null);
  const state = useRef({ tracks, idx, playing });
  state.current = { tracks, idx, playing };

  useEffect(() => {
    listMusic()
      .then((files) => setTracks(shuffle(files.map(toTrack))))
      .catch(() => {});
  }, []);

  const endFade = () => {
    if (fade.current) clearInterval(fade.current.timer);
    fade.current = null;
    const cur = els.current[live.current],
      old = els.current[1 - live.current];
    if (cur) cur.volume = 1;
    if (old) {
      old.pause();
      old.volume = 0;
    }
  };

  /** Cross-fade to track `to` over `seconds` (0 = straight cut). Stays paused if the player is paused. */
  const goTo = (to: number, seconds: number) => {
    const { tracks: list, playing: on } = state.current;
    const track = list[to];
    if (!track) return;
    endFade();
    const old = els.current[live.current]!,
      next = els.current[1 - live.current]!;
    live.current = 1 - live.current;
    next.src = track.url;
    next.volume = seconds > 0 ? 0 : 1;
    setIdx(to);
    if (!on) {
      old.pause();
      return;
    }
    next.play().catch(() => {});
    if (seconds <= 0) {
      old.pause();
      return;
    }
    // a timer, not requestAnimationFrame: frames pause in a hidden window and the fade would never finish
    const t0 = performance.now();
    const tick = () => {
      const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
      next.volume = k;
      old.volume = 1 - k;
      if (k >= 1) endFade();
    };
    fade.current = { timer: window.setInterval(tick, 50) };
  };
  const step = (by: number, seconds: number) => {
    const n = state.current.tracks.length;
    goTo((state.current.idx + by + n) % n, seconds);
  };

  // load the first track once the list is known
  useEffect(() => {
    const a = els.current[live.current];
    if (!a || !tracks[0]) return;
    a.src = tracks[0].url;
    a.volume = 1;
    if (state.current.playing)
      a.play().catch(() => {
        /* autoplay blocked: the first click or key press below starts it */
      });
  }, [tracks]);

  useEffect(() => {
    for (const a of els.current) if (a) a.muted = muted;
  }, [muted]);

  const toggle = () => {
    const next = !playing;
    state.current.playing = next;
    setPlaying(next);
    endFade();
    const a = els.current[live.current];
    if (next) a?.play().catch(() => {});
    else a?.pause();
  };

  // start on the first user gesture if autoplay was refused
  useEffect(() => {
    const kick = () => {
      const a = els.current[live.current];
      if (state.current.playing && a?.paused && a.src) a.play().catch(() => {});
    };
    addEventListener('pointerdown', kick, { once: true });
    addEventListener('keydown', kick, { once: true });
    return () => {
      removeEventListener('pointerdown', kick);
      removeEventListener('keydown', kick);
    };
  }, []);

  // begin the next track's fade-in as the current one nears its end; `ended` is the fallback when no fade ran
  const onTime = (i: number) => {
    const a = els.current[i]!;
    if (i !== live.current || !state.current.playing || !a.duration) return;
    if (a.duration - a.currentTime <= AUTO_FADE) step(1, AUTO_FADE);
  };
  const onEnded = (i: number) => {
    if (i === live.current && state.current.playing) step(1, 0);
  };

  const track = tracks[idx];
  if (!track) return null;
  return (
    <div className="music">
      {[0, 1].map((i) => (
        <audio
          key={i}
          ref={(el) => {
            els.current[i] = el;
          }}
          preload="auto"
          onTimeUpdate={() => onTime(i)}
          onEnded={() => onEnded(i)}
        />
      ))}
      <span className="title" title={track.title}>
        {track.title}
      </span>
      <button onClick={() => step(-1, SKIP_FADE)} title="Previous song" aria-label="Previous song">
        <Icon d={PATHS.prev} />
      </button>
      <button
        onClick={toggle}
        title={playing ? 'Pause' : 'Resume'}
        aria-label={playing ? 'Pause' : 'Resume'}
      >
        <Icon d={playing ? PATHS.pause : PATHS.play} />
      </button>
      <button onClick={() => step(1, SKIP_FADE)} title="Next song" aria-label="Next song">
        <Icon d={PATHS.next} />
      </button>
      <button
        onClick={() => setMuted((m) => !m)}
        title={muted ? 'Unmute' : 'Mute'}
        aria-label={muted ? 'Unmute' : 'Mute'}
      >
        <Icon d={muted ? PATHS.muted : PATHS.sound} />
      </button>
    </div>
  );
}
