# v2 audit: data extraction and cross-class outliers

Independent audit of `src/data/5e/{classes,spells}.json` (extractor `scripts/fetch-5etools-classes.ts`) and of the six-axis results of the 118 builds as they stood at 23:40 on 2026-11-06 (other judges were editing specs at the same time, so numbers may have moved). Raw 2014 source downloaded fresh from `5etools-mirror-3/5etools-2014-src` into a scratch dir and compared with scripts kept outside the repo; no tracked file other than the extractor and the two regenerated JSON files was touched.

## A. Data audit

### Method and coverage
- **Reproducibility**: running the unmodified extractor on the fresh download gives byte-identical `classes.json` and `spells.json` (the snapshot matches current upstream).
- **All 525 spells** checked programmatically against raw: name/source set (525 = 525, none missing), level, school, ritual, concentration all match. Damage tags, per-slot dice, cantrip tier tables scanned for anomalies (below).
- **~55 spells hand-checked** against the 2014 rules (level, school, cast time, range, duration, class list, dice): Fireball, Shield, Magic Missile, Cure/Healing Word, Hold Person, Counterspell, Misty Step, Wall of Force, Power Word Kill, Wish, Hex, Hunter's Mark, Divine Favor, Spirit Guardians, Bless, Haste, Fly, Polymorph, Banishment, Cone of Cold, Chain Lightning, Disintegrate, Sleep, Entangle, Moonbeam, Thunderwave, Burning Hands, Sunbeam, Heat Metal, Lightning Bolt, Mass Cure Wounds, Revivify, Aid, Faerie Fire, Vicious Mockery, Eldritch Blast, Sacred Flame, Guidance, Booming Blade, Tasha's, Synaptic Static, Fizban's Platinum Shield, Chromatic Orb, Aganazzar's, Dragon's Breath, Shadow of Moil, Toll the Dead, Mind Sliver, Steel Wind Strike, Zephyr Strike, Absorb Elements, Catapult, Cloud of Daggers, Spike Growth, Tidal Wave, all 25 damage cantrips. Levels, schools, durations, classes and base dice all correct apart from the items below.
- **All 761 class and subclass features** (243 class, 518 subclass, every subclass of all 13 classes): every number and dice token of the raw text (with `refSubclassFeature` / `refClassFeature` resolved by an independent resolver) is present in the extracted text; 0 `{@`, `{{`, `undefined`, `[object` artifacts in any feature or table cell. Only 2 one-token differences (Totem Warrior L10 header feature; Artificer "Optional Rule: Firearm Proficiency"), both cosmetic. Multi-paragraph, table and nested ones read in full: Chronurgy Magic, Convergent Future, Echo Knight (2039 chars), Battle Master (2256), Wild Magic Surge table (d100 rows intact), Beast Master (3458), Four Elements (2853, incl. the Spells and Ki Points table), Psi Warrior (2798), Telekinetic Adept, Artificer Infuse Item.
- **Class tables**: every column of every class compared with raw at levels 2, 5, 11, 18 (0 mismatches): Rages and Rage Damage, Sneak Attack, Martial Arts, Ki Points, Unarmored Movement, Sorcery Points, Cantrips Known, Spells Known (Bard 5/8/15/22, Sorcerer 3/6/12/15, Warlock 3/6/11/14, Ranger 2/4/7/10), Invocations Known (2/3/5/8), Infusions, slots rows for Wizard/Cleric/Druid/Bard/Sorcerer/Paladin/Ranger/Artificer, warlock slots and slot level. `casterProgression`, `spellcastingAbility`, hit die, saves, `primaryAbility`, Eldritch Knight and Arcane Trickster (`third`, Wizard list, known 3/4/4/4/5/6/6/7/8/8/9/10/10/11/11/11/12/13) and Divine Soul (Cleric list) are correct. 118 subclasses, none missing, none empty.

### Discrepancies (12 groups: 2 high, 4 medium, 6 low)

