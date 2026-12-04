# Ron review 2: owner's notes after reviewing the app (2026-12-04)

Binding spec (the owner's review of the app after the Ron review merge). Reference images are in `assets/`: scroll.avif, scroll 2.webp, scroll 3.jpeg (scroll examples), high elf.jpeg, gith.jpeg (race portrait examples), custom lineage.jpeg (the Custom Lineage image).

- Basics tab: do not write "minimum" and "maximum" under level 1 and 20; it is clear without saying.
- Scroll design: the owner does not like the new "scroll" design (it was only a color change). Make something similar to the examples (scroll, scroll 2, scroll 3) that fits the design of the rest of the app. Dark blue scrolls, not the exact same color as the rest of the app, contrast small but noticeable.
- No scrollable elements inside boxes in the UI: only the page scrolls. If a box is too small, make it taller, do not make it scrollable.
- Race images: many races still have no image, and the chosen style does not fit. Wanted: animated, realistic versions; colored; a portrait mainly of the face of that race (examples: "high elf" for elf, "gith" for gith). All races get an image except "Custom lineage", which uses the question-mark elven portrait in assets.
- Calling page: the backgrounds are loved, except Weaver's: very beautiful but does not move and lacks the vibrant animation of Master and Spirit; Spirit could also get more moving elements. The animations look like a cropped image next to the Back and Continue buttons: the animation should cover the whole tab, upper limit the 10 step pages (Basics, Race ... Sheet), lower limit the "- choose your elements" border.
- Dropdowns: choosing an option closes the dropdown. A dropdown opened inside a UI element must show the entire list of options correctly, not blocked by other UI elements.
- Chakra page: the constellation background animations get significantly lower opacity (almost invisible).
- Chakra page: nodes that make the user make an additional choice (for example #3 Student of the Elements: choose a skill proficiency) add that choice to the left window as another box; the Proficiencies page is updated with those choices, and of course the character sheet.
- Character sheet: rename "Appearance & Notes" to "Backstory & Notes". Add a wide text box called "Backstory" below the appearance and notes boxes, as wide as the whole page.
- The music player stops after one song; it should move to the next one on the list.
- Weaver Calling: the secondary element is always the one not chosen as the main element, so the secondary choice there is irrelevant.

## Decisions from the grilling session (2026-12-04)

- Race portraits are generated locally with https://huggingface.co/0xJustin/Dungeons-and-Diffusion on the owner's RTX 5060 (ollama / llama.cpp may be installed but are text runtimes). Pipeline: (a) inspect the model's training and data before prompting; (b) trained race: normal prompt; (c) untrained race: describe it from the nearest trained race (e.g. gith from goblin); (d) view the image, check it against the spec, refine the prompt, repeat. The agent does this itself.
- Only the tree canvas may scroll inside the UI; everything else (including dropdown option lists and textareas) grows or lays out instead.
- Wide scroll boxes have rolled ends and torn edges; small boxes and chips have the torn parchment shape only.
- Constellations: lower opacity on the Chakra page only.
- Only Student of the Elements and Tool Mastery store a node pick; the other "choose" nodes are made in play.
- Weaver: drop the secondaryElement field and picker; the secondary is the other element of the pair; old saves migrate.
- Backstory: in the app and in the PDF; a long backstory gets an added PDF page instead of overflowing its sheet box.
- Race image generation stays one ticket (19).
