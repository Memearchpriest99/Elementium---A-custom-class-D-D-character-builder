# Implementer subagents (implement-spec runs)

Read before launching implementer, merger or fixer subagents.

- **Model:** pass `model: 'sonnet'` on every launch; the default is Haiku, which is too weak for tickets.
- **Merge before launch:** merge any branch a ticket depends on (a palette, a shared component) into the integration branch first, then launch. Commit local ticket-file edits first (`--no-verify`, docs only) or the merge refuses.
- **Merge only through `node scripts/merge-ticket.mjs <branch>`** (run on the integration branch, clean tree). It merges with --no-ff, runs `pnpm check` on the result and aborts the merge, leaving the branch untouched, if the check fails. Never run a bare `git merge <ticket-branch>` into the integration branch: clean merges have produced duplicate-import breakage twice.
- **Default branch is `master`.** The integration branch merges into `master`.
- **Visual criteria need a screenshot:** run `pnpm dev`, then `pnpm shot --demo --step=<id> --size=1000x650` (see `scripts/shot.mjs`), and open the PNG with Read. Tick a visual acceptance box only after viewing it; write "not verified" otherwise.
- **Use `pnpm shot --serve ...`** (starts Vite from your worktree on a free port, shoots, stops it): several worktrees run at once and port 1420 may belong to another one. Without `--serve`, `pnpm shot` refuses a server on 1420 that does not serve this worktree (the dev server answers `/__root` with its folder).
- **Windows long paths:** `core.longpaths` is set for this repo, but `git worktree remove` can still fail with "Filename too long". Remove a stuck folder with an empty scratch directory:
  `robocopy <empty-dir> .claude/worktrees/<name> /MIR` then `Remove-Item` it, then `git worktree prune`.
- Agents' own `pnpm check` reports can be wrong; rerun it on the integration branch before trusting it.

## Prompt template

Fill the angle brackets and paste as the subagent prompt. The rules above apply and are not repeated here.

```
You implement ticket <NN> of <feature>: .scratch/<feature>/issues/<NN>-<slug>.md (its spec, ../spec.md, is binding).

Setup
- Work in your own worktree, on a branch cut from <integration branch>. Read CLAUDE.md, docs/agents/implementers.md and the ticket
  and its spec. Do not touch other tickets' files.
- Use model sonnet if you launch helpers.

Build (red, green, refactor)
- Use the mattpocock-skills:tdd skill: one failing test, the smallest change that passes it, then the next. Test through public
  interfaces, no mocks of your own code.

Verify
- pnpm check must pass; add pnpm check:rust when you touched .rs or Cargo files.
- Anything visual: pnpm shot --serve --demo --step=<id> --size=1000x650, then open the PNG with Read before ticking the box.
- Anything only the built app can show (Tauri commands, capability scopes, native dialogs, the image helper): follow
  docs/agents/e2e-tauri.md (node scripts/cdp.mjs help).
- A box you could not check stays unticked and says "not verified".

Finish
- Commit on your branch (the pre-commit hook runs pnpm check). Tick the ticket's boxes and set its Status to resolved.
- Do not merge. The integration branch is merged through node scripts/merge-ticket.mjs <your-branch> by the person running you.

Report (under 150 words)
- Branch name and last commit; what changed; boxes ticked and not verified; anything you decided that the ticket did not say.
```
