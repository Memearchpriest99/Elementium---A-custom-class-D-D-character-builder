# Implementer subagents (implement-spec runs)

Read before launching implementer, merger or fixer subagents.

- **Model:** pass `model: 'sonnet'` on every launch; the default is Haiku, which is too weak for tickets.
- **Merge before launch:** merge any branch a ticket depends on (a palette, a shared component) into the integration branch first, then launch. Commit local ticket-file edits first (`--no-verify`, docs only) or the merge refuses.
- **Default branch is `master`.** The integration branch merges into `master`.
- **Visual criteria need a screenshot:** run `pnpm dev`, then `pnpm shot --demo --step=<id> --size=1000x650` (see `scripts/shot.mjs`), and open the PNG with Read. Tick a visual acceptance box only after viewing it; write "not verified" otherwise.
- **Windows long paths:** `core.longpaths` is set for this repo, but `git worktree remove` can still fail with "Filename too long". Remove a stuck folder with an empty scratch directory:
  `robocopy <empty-dir> .claude/worktrees/<name> /MIR` then `Remove-Item` it, then `git worktree prune`.
- Agents' own `pnpm check` reports can be wrong; rerun it on the integration branch before trusting it.
