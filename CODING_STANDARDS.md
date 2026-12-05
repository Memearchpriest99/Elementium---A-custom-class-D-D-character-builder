# Coding standards

Read during review. These are judgement calls; the mechanical rules live in tooling (`pnpm check`, the pre-commit hook,
and the import rules in `eslint.config.js`), so skip anything those catch. Domain terms are in `GLOSSARY.md`.

## Character legality

- **Every character change goes through the store**, and the store runs `makeLegal` (`src/core/character/legal.ts`) on
  every path. Builder handlers are plain updates of the field the player changed: a handler that also clears or resets
  another field is putting legality in the UI. Flag it.
- **A choice that depends on another choice** (Calling, Affinity, level, race, background) gets its clearing rule in
  `makeLegal` and a matching check in `staleChoices` (`src/core/invariants.ts`). A diff that adds one without the other
  is incomplete.
- **A Calling-specific rule belongs in that Calling's implementation file** (`callingMaster.ts`, `callingWeaver.ts`,
  `callingSpirit.ts`), reached through the Calling interface (`calling.ts`), not in `legal.ts`, `validate.ts` or a UI step.
  The tree rules (`rules.ts`) and the shared Affinity rules are the only other places that branch on the Calling.
- **`makeLegal` only removes.** It clears a stale choice and never fills an open choice (see `GLOSSARY.md`). Something
  the player must still decide belongs in `validate.ts`.
- **Positional picks** (`racePicks`, `languages`) store an empty slot as `null`, written through `withSlots`
  (`src/core/character/feats.ts`). A picker that assigns `next[i] = v` on a plain copy can leave a gap, and a gap cannot
  be saved.
- **Picks whose order is a rule** (Spirit beats, Weaver Deepening slots) stay gap-free because the step only
  enables the next slot (`enabled` in `spiritStep` and `weaverStep`). The handler writes only that slot's index, and
  clearing a slot clears the slots after it.

## Tauri (`src-tauri`)

Mechanical part: `pnpm check:rust` (cargo test --lib and clippy with warnings as errors, both crates) runs in the
pre-commit hook when Rust files are staged. The rest is judgement:

- **A command validates its input at the boundary.** Every argument that comes from the webview is untrusted: check
  length, range and shape before use, and return a `Result` with a clear message; never `unwrap` on it.
- **Paths stay under a root.** A command that takes a path resolves it against a known root (models folder, app data)
  and refuses anything that leaves it (`..`, absolute paths, symlinks out). Test the refusal.
- **Names are enums.** A tier, a mode or a model name crosses the boundary as a Rust enum (serde rejects the rest), not a
  free string that is later matched or joined into a path.
- **Permissions are scoped.** A capability in `src-tauri/capabilities` names the narrowest plugin permission and path
  scope that works; no blanket `fs:*` or wildcard scope. A new command is listed in exactly the capability that needs it.
- **Network and child processes are fixed.** Download addresses and sidecar binaries come from constants or config, never
  from a command argument.

## Tests

- **Test oracles restate rules on purpose.** `staleChoices` writes each rule out from the data tables instead of calling
  `makeLegal`, so the two cannot agree just by sharing code. Do not flag that as duplication.
- **Test through the interface**: legality through `makeLegal`, store behaviour through `useStore`. A test that imports a
  helper only to test it past its module's interface is testing an internal.

## Copy

- **Hover text, labels and hints match the spec wording** where a spec (`.scratch/<feature>/spec.md`) quotes them. Compare the string in the diff with the quote.

## Words

- New prose and identifiers use the `GLOSSARY.md` terms (Calling, Affinity, legal character, open choice, stale choice)
  and the naming in `CLAUDE.md` (Chakra has no plural; an element's blast extra is its additional effect).
