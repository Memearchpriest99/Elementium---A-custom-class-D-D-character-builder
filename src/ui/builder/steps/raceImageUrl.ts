import { raceImageFor } from '../../../core/character/raceImages';

const urls = import.meta.glob<string>('../../../assets/races/*.{png,jpg,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Bundled URL of the race image, or null for the silhouette fallback. No network access. */
export function raceImageUrl(raceName: string): string | null {
  const img = raceImageFor(raceName);
  return img ? (urls[`../../../assets/races/${img.file}`] ?? null) : null;
}
