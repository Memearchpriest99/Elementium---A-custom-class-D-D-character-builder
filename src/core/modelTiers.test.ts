import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TIER_NAMES } from './imagegenTier';

// The tier list lives twice (Rust model_config.rs and TypeScript); this keeps the two from drifting apart.
describe('model tier list', () => {
  it('matches TIERS in src-tauri/src/model_config.rs (TIER_NAMES)', () => {
    const rs = readFileSync('src-tauri/src/model_config.rs', 'utf8');
    const m = /pub const TIER_NAMES: \[&str; \d+\] = \[([^\]]*)\]/.exec(rs)!;
    const rust = [...m[1]!.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
    expect([...TIER_NAMES]).toEqual(rust);
  });
});
