# Final fidelity judge 3 of the Elementium six-axis model (Round G only)

Scope: every old -> new bullet of `docs/class-design.md` "Round G" (about 40 items), checked against the CURRENT text (`elementium.json`, `masterCalling.json`, `abilities.json`, `Weaver_Draft.md`) and the model (`base.ts`, `master.ts`, `weaver.ts`, `nodeAxes.json`), priced from the frozen conventions table of `v2-judging-elementium-final2.md`. Only model files were edited. `src/sim/v2` is untracked in git, so there is no diff to compare: the "edits not tied to a text change" scan was done by listing every `Round G` marker in the model (all 27 tie to a bullet) and by file timestamps (`spirit.ts` was not touched by Round G).

## Before / after (`pnpm sim:elementium`, 216 rows)

| Group | Rows before | Rows after | Cells before (dmg / surv / sup / ctl / mob / util) | Cells after |
|---|---|---|---|---|
| Master (120) | 110 | 107 | 119 / 116 / 116 / 111 / 120 / 120 | 119 / 116 / 114 / 111 / 119 / 120 |
| Weaver (72) | 61 | 60 | 72 / 71 / 66 / 68 / 67 / 72 | 72 / 71 / 66 / 67 / 67 / 72 |
| Spirit (24) | 23 | 23 | 24 / 23 / 24 / 24 / 24 / 24 | same |
| All (216) | 194 | 190 | 215 / 210 / 206 / 203 / 211 / 216 | 215 / 210 / 204 / 203 / 210 / 216 |

The Round G headline (194; 215 / 210 / 206 / 203 / 211 / 216) was reproduced exactly. Four rows were lost by faithful repricing, none gained.

## Findings: every Round G bullet (text | model | verdict)

Contradictions section
1. Blade Swarm apex: "The first time you send your blades in each combat counts as using Blade Swarm." | Blade Swarm and Endless Armory support `4 * 0.75 / 3`, Cleaver body survivability `$EFF * prof / 3`, both on at L15 | faithful (once a combat = a third a round, the Fold convention; the Cleaver line is a Body line, `L14` flag).
2. Elemental Body / Redirect clarification | unchanged (Redirect 3 chi) | faithful.
3. Illusion Twist, Bolt: "the target, distracted by the image, has disadvantage on the first attack roll it makes before your next turn" | was `0.3 * $DPH * 0.5` (about 0.6 of `$ONE`, the discount belonged to the old "an enemy that can see the image") | **under**; fixed to `$ONE` (any one attack roll, as Cover tracks Ward control). Water+Air L5 / L8 control now 1.56 / 1.27 (L15 now passes: net 0 rows for that card, but L5 and L8 fail).
4. Time Ward Twist: "...gives the attacker disadvantage on its next attack roll against you before the end of its next turn" | `{ survivability: '$HOY * $ONE' }` | faithful. Pool check: the Ward + Twist piece is the plain Ward (`$WARDF`) plus the twist line, so it does not replace the Ward, it adds `$HOY * $ONE` for +1 chi; same price as Study Ward, Deflecting Ward, Sleight Ward ("next attack roll against you"). No hidden wrong price; the earlier "an additional PB" alternative would have been over (the text gives no extra reduction).
5. Featherstep: "you can move up to 5 feet without provoking opportunity attacks as part of the Ward" | `$HOY * 0.06 * $DPA` | faithful (half of Evasive Ward 10 ft).
6. Frozen/Rimed overlap | see Water | faithful.
7. Wood "keep the higher" | additive in the model | accepted simplification (unchanged).
8. Stale comments | fixed; one more stale double comment on the Rime control line removed in this audit.

