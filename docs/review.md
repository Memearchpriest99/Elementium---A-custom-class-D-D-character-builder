# Project review (2026-11-06): Dungeon Master and engineering views

Read when choosing what to work on next. Companion to `docs/status.md` (the short not-done list). Verified on the day: `pnpm typecheck` clean, `pnpm vitest run --exclude src/sim/balance.test.ts` 25 files / 352 tests green.

## 1. Dungeon Master view: variability and interest

**What is strong**
- **Real build space.** Three subclasses with different shapes (Master deep in one element, Weaver wide with two, Spirit Light + Dark), 194 nodes, walled-off element regions, and a point economy that makes "walk to the clump" a real cost.
- **Each Calling is a different verb, not a bigger number.** Master = a Signature plus a Rite (a story beat) and an Imprint; Weaver = four free sidegrade modes per Action from 24 hand-written Vessel/Payload mix cards; Spirit = Light/Dark aspects, Turning, Equilibrium and 24 mixes. That is the right answer to "variability".
- **Story hooks are built in:** the Rite (bond with a real animal, DM-approved), Binding, Turning, the Unawakened fallback that gives players a reason to do the Rite.
- **Disciplined design rules** (`docs/design/Skill_Tree.md`: no double effects, diamonds never upgrade features, mastery is level 16+) and a sim that prices every card.

**Concerns a table would hit**
1. **Nothing has been playtested.** Chi, Ward and node numbers are a first draft; every balance verdict is a spreadsheet-style expected value with no dice, no positioning, no terrain.
2. **The sim measures damage, healing and support, not control, utility, mobility or summoning.** Four of the eight outer clumps (Metal Control, Light Utility, Air Mobility, Dark Summoning) are mostly outside the model. "Balanced" there means "unmeasured".
3. **Bolt is the whole combat loop.** One at-will ranged attack (1d8) plus Blast (L5) plus Ward. Variety comes from the additional effect, the Twist and the Signature. Expect "I Bolt again" turns unless Twists are 1 chi each turn; chi is 3 at L1, so it needs a playtest at L1-4 and L5-9, before any Calling exists (the Calling starts at L3, the full kit at L7+).
4. **Levels 1-2 are thin.** L1 grants no chakra points, L2 grants two. The L1-L2 experience is Bend plus Bolt, then a Ward.
5. **Mastery nodes are "capstone power" at 12-14 points of path.** Fine for a level 16+ fantasy, but the Master-only +1 point every even level plus full clump access makes Master the default best choice for a solo-element fantasy. Weaver's deliberate "wider, lower peak" is currently still above the 1.45 band (Fusion at 1.53-1.58x), so Weaver may be the strongest, not the widest.
6. **No spells and no spell page** means no ritual/utility spell layer. The Bend catch-all ("DM-adjudicated with guardrails") carries all exploration and social play; it is the single feature most dependent on DM trust, and it is worth a one-page DM guide with worked examples.
7. **Print legibility.** 194 nodes with hover text in the app; on paper the player needs a node-number key. Check the printed sheet at table distance.
8. **Opposite-element lockout for Weaver** (12 of 15 pairs legal) and the Master's Light/Dark exclusion are good identity rules but make Light/Dark Spirit-only; a player who wants "Fire with a touch of Light" has no route (the Weaver pair rule forbids Light/Dark entirely). Decide whether that is intentional and say so in the docx.

**DM-side deliverables missing:** an encounter/monster guidance page (how many bolts, what Ward numbers mean against CR), a one-page "how to adjudicate Bend", and a quick-reference of all Callings at a level.

## 2. Senior engineer / architect view

**What is strong**
- **Clean layering, verified:** `core` is pure TS; `sim` is imported by nothing in the app except one core test, so it cannot leak into the bundle or the UI; Tauri APIs are confined to `src/platform`; JSON content always passes Zod (`data/schemas.ts`).
- **Data-driven content with a guard rail:** hand-mirrored docs (`Skill_Tree.md` vs `abilities.json`) are protected by a test, and `Weaver_Draft.md` generates its JSON (`pnpm gen:weaver --check`).
- Stable human-readable node ids, invariants in code and tests, vector SVG for print, 352 green tests, typecheck/lint/prettier clean, and docs that are short and path-scoped.

