/** Types of scripts/sim-builds-core-migrate.mjs for the test that checks the build JSON is already migrated. */
export function splitSurvivability(expr: string): { kept: string; cut: string[] };
export function dedupeSpells(b: unknown): number;
export function migrateBuild(b: unknown): number;
export function migrateOverrides(file: string, write: boolean): number;
export function migrateFile(file: string, write: boolean): number;
export const NEEDS_ATTACK: Set<string>;
