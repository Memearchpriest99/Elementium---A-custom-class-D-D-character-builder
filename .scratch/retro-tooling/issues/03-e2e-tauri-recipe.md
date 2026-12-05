# 03: Tauri end-to-end recipe and cdp helper

**Spec:** ../spec.md (binding)

**What to build:** Implement point 3. Verify by really running it against the built exe (src-tauri/target/release/elementium.exe exists; the model is already in %APPDATA%/com.elementium.skilltree/models/fp16, do not delete it): seed a character, open the character page, scroll, click, take a screenshot, drive one native dialog with UI Automation. Keep model files out of git.

**Blocked by:** None

**Status:** resolved

- [x] docs/agents/e2e-tauri.md written from a run that worked
- [x] scripts/cdp.mjs usable (scroll, click, type, screenshot, evaluate)
- [x] Native dialog driver shown working
- [x] pnpm check passes (see commit)