Water
9. Water bolt: "chilled: its speed is reduced by 5 ft" | default `0.04 * enemyDpr * $P1` | faithful.
10. Rime: "Frozen for as long as it holds that many counters: its speed is halved" | `(0.1 * enemyDpr + ...) * cov / 3` | faithful.
11. Deep Winter: "each time a creature becomes Frozen, its next attack roll has disadvantage" | `$ONE / 3` inside the Rime line (times `cov / 3`) | faithful to the table row. Observation: a creature re-becomes Frozen only after a Shatter (which ends the rime), so the real count is one Freeze per Rimed creature per fight; `cov / 3` (mean over rounds 1-3) discounts it a second time. Mildly under (at most about 0.03 of Ice control); not changed, the table row is frozen.
12. Glacier apex: "Your AC bonus becomes +2" | apex survivability `acValue * 0.5`, ally +1 stays | faithful (the "gains a Hoarfrost counter" clause of the apex is not priced, no combat value).
13. Healing Blast "(2d4 at level 11)" | `4.5`-style `2 * 2.5 * (1 + (level >= 11)) * $EFF`, no L17 term | faithful. Mend "(2d8 at level 9)" | `(4.5 * (1 + (level >= 9)) + mod)` in the inner Mend and all its element variants, no L17 term anywhere in `nodeAxes.json` | faithful. No other node text mentions level 17.
14. Crimson Strings "speed is reduced by 10 feet (not for a willing ally)" | `pFail * E * (0.3 + 0.06)` | faithful.
15. Blood Ward Twist 10 ft | `MOVE` (`0.12 * $DPA`) | faithful.
16. Blood apex: "once per combat ... a hostile Strung creature up to 5 feet" | control `0.04 * enemyDpr / 3` (Marionette apex every turn is `0.04 * enemyDpr`) | faithful (re-axed correctly to control; the ally move and its support line are gone).

Wood
17. Wood bolt, "temporary hit points ... (do not stack; keep the higher; at levels 5 and 6 you and the ally each gain them), speed -5 ft (halved from level 5 to 10)" | Master: survivability `0.6 * prof * $P1`; L5-6 support `0.6 * prof * $EFF * $P1`; control 0.1 (levels 5-10) else 0.04 | **under at L5-6**: when both always gain them there is no either-or discount: you get the self rate 0.8 and the ally the table rate 0.75 a point (the 0.6 is the "you or one ally" price, and the ally line used 0.6 x 0.8 = 0.48). Fixed: L5-6 survivability `0.8 * prof * $P1`, support `0.75 * prof * $P1`. Effect: Wolf and Bear L5 support 1.05 -> 1.23 (both fail by 0.03). Levels 7+ and the control gating are faithful.
18. Weaver pure Wood ("works exactly as for a Master") | `survivability 0.6 * prof` and support `0.6 * prof * $EFF` at EVERY level | **extra** at levels 7+ (the ally line was never gated; Master has none there). Fixed to the same L5-6 gating and prices as the Master. No Weaver row changed.
19. Sap Bolt: "halves the speed ... and disadvantage on the next Dexterity saving throw" | `0.15 * $E` | faithful (0.1 + 0.05).

Metal and War
20. Vanguard's Cry apex: "doubled when a hostile creature is within 10 feet" | factor 1.75 from L15 (1.5 at 5 ft, 2 always before) | faithful (interpolation).
21. Whirling Guard "up to two blades" | `min(count, 2)` | faithful.

Fire
22. Arcane Brand 6 temporary hit points | `6 * 0.75 / 3` | faithful. Warding Circle -1 | `0.02 * $DPH` (0.05 x about 0.4 of the attacks, the final-audit scope) | faithful.
23. Ash Twist -1 (Bolt and Ward) | `0.05 * $DPH` (Ward also survivability) | faithful (Ward survivability kept from final 2).
24. Wyrmling Wings "a flying speed equal to a quarter of your speed" | flat mobility 1 | **under** at higher levels (the table row itself says fly 10-17 ft, 1 a ten feet; speed 50-70 gives 12.5-17.5 ft). Fixed: `speed / 40`. Dragon red L8 mobility 1.17 -> 1.21 (row lost by 0.01).

Earth
25. Prism Skin "reduced by 30 feet instead of halved" | 0.14 | faithful to the new row, but see conventions below.

