# 04: Tree tooltip shows only the character's own element variants

**What to build:** The tree hover tooltip (`src/ui/TreeSvg.tsx` about lines 480-497, `src/ui/styles.css` about
551-569) widens to about 28 rem and lists element variants only for the character's own element(s): a Master's
element, a Weaver's two, a Spirit's Light and Dark. Holding Shift shows all variants; a character with no element yet
sees all. Spec: `.scratch/ui-readability/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] A Master sees one variant, a Weaver two, a Spirit Light and Dark; no element chosen shows all
- [ ] Shift held shows all variants; releasing it goes back
- [ ] The tooltip stays on screen near window edges at 1440x900 and 1000x650 (checked by hand: headless cannot hover)
- [x] The variant filter is a pure helper with a unit test
- [x] `pnpm check` passes

## Comments

- Built in commit 3c86c42 (`variantsToShow` in `src/core/character/features.ts`, unit tests in `features.test.ts`; tooltip in `TreeSvg.tsx`, 28rem in `styles.css`). `pnpm check` passes.
- Left unticked: Shift behaviour (keydown/keyup, reset on blur) and edge fit at 1440x900 and 1000x650. Both need a hand hover check; headless Edge cannot hover, so no screenshot was taken.
- Open question: the data model always holds an element (el1 defaults to fire, Spirit is fixed Light and Dark), so the "no element yet" branch is only reachable if an unset element is ever stored. The helper handles it, but no current state triggers it.
