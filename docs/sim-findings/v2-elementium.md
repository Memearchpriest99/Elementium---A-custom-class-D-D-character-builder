# Elementium in the six-axis model (v2)

Read when touching `src/sim/v2/elementium/`, `nodeAxes.json` or the radar chart. Contract: `docs/sim-v2.md`. Report: `docs/reports/Elementium6_Report.md` (`pnpm sim:elementium`, `WRITE_REPORTS=1`). Content was tuned to the band in rounds C to G (`docs/class-design.md`, "Six-axis balance changes"); the model was audited after round F (`docs/sim-findings/v2-judging-elementium-final2.md`, whose conventions table is frozen). The numbers below are where it lands.

## Pipeline
`compileCharacter(c, data)` (`compile.ts`) -> v2 `Build` -> `evaluate` (generic engine). Browser-safe API: `profile.ts` (`profileOf`, `baselineAt`).
- **Chassis** from the real character (`computeDerived`): AC, speed, hit points (via `hpPerLevel`), saves, ability modifiers. New optional `chassis.mod/conMod/castMod` overrides in `spec.ts` carry them; absent = the standard array, so authored builds are unchanged.
- **Bolt** = the chassis weapon (attacks = bolts per Action 1/3/4, d8, no modifier to damage, bolt attack bonus from the tree, crit 19 with Lethal Edge). Bonus-action Bolt, Blast (L5, replaces one bolt), Ward (L2), Body (L14), Resistance (L6), One with the Element (L18), Bend and class skills are features (`base.ts`).
- **Chi** is a `long` pool per axis (`kit.ts`): day budget = max (level + prof + tree) + the once-a-day top-up to half, times a share: damage/support/control 0.75, survivability 0.5. Limited powers use their own pool (`uses`); a feature has one pool, so a once-per-rest power ignores its chi cost (Body uses `maxPerFight: 1` instead).
- Each piece is split into one Feature per engine axis so each axis draws on its own chi share (the engine measures axes separately).
- **Any level 1-20**: the benchmark tables exist at scored levels only; `context.ts` interpolates enemy, target and ally figures between them (exact at scored levels).
- **Nodes** (`nodeAxes.json`, `nodeTable.ts`, `nodes.ts`): all 194 ids. `on` = rider (free every round), blast/ward/body (added to that host), own (diamonds, once-per-rest powers), static (points), chassis (realised in character numbers). Diamonds carry per-element additions `v`; a Weaver reads both elements, a Spirit Light and Dark. Expressions use `$MACROS` (`macros.ts`) that expand to plain v2 expressions. Tests: every id has an entry, names the axis its tags name, and adding it raises one of its axes at level 8 or 18.
- **Callings**: `master.ts` (16 sub-elements, Imprint gain x1.15 from L10, x1.25 from L15), `weaver.ts` (24 cards, Deepening, Bindings), `spirit.ts` (Aspect, picks, 24 mixes, tastes, Equilibrium). Formulas are the legacy plays translated; legacy "support" splits into control (enemy denial) and support (ally buffs, healing), "defense" is survivability.
- **No double effects**: node and Calling values never repeat an element's bolt additional effect (one 0.04 enemy-round rider for a Master); Second Skin and Elemental Guard live in the derived AC only; a Weaver mode replaces the element effect.
- **Paths** (`path.ts`): documented greedy goal-walk (five inner nodes by role, specialty clump entrance, four best nodes, exit, Boundary wedges, mastery clump best first, rest), legal under `whyNot` at the level each point is first affordable; any prefix is a legal build. `builds.ts`: 20 Masters (16 sub-elements, both Imprints where modelled), 24 ordered Weaver pairs (12 pairs x 2 orders, the first element is the main element, Harmony, offense picks; Round J), 4 Spirits.

## Where it lands (36 builds, measured before Round J added the 12 reversed Weaver orders, mean ratio to the all-builds mean; baseline of the day: 13 class files, some incomplete)
| Level | damage | surv. | support | control | mobility | utility |
|---|---|---|---|---|---|---|
| 2 | 1.06 | 0.99 | 0.00 | 0.46 | 0.00 | 0.92 |
| 5 | 1.09 | 1.08 | 0.53 | 0.56 | 0.15 | 0.75 |
| 8 | 1.08 | 1.13 | 0.98 | 0.59 | 0.27 | 0.74 |
| 11 | 1.13 | 1.12 | 0.89 | 0.67 | 0.20 | 0.63 |
| 15 | 1.18 | 1.08 | 1.11 | 1.03 | 0.27 | 0.61 |
| 18 | 1.18 | 1.08 | 1.21 | 0.81 | 0.39 | 0.63 |

