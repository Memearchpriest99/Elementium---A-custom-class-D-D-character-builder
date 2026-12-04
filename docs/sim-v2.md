# Six-axis balance model (v2): design contract

Read when touching `src/sim/v2`, the baseline builds, or the radar chart. This is the contract every agent and every model follows. Data comes from `src/data/5e/classes.json` and `spells.json` (`docs/sim-data.md`).

## Goal
Every Elementium build (each Calling, element and sub-element, at levels 2, 5, 8, 11, 15, 18) is read against the **class-comparison verdict** (section below): on every axis at most 1.15 x the top class mean (ranking first is allowed), damage and survivability at least 0.80 of the baseline, support, control, mobility and utility at least the lowest class mean. The baseline is the **class-weighted mean** of one build per subclass of every class in the 2014 database (official sources, no UA): the mean of the 13 class means, so each class counts once whatever its number of subclasses. Reported next to it as information: the all-builds mean (every build equal), the PHB-only mean, the median of the class means, every class mean and the min/max spread of the class means (`src/data/baseline.json`, `Baseline_Report.md`, which also lists the class means at levels 2, 5, 11 and 18). No real class sits inside 0.8-1.2 of the mean on all six axes, so for support, control, mobility and utility Elementium is also read against the span of the class means.

## The six axes (units)
All scores are per round of an adventuring day unless stated; the yardstick scenario (benchmark enemy by level, party of three Fighter-damage allies, six encounters of three rounds, two short rests) is `src/sim/scenario.ts` and `party.ts`.

| Axis | Question | Unit |
|---|---|---|
| damage | how much damage does it deal | expected damage per round, benchmark target (`sustained`, with `burst`/`nova` kept as detail) |
| survivability | how much punishment can it take | effective hit points in damage per round of the benchmark enemy it can last through (see "Survivability" below): hit points over a fight, divided by the enemy hit chance at its AC and by what resistances, AC and save bonuses let through, plus what its features prevent, absorb or restore |
| support | what it adds to allies | damage-equivalent: ally damage added by buffs, ally healing x 0.8, ally damage prevented, temp HP |
| control | what it takes away from enemies | damage-equivalent: enemy damage denied (conditions x fail chance x duration, forced movement, disadvantage, difficult terrain, summons that block, terrain zones) |
| mobility | how well it moves, and moves others | points: +1 per 10 ft of extra effective speed per round (speed, dash-as-bonus, climb/swim/fly counted by their use), fly 60 ft = 6, teleport N ft per use x uses per fight / 10, ignoring terrain or opportunity attacks = 1 each, moving allies counts half |
| utility | what it does outside the fight | points: skill proficiency 1, expertise +1, tool proficiency 0.5, language 0.25, ritual casting 3, each utility cantrip 0.5, each utility spell known at its spell level +1 (cap by uses), exploration features (darkvision/senses/stealth/detection/travel) 1-3, social or knowledge features 1-3, crafting or companions 1-3 |

Healing of allies is part of support. Enemy-denial that the legacy engine put in `support` (`removed`, `holdPerson`, `entangle`, banish, fear) moves to control; buffs, healing and ally mitigation stay in support. Mobility and utility are dimensionless points, so only their **ratios** to the baseline mean matter. Score each axis at the same levels and compare ratio = build / baseline mean for that level and axis.

## Bands and verdicts
- The old rule (every axis ratio within 0.80-1.20, `BAND` in `src/sim/v2/axes.ts`) is kept in the report for reference only; Elementium is judged by the class-comparison verdict (section below, `classVerdict.ts`). A build **passes** overall when every checked level passes. The baseline mean (class-weighted) is over every axis separately, so a martial class with no utility is not a defect; the baseline mean on that axis is simply low-ish.
- Group scenarios (3 enemies) are a sensitivity report, not the verdict.
- Verdict baseline: class-weighted mean. Information columns: all-builds mean, PHB-only mean, median of the class means, class means and their spread (`baseline.json`: `mean` = verdict, `allMean`, `phbMean`, `classMedian`, `classMeans`, `spread`).

