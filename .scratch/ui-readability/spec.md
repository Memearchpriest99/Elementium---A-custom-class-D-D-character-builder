# Spec: readable screens (less wall of text)

Status: done

Decisions and rules: `docs/visual-theme.md` "Readability"; terms in `GLOSSARY.md` (Rules text, Summary); ADR
`docs/adr/0001-summaries-in-one-file.md`.

## Problem Statement

Many builder screens open with long blocks of prose. An audit on 2026-11-24 (1440x900) found these the worst:
the Bending explanation on the Calling step (about 300 words, open by default), the Weaver mix and Binding cards (300+
words, all open), the background feature (open, up to 227 words), the selected feat's text (always visible, up to 300
words), the Chakra step's class features (all open, about 400 words at level 8), the tree tooltip (up to about 180
words in a 21 rem column), the radar caption (about 33 words repeated in the dock) and racial traits (up to 383 words
when opened). Most offenders are `details` elements that default to open.

## Solution

Sections start closed behind a heading that carries a one-line summary; a "Show explanations" switch opens all of them
for a new player. Short rules text (60 characters or fewer) is shown in full and open. The app's own copy is cut to one
visible sentence. Summaries are drafted and judged by agents, stored in one file, and fall back to the full text when
out of date.

## Tickets

1. `issues/01-sections-start-closed.md`
2. `issues/02-trim-app-copy.md`
3. `issues/03-footer-problem-list-cap.md`
4. `issues/04-tooltip-own-elements.md`
5. `issues/05-summaries-file-and-judge-loop.md` (includes the batch for our own content)
6. `issues/06-show-summaries.md`
7. `issues/07-summaries-feats-backgrounds.md`
8. `issues/08-summaries-racial-traits.md`

## Out of scope

The PDF sheet, the class docx, the Sheet step's stat paragraphs, and any change to rules wording.