| # | Sev | What | Sim impact |
|---|---|---|---|
| D1 | High | **Optional-feature text is not extracted at all.** `optionalFeatures` holds names and cumulative counts only; the text of eldritch invocations, maneuvers, metamagic, Artificer infusions, Four Elements disciplines, fighting styles (`data/optionalfeatures.json`) is not in the snapshot. Feature text lists only names ("Commander's Strike, Disarming Attack, ..."). The sim uses invocations (Agonizing, Repelling, Lifedrinker, Devil's Sight...), maneuvers, disciplines, so those specs are hand-written with nothing in the repo to check them against. `docs/sim-data.md` does not say this. | Unverifiable specs for warlock, battle master, four elements, artificer, sorcerer. Needs a second source file in the extractor (not mechanical, not done). |
| D2 | High | **`damageDice.average` sums every `{@damage}` tag**, so alternatives, repeats over time and random-ray tables are added up. About 45 spells have more than one dice entry; clear over-counts: Spirit Guardians (2x, radiant or necrotic), Fire Shield (2x), Control Water, Wall of Light (3 alternatives), Wall of Thorns, Wall of Fire (two triggers), Animate Objects (five sizes: 51), Prismatic Spray / Wall (5 rays summed: 175), Reality Break, Mental Prison, Blade of Disaster, Storm of Vengeance, Enlarge/Reduce (two buffs, no damage, 5.0), Holy Weapon, Bigby's Hand, Investiture of Flame, Call Lightning (storm bonus always added), Toll the Dead (d8 + d12 = 11 where one applies; cantrip tier tables hide it). Documented in `sim-data.md` as an oddity but not machine-readable. | Overrides exist for Spirit Guardians, Fire Shield, Control Water, Wall of Fire/Thorns, Animate Objects, Prismatic Spray/Wall. **No override** for the ones in use: Call Lightning (8 builds, +1d10 only outdoors in a storm), Enervation, Gravity Fissure, Evard's, Melf's (1 each), Enlarge/Reduce (1). Legit sums: Ice Storm, Flame Strike, Destructive Wave, Meteor Swarm, Hunger of Hadar, Lightning Arrow, Ice Knife, Vitriolic Sphere. |
| D3 | Medium | Flat damage without dice is ignored (`damageDice` null): Guardian of Faith (20 radiant per trigger, 60 total), Armor of Agathys (5 per slot level). | Guardian of Faith in 8 builds and Armor of Agathys in 3 are valued at 0 damage. |
| D4 | Medium | Per-slot scaling that is not "+dice per slot level": Flame Blade, Spiritual Weapon, Spirit Shroud ("for every two slot levels above"), Elemental Weapon (tiers +1d4 at 5th, +2d4 at 7th, extracted as `2d4;3d4` per level, sum 5d4 per level), Shadow Blade (tiers 3d8/4d8/5d8, no per-slot data at all). `spells.ts` `damageDice()` multiplies `perSlotLevelAverage` by slots above. | Spiritual Weapon has an override (16 builds). Elemental Weapon (2 builds) is over-scaled when upcast; Flame Blade, Spirit Shroud, Shadow Blade are in no build. The model error is in `spells.ts`, not only the data. |
| D5 | Medium | Cantrips with a second scaling (Booming Blade "on hit" +1d8 from L5, Green-Flame Blade secondary target): `cantripDice` follows only the first scaling, so L5+ Booming Blade is 2d8 (the move trigger) and the extra weapon die is lost; Green-Flame Blade base is the template string `{{spellcasting_mod}}` (average 0, the real value is castMod, then 1d8 + castMod). | Booming Blade 2 builds, Green-Flame Blade 1. |
| D6 | Medium, **fixed** | `damageDice.dice` contained the literal string `"undefined"` for Booming Blade and Green-Flame Blade (second scaling has no tier "1"); Frost Fingers lost its per-slot dice (HL text uses `{@damage}`, not `{@scaledamage}`). | Averages unchanged by the first part; Frost Fingers now `perSlotLevelDice ["1d8"]`, average 4.5 (in no build). |
| D7 | Low | Only the first `duration` and `time` entry is kept (Control Flames, Mold Earth, Shape Water, Plant Growth). | None used. |
| D8 | Low | Source omits `damageInflict` on Absorb Elements, Hunter's Mark, Enlarge/Reduce, Conjure Barrage / Volley, Create Homunculus although dice exist. | The sim reads `damageInflict` for rider matching only. |
| D9 | Low | Feature texts start with the upstream header line ("14th-level Chronurgy Magic feature", "3rd-level fighter optional feature"). | Cosmetic. |
| D10 | Low | Wish: `damageDice` 1d10 (the stress text), average 5.5. | Not in builds as damage. |
| D11 | Low | Spell `classes` includes the optional XGE/TCE additions (documented). Not a defect, but a table-ready player of the 2014 PHB list may not have them. | Documented only. |
| D12 | Low | Two feature-text token differences in my comparison (D-check above), not resolved further. | None found. |

No wrong spell level, school, concentration flag, class table value, caster progression or missing subclass was found. Truncation: none.

### Extractor fix applied (mechanical)
`scripts/fetch-5etools-classes.ts`, `damageDice()`:
1. `scalings.filter(x => x.scaling['1'] !== undefined)`: no more `"undefined"` base dice.
2. Fallback for per-slot dice written as `increases by {@damage XdY}` when the HL text has no `{@scaledamage}`.

Regenerated from the fresh download (`node scripts/fetch-5etools-classes.ts <flat dir>`); `classes.json` unchanged, `spells.json` changed in exactly three spells, all in `damageDice`: **Booming Blade** `dice ["1d8","undefined"]` to `["1d8"]`; **Green-Flame Blade** `dice ["{{spellcasting_mod}}","undefined"]` to `["{{spellcasting_mod}}"]`; **Frost Fingers** `perSlotLevelDice [] -> ["1d8"]`, `perSlotLevelAverage 0 -> 4.5`. `src/data/classes5e.test.ts`: 18/18 pass. Not fixed (needs judgement): D1 to D5.

## B. Cross-class outlier audit

### Distribution (ratio to all-builds mean)
Zero-inflated axes: at L11 support has 31 builds at 0 (26%), control 16, mobility 11; L5: 41 / 20 / 38. Between-class share of variance at L11: damage 0.77, survivability 0.80, support 0.88, control 0.90, mobility 0.68, utility 0.77, so the verdict is mostly "which class", not "which subclass".

| axis (L11) | p10 | median | p90 | max | stdev/mean |
|---|---|---|---|---|---|
| damage | 0.72 | 1.02 | 1.28 | 1.48 | 0.23 |
| survivability | 0.64 | 1.00 | 1.47 | 1.83 | 0.28 |
| support | 0.00 | 0.86 | 2.44 | 3.95 | 1.02 |
| control | 0.00 | 1.15 | 1.86 | 2.51 | 0.74 |
| mobility | 0.17 | 0.69 | 2.15 | 3.73 | 0.87 |
| utility | 0.28 | 0.92 | 1.65 | 3.15 | 0.60 |

Class mean over all mean at L11 (damage / surv / support / control / mobility / utility): Cleric 0.84/1.30/2.88/1.86/0.41/1.88, Paladin 1.15/1.51/2.07/0.51/0.23/0.71, Bard 0.57/0.66/1.90/1.45/2.16/1.51, Wizard 0.81/0.73/0.96/1.44/2.13/0.82, Warlock 1.29/0.75/0.27/1.70/0.50/0.92, Fighter 1.27/1.09/0.12/0.12/0.20/0.25, Barbarian 1.11/1.08/0.19/0.09/0.44/0.39, Rogue 0.92/1.06/0.02/0.10/0.91/1.12, Monk 1.10/1.06/0.02/0.34/1.78/0.36, Druid 1.09/0.88/1.24/1.66/1.78/1.77, Sorcerer 0.83/0.67/0.85/1.68/1.10/0.80, Ranger 1.13/0.91/0.44/0.48/0.56/1.30, Artificer 1.01/1.27/1.64/1.63/0.78/1.35.

**Verdict on the band itself**: with the 0.8-1.2 band, 0 of 118 builds pass at any level under any of the three baselines (all, class-weighted, PHB). Damage is in band for 57% (L11) to 77% (L18) of builds, survivability about 47%, utility 20-25%, support 7-20%, control 7-8% (mean) , mobility 12%. A build passes only if it is an average of Cleric and Fighter at the same time, so the band cannot be met by any real class; the Elementium target is only meaningful if it is a hybrid or if the verdict uses a different statistic (see baseline).

### Top and bottom 8 (ratio to all-builds mean)
Levels 2, 5, 8, 15 follow the same pattern; L11 and L18 shown.

| axis | L11 top | L11 bottom | L18 top | L18 bottom |
|---|---|---|---|---|
| damage | druid-spores 1.48, warlock-undead 1.48, fighter-samurai 1.43, ranger-beast-master 1.42, warlock-hexblade 1.38, warlock-celestial 1.36, fighter-rune-knight 1.35, fighter-battle-master 1.33 | bard-lore 0.41, bard-eloquence 0.52, bard-glamour 0.52, bard-valor 0.55, bard-spirits 0.60, bard-swords 0.63, bard-creation 0.64, bard-whispers 0.67 | warlock-hexblade 1.88, artificer-artillerist 1.49, druid-spores 1.35, warlock-celestial 1.34, fighter-samurai 1.27, monk-astral-self 1.27, fighter-rune-knight 1.26, ranger-beast-master 1.25 | bard-lore 0.52, bard-glamour 0.53, bard-eloquence 0.53, bard-swords 0.59, bard-spirits 0.60, bard-valor 0.64, bard-whispers 0.71, sorcerer-shadow 0.77 |
| survivability | cleric-forge 1.83, paladin-ancients 1.77, cleric-life 1.56, paladin-glory 1.51, fighter-rune-knight 1.51, paladin-devotion 1.50, cleric-twilight 1.50, paladin-watchers 1.50 | wizard-evocation 0.61, wizard-graviturgy 0.61, warlock-great-old-one 0.60, sorcerer-wild-magic 0.60, bard-* 0.59, warlock-genie 0.59 | cleric-forge 2.89, cleric-war 1.92, paladin-oathbreaker 1.86, fighter-rune-knight 1.72, barbarian-zealot 1.67, paladin-ancients 1.66, cleric-twilight 1.56, barbarian-storm-herald 1.51 | wizard-graviturgy 0.58, warlock-great-old-one 0.58, sorcerer-wild-magic 0.58, warlock-genie 0.57, bard-* 0.55-0.57 |
| support | cleric-life 3.95, twilight 3.58, grave 3.53, peace 3.42, arcana 3.38, order 3.18, nature 2.85, knowledge 2.78 | rogue-phantom, rogue-soulknife, sorcerer-shadow, sorcerer-storm, warlock-great-old-one, -hexblade, -genie, -undead all 0.00 | cleric-life 5.04, peace 4.03, twilight 3.68, grave 3.64, arcana 3.34, order 3.04, nature 2.92, artificer-artillerist 2.90 | same eight at 0.00 |
| control | wizard-enchantment 2.51, cleric-knowledge 2.31, cleric-nature 2.09, cleric-order 2.08, druid-spores 1.95, warlock-fathomless 1.94, cleric-trickery 1.94, wizard-chronurgy 1.93 | fighter-echo-knight and rogue-assassin/thief/inquisitive/mastermind/scout/phantom 0.00 | warlock-undying 2.33, cleric-nature 2.30, warlock-archfey 2.28, wizard-chronurgy 2.17, wizard-enchantment 2.10, cleric-knowledge 2.09, warlock-fathomless 2.02, cleric-trickery 1.90 | fighter-samurai, echo-knight, rogue-* 0.00 |
| mobility | wizard-bladesinging 3.73, conjuration 3.70, evocation 3.10, war-magic 3.10, chronurgy 3.10, scribes 3.10, bard-lore 2.58, bard-swords 2.24 | fighter-samurai, rune-knight, paladin-devotion, oathbreaker, crown, conquest, redemption, watchers 0.00 | wizard-conjuration 3.16, bladesinging 2.84, evocation 2.51, chronurgy 2.51, scribes 2.51, sorcerer-storm 2.38, war-magic 2.32, monk-ascendant-dragon 2.26 | fighter-arcane-archer, samurai, rune-knight, paladin-* 0.00 |
| utility | cleric-knowledge 3.15, life 2.91, trickery 2.55, arcana 2.43, druid-land 2.37, druid-spores 1.97, cleric-nature 1.87, order 1.87 | fighter-psi-warrior 0.16, champion 0.20, eldritch-knight 0.20, battle-master/cavalier/monk-open-hand/long-death/sun-soul 0.24 | cleric-life 2.78, knowledge 2.68, trickery 2.08, druid-land 2.07, arcana 1.93, druid-spores 1.88, bard-creation 1.86, bard-whispers 1.83 | fighter-psi-warrior 0.13, champion/eldritch-knight 0.16, cavalier/battle-master 0.19, rune-knight 0.21 |

### (3) Builds top on three or more axes
None is first on 3 or more at any scored level. **cleric-life** is first on two axes at L5 (survivability, support), L15 and L18 (support, utility) and is in the top 5 in 14 of the 36 level-axis cells (next: knowledge 9, arcana 9, twilight 8). Not a model error: it is the Life Cleric's healing (Preserve Life, Supreme Healing, Disciple of Life, Mass Healing Word, Aid), but see M3.

### (2) Implausible distributions
- **Support**: 26% of builds are exactly 0 at L11 and the all-builds mean (13.8) is carried by Clerics (2.9x), Paladins (2.1x), Bards (1.9x), Artificers (1.6x). The zeros are mostly legitimate (no ally buffs in Phantom/Soulknife/Shadow/Storm/GOO/Hexblade/Genie/Undead; Rogue skills only) but Champion, Samurai, Open Hand, Assassin, Thief are 0.00 even though Aid-less martials get nothing from Help: the axis simply is not defined for them.
- **Control**: 16 zeros; 90% of its variance is between classes. All 9 Warlocks are 1.67-2.33x at L11/L18 with 2-4 pact slots (see M1).
- **Mobility**: 56-58% of the mean mobility is from spells (67 of 118 builds at L11 have spell mobility). Dimension Door (24 builds) is worth a flat 12 points through its override (500 ft capped at 120 ft) against 1 point per 10 ft for everything else; Misty Step 3 (35 builds), Haste 3 (28). The top 6 are all Wizards (3.1-3.7x). Eight Paladins and three Fighters are 0 because they have no speed feature, not because they cannot move.
- **Utility**: 43-47% from spells and cantrips; Clerics 1.9x because their prepared list (Divination, Augury, Speak with Dead, Commune, Tongues) is large and rituals are uncapped; martials 0.2x. Expected, not a defect.
- **Damage and survivability**: tight (cv 0.20-0.34), the only axes that behave like a yardstick.

### (1) Flags beyond 1.6x / 0.4x at L11 or L18 (damage, survivability, support, control)
100 of 118 builds trip the two-sided threshold on at least one axis, almost all through support or control (the zero-inflation above), so the threshold is not selective. Verdicts below group them; I read the spec and the real feature text for every build named, for the groups I did not read build by build I say so.

**Model errors found (expression or engine)**

| id | Where | Evidence | Direction | Builds |
|---|---|---|---|---|
| M1 | **Engine: extra casts reduce the score.** Removing Counterspell from warlock-genie L11 raises control from 33.3 to 50.4; removing Counterspell from warlock-undying L18 raises control by 24.6; removing Bardic Inspiration from bard-glamour raises support by 8.6; a Warlock with only Banishment scores 50.4, with its whole list 33.3. A Counterspell cast (reaction, control `0.25 * enemyDpr`, one slot) spends a slot on every round and starves the action-lane casts; Bardic Inspiration takes the bonus lane from the stronger Mantle of Inspiration. The engine is greedy per round and does not compare a cast with what its slot or lane would have earned later. | engine.ts affordability / pick loop | Control and support understated for every build that lists Counterspell (41) or a competing bonus cast (Bards). A spec can be worth less by adding a spell. | warlock x9, wizard x14, sorcerer x8, bard x9 |
| M2 | **Spec: Stunning Strike `maxPerFight: 1`.** monk-open-hand L11 control: Stunning Strike alone 6.9, with `maxPerFight` removed 20.7. A monk with 11 ki and two attacks a round retries until a stun lands (about half the rounds covered); cap 1 undervalues roughly 2 to 3x. This is why Monk control reads 0.34x and Four Elements 0.02x (0.5 points at L11). | monk.json Stunning Strike (and `poolShare.control: 2`) | Control understated | monk x10 (Four Elements has no discipline spending at all in control) |
| M3 | **Override: Aid.** `survivability: (5 + 5*(slotLevel-2)) * 0.8 / fightRounds` and `support` x3, "daily: true". Aid is the largest single support item of most Clerics (32 of cleric-life's 114 at L18, 32 of cleric-forge's 51), 27 builds. The extra hit points are a pool that is lost as it is damaged and is not renewed each fight, but the formula grants the full pool every fight. | spellOverrides.json "Aid" | Support and survivability overstated for 27 builds (roughly 2-3x of its share) | cleric x14, paladin, artificer, bard, ranger |
| M4 | **Data and `spells.ts`: D2/D4/D5.** Call Lightning (8 builds) always adds the storm 1d10; Guardian of Faith (8 builds) valued 0 (20 flat damage, three triggers); Elemental Weapon over-scaled; Booming Blade L5+ misses the extra die. | see D2-D5 | Mixed, mostly small | listed in D2 to D5 |
| M5 | **Survivability stacking, cleric-forge.** `cut` 0.63 at L18 together with AC 22: ehp 361 against about 210 for the next builds (2.89x). Contributors: Saint of Forge and Fire `(0.1)+(1/3)` (resistance to nonmagical weapon damage valued as a third of all damage, but the benchmark enemy of CR 18 deals largely magical or non-weapon damage; immunity to fire counted as 0.2), Soul of the Forge 0.1, Protection from Energy 37 and Aid 30 on top. The multiplication `1/(acFactor x (1-cut))` makes it convex: cuts of 0.63 on AC 22 produce a 6x multiplier. | cleric.json cleric-forge, `survival` formula | Overstated; should be a legitimate top but not 2.9x | cleric-forge (L18). Paladin Ancients (1.77x at L11) is the same shape: Aura of Warding `cut 0.3*0.5` on the whole party plus Shield of Faith; judged legitimate (resistance to spell damage is as in the feature), but the 30% "spell share" of enemy damage is an assumption. |

**Legitimate (feature text supports the number)**
- Hexblade damage 1.88x at L18 (61 per round): Eldritch Blast with four beams, Agonizing Blast on every beam (16.7), Hex, Hexblade's Curse, Lifedrinker, Master of Hexes all stack; the Warlock class is 1.26-1.29x on damage and honestly top of the at-will cantrip game in the real game. Mostly legitimate; one point to check is Hex and Curse both always up.
- Druid Spores damage 1.48x and control 1.95x (Halo of Spores, Symbiotic Entity, Entangle 9.8, Fungal Infestation 7.9): read, spec matches the text.
- Artillerist support 2.18x/2.90x and damage 1.49x at L18 (Eldritch Cannon Protector: 1d8+Int temporary hit points to three allies each round, two cannons from L15, Fortified Position): matches the text but assumes all three allies are within 10 ft of the cannon every round; moderately optimistic.
- Bard support 1.6-2.6x (Mantle of Inspiration 12.7, Faerie Fire 11.4, Mass Healing Word, Countercharm): feature text matches; the real defect is damage (0.41-0.67x), which is mostly the spell-list choice (Bards have almost no damage spells in the builds) and Vicious Mockery.
- Cleric support 2.2-5.0x: Life 5.04x is healing (Preserve Life 27.9, Supreme Healing 18.4, Disciple of Life 9.2, Mass Healing Word 17.7) plus Aid (M3); without Aid Life is about 3.6x. Clerics also hold 1.6-2.3x control through Banishment, Hold Person, Divine Word, Command, which is the single-enemy benchmark rewarding one enemy removed for a fight.
- Wizard Enchantment control 2.51x (Hypnotic Gaze 10.5, Split Enchantment 7.1, Tasha's 6.2): the features are as written; Wizards generally 1.4-1.5x control.
- Warlock control 1.67-2.33x: Repelling Blast 7.3-15.3 (forced movement valued per beam), Banishment 4.7, Hold Monster, Feign Death 26.5 for Undying at L18 (an override valuing Feign Death as 26.5 control is suspicious: it is a ritual that incapacitates a willing creature; not read in the override file). Inflated by single-target Banishment (see below) and understated by M1 at the same time.
- Mobility 3.1-3.7x for Wizards: Dimension Door 12 points by override, Misty Step 3, Haste 3. Legitimate by the rubric as written; the rubric itself (cap 12 points for a once-per-fight 500 ft teleport against +1 per 10 ft speed) is the issue.
- Fighter, Rogue, Barbarian, Ranger support and control near zero (Champion, Samurai, Thief, Assassin, Battlerager, Giant): legitimate, those features do not exist. Battle Master (0.08x support and control): the maneuvers are valued as damage 3: control 1: support 1 of a pool of four to six dice, each use `0.35 * enemyDpr * fail chance` (Trip, Menacing) which gives about 1 point; Commander's Strike, Rally, Distracting Strike have no separate line. Plausibly low by 2x. Rogue Mastermind support 0.22x (Help as bonus action from 30 ft: one ally attack with advantage, about 3 points) is the feature as written.
- Barbarian zero control and 0.0 support everywhere except Berserker Intimidating Presence (0.3x): legitimate.
- Single-enemy yardstick: **Banishment is in 52 builds, Hold Person in 52, Hold Monster in 22.** Against one benchmark enemy it removes the whole enemy for the fight (deny 100% of `enemyDpr` for three rounds at the fail chance), worth 40-50 points a round alone (warlock-genie L11: Banishment alone 50.4). Real tables have several enemies and these spells take one. This is the design of the benchmark (group scenarios are a sensitivity report) but it is the main reason all-caster control is 1.4-1.9x.

### Baseline choice
Ratios of alternative baselines to the all-builds mean (build median / median of the 13 class means / class-weighted mean / PHB-only mean / PHB class-weighted):

| level | damage | survivability | support | control | mobility | utility |
|---|---|---|---|---|---|---|
| L5 class-weighted | 1.02 | 0.99 | 0.95 | 0.99 | 0.95 | 1.01 |
| L11 class-weighted | 1.01 | 1.00 | 0.97 | 1.00 | 1.00 | 1.01 |
| L18 class-weighted | 1.01 | 1.00 | 0.98 | 0.99 | 1.02 | 1.03 |
| L5 PHB-only | 0.95 | 1.00 | 1.10 | 1.09 | 1.04 | 1.07 |
| L11 PHB-only | 0.96 | 1.01 | 1.08 | 1.07 | 1.02 | 1.08 |
| L18 PHB-only | 0.95 | 0.96 | 1.06 | 1.09 | 0.98 | 1.06 |
| L11 median of builds | 1.02 | 1.00 | 0.87 | 1.15 | 0.73 | 0.95 |
| L11 median of class means | 1.09 | 1.06 | 0.85 | 1.44 | 0.78 | 0.92 |
| L18 median of builds | 1.00 | 0.96 | 0.66 | 1.24 | 0.81 | 0.95 |
| L18 median of class means | 1.02 | 0.99 | 0.73 | 1.25 | 0.87 | 0.99 |

Full table for L2, L8, L15 follows the same pattern (class-weighted within 0.95-1.04 of the all mean everywhere; PHB-only within 0.87-1.10).

Findings:
- Class weighting (13 vs 9 builds per class) changes the mean by at most 5%: Wizard and Cleric are heavy in count but their class mean is not higher than the rest of the same axis in a way that moves the total. Count imbalance is not the problem.
- PHB-only moves the baseline by up to 10% (damage 0.95, support/control/utility 1.06-1.10). Only 40 builds, Artificer absent (0 PHB), eight Wizards, seven Clerics: it is the same shape with more variance and power-creep removed.
- The real distortion is shape, not weighting: support, control and mobility are zero-inflated and class-clustered, so the mean sits at a point no class occupies. The median of builds is 0.66-0.87x of the mean on support, 0.73-0.81x on mobility and 1.15-1.25x on control.

**Recommendation**: use the **class-weighted mean** (each of the 13 classes counts once; computed per axis and level exactly like the current mean) as the verdict baseline. It is within 5% of the all-builds mean, so nothing already calibrated moves, and it is immune to the subclass count (Cleric 14, Artificer 4) and to the next UA/book added. Keep the PHB-only mean as information, not as a second gate: it is ±10% from the others and drops a whole class. Add the median of class means as a third reported column for support, control and mobility, and judge Elementium against the band for damage and survivability, and for support, control, mobility and utility against the span of the class means (min to max) rather than a 0.8-1.2 band around any mean, because no real class is inside 0.8-1.2 of the mean on all six axes (0 of 118 builds at any level).

### Fix list for the specs and model (in priority order)
1. M1 engine: a cast must never lower the score of its axis (skip a cast whose value is below the best alternative for the same slot or lane; or evaluate with and without each reaction or bonus cast and keep the better). Check Counterspell holders (41), Bards (9).
2. M2: Stunning Strike (and Open Hand Technique / Quivering Palm riders) cap and share.
3. M3: Aid per-fight reuse; decide a daily-pool treatment for max-hp spells.
4. D1: add `optionalfeatures.json` to the extractor so invocations, maneuvers, metamagic, infusions, disciplines, fighting styles have text.
5. D2/D4/D5: add a `damageParts` (alternatives vs additive, trigger count) or overrides for Call Lightning, Enervation, Gravity Fissure, Guardian of Faith, Armor of Agathys, Elemental Weapon; teach `spells.ts` "every two slot levels".
6. M5: cap or discount nonmagical-resistance cuts (Saint of Forge and Fire) and review the convexity of `1 / (acFactor * (1 - cut))` for stacked cuts.
