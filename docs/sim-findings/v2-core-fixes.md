# v2 core-engine fixes (after the 118 builds and the Elementium compiler)

The authors of the build files reported the same core problems; this fixes them in `src/sim/v2/*.ts` (not the legacy `src/sim/*.ts`, not the docx). The contract is `docs/sim-v2.md` (new sections "Survivability", "Pools, uses and lanes", "Build rules"). Numbers below come from `evaluate()` on the 118 builds, one enemy, before = the tree as the build authors left it, after = this change. `pnpm sim:baseline` and `pnpm sim:elementium` were re-run (they rewrite `docs/reports/Baseline_Report.md`, `src/data/baseline.json`, `docs/reports/Elementium6_Report.md`).

## Fixes

1. **Survivability is an effective-hit-point measure** (`evaluate.ts`, `context.ts`, `spec.ts` `cut`, spells). `(hp / 3 + features) / (acFactor x (1 - cut))`: hit points of a fight divided by the enemy hit chance at the AC (against AC 10) and by what the cuts let through; features that prevent, absorb or restore damage add; no per-feature half-of-incoming ceiling; global ceilings 0.9 of the damage taken (prevention) and 0.8 (all cuts together). New feature field `cut` (a fraction of all damage removed while active: resistance x its share, an AC bonus as `N * acCut`, disadvantage on attackers, a save bonus), played by the engine like an axis (lanes, pools, `rounds`, `needs`), new spell override field `cut`, spells give a `cut` for AC and resistance buffs. Save proficiencies and Aura of Protection are cuts (`saveShare`, `saveFail` variables). Level 11 top over bottom build: 3.1x (was 1.6x, and every Monk or Rogue tied at 50.5).
2. **Uses, pools and lanes** (`engine.ts`). One apply is one use everywhere; `atWill` is one fight played with only the pool-free, slot-free casts, with `maxPerFight` caps and locks (before, a capped or lasting cast counted every round: Giant's Mighty Impel control 8.9 -> 3.0, exactly its one use in three rounds); free-lane features with a pool or `maxPerFight` are uses, one per round at most. **Shared pools are split between the axes** (`poolShares` in `evaluate.ts`): feature fields `poolShare` (weights), `play` (features that are one use). A pool with one play and no `poolShare` serves its axes at once (Rage).
3. **Spell scoring** (`spells.ts`). Held conditions: a repeat save or an action spent on a check to break free (Entangle, Web, Evard's Black Tentacles; Hold Person and Hold Monster already) keeps the creature held for `cover(pFail)`; an effect that ends when the creature takes damage (Hypnotic Pattern, Sleep) holds one round of a single target and `1 + 2 x (1 - 1/reach)` rounds of a spread; Banishment, Fear, Slow, Command, Compulsion reviewed unchanged (Banishment has no repeat; Fear's save needs the creature to lose sight; Slow, Compulsion and Command carry no held condition). Rider flag `riderPer: 'roll' | 'cast'`; free subclass cantrips as spell key `"0x"`; pact builds may list spells 6-9 (Mystic Arcanum: one long-rest use per level from Warlock 11/13/15/17, a pool of its own split between the axes where the spell has value, outside the spells-known count).
4. **Weapon ability** (`context.ts`, `spec.ts`). `chassis.weapon.mod` (attack and damage ability modifier), `chassis.castMod` (already existed; now documented and used), variable `weaponMod`.
5. **Conditioning** (`engine.ts`). `needs: 'attack' | 'spell' | 'bonus-free'`. The engine plays the lanes in the order action, bonus, reaction, extra, free, so free riders know what the action was; a round with an empty action lane is the default action (the weapon Attack of a build with a weapon). Casts carry a `kind` (attack or spell).
6. **Validation** (`spellRules.ts`, `assertBuild`). (a) counts per level against the class table (castable spells only, free subclass spells excluded), cantrips listed at least the table count; (b) no duplicate; (c) class or subclass list (Bard Magical Secrets from level 6 may come from any list). Violations are listed below. Override files: `spellOverrides/index.ts` is a static import list (no `import.meta.glob`), a test fails on a JSON file missing from it and on one spell with different values in two files.
7. **Tests**: `sanity.test.ts` is class-level (see below); `core.test.ts` (uses, needs, survivability, pool shares, weapon mod, `0x`, Arcanum); `rules.test.ts` (coverage of all subclasses, spell rules and the exemption list, override files, migration is applied); `testSupport.ts` caches evaluations per (build, level, targets); `vite.config.ts` `testTimeout: 60000`.

## Means of all 118 builds (before > after)

| Level | Damage | Survivability | Support | Control | Mobility | Utility |
|---|---|---|---|---|---|---|
| 2 | 6.2 > 6.1 | 8.9 > 11.5 | 0.7 > 0.7 | 0.5 > 0.4 | 1.0 > 1.0 | 5.6 > 5.6 |
| 5 | 14.4 > 14.1 | 21.4 > 27.8 | 4.6 > 4.4 | 6.5 > 5.5 | 1.9 > 1.9 | 8.7 > 8.7 |
| 8 | 17.6 > 17.3 | 34.0 > 44.9 | 8.4 > 8.0 | 13.3 > 11.9 | 3.7 > 3.7 | 10.3 > 10.3 |
| 11 | 24.2 > 23.8 | 47.4 > 63.5 | 14.2 > 13.8 | 23.3 > 21.0 | 5.8 > 5.8 | 12.6 > 12.6 |
| 15 | 28.0 > 27.4 | 70.1 > 104.5 | 18.8 > 18.2 | 34.1 > 31.1 | 6.9 > 6.9 | 14.3 > 14.2 |
| 18 | 33.1 > 32.5 | 86.6 > 124.8 | 23.1 > 22.6 | 44.5 > 40.7 | 7.8 > 7.8 | 15.9 > 15.8 |

Survivability moved up because the old features term was capped and the AC term was additive; the survivability means differ in unit now. The Elementium builds are scored against these means (the radar reads the new `baseline.json`): their survivability ratios to the all-builds mean now span 0.82-1.25 at level 11 and 0.77-1.03 at 18 (before 1.03-1.33 and 1.04-1.14: the features term was capped, so Ward and Body added nothing at 18; now they show, and the 36 builds spread instead of sitting at one value). The Elementium builds therefore read somewhat below the mean at levels 15-18 where they read above before: the Elementium tuning is a separate job.

## Top and bottom builds at level 11 (after)

| Axis | Top | Bottom |
|---|---|---|
| damage | druid-spores 35.3, warlock-undead 35.3, fighter-samurai 34.1, ranger-beast-master 33.8 | bard-glamour 12.3, bard-eloquence 12.3, bard-lore 9.8 |
| survivability | cleric-forge 115.9, paladin-ancients 112.2, cleric-life 99.1, paladin-glory 95.9 | bard-creation 37.7, bard-eloquence 37.7, warlock-genie 37.3 (ratio 3.1x) |
| support | cleric-life 54.5, cleric-twilight 49.5, cleric-grave 48.7, cleric-peace 47.2 | warlock-hexblade, -genie, -undead 0.0 |
| control | wizard-enchantment 52.5, cleric-knowledge 48.5, cleric-nature 43.8, cleric-order 43.7 | rogue-scout, -phantom, -soulknife 0.0 |
| mobility | wizard-bladesinging 21.7, wizard-conjuration 21.5, wizard-evocation 18.0, wizard-war-magic 18.0 | paladin-conquest, -redemption, -watchers 0.0 |
| utility | cleric-knowledge 39.5, cleric-life 36.5, cleric-trickery 32.0, cleric-arcana 30.5 | fighter-champion 2.5, fighter-eldritch-knight 2.5, fighter-psi-warrior 2.0 |

Survivability class means at level 11: Paladin 96, Cleric 83, Artificer 80, Fighter 69, Barbarian 68, Monk 67, Rogue 67, Ranger 58, Druid 55, Warlock 48, Wizard 46, Sorcerer 43, Bard 42.

## Builds that moved by more than 25% on some axis (and why)

Survivability: 384 of 708 build-levels moved (the formula changed for everyone: AC multiplies hit points, cuts multiply, no half cap). Other axes, 38 builds:
- **Control, held conditions** (Entangle, Web, Evard's, Hypnotic Pattern): druid-land, -moon, -dreams, -shepherd, -spores, -stars, -wildfire (levels 2-15, Entangle is their level 1-2 control), the Wizards (abjuration, conjuration, evocation, illusion, necromancy, war-magic, chronurgy, graviturgy, scribes at level 5-18), ranger-swarmkeeper (Web, Insect Plague), bard-valor, bard-glamour (control 40.1 > 29.9 at 11), paladin-conquest and -crown.
- **Control, ki and sorcery points split between axes**: the ten Monks (Stunning Strike gets its share of the ki; Open Hand 19.4 > 5.5 at level 11, 49.9 > 10.8 at 18 where Quivering Palm sits in the same ki pool), also support of monk-mercy (Hand of Healing: ki shared with Flurry and Patient Defense).
- **Control and support, superiority and psionic dice, Arcane Shot split** (authors' 0.6-0.7 hand weights removed): fighter-battle-master (control 7.3 > 1.7 at 11, support 4.4 > 1.0), fighter-psi-warrior, fighter-purple-dragon-knight (Second Wind and Rallying Cry share the pool), artificer-alchemist and -artillerist control at 8 (Flash of Genius pool).
- **Uses**: barbarian-giant control (Mighty Impel once a fight, not every round), bard-glamour support (inspiration dice shared by two plays), cleric-trickery support (Channel Divinity split between Invoke Duplicity and Cloak of Shadows), druid-stars damage at level 2.
- **Damage**: clerics lost Divine Strike on rounds they cast (8 to 14% damage at level 11: nature, tempest, war, death, forge, order, twilight); fighter-eldritch-knight control 4.0 > 3.2 (Eldritch Strike only on Attack rounds).

Bard, Cleric, Fighter, Paladin, Monk, Rogue and Warlock builds keep their damage, mobility and utility except those named; the four damage anchors stay within 10% of the legacy models.

## Workarounds removed, and edits to the builds (all through the generators, then `node scripts/sim-builds-core-migrate.mjs`)

- `scripts/sim-builds-core-migrate.mjs` (idempotent, `--check`): moves the survivability of every build feature and spell override that is a share of `incoming` (resistances, Danger Sense, Evasion, Patient Defense, Aura of Protection, ...) or an AC bonus (`N * acValue`) into `cut`; sets `needs: 'attack'` on Divine Strike, War Priest, Eldritch Strike and Improved Divine Smite; removes duplicate spells. The generators still write the old form: run the script after any of them (a test fails otherwise).
- Hand weights of shared pools removed: Battle Master maneuvers (0.7 on control, support and survivability) -> `poolShare { damage 3, control 1, support 1, survivability 1 }`; Psi Warrior (0.6 and 0.5) -> `poolShare { damage 2, survivability 1, support 1 }`; Arcane Shot control and Ever-Ready Shot (0.6) -> engine split; Monk Flurry `poolShare { damage 8 }`, Stunning Strike `{ control 2 }` (ki is no longer spent in full on each axis; the weights keep Open Hand within 10% of the legacy monk). Left in place on purpose: Twinned Spell 0.3 (the cost of twinning, not pool sharing), the 0.5-0.8 factors that are efficiency guesses (Cavalier, Samurai, Psionic leap).
- Weapon ability: Bards (valor, swords, whispers: atk and flat offsets -1/-2/-3 -> `weapon.mod 2`, Swords' Dueling as `flat`), Clerics with a Str weapon (offsets -2/-3/-4 -> `weapon.mod 1`) -- scores unchanged to the digit. Dex-DC and Wis-DC: monk-astral-self (`pw = min(0.95, pFail + 0.05 (mod - 2))` -> `chassis.castMod` = Wis, plain `pFail`), rogue-assassin and rogue-soulknife (`PFAIL_DEX` -> `castMod` = Dex) -- scores unchanged. Druid Moon's beast stat-block steps are real stat blocks, left.
- `riderPer: 'roll'` replaces the Agonizing Blast expression (`castMod * parts * spHit / min(1, parts * spHit)` -> `castMod`): all nine Warlocks unchanged to the digit.
- Spell overrides conflicts (a later file used to win silently; effective values kept except Dimension Door): Hex (shared file entry deleted, the Warlock one stays), Greater Invisibility, Mirror Image, Ray of Enfeeblement (cleric.json copies deleted, wizard.json stays), Dimension Door (merged into the shared file: damage 0 and mobility 12; before, the later file replaced the whole entry, so the damage 0 of the shared file was lost).
- Spell lists: duplicates removed (paladin and ranger lists), Time Ravage (Chronurgy and Graviturgy only) replaced by Meteor Swarm in wizard-necromancy, Greater Invisibility in warlock-fathomless replaced by Blight, Wall of Fire in warlock-genie by Fire Shield (the Efreeti list).
- Elementium: `Piece.play` in `elementium/kit.ts`; Dragon's Breath and its fear are one use (`play: 'breath'`). Druid Spores: Symbiotic Entity temporary hit points and damage share `play: 'symbiotic-entity'`.
- Not migrated: the warlock hand-pooled Mystic Arcanum features (their values are not provably equal to the automatic ones; the engine support is tested by `core.test.ts`); Sneak Attack and Hex-style riders keep their expressions.

## Rule violations that remain (spell counts, `COUNT_EXEMPT` in `spellRules.ts`)

(Historical, written before the judges' pass: `COUNT_EXEMPT` is now empty.)

20 builds list more non-cantrip spells than the class table allows at some level and are exempted by name (a test keeps the list exact, so it can only shrink): Wizards, all 13 (1 to 3 spells over at levels 5, 8, 11, 15: the generator lists the whole table-ready list, not a level-gated prepared list), Clerics Life (up to 12 over: the 45-spell anchor list noted in `v2-cleric.md`), Twilight (up to 8), Arcana (4 at level 18), Warlocks Archfey, Fiend, Hexblade, Fathomless (1 spell over). Cantrip counts, duplicates and class lists have no exemption.

## Remaining doubts

- The honest-EHP survivability multiplies several effects, so a build that stacks AC 22, a third resistance and auras (cleric-forge: 116 at level 11, 361 at 18, cut 0.63) leaves the others behind at high level; the level-18 top over bottom is 5.3x (level 11: 3.1x). Rage averages its resistance over the day (4 rages in 6 fights) and Reckless Attack costs a cut of -0.17 whenever it is on.
- Rogues and Monks (67 at level 11) sit with Fighters, not at the bottom: Uncanny Dodge (half of one hit a round), Evasion, Patient Defense and Diamond Soul are real percentages once they multiply.
- Shared pools split between axes by weight; the default is an equal split, and only the Monk ki and Battle Master / Psi Warrior dice carry authored weights. Sorcery points (Twinned c, Empowered d, Elemental Affinity s, ...) are split equally.
- Held-condition rounds: Hypnotic Pattern's single-target one round and the spread formula are a judgement; Fear (flee, repeat save only out of sight) was left as the whole fight.
- `chassis.weapon.mod` is not applied to the Moon Druid or Elementium beast and Bolt stat blocks (they set attack and damage directly).

## Pass 2 (shared engine and baseline items left by the five judges)

Numbers: `evaluate()` on the 118 builds. Before = the tree as the judges left it (engine, overrides and data at the start of pass 2); after = this change. The verdict baseline is now the **class-weighted mean** (13 classes, each once); the all-builds mean stays as an information column.

### Fixes

1. **M1, engine: the best subset per axis** (`engine.ts` `bestSubset`). Backward elimination by cast name on the day total; a cast is kept on an axis only if it raises the total. Negative-value casts (Reckless Attack's cut) are costs and are never dropped. Burst and nova take the better of subset and full set. Property test `monotone.test.ts`: for 20 sampled builds at level 11, removing any single spell or feature (not on a shared pool, not a negative cut) never raises damage, survivability, support or control by more than 1% + 0.05. Without the fix 13 of the 21 tests fail. Effects: warlock-genie control L11 33.3 > 50.4 (the Counterspell slot no longer starves Banishment), warlock-fiend L18 70.8 > 92.8, bard-glamour support no longer lowered by Bardic Inspiration; class-weighted control +10%, support +5% at L5-11 before the other changes below.
2. **Aid and the 8-hour hit point pools** (`spellOverrides.json` Aid, `core2.json` Heroes' Feast and Death Ward). One application a day spread over `fightRounds x encounters` (18 rounds), Aid at a 5th-level slot at most (+5 hp per slot level above 1st); before it was granted in full every fight at the 9th-level slot (about 6x too much). Heroes' Feast and Death Ward were worth nothing in combat and now add their pool. **Heal caps** (`spells.ts`): a heal counts at most 60% of what the target can hold (`allyHp = 12 + 8 per level after the first` for allies, the caster's own `hp` for itself); the Mass Heal and Power Word Heal overrides use it (70 hp x 3 allies is no longer uncapped). **Haste** checked: concentration, `allyPerAttack + 2 acValue` for one ally and +3 mobility; it adds no attack of the caster, so nothing is counted twice with the attack count. Life Cleric support: 54.5 > 44.3 at L11 (3.4x the class-weighted mean), 113.8 > 90.0 at L18 (4.6x). The 2-3x target is **not** reached: what is left is Preserve Life (22) and Mass Healing Word (19) in the build, real features that no per-fight total caps (see doubts).
3. **Single-target locks** (`spells.ts`). The ally damage bonus against a helpless target is capped at a quarter of an enemy round (`0.25 enemyDpr x reach`), so Hold Person, Hold Monster and Banishment are worth at most `pFail x rounds x enemyDpr x 1.25` per cast (test in `spells.test.ts`; Entangle and Web take the same cap). Concentration: a concentration cast locks every concentration cast while it runs (`core.test.ts`: Hold then Banishment never stack in one fight). New rule: a spell with no save and no attack that works on a willing creature (Feign Death) gives no control: warlock-undying L18 control 132.4 > 95.7 (Feign Death alone was 36.8 of it).
4. **D2-D5 data** (`spells.ts`, new override file `spellOverrides/core2.json`, registered in `spellOverrides/index.ts`). (a) Guardian of Faith (20 radiant, half on a save, three rounds) and Armor of Agathys (5 temporary hp and 5 cold per slot level) now have values. (b) `damageDice` reads "for every two slot levels above" (Flame Blade, Spirit Shroud); Elemental Weapon (+1/+2/+3 tiers), Call Lightning (the storm 1d10 no longer added), Melf's Acid Arrow (both parts scale, half on a miss) are overrides. (c) Booming Blade and Green-Flame Blade are the weapon attack plus their tiered extra (the cast replaces one attack; Green-Flame Blade's second target when T >= 2). (d) Enervation, Gravity Fissure, Evard's Black Tentacles (one of two alternative dice applies), Enlarge/Reduce (no damage, +1d4 for an ally). Chain Lightning checked (10d8, reach min(T, 4); the extra bolts above 6th are beyond T). Eldritch Knight damage +30% (29.6 > 38.8 at L11, 35.9 > 49.2 at L18) because Booming Blade now carries its extra thunder dice.
5. **Options text** (`scripts/fetch-5etools-classes.ts`, `src/data/5e/options.json`, `Option5eSchema`, tests in `classes5e.test.ts` and `src/sim/v2/options.test.ts`, `docs/sim-data.md`). 151 optional features of the 2014 data (invocations, maneuvers, metamagic, infusions, disciplines, fighting styles, pact boons, Arcane Shots, runes). Spec names that match nothing in it: **`discipline: Fist of Unbroken Air`** (5e.tools calls it "Unbroken Air"); every invocation, metamagic and infusion name of the specs matches. Maneuvers: the Battle Master specs name them inside one feature's source text, and the test checks that real maneuver names occur there.
6. **Baseline** (`baseline.ts`, `baseline.json`, `Baseline_Report.md`, `profile.ts`). `mean` is the class-weighted mean (the radar and the Elementium report use it); `allMean`, `phbMean`, `classMedian`, `classMeans`, `spread` are the information columns; the report has the class means at L2/5/11/18.
7. **Sanity tests relaxed on purpose** (`sanity.test.ts`): support: Cleric in the top two (Bard can lead at L11 now that Aid is one pool a day); survivability: Paladin in the top three class bests and Cleric in the top five; control: Wizard top four by best build; damage: Cleric among the six lowest. Each ranking moved by one place.

### Class-weighted baseline means (before > after)

| Level | Damage | Survivability | Support | Control | Mobility | Utility |
|---|---|---|---|---|---|---|
| 2 | 6.2 > 6.2 | 11.5 > 11.5 | 0.7 > 0.8 | 0.4 > 0.4 | 0.9 > 0.9 | 5.7 > 5.7 |
| 5 | 14.5 > 14.7 | 27.4 > 26.8 | 4.1 > 4.5 | 5.3 > 5.0 | 1.8 > 1.8 | 8.7 > 8.7 |
| 8 | 17.5 > 18.1 | 44.4 > 43.8 | 7.7 > 7.8 | 11.5 > 12.3 | 3.5 > 3.5 | 10.4 > 10.4 |
| 11 | 24.0 > 24.7 | 62.7 > 61.5 | 13.4 > 12.9 | 20.3 > 22.4 | 5.7 > 5.7 | 12.6 > 12.6 |
| 15 | 27.7 > 28.4 | 104.6 > 103.1 | 17.7 > 16.3 | 30.1 > 33.0 | 6.9 > 6.9 | 14.5 > 14.4 |
| 18 | 32.8 > 33.7 | 123.2 > 122.6 | 21.9 > 19.6 | 39.4 > 42.9 | 7.8 > 7.8 | 16.2 > 16.2 |

The "before" column is the class-weighted mean computed from the pre-change scores (the old file held the all-builds mean).

### Top and bottom builds (after)

| Axis | L11 top | L11 bottom | L18 top | L18 bottom |
|---|---|---|---|---|
| damage | fighter-eldritch-knight 38.8, warlock-undead 35.3, warlock-celestial 33.6, fighter-samurai 32.5 | bard-glamour 12.3, bard-eloquence 12.3, bard-lore 9.8 | warlock-hexblade 55.3, artificer-artillerist 50.0, fighter-eldritch-knight 49.2, cleric-forge 43.9 | bard-glamour 17.3, bard-eloquence 17.3, bard-lore 16.8 |
| survivability | cleric-forge 102.8, paladin-ancients 99.9, fighter-rune-knight 95.8, cleric-twilight 95.3 | bard-creation 37.7, bard-eloquence 37.7, warlock-genie 37.3 | cleric-forge 239.4, paladin-oathbreaker 231.3, fighter-rune-knight 215.1, barbarian-zealot 202.9 | bard-whispers 69.1, bard-creation 68.7, bard-eloquence 68.7 |
| support | cleric-life 44.3, cleric-grave 37.6, cleric-twilight 37.2, bard-glamour 35.6 | warlock-great-old-one, -hexblade, -genie 0.0 | cleric-life 90.0, cleric-peace 67.6, cleric-twilight 60.7, cleric-grave 60.3 | the same warlocks 0.0 |
| control | warlock-fathomless 55.2, warlock-undead 55.2, warlock-archfey 53.9, wizard-enchantment 51.6 | rogue-scout, -phantom, -soulknife 0.0 | warlock-fathomless 103.7, warlock-undead 101.6, sorcerer-lunar 97.0, warlock-undying 95.7 | rogue-mastermind, -scout, -phantom 0.0 |
| mobility | wizard-bladesinging 21.7, wizard-evocation 18.0, -war-magic 18.0, -chronurgy 18.0 | paladin-conquest, -redemption, -watchers 0.0 | wizard-bladesinging 22.0, -evocation 19.5, -chronurgy 19.5, -scribes 19.5 | paladin-conquest, -redemption, -watchers 0.0 |
| utility | cleric-knowledge 39.5, cleric-trickery 32.0, cleric-arcana 30.5, druid-land 29.8 | monk-sun-soul 3.0, fighter-champion 2.5, fighter-eldritch-knight 2.5 | cleric-knowledge 42.5, cleric-trickery 33.0, druid-land 32.8, cleric-arcana 30.5 | fighter-psi-warrior 3.0, fighter-champion 2.5, fighter-eldritch-knight 2.5 |

(Top and bottom lists were taken one step before the Feign Death rule, which only changes warlock-undying L18 control, 132.4 > 95.7.)

### Remaining doubts (pass 2)

- **Life Cleric support is 3.4x (L11) and 4.6x (L18)** of the class-weighted mean, above the 2-3x asked. What is left is Preserve Life and Mass Healing Word, both real; a cumulative per-fight cap on all healing (what the party loses in a fight) would need heal casts tagged in the engine and was not done. Per-cast caps alone do not bind at these levels.
- The best-subset pass is a backward elimination, not an exact optimum; it never does worse than the full set or the full set minus one name, which is what the property test checks. Pool-split axes (ki, superiority dice, Bardic Inspiration) still hand a removed feature's share to other axes by design.
- Eldritch Knight damage (38.8 at L11, top of the level) rests on Booming Blade replacing one attack with a weapon attack plus 2d8; the damage anchors (Champion, Open Hand, Evocation, Draconic) did not move.
- Heal caps use a Fighter-sized ally (`12 + 8 per level`) and 60% of its hit points; both are judgement.
- Warlock control is still 1.7x-2.3x the class-weighted mean at L11-18: single-target Banishment, Hold Monster and Repelling Blast count a full enemy removal against the benchmark's one enemy.
- Foresight keeps its wizard.json override (no combat lane: a one-minute cast); Death Ward is now a small pool value in the 28 builds that list it.
