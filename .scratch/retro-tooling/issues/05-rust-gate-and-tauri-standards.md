# 05: Rust checks in the gate and Tauri standards

**Spec:** ../spec.md (binding)

**What to build:** Implement point 5. Verify: run pnpm check:rust, show the pre-commit hook runs it only when Rust files are staged (stage a trivial Rust change and a TS-only change), and show clippy findings are fixed or justified.

**Blocked by:** None

**Status:** resolved

- [x] pnpm check:rust runs cargo test --lib and clippy for both crates
- [x] Pre-commit hook triggers it only for staged Rust files
- [x] CODING_STANDARDS.md has the Tauri section
- [x] pnpm check passes
