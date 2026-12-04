# Elementium: a custom D&D class and character builder

A desktop app (Tauri 2, React 19, TypeScript, Vite) for designing, balancing and printing the radial skill tree ("Chakra") of the homebrew class Elementium, plus a character builder, an in-app character page, a PDF export and a balance simulation. Rules and design notes are in `docs/`; start with `CLAUDE.md`.

## Not included in this repository

Some files are not the author's, so they are left out:

- `bgm/`: the background music. The app plays any `bgm/*.mp3` it finds next to the project or the executable; add your own. The Tauri bundle config lists `../bgm` as a resource, so create the folder (it may be empty) before `pnpm tauri build`.
- `src/data/5e/`: the 5e race, class, spell and feat snapshot. Create it with `pnpm snapshot:5e` and `pnpm snapshot:classes` (they fetch from 5etools); the app and several tests need it.
- `src/assets/dnd5e-character-sheet.pdf`: the official 2014 character sheet the PDF export fills in. Place your own copy at that path.
- `assets/`: reference images used during design.

Race portraits in `src/assets/races/` were generated with Dungeons-and-Diffusion by 0xJustin (CreativeML OpenRAIL-M, finetuned from Protogen and Stable Diffusion); the elf, gith and custom lineage portraits are reference pictures supplied by the project owner.

## Portrait model (AI character portraits)

The character page can generate a portrait with Dungeons-and-Diffusion by 0xJustin (CreativeML OpenRAIL-M, finetuned from Protogen and Stable Diffusion), converted to ONNX in three tiers (fp16, int8, int4). The app downloads the chosen tier on first use from the release `models-v1` of this repository; the conversion scripts are in `scripts/imagegen/` and the helper program is `imagegen-helper/` (see `docs/imagegen-helper.md`). Run `pnpm build:helper` before `pnpm tauri build`. The model licence's use restrictions apply to the weights and to anything generated with them.

## Develop

```
pnpm install
pnpm check      # typecheck, lint, format, tests
pnpm dev        # Vite only (no Tauri APIs)
pnpm tauri build --no-bundle
```

D&D, Dungeons & Dragons and the official character sheet are trademarks of Wizards of the Coast. This is an unofficial fan project.
