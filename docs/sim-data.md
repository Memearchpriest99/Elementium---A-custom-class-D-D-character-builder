# Sim data: 5e class, subclass and spell snapshot

Personal-use snapshot of the 2014 rules from the public 5e.tools source repository (third-party content, not for redistribution).
The balance sim uses it to model every 5e class and subclass. **Sim and scripts only**: never import
`src/data/5e/classes.json` or `spells.json` from `src/ui` or `src/state` (they are ~1.4 MB together and would bloat the app bundle). The
app never fetches anything; the files are checked in.

## Regenerate

```
pnpm snapshot:classes                 # node scripts/fetch-5etools-classes.ts, downloads from GitHub
node scripts/fetch-5etools-classes.ts <dir>   # offline, from downloaded files (class-index.json, class-*.json, spells-index.json,
                                              #   spells-*.json, gendata-spell-source-lookup.json)
```

It prints per-class counts and any unresolved feature references (currently none). Unearthed Arcana (UA*, AU) and Plane Shift (PS*)
sources are dropped; every other published source is kept. Sidekicks (NPC stat blocks) and the UA Mystic are skipped.
Validation: `src/data/classes5e.test.ts` (schemas `Class5eSchema` / `Spell5eSchema` in `src/data/schemas.ts`).

## options.json (151 optional features)

The same script also downloads `data/optionalfeatures.json` of the 2014 source repository (same source exclusions) into
`src/data/5e/options.json`: eldritch invocations (`EI`), maneuvers (`MV:B`), metamagic (`MM`), Artificer infusions (`AI`), Four Elements
disciplines (`ED`), fighting styles (`FS:*`), pact boons (`PB`), Arcane Shots (`AS`) and runes (`RN`). Per option: `name`, `source`, `featureType`
(codes), `text` (tags stripped), `prerequisite` (plain text) and `consumes` (Superiority Die, ...). Schema `Option5eSchema`; test in
`src/data/classes5e.test.ts`; `src/sim/v2/options.test.ts` checks the invocation, metamagic, infusion and discipline names the build specs use
against it (informal names are listed in `docs/sim-findings/v2-core-fixes.md`). Sim and scripts only, never imported by `src/ui`. Offline mode
needs `optionalfeatures.json` in the directory too.

## classes.json (13 classes, 118 subclasses)

Per class: `hitDie`, `primaryAbility` (from multiclass requirements), `spellcastingAbility`, `savingThrows`, `startingProficiencies`,
`casterProgression` (full | half | third | pact | artificer | null), `preparedSpells` formula, `cantripProgression`,
`spellsKnownProgression`, `optionalFeatures` (invocations, maneuvers, metamagic, ... as cumulative counts per level), `table` (20 rows:
`profBonus`, `columns` by label such as Rages, Sneak Attack, Ki Points, Cantrips Known, and `slots` for spell levels 1-9), `features`
(`name`, `level`, `text`) and `subclasses`. Feature text has tags stripped but keeps dice and numbers; tables become `a | b` rows;
nested class/subclass feature references are resolved inline ("Name. text"). A subclass has `features`, plus when relevant
`additionalSpells` (raw 5e.tools structure), `spellcastingAbility`, `casterProgression`, `cantripProgression`,
`spellsKnownProgression`, `spellList` (Eldritch Knight and Arcane Trickster: Wizard) and its own `table` (third-caster slots, Rune Knight
runes, ...).

## spells.json (525 spells)

`name, source, level, school, castTime, range, components, concentration, ritual, durationText, text, atHigherLevels` plus the 5e.tools
tag arrays (`damageInflict, conditionInflict, savingThrow, spellAttack, areaTags, miscTags, abilityCheck`). `classes` is the class spell
list (including the optional XGE/TCE additions); `subclassLists` is "Class: Subclass" for every subclass that gets the spell (domain and
patron spells, Eldritch Knight / Arcane Trickster picks, Artillerist, ...). `damageDice` sums every `{@damage}` tag of the text
(`dice`, `average` at base level, `perSlotLevelDice` / `perSlotLevelAverage` from `{@scaledamage}`, and for cantrips the tier tables
`cantripDice` / `cantripAverage`).

