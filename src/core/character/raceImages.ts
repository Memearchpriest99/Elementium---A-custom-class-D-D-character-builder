import { z } from 'zod';
import manifestJson from '../../data/raceImages.json';

/**
 * The single list of bundled race portraits (src/data/raceImages.json, files in src/assets/races/, built by
 * scripts/build-race-images.py). A main race name maps to one image key; subraces and variants share their parent's
 * image through the `races` table. A race with no entry has no image yet and shows the silhouette (raceArt.tsx).
 */
const ImageSchema = z.object({
  file: z.string().min(1),
  /** original picture the file was cropped from (repo-relative), used by the build script */
  source: z.string().optional(),
  /** face-focused crop [x, y, width, height] in source pixels */
  crop: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
});
const ManifestSchema = z.object({
  images: z.record(z.string(), ImageSchema),
  races: z.record(z.string(), z.string()),
});

export type RaceImage = z.infer<typeof ImageSchema> & { key: string };

export const raceImageManifest = ManifestSchema.parse(manifestJson);

/** The bundled image for a main race name, or null when the race has no image yet (silhouette fallback). */
export function raceImageFor(raceName: string): RaceImage | null {
  const key = raceImageManifest.races[raceName];
  const img = key ? raceImageManifest.images[key] : undefined;
  return img && key ? { ...img, key } : null;
}

/** Main race names (from a race list) that have no image yet. */
export function racesWithoutImage(raceNames: Iterable<string>): string[] {
  return [...new Set(raceNames)].filter((n) => raceImageFor(n) === null).sort();
}