Air
26. Air bolt: "from level 5 ... -1 penalty to the next attack roll" | control `0.04 * E + 0.05 * $DPH` from level 5 (Master, and `pureBolt` for Weavers; Duet reuses it) | faithful, gated at L5 correctly.
27. Resonance "+1 bonus to the first attack roll it makes each round" | `allies * allyPerAttack * (1 / 20 / allyHit)` | faithful (Unbalancing Bolt convention).
28. Boom speed halved / proficiency bonus | control `0.1`, body `prof` | faithful.
29. Mimic "a hit deals extra damage equal to your proficiency bonus" | `+ hit * prof` | faithful.

## The eight flagged items

1. Time Ward: faithful (no hidden wrong price; see 4 above).
2. Blade Swarm apex credit: faithful and consistent with "once per combat" (`/ 3`).
3. Blood apex control: faithful.
4. Wood bolt: master L5-6 under (fixed), Weaver pure Wood extra (fixed); control gating faithful.
5. Air bolt: faithful, Master and Weaver.
6. Rime / Deep Winter: faithful to the table; the once-per-Freeze price is slightly generous to under-pricing, not over (item 11).
7. Mend / Healing Blast: faithful for every build (inner Mend, its seven variants, Healing Blast, Restoration still has its own L15 / L19 dice).
8. New conventions rows: -30 ft at 0.14 is the only questionable one (below); Frozen disadvantage consistent; 5 ft once-per-combat move faithful; quarter-speed fly was under (fixed to scale with speed).

## Text and convention problems for the owner

- **Prism Skin "reduced by 30 feet" vs Pocket Space "reduced to 0 instead of halved"** are the same effect against a speed-30 enemy (the conventions table says "a creature of speed 30 loses all of it") yet are priced 0.14 and 0.2. Defensible only because faster creatures keep some speed. Repricing Prism to 0.2 loses 2 rows (Glass Mirror L15 / L18 control 1.24 / 1.28). Left at 0.14, flagged as a judgement call for the owner (either unify the wording or accept the gap).
- **Frozen**: "becomes Frozen" can only recur after a Shatter, which ends the rime; the Deep Winter clause is effectively once per Rimed creature. Wording is fine, the price is conservative.
- **Wood bolt text** (three level-gated clauses in one sentence) is hard to read; the "keep the higher" rule is redundant with 5e temporary hit points.
- Illusion Twist Bolt text is now sensible; the Weaver Wood Blast riders (temporary hit points per creature failing the save, `min(T, 3) * pFail`) look unintended in the Weaver `blastRider` scaling (pre-existing, not a Round G item, unchanged).

## Changes made (model only)

- `base.ts`: Wood bolt L5-6 survivability 0.8, support 0.75 (was 0.6 and 0.6 x 0.8).
- `weaver.ts`: pure Wood bolt, same L5-6 gating and prices (support was on at every level); Illusion Twist Bolt `0.3 * $DPH * 0.5` -> `$ONE`.
- `master.ts`: Wings mobility `1` -> `speed / 40`; stale Rime comment cleaned.

## Residual rows after (26 of 216; 4 new vs the Round G list)

New: Wolf and Bear L5 support 1.23; Water+Air L5 control 1.56 and L8 1.27 (Illusion); Dragon red L8 mobility 1.21. Gone: Water+Air L15 control. Unchanged from Round G: Metal L11 (Blade x2, Spearhead, Marshal), Space Rift L18, Anchor L5 / L15, Boom L5 / L8, Mimic L5, Weavers Fire+Metal L15, Fire+Wood L5, Fire+Air L8 / L18, Metal+Water L15, Metal+Air L8 / L18, Water+Wood L18, Water+Air L18, Wood+Air L8, Spirit chassis L15.

## Counts

Mismatches found: 4 (Master 2: Wood L5-6 under, Wings under; Weaver 2: Illusion under, pure Wood extra). By direction: under 3, extra 1, over 0, missing 0. Judgement flags (not changed): 2 (Prism 0.14, Deep Winter coverage). Text contradictions: 1 (Prism / Pocket Space wording).
