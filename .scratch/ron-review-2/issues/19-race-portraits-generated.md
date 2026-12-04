# 19: Generate the 63 race portraits

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** For every main race except Custom Lineage (and Elf and Gith, which the owner supplied), generate a colored, realistic/animated face portrait with the model from ticket 18 and put it in the manifest from ticket 17. Per race: if the model was trained on it, write a normal prompt; if not, describe it from the nearest trained race; then look at the image, and refine the prompt and regenerate until it fits (colored, realistic/animated, a portrait mainly of the face, recognisably that race, no text or watermark, same style as the owner's examples). Keep each final prompt next to the image (a prompts file) and update the attribution file.

**Blocked by:** 17 Race portraits in the app: crop, manifest, Custom Lineage; 18 Local image generation setup

**Status:** resolved

- [x] Every main race except Custom Lineage has an image in the manifest (the missing-races test passes with an empty list)
- [x] Each image was viewed and accepted against the spec; prompts recorded
- [x] Style is consistent across races; attribution/licence note updated
- [x] Race page screenshot viewed with a sample of the new images
