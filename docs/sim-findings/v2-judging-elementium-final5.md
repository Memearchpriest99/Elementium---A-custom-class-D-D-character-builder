# Final fidelity judge 5 of the Elementium six-axis model (Round I only)

Scope: the nine Round I text edits of `docs/class-design.md`, checked against the CURRENT text (`masterCalling.json`, `spiritCalling.json`, `abilities.json`, `Weaver_Draft.md`, `weaverCalling.json`) and the model, priced from the frozen conventions table of `v2-judging-elementium-final2.md`. Only model files were edited (`spirit.ts` one price, `weaver.ts` one comment). `src/sim/v2` is untracked, so no diff exists; the "edits not tied to a bullet" scan used the `Round I` markers and file timestamps.

## Before / after (`pnpm sim:elementium`, 216 rows)

| Group | Rows before | Rows after | Cells before (dmg / surv / sup / ctl / mob / util) | Cells after |
|---|---|---|---|---|
| Master (120) | 115 | 115 | 120 / 116 / 117 / 115 / 120 / 120 | same |
| Weaver (72) | 70 | 70 | 72 / 72 / 71 / 71 / 71 / 72 | same |
| Spirit (24) | 24 | 23 | 24 / 24 / 24 / 24 / 24 / 24 | 24 / 23 / 24 / 24 / 24 / 24 |
| All (216) | 209 | 208 | 216 / 212 / 212 / 210 / 215 / 216 | 216 / 211 / 212 / 210 / 215 / 216 |

The Round I headline (209; 216/212/212/210/215/216) was reproduced exactly. One row was lost by a faithful repricing (item 5).

## Findings: every Round I item (text | model | verdict)