## Build spec (data, not code)
`src/sim/v2/builds/<class>.json`: one object per subclass build, validated by Zod:
```
{ id, class, subclass, source, note,
  chassis: { hitDie, mainAbility, ac: [{from, value}], saves, ... },
  resources: casting progression from classes.json (full/half/third/pact/artificer) or a pool/chi list,
  features: [{ name, from, until?, lane, cost?, pool?, slot?, conc?, rounds,
               per: { damage?, support?, control?, survivability?, mobility?, utility? } }] }
```
Every `per` value is a **string expression** in `PCtx` variables (`level`, `prof`, `mod`, `dc`, `atk`, `pFail`, `T`, `enemyDpr`, `enemyHit`, `allyDpr`, `advGain`, `selfAc`, `hp`, `speed` ...) evaluated by a small safe parser (no `eval`). Spells are listed by name per slot level and scored automatically from the spell data (damage dice x hit or fail chance, `conditionInflict` x pFail x duration, range, area `T`, concentration), with per-spell overrides in `src/sim/v2/spellOverrides.json` for those the tags cannot value (buffs, utility, mobility, summons). Every number in a spec cites the feature text it comes from in a `source` string. A build is **optimised for its subclass's identity, not the maximum**: choose the most representative standard picks (fighting style, feats none, prepared spells that a table-ready player takes).

## Judges
Each batch of specs is reviewed by an independent agent that gets the feature text and the spec, never the author's reasoning, and answers: is each feature present, is each number defensible, which axis is mis-valued. Disagreements are fixed in the spec, then the **ranking test** below is run. Judge notes go to `docs/sim-findings/v2-judging.md`.

## Sanity (ranking) tests
In `src/sim/v2/sanity.test.ts`: Champion damage within 10% of the legacy `fighter()`; Open Hand within 10% of `monk()`; Evocation Wizard and Draconic Sorcerer within 10% of the legacy casters; Life Cleric highest healing among clerics; Wizards and Bards top utility; Fighter and Barbarian top survivability; Rogue and Ranger top mobility or stealth utility; Wizard, Druid, Cleric top control; Bard and Cleric top support; no class scores 0 on every one of damage, control and support at L11.

## Elementium
Elementium has no spell list: `src/sim/v2/elementium/` compiles a `Character` into a v2 build (`compileCharacter`: chassis from the derived stats, Bolt as the chassis weapon, chi as per-axis pools, Blast/Ward/Body/Resistance as features, the three Callings as features, all 194 nodes through `nodeAxes.json`). `profileOf(character)` (`profile.ts`, browser-safe: no Node built-ins, no 5e spells or classes) returns the six scores, ratios to the baseline and the baseline interpolated to any level; the radar chart uses it, and nothing else of `src/sim`. `builds.ts` lists the 36 representative builds, `pnpm sim:elementium` writes `docs/reports/Elementium6_Report.md`. Details, valuations and doubts: `docs/sim-findings/v2-elementium.md`. Shared v2 changes made for it: `dataStore.ts` (browser-safe registry; `data.ts` registers the Node loader), optional `chassis.mod/conMod/castMod`, benchmark tables interpolated at unscored levels, `spells.ts` reads the override files through the static list `spellOverrides/index.ts` (no glob).

## Verdict: class comparison (Elementium)

Decision (owner, 2026-11-22): the 0.80-1.20 band on all six axes forced every build to be an average generalist, because no real class sits inside it on all six. Loosened the same day (owner: "it's not bad per se that the class is top 3 or even top 1 in some builds"; avoid flat zeros, but they are acceptable):

- **Every axis**: the score may reach or pass the top class mean (rank 1 is allowed) but not more than **1.15 x the top class mean** at that level (`CEILING`).
- **damage and survivability**: at least **0.80 of the class-weighted mean** (`FLOOR`); no 1.20 ceiling any more.
- **support, control, mobility and utility**: at least the lowest class mean (no other floor).
- **Zero warning**: a score of exactly 0 on an axis is reported and counted, never a failure.
- Each row also gets its rank among the 13 class means (1 = at or above every class mean).

