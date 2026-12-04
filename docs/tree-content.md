# Skill tree content (abilities.json)

Read when editing node text, diamonds or `docs/design/Skill_Tree.md`.

- **Skill tree content (drafted, to review):** `src/data/abilities.json` has text for all 194 nodes (schema `NodeAbilitySchema`
  in `src/data/schemas.ts`, loaded into `GameData.abilities`); `docs/design/Skill_Tree.md` is the readable copy of the same draft
  (keep the two in step by hand; `src/data/skillTree.test.ts` fails on any difference in name, text, cost, action or element variant, or a node listed in only one). Rules: **ordinary nodes are `upgrade`s** of Bend, Bolt, Blast,
  Ward, Elemental Body, chi or give a small general benefit; **the 16 diamonds are `ability` nodes**: new,
  element-specific actions with a chi cost (inner 1-2, outer exit 2-3) and an `elementModifiers` entry per element, never
  an upgrade of a feature. A character sees the variant for their own element(s) (`variantsFor` in
  `core/character/features.ts`; hover panel and PDF reference page). Numeric `effects` (max chi, speed, HP per level, bolt
  attack, Elemental Guard unarmored AC) are applied in `core/character/derived.ts` (`treeEffects`); everything else is
  descriptive text. `src/data/abilities.test.ts` enforces coverage (every feature upgraded in each region, wedge and
  mastery clump), the diamond rules and "no spells", and the **no-double-effects rules**: no boundary/mastery node gives
  resistance or immunity to its own element's damage types (Elemental Resistance L6 / One with the Element L18 do), no node
  or diamond variant repeats its element's bolt additional effect (Fire ignite/dim light, Water speed reduction, Air push,
  Earth difficult terrain, Metal pull, Wood temp HP, Light outline, Dark no-healing), every flat stat bonus has one
  source, and names and texts are unique. **Elemental mastery is level 16+ power** (auras, once-per-rest 8d6-16d6 area
  attacks costing 5 chi, extra bolts, maximum-damage turns), benchmarked against capstones of other classes.

## Node tags

Every node's `tags` in `abilities.json` come from `nodeTags` in `src/data/nodeTags.ts` (never edit them by hand; the test `nodeTags.test.ts` fails on any difference). Order: region (`inner`, `outer`, `boundary`, `mastery`; `start` also `origin`), outer clump (`fire-damage` ...), diamonds `ability` + axis (`damage`, `control`, `defense`, `utility`, `healing`, `support`, `mobility`, `summoning`), then the **topic tags** the Chakra search offers: `blast`, `bolt`, `bending`, `ward`, `elemental body`, `chi`, the 8 elements and the Callings (`master`, `weaver`, `spirit`; added when a node's text names one, none does today). Topic tags are derived: feature tags from `upgrades` (`bend` becomes `bending`, `body` becomes `elemental body`); the element from the node id (outer, boundary and mastery nodes); a diamond's feature tag by hand in `HAND_TAGS` (Lash and Conjure/Legion bolt, Snare/Cataclysm/Constrict blast, Barrier/Bastion ward). General upgrades carry no topic tag. `TOPIC_TAGS` is the list the search chips use.

## Summaries (src/data/summaries.json)

Long rules text (over 60 characters) gets a one-line summary of at most 80 characters, shown in the section heading; shorter
rules text is shown in full. Summaries live in one file keyed by entry id (ADR `docs/adr/0001-summaries-in-one-file.md`):
each record is `{ id, summary, text }`, where `text` is the rules text it was written for. Ids: `node:<key>` and
`node:<key>:<element>` (Chakra nodes and element variants), `class:<feature>`, `calling:master|weaver|spirit:...`,
`feat:<id>`, `background:<id>`, `trait:<name>` (one per distinct racial trait text). `src/data/rulesText.ts` enumerates
them. Drafting and judging are done by agents, never by hand: `pnpm summaries todo <out.json> [--source own|feats-backgrounds|traits]`
writes the worklist of missing or out-of-date entries, and `pnpm summaries apply <file.json>` merges a `[{ id, summary }]`
batch, stamping the current text and rejecting the whole batch on an unknown id, a summary over 80 characters or an entry of
60 characters or fewer. A summary whose `text` no longer matches is out of date: the screen shows the full text, and the
summary tests print a warning without failing `pnpm check`.
