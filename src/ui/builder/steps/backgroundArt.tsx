import type { ReactNode } from 'react';

export type ArtMotif =
  | 'candle'
  | 'mask'
  | 'dagger'
  | 'book'
  | 'shield'
  | 'crown'
  | 'anchor'
  | 'mountain'
  | 'hammer'
  | 'scroll'
  | 'coin'
  | 'leaf'
  | 'music'
  | 'emblem';

/** Id keywords to motif, first match wins. Ids look like "acolyte--phb" or "baldur-s-gate-sage--bgdia". */
const RULES: [RegExp, ArtMotif][] = [
  [/acolyte|luxonborn/, 'candle'],
  [/orzhov/, 'coin'],
  [/marine|sailor|shipwright|fisher|revelry|pirate/, 'anchor'],
  [/hermit|golgari|selesnya/, 'leaf'],
  [/criminal|operative|spy|urchin|faction-agent|myriad/, 'dagger'],
  [/charlatan|faceless|grinner|gambler|celebrity/, 'mask'],
  [/entertainer|prismari|rakdos|feylost/, 'music'],
  [/noble|courtier|azorius|inheritor/, 'crown'],
  [/soldier|legionnaire|veteran|mercenary|city-watch|knight|warden/, 'shield'],
  [/artisan|carver|crafter|engineer|izzet/, 'hammer'],
  [/merchant|intern|rewarded/, 'coin'],
  [/house-agent|plaintiff|investigator|official/, 'scroll'],
  [
    /sage|scholar|researcher|mage|student|philosopher|archaeolog|anthropolog|simic|cloistered|cobalt|haunted|lorehold|quandrix|silverquill/,
    'book',
  ],
  [/outlander|wanderer|far-traveler|folk-hero|giant|ruined|gruul/, 'mountain'],
];

/** The art for a background id; any id without a rule gets the generic emblem. */
export function artMotif(id: string): ArtMotif {
  const key = id.toLowerCase();
  return RULES.find(([re]) => re.test(key))?.[1] ?? 'emblem';
}

const ART: Record<ArtMotif, ReactNode> = {
  candle: (
    <>
      <path d="M24 5c-3 5 3 7 0 12c-3-5-3-7 0-12z" />
      <rect x="19" y="18" width="10" height="20" rx="1" />
      <path d="M14 42h20" />
    </>
  ),
  mask: (
    <>
      <path d="M10 14c0-4 6-8 14-8s14 4 14 8v8c0 10-6 18-14 18S10 32 10 22z" />
      <path d="M16 22q3-3 6 0M26 22q3-3 6 0M19 32q5 4 10 0" />
    </>
  ),
  dagger: (
    <>
      <path d="M24 4l5 18-5 4-5-4z" />
      <path d="M14 26h20" />
      <path d="M24 30v10" />
      <circle cx="24" cy="44" r="2" />
    </>
  ),
  book: (
    <>
      <path d="M8 10q8-3 16 2q8-5 16-2v28q-8-3-16 2q-8-5-16-2z" />
      <path d="M24 12v28" />
    </>
  ),
  shield: (
    <>
      <path d="M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11z" />
      <path d="M24 13v22M16 22h16" />
    </>
  ),
  crown: (
    <>
      <path d="M8 36l-2-22 10 8 8-14 8 14 10-8-2 22z" />
      <path d="M8 41h32" />
    </>
  ),
  anchor: (
    <>
      <circle cx="24" cy="10" r="4" />
      <path d="M24 14v28M14 22h20M10 32c0 6 6 9 14 9s14-3 14-9" />
    </>
  ),
  mountain: (
    <>
      <path d="M4 40l14-24 8 12 6-8 12 20z" />
      <path d="M18 16l3 4" />
    </>
  ),
  hammer: (
    <>
      <rect x="8" y="9" width="22" height="9" rx="1" />
      <path d="M19 18v23" />
      <path d="M14 41h10" />
    </>
  ),
  scroll: (
    <>
      <rect x="12" y="10" width="24" height="28" rx="2" />
      <path d="M12 10a3 3 0 0 0-3 3M36 10a3 3 0 0 1 3 3" />
      <path d="M18 18h12M18 24h12M18 30h8" />
    </>
  ),
  coin: (
    <>
      <circle cx="24" cy="24" r="16" />
      <circle cx="24" cy="24" r="10" />
      <path d="M24 18v12" />
    </>
  ),
  leaf: (
    <>
      <path d="M10 38C10 20 22 10 38 10c0 16-10 28-28 28z" />
      <path d="M10 38L28 20" />
    </>
  ),
  music: (
    <>
      <path d="M18 36V10l20-4v26" />
      <circle cx="13" cy="36" r="5" />
      <circle cx="33" cy="32" r="5" />
    </>
  ),
  emblem: (
    <>
      <path d="M24 4l20 20-20 20L4 24z" />
      <circle cx="24" cy="24" r="7" />
      <path d="M24 17v14M17 24h14" />
    </>
  ),
};

/** Vector art in currentColor, so the card's CSS sets the colour. */
export function BackgroundArt({ id }: { id: string }) {
  return (
    <svg
      className="bg-art"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      {ART[artMotif(id)]}
    </svg>
  );
}
