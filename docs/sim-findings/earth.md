# Earth Callings and the durability axis

Read when tuning Earth, its Callings or durability. Code: `src/sim/durability.ts`, `earthPlays.ts`, `earthReport.ts`, `earth.test.ts` (writes `docs/reports/Earth_Report.md`). Calling text: `masterCalling.json` (Sand, Glass, Space, Gravitation).

- Engine `defense` axis = damage the character does not take. Front-line model: `FRONT_SHARE` 0.5 of enemy damage, AC decides hits. Defenders: Fighter (plate and shield, AC 21 from L5), Barbarian (Bear Totem raging), Paladin (Lay on Hands, Shield of Faith). Earth = `EARTH_BASE_BUILD` (Mountain Hammer at L9, Sinkhole, Avalanche), medium armor, no shield (AC 17).
- **Why the Callings exist:** the tree alone is 0.65x/0.93x a Fighter's sustained damage at L5/L8 and loses 1.3x/1.7x the defenders' HP per fight. Roles: Sand (damage), Glass (damage, squishy), Space (support), Gravitation (tank). First use each combat is free for all four.
- **Finding:** from L11 Earth's Granite Ward saturates the durability model and Mountain Hammer puts the tree at 1.2x a Fighter, so with any Calling Earth was 1.4-1.55x a Fighter's sustained damage at L11-18. Both are mastery-clump nodes (Master ring, safe to change).
- **Applied:** Mountain Hammer = first earth bolt that hits each turn deals an extra 2d8 (tree 1.08-1.16x a Fighter); Granite Ward can never prevent more than the attack it was used against; Space's Fold also cuts one adjacent creature for the Strength modifier; Bedrock reduces the first hit each round by the level; Sinkhole 3d6, Avalanche 6d10.
- **User rule:** touch the shared tree as little as possible, since non-Masters reach it; the Master ring is fair game.
- **Open:** one-enemy durability saturates from L15 (Ward + Elemental Body with Bedrock, 0% loss; Ward alone loses 30-33%, like a Fighter). Re-checked after the once-per-fight pool: not a recast artifact, see `spirit.md`. Earth's Granite Ward + Ward Surge alone saturate at L11.
