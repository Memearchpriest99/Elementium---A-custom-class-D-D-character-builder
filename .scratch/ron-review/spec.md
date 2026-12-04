# Spec: Review session of the Elementium app with Ron

Source: `docs/Review Session of Elementium app with Ron.pdf` (the user's decision: every line is binding and must be satisfied). Transcribed verbatim, grouped as the PDF groups it.

## General
- Buttons on the start screen should be off except when I hover over them with the mouse. If there is an existing character, the default should be on "Continue", and if not, the glow should be on "New Character".
- Animation of the beautiful sky background should change according to mouse location – not only the moving perspective, but also soft animations of strings creating constellations between brighter stars should appear in the stars that are closest to the mouse (use a 1 hop graph filter with a soft bright animation appearing slowly, giving a calm and collected vibe).
- Key words (element names, callings, etc.) should be color coded, and use emphasized colors (with contrast) so it is more visible against a dark background (e.g dark purple should have some glow to it)
- "Back" button is mostly hidden – put it on the left side of the page on the farther side of the "next" button.
- Once we enter a page with a scrolling option, it sometimes starts at the bottom. We should start at the top of the page. Once the page has been filled (it has no remaining choices left) we should start at the bottom of the page if we return to it.
- Add icons to the "back" and "next" buttons to make them more inforgraphic.
- N choices remaining should count how many areas where not yet filled. Currently it says I have 1 choice remaining when the equipment page has 4 choices left, and I haven't even made any chakra investment in the tree (which should also count as a choice).
- Design should use a "parchment/scroll style" for borders, instead of straight text for drop downs.

## 1. Basics
- Make level slider more informative – user should understand what is the minimum and maximum level. Change its design to look like a start constellation that is viewed from the side.
- Remove optional text if irrelevant
- Name UI should be emphasized – most important choice of the character builder. We should write "Name your character" with a call to action, place it more in the center and the rest (level and sources) should be pushed down).

## 2. Races
- Turn human-like logos into actual race images from the internet. Each race card should have a background of the race image, and the actual card which holds the stats, uses the same "scroll-like" design we've talked about before.
- Once a race is chosen:
  - Source should be written next to the race name, then size and speed should be below (one below each other)
  - Ability Scores -> Ability Score Bonuses title, the chosen bonus should be in the same line as the set bonus, and they should be more aligned in terms of font.
  - Skills – change tickboxes to a dropdown list. If the race has more than one racial skill to choose from, put dropdown buttons one next to each other (same line).
  - Languages – move language proficiency choice to the race page (if the source of the language given is from a racial feature). A language given to you from your background (see chapter 5) should be chosen in the background page. If a language was chosen by default (e.g. everybody knows Common), it should be placed in a locked dropdown piece that's a bit greyed out. Languages should be placed side by side on the same row.
  - Traits: instead of a line, give each trait a scroll-design box that covers it, which makes it easier to differentiate from your other traits.

