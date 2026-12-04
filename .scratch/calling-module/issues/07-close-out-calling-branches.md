# 07: Close out: no stray Calling branches

**What to build:** With all three Callings behind the interface, finish the module's shape. Helpers that only one Calling uses stop being exported from the shared character-features module, so the Calling interface is the way in. No code outside the Calling module branches on the Calling, except the Chakra tree rules and the Affinity rules the spec keeps outside it. The docs that describe the Calling code (tree rules, builder and export, class design) describe the module and its interface; the status doc marks candidate 2 done; the reviewer's coding standards gain a line that Calling-specific rules belong in that Calling's implementation. Spec: `.scratch/calling-module/spec.md`.

**Blocked by:** 04 (Master behind the Calling interface), 05 (Spirit behind the Calling interface), 06 (Weaver behind the Calling interface)

**Status:** done

- [x] A search for branches on the Calling outside the module finds only the tree rules and the Affinity rules
- [x] The shared features module exports no Master-, Spirit- or Weaver-only helper
- [x] Docs and the status entry describe the finished module; CODING_STANDARDS.md names where Calling rules live
- [x] `pnpm check` and the full test suite pass

## Comments

Done 2026-11-24 on the `calling-module` integration branch in commit 2a2c27a; review fixes for the whole module in 257e8d8.
