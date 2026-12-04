# Judging notes: Druid, Sorcerer, Wizard (v2 model)

Independent pass: feature text from `src/data/5e/classes.json`, the build JSON, `evaluate()` at levels 2, 5, 8, 11, 15, 18 (ratio = build / all-database baseline mean in `src/data/baseline.json`, which was **not** regenerated). The authors' `v2-<class>.md` files were read only after the verdicts. "Before" is the generator output at the start of the pass, "after" the committed JSON. Generators changed: `scripts/sim-builds-druid.mjs`, `scripts/sim-builds-wizard.mjs`; data changed: `src/sim/v2/spellOverrides/druid-sorcerer.json` (Thorn Whip), `src/sim/v2/spellRules.ts` (`COUNT_EXEMPT` is now empty). Sorcerer generators were not changed. `spec`, `rules`, `evaluate`, `sanity` and the rest of `src/sim/v2` + `src/data` tests are green.

## Changes (before -> after)

| # | Build | Change | Numbers |
|---|---|---|---|
| 1 | all 7 Druids | Thorn Whip override: control `0.02 * enemyDpr * spHit`. The automatic forced-movement credit (`0.08 * enemyDpr` every round of an at-will cantrip, spells.ts) valued pulling one creature 10 ft closer at 2.8 (L5) to 5.7 (L11) control a round, for every druid. | Land control L5 13.6 -> 8.0 (2.48x -> 1.46x), L8 24.9 -> 14.8, L11 33.2 -> 28.3; same ~-5 on every druid at L5-L11 |
| 2 | Moon | Moonbeam and Call Lightning (action every round) are no longer prepared; the engine cast them instead of the beast attack. Conjure Animals (one action before the change, then concentration while the bear fights) is prepared instead (it was dropped on purpose by the author). Dead no-op gate removed. | damage L8 20.0 -> 22.0, L11 22.6 -> 27.2, L18 39.1 -> 35.8; Moonbeam alone was worth +4.1 (L8) and +2.5 (L11) on its own |
| 3 | Moon | Elemental Wild Shape (10) had no damage: the earth elemental (two slams +8, 2d8+5) beats the ankylosaurus (one tail) at 10-11. New feature `Elemental Wild Shape (slams)`, L10-11, pool cost 2, same `play` as the beast hp pool. | at L11 beast-only damage was 9.7 (0.41x) without spells; with Conjure Animals + elemental 27.2 (1.14x) |
| 4 | Spores | Spreading Spores (10): "while the cube persists you cannot use your Halo of Spores reaction". Halo now ends at 9 and the Symbiotic doubling of the Halo ends at 9 (from 10 the cube's `2 *` already carries it). Before, Halo + doubling + cube counted about four Halos at L10+. | damage L11 35.3 -> 29.0, L15 39.4 -> 32.2, L18 44.1 -> 36.8 |
| 5 | Spores | Symbiotic Entity's extra 1d6 needs a melee weapon hit: split into a `free` Halo-doubling feature and a `needs: attack` melee feature (it was added on rounds the action was a spell). Same `play`. | damage L2 9.4 -> 7.7 (1.53x -> 1.26x), L5 15.1 -> 12.8 (1.07x -> 0.91x) |
| 6 | Shepherd | Mighty Summoner (+2 hp/HD) was credited `0.15 * allyDpr` every round; summons are out about half the rounds: `0.5 * 0.15 * allyDpr`. | support L11 28.9 -> 26.9 (2.09x -> 1.95x), L18 42.6 -> 40.6 |
| 7 | Wizard x13 | **Prepared lists planned per level** (`planSpells`): each level takes the best-ranked castable spells up to `level + Int mod` (minus one reserved slot for Necromancy from 6, Animate Dead). The old lists were the level-18 list with high slots switched on, 1-3 over the table at 5/8/11/15. `COUNT_EXEMPT` is empty and `rules.test.ts` agrees. Ranks live in `RANK` in the generator; subclass overrides: Evocation (Scorching Ray, Burning Hands before Hypnotic Pattern/Counterspell, so the anchor holds at 1 and 3 targets), Enchantment (Hideous Laughter, Suggestion first), Conjuration (Web). | Evocation L5 control 6.7 -> 11.1, L5 support 3.7 -> 3.7 (Haste kept), L8 mobility 9.5 -> 5.5 (Dimension Door at 8 not table-ready); six wizards lose L5 support 3.7 -> 0.0 (Absorb Elements / Vampiric Touch / Suggestion outrank Haste at nine prepared) |
| 8 | Conjuration | Dimension Door -> Summon Construct. Durable Summons (14, 30 temp hp on summons) was credited with no summon in the list. | damage L15 23.3 -> 27.3 (0.85x -> 0.99x); mobility L11 21.5 -> 9.0 (3.70x -> 1.55x), L18 24.5 -> 12.5 |
| 9 | Chronurgy | Momentary Stasis is broken by any damage (the party ends it): 0.6 -> 0.3 of a round, like Hypnotic Gaze. Chronal Shift is a reroll, not a forced fail: `(1 - pFail) * pFail * enemyDpr * 1.2` (was `pFail * 0.8`). Arcane Abeyance: the holder spends an action to release the bead, so it is the spell minus 0.6 of an ally action, not a free extra action. | control L11 40.5 -> 36.7, L15 72.8 -> 67.8, L18 88.2 -> 82.2 (2.17x -> 2.02x); damage L15 22.0 -> 19.7 |
| 10 | Bladesinging | Extra Attack (6) and Song of Victory (14) were counted on every round, including rounds the action is a leveled spell. Scaled by the share of cantrip/Attack rounds in the sustained day (`MELEE_ROUNDS`: 0.58 at 6 ... 0.17 at 18). | damage L8 15.7 -> 14.1, L11 22.1 -> 20.2, L18 34.8 -> 30.0 (1.07x -> 0.92x); mobility L8 12.5 -> 8.5 (Wizard list change) |
| 11 | spellRules.ts | `COUNT_EXEMPT` emptied (13 Wizards removed), comment updated. | `rules.test.ts` exemption test green |

## Per build verdicts

Axes outside 0.80-1.20 are a property of the model for most casters (survivability 0.6-0.8x for every Sorcerer and most Wizards, control 1.3-2.5x for all Druids and most Wizards); the notes below only say what is mis-valued or checked.

### Druid
- **Land** (anchor): features match text (Natural Recovery in `recovery`, forest circle spells free at 3/5/7/9, bonus cantrip, Land's Stride, Nature's Ward, Sanctuary). Control was inflated by Thorn Whip (fixed). Utility 2.1-2.4x is Wild Shape scouting + ritual + many exploration spells; plausible (Land is the spell-breadth druid). Mobility 2.0-2.8x from L8 is Wild Shape fly 60 counted as always on (axis-alone convention, see unresolved).
- **Moon**: L2 damage 2.3x is real 5e (bite + claw 19.5 a round, brown bear CR 1): kept. Spell mixing fixed (2, 3). Remaining dip: L9-11 only the ankylosaurus/elemental; with Conjure Animals the build is 1.14x there. Ratio 1.1-1.3x damage L5-L18 matches consensus (strong early, then utility).
- **Dreams**: Balm of the Summer Court (d6 per die, +1 temp hp per die) and Hidden Paths (60 ft, Wis uses) match text. Walker in Dreams (dream, scrying, teleportation circle once a short rest) is 2 utility; teleportation circle alone arguably 3. Unchanged.
- **Shepherd**: Spirit Totem (5 + level temp hp to 3 allies, once a short rest) is about 6 support a round at L11; it plus Mighty Summoner (fixed) plus Guardian Spirit gave 15 of 29. Support stays ~1.8-2.0x. Faithful Summons is a 1-a-day emergency summon valued like a normal pool use; small. Summon spells themselves come from overrides.
- **Spores**: see 4, 5. Still 1.13-1.22x damage at L8-L18; the circle spells (Blight, Cloudkill, Contagion, Confusion free) are a real extra. Fungal Infestation credits a 1-hp zombie as `0.25 * enemyDpr` over two rounds (control +8 to +12 at L11-18): generous, not changed.
- **Stars**: Archer 1d8 (+1d8 at 10), Chalice, Dragon, Full of Stars resistance at 14 (cut 0.3), Guiding Bolt prof times, Cosmic Omen weal/woe all present. Omen is both halved (0.5) and split by the pool across two axes; stingy but small.
- **Wildfire**: spirit (2d6 on summon, Flame Seed, Fiery Teleportation), Enhanced Bond riders, Cauterizing Flames, Blazing Revival present; circle spells at the right levels. Survivability 0.73-0.78x is the lowest druid (spirit does not tank).

### Sorcerer (no generator change)
- **Draconic** (anchor): Resilience (hp, AC 13 + Dex), Affinity, Wings, Presence match; Presence pays its own pool and not the 5 sorcery points (small). Dragon Wings credited 1.5 for fly 30 (half use).
- **Wild Magic**: Surge 0.4 flat is fair; Tides of Chaos (advantage once a day) missing, worth under 0.3 a round. Bend Luck, Controlled Chaos, Spell Bombardment present.
- **Divine Soul**: Favored by the Gods is 2d4 (5 flat) but written `3 + level / 2`; tiny either way (once a short rest). Empowered Healing rider fine.
- **Shadow**: Hound of Ill Omen (3 points), Umbral Form (6 points), Shadow Walk, Strength of the Grave all have the right costs; the hound ignores Pack Tactics advantage and the knock-prone (stingy).
- **Storm**: Heart of the Storm resistance at `cut 0.12` is a little high for lightning/thunder only (0.05 is closer); Wind Soul cut 0.15 likewise. Not changed (under 2 survivability points).
- **Aberrant Mind** and **Lunar**: free spell tables correct (5/6/7 cantrips for Mind Sliver and Sacred Flame). Lunar Phenomenon applies the New Moon damage to all three phase uses (about 1.5 a round at L18, ignored).
- **Clockwork Soul**: support 2.1-2.6x is **Aid**, not the subclass (Aid upcast at the highest slot: 20 a round at L11, 32 at L18, the effect lasts 8 hours and is one pool of hit points per day, not a pool per fight) and Haste (9). Bastion of Law (5 points, ward until long rest) is correctly small. See unresolved.

### Wizard
- **Abjuration**: Arcane Ward and Projected Ward ok; at L5 now no Haste (Absorb Elements ranked first) so support 0 at L5.
- **Conjuration**: see 8. Benign Transposition once a fight (3 points) ok.
- **Divination**: Portent valued as a forced fail on an enemy save (`(1 - pFail) * 1.2 * enemyDpr`, 2 uses, 3 at 14): fair because a low die goes on an enemy and a high die on an ally. Expert Divination modelled as +4 recovery levels.
- **Enchantment**: control 2.1-2.5x at L8-L18 comes from the school's own spells (Hold Monster, Dominate Person, Suggestion) plus Hypnotic Gaze (0.3 of a round) and Split Enchantment (0.3 of a lock for a second target that does not exist at one enemy, so a partial credit that is not earned: about 11 control at L18). Not changed; same logic as Twinned Spell.
- **Evocation** (anchor): within 10% of the legacy wizard at one and three enemies at all scored levels after the replan.
- **Illusion**: Illusory Self, Improved Minor Illusion, Malleable/Illusory Reality fine; control now 1.0x at L11-18.
- **Necromancy**: Undead Thralls counts the whole army (two or four undead) at 9 rounds a day but charges neither the Animate Dead action nor the 3rd/4th-level slot. It now reserves one prepared slot from 6. Damage 1.15x at L8, 1.0x after. Animate Dead's own override (cleric.json) says two undead at 3rd level; the spell gives one at 3rd and two more per level above.
- **Transmutation**, **War Magic**, **Graviturgy**, **Scribes**: features match text; War Magic and Scribes use the generic list.
- **Chronurgy**: see 9. Still 2.0-2.2x control from L8; Convergent Future (reaction, decide a roll within 60 ft, two a day) and Stasis (Int mod uses) both stay at about one round of enemy damage denied per use at high `enemyDpr`.
- **Bladesinging**: see 10. Bladesong AC share and speed, Song of Defense ok. Mobility 3.2-3.7x at L11-18 is the Wizard list (Misty Step, Dimension Door, Teleport, Fly and Benign-style rows) plus +10 ft, not the subclass.

## Unresolved disagreements (not fixed here)
1. **Aid is mis-valued across classes** (spells.ts auto value: amount x 3 allies x 0.8 per cast per three rounds, recast every fight). It is one 8-hour pool of extra hit points per day: about 1/6 of what is credited at high slots. It lifts every Cleric (support 33-54 at L11), Paladin, Artificer and the Clockwork Sorcerer. An override in a shared file would change other classes' scores, so I did not add one; proposed: `"Aid": {"support": "3 * (5 + 5 * (slotLevel - 2)) * 0.8 / (fightRounds * encounters)"}`.
2. **Axis-alone play** lets a Moon druid cast on the control axis and fight as a bear on the damage axis, and a Druid fly (Wild Shape fly 60 at 8) on the mobility axis without losing spells: every Druid mobility L8 is 2.1-2.8x and Moon control is as high as Land's.
3. **Hold Person / Banishment** are valued above one enemy round (Hold Person 97 a round at L11 against `enemyDpr` 71.5, Banishment 125); Hold Person only works on humanoids. Core spell scoring, affects every caster, not touched.
4. Wizards/Sorcerers survivability is 0.58-0.75x for all builds (class structural, I did not tune).
5. Several Wizards have support 0.0 at L5 (nine prepared spells; Haste competes with the school's own spells). Within the band-failing set already.
6. Animate Dead override (cleric.json): undead count is off by one at 3rd level; cleric judge's file.
7. Spores Fungal Infestation control, Enchantment Split Enchantment and Sorcerer Twinned Spell credit a second creature that the one-enemy verdict does not have.

## Five least trustworthy builds
1. **sorcerer-clockwork-soul**: support 2.1-2.6x is one mis-valued spell (Aid) and Haste.
2. **wizard-chronurgy**: control 2.0-2.2x from three reroll/denial features stacked on top of the same Hold Person and Banishment valuation; Convergent Future's value is a guess.
3. **wizard-enchantment**: control 2.1-2.5x, partly from a second target that is not in the benchmark.
4. **druid-moon**: form-mixing between axes, a 2.3x damage at L2 (real, but the baseline at L2 is tiny), and a damage curve (1.16x, 1.27x, 1.14x, 1.19x, 1.10x) that now depends on Conjure Animals' override.
5. **druid-spores**: still 1.13-1.22x damage; a melee-and-reaction build whose Halo assumes an enemy next to the druid every round, plus the zombie control credit.
