# 10: Generate portrait on the character page

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** A Generate portrait button in the portrait area of the character page header and a shortcut in the Appearance box. It builds the prompt (ticket 04), runs the hardware check and download if needed (07, 08), runs the helper (06) with a progress bar and cancel, then shows the result with Use it, Discard and Generate another (new seed). Use it saves through ticket 09. Shows the model licence credit and use restrictions in the app.

**Blocked by:** 04 Prompt builder; 06 Generation helper; 07 Hardware check; 08 Download manager; 09 Remember the JSON path

**Status:** resolved

- [x] End to end on this machine: button to portrait to Use it saves PNG and portrait (verified twice in the built exe over CDP and UI Automation: real fp16 generation on the GPU, Use it, name.png beside the JSON; scopes confirmed)
- [x] Discard keeps the old portrait; Generate another gives a new image
- [x] Cancel works at every stage (checking, choosing, download, generation: tested); licence credit shown
- [x] Screenshots viewed (dialog states choose, generating, preview via the dev hash #portrait=<phase>; the others not viewed); tests for the flow logic
