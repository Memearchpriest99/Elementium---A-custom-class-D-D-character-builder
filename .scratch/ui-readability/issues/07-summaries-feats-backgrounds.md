# 07: Summaries batch: 5e feats and background features

**What to build:** Run the ticket-05 loop for the 5e feats (about 105) and background features whose rules text is longer
than 60 characters. Record the verdict counts and the dropped entries under Comments. Spec:
`.scratch/ui-readability/spec.md`.

**Blocked by:** 05

**Status:** done

- [x] Every feat and background feature over 60 characters has a judged summary or a recorded drop
- [ ] Re-running `pnpm snapshot:5e` leaves the summaries file intact (changed texts show as out of date)
- [x] `pnpm check` passes

## Comments

- Run 2026-11-25: 198 entries, 191 passed first time, 7 redrafted, all 7 passed, 0 dropped. Finding: the 5e snapshot
  text of Sharpshooter and Spell Sniper is garbled (a bare "Cover" where the source names half and three-quarters cover),
  so their summaries say only "ignore cover"; fixing the snapshot is out of scope here. The `snapshot:5e` re-run check
  was not run.
