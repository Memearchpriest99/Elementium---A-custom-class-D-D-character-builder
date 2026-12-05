# End-to-end runs against the built Tauri exe

Drive `src-tauri/target/release/elementium.exe` (the real WebView2 app, real Tauri commands, real native dialogs) from Node.
Everything below was run and worked on 2026-12-04 (Windows 11, WebView2, Node 24). Use it for anything the dev server and
`pnpm shot` cannot show: Tauri commands, the capability scopes, native Save / Open / message dialogs, the image helper.

Tools: `scripts/cdp.mjs` (Chrome DevTools Protocol client, plain Node 22+, no dependencies) and `scripts/dialog.ps1` (UI
Automation and Win32 driver for native dialogs; `cdp.mjs dialog` calls it). Run `node scripts/cdp.mjs help`.

## Recipe

1. **Build** if the exe is missing or older than the sources: `pnpm tauri build --no-bundle`. A worktree has no `target`
   folder; `cdp.mjs` falls back to the main checkout's exe (override with `ELEMENTIUM_EXE`). Close any running copy first.
2. **Launch** with remote debugging and a scratch profile: `node scripts/cdp.mjs launch`. It sets
   `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9222` (`CDP_PORT` changes it) and
   `WEBVIEW2_USER_DATA_FOLDER=<new temp folder>`, so localStorage starts empty and your real autosave is never touched.
   It kills the instance it started last time and waits until the page has loaded. `node scripts/cdp.mjs stop` ends it.
   The app's own data (the model in `%APPDATA%/com.elementium.skilltree/models`) is NOT in that folder: do not delete it.
3. **Seed the autosave**: `node scripts/cdp.mjs seed elementium.character.v2 scripts/e2e-character.json` writes the file
   into localStorage and reloads; the main menu then shows "Continue Aria". (`SAVE_KEY` is in `src/state/autosave.ts`.)
   Any character JSON works; `scripts/e2e-character.json` is a minimal one (name, level 8, Weaver).
4. **Drive the page**:
   - `click "text=Continue"` (smallest element containing the text), `click "#css-selector"`, `click 120,340` (viewport px)
   - `scroll 600` (mouse wheel at the window centre; `scroll -600 ".some-panel"` over an element)
   - `type "input.name" "text"`, `key Enter`
   - `text` prints the page text, `js "<expression>"` evaluates in the page (awaits promises), `shot out.png` screenshots
     (open the PNG with Read before ticking a visual criterion)
5. **Native dialogs** open on a thread of the app and block the page, so start them with a click, then answer with
   `node scripts/cdp.mjs dialog "<title>" <Button> [--file=<path>]`:
   - Save / Open (`Save As`): `dialog "Save As" Save --file=C:\scratch\x.json`. The path is turned into backslashes
     (a File name box rejects `/`); the button is not pressed when the box is not found. `Cancel` closes it.
   - Message / question boxes (title `Elementium`): `dialog Elementium OK` (`Yes`, `No` work the same way through the
     TaskDialog's `CommandButton_N` ids; only OK was exercised).
   - The dialog is a child window of the app window, so it is not in the top-level window list.
6. **Clean up**: `node scripts/cdp.mjs stop`, delete the scratch files you saved.

Verified run (this is what produced the recipe): launch, seed, click Continue (builder opens), scroll the race list (the
page's scrollTop went 0 to 600), screenshot, Menu, Save file, native "Save As" answered with a scratch path (the JSON
appeared, 1174 bytes, name Aria), then a native message box answered OK.

## Gotchas

- **Save to a scratch path.** The Save As box opens in the project's `characters/` folder; pressing Save with its default
  name writes there (an early attempt did). Always pass `--file=`.
- `localStorage` access right after launch fails with "Access is denied": `launch` waits 1.5 s after the page appears;
  keep that if you script your own start-up.
- The common Save dialog hides its buttons and File name box from UI Automation, so `dialog.ps1` uses Win32 messages
  (WM_SETTEXT on the File name edit, BM_CLICK on button id 1). Sending keys does not work reliably (the dialog may sit
  behind other windows and never get focus).
- One WebView2 profile folder per running instance, one `CDP_PORT` per instance (use 9223 to run two).
- The capability file gates every plugin command: a command the page invokes without a permission fails with "not allowed
  by ACL" (`js "window.__TAURI_INTERNALS__.invoke('plugin:dialog|ask', {message:'x'}).then(String, String)"` shows it).
  This run found that `dialog:default` does not include `ask` or `confirm`, so `askYesNo` (save before saving the
  portrait) was denied in the exe; `dialog:allow-ask` is now in `src-tauri/capabilities/default.json` (needs a rebuild).
- Keep model files out of git: `.gitignore` covers `*.onnx` and `*.safetensors`.
