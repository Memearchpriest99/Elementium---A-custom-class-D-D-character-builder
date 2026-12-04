# Writing a build spec (one page)

One build per subclass, in `src/sim/v2/builds/<class>.json` (an array; one file per class). The contract is `docs/sim-v2.md`; the schema is `spec.ts`. Check with `pnpm vitest run src/sim/v2/spec.test.ts` (every build passes `assertBuild`: unknown variable, function, spell name, wrong spell level, missing pool all fail with the build and the place) and look at the numbers with `evaluate(build, {level})` (`scores`, `damage`, `survival`, `mobility`, `utility`). Then `pnpm sim:baseline` refreshes the report. Never edit `docs/reports/*` by hand.

## Rules of thumb
- Optimise for the subclass's **identity**, not the maximum: standard array (main ability 16, +2 at 4 and 8, no feats), the obvious fighting style, the spells a table-ready player prepares. Background (two skills, two tools or languages) is the same for everyone: do not count it.
- Put **every number's source** in the feature's `source` string (class table or feature text, with the level).
- Build the chassis first (HP, AC, attacks, weapon, spell list), then add one feature per subclass or class feature that moves an axis. Skip features worth nothing on the six axes.
- Units: damage, survivability, support, control are **damage-equivalent per round of effect** (expected values, benchmark enemy at CR about the level, party of three Fighter-damage allies, six fights of three rounds, two short rests). Mobility and utility are **points**.
- A lasting effect must be `conc: true` or have a pool, or the engine recasts it every round. `rounds` = rounds of a three-round fight the effect is worth (3 for "lasts the fight", 1 for instant).
- Fix a missing number in the spec, not in the code. If a spell is valued wrongly, add an entry to `spellOverrides.json` with a `note` (a new override file goes into `spellOverrides/index.ts`; two files may not give one spell different values).
- **Spell lists obey the class table** (`assertBuild`): the castable non-cantrip spells at each scored level number at most the prepared or known count (free subclass spells excluded), cantrips listed are at least the cantrips known, no spell twice, every spell on the class or subclass list. Gate a list with `from` / `until` (`gate` in `scripts/sim-builds-lib.mjs`).
- **Survivability** is effective hit points (docs/sim-v2.md): write a share of all damage removed (resistance, an AC bonus, disadvantage on attackers, a save bonus) as `cut`, a fraction per round of effect (`"cut": "0.5 * 0.9"` for Rage, `"2 * acCut"` for +2 AC); write damage prevented or restored in absolute amounts (Uncanny Dodge, Second Wind, temporary hit points) as `per.survivability`.
- **A pool shared by several plays** is split between the axes by the engine: do not weight the per-axis values by hand (no 0.6 or 0.7). One feature that spans several axes as one *choice* of use (a superiority die) declares `poolShare: { damage: 3, control: 1, support: 1, survivability: 1 }`; features of one pool that are one use for several axes share a `play` name; a pool with one feature and no `poolShare` serves all its axes at once (Rage).
- **Riders on an action type**: `needs: "attack"` (Divine Strike, War Priest, Eldritch Strike, Improved Divine Smite) applies only on rounds where the action was the weapon Attack; `"spell"` on spell rounds; `"bonus-free"` when the bonus action is unspent.
- **Weapon and DC modifiers**: `chassis.weapon.mod` (the weapon's ability when it is not the main one: Dex 14 bard, Str cleric) and `chassis.castMod` (the DC modifier of a non-caster or the spell modifier: Wisdom monk, Dex-DC rogue). Do not use negative `atk` and `flat` offsets.
- **Spells**: `"0x"` lists free subclass cantrips (not counted against the cantrips known); a pact build may list `"6"`-`"9"` (Mystic Arcanum, a long-rest use each from Warlock level 11, 13, 15, 17); a rider with `riderPer: "roll"` adds to every damage roll of the spell (Agonizing Blast), default `"cast"` once per casting.

## Schema (all keys strict; defaults in brackets)
```
{ id: "fighter-champion", class, subclass, source: "PHB", note,
  chassis: { hitDie: 6|8|10|12, mainAbility, ac: Prog, saves: [abilities], speed: Prog [30],
             attacks?: Prog, weapon?: { die: Prog, mod?: Prog, flat?: Prog, atk?: Prog, critMin?: Prog }, hpPerLevel?: Prog, castMod?: Prog },
  resources: { casting?: { class, progression: full|half|third|pact|artificer, ability, cantrips?: Prog,
                           recovery?: "ceil(level / 2)", quicken?: level, maximize?: { from, maxSlot } },
               pools: [{ id, per: encounter|short|long, n: "expr", from? }] },
  spells: { "0": [cantrips, in priority order], "1": [...], ... "9": [...] },   // a name, or { name, from?, until? }
  features: [{ name, from [1], until?, lane: action|bonus|reaction|extra|free [free], cost?, pool?, slot?, conc?,
               rounds [1], laneRounds?, maxPerFight?, poolShare?: { damage?, survivability?, support?, control? }, play?, needs?: attack|spell|bonus-free,
               cut?: "expr", per: { damage?, survivability?, support?, control?, mobility?, utility? }, source }],
  riders: [{ name, from, until?, to: damage|heal [damage], riderPer: roll|cast [cast], school?, damageType?: [..], cantrip?, add: "expr", source }] }
```
`Prog` is a number or a step function `[{ "from": 1, "value": 1 }, { "from": 5, "value": 2 }]`. A spell is castable once the build has a slot of its level; cantrips: the first N listed, N from the class table. The spell key must be the spell's level. Lanes: `action`/`bonus`/`reaction` are contested (one per round each), `extra` is a second Action (Action Surge), `free` always applies (riders, Rage damage, passive AC features). A feature may feed several axes at once. `pool` + `cost` spends a resource from `resources.pools`; `slot` spends a slot of at least that level and `slotLevel` is the level paid.

## Variables (full table in `docs/sim-v2.md`)
Character `level prof mod castMod conMod dc atk hp selfAc speed cantrips maxSlot slotLevel`; target `pFail tgtAc tgtSave T spHit spCrit`; enemies `enemyDpr enemyTotal enemyHit enemyAtk enemyDc enemyHp enemyAttacks incoming hitsTaken acValue`; party `allies allyDpr allyAttacks allyHit allyPerAttack advGain`; weapon `attacks weaponDie weaponFlat hit crit hitAdv critAdv strike strikeAdv action`; day `fightRounds dayRounds encounters windows`; rubric constants `skill expertise tool language ritual utilCantrip utilSpell explore social craft fly60 ignore teleport30`. Functions `min max floor ceil round abs clamp if(c,a,b)`; a comparison is 1 or 0.

## Example 1: a martial subclass (Fighter, Champion), trimmed
```json
{ "id": "fighter-champion", "class": "Fighter", "subclass": "Champion", "source": "PHB", "note": "GWF greatsword, no feats",
  "chassis": { "hitDie": 10, "mainAbility": "str", "ac": [{ "from": 1, "value": 16 }, { "from": 5, "value": 18 }], "saves": ["str", "con"],
    "attacks": [{ "from": 1, "value": 1 }, { "from": 5, "value": 2 }, { "from": 11, "value": 3 }],
    "weapon": { "die": 7.333, "critMin": [{ "from": 1, "value": 20 }, { "from": 3, "value": 19 }, { "from": 15, "value": 18 }] } },
  "resources": { "pools": [{ "id": "action-surge", "per": "short", "n": "if(level >= 17, 2, 1)", "from": 2 }] },
  "features": [
    { "name": "Action Surge", "from": 2, "lane": "extra", "pool": "action-surge", "maxPerFight": 1,
      "per": { "damage": "action" }, "source": "Fighter 2: one more action, 1 use (2 at 17), short rest" },
    { "name": "Remarkable Athlete", "from": 7, "per": { "mobility": "1", "utility": "0.5" }, "source": "Champion 7" } ] }
```
The Attack action is generated from `attacks` and `weapon` (a free `action` cast worth `attacks x strike`); crits use `critMin`. A bonus-damage rider (Sneak Attack, Rage, Hunter's Mark-like) is a `free` or `bonus` feature with `damage: "attacks * hit * 2"` and so on. Rage with a pool (4 a day) over six fights is covered by the pool arithmetic, not by hand.

## Example 2: a caster subclass (Wizard, Evocation), trimmed
```json
{ "id": "wizard-evocation", "class": "Wizard", "subclass": "School of Evocation", "source": "PHB",
  "chassis": { "hitDie": 6, "mainAbility": "int", "ac": 12, "saves": ["int", "wis"] },
  "resources": { "casting": { "class": "Wizard", "progression": "full", "ability": "int",
                              "recovery": "ceil(level / 2)", "maximize": { "from": 14, "maxSlot": 5 } } },
  "spells": { "0": ["Fire Bolt", "Mage Hand", "Ray of Frost", "Light", "Prestidigitation"], "1": ["Magic Missile", "Shield", "Mage Armor"], "2": ["Scorching Ray", "Misty Step"],
              "3": ["Fireball", "Counterspell"], "4": ["Ice Storm"], "5": ["Cone of Cold"] },
  "features": [{ "name": "Skills and rituals", "per": { "utility": "2 * skill + ritual" }, "source": "Wizard 1" }],
  "riders": [{ "name": "Empowered Evocation", "from": 10, "school": "Evocation", "add": "castMod", "source": "Evocation 10" }] }
```
Spells are valued from the spell data (see `docs/sim-v2.md`); a feature that changes spells is a **rider** (`to: "damage"` adds to one damage roll, filtered by `school`, `damageType`, `cantrip`; `to: "heal"` adds to healing, e.g. Disciple of Life `"2 + slotLevel"`). List the damage spells the build really casts: only spells in the list count.

## Example 3: a half-caster (Paladin, Oath of Devotion), trimmed
```json
{ "id": "paladin-devotion", "class": "Paladin", "subclass": "Oath of Devotion", "source": "PHB",
  "chassis": { "hitDie": 10, "mainAbility": "str", "ac": [{ "from": 1, "value": 20 }, { "from": 5, "value": 21 }], "saves": ["wis", "cha"],
    "attacks": [{ "from": 1, "value": 1 }, { "from": 5, "value": 2 }],
    "weapon": { "die": 4.5, "flat": 2, "atk": 0 } },
  "resources": { "casting": { "class": "Paladin", "progression": "half", "ability": "cha" },
                 "pools": [{ "id": "lay-on-hands", "per": "long", "n": "6", "from": 1 }] },
  "spells": { "1": ["Bless", "Shield of Faith", "Cure Wounds"], "2": ["Aid", "Lesser Restoration"], "3": ["Revivify"] },
  "features": [
    { "name": "Divine Smite", "from": 2, "lane": "free", "slot": 1, "per": { "damage": "hit * (2 + slotLevel) * 4.5 + crit * (2 + slotLevel) * 4.5" },
      "source": "Paladin 2: expend a slot after a hit, 2d8 radiant + 1d8 per slot level above 1st" },
    { "name": "Lay on Hands", "lane": "action", "pool": "lay-on-hands", "per": { "support": "5 * level / 6 * 0.8", "survivability": "5 * level / 6 * 0.8" },
      "source": "Paladin 1: pool of 5 x level hit points, a sixth a fight" } ] }
```
`castMod` is 2 for a half-caster whose casting ability is not its main ability (the Paladin's Charisma 14), so spell DC and spell attack use it; weapon numbers use `mod`. Slots come from the class table of the progression (full, half, artificer: the snapshot tables; third and pact: the standard tables). Pact magic slots come back on every short rest.

## Rubric tables (mobility and utility are points)
| Mobility | Points |
|---|---|
| +10 ft of effective speed per round (speed bonus, Dash as a bonus action, climb or swim counted by how often it is used) | 1 |
| Fly speed 60 ft | 6 (`fly60`) |
| Teleport N ft per use x uses per fight | N / 10 (`teleport30` = 3), cap 120 ft |
| Ignore difficult terrain / opportunity attacks | 1 each (`ignore`) |
| Moving allies | half of the above |
| Chassis speed above 30 | (speed - 30) / 10, automatic |

| Utility | Points |
|---|---|
| Skill proficiency | 1 (`skill`); expertise +1 (`expertise`) |
| Tool proficiency | 0.5 (`tool`); language 0.25 (`language`) |
| Ritual casting | 3 (`ritual`) |
| Utility cantrip known | 0.5 each (automatic from the cantrip list) |
| Utility spell known | automatic: 1 for a non-combat spell (+0.5 ritual, +1 information, +1 social, +0.5 objects, max 3), capped by slots; rituals uncapped |
| Exploration feature (darkvision, senses, stealth, detection, travel) | 1-3 (`explore`) |
| Social or knowledge feature | 1-3 (`social`) |
| Crafting, companion | 1-3 (`craft`) |

Write them as `"utility": "2 * skill + ritual + 0.5 * cantrips"`; `cantrips` is the number of cantrips known at that level. Spell-derived mobility and utility are added automatically; do not repeat them in features.

## Common mistakes
- Counting damage twice: the Attack action is generated, so a feature must only add the **extra** (a rider, a bonus-action strike, Action Surge).
- A spell listed under the wrong level key (the check tells you) or a spell the build could not cast yet (it is skipped until a slot of that level exists).
- Using `conc` on something that is not concentration, or forgetting it on a lasting buff (it stacks).
- Valuing a resistance or an AC bonus as damage prevented: it is a `cut` (it multiplies with armor class and hit points); only bounded prevention (a reaction on one hit, healing, temporary hit points) is `per.survivability`.
- Re-running a generator and forgetting `node scripts/sim-builds-core-migrate.mjs` (a test fails: the JSON is not migrated).
- Expecting the Elementium app to read these: it reads `src/data/baseline.json` only.
