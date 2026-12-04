# 08: Summaries batch: racial traits

**What to build:** Run the ticket-05 loop for racial traits whose rules text is longer than 60 characters: 698 of 883
traits, 410 distinct texts (counted 2026-11-24), each summarised once and shared by every race that has that text.
Traits of 60 characters or fewer stay open and in full, with no summary. Record the verdict counts and drops under
Comments. Spec: `.scratch/ui-readability/spec.md`.

**Blocked by:** 05

**Status:** done

- [x] Every distinct trait text over 60 characters has a judged summary or a recorded drop
- [x] Short traits show open and in full on the Race step
- [x] `pnpm check` passes

## Comments

- Run 2026-11-25: 408 distinct texts, 402 passed first time, 6 redrafted, 1 dropped (`trait:radiant-consumption`: the
  summary said "foes" but the trait also hits allies within 10 ft). Display of short traits is ticket 06.