Code: `src/sim/v2/classVerdict.ts` (pure helpers: `axisVerdict`, `levelVerdict`, `nearestClasses`, `failReasons`; constants `FLOOR`, `CEILING`, `FLOOR_AXES`, `SPAN_AXES`), `src/sim/v2/elementium/report.ts` (rows with `classPass`, `zeros`, `rank1`; Calling summary; report). Report: `docs/reports/Elementium6_Report.md` (verdict rules, class span, pass / rank-1 / zero-warning counts per group and per axis, Callings against the classes, failing rows, zero warnings, rank-1 rows, per-row class verdict, and the old ratio table kept for reference). Regenerate with `pnpm sim:elementium`. The baseline is `src/data/baseline.json` as it stood when the report was written (`pnpm sim:baseline` was not run for this).

Result after Round N (the owner's ten design-review decisions, 2026-11-22; `docs/class-design.md` "Round N", `docs/design-review.md`): **272 of 288 pass** (Master 112/120, Weaver original order 67/72, Weaver reversed order 69/72, Spirit 24/24), 0 zero warnings, 25 rows rank first on an axis. The 16 failures are all L18 survivability of the Earth- and Metal-main builds (every Earth/Metal Master and Weaver at L18): Medium armour (chain shirt) and the new One with the Element (immunity to the chosen type plus resistance to the element's other types) stack to 1.161 x the top class (Earth) and 1.240-1.248 x (Metal), over the 1.15 ceiling. Either change alone passes (One with the Element without Medium armour: Metal 1.140, Earth 1.063 x top; Medium armour without it: 287/288, the Marshal damage edge fixed by the Marshal 1d6 own die), and an immunity plus resistance to one other type of the element passes with both (288/288, at most 1.075 x top); the choice is the owner's. Highest score per axis (x the top class mean): damage 1.074 (Wolf L15), survivability 1.248 (Metal L18), support 0.926 (Water+Air L18), control 0.884 (Blade Cleaver L15), mobility 0.979 (Air Mimic L18), utility 0.867 (Fire+Metal L5). The Round M paragraph below is kept for reference.

Result after Round M (the design review, `docs/design-review.md`, `docs/class-design.md` "Round M"): **288 of 288 pass**, 0 zero warnings, 8 rows rank first (all damage at L15 against the Artificer mean, at most 1.045 x it: Fire Plasma, Ash and Arcana, Water Ice, Wood Wolf and Archivist, Air Sound, Spirit both); the highest score on any other axis is 0.98 x the top class (Air Master mobility at L18, rank 2, now that the Air Master has the full Stride); 23 damage or survivability cells sit between 0.8 and 0.85 of the mean. The figures below are the Round L state, kept for reference.

Result (288 rows = 48 builds x 6 levels; after Round L removed the Weaver bar on Evasive Ward, Gale Ward, Slipstream and Windrunner, `docs/class-design.md`):

- **Class-comparison verdict: 288 of 288 pass** (Master 120/120, Weaver original order 72/72, Weaver reversed order 72/72, Spirit 24/24).
- **Ranked #1 on an axis: 7 rows**, all damage at L15 against the Artificer mean 32.6 (Fire Plasma and Ash, Water Ice, Wood Animal and Knowledge, Air Sound, Spirit both sides; 32.6-33.7, well under the 37.5 ceiling). No Weaver row ranks first anywhere (best: 3rd on damage, 4th on survivability and mobility).
- **Zero-axis warnings: 0 rows.**
- Old rule (all six axes in 0.8-1.2, reference only): 255 of 288 (265 before the bar was removed; the extra failures are Wood-first L8 mobility 1.39 and Air-pair L15-L18 mobility 1.22-1.34 and support 1.27-1.58, all inside the class span).
- Not available: a subclass spread. `baseline.json` holds the class means and the class spread only (no per-subclass values); adding it means scoring all 118 builds again, so it was not done.

