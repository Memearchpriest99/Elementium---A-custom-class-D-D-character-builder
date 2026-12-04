# Final fidelity judge 4 of the Elementium six-axis model (Round H only, light pass)

Scope: the four Round H text edits, priced against the frozen conventions table of `v2-judging-elementium-final2.md`. Only model files were edited (one label in `master.ts`); no design text, JSON or docx changed.

## Before / after (`pnpm sim:elementium`, 216 rows)

Full rows (the report's PASS verdict): 196 before, 196 after (Master 112, Weaver 61, Spirit 23 of 24). Cells in band (damage / survivability / support / control / mobility / utility, counted from the report ratios at 0.80-1.20 as printed): Master 119/116/118/114/120/120, Weaver 72/72/66/67/68/72, Spirit 24/23/24/24/24/24. Unchanged by the audit (only a label changed). 20 residual rows, as listed in Round H of `docs/class-design.md`.

## Findings

| # | Item | Text | Model | Verdict |
|---|---|---|---|---|
| 1 | Wood bolt L5-6 | "at levels 5 and 6 you gain them and the ally also gains half as many, rounded up" | Master `base.ts`: survivability `0.8 * prof * $P1`, support `0.75 * ceil(prof / 2) * $P1`. Weaver `weaver.ts` pureBolt: survivability `0.8 * prof`, support `0.75 * ceil(prof / 2)`, then the whole rider is scaled by `$P1` in `boltRider` | faithful; self 0.8 and ally 0.75 a point match the table; Master and pure Wood Weaver priced identically (the Weaver `$P1` is applied outside). Weaver text "works exactly as for a Master" agrees |
| 2 | Wyrmling Wings | "a flying speed equal to a fifth of your speed ... once per short rest" | `master.ts`: mobility `speed / 50` with `uses: short, n 1` (engine halves) | faithful (1 per 10 ft, halved like Slipstream, Stormstep, Windrunner half of fly 20). Stale label said "a quarter"; fixed to "a fifth" |
| 3 | Through the Mass, Bolt | "if it hits, the creature's speed is halved until the start of your next turn" | `master.ts` `twBolt('Mass', control '0.1 * enemyDpr * hit')` | faithful (halved 0.1, table row; the table's old "Mass 0.1" outlier note is now just the standard) |
| 4 | Lash Air, Whip Crack | "you can move up to 5 feet without provoking opportunity attacks" | `nodeAxes.json` inner-r3-00 `v.air.mobility = hit / 2` | faithful (self move 1 point a 10 ft, times hit, halved for 5 ft). The node is shared: Master Air and Weaver Air read the same variant (`nodes.ts` reads every element of the build), so they are priced identically |

## Model edits not tied to a Round H bullet

The four "Round H" markers (`base.ts` 233, `weaver.ts` 233, `master.ts` 672 and 840) are all tied to a bullet. `src/sim/v2` is untracked so no diff exists; nodeAxes.json carries no Round H marker and the Lash line is the only Round H entry found. The one edit of this audit is the Wings label (no price change).

## Text problems

None. Note only: the conventions table in final2 still lists "fly a quarter of your speed" and the "Mass 0.1" outlier; both are superseded by Round H (fifth, 0.1 standard). The class-design Round H header counts 196 which matches the report.