## 3. Calling
- For each calling we should add a background art that shows "the potential" of that calling – and what makes it stick out from the other callings (what makes it special). It should take some bandwidth from the user's attention span.
- When on a Calling page, hovering the "element" word, should not show elements that the calling cannot use (e.g Master cannot use light or dark).
- Hovering the chakra, change the wording to "The points you spend on the class' skill tree; you earn them as you level up"
- A calling button should brighten up colorfully when you hover it, but it should not change the text displayed on the screen until the user actually clicks the button. A displayed calling should have the text of the button a bit larger.
- When hovering "main element" on the weaver's page, the text should say that the main element is the element that decides the character's main ability modifier when it comes to class related rolls and ability checks. Both elements cannot be changed once chosen so the current text is simply wrong – change this also in the page's actual text as well as the hint given on hover.
- The design for callings should be color coded.
- Pressing next on the calling page should only be possible once all calling related choices have been made (currently once a calling is chosen, I can press next to move to page 4 stats, even without choosing an element.
- Page 2 and 3 of the calling page should be on the same page if a character's level is below 3.

## 4. Stats
- "Final includes…" should have the same vertical distance from the word charisma as the vertical distance between the "Points left: 27/27" to the "base | cost | final | Mod".
- Numbers below their titles base | cost | final | Mod should be centered below their title (do not move the title, move the number columns).

## 5. Background
- "it grant skills, tools or languages" should turn into "it grant skills, tools and languages"
- Blocks should use the "scroll" design and look more "fantasy" oriented
- Next to the skills that the background gives proficiency in, we should write the relevant ability score (e.g. Insight (Wis), Religion (Int))
- If a background grant you a choice (skills, tools, languages, etc.) you should be able to make that choice on the background page.

## 6. Proficiencies
- Choices that affect proficiencies that were made outside of this page should be synced, such that the user can see the choices he already made, or change them here (maybe after he took some time to think about his choices, he may want to change them).

## 7. Equipment
- Equipment is fine.

## 8. Chakra
- Page should appear darkened and blocked to characters of level 1. The screen should display in large "Locked" and not allow the user to touch this page.
- Print / Sky theme button should be removed – sky theme is the default and only theme for the app.
- Add a search function that allows the user to search for nodes that have the searched value in them. Nodes that do, should glow brighter (but differently than nodes that had been bought already).
  - We should also add basic tags to the nodes so below the search bar we can press an existing tag on the graph (e.g blast, elemental body, ward, bolt, bending)
  - Search bar and tags should be on the upper left corner of the chakra graph window, staying static (agnostic to where the user is looking or zooming into).

## 9. Sheet
- Each block should glow a little when hovered, to make the user understand that the blocks are clickable.
- In the PDF, don't write "choose one" or similar texts when the choice had already been made (e.g in "Your elements" writing "Fire - bolt damage (choose one): Fire" is weird and irrelevant.)
- In the "in app character sheet" we should change boxes to use the same "scroll" design.
- Add animations to relevant buttons such as "damage" (e.g screen glow in red"), "Heal" (screen glow in green)
- Allow user to enter current HP, and if it is changed, note if it was raised or reduced to add the same animation as the "damage" / "heal" buttons.
- Character sheet background should use the same dynamic sky background the first "Elementium" menu page. Currently if we reach the character sheet after completing the character creation process, the background is blurred (similar to what we had in the character creator). When I closed the app and re-entered, background turned into the beautiful sky background.

## Decisions from the grilling session (2026-12-02/03)
- The Ability Bonuses, Skills, Languages and Traits bullets belong to the Race step; "4. Stats" has only its two bullets.
- Race images and Calling art are bundled offline (licensed images with an attribution file, one per main race, subraces share it, current silhouette as fallback; Calling art is original SVG).
- Start screen: only the hovered button glows; on mouse-leave the default glow returns to Continue (saved character) or New Character.
- Constellation strings (1 hop around the stars nearest the mouse) appear on every sky screen, including the character sheet (no blur).
- Only the on-screen theme toggle and print rendering go; PDF/SVG export keeps its print theme.
- Remaining-choices counter reads like "N sections unfilled"; Chakra counts as unfilled from level 2 until zero points are left; at level 1 it is locked and not counted.
- A page starts at the top; once filled it starts at the bottom when revisited.
- Calling: below level 3 sub-pages Element and Choices merge. Weaver element lock: fix the wording only (rules already say it), Next disabled until all Calling choices are made.
- One shared scroll-frame style and one custom scroll Dropdown component replace native selects.
- Languages: fixed languages given by the racial feature (e.g. Common and Elvish for an elf) are shown locked and greyed on the Race page; racial choices on the Race page; background choices on the Background page; Proficiencies is a synced, editable view over the same data.
- Keywords: colors apply to in-app text only (not the PDF). Palette is proposed with the ui-ux-pro-max design skills, rendered as a swatch preview on the dark sky and approved by the user before use. Dark gets a lit purple with glow.
- Chakra search works like the Path of Exile passive tree search: matching nodes glow in a distinct hue; tag chips (any selected tag matches; with text, both must match); search box and chips pinned to the upper-left of the graph window.
- HP: Damage/Heal play a short red/green screen-edge glow (~0.6 s, none under reduced motion); typed current HP commits on Enter/blur, clamped 0..max, plays the glow by direction.
- Level slider: 1-20 stars joined as a constellation seen edge-on, min and max labeled, keyboard usable.