**What the rule checks.** The floor of the four span axes is 0 or near it (martial classes), so they only fail a build that is more than 15% above the top class; damage and survivability also fail under 0.8 of the mean. No Elementium row is close to a ceiling.

Where Elementium sits (median of each Calling's builds against the 13 class means; rank 1 = highest, the names are the class means either side of the median; full numbers at every scored level are in the report):

| Calling and level | Damage | Survivability | Support | Control | Mobility | Utility |
|---|---|---|---|---|---|---|
| Master L5 | 8/13 (Rogue < x < Artificer) | 10/13 (Bard < x < Ranger) | 6/13 (Ranger < x < Druid) | 7/13 (Paladin < x < Cleric) | 6/13 (Warlock < x < Druid) | 8/13 (Wizard < x < Warlock) |
| Master L11 | 10/13 (Cleric < x < Rogue) | 6/13 (Rogue < x < Monk) | 7/13 (Sorcerer < x < Wizard) | 8/13 (Paladin < x < Artificer) | 6/13 (Rogue < x < Sorcerer) | 8/13 (Sorcerer < x < Warlock) |
| Master L18 | 5/13 (Druid < x < Rogue) | 6/13 (Rogue < x < Cleric) | 6/13 (Wizard < x < Artificer) | 8/13 (Paladin < x < Artificer) | 7/13 (Artificer < x < Sorcerer) | 8/13 (Wizard < x < Warlock) |
| Weaver L5 | 9/13 (Druid < x < Rogue) | 10/13 (Bard < x < Ranger) | 6/13 (Ranger < x < Druid) | 7/13 (Paladin < x < Cleric) | 6/13 (Warlock < x < Druid) | 7/13 (Warlock < x < Rogue) |
| Weaver L11 | 10/13 (Cleric < x < Rogue) | 8/13 (Ranger < x < Barbarian) | 7/13 (Sorcerer < x < Wizard) | 8/13 (Paladin < x < Artificer) | 6/13 (Rogue < x < Sorcerer) | 7/13 (Warlock < x < Rogue) |
| Weaver L18 | 11/13 (Sorcerer < x < Ranger) | 6/13 (Rogue < x < Cleric) | 6/13 (Wizard < x < Artificer) | 8/13 (Paladin < x < Artificer) | 8/13 (Ranger < x < Artificer) | 6/13 (Rogue < x < Ranger) |
| Spirit L5 | 9/13 (Druid < x < Rogue) | 10/13 (Bard < x < Ranger) | 7/13 (Wizard < x < Ranger) | 7/13 (Paladin < x < Cleric) | 6/13 (Warlock < x < Druid) | 7/13 (Warlock < x < Rogue) |
| Spirit L11 | 8/13 (Artificer < x < Barbarian) | 8/13 (Ranger < x < Barbarian) | 6/13 (Wizard < x < Artificer) | 8/13 (Paladin < x < Artificer) | 6/13 (Rogue < x < Sorcerer) | 7/13 (Warlock < x < Rogue) |
| Spirit L18 | 5/13 (Druid < x < Rogue) | 10/13 (Warlock < x < Druid) | 6/13 (Wizard < x < Artificer) | 8/13 (Paladin < x < Artificer) | 7/13 (Artificer < x < Sorcerer) | 8/13 (Wizard < x < Warlock) |

Reading: across all six levels the Calling medians rank 4th-11th of 13 on damage, 6th-10th on survivability, 5th-7th on support, 4th-8th on control, 4th-8th on mobility and 6th-8th on utility (rank 1 = highest class mean). Nothing lands at the top or the bottom of the class span.

## Files
`src/sim/v2/`: `axes.ts`, `expr.ts` (parser), `spec.ts` (Zod), `spells.ts` (auto scoring), `chassis.ts`, `evaluate.ts`, `baseline.ts` (the class-weighted verdict baseline and the information tables, cached as `docs/reports/Baseline_Report.md` and `src/data/baseline.json`), `builds/*.json`, tests (the band lives in `axes.ts`; there is no `bands.ts`). Reports in `docs/reports/` are generated, never hand-edited.

## Variables
Every name below can be read by a feature `per` expression, a pool size `n`, a rider `add`, the casting `recovery` and a spell override. An unknown name fails `assertBuild` loudly. Spell overrides and slot features also see `slotLevel` (the slot paid); spell overrides also see `spellLevel`, `dmgAvg` (dice average at that slot), `parts`, `reach` (creatures reached), `healAvg` and `allyHp` (hit points of a Fighter-sized ally: 12 + 8 per level after the first). Functions: `min max floor ceil round abs clamp if(c, a, b)`; comparisons give 1 or 0 (`(level >= 5) * 2`). `src/sim/v2/BUILD_AUTHORING.md` has examples.

| Variable | Meaning |
|---|---|
| `level` | class level (2, 5, 8, 11, 15 or 18 when scored) |
| `prof` | proficiency bonus |
| `mod` | main ability modifier (16 at level 1, +2 at 4 and 8: +3/+4/+5) |
| `castMod` | spellcasting ability modifier: `mod` when it is the main ability, otherwise 2 (a secondary 14) |
| `conMod` | Constitution modifier (+2, +3 at 12, +4 at 16) |
| `dc` | save DC of the spellcasting ability (or the secondary ability for a non-caster): 8 + prof + castMod |
| `atk` | spell attack bonus: prof + castMod |
| `hp` | hit points: hit die at level 1, average per level after, plus Con and `hpPerLevel` |
| `selfAc` | armor class from the chassis |
| `speed` | walking speed in feet from the chassis |
| `slotLevel` | level of the slot a spell or slot feature is cast with (0 for features without a slot) |
| `cantrips` | cantrips known |
| `maxSlot` | highest spell slot level (0 for no slots) |
| `pFail` | chance the benchmark enemy fails a save against `dc` |
| `tgtAc` | benchmark enemy armor class at this level (plus the scenario AC offset) |
| `tgtSave` | benchmark enemy save bonus (prof + 2) |
| `T` | enemies an area effect can reach (1 or 3) |
| `spHit` | chance a spell attack hits the benchmark target (a natural 20 always hits) |
| `spCrit` | chance a spell attack is a critical hit |
| `enemyDpr` | damage per round of one enemy if every attack hits (DMG by CR; 0.6 of it each when T = 3) |
| `enemyTotal` | damage per round of all enemies if every attack hits: enemyDpr x T |
| `enemyHit` | chance an enemy attack hits `selfAc` |
| `enemyAtk` | enemy attack bonus |
| `enemyDc` | enemy save DC |
| `enemyHp` | hit points of one enemy |
| `enemyAttacks` | attack rolls an enemy makes per round (2) |
| `incoming` | damage per round the character takes at `selfAc` before any mitigation (half the enemy total, the front-line share) |
| `hitsTaken` | enemy hits per round on the character |
| `acValue` | damage per round avoided by +1 AC (0.05 x the front-line share of enemyTotal) |
| `acCut` | share of the damage taken avoided by +1 AC (0.05 / enemyHit): the unit of a `cut` that is an AC bonus |
| `saveShare` | share of the damage taken that comes from saving-throw effects (0.25) |
| `saveFail` | chance the character fails a save without proficiency or bonus against an enemy effect (0.55) |
| `allies` | allies (3) |
| `allyDpr` | damage per round of one Fighter-damage ally (what a buff multiplies) |
| `allyAttacks` | attacks per round of that ally (1, 2, 3) |
| `allyHit` | its chance to hit |
| `allyPerAttack` | allyDpr / allyAttacks |
| `advGain` | fraction of extra damage an ally deals with advantage |
| `attacks` | attacks per Attack action |
| `weaponDie` | average dice damage of one hit |
| `weaponMod` | ability modifier of the weapon: chassis `weapon.mod`, else the main modifier `mod` |
| `weaponFlat` | flat damage of one hit: `weaponMod` + chassis `weapon.flat` |
| `hit` | chance one weapon attack hits the benchmark target |
| `crit` | chance of a critical hit |
| `hitAdv` | chance to hit with advantage |
| `critAdv` | critical chance with advantage |
| `strike` | expected damage of one weapon attack (dice double on a crit) |
| `strikeAdv` | the same with advantage |
| `action` | expected damage of a full Attack action: attacks x strike |
| `fightRounds` | rounds of a fight (3) |
| `dayRounds` | rounds of the day (18) |
| `encounters` | encounters of the day (6) |
| `windows` | short-rest windows of the day (3) |
| `skill` | rubric: a skill proficiency = 1 |
| `expertise` | rubric: expertise on a skill = 1 more |
| `tool` | rubric: a tool proficiency = 0.5 |
| `language` | rubric: a language = 0.25 |
| `ritual` | rubric: ritual casting = 3 |
| `utilCantrip` | rubric: a utility cantrip = 0.5 |
| `utilSpell` | rubric: a utility spell known at its level = 1 |
| `explore` | rubric: one exploration feature (darkvision, senses, stealth, detection, travel) = 1 to 3; this constant is 1 |
| `social` | rubric: one social or knowledge feature = 1 to 3; this constant is 1 |
| `craft` | rubric: crafting or a companion = 1 to 3; this constant is 1 |
| `fly60` | rubric: a fly speed of 60 ft = 6 (also: 1 point per 10 ft of extra effective speed per round) |
| `ignore` | rubric: ignoring difficult terrain or opportunity attacks = 1 each |
| `teleport30` | rubric: a 30 ft teleport once a fight = 3 (feet x uses per fight / 10) |

## Survivability (effective hit points)
One number, in damage per round of the benchmark enemy the character can last through, built from the parts below (`evaluate().survival` shows each).

```
acFactor = enemyHit(selfAc) / enemyHit(AC 10)            how many enemy attacks still hit, against a naked AC 10 character
cut      = min(0.8, proportional cuts + chassis saves)     the share of every hit that never lands
taken    = incoming(selfAc) x (1 - cut)                    damage per round after the cuts
features = clamp(prevented per round, -0.5 taken, 0.9 taken)
survivability = (hp / fightRounds + features) / (acFactor x (1 - cut))
```
- **Hit points** are a pool of the fight (`hp / 3`): the amount of the enemy's damage it absorbs per round of a three-round fight. A character with AC 10, no cut and no features scores exactly that.
- **AC and cuts multiply**: they divide what gets through. `acFactor` is the enemy hit chance at the character's AC over the chance at AC 10 (the chance is clamped to 5-95%). `cut` is the share of all damage a feature removes while it is active: a resistance times the share of the damage it applies to (Rage: 0.5 x 0.9; Hill Rune: a third), an AC bonus (`N * acCut`), disadvantage on the attackers (`1 - enemyHit`), a save bonus (Aura of Protection: `saveShare * castMod / 20 / saveFail`). A feature writes it as `cut` (a fraction, per round of effect); the engine plays it like an axis (lane, pool, rounds, `needs`, slot share), so a Rage three rounds in four fights a day averages a smaller cut. Cuts of all sources add (negative ones too: Reckless Attack gives the attackers advantage), capped at 0.8. Save proficiencies of the chassis count as `saveShare x (saves / 6) x (prof / 20) / saveFail`.
- **Features that prevent, absorb or restore damage** write `per.survivability`: damage per round of effect in actual damage (Uncanny Dodge: half of one hit a round; Second Wind, Lay on Hands, temporary hit points, the beast hit points of Wild Shape, Arcane Ward: self-healing x 0.8, a pool of hit points spread over the three rounds). They add to the hit point pool. There is no per-feature cap; the **global ceiling** is that they cannot prevent or restore more than 0.9 of the damage taken after the cuts (and cannot cost more than half of it), which only absurd stacking reaches.
- **Resources**: a caster spends 25% of its slots on itself (`SELF_SHARE`); pools and reactions run through the engine, so a once-per-fight reaction is worth its uses, not every round. Spells: Shield, Shield of Faith, Barkskin and the like (an AC bonus) and resistance spells are `cut`; healing x 0.8 and temporary hit points are `survivability`.
- Result at level 11: top over bottom build about 3x (Forge Cleric, Ancients Paladin on top; Sorcerer and Wizard lists at the bottom). Subclass features that matter (Rune Knight runes, Samurai Fighting Spirit, Moon Druid Wild Shape hit points, Barbarian resistance, Aura of Protection, Mage Armor and Shield casters) all enter through a number above.

## Pools, uses and lanes
- **A use is one apply**, everywhere (atWill, burst, nova, sustained). `maxPerFight` caps the uses of a name in one fight; a `pool` pays `cost` per use; a slot cast pays a slot. A free-lane feature with a pool or `maxPerFight` is therefore a use per round, never an every-round effect, and `atWill` is one fight played with only the casts that cost nothing (no slot, no pool) and with their caps and locks, per round.
- **Shared pools** (superiority dice, psionic dice, sorcery points, Arcane Shot, chi, ki): the engine plays each axis alone, so a pool used by plays on several axes would be spent in full on each. Rule: a pool whose active features are one play (one feature, or features sharing a `play` name) serves all of that play's axes at once (Rage: damage and resistance in one use; a Symbiotic Entity use gives temporary hit points and damage). Otherwise the pool is **split between the axes where its features have value**: axis weight = the largest `poolShare` weight of a feature valued there (default 1), share = weight / sum of the weights; each axis run gets `n x share` of the pool. A single feature that spans several axes but is one choice of use (Maneuvers) declares `poolShare: { damage: 3, control: 1, support: 1, survivability: 1 }`. A cut counts as survivability for the shares.
- **Mystic Arcanum**: a pact build may list spells under "6"-"9"; each level is one long-rest use from Warlock level 11, 13, 15, 17 (a pool of its own, split between the axes where the spell has value), outside the spells-known count.
- **Needs**: `needs: 'attack' | 'spell' | 'bonus-free'` makes a feature a rider that applies only on rounds where the action was the weapon Attack, a spell, or where the bonus action was left unspent. The engine plays the lanes in the order action, bonus, reaction, extra, free, so the free riders know what the action was; a round whose action lane stays empty is the default action (the weapon Attack for a build with a weapon). Migrated: Divine Strike, War Priest, Eldritch Strike, Improved Divine Smite.

## Build rules (`assertBuild`, `spellRules.ts`)
At every scored level: (a) the non-cantrip spells castable at that level (spell level at most the highest slot, inside their `from` / `until` window) number at most the class table (prepared: level or level / 2 plus the casting modifier; known: the table column; free subclass spells excluded), the cantrips listed are at least the cantrips known, free subclass cantrips go under "0x"; (b) no spell is listed twice at one level; (c) every spell is on the class or subclass list (a Bard's Magical Secrets, a reference with `from` 6 or more, may come from any list). `COUNT_EXEMPT` in `spellRules.ts` is empty: every build meets rule (a), and a test keeps it that way.
- **Weapon ability**: `chassis.weapon.mod` is the modifier of the weapon (a Dex bard weapon, a Str cleric); `chassis.castMod` the spell or save DC modifier (a Wisdom monk, a Dex-DC rogue).
- **Spell riders**: `riderPer: 'roll'` adds a rider to every damage roll of a spell (Agonizing Blast on each beam), the default `'cast'` once per casting.
- **Spell overrides**: the files are listed in `spellOverrides/index.ts`; a test fails when a JSON file is missing there or two files give one spell different values.
- **Held conditions** (`spells.ts`): a repeat save or an action spent on a check to break free (Hold Person, Hold Monster, Entangle, Web, Evard's) keeps the creature held for the sum of the chances it is still held each round (`cover`); an effect that ends when the creature takes damage (Hypnotic Pattern, Sleep) holds one round of a single target and more of a spread; the rest hold the whole fight.
- After a generator (`scripts/sim-builds-*.mjs`) rewrote a builds file, run `node scripts/sim-builds-core-migrate.mjs` (the generators still write survivability as a share of `incoming`, and the migration turns it into `cut`); a test fails when the JSON is not migrated.

## Model decisions (v2 core)
- **Engine** (`engine.ts`, the legacy engine generalised): lanes `action`, `bonus`, `reaction` are contested (best affordable cast per lane per round), `extra` is a second Action (Action Surge), `free` casts are riders that all apply. Pools refresh per encounter, short rest (three windows a day) or long rest. A lasting effect locks itself (a concentration one locks every concentration cast); `maxPerFight` caps uses per fight. Pact slots return every short rest. Slots: the axis being measured gets 75% of the day's slots (legacy rule), Arcane/Natural Recovery adds slots. **Best subset per axis** (`bestSubset`): the round-by-round play is greedy, so a cast can lower the day total (a Counterspell reaction eating slots, Bardic Inspiration blocking a stronger bonus cast). Per axis the engine drops, by cast name, the cast whose removal raises the day total most, until none helps (casts with a negative value, such as Reckless Attack's cut, are costs and stay). Sustained is the best subset; burst and nova take the better of the subset and the full set. So listing a spell or feature never lowers an axis (`monotone.test.ts`; features on a shared pool are excluded because the pool is split between axes by design).
- **Survivability**: see the section below (the model of the first version, features capped at half the damage taken, is gone).
- **Spells** (`spells.ts`): damage = dice at the slot x hit chance (spell attack) or fail chance with half on a save when the text says so, x creatures reached (area tags give `T`); recurring damage (zones, a bonus-action spell, "use your action each turn") counts the three rounds. Control = condition table (denied share of an enemy round plus the ally damage bonus against a helpless target, as the legacy `removed`, **that bonus capped at a quarter of an enemy round**, so a single-target lock is worth at most pFail x rounds x 1.25 of enemy damage; casters hold one concentration spell at a time) x fail chance x expected rounds (repeat saves use `cover`), plus difficult terrain, slowing, obscurement (0.12 of `enemyTotal`) and forced movement. Support = healing x 0.8 (an area heal reaches the three allies; a heal is capped at 60% of what the target can hold, `allyHp` for allies and the caster's own `hp`), temporary hit points, AC and advantage buffs, faerie-fire style advantage. 8-hour buffs that change a rate (Mage Armor, Shield of Faith-like AC) are always on and cost no slot; 8-hour buffs that are a pool of hit points (Aid, Heroes' Feast, Death Ward) are one application a day spread over the day's rounds (`fightRounds x encounters`), Aid at a slot of 5th at most. Spells with no save or attack that work on a willing creature (Feign Death) give no enemy control. `every two slot levels` scaling is parsed in `damageDice`; tiered and flat-damage spells have overrides in `spellOverrides/core2.json`. Mobility = teleport feet / 10 (cap 120 ft), fly feet / 10, speed, Dash as a bonus action (cap 8 points). Utility = 1 for a non-combat spell, +0.5 ritual, +1 information, +1 social, +0.5 objects, max 3; a spell worth nothing else gets 0.5. Overrides are in `spellOverrides.json`.
- **Caster mobility and utility from spells**: the best listed spell of each spell level, weighted by availability (slots of that level or higher / 6 encounters); utility counts the best `slots at or above` spells per level, rituals are uncapped, utility cantrips are 0.5 each (known cantrips only, in list order).
- **Casting chassis**: slots are the Wizard (full), Paladin (half) and Artificer tables of `classes.json`; third casters and pact magic use the standard tables (a test pins the others to the class tables). `castMod` is the main modifier when the casting ability is the main one, otherwise 2.
- **Quickened Spell** adds the cantrip to the burst only (as legacy); **Overchannel** (`casting.maximize`) adds the legacy maximised-spell gain to burst, nova and sustained.
- **Background** (two skills, two tools or languages) is the same for every build and is not counted in utility.
- **Reports** (`pnpm sim:baseline`, sets `WRITE_REPORTS=1`): `docs/reports/Baseline_Report.md` and `src/data/baseline.json`. Tests never write tracked files.