**Friction and risks (ordered by how soon they bite)**
1. **Done (2026-11-22):** `pnpm test` is green (44 files, 558 passed, 1 skipped). The failing legacy band verdict (`balance.test.ts`, `report.ts`, `Balance_Report.md`) was removed; `src/sim/v2` is the verdict model.
2. **Done (2026-11-22):** legacy suites write their reports only under `pnpm sim:legacy` (WRITE_REPORTS=1), like the v2 scripts; `pnpm test` never touches `docs/reports/`.
3. **No CI and no hooks.** There is no `.github/`, no pre-commit (the `setup-pre-commit` skill is available). One workflow running typecheck, lint, format:check and the green test set would catch drift. Windows runners cost more; `windows-latest` is only needed if Tauri is built.
4. **Two sources of truth by hand:** `Skill_Tree.md` <-> `abilities.json` and `Spirit_Draft.md` <-> `spiritCalling.json` (only Weaver is generated). Extend the Weaver generator approach to Spirit and Skill_Tree, or make the JSON the only source and generate the markdown. This removes a whole class of test.
5. **Sim knobs duplicate data numbers** (`TUNING`, `SPIRIT`, `WEAVER`; `tuning.test.ts` checks only some). Numbers inside prose text (e.g. "1d4") are parsed or restated by hand. Deepest fix: structured effect fields in the JSON that both the sim and the text renderer read. Costly; do it only if balance work continues.
6. **Save format has no version migration**: `v: 2` and "old saves load via Zod defaults, no version bump". Fine until a field changes meaning (for example when the Fusion Body or Ward numbers change they only change derived text, which is safe). Add a `migrate(v)` seam before the first breaking change, and a golden-file test with a saved v2 character.
7. **Large files to watch:** `ui/builder/steps/Calling.tsx` (523 lines, three Callings in one file), `core/character/features.ts` (406), `sim/elementium/model.ts` (622), `abilities.json` (2929 lines). Split `Calling.tsx` per Calling when next touched.
8. **Zustand store holds everything and autosaves to localStorage**; failures are swallowed silently. A quota or corruption failure loses work without telling the user. Surface a toast on save failure; keep the explicit Save file as the source of truth.
9. **Packaging untried** (`tauri build` bundle), the 132 MB `bgm/` folder is outside the exe and found by a Rust command at runtime, so an installer needs a decision on whether music ships. The `Elementium.exe` launcher builds on demand, so it needs the toolchain on the target machine.
10. **Done (2026-11-22):** `src/test-setup.ts` stubs `HTMLCanvasElement.getContext` (vite.config.ts `test.setupFiles`).
11. **`dist/` and `Elementium.exe` sit in the project root**; confirm `dist` is gitignored (it is not tracked in the status snapshot).

**Domain language and ADRs.** There is no `docs/adr/` and no `GLOSSARY.md`. Naming decisions live in `CLAUDE.md` (Air not Wind, Bolt/Blast, Boundary vs `element-ring`, Elemental mastery, additional effect). The decisions most worth recording as ADRs:
- Desktop-only Tauri, no web support.
- Print theme is always vector SVG plus pdf-lib/jspdf, not the OS print dialog.
- Sim is pure expected-value, and verdict tests fail on purpose (revisit with item 1 above).
- Music is not embedded in the exe.
- Weaver opposite-pair ban; Master excludes Light/Dark; Spirit fixed Light + Dark.
- Hand-mirrored vs generated content sources.
Add a `GLOSSARY.md` for: Chakra, Chi, Bolt, Blast, Bend, Ward, Boundary, Elemental mastery, Calling, Imprint, Rite, Binding, Twist, Signature, Vessel/Payload, diamond.

## 3. Open tasks (consolidated)

From `docs/status.md`, plus items found in this review. Priority: P1 do first, P2 soon, P3 when convenient.

| P | Task | Source |
|---|---|---|
| P1 | Playtest L1-L10 at a table: chi economy, Ward numbers, Fire/Damage clump scaling | status |
| P1 | Make `pnpm test` green and meaningful: done 2026-11-22 (verdict removed, reports gated by WRITE_REPORTS=1) | review |
| P1 | Walk through the Weaver builder step and the Weaver PDF export in the native app | status |
| P2 | Weaver balance: Fusion support peak 1.53-1.58x vs 1.45 band (next lever: Convergence Ward Twist); Deepening features about +0.03; parity outliers Shielding, Smoke, Time, Antimagic; Magnetism and Growth depend on allies | status |
| P2 | Open `Elementium_4.docx` once and check the Weaver section formatting (never rendered) | status |
| P2 | Add CI plus pre-commit (typecheck, lint, format:check, tests) | review |
| P2 | Decide and document ADRs and `GLOSSARY.md` (list above) | review |
| P2 | Model non-damage value (control, utility, mobility, summoning) at least coarsely, or declare those clumps unbalanced by design | review |
| P2 | One-page DM guide: adjudicating Bend, Ward at various CR, encounter pacing | review |
| P3 | Water has no durability model; Air and Earth one-enemy durability saturates from L15 | status |
| P3 | Content: no spell page unless a feat or race grants spells; re-run the keyword overlap scan over all 194 nodes and the Callings | status |
| P3 | Try the installer bundle; decide on shipping `bgm/` | status |
| P3 | Parallax in `camera.ts` seen only headless: check in the native app | status |
| P3 | Save-version migration seam and golden save test; autosave failure toast | review |
| P3 | Unify hand-mirrored sources (Spirit_Draft, Skill_Tree) with generators; split `Calling.tsx` | review |
| P3 | Stub canvas in vitest setup to silence jsdom warnings: done 2026-11-22 | review |
