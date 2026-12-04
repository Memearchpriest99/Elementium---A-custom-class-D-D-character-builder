# 10: Generate portrait on the character page

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** A Generate portrait button in the portrait area of the character page header and a shortcut in the Appearance box. It builds the prompt (ticket 04), runs the hardware check and download if needed (07, 08), runs the helper (06) with a progress bar and cancel, then shows the result with Use it, Discard and Generate another (new seed). Use it saves through ticket 09. Shows the model licence credit and use restrictions in the app.

**Blocked by:** 04 Prompt builder; 06 Generation helper; 07 Hardware check; 08 Download manager; 09 Remember the JSON path

**Status:** ready-for-agent

- [ ] End to end on this machine: button to portrait to Use it saves PNG and portrait
- [ ] Discard keeps the old portrait; Generate another gives a new image
- [ ] Cancel works at every stage; licence credit shown
- [ ] Screenshots viewed; tests for the flow logic
