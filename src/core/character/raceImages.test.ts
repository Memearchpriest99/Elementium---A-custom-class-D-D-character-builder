import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import races from '../../data/5e/races.json';
import { raceImageFor, raceImageManifest, racesWithoutImage } from './raceImages';

const DIR = 'src/assets/races';
const mains = [...new Set((races as { raceName: string }[]).map((r) => r.raceName))];

describe('race images', () => {
  it('the manifest is the single list: every file is listed, every listed file exists', () => {
    const listed = new Set(Object.values(raceImageManifest.images).map((i) => i.file));
    for (const f of listed) expect(existsSync(`${DIR}/${f}`), f).toBe(true);
    for (const f of readdirSync(DIR).filter((f) => /\.(png|jpe?g)$/.test(f)))
      expect(listed.has(f), f).toBe(true);
    for (const [race, key] of Object.entries(raceImageManifest.races))
      expect(raceImageManifest.images[key], race).toBeDefined();
  });

  it('Elf, Gith and Custom Lineage have images; subraces use the parent image', () => {
    for (const n of ['Elf', 'Gith', 'Custom Lineage']) expect(raceImageFor(n), n).not.toBeNull();
    expect(raceImageFor('Eladrin')?.key).toBe(raceImageFor('Elf')?.key);
    expect(raceImageFor('Githyanki')?.key).toBe(raceImageFor('Gith')?.key);
  });

  it('reports the main races that still have no image', () => {
    const missing = racesWithoutImage(mains);
    console.info(`${missing.length} main races without an image: ${missing.join(', ')}`);
    for (const n of missing) expect(mains).toContain(n);
    expect(missing).not.toContain('Elf');
    expect(missing, 'every main race has a portrait (ticket 19)').toEqual([]);
    expect(missing.length + mains.filter((n) => raceImageFor(n)).length).toBe(mains.length);
  });

  it('keeps the bundle small (portraits about 100 KB each)', () => {
    for (const f of readdirSync(DIR))
      expect(statSync(`${DIR}/${f}`).size, f).toBeLessThan(150 * 1024);
  });
});
