---
paths:
  - "src/sim/**"
---
Balance sim (`src/sim`): read `docs/sim-overview.md`, and the matching `docs/sim-findings/<element>.md` for the element you tune.
There is no legacy band verdict (v2 in `src/sim/v2` is the verdict). Legacy suites rewrite their `*_Report.md` in `docs/reports/` only under `pnpm sim:legacy` (WRITE_REPORTS=1).
A lasting multi-round effect must be flagged `conc` or given a once-per-encounter pool, or the engine recasts it every round.
