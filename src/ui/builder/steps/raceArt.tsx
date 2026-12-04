import { type ReactNode } from 'react';

/**
 * Small vague vector depictions for the race cards. Each one shows a single signature trait of the main race
 * (beak, horns, pointed ears, beard...) on a plain head-and-shoulders silhouette. Drawn with currentColor, no images.
 */

type Signature =
  | 'beak'
  | 'halo'
  | 'horns'
  | 'snout'
  | 'frog'
  | 'wings'
  | 'ears'
  | 'beard'
  | 'gnome'
  | 'halfling'
  | 'tusks'
  | 'genasi'
  | 'mountain'
  | 'cat'
  | 'horse'
  | 'fins'
  | 'shell'
  | 'blob'
  | 'skull'
  | 'mech'
  | 'trunk'
  | 'insect'
  | 'generic';

/** Ordered rules: the first match on the lower-cased main race name wins. Unknown races get the generic silhouette. */
const RULES: [RegExp, Signature][] = [
  [/aarakocra|kenku|owlin/, 'beak'],
  [/aasimar|astral elf/, 'halo'],
  [/tiefling|minotaur|satyr|verdan/, 'horns'],
  [/dragonborn|kobold|lizardfolk|troglodyte|yuan-ti|gnoll/, 'snout'],
  [/grung|bullywug/, 'frog'],
  [/fairy|hadozee/, 'wings'],
  [/elf|eladrin|shadar|gith|harengon/, 'ears'],
  [/dwarf|duergar/, 'beard'],
  [/gnome/, 'gnome'],
  [/halfling/, 'halfling'],
  [/orc/, 'tusks'],
  [/goblin/, 'ears'],
  [/genasi/, 'genasi'],
  [/goliath/, 'mountain'],
  [/tabaxi|leonin|shifter/, 'cat'],
  [/centaur/, 'horse'],
  [/merfolk|triton|locathah|simic|kuo-toa/, 'fins'],
  [/tortle/, 'shell'],
  [/plasmoid/, 'blob'],
  [/skeleton|zombie|dhampir|reborn/, 'skull'],
  [/warforged/, 'mech'],
  [/loxodon/, 'trunk'],
  [/thri-kreen/, 'insect'],
];

export function raceSignature(raceName: string): Signature {
  const name = raceName.toLowerCase();
  return RULES.find(([re]) => re.test(name))?.[1] ?? 'generic';
}

const HEAD = <circle cx="32" cy="26" r="11" />;
const SHOULDERS = <path d="M13 60 Q13 41 32 41 Q51 41 51 60" />;

const EXTRA: Record<Signature, ReactNode> = {
  generic: <></>,
  beak: <path d="M42 24 L53 28 L42 32 Z" fill="currentColor" />,
  halo: <ellipse cx="32" cy="6" rx="11" ry="3" />,
  horns: (
    <>
      <path d="M24 17 Q20 6 26 4" />
      <path d="M40 17 Q44 6 38 4" />
    </>
  ),
  snout: <ellipse cx="41" cy="30" rx="7" ry="5" />,
  frog: (
    <>
      <circle cx="25" cy="16" r="4" />
      <circle cx="39" cy="16" r="4" />
    </>
  ),
  wings: (
    <>
      <path d="M16 40 Q2 30 6 14 Q18 22 20 40" />
      <path d="M48 40 Q62 30 58 14 Q46 22 44 40" />
    </>
  ),
  ears: (
    <>
      <path d="M22 22 L10 12 L23 17" />
      <path d="M42 22 L54 12 L41 17" />
    </>
  ),
  beard: <path d="M24 32 Q32 54 40 32" />,
  gnome: <path d="M21 17 L32 0 L43 17 Z" />,
  halfling: <path d="M21 20 Q32 8 43 20 Q38 14 32 15 Q26 14 21 20 Z" fill="currentColor" />,
  tusks: (
    <>
      <path d="M26 35 L24 29 L29 34" />
      <path d="M38 35 L40 29 L35 34" />
    </>
  ),
  genasi: <path d="M6 34 Q16 12 26 30 T46 26 T60 36" />,
  mountain: (
    <path
      d="M2 62 L20 30 L30 44 L40 28 L62 62 Z"
      opacity="0.35"
      fill="currentColor"
      stroke="none"
    />
  ),
  cat: (
    <>
      <path d="M22 20 L20 8 L30 16" />
      <path d="M42 20 L44 8 L34 16" />
      <path d="M46 30 L56 28 M46 34 L56 36" />
    </>
  ),
  horse: (
    <>
      <path d="M24 17 L24 2 L30 15" />
      <path d="M40 17 L40 2 L34 15" />
    </>
  ),
  fins: (
    <>
      <path d="M21 22 L8 26 L21 30" />
      <path d="M43 22 L56 26 L43 30" />
    </>
  ),
  shell: <path d="M8 56 Q8 36 32 36 Q56 36 56 56 Z" />,
  blob: (
    <path d="M18 30 Q14 20 24 16 Q32 10 40 16 Q52 20 46 32 Q52 46 40 46 Q32 52 24 46 Q12 44 18 30 Z" />
  ),
  skull: (
    <>
      <path d="M24 20 Q24 13 32 13 Q40 13 40 20 L40 30 L24 30 Z" />
      <circle cx="28" cy="23" r="1.6" fill="currentColor" />
      <circle cx="36" cy="23" r="1.6" fill="currentColor" />
    </>
  ),
  mech: (
    <>
      <rect x="22" y="15" width="20" height="22" rx="2" />
      <circle cx="26" cy="20" r="1" fill="currentColor" />
      <circle cx="38" cy="20" r="1" fill="currentColor" />
    </>
  ),
  trunk: <path d="M32 33 Q32 46 26 50 Q24 46 30 40" />,
  insect: (
    <>
      <path d="M26 16 L20 4" />
      <path d="M38 16 L44 4" />
    </>
  ),
};

/** The race's signature depiction, sized to a card. The head and shoulders are the same for every race. */
export function RaceArt({ raceName }: { raceName: string }) {
  const sig = raceSignature(raceName);
  const head = sig === 'mech' ? null : HEAD;
  return (
    <svg
      className="race-art"
      viewBox="0 0 64 64"
      role="img"
      aria-label={`${raceName} depiction`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {SHOULDERS}
      {head}
      {EXTRA[sig]}
    </svg>
  );
}
