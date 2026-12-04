# Weaver Calling

Read when tuning the Weaver Calling. The design (four modes, 24 mix cards, Deepening, Bindings) is in `docs/design/Weaver_Draft.md` ("Stage 3" at the end has the verdicts and the proposed changes); the measured tables are `docs/reports/Weaver_Report.md` (rewritten by `src/sim/weaver.test.ts`). Code: `src/sim/weaverPlays.ts` (barrel over `src/sim/weaver/`: `rules.ts` the `WEAVER` knobs and `FIRST_DRAFT`, `mixes.ts` and `features.ts` the cards and Deepening, `kit.ts` `weaverKit`, `evaluate.ts` `evaluateWeaver`), `weaverReport.ts`, `weaver.test.ts`, `weaverCards.test.ts`.

## Sim setup
- Chassis: `WEAVER_BASE_BUILD` (`ElBuild` with `subclass: 'weaver'`, pool = level; the inner start, the Fire Damage clump and the first Boundary nodes). Yardsticks as for the Spirit: damage = mean of Fighter/Monk/Sorcerer/Wizard, healing and support = the six healers' mean.
- Each mode is a set of plays in the shared engine: free `Bolts (mode)`, `Bolts + Twist` (+1 chi), `Blast (+ Twist)`, `Ward (+ Twist)`; the engine picks the best per lane and per axis, so a Weaver's value on each axis is the best mode for it. The Binding's Body line is a separate 5-chi Bonus Action play (it only works inside Elemental Body); the L10 feature and L15 Apex are always on.
- Every card line is a first-pass estimate in damage-equivalent per round from shared helpers (`wardAdd`, `sup`, `onHit`... in `weaver/helpers.ts` and `primitives.ts`); several were lowered after the first run (Magnetism, Control, Enchantment, Smoke, Sap, Time, Explosion Twists) because they were worth more than a Ward per chi. **The card numbers are estimates: trust the relative findings below, not the third digit.**
- `WEAVER` holds every contested number; `resetWeaver()` restores the draft; `withKnobs` (in `weaverReport.ts`) prices a change. Not modelled: the Bend lines, the Utility Deepening features, ranges, the Body's own temporary hit points, the Twists' free chi inside Elemental Body (it roughly repays the Body's 5 chi).

## Verdicts of the first draft (kept for the record; `FIRST_DRAFT` in `weaver/rules.ts` reproduces them)
- In band (damage 0.99-1.47x, support 0.8-1.19x, healing at most 0.9x from L8).
- A Twist at +1 chi is bought only on the damage axis (a plain Ward is worth about 3x that per chi), so Tension Body, Fusion Body, Fusion Apex were worth 0.0 and the Tension L10 feature 0.6-0.7; a pure mode was 2.6 against a blend's 3.6; Fusion Body was a no-op; pair spreads 11-91%; Deepening features about +0.03 of a yardstick.

## Adopted rules (stage 3 changes, `WEAVER` defaults)
- **Combo:** `comboFree` 0.5 on Bolt and Blast Twists (`comboWard` false). With Ward Twists also at half price support peaks at 1.65x (Tension) and 1.57x (Fusion), too high; 0.33 on Action Twists only gives blend/pure 0.92 with Focus 0.5, 0.5 gives 1.07.
- **Focus:** `pureFocus` 0.5. Blend/pure: no Combo and no Focus 1.35, Focus alone 0.75, Combo alone 1.99, both 1.11.
- **Fusion Body** (`fusionBodyBoth`): both mixes' Twists on every Bolt or Blast use in Body (trimmed from Bolt, Blast or Ward, see "Fusion Body trim" below), priced as min(own, other) per axis over the Action's Bolt or Blast Twist. **Convergence** (`convergenceBolt`, `fusionOneDamage`): both Twists on Bolt, Blast and Ward for one chi, the larger damage only (both damages: Fusion peak 1.50x damage). Convergence at half chi would be 4.7/3.2 but support 1.67x. **Tension Body** (`tensionBodyShare` 0): Clash free of damage. **Breaking Point** (`cataclysmSecond` 0.25).
- **Four new cards** (Acoustics, Rust, Shrapnel, Explosion), see `docs/design/Weaver_Draft.md` cards 9, 17, 19, 20; parity 5.3, 3.6, 5.2 and 4.1. Rust is the weakest of the four (a reviewer priced it at about 3.3 and Acoustics' second-creature Twist is dead against one enemy); Shrapnel's Bolt chain is priced at half the formula after the reviewer found it 2x generous.
- Result: damage peak 1.43x, support 1.38x, healing 0.88x; the Body lines of Tension and Fusion price at 0.2-0.4 because the Body is modelled as a stand-alone 5-chi play.

## Sensitivities (`withKnobs`)
- `freeBoltTwist` (the first Twist each turn costs no chi): blends 7.5 against pure 2.6 (2.9x), Tension peaks at 1.52-1.54x damage and 1.57x support at L15. Too strong without trimming Clash.
- `pureFocus: 0.5` (half PB damage once a turn on pure bolts): pure 4.7, blend 3.6 (parity), damage peak +0.06.
- Free Clash chi (`clashFreeChi`) adds 13-17 at L10: far too strong. `convergenceChi` 0.5/0.25/0 gives 3.6-7.5/10-15/15-21 on the Fusion Apex: the curve is steep because the chi the day affords just covers one Twist a round.
- Offense and defense at full PB: offense +0.06 (damage peak 1.46x, past the band), defense +0.07 (safe).

## What-ifs (default OFF; `docs/reports/WhatIf_Report.md`, `src/sim/whatIf.test.ts`)
- **`WEAVER.bodyShared`** (with `bodyTwistRefund`): the Binding's Body line is one purchase with the chassis Body (5 chi minus three rounds of Twist chi, which the engine cannot make free, so the refund is taken off the Body's price; the Body's temporary hit points are in the same play, so the defense axis no longer buys two Bodies). The stand-alone pricing undervalued the lines: Body line total at L15, one enemy, 1.48/0.38/0.20 (Harmony/Tension/Fusion) became 8.3/3.1/5.6. Peaks (L15/18, one enemy) rise to damage 1.45-1.50x on all three Bindings (Fusion 1.50 at L15), support Harmony 1.37-1.39, Tension 1.25-1.36, **Fusion 1.64-1.72 (past the 1.45 band)**, healing at most 0.83. With only half the refund everything is back near the draft except damage 1.45-1.48x. Level 14 is not a sim level (15 is the first). Ranks change: Tension and Fusion swap on the Body line (Fusion now second), Harmony passes Tension on peak support.
- **`PARTY.mix = 'mixed'`** (`party.ts`): the three allies are the average of Fighter, Rogue, Cleric, Wizard counting attack-roll damage only (assumed shares 35% and 15% of a Fighter for the Cleric and Wizard). Allies' attack-roll damage falls about 40% (L15: 27.3 -> 16.8); advantage gain barely moves (0.35 -> 0.36). Only two Weaver cards swing: Magnetism -34% and Growth -16% (the to-hit and advantage riders); 21 of 24 move under 1%, mean -2%. Spirit: sacred-blade -17%, tomb -15%, the rest about 0%. Yardsticks fall faster than the Weaver (the six healers lean on ally buffs), so Weaver/Master support ratios rise 0.04-0.35 (Water Ice L5 1.34 -> 1.61). Not modelled: an ally healer making our healing redundant, riders that help allies' saves.

## Fusion Body trim (Bolt and Blast only; `WEAVER.fusionBodyWard` re-adds the Ward Twist as a what-if, default false; `src/sim/fusionBody.test.ts`)
The `bodyShared` what-if showed both Twists on every Ward lifting Fusion's support to 1.64-1.72x. Fusion Body is now "on a Bolt or a Blast" (`bodyTwistUses` in `weaver/kit.ts`); Tension Body keeps its Ward lane. Measured, mean of 12 pairs at L15 (Body line value, damage-equivalent per round) and peak ratios (largest over 12 pairs and four layouts; band: damage 0.8-1.45x, support 0.8-1.45x, healing at most about 0.9x):

| Fusion Body line (L15) | before (with Ward) | after (trim) |
|---|---:|---:|
| `bodyShared` OFF, 1 / 3 enemies | 0.20 / 0.30 | 0.11 / 0.12 |
| `bodyShared` ON, 1 / 3 enemies | 5.62 / 6.57 | 1.49 / 2.24 |

| Peak (damage / support) | L15 x1 | L15 x3 | L18 x1 | L18 x3 |
|---|---|---|---|---|
| Fusion OFF, before | 1.38 / 1.40 | 1.23 / 1.09 | 1.38 / 1.42 | 1.11 / 1.14 |
| Fusion OFF, after | 1.38 / 1.40 | 1.18 / 1.09 | 1.38 / 1.42 | 1.08 / 1.14 |
| Fusion ON, before | 1.50 / **1.64** | 1.32 / 1.21 | 1.48 / **1.72** | 1.17 / 1.33 |
| Fusion ON, after | 1.50 / **1.53** | 1.26 / 1.09 | 1.48 / **1.58** | 1.13 / 1.16 |
| Harmony OFF / ON (unchanged) | 1.40 / 1.07, 1.49 / 1.37 | 1.19 / 0.95, 1.25 / 1.16 | 1.38 / 1.11, 1.45 / 1.39 | 1.07 / 0.98, 1.12 / 1.22 |
| Tension OFF / ON (unchanged) | 1.43 / 1.25, 1.49 / 1.25 | 1.22 / 1.08, 1.27 / 1.08 | 1.38 / 1.34, 1.45 / 1.36 | 1.10 / 1.12, 1.14 / 1.15 |

Healing peaks: Fusion 0.38-0.39 OFF, 0.41-0.48 ON, unchanged by the trim (Harmony 0.35-0.58, Tension 0.33-0.83, all far under 0.9).

Verdict: with the Body priced as a separate play (OFF, the draft) Fusion is inside the band on every axis (support 1.40-1.42x, 0.03-0.05 under the ceiling). With a free Body (ON) it is inside on damage at L18 and three enemies but **still above the band on support against one enemy (1.53 at L15, 1.58 at L18, ceiling 1.45) and damage 1.50 at L15** (Harmony 1.49 and Tension 1.49 match it on damage). The trim removed about two thirds of the excess (0.19 and 0.27 above the ceiling became 0.08 and 0.13). Cause: Fusion's own support is already 1.40-1.42x without any Body line (Fuse and Convergence, the Apex's Ward Twist), so the Body's remaining Bolt and Blast Twists (support 0.8 at one enemy, 1.5 at three) push it over; with the line switched off (`fusionBodyBoth` false) the free Body adds nothing (1.396 / 1.423). Next lever if the Body is meant to be free: trim Convergence's Ward Twist (it is the support the base already carries), or make Fusion Body once per turn.

## Open
The Calling is wired (`weaverCalling.json`, `features.ts`, builder step, sheet, PDF page, docx). The card parity pass (spreads 2-24%, see `docs/design/Weaver_Draft.md` Stage 3) is done and was reviewed. Open: the Deepening features (about +0.03 of a yardstick each, small); parity outliers Shielding, Smoke, Time and Antimagic; Fusion's support with a free Body is still 1.53-1.58x against one enemy (see "Fusion Body trim"; the next lever is Convergence); Magnetism and Growth lean on allies' attack rolls (mixed-party what-if).

## Six-axis stage B note
Stage B of the six-axis pass (see `docs/class-design.md`, "Stage B: Weaver Calling") staggered the Weave Bend lines (A>B at L3, B>A at L7), halved Shielding's reduction, replaced Time's speed Bolt with a save penalty, and raised the control of nine Twists. The legacy `src/sim/weaver/` tables and `docs/reports/Weaver_Report.md` were not regenerated and still describe the previous card text. In the six-axis model Fusion's support median at L18 is 1.14x (Harmony 1.03x, Tension 1.07x), so the legacy Fusion peak does not reproduce.

## Round E3 note (six-axis pass, Weaver pairs)
Round E3 (`docs/class-design.md`, "Round E3: Weaver pairs") closed the support and control gaps of the 12 pairs with small riders on Bolt lines (an ally moving without opportunity attacks, half-modifier healing, save-penalty riders, ally advantage), re-priced four lines that were counted on the wrong axis (Mist, Charcoal, Time Ward, Growth reach) and raised five Deepening offense features to half PB plus 1. Two things worth knowing when pricing a Weaver line: a blend's Bolt effect **replaces** the element's own 0.04 rider, so control only rises when the card's Bolt is worth clearly more than 0.04 of an enemy round (and a Twist is chi-limited at L5-L8, so L5 control has to sit on the Bolt); and the engine buys a 2-chi Ward Twist whenever its value per use beats the plain Ward, even when that costs survivability, so a Ward Twist that only moves timing (Time) should not be credited. The legacy `src/sim/weaver/` card table was not touched: its roles still match `weaverCalling.json` (the card test only needs the primary role to agree) but it prices the text of before Stage B.
