# 02: Trim the app's own copy

**What to build:** The app's own explanatory text (not rules text) shows at most one sentence; anything longer goes
behind a disclosure or a "?".

- Bending block (`src/ui/builder/steps/Calling.tsx`, about lines 417-470): one line each for Bend, Bolt and the element
  choice, the rest behind "How bending works"; each usable element shows only its additional effect.
- Radar caption (`src/ui/Radar.tsx`): behind a "?" in the profile dock, in full on the Sheet step.
- Step intros and notes: Basics, Stats, Skills (the class-skills label and notes), Equipment (intro and closing line),
  Feats (empty state, ASI footer) and the Chakra step's click instructions.

Spec: `.scratch/ui-readability/spec.md`.

**Blocked by:** 01

**Status:** done

- [x] Every always-visible app-copy block on those screens is one sentence
- [x] "How bending works" holds the removed explanation, unchanged in meaning
- [x] The dock's radar shows a "?" instead of the caption; the Sheet step still shows it in full
- [ ] Screenshots before and after at 1440x900 and 1000x650
- [x] `pnpm check` passes

## Comments

Built in commit `3bcbcc5` on branch `ticket-02`. Adds a shared `Help` "?" component (`src/ui/builder/Help.tsx`) and
uses it for the radar caption and the step notes. Screenshots were not taken, so the screenshot criterion stays open.
