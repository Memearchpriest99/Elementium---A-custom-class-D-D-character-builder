# Visual theme (sky on screen, print for export) and motion

Read when working in `src/ui` (TreeSvg, Starfield, HUD) or `src/export`.

## Visual theme (Skyrim-style constellation sky)

The user wants the on-screen look and animation modeled on the *Skyrim* skill constellations.
`prototype/skyrim-sky.html` was the visual target (the app ports it). The sky is the only on-screen theme (decided in the Ron review, 2026-12): there is no theme toggle and no print rendering on screen. The print look exists only in the export code (`printSvg.ts`, PDF). The `camera` is reset (`resetCamera`) when `TreeSvg` unmounts, so the sky behind the character sheet is never left zoomed in from the tree (that read as blurred).

- **Sky (the on-screen theme):** a near-black night sky. A canvas starfield sits behind the SVG with
  ~900 twinkling stars, slow sidereal drift, and soft blue/indigo nebula blobs along a diagonal
  "milky way". These layers use camera parallax (a layer at depth `z` moves `z`× the tree and zooms `zoom^z`; `TreeSvg` writes its eased camera to `src/ui/camera.ts` every frame, `Starfield` reads it, and `projectSky` is the tested projection) and a
  little mouse parallax. Mouse constellations: faint strings join the 3 bright stars nearest the mouse (within 260 px) to their 3 nearest bright neighbours (1 hop, `src/ui/constellation.ts`, tested); each string fades in over ~1.5 s and out over ~2 s, and none are drawn under reduced motion. On the Chakra page (the `tree` step) the strings are only 15% as strong (`CHAKRA_STRING_FACTOR`, via `<Starfield dimStrings>`), almost invisible; every other screen keeps the full strength. `src/ui/Starfield.test.tsx` checks on a stub canvas that a pan moves each star by its depth's share of the tree movement. On top is a vignette. Nodes are stars:
  - **Locked:** dim and dashed.
  - **Available:** a pale-blue outline and a pulsing halo.
  - **Taken:** a white-gold core, a radial halo, and a slowly twinkling 4-point sparkle.

  Taken edges are a 3 px white core over a 9 px soft glow line. Use stroke layering, **not** SVG
  filters: objectBoundingBox filters make horizontal and vertical lines vanish. Element regions
  carry subtle per-element tints (halo gradients, element names, a faint glow behind each symbol
  clump). The tree itself stays mostly blue-white, as in Skyrim. Typography: Cinzel for display,
  Jost (Futura-like) for UI, uppercase and letter-spaced. Bundle both fonts locally.
- **Print (export only):** the black-and-white look of `docs/design/elementium-skill-tree.svg`. No starfield, halos,
  sparkles, glows or animation. Taken nodes are filled black. PDF/SVG export always uses this theme; it is never shown on screen.

Motion (all disabled under `prefers-reduced-motion`):
- **Intro:** stars ignite outward from the origin, staggered by radius; the camera eases in.
- **Camera:** a smoothly eased viewBox. Wheel-zoom about the cursor, drag to pan (a 4 px threshold
  separates a drag from a click), and focus-zoom onto a sector by clicking its element name or
  pressing 1–8. Esc returns to the overview.
- **Taking a node:** a light travels along each edge from the already-taken neighbours, then a
  burst ring and a flare at the node.
- **Removing:** an implosion ring.
- **Refusing:** a small shake, plus the reason in red.

HUD (the builder wizard sits in a resizable sidebar on the left; the tree fills the rest):
- Top center: "Chakra points N".
- Bottom left: an Overview button and the key/mouse hint.
- Hover panel (tooltip): node name, kind, region, text, element variants, status or reason, node number and id.
- The level is set in the sidebar (Basics slider, Level up on the Chakra step), not on the tree.

Never let the HUD or labels cover the tree. Element names are anchored outward for this reason,
because the wide display type would otherwise reach into the symbol clumps.