1. **Weave rule.** Text (`weaverCalling.json` Weave): "Evasive Ward, Gale Ward and Windrunner work for you only if Air is the first element of your pair." | `nodes.ts`: `AIR_FIRST_ONLY` = `outer-air-mobility-d` (Evasive Ward), `element-ring-air-2` (Gale Ward), `outer-air-mobility-g` (Windrunner), skipped when `subclass === 'weaver' && c.el1 !== 'air'` | **faithful** to the text. The ids are the right three nodes (checked against `abilities.json`). "First element" = `el1` (Character `el1`, `builds.ts` order; the Weaver's main ability element is the separate `mainElement`, which may be el1 or el2). Coverage gap, see below.
2. **Illusion Twist Bolt.** Text: "takes a penalty equal to your PB to the first attack roll it makes before your next turn" | `weaver.ts` `card('water>air')`: `ctl('0.05 * prof * $DPH')` | **faithful** (the -N penalty row, 0.05 N x `$DPH`, N = PB; same form as Ash Twist and Rattling Bolt).
3. **Sound, Resonance.** Text: "extra thunder damage equal to your proficiency bonus. From level 5 to level 10, a resonating creature's speed is also reduced by 5 feet." | `master.ts`: damage `$P1 * (prof + floor(prof/3) from L7)`, control `0.04 * $E` for `L >= 5 && L < 11` | **faithful** (-5 ft row 0.04; level gate matches "5 to 10"; Perfect Pitch's third of PB kept).
4. **Trickery, Mirage.** Text: "first time you use Mirage in each combat, one ally ... half your proficiency bonus (rounded up)" temporary hit points | `master.ts` support `... + 0.75 * ceil(prof/2) / 3` | **faithful**. Mirage is a `rounds: 3` piece, so the `/ 3` is exactly one use per cast (the same rule as Body's `(2 * level) / 3`), at the ally rate 0.75.
5. **Spirit, Equilibrium.** Text: "You gain temporary hit points equal to twice your proficiency bonus when you use it." (bonus action, 5 chi, once per long rest) | `spirit.ts` was survivability `0.8 * 2 * prof` inside a `rounds: 3` piece with `uses: long` | **over (x3)**. In this engine a piece's `per` values are per round and are multiplied by `rounds` (engine.ts: `perRound * min(rounds, ...)`), so a one-off lump in a 3-round piece is counted three times; Body (`2 * level / 3`), Mirage and Blade Swarm all divide by 3. The long-rest factor (x 1/6, `compile.ts`) is already applied to the whole piece, so no extra once-per-use discount is owed. Fixed to `0.8 * 2 * prof / 3`. Effect: the chassis-only Spirit L15 survivability falls from 0.80 (an edge cell, 83.0 against 82.5) to 0.79, so that row fails again (209 -> 208). The text price (0.8 a point, twice PB) is right; the pass was bought by the triple count.
6. **Weaver Body temporary hit points.** Text: "While you are in Elemental Body ... the first Weave Twist you use in it each combat also gives you temporary hit points equal to half your PB (rounded up)" | `weaver.ts`: free piece, from L14, survivability `0.8 * ceil(prof/2) / 3` (rounds 1, so the `/ 3` is the once-per-combat third of the rounds) | **faithful** in price (0.8 self). Structurally slightly extra: it is a separate free piece, not conditioned on Body being cast (Body is cast once a fight by the engine anyway, so no measurable difference) and not on a Twist being used. The comment said "enter Body"; corrected to the Twist wording. No numeric change.
7. **Smoke Twist Bolt.** Text: "disadvantage on attack rolls against creatures more than 10 feet away, and its speed is reduced by 5 feet, until your next turn" | `weaver.ts`: `ctl('0.25 * $DIS + 0.04 * $E')` | **faithful** (-5 ft row).
8. **Tempered Mend.** Text (`abilities.json`): "it also gains +1 AC until the end of its next turn" | `nodeAxes.json` Mend, metal variant support `acValue` | **faithful** (same price as Tempered Guard, Rally, +1 AC to the end of its next turn). Banner of Iron / Shared Resolve unchanged.
9. **Acoustics Bolt.** Text: "you and each ally within 10 feet of you have advantage on the next Wisdom saving throw ..." (no ally move) | `weaver.ts` `air>metal` bolt `sup('0.04 * $E')`, no `moveAlly` | **faithful** (ally save advantage 0.04, the Charcoal convention).

Counts: 9 items, 1 mismatch (item 5, over), 0 under, 0 extra (one structural note, item 6), 0 missing.

## Edits in the model not tied to a Round I bullet

All `Round I` markers (`master.ts` 898 and 946, `nodes.ts` 13, `spirit.ts` 371, `weaver.ts` 108, 221, 261, 428) map to a bullet; the Tempered Mend change in `nodeAxes.json` has no marker (the file carries none by design) but is bullet 8. `base.ts` was modified at 15:26, after Final 4 and with no `Round I` marker; I could not find which line (the file is untracked and every `Round` comment in it is E1/G/H). The file is otherwise consistent with the text (checked Stride, Body, Wood bolt), so it is reported, not changed.

## The Air-first Weaver loophole (item 1 coverage)

The 12 representative Weavers are built in `BASE_ELEMENTS` order (`a` before `b`), and `isWeaverPair` is symmetric, so Air is always the SECOND element (fire+air, metal+air, water+air, wood+air) and the main element is el1. No Air-first Weaver is simulated. The rule therefore is applied only where it removes nodes, and the other half (Air first) is untested. Evaluated with a throwaway script (deleted), the 4 Air-first pairs (air+fire, air+metal, air+water, air+wood), L5, 8, 11, 15, 18, same path generator, same Calling picks, two ways to choose the main element:

**A. Air first and Air main** (`mainElement` air: no Stride bonus-action move, smaller speed step; the path takes no Air nodes before L15): all 20 rows fail. Mobility 0.43 to 0.76 at every level of every pair (0.56 / 0.43 / 0.44 / 0.64-0.76 / 0.56-0.67 at L5 / 8 / 11 / 15 / 18). Other failures: air+water support 0.78 (L8), control 1.33 (L11), support 1.46 and control 1.36 (L15), support 1.38 and control 1.26 (L18); air+wood support 1.27 (L18). Damage 0.84-1.03, survivability 0.87-1.18, utility 0.85-1.03 pass; air+fire, air+metal and air+wood fail on mobility alone at most levels.

**B. Air first, main element = the second element** (the builder allows `mainElement` = el2; Stride is back, Air nodes are available, since el1 is Air): 10 of 20 rows fail. Mobility 0.99-1.17 at L5-11 (pass) but 1.22-1.34 at L15 (all four pairs) and 1.15-1.26 at L18 (air+fire 1.26); support: air+metal L18 1.20, air+water 1.49 / 1.40 at L15 / L18 (and 0.81 at L8), air+wood 1.26 / 1.37 at L15 / L18; control air+water 1.30 / 1.32 / 1.23 at L11 / L15 / L18. Survivability dips to 0.83-0.88 for air+wood and air+fire at L5 to L15 (still in band).

So the rule does not close the stack: every Air-first Weaver still fails, by up to 0.49 (air+water support L15) in the high direction and 0.57 (mobility L8, Air main) in the low direction. Mobility is the structural problem: an Air-main Weaver has no Stride move and no Air node on the generated path (low), while an Air-first Weaver with another main has the full Stride + Evasive/Gale/Windrunner stack (high at L15-18). Air-first + water also inherits the Water>Air Illusion / Healing support and control that Water-first + Air does not. No text or data was changed. Options for the owner: require "Air is the SECOND element" instead (the tested case), bar Air-first pairs, or accept that Air-first needs its own tuning round.

## Residual rows after (8 of 216)

Metal L11 x4 (Needle, Cleaver, Spearhead, Marshal: survivability 1.22, control 0.79, support 0.74-0.80), Space Rift L18 control 1.25, Water+Wood L18 support 1.28 and control 0.79, Wood+Air L8 mobility 1.39, Spirit chassis L15 survivability 0.79 (new, from the Equilibrium fix).

## Text problems for the owner

- The Weave sentence uses "first element of your pair"; the builder lets the player pick the pair order and the main element independently (`el1`, `el2`, `mainElement`), and the docs call the pair "A>B", so say whether "first" means the first chosen element or the main element (the model uses the first chosen, `el1`). Under either reading Air-first Weavers are out of band (above).
- Spirit Equilibrium temporary hit points: the text is fine; the model price was wrong. Without the triple count the chassis-only Spirit is 0.79 at L15, so the owner may want a one-line Spirit L15 benefit if that row matters.

## Changes made (model only)

- `spirit.ts`: Equilibrium survivability `0.8 * 2 * prof` -> `0.8 * 2 * prof / 3`.
- `weaver.ts`: comment of the Weaver Body temporary hit points now quotes the Twist-in-Body wording.
- Scratch tests and scripts created for this audit were deleted. `pnpm typecheck`, `pnpm lint`, `pnpm format:check` clean; `pnpm vitest run --exclude src/sim/balance.test.ts` 542 passed, 1 skipped. `docs/reports/Elementium6_Report.md` was regenerated by `pnpm sim:elementium`.
