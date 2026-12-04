# Character builder, 5e data and PDF export

Read when working in `src/core/character`, `src/ui/builder`, `src/data` (5e snapshot, class tables) or `src/export`.

## What exists (core, character, data, ui, export)

- `src/core/{config,buildTree,rules,invariants}.ts`: the tree logic as pure TS
  (rules take an explicit `TreeState`; `rules.test.ts` covers the invariants and rules).
- `src/core/character/`: the character builder model. `character.ts` (Zod schema, `v: 4` save
  format, v1-v3 saves migrate on load; v4 replaced `riteDone` with `riteSubElement`), `pointBuy.ts` (27 points, 8-15), `derived.ts` (scores,
  HP, saves, skills), `proficiencies.ts`, `feats.ts` (prereq checks, ASI slots at 4/8/12/16/19),
  `validate.ts` (per-wizard-step issues), `skills.ts`.
- `src/data/class/elementium.json`: class tables (level table, element to ability, armor/weapons per main ability, equipment, class features;
  baseline from `docs/design/Elementium_4.docx`, see `docs/class-design.md`). The Calling JSON (`masterCalling.json`, `spiritCalling.json`,
  `weaverCalling.json`) sits beside it.
  `src/data/5e/*.json` is a trimmed snapshot of races/backgrounds/feats from https://2014.5e.tools
  (2014 rules only; the regular 5e.tools site mixes in 2024 content, so never pull from it),
  regenerated with `pnpm snapshot:5e`. The 2014 site blocks scripts (Cloudflare), so the script downloads
  from its public source repo `5etools-mirror-3/5etools-2014-src`; Unearthed Arcana and Plane Shift are
  skipped; personal
  use only). `src/data/schemas.ts` validates all of it.
