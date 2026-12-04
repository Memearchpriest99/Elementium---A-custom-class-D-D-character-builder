/** The fixed hit point value every level starts from (the average of a d8, rounded up). */
export const HP_FLOOR = 5;

/**
 * Rolls hit points for `count` levels: every level is reset to 5, then a d8 replaces it only when it
 * rolled higher, so each value is max(5, d8). `rng` returns [0, 1) and is injectable for tests.
 */
export function rollHpRolls(count: number, rng: () => number = Math.random): number[] {
  return Array.from({ length: Math.max(0, count) }, () => {
    const d8 = 1 + Math.floor(rng() * 8);
    return d8 > HP_FLOOR ? d8 : HP_FLOOR;
  });
}