## Keyword colours (Ron review, ticket 03)

Element names and Calling names in in-app text are colour-coded with the `Keywords` component (`src/ui/keywords.tsx`; `markupKeywords` is the pure splitter, whole words, any case). Element colours are `ELEMENT_COLOR` (same as the tree tints); Calling colours (revised 2026-12-03 after the user's palette review): Master is crimson `#ff5566`, Weaver royal blue `#5c8eff` (versatility; kept apart from Water and Dark, CIE Lab distance above 20, and from each other above 25). Spirit has no single colour: its keywords shimmer slowly (9 s) between white-gold light `#fff1c2` and purple dark `#9d5cff` through CSS `background-clip:text` (`.kw-spirit`; under `prefers-reduced-motion` a static light-to-purple gradient). Reuse it elsewhere with the `.spirit-shimmer` class or the custom properties `--spirit-light`, `--spirit-dark`, `--spirit-gradient` (borders, glows). `CALLING_COLOR.spirit` (`#efe3ff`, also `--spirit-solid`) is the documented solid fallback for places that need one flat colour (SVG, canvas, PDF). Element colours are unchanged. All are bold with a soft glow (`.kw`); Dark gets a stronger violet glow (`.kw-dark`). Colour applies to screen text only, never the PDF. Applied (ticket 10) through `Keywords` / `withKeywords` in builder `Text`, `Help`, Calling page notes and blurbs, tree tooltips (`AutoText`) and play-screen `Detail` text. Swatch preview: `.scratch/ron-review/palette-preview.html` / `.png`.

## No inner scrolling

Only the tree canvas pans and zooms; nothing else scrolls inside a box. The page (document) scrolls: `html/body/#root` are not height-locked, the builder and the play screen take their natural height, textareas grow with their text (`field-sizing: content`), lists and grids wrap instead of capping their height. On the Chakra step the tree pane and resizer are `position: sticky` at 100vh so the tree stays in view while the page scrolls past the builder. Step and sub-page changes scroll the page (`scrollPageTo`, `src/ui/builder/useBodyScrollTop.ts`). `overhaulLint.test.ts` asserts no `overflow: auto/scroll`, no `max-height` cap and no `scrollTop =` in `src/ui`.

## Scroll frame (shared parchment border)

Dropdown: `src/ui/Dropdown.tsx` is the one custom select (scroll-framed button and list, WAI-ARIA select-only combobox: Enter/Space/Arrows open, arrows/Home/End move, Enter selects, Escape closes; picking closes the list and returns focus to the button). The open list is portalled to `<body>` with `position: fixed` and placed by `src/ui/dropdownPlacement.ts`: below the button, else above it, else (taller than the window) in columns pinned to the window. It never scrolls inside and is never clipped or covered by a box. The builder's `Select` wraps it; no native `<select>` remains in `src/ui/builder` (asserted in `Dropdown.test.tsx`).

Race cards (Race step) use the bundled race image (`raceImageUrl`, `src/assets/races/`) as the full-card background with the stats (name, benefit sentence) on an opaque scroll-frame card at the bottom; races with no image show the silhouette (`raceArt.tsx`) on the dark panel instead. Subrace cards reuse the parent race image.

Racial traits (Race step) each sit in their own scroll-frame box (`Section boxed`, inside `.race-traits`), short or long, instead of a divider line.

One shared style, `src/ui/scrollFrame.css` (imported in `main.tsx`), gives cards, boxes and dropdown panels the
"parchment/scroll" look the Ron review asks for: `<div className="scroll-frame">`, plus `scroll-frame--hover` for blocks that
are clickable (soft gold glow on hover and on keyboard focus within, none under reduced motion; the Sheet step's review blocks use it). It is a dark-blue scroll (`--scroll-paper`, a little lighter and different in hue than the app panel, ratio under 2:1) after `assets/scroll*.{avif,webp,jpeg}`: plain `scroll-frame` is the small variant (torn on all four sides, no rolls: chips, stat tiles, dropdowns); `scroll-frame--wide` adds rolled cylinder ends left and right and tears only top and bottom (boxes, sections, cards). The paper is a `::before` layer shaped by SVG mask tiles and the rolls are gradients on `::after` (vector/CSS only, no filter, so it resizes with any content and scrolls cheaply); the edge colour `--scroll-edge` is pale blue; text uses `--scroll-ink`. A frame raises its z-index while focus is inside it, so an open dropdown is not covered by later boxes. Contrast against the sky
`--bg` (edge 3:1 or more, ink on paper 7:1 or more) is asserted in `src/ui/scrollFrame.test.ts`. First use: the builder
`Section` disclosure. Later tickets (race cards, traits, background blocks, the Dropdown) reuse the same class. Builder fieldsets (Feats, Calling), the Proficiencies groups and the Equipment background box wear `scroll-frame scroll-frame--wide` too; no box keeps the old frame (asserted in `scrollFrame.test.ts`). The in-app character sheet (`src/ui/play`: Card, Stat, vitals, ability tiles, notes) and the wizard Sheet step sections wear it; `PlayScreen.css` lightens `--muted` to `--scroll-muted` inside a frame so labels stay readable on the parchment.

## Screen layout (adaptive)

- One fluid unit: `html` font size is `clamp(13px, min(1.1vw, 2vh), 22px)` (20 px at 1920x1080, about 15.8 px on a 1440x900 laptop); every UI size that should scale is in rem. SVG text (element labels, radar labels) stays in user units because the SVG already scales.
- Sidebar: a fraction of the window (default 32 rem, at most 40%, at least 17 rem); dragging stores the fraction (`elementium.sidebarFraction`), double-click resets to the default.
- Profile dock: a column on the right of the stage; the tree is fitted to the rest (`main.dock-open .tree-wrap`), never covered. Default open only where the tree keeps 80% of its size (`dockFits` in `src/ui/layout.ts`); a click stores the user's choice (`elementium.profileOpen`). Hidden on the Sheet step (the sheet shows the full profile).
- Tree view: 1040x860 world units at zoom 1 (`VIEW_W`/`VIEW_H` in `TreeSvg.tsx`); Earth and Air labels start beyond their symbols. The sky still projects with the square `VIEW` in `camera.ts` (parallax only).
- Bottom row: Overview button and a one-line hint (ellipsis, full text in its tooltip) on the left, the music player (`--music-w`) on the right.
- Portrait or narrower than 900 px: builder above (48%), tree below.
- Native window: starts fullscreen; the windowed size is 85% of the monitor's work area, centred (`src-tauri/src/lib.rs` setup), minimum 800x560.

## Readability (decided 2026-11-24)

The screens serve two readers: a player new to Elementium (who needs the explanations) and the designer/DM scanning
fast (who wants them out of the way). Scope is the screen only; the PDF sheet and the class docx are reference
material and stay dense. Terms: **Rules text** and **Summary** in `GLOSSARY.md`. Tickets: `.scratch/ui-readability/`.

- **Rules text is never reworded for the screen.** Presentation changes only, plus summaries.
- **The 60-character rule:** rules text of 60 characters or fewer is shown open and in full, with no summary. Longer
  rules text shows its summary in the section heading, with the full text one click away. One rule for nodes,
  Calling and class features, feats, background features and racial traits.
- **Summaries:** at most 80 characters, mechanics first, no flavour. They live in one summaries file keyed by entry
  id, each stored with the rules text it was written for (ADR `docs/adr/0001-summaries-in-one-file.md`). One summary
  per distinct text (a trait shared by many races is summarised once). A summary whose text has changed is out of date:
  the screen shows the full text instead, and `pnpm check` lists it as a warning without failing.
- **Writing summaries:** a drafting agent writes them and a separate judge agent (Sonnet, fresh context) checks each one
  against its rules text: nothing invented, no number, condition or action type dropped or changed, at most 80
  characters, mechanics first. A failure is redrafted once with the judge's reason, then dropped (the full text shows).
  The owner does not review summaries by hand.
- **Sections start closed.** Which kinds of section the user opened (per kind, e.g. "Weaver mix cards", never per
  entry) is remembered as an app preference, never in the character.
- **"Show explanations"** switch in the builder header opens every section. It is an app preference, off by default,
  and turned on automatically the first time the app opens with no saved character.
- **App copy** (step intros, hints, reasons): at most one sentence always visible; anything longer goes behind a
  disclosure or a "?".
- **Bending block:** one line each for Bend, Bolt and the element choice; the rest behind "How bending works"; each
  element shows only its additional effect.
- **Tree tooltip:** about 28 rem wide; summary first; only the character's own element variants (all of them while
  Shift is held, or when the character has no element yet).
- **Chakra lock:** at level 1 the Chakra step is locked: the tree is veiled by a dark overlay with a large "Locked" (`ChakraLocked`, `chakraLocked(c)` in `src/ui/ChakraLocked.tsx`) and the sidebar page is dimmed and `inert`. It unlocks at level 2 (raise the level on the Basics slider).
- **Chakra step class features:** one line per feature (name and summary); only the newest is open.
- **Radar caption:** behind a "?" in the profile dock; in full on the Sheet step.
- **Footer problem list:** at most 3 lines plus a "+N more" toggle.

## Chakra search

The search box and the tag chips (TOPIC_TAGS) are pinned to the upper-left of the tree window (HTML over the SVG, so pan and zoom do not move them). Matching is core/nodeSearch.ts matchNodes: text matches a node name, text or element variant text; selected chips match any; text and chips combine with AND. Matching nodes glow magenta (.nd.match), a hue no bought or available node uses.

## Calling art (Ron review, ticket 20)

Each Calling has an original vector background (`src/ui/builder/steps/calling/CallingArt.tsx`, no images or fonts) on the Calling step. It fills the whole tab region (`.body-frame` in `Builder.tsx`/`styles.css`: from the bottom of the ten-step bar to the issue list and Back/Next footer), behind the step body, not inside the scrolling body (ticket 14): Master is one element at its apex (rings and rays converging on a peak flame), Weaver is two elements woven together (interlocked rings, strands, a web of nodes), Spirit is a half-lit, half-dark disc with a star constellation. Colours come from `CALLING_COLOR` / `SPIRIT_GRADIENT`. The art follows the Calling shown on the page; the blurb sits on a dark scrim that fades to the art, and the slow motion stops under `prefers-reduced-motion`.

## Fonts

Three tokens in `src/ui/fonts.css`: `--font-display` (titles and big numbers), `--font-body` (running text, buttons, labels; also
`--font-ui`, `--font-serif`, `--font-sans`) and `--font-hint` (hints and explanations: `.hint`, `.explain`, `.note`, `details.help`, `.help-body`).
Private set: Modesto Condensed (one weight, personal-use licence), Alegreya (OFL), Pangea Text (Fontwerk trial). Open set for the public
copy: Nodesto Caps Condensed (CC BY-SA 4.0), Alegreya for body and hints. `src/ui/fonts.open.css` and `src/export/printFonts.open.ts` are the
open versions: `pnpm publish:public` copies them over `fonts.css` and `printFonts.ts`, drops `src/assets/fonts/private/`, and its guard fails on
any modesto/pangea/fwtrial name outside `docs/`. Print: `printFonts.ts` registers TrueType copies with jsPDF (title font for the tree title,
element names and PDF headings; Alegreya for node numbers, legend and reference text). The official sheet fields stay Helvetica.
The Pangea trial licence allows one user for test purposes and no redistribution to third parties.