- `src/ui/`: `App.tsx` (sidebar + tree, fullscreen keys), `TreeSvg` (take/remove, hover detail panel with node kind/region/reason, eased camera:
  wheel-zoom about the cursor, drag-pan, keys 1-8 / clicking an element name focus-zoom that element and
  Esc or 0 returns to the overview; focusing brightens the element's name and clump glow; element-tinted
  node halos and soft glow under taken edges; take/remove/refuse effects, intro ignite), `Starfield` canvas (sky theme only), `camera.ts`,
  `Music.tsx` (one instance for every screen, fixed bottom right, so a screen change never restarts the track).
  **Screens** (`store.screen`, routed in `App.tsx`): `MainMenu.tsx` (Continue the autosaved character when it is not a fresh
  `newCharacter()`, New character, Load character, Exit app), the builder, and the character page `play/PlayScreen.tsx`.
  The play sheet's Damage and Heal buttons flash a ~0.6 s red / green screen-edge glow (`play/ScreenGlow.tsx`, `useScreenGlow().flash(kind)`; not rendered under reduced motion).
  `store.resume()` opens a loaded or continued character: the play screen when it validates, else the builder at its first open step.
  `BurgerMenu.tsx` (top left on the builder and play screens: Main menu, Save file, Load another character, Export SVG, Export PDF,
  Exit app) and the in-app "Save before leaving?" dialog (Save / Don't save / Cancel) asked whenever the character has changes not
  saved to a file (`store.dirty`; New on the main menu always asks while an autosaved character exists); closing the window
  (title bar, Alt+F4) asks the same (`platform/files.ts` `interceptWindowClose`, `quitApp` needs `core:window:allow-destroy`).
  Save, load and both exports live once in `ui/fileActions.ts`. Load picks the file first (`builder/loadFile.ts`).
  `builder/Builder.tsx` is the wizard shell: a progress bar (steps finished with Next, `store.lockedSteps`, can be revisited; later
  ones cannot), the current step, and **Next**, enabled when the step has no issues. A character is complete only when every chakra point it has earned is spent (an issue on the Chakra step, `validateCharacter`). Next locks the step, plays a short lock-in
  glow (Basics: the name glows) and moves on about 0.9 s later (at once with reduced motion). The step list and the
  steps a loaded character has already passed are in `state/steps.ts` (`visibleSteps`, `completedSteps`). One file per step in
  `builder/steps/` (wizard order: Basics (name, level; optional HP rolls and sources), Race (main race cards, then subrace cards,
  each with SVG art and a one-line benefit), Calling (step id `affinity`, three sub-pages, Element and Choices merged into one page below level 3: Calling tiles with a gameplay blurb and
  glossary tooltips (`core/character/callingBlurb.ts`; the "element" hint lists only the elements the shown Calling can use, the chakra hint reads "The points you spend on the class' skill tree; you earn them as you level up.", the Weaver "main element" text says it decides the main ability modifier for class-related rolls and ability checks and that both elements cannot be changed once chosen; the docx wording of the Weaver blurb needs the same hand edit), elements as colour-coded icon buttons (`builder/ElementChoice.tsx`), then the Master/Spirit/Weaver choices),
  Stats, Background (scroll-frame cards with art and a summary line; every granted skill reads like "Insight (Wis)"), Proficiencies (grouped by category with a counter each; automatic ones are
  locked and marked with an asterisk whose popup names the source, `core/character/proficiencySources.ts`), Equipment (drop-downs,
  the background's fixed kit listed below), Feats & ASI (shown only when the race grants a feat or an ASI level is reached; the
  cause is stated), Chakra (the tree beside the builder; Reset chakra, and a pulsing glow plus "Edit mode" while points are
  unspent), Sheet (the final review: one collapsible line per step with a Change link, and the exports). **Finish character** opens
  the character page: portrait upload (scaled to 512 px, stored in the character as a data URL), vitals and a hit point tracker
  (`currentHp` null = full, temporary hit points; the current HP field is typed, commits on Enter/blur, clamps 0..max, leaves temp HP alone and plays the damage/heal glow by direction), chi and rests, abilities, skills, gear, feats, traits, Chakra and Calling
  features, appearance, notes and a full-width backstory box (tab "Backstory & notes"; the boxes grow with their text); every edit autosaves. Element names show with `ElementIcon` (a shape and colour per element).
  Fonts (Cinzel, Jost) are bundled via `@fontsource`; small text is serif (`typography.css`). `src/state/store.ts` autosaves
  to localStorage. Dev-only (`pnpm dev`): `#demo&step=feats`, `#char=<json>` or `#screen=menu|build|play` in the URL loads a
  sample character, step or screen (`#demo` alone opens the builder).
- `src/export/`: `printSvg.ts` (always print theme, with legend), `sheetFields.ts` (maps the character onto
  the official sheet's field names) and `pdf.ts`. **Export PDF fills the official 2014 character sheet**
  (`src/assets/dnd5e-character-sheet.pdf`, WotC's `5E_CharacterSheet_Fillable.pdf`, an editable AcroForm)
  with pdf-lib and appends the print-theme skill tree (jsPDF + svg2pdf.js) and an Elementium reference
  page for the character's own elements. The sheet's proficiency checkboxes are unnamed: `Check Box 11-22`
  are the six saves and `23-40` the 18 skills (12-17 are death saves). Some field names end in spaces.
  The sheet's big boxes carry no `/DA`, so `pdf.ts` writes one to set their font size. The sheet's spell page
  (page 3) is dropped, with its fields (removed from the AcroForm tree by hand, since `form.removeField` throws on this template),
  unless the character can cast a spell: Magic Initiate or another spell-granting feat (`SPELL_FEATS`), or a racial cantrip or
  spell (`core/character/spellcasting.ts`, `canCastSpells`). The character's backstory fills the sheet's "Backstory" box (page 2) when it fits (`export/backstory.ts`, `backstoryFits` measures the wrapped text with Helvetica 8 against the box); a longer one moves to an added print-theme page (black on white, Times) right after the sheet pages, and the box reads "Backstory continued on page N." An empty backstory adds nothing (`backstory.test.ts`). Covered by `export.test.ts` (jsdom; PyMuPDF `pip install pymupdf` can render a PDF to check it). A Weaver (level 15), a Spirit and a Master sheet were rendered page by page on 2026-11-22: fields filled, tree page and reference pages laid out; no visual problem found. (The "(does not work for a Weaver)" note those sheets showed on four Air stars was removed with the Weaver bar in Round L, `docs/class-design.md`.) Step-level tests: `ui/builder/steps/weaverPickers.test.tsx` (first/second element icon buttons, the opposite-pair rule, main element, Deepening pickers, mix cards) and `ui/RoleProfile.test.tsx` (role panel recomputes when stars are taken).

## Languages

Languages: the 2014 data gives each race/background fixed languages plus "pick N" (standard languages or
any). The snapshot script parses race-specific languages (Aven, Gith...) from the race's Languages text;
races with no language data (the Monsters of the Multiverse style ones) are assumed to be Common + one
language of choice (`languages.assumed`). Every race also speaks Common (house rule): the snapshot script adds it to the few DMG/OotA races whose text omits it, and a test enforces it. Picks live in `Character.languages`, index-aligned with
`languageSlots(race, background)` (`src/core/character/languages.ts`; an empty slot is `null`, as in `racePicks`), are chosen where they are granted (race choices on the Race page via `ui/builder/LanguageRow.tsx`, fixed racial languages
shown as locked greyed dropdowns on one row; the Skills & Languages step shows and edits the same data), kept when a new race or background still offers them in the same slot (`makeLegal`), and appear on the sheet's languages line. Background choices are made on the Background page: skills as dropdowns, languages through the same `LanguageRow` (`source="background"`), and tools via `Character.backgroundTools`, index-aligned with `toolSlots(background)` (`core/character/tools.ts`: "any gaming set / musical instrument / artisan's tool" grants and the data's unresolved "choose" entries each open a slot; cleared by `makeLegal`, checked by `staleChoices`, flagged unfilled by `validate`). `proficiencySources` lists the picks under Tools, so the Proficiencies step and the sheet read the same data.


## Rules decisions for the builder

Rules decisions for the builder (from the docx; the docx wins where it is explicit):
- Main ability comes from the main element (Earth STR, Air DEX, Metal CON, Water INT, Wood WIS,
  Fire CHA; Spirit = WIS). Saves = main ability + one of STR/INT/CHA.
- Class skills: 2 picks. They must come from skills keyed to a primary element's ability; a Weaver
  pools both pair elements. A Weaver's secondary element is never chosen: it is the pair element that is not the main one (`secondaryElement` on the Calling interface); old saves' stored value is dropped on load. When fewer keyed skills are available than
  picks, the missing picks are unrestricted: Master of Earth = Athletics (STR) + one free skill,
  Master of Metal = two free skills. Keyed skills you already own (race/background) don't count, so
  e.g. a Soldier background that grants Athletics makes both Earth picks free.


## Calling steps (Master, Spirit, Weaver)

The Calling UI lives in `ui/builder/steps/Calling.tsx` (`MasterCalling`, `SpiritCalling`, `WeaverCalling`); every edit goes through the store, which runs `makeLegal` (`core/character/legal.ts`) so a change of picks, elements, level or Calling clears the choices it made stale; open choices (not yet made) are listed by `validate.ts`.
- **Affinity:** the Affinity answers (primary elements, label, main ability, the settled Affinity, damage types, secondary element, issue) are Calling interface members in `core/character/calling.ts`, asked with `implementationFor(c.calling)`. The sheet, PDF, play header, Elemental Ward and the Calling step read the same answers, so they cannot disagree. The element pickers need an explicit answer: `Character.elementPicks` (`el1`, `el2`, `main`) records which were touched, `elementPicksNeeded` says which the Calling needs, and the validator reports "Choose your element" until they are all answered, which keeps Next disabled on the Calling step. Saves from before the field count as answered.
- **Weaver step** (`WeaverCalling`): at L3 the Weave rules (modes, Combo, Focus) and the pair's two mix cards (A>B then B>A: verb, Bolt, three Twists, Bend); Deepening pickers (L7: one per element; L14: a third from either menu, options shown with element and role); the Binding picker at L10 (Harmony, Tension, Fusion) with the feature, and the Body (L14) and Apex (L15) lines revealed by level.
- **Sheet and PDF:** `callingEntries` (`features.ts`) concatenates every Calling's `entries` from the Calling interface; the Weaver's (`callingWeaver.ts`) are Weave, Combo, Focus, both mix cards, Deepening features, Binding feature, Body and Apex, rendered by the character page (`play/PlayChakra.tsx`) and by `referenceBlocks` in `export/pdf.ts`. The reference pages wrap and paginate line by line (same as Spirit), so long cards are never clipped; a sample Weaver's PDF is 3 pages at L3 (sheet-less reference PDF: tree page + 2 reference pages) and 4 at L10 and L15.
- **Reference page breaks:** `layoutBlocks` in `src/export/pdf.ts` places the reference text so no paragraph is cut between pages (a paragraph that does not fit in the rest of the page moves whole to the next page, a heading travels with the start of the block after it; only a block taller than a page is split by line). Tested with a fuzz test in `src/export/export.test.ts`. The official sheet's own text fields are AcroForm boxes and are not paginated.
- **Unfilled counter (ron-review 09):** the builder footer reads "N sections unfilled" (`unfilledSections` / `unfilledLabel` in `core/character/validate.ts`): each step with open choices counts once; Chakra counts from level 2 until its points are spent, never at level 1 (locked).

Scroll position: a builder step opens scrolled to the top; a step already visited (locked) with no choices left opens at the bottom on return (`openAtBottom` in `Builder.tsx`).
## Race images

Bundled offline in `src/assets/races/` (face-cropped colored portraits, about 512 px wide JPEG, about 100 KB each). `src/data/raceImages.json` is the single list: `images` (file, optional `source` picture and face `crop`) and `races` (main race and subrace names to an image key); races with no entry show the silhouette (`raceArt.tsx`) and `racesWithoutImage` (tested, logged) lists them. `core/character/raceImages.ts` resolves it, `ui/builder/steps/raceImageUrl.ts` gives the bundled URL. `python scripts/build-race-images.py [key]` (Pillow) rebuilds the files from `source` + `crop` (the originals live in `assets/`); Elf, Gith and Custom Lineage come from the owner's pictures. Every other main race has a generated portrait (entry with `file` only, no `source`): `scripts/imagegen/race-prompts.json` holds each race's prompt, negative prompt, accepted seed and the trained race it was described from; `scripts/imagegen/make-race-images.py gen [keys] --seeds 7,8` makes candidates in the image-gen `out\races` folder (see `scripts/imagegen/NOTES.md`) and `build` writes the accepted seed to `src/assets/races/<key>.jpg`. Weaker portraits (the model has no good idea of the race): Centaur (human face with horse ears, no horse body), Grimlock (eyes not removed), Kuo-Toa, Deep Gnome and Gnome (Deep) (skin not grey), Aarakocra/Owlin/Kenku (bird heads, no human features). `racesWithoutImage` is now empty (tested).

**Credit.** Portraits generated locally with Dungeons-and-Diffusion by 0xJustin (CreativeML OpenRAIL-M licence; finetuned from Protogen and Stable Diffusion). The weights are not shipped with the app; the OpenRAIL-M use restrictions apply to the model, the generated images are ours.

Proficiencies sync: the Proficiencies step re-mounts the same pickers as Race and Background (`ui/builder/ChoicePickers.tsx`: race skills, background skills, background tools; plus `LanguageRow` for race and background languages), so every race/background choice is visible and editable there and writes the same Character fields.

**Chakra node picks.** Two nodes ask for a stored choice: Student of the Elements (`inner-r1-02`, one skill) and Tool Mastery (`outer-light-utility-b`, a skill or tool you are proficient in, proficiency bonus doubled). `Character.nodePicks` maps node id to pick (`core/character/nodeChoices.ts`: options, open-choice messages, `clearStaleNodePicks`). `makeLegal` drops a pick whose node is removed (and Tool Mastery's when the proficiency is gone), `staleChoices` checks it, `validate` reports a taken node with no pick as an open `tree` choice, `allSkills` and `proficiencySources` include the picks, and `computeDerived` doubles the bonus (`skills[id].bonus`, `mastery`). Other "choose" nodes are made in play and stored nowhere. The picks show everywhere from that one field: the Proficiencies step ("Chakra node picks" section, `NodePickRow` in `ChoicePickers.tsx`, editable, plus locked entries naming the node as source), the character page (Abilities & skills tab, "Chakra picks" card), the review step and the PDF proficiencies box, all worded by `nodePickSummaries`.
