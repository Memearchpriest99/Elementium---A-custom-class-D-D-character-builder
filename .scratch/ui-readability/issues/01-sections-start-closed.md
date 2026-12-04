# 01: Sections start closed, with a "Show explanations" switch

**What to build:** Every collapsible section in the builder starts closed. Today many `details` default to open: the
Calling Bending block, Chi, Weaver mixes and Binding, the Spirit/Master Calling entries, the background feature and the
Chakra step's class features. A "Show explanations" switch in the builder header opens them all. It is an app preference
in localStorage (never in the character), off by default, and turned on automatically the first time the app opens with
no saved character. Sections the user opens by hand are remembered per kind (for example "Weaver mix cards"), never per
entry, also as an app preference. Rules text of 60 characters or fewer is not put behind a disclosure at all (the
60-character rule in `docs/visual-theme.md`). Spec: `.scratch/ui-readability/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] No builder section defaults to open unless "Show explanations" is on
- [x] The switch opens every section; turning it off restores the remembered per-kind state
- [x] First launch with no autosave turns the switch on; it is never saved in the character or the PDF
- [x] Opening a section by hand opens that kind next time (per kind, not per entry); storage failures are harmless (try/catch)
- [x] Rules text of 60 characters or fewer shows in full with no disclosure
- [ ] Screenshots before and after for the Calling (Master, Weaver, Spirit), Background, Feats and Chakra steps
- [x] `pnpm check` passes

## Comments

- Built in commit 83332ca (branch `ticket-01`): `src/state/prefs.ts` (app prefs, localStorage key `elementium.prefs.v1`),
  `src/ui/builder/Section.tsx` (every builder `details` now goes through it), switch in the Builder header.
- Screenshots: only "after" shots were taken (Calling Weaver closed and with the switch on, Background, Chakra), in the
  Browser pane, not saved to disk. No "before" shots and no Master or Spirit character was captured, so this box stays open.
- Closed 2026-11-25 with the integration branch `ui-readability`. Screenshots: "after" shots were taken during the
  code-review pass (Calling Weaver/Master/Spirit, Race, Feats, Background, Chakra; not kept in the repo); no "before"
  shots were kept, so that box stays unticked. Review fixes in commit 9860a27 (Section owns the summary lookup by rule id).