Weakest: mobility (only Air and diamonds move), utility (no spell list), control before L15, support at L2-5. Damage is at the top of the band from L15 (Fire Masters 1.6-2.0x at L11). Expect all of these to move when the baseline is complete.

## Non-obvious valuations
- Lash, Conjure and Legion are bonus-action powers (no action is stated); as Actions they never beat three bolts.
- Area nodes (Wide Blast, Chain of Fire, Quake Bolts...) are worth 0.2-0.35 of an extra creature even against one enemy, so none is zero on the one-target benchmark.
- Body nodes are valued per round of a three-round Body; Body is once a fight at 5 chi (`maxPerFight`).
- Static mobility of a Body-only node (Stormborne fly 30, Tremor Body burrow) is counted at half (uptime).
- The base Ward protects the character or an ally within 5 ft (support 0.4 of `$WARDS`); Protector's Ward (10 ft) adds 0.2 (0.6 in all) and Calling Twists more (the legacy sim counted a plain Ward as ally support; dropped).
- Overcharge backlash is a negative survivability term (a quarter, an eighth from the Apex).
- Weaver Tension (Clash) is twist value + max(0, 0.7 x twist - cost x weight), cost in proficiency bonus; Fusion Convergence adds the other mix's non-damage Twist and the larger damage.
- Survivability is capped by the engine at half the damage taken, so Ward and Body nodes can read as zero on the final score at L18; tests use the uncapped engine part.
- Chi nodes only matter where chi is scarce (L8, not L18).

## The 10 numbers I trust least
1. Chi share per axis (0.75 / 0.5): decides how much of Ward, Blast and every Signature the day affords.
2. Imprint gain x1.15 / x1.25 (legacy 1.15; the 1.25 from the Apex is a guess); only Wolf, Archivist, Needle, Cleaver, Aegis and a few more are modelled individually.
3. Metal War, Knowledge's other Imprints and every utility value of a Calling (flat 0.5-2.5 points).
4. Bend utility 2.5 (one element) / 4 (two, or Spirit) and the class-skill count.
5. Condition values for diamonds (Snare, Constrict, Cataclysm effects) at 0.8 x a round of denial.
6. Weaver card lines (legacy estimates) and the Combo chi 0.5.
7. Spirit mixes without de-duplicating disadvantage between riders.
8. Elemental Resistance 0.1-0.15 and One with the Element extra 0.1-0.15 of incoming.
9. Level 19-20 and in-between levels: enemy tables interpolated, clamped at 18.
10. Mobility points of diamonds (Slipstream, Windrunner) taken once per fight at distance / 10.

Not modelled: Redirect (L9), Elemental Wholeness (L20), the Weaver Body lines, Spirit Equilibrium drain and Body forms, ranges.

## Spirit, Stage B (six-axis pass)
`spirit.ts` was re-priced against the new Spirit text (`docs/class-design.md`, "Stage B: Spirit Calling and the Light and Dark nodes"): flat Rank riders; a universal Aspect disadvantage (`aspectCtl`: `$ONE` times 0.75 before level 7, `$ONE` at 7-9, `$DIS` from 10) and a Dusk mark (the support axis takes `max(Dawn, mark)`, one Aspect a turn); Dip mixes that give disadvantage add only what the Aspect has not (`beyond`); "Bolt and Grace" no longer repeats the Aspect heal. `base.ts` reads the Bend list lengths from `elementium.json` (1 + 0.5 per listed utility, advanced ones 0.5 each, plus the senses and stealth bonus per element), so a Spirit's three-line Light and Dark lists score 5.0 not 6.5. Six Light and Dark nodes in `nodeAxes.json` changed with their text (Searing Mark, Radiant Aura, Dawn's Aegis, Gloom Bolts, Shadowed Blast, Eclipse; Eye for Detail, Radiant Body, Verdict, Soul Harvest by number).

## Round E1 model notes
- A Weaver's second Bend list counts only its first three lines (and the extras among them, `EXTRA_FIRST3` in `base.ts`) until level 15; an Air main element has no Stride move feature and the smaller Stride speed (`isAirMain`, `strideSpeed` in `derived.ts`); the Metal Snare is `pFail * ($DIS + 0.1 * enemyDpr)`. Builds wear leather or clothes only (no Medium armour). Details: `docs/class-design.md`, "Round E1".
