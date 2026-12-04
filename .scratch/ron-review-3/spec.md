# Ron review 3: owner's notes after reviewing the second review's build (2026-12-04)

Binding spec. The scroll design is approved as is.

- Back and Next buttons are always on screen: no bar, the buttons float in front of the page (Back left, Next right) so they can always be clicked without scrolling. On the finalize step (Sheet) the Finish character button floats the same way.
- Race page: 4 races per row; each race is a card with the portrait on top and the text card below it, separated (not the card on top of the image). Same for subraces. At every window width down to the 1000px minimum.
- Background page: the chosen background's card stays in view (pinned) as the page scrolls down the list.
- Character page (after creation): AI portrait generation, using the Hugging Face model that generated the race portraits (0xJustin/Dungeons-and-Diffusion).
  - Optimise it first for GPU and CPU runtime and check whether the user's machine can load it.
  - Prompt = the character's race, its background and the Appearance text.
  - The result is shown; the user chooses to use it or discard it (also "Generate another"). If used, it is added to the character and saved next to the character JSON file (a PNG beside it; the picture also goes into the portrait field).

## Decisions from the grilling session (2026-12-04)

- Runtime: a helper program shipped with the app (ONNX Runtime on DirectML and CPU), model downloaded on first use into the app data folder (installer stays about 136 MB). The existing Python/PyTorch pipeline (scripts/imagegen/ and C:/Users/guych/Desktop/programming/elementium-image-gen/) stays; it is the reference for quality.
- Tiers: fp16 (about 2 GB), 8-bit and 4-bit. Pick the quantised formats by testing (INT8/INT4 in ONNX versus FP8/NVFP4, whichever fits) with the same seeds; a tier ships only if its portraits are judged acceptable next to fp16. Only the chosen tier is downloaded; the tier can be switched later.
- Hardware: a GPU with 6 GB or more VRAM runs fp16 automatically. Under 6 GB or no GPU: offer a quantised tier on the GPU or the CPU with an "about N minutes" estimate (from a timing test on that machine). The feature is never turned off (not even with low RAM): it warns and lets the user decide.
- Speed targets: GPU (RTX 5060) about 10 s or less per portrait; CPU (Core Ultra 7 255H) 90 s or less using fewer steps; both 512x640.
- Prompt: race mapped to the nearest trained race (reuse scripts/imagegen/race-prompts.json), background mapped to the nearest trained class word, then the Appearance text uncut. The Calling and level are not used.
- Appearance text limit: a live "N words left" counter from the real CLIP tokenizer (77-token budget minus the fixed race and background share), typing stops at the limit everywhere the box appears; text already longer is kept, shown as over the limit, and generation is disabled until trimmed.
- Result step: Use it / Discard / Generate another (new seed). Button in the portrait area of the character page header plus a shortcut in the Appearance box.
- Saving: the app remembers the JSON file path from Save and Load, writes name.png beside it on "Use it", asks the user to save the character first if it has no file, and always stores the picture in the character's portrait field.
- Hosting: GitHub release assets on https://github.com/Memearchpriest99/Elementium---A-custom-class-D-D-character-builder . Publishing is outward-facing: ticket 11 is done only after the owner confirms what gets pushed.
- Granularity: 11 tickets.