Oddities: spells that offer alternative dice (Toll the Dead d8 or d12, Magic Missile is per dart, Acid Arrow initial plus later damage)
have all expressions in `dice` and the sum in `average`, so read `dice` for those. Only Astral Projection is on the Monk list (a data
quirk of the source).

## Subclasses (name, source)


- **Artificer** (TCE, 4): Alchemist (TCE); Armorer (TCE); Artillerist (TCE); Battle Smith (TCE)
- **Barbarian** (PHB, 9): Path of the Berserker (PHB); Path of the Totem Warrior (PHB); Path of the Battlerager (SCAG); Path of the Ancestral Guardian (XGE); Path of the Storm Herald (XGE); Path of the Zealot (XGE); Path of the Beast (TCE); Path of Wild Magic (TCE); Path of the Giant (BGG)
- **Bard** (PHB, 8): College of Lore (PHB); College of Valor (PHB); College of Glamour (XGE); College of Swords (XGE); College of Whispers (XGE); College of Creation (TCE); College of Eloquence (TCE); College of Spirits (VRGR)
- **Cleric** (PHB, 14): Knowledge Domain (PHB); Life Domain (PHB); Light Domain (PHB); Nature Domain (PHB); Tempest Domain (PHB); Trickery Domain (PHB); War Domain (PHB); Death Domain (DMG); Arcana Domain (SCAG); Forge Domain (XGE); Grave Domain (XGE); Order Domain (TCE); Peace Domain (TCE); Twilight Domain (TCE)
- **Druid** (PHB, 7): Circle of the Land (PHB); Circle of the Moon (PHB); Circle of Dreams (XGE); Circle of the Shepherd (XGE); Circle of Spores (TCE); Circle of Stars (TCE); Circle of Wildfire (TCE)
- **Fighter** (PHB, 10): Battle Master (PHB); Champion (PHB); Eldritch Knight (PHB); Purple Dragon Knight (Banneret) (SCAG); Arcane Archer (XGE); Cavalier (XGE); Samurai (XGE); Echo Knight (EGW); Psi Warrior (TCE); Rune Knight (TCE)
- **Monk** (PHB, 10): Way of Shadow (PHB); Way of the Four Elements (PHB); Way of the Open Hand (PHB); Way of the Long Death (SCAG); Way of the Drunken Master (XGE); Way of the Kensei (XGE); Way of the Sun Soul (XGE); Way of Mercy (TCE); Way of the Astral Self (TCE); Way of the Ascendant Dragon (FTD)
- **Paladin** (PHB, 9): Oath of Devotion (PHB); Oath of the Ancients (PHB); Oath of Vengeance (PHB); Oathbreaker (DMG); Oath of the Crown (SCAG); Oath of Conquest (XGE); Oath of Redemption (XGE); Oath of Glory (TCE); Oath of the Watchers (TCE)
- **Ranger** (PHB, 8): Beast Master (PHB); Hunter (PHB); Gloom Stalker (XGE); Horizon Walker (XGE); Monster Slayer (XGE); Fey Wanderer (TCE); Swarmkeeper (TCE); Drakewarden (FTD)
- **Rogue** (PHB, 9): Arcane Trickster (PHB); Assassin (PHB); Thief (PHB); Inquisitive (XGE); Mastermind (XGE); Scout (XGE); Swashbuckler (XGE); Phantom (TCE); Soulknife (TCE)
- **Sorcerer** (PHB, 8): Draconic Bloodline (PHB); Wild Magic (PHB); Divine Soul (XGE); Shadow Magic (XGE); Storm Sorcery (XGE); Aberrant Mind (TCE); Clockwork Soul (TCE); Lunar Sorcery (DSotDQ)
- **Warlock** (PHB, 9): The Archfey (PHB); The Fiend (PHB); The Great Old One (PHB); The Undying (SCAG); The Celestial (XGE); The Hexblade (XGE); The Fathomless (TCE); The Genie (TCE); The Undead (VRGR)
- **Wizard** (PHB, 13): School of Abjuration (PHB); School of Conjuration (PHB); School of Divination (PHB); School of Enchantment (PHB); School of Evocation (PHB); School of Illusion (PHB); School of Necromancy (PHB); School of Transmutation (PHB); War Magic (XGE); Chronurgy Magic (EGW); Graviturgy Magic (EGW); Bladesinging (TCE); Order of Scribes (TCE)
