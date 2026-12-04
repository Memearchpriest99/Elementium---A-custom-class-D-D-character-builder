export const ELEMENTS = [
  'fire',
  'metal',
  'earth',
  'light',
  'water',
  'wood',
  'air',
  'dark',
] as const;
export type Element = (typeof ELEMENTS)[number];
export const BASE_ELEMENTS: Element[] = ELEMENTS.filter((e) => e !== 'light' && e !== 'dark');

/** Opposites sit across from each other on the wheel. A Weaver cannot pair opposite base elements (the Weaver Calling has no mix for them). */
export const OPPOSITE: Record<Element, Element> = {
  fire: 'water',
  water: 'fire',
  metal: 'wood',
  wood: 'metal',
  earth: 'air',
  air: 'earth',
  light: 'dark',
  dark: 'light',
};
export const areOpposite = (a: Element, b: Element): boolean => OPPOSITE[a] === b;
/** Whether two base elements form a legal Weaver pair (different, and not opposite). */
export const isWeaverPair = (a: Element, b: Element): boolean => a !== b && !areOpposite(a, b);

export const EL_NAME: Record<Element, string> = {
  fire: 'Fire',
  wood: 'Wood',
  earth: 'Earth',
  light: 'Light',
  water: 'Water',
  metal: 'Metal',
  air: 'Air',
  dark: 'Dark',
};

export const CALLINGS = ['master', 'weaver', 'spirit'] as const;
export type Calling = (typeof CALLINGS)[number];

export const SPECIALTY = [
  'Damage',
  'Control',
  'Defense',
  'Utility',
  'Healing',
  'Support',
  'Mobility',
  'Summoning',
];
export const SYMBOL = [
  'flame',
  'blade',
  'mountain',
  'sun',
  'wave',
  'tree',
  'wind',
  'crescent',
] as const;
export type SymbolName = (typeof SYMBOL)[number];

export type Band = 'inner' | 'outer' | 'ring' | 'element';

export const RINGS: { n: number; r: number; off: number; band: Band }[] = [
  { n: 1, r: 0, off: 0, band: 'inner' },
  { n: 4, r: 40, off: 0.5, band: 'inner' },
  { n: 9, r: 70, off: 0, band: 'inner' },
  { n: 16, r: 100, off: 0, band: 'inner' },
  { n: 16, r: 148, off: 0.5, band: 'outer' },
  { n: 20, r: 178, off: 0, band: 'outer' },
  { n: 24, r: 208, off: 0, band: 'outer' },
  { n: 32, r: 252, off: 0.5, band: 'ring' },
];
export const CLUMP_R = 318;
/** Radii of the faint outlines that separate the four regions (inner, outer, boundary, elemental mastery). */
export const BAND_EDGES = {
  inner: [0, 118],
  outer: [130, 220],
  ring: [234, 268],
  mastery: [281, 362],
} as const;
/** Inner nodes (start excluded) needed before leaving the inner band. Fixed balance value. */
export const INNER_REQ_N = 5;
/** Level at which a Weaver can take the Boundary wedges of their own two elements. */
export const WEAVER_RING_LEVEL = 15;
export const MAX_LEVEL = 20;

export const deg = (d: number) => (d * Math.PI) / 180;
export const norm = (a: number) => ((a % 360) + 360) % 360;
export const sectorOfAngle = (a: number) => Math.floor(norm(a + 90 + 22.5) / 45) % 8;
export const sectorCenter = (k: number) => -90 + 45 * k;
export const angDiff = (a: number, b: number) => {
  const d = Math.abs(norm(a) - norm(b));
  return Math.min(d, 360 - d);
};
export const signedDiff = (a: number, b: number) => norm(a - b + 180) - 180;

type Pair = [number, number];
type Sym = { pts: Pair[]; e: Pair[]; entr?: number[] };
const chain = (n: number): Pair[] => Array.from({ length: n - 1 }, (_, i): Pair => [i, i + 1]);

export const SYMBOLS: Record<SymbolName, Sym> = {
  flame: {
    pts: [
      [6, 36],
      [-11, 20],
      [-20, 0],
      [-17, -20],
      [0, -34],
      [17, -20],
      [18, 3],
      [10, 20],
      [0, -8],
    ],
    e: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 0],
      [8, 3],
      [8, 5],
    ],
  },
  tree: {
    pts: [
      [0, -36],
      [0, -19],
      [0, -2],
      [0, 15],
      [0, 32],
      [-17, 6],
      [-30, 18],
      [17, 6],
      [30, 18],
    ],
    e: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [2, 5],
      [5, 6],
      [2, 7],
      [7, 8],
    ],
  },
  mountain: {
    pts: [
      [0, 34],
      [-15, 11.3],
      [-30, -11.3],
      [-45, -34],
      [-15, -34],
      [15, -34],
      [45, -34],
      [30, -11.3],
      [15, 11.3],
    ],
    e: Array.from({ length: 9 }, (_, i): Pair => [i, (i + 1) % 9]),
    entr: [4, 5],
  },
  sun: {
    pts: [
      [0, 0],
      ...Array.from({ length: 8 }, (_, k): Pair => [
        30 * Math.cos(deg(45 * k)),
        30 * Math.sin(deg(45 * k)),
      ]),
    ],
    e: Array.from({ length: 8 }, (_, k): Pair => [0, k + 1]),
    entr: [0],
  },
  wave: {
    pts: [
      [-64, 0],
      [-46, 6],
      [-28, -4],
      [-10, 14],
      [8, -2],
      [26, 30],
      [46, 34],
      [60, 18],
      [48, 2],
    ],
    e: chain(9),
  },
  blade: {
    pts: [
      [0, 36],
      [0, 19],
      [0, 2],
      [-34, -15],
      [-17, -15],
      [0, -15],
      [17, -15],
      [34, -15],
      [0, -32],
    ],
    e: [
      [0, 1],
      [1, 2],
      [2, 5],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [5, 8],
    ],
  },
  wind: {
    pts: Array.from({ length: 9 }, (_, i): Pair => {
      const r = 12 + 3.2 * i,
        t = 1.25 * i;
      return [r * Math.cos(t), r * Math.sin(t)];
    }),
    e: chain(9),
  },
  crescent: {
    pts: [
      ...[80, 120, 160, 200, 240, 280].map((a): Pair => [
        36 * Math.cos(deg(a)) + 15,
        36 * Math.sin(deg(a)),
      ]),
      ...[95, 180, 265].map((a): Pair => [14 * Math.cos(deg(a)) + 15, 14 * Math.sin(deg(a))]),
    ],
    e: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [0, 6],
      [6, 7],
      [7, 8],
      [8, 5],
    ],
  },
};
