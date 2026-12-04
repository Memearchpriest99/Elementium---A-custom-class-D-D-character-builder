# Ron review: what the reviewer should check

Merged to `master` as `bbe1e45` (35 tickets, `.scratch/ron-review/`). `pnpm check` passes; code review (Standards and Spec) was done and fixed. What tests cannot show is below: run `pnpm dev`, open the app, and look. `pnpm shot --demo --step=<id> --size=1000x650` takes a screenshot (see `scripts/shot.mjs`). Check each box at **1440x900 and 1000x650**; the spec is `.scratch/ron-review/spec.md` and is binding.

## 1. Look and motion (needs eyes)

- [ ] **Scroll frame** (tickets 01, 18, 25, 33): trait boxes, background cards, in-app sheet boxes share one parchment look; no heavy frame cost while scrolling (ticket 06's frame-cost box is unmeasured; watch the laptop for dropped frames).
- [ ] **Constellations** (06): faint strings between the stars nearest the mouse, slow fade in and out, no flashing, on every sky screen (menu, builder, tree, play).
- [ ] **Start glow** (05): only the hovered button glows; with no hover it sits on Continue when a save exists, else New Character.
- [ ] **Palette** (03, 10, 19): Master crimson, Weaver blue, Spirit an animated light-to-purple shimmer, Dark a lit purple with glow, readable on the sky. Spirit shimmer is static under reduced motion.
- [ ] **Keyword coloring** (10): it colors every whole word, so "light armor", "dark", "air" and the verb "Master" are colored. Decide: keep, or limit to capitalized words.
- [ ] **Calling art** (20) and **tiles** (19): art has real presence, text stays readable; hover only brightens (text changes on click); selected label larger.
- [ ] **Damage / Heal glow** (34, 35): red edge glow on damage, green on heal, about 0.6 s, none under reduced motion; typed current HP triggers the right one.
- [ ] **Sheet sky** (04): after creating a character the sheet sky is sharp, also after zooming the tree first (end-to-end flow not confirmed).
- [ ] **Play screen at 1000px** (known nit): ability labels (INTELLIGENCE, CONSTITUTION) touch the card edges.
- [ ] **Background at 1000px** (known nit): "Choose: a standard language" wraps onto three lines.

## 2. Race (13 to 18)

- [ ] Only **31 of 64 main races** have an image (33 show the silhouette). Several are real-world art stand-ins (a Dürer knight for Human, the Guido Reni archangel for Aasimar). Check `src/assets/races/ATTRIBUTIONS.md` licences and decide which to swap.
- [ ] Chosen race: source beside the name, size and speed stacked; "Ability Score Bonuses" with the chosen bonus on the set bonus's line.
- [ ] Racial skills and languages are dropdowns side by side; fixed languages (an elf's Common and Elvish) are locked and greyed.

## 3. Builder flow (07 to 09, 11, 12, 21 to 28)

- [ ] Back far left, Next right, both with icons; pages open at the top, or at the bottom once nothing is left to choose.
- [ ] "N sections unfilled" counts a section until it has no remaining choice; Chakra counts from level 2 only.
- [ ] Basics: name first and centered; the level star row (20 stars, keyboard usable, Level 1 / Level 20 labeled).
- [ ] Calling: Next stays disabled until every choice, including the element, is made; below level 3 the Element and Choices sub-pages are one page; the "element" hint lists only that Calling's elements; the Weaver "main element" text on the page and in the hint says what it decides and that both elements cannot be changed.
- [ ] Changing the Calling clears stale element picks (`elementPicksFor`, `makeLegal`, `staleChoices`).
- [ ] Stats: "Final includes..." spacing matches "Points left", numbers centered under their titles.
- [ ] Background: any choice it grants (skills, tools, languages) is made there; **ticket 26 data gap**: a few Tomb of Annihilation backgrounds (for example Archaeologist) have broken tool data in `backgrounds.json`; Proficiencies shows the same choices Race and Background made, and edits there write the same data.
- [ ] Chakra at level 1: darkened, large "Locked", not interactive. Search box and tag chips stay fixed when panning or zooming; matches glow in a hue distinct from bought nodes (Path of Exile style).

## 4. Export and documents

- [ ] PDF: "(choose one)" is gone once chosen. **Still shows for multi-type elements** (no bolt-damage choice is stored; the builder Calling page also still says "Bolt damage (choose one)"). Decide whether to store the choice.
- [ ] PDF and SVG export keep the print theme and show no on-screen keyword colors.
- [ ] `docs/design/Elementium_4.docx` still has the old Weaver "main element" sentence: edit by hand (spec line 34).

## 5. Housekeeping

- [ ] Delete leftover folders in `.claude/worktrees/` (see `docs/agents/implementers.md`).
- [ ] `characters/` and the review PDF in `docs/` are untracked; commit or ignore them.
- [ ] Ticket boxes still unticked: 06 (frame cost), 07 and 24 (layout checked later by a fixer's screenshots, not ticked). Tick after your own look.
