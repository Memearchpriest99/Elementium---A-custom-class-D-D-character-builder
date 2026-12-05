# 01: Script for the clean public-repo copy

**Spec:** ../spec.md (binding)

**What to build:** Implement point 1 of the spec. Verify: run it in dry-run mode against the real repo, show the file list diff against the public repo state, and prove the guard fails (put a fake bgm/x.mp3 or a .onnx file in a scratch copy and show the refusal). Do not push to the public repo while verifying (no --push).

**Blocked by:** None

**Status:** resolved

- [x] Dry run produces the clean tree and a report
- [x] Guard fails on a banned path, weights file and the email domain (shown)
- [x] Doc line in CLAUDE.md and the memory note stay consistent
- [x] pnpm check passes
