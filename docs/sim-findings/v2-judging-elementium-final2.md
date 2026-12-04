# Final fidelity judge 2 of the Elementium six-axis model (text vs model, after rounds D, E1, E2, E3, F)

Scope: every old -> new bullet of `docs/class-design.md` Rounds D (Fire and Earth, Metal and Water, Wood and Air), E1, E2, E3 and F that touches the model (about 130 items), plus all 16 Master sub-elements (Signature, Twist x3, Deepening, Body, Apex and every Imprint line, not only the 20 modelled), all 24 Weaver cards, the Deepening and Binding lines, the Spirit text as it stands now, and all 194 tree nodes read one by one (so far more than 40 unchanged ones). Only `src/sim/v2/elementium/*` and `nodeAxes.json` were edited. No design text, data JSON, docx or other doc was changed. Method: text quoted from `masterCalling.json`, `weaverCalling.json`, `spiritCalling.json`, `elementium.json`, `abilities.json`; model read in `master.ts`, `weaver.ts`, `spirit.ts`, `base.ts`, `nodeAxes.json`.

## Before / after (`pnpm sim:elementium`, 36 builds x 6 levels = 216 rows)

Full rows (all six axes 0.80-1.20) and cells in band (damage / survivability / support / control / mobility / utility):

| Group | Rows before | Rows after | Cells before | Cells after |
|---|---|---|---|---|
| Master (120 rows) | 100 | 83 | 116 / 116 / 106 / 104 / 120 / 120 | 116 / 116 / 103 / 92 / 119 / 120 |
| Weaver (72 rows) | 65 | 55 | 72 / 71 / 67 / 72 / 68 / 72 | 72 / 71 / 66 / 62 / 67 / 72 |
| Spirit (24 rows) | 23 | 23 | 24 / 23 / 24 / 24 / 24 / 24 | 24 / 23 / 24 / 24 / 24 / 24 |
| All (216 rows) | 188 | 161 | 212 / 210 / 197 / 200 / 212 / 216 | 212 / 210 / 193 / 178 / 210 / 216 |

So 27 of the 188 "in band" rows (14 percent), 22 control cells, 4 support cells and 2 mobility cells of the Round F headline were model drift (the model priced things below or beside what the text says, mostly speed 0, -2 penalties, ally moves and control that the text does not give). Damage, survivability and utility cells did not move. The Round F headline was reproduced exactly at the start (188; 100 / 65 / 23).

Ablation of the two single largest changes, rows after: without the Rime repricing 164 (Masters 86), without the Water bolt 0.06 165 (Weavers 57). The remaining ~20 rows are many small corrections (none above 4 rows alone). The four "Water" L2 control cells that fail now (Ice, Blood, Water+Wood, Water+Air at 1.63-1.75) are the L2 control baseline of 0.4: any bolt effect above the 0.04 default flips them; see "Not changed" 1.

## Findings (item | text | model before | verdict | fix)

Areas: M Master, N node, W Weaver, S Spirit. Directions: over (model values more than the text), under, extra (an effect the text does not give), missing.

### Master Calling (24)

| # | Item | Text | Model before | Verdict | Fix |
|---|---|---|---|---|---|
| M1 | Endless Armory (Blade apex) | "When you use Blade Swarm, one ally ... gains 4 temporary hit points"; the swarm "stays until you dismiss it" | support 4 x 0.75 / 3 every round from L15 | extra (the swarm is not used again, same reasoning that dropped the Cleaver temporary hit points at L15) | removed from Endless Armory |
| M2 | Sandstorm | "temporary hit points equal to twice your proficiency bonus" | `2 * prof / 3` (1.0 a point) | over against the self gift rate 0.8 (Ash, Scales, Bulwark) | `$EFF * 2 * prof / 3` |
| M3 | Cleaver body | "you gain temporary hit points equal to your proficiency bonus" | `prof / 3` | over (same) | `$EFF * prof / 3` |
| M4 | Bear trait | "When you summon it, you gain temporary hit points equal to your Elementium level" | `level / 3` | over (same) | `$EFF * level / 3` |
| M5 | Ash Twist, Bolt | "-2 penalty to the next attack roll" | control `0.05 * $DPH` | under: the node convention is 0.05 per point (Rattling Bolt `0.1 * $DPH`, Crippling Strike -1 = 0.05) | `0.1 * $DPH` |
| M6 | Ash Twist, Ward | "the attacker is dusted" (-2) | control and survivability `0.05 * $DPH` | under (same) | `0.1 * $DPH` both |
| M7 | Warding Circle trait | "attack roll made by a branded creature against an ally within 10 feet takes a -2 penalty" | survivability `0.0125 * $DISYOU` plus support `0.03 * $DISYOU` | extra survivability (allies only, audit #4 rule) and under support (0.007 of a hit, a -2 is 0.1 of one) | support `0.04 * $DPH` (0.1 x about 0.4 of the attacks), no survivability |
| M8 | Bulwark trait | "disadvantage on attack rolls against creatures other than you" | survivability and support `0.15 * $DISYOU` | extra survivability | support only |
| M9 | Rime (Ice Signature) | "A creature holding its maximum is Frozen: its speed is 0 until the end of its next turn"; Deepening adds the disadvantage on its next attack roll | control `0.55 (0.75 from L7) * cov * $ONE / 3` = 0.1 of an enemy round before L7 | under: speed 0 is 0.2 of an enemy round everywhere else (Iron Bands, Sinkhole, Boom, Fold, Seed of Ruin), and the old 0.75 was the disadvantage alone | `(0.2 * enemyDpr [+ $ONE from L7]) * cov / 3`. Ice control 0.88-1.2 -> 1.5-1.8 (Ice has one modelled build) |
| M10 | Mass Twist (Gravitation), Bolt | "speed 0 until the start of your next turn" | `0.1 * enemyDpr * hit` | under | 0.2 |
| M11 | Clot (Blood) | "its speed is 0 until the end of its next turn" | `pFail * enemyDpr * 0.3` | over | 0.2 |
| M12 | Sentinel Ground (Warden) | "speed becomes 0 until the end of its turn" | `$P1 * 0.15 * enemyDpr` | under | 0.2 |
| M13 | Prism Skin (Glass Deepening) | "the creature's speed is reduced to 0 instead of halved" | 0.15 (E2: "at 0.2 Glass L18 control reads 1.3") | under; Pocket Space (same words, Space) was priced 0.2 | 0.2 (Glass Mirror control L15 1.24, L18 1.28) |
| M14 | Bear apex | "Your beast's hit can grapple the target ... once per short rest" | `hit * pFail * 0.12 * enemyDpr` for two rounds | under (a grapple is speed 0) | 0.2 |
| M15 | Through the Blood, Bolt | "it cannot move more than 10 feet from where it was hit" | `hit * enemyDpr * 0.2` (speed 0 price) | over: a 10-foot tether is about -20 feet of speed, 0.1 (Iron Tether) | 0.1 |
| M16 | Wyrmling Wings | "a flying speed equal to half your speed, and you can hover", once per short rest | mobility 1 (halved to 0.5 by the use pool) for about 20 feet of flight | under: fly counts 1 per 10 feet (Windrunner Fire fly 20 = 1.5 at half) | 2 (1.0 after the short-rest halving). Dragon red L8 mobility 1.31 |
| M17 | Crimson Strings, Signature | moves a willing ally 20 feet | support `MOVE * 0.5` | under (an ally move is `MOVE` per 10 ft) | `MOVE` (20 ft, halved for the either-or target) |
| M18 | Rolling Tide, Strings on an ally | moves the ally 15 feet | `MOVE` (10 ft) | under | `1.5 * MOVE` |
| M19 | Through the Blood, Ward | "move one ally ... up to 15 feet without provoking opportunity attacks" | `MOVE` | under (Evasive Ward 10 ft = `MOVE`; the Weaver cards are linear in feet) | `1.5 * MOVE` |
| M20 | Crimson Tide body | second Strings use on a willing ally | `0.5 * MOVE` | under (same as M17) | `MOVE` |
| M21 | Chakram trait | "Once per turn, when a blade hits ... it ricochets to a second creature" | `0.5 * count * hit * die` (one ricochet per blade) | over for 2+ blades | `0.5 * hit * die` (x2 from the Apex) |
| M22 | Collapse trait | "The first time each combat a marked creature takes the crushing damage, it takes it twice" | `dmg * 2 / 3` | over (one extra instance a combat = a third a round) | `dmg / 3` |
| M23 | Rift body | "You have advantage on initiative rolls" | not valued | missing (Needle's "+PB to initiative" is 0.3) | util 0.3 |

### Tree nodes (24)

| # | Item | Text | Model before | Verdict | Fix |
|---|---|---|---|---|---|
| N1 | Deflecting Ward | "the attacker has disadvantage on its next attack roll against you" | `$HOY * $ONE * 0.5` | under: Study Ward ("against you ... next attack roll") is `$HOY * $ONE` | `$HOY * $ONE` |
| N2 | Swift Allies | an ally moves 10 feet | `0.07 * $DPA` | under (Evasive Ward 10 ft = `0.12 * $DPA`) | 0.12 |
| N3 | Gale Ward | the protected ally moves 5 feet | `0.07 * $DPA` | over (5 ft = 0.06) | 0.06 |
| N4 | Guiding Bolt | "halves that creature's speed" | 0.12 | over (halved = 0.1 in nine E2 lines) | 0.1 |
| N5 | Strangling Thorns | "speed halved" | `0.12 * P3` | over | `0.1 * P3` |
| N6 | Mag-Lock Bolts | "speed reduced by 10 feet" | 0.05 | under (Hit and Run, Selective Blast: 0.06) | 0.06 |
| N7 | Seed of Ruin | "speed reduced to 0 until the end of its next turn" | 0.15 | under | 0.2 |
| N8 | Overgrowth | same | 0.15 | under | 0.2 |
| N9 | Snare, Earth | "its speed is 0 and it cannot be moved" until the end of your next turn | 0.3 | over (Sinkhole, same duration, is 0.2) | 0.2 |
| N10 | Constrict, Earth | speed 0 for 1 minute with a save each turn | 0.3, no repeat factor | over (every other variant that lasts a minute carries x 0.8) | `0.2 * 0.8` |
| N11 | Constrict, Metal | speed halved for 1 minute | 0.1, no repeat factor | over (same) | `0.1 * 0.8` |
| N12 | Deep Freeze Bolts | "restrained by ice until the end of its next turn" | `$BLINDED` (the higher macro) | over (Maelstrom, Petrifying use `$RESTRAINED`) | `$RESTRAINED` |
| N13-N15 (3 nodes) | Mend, Fire / Light / Water variants | ends frightened on itself / ends blinded or deafened / ends one restraining or slowing effect | control `0.05 * enemyDpr` | extra (an ally condition end is support; Cleansing Ward "ends frightened" is `0.01 * enemyDpr`) | support 0.01 / 0.02 / 0.02 x `enemyDpr`, no control |
| N16 | Mend, Air variant | "stand up from prone without spending movement and moves 10 feet without provoking opportunity attacks" | control `0.05 * enemyDpr` | extra control, ally move is support | support `0.12 * $DPA` |
| N17 (3 nodes) | Mend Earth, Rally Earth, Banner of Stone | temporary hit points equal to proficiency (twice at the Banner) | `prof * 0.6` | under: the ally gift rate is 0.75 (Plasma, Arcana, Fold, Gravity, Blade, Volley) | 0.75 |
| N18 | Lash, Water | "disadvantage on Dexterity saving throws until the end of its next turn" | `0.1 * hit * $ONE` (about 0.02 of an enemy round) | under (one save type 0.05, the E3 ladder) | `0.05 * hit * enemyDpr` |
| N19 | Lash, Air | "deafened ... and you can move up to 10 feet without provoking opportunity attacks" | control `0.05 * hit * enemyDpr` (deafened has no combat value) | extra control, missing the move | mobility `hit` (1 point a 10 ft move) |
| N20 | Radiant Body | teleport 15 feet each round in Body | 1.5 (a third of 4.5) | under: Body-only mobility is counted at half (Stormborne 0.5 of 1, Tremor and Riptide 1.5 of 3) | 2.25 |
| N21 | Umbral Body | through creatures and objects in Body | 1 | over (Body only, half) | 0.5 |
| N22 | Water bolt additional effect (base, Weaver pure Water) | "speed is reduced by 10 ft until the start of its next turn" | 0.04 for every element | under (-10 ft = 0.06 on the ladder, Wood's -5 ft is the 0.04) | Water 0.06 |

### Weaver cards and Deepening (11)

| # | Item | Text | Model before | Verdict | Fix |
|---|---|---|---|---|---|
| W1 | Acoustics Bolt | "you and each ally within 10 feet have advantage on the next Wisdom saving throw" | control `0.05 * $E` | extra control, support missing (Charcoal's advantage on a save was corrected to support 0.04 in E3) | support `0.04 * $E` |
| W2 | Mud Twist, Bolt | "speed is halved and it has disadvantage on Strength checks and Strength saving throws" | `0.09 * $E` | under (below the halving alone, 0.1) | 0.13 |
| W3 | Mud Twist, Blast | "disadvantage on attack rolls and their speed is halved" | `$DIS * 0.75` only | missing the halving | `+ 0.1 * $E` |
| W4 | Mist Twist, Bolt | "move through the spaces of other creatures" | survivability and control each `0.04 * $E` | extra (moving through spaces is neither; one line kept) | control removed |
| W5 | Mist Twist, Ward | "the attacker has disadvantage on all attack rolls against you" | survivability and control `0.5 * $DISYOU` | extra control (against you: survivability only, audit #4) | control removed |
| W6 | Friction Bolt | "cannot move more than 20 feet on its turn" | control `0.02 * $E` | under (about -10 ft = 0.06) | 0.06 |
| W7 | Sap Twist, Bolt | sealed: heals PB, no poison, ends bleeding | control `0.08 * $E` plus support | extra control | control removed |
| W8 | Sap Twist, Blast | "speed reduced to 0 and disadvantage on Dexterity saving throws" (an action ends the speed loss) | 0.35 | over (0.2 + 0.05; Control's slide + speed 0 is 0.25) | 0.25 |
| W9 | Smoke Bolt | "take the Hide action as part of the Action" | survivability and control `0.3 * $DISYOU` | extra control | control removed |
| W10 | Plated (Metal def) | "+1 bonus to AC until your next turn" | `0.05 * 0.5 * enemyTotal` every use (about 1.7x Blade Ward) | over | `$HOY * acValue * 0.6` (Blade Ward) |
| W11 | Ebb and Flow (Water def) | "you regain hit points equal to half PB" | survivability and support | extra support (you only) | survivability only |

### Spirit (3)

| # | Item | Text | Model before | Verdict | Fix |
|---|---|---|---|---|---|
| S1 | Lightning (Light dip) | "cannot take reactions until your next turn. L10: its speed is also halved" | damage only | missing | control `$P1 * 0.05 (0.15 from L10) * enemyDpr` |
| S2 | Chains (Dark dip) | "its speed is 0 until the start of your next turn and it has disadvantage on attack rolls" | only the disadvantage beyond the Aspect | missing speed 0 | `+ pFail * 0.2 * enemyDpr` (x2 creatures from L15) |
| S3 | Taste of Wood | "speed 0 and disadvantage on Strength and Dexterity saving throws" | 0.2 | under (0.2 + 0.06) | 0.26 |

### Counts

Items above: Master 23 (M1-M23), tree nodes 24 (N1-N22, with N13-N15 and N17 counting three nodes each), Weaver 11, Spirit 3, base class 0 (the Water bolt effect, N22, lives in the base chassis file but is a per-element number and is counted under nodes). Total 61 items, 62 direction counts (M7 is two-sided). By direction: under 27, over 17, extra 13, missing 5.

In words: the model was too low on speed 0 (priced 0.1-0.15 against 0.2), on -2 penalties and on ally moves, and too high on control that the text does not give (ally buffs and "against you" effects priced as control) and on self temporary hit points at 1.0. Round attribution was not counted exactly: the Round D, E2 and E3 items are the speed, -2, ally-move and Weaver control lines; M1, M2-M4, M21-M23 and most N-items on Mend, Lash, Snare, Constrict predate the rounds.

## Conventions table (effect | price | where used) and outliers

| Effect | Price (enemy rounds, or as noted) | Places | Outliers (fixed above unless noted) |
|---|---|---|---|
| speed -5 ft | 0.04 | Wood bolt, Roots was 0.08 for 15 ft | none |
| speed -10 ft | 0.06 | Hit and Run, Selective Blast, Water bolt effect, Friction (cap 20) | Mag-Lock 0.05, Gravity Mark 0.04 (conditional, kept), Water bolt 0.04, Friction 0.02 |
| speed -15 ft | 0.08 | Roots | none |
| speed -20 ft | 0.1 | Iron Tether | Tether (Blood) was 0.2 |
| speed halved | 0.1 | Plasma, Arcana, Ash, Glass, Sand, Space, Gravity (Bolt), Mud, Dune Walker, Iron Bands | Guiding Bolt 0.12, Strangling Thorns 0.12 |
| speed 0 for a round | 0.2 | Sinkhole, Boom, Fold (Pocket Space), Chains, Taste of Wood, Prism Skin | Mass 0.1, Clot 0.3, Sentinel 0.15, Seed of Ruin 0.15, Overgrowth 0.15, Prism 0.15, Snare Earth 0.3, grapple 0.12, Rime (Frozen) none |
| -N penalty to an attack roll | 0.05 N x `$DPH` | Rattling Bolt, Crippling Strike, Ash Twist | Ash 0.05 for -2, Warding Circle 0.007 |
| disadvantage on the next save, one type | 0.05 x enemy round | Sap, Explosion, Time, Rooted Twist | Lash Water 0.02, Exposed Weakness 0.02 + damage (a different scope: only against your Blast, kept) |
| disadvantage on the next attack roll against you | `$HOY * $ONE` | Study Ward, Sleight Ward | Deflecting Ward 0.5 |
| ally moves 10 ft without opportunity attacks | `0.12 * $DPA` (linear in feet) | Evasive Ward, E3 Bolts, Swift Allies | Swift Allies 0.07, Gale 0.07 for 5 ft, Blood 15/20 ft at 10 ft price |
| ally temporary hit points | 0.75 a point per use | Plasma, Arcana, Ash, Dragon, Gravity, Fold, Blade, Blood, Volley | Earth Mend, Rally, Banner of Stone 0.6 |
| self temporary hit points | 0.8 ($EFF) | Ash, Scales, Bulwark body, now Sandstorm, Cleaver, Bear | base Elemental Body, Resilient Frame, Alloy Surge, Shadowed Blast and Earth Bastion stay at 1.0 (chassis) |
| a use per short / long rest | x 0.5 / x 1/6 (engine) | Slipstream, Stormstep, Wings, Quake, Seismic | Wings priced 1 for about 20 ft (now 2) |
| Body-only static mobility | half | Stormborne, Tremor Body, Riptide | Radiant Body (a third), Umbral Body (full) |
| condition that lasts a minute with a repeat save | x 0.8 | Constrict Fire, Light, Water, Wood, Dark | Metal, Earth |
| restrained | `$RESTRAINED` | Maelstrom, Petrifying, Constrict Wood | Deep Freeze Bolts used `$BLINDED` |
| speed -30 ft (a creature of speed 30 loses all of it) | 0.14 (the -5 ft ladder 0.04, +0.004 a foot; speed 0 for a round stays 0.2) | Prism Skin (Round G; Shard Skin from the Deepening) | none |
| disadvantage on the first attack roll each time a creature becomes Frozen | `$ONE` a third of the rounds (about one Freeze in three rounds), times the coverage | Deep Winter (Round G) | was `$ONE` every round |
| -1 penalty to the next attack roll (a bolt effect or a Twist) | 0.05 x `$DPH` | Air bolt from level 5, Ash Twist, Crippling Strike, Rattling Bolt (Round G) | none |
| ally +1 bonus to its first attack roll against a marked creature | `allies x allyPerAttack x (1 / 20 / allyHit)` (the Unbalancing Bolt convention) | Resonance (Round G) | none |
| enemy move of 5 ft once per combat (Reaction) | 0.04 x `enemyDpr` a third of the rounds | Blood apex (Round G), Marionette apex | was priced as an ally move |
| fly a quarter of your speed, once per short rest | mobility 1 before the short-rest halving (fly 10-17 ft, 1 a ten feet) | Wyrmling Wings (Round G; half was 2) | none |
| a bolt effect that halves the speed, level-gated | 0.1 x `enemyDpr` per bolt that hits | Wood bolt at levels 5-10, Sap Bolt (Round G) | none |

## Re-sampled unchanged items (no mismatch found)

Bolt, Blast, Ward, Redirect, Resistance, One with the Element, Stride (`strideSpeed`, Air main), Hardy (`ceil(2 x level x hpPerLevel / 3)`), Body, Bend lists (Weaver first three lines), chi arithmetic, Revitalizing Rest (three fifths = +0.1 of maximum). Masters, all 16 Signatures and Twists at L3 (L5 rows carry them), Deepening, Body and Apex lines: Heartwood Beast (hit points, once-per-turn trigger, no second effect), Rootsight, Study (Bolt, Blast, Ward), Archivist, Seer die (1d6, best of two, 1d10 best of two = 7.1), Warden, Blade Swarm, Whirling Guard, Aegis, Needle, Cleaver (three blades only at L18, so the halving and apex ally attack exist at L18 only), Vanguard's Cry, Lead from the Front (Bolt, Blast, Ward), Marshal, Dread, Spearhead, Glacier, Blizzard, Icicle, Snowfall, Puppeteer, Surge, Overcharge (dice, backlash 1/4 then 1/8, PB - 1 uses), Plasma Twists, Ashfall (8 temporary hit points, cap two creatures, three at L18), Cinder, Smoke, Arcane Brand, Dragon's Breath (dice, recharge, DC -1 / equal / +5), Scales Twists, Sandstorm, Dune Walker, Dust Devil, Shard Skin, Fold (damage, speed halved / 0, ally temporary hit points, self teleport counts against movement 0.15), Haven, Gravity Mark (half Strength, 6 temporary hit points), Resonance, Perfect Pitch, Crescendo, Boom, Echo, Shatter, Wake, Mirage (two, three, first two attack rolls), Gambit, Mimic, Whisper, Veil. Weaver: Magnetism, Shielding (target's disadvantage 0.12), Roots, Control, Growth, Magma, Meteor, Luck, Time, Illusion, Acid, Shrapnel, Explosion, Rust, Charcoal, Life, Deepening offense (half PB + 1, Fire half PB), Focus, Snag, Combo, Tension, Harmony, Fusion. Spirit: Aspect (Rank without dice, Dusk save until L10, 0.75 x `$ONE` before L7), Grace, Hollow, Mantles, Zenith, Nadir, Eclipse, Equilibrium, 22 of 24 Dip mixes, 5 of 6 Tastes. Nodes: all inner nodes except those listed, all outer clumps, Boundary and mastery nodes not listed (Round D values: Searing Bolt, Unbalancing Bolt, Exposed Weakness, Disrupting Bolt, Armored Body, Living Metal, Razorstorm, Conductive Bolts, Absolute Zero, Cleansing Ward, Lifespring Bolts, Restoration, Life Bloom, Banner, Banner of Winds, Bolstering Bend, Hit and Run, Evasive Ward, Stormborne, Windrunner, Slipstream; Round E2: Sinkhole, Quake Bolts, Volley Focus; Round F: Light Landing 0, Fold 0.15 / 0.1 / 0.5).

## Not changed (reported)

1. **Fire's Bolt additional effect has no combat value** ("ignites an unattended flammable object, sheds dim light") but all six elements get 0.04 of an enemy round (`base.ts`, `weaver.ts` `pureBolt`). Setting Fire to 0 (and Air push, Metal pull to their small real values) would drop every Fire row at L2 under 0.8 control, because the L2 baseline is 0.4. The flat 0.04 is a documented simplification (`v2-elementium.md`); it is also what keeps L2 control in band.
2. **Self temporary hit points of the chassis** (Elemental Body 2 x level, Resilient Frame, Alloy Surge, Shadowed Blast, Earth Bastion) are at 1.0, the Calling gifts at 0.8. One rate would be cleaner; it would lower every Body build's survivability a little.
3. **Body-only imprint lines valued with `pass(..., 14)` (always on)** (Blizzard, Scour, Hourglass, Arc, Mirror, Anchor, Bulwark body ...) next to lines that use `body()` (per round of Body). Same as the previous audit #2; most values are small.
4. **Arcane Brand "first attack roll against you each round has disadvantage"** is `0.125 * $DISYOU` (a quarter of the old all-attacks price); against the Study Ward (`$HOY * $ONE`) a one-roll disadvantage is priced at least twice that. The disadvantage family has two scales (`$ONE` full, `$DISYOU` x 0.15-0.4); fixing it would move Arcana, Smoke, Anchor, Blizzard survivability.
5. **Snag** -1 / -2 at 0.1 / 0.15: -1 on both attack rolls is 0.077 by the 0.05 per point rule, -2 is 0.154. The -1 value is about 30 percent high.
6. **Attune, Water** (swim speed for 10 minutes) is mobility 2 while Riptide (Body) is 1.5 and the Resonance gift 1; ambiguous, left.
7. **Teacher apex** (distance clause removed) 1.0 against the Body line 0.9; the apex should be about 2x the trait. Teacher is not a modelled build.
8. **Lead the line (Blast)** 0.2 x `AD_ALL` for "allies spared and may move 10 ft" is not on the `MOVE` scale. **Spearhead apex** (ally Reaction move) 0.3 x `ADV1` likewise.
9. **Mend / Rally / Conjure variants** of Water and Wood (Calm Waters advantage on a save 0.03, Tailwind 0.05) are close to the ladder and were left.
10. **Space Ward Twist teleport**, **Study** chi at L7+, **Foresight** needing a Study, and the Equilibrium drain: as in the previous audit.
11. The residual rows below are not tuned: this audit does not move text or numbers to the band.

## Residual rows (after, 55 of 216 fail)

Master (37): Ash cinder L5 control 1.26; Arcana warding-circle L11 / L15 support 1.32 / 1.31; Dragon red L8 mobility 1.31; Blade needle and cleaver L11 (survivability 1.22, support 0.80, control 0.79), cleaver L18 damage 1.23; War spearhead L11 (1.22, 0.74, 0.79), marshal L11 (1.22 / 0.79), L15 / L18 support 1.22 / 1.21; Glass mirror L15 / L18 control 1.24 / 1.28; Space rift L18 control 1.25; Gravitation anchor L5 / L15 control 1.39 / 1.20; Ice glacier L2-L15 control 1.75 / 1.79 / 1.73 / 1.51 / 1.47 and L18 support 1.40; Blood marionette L2 control 1.75, L8 / L11 0.80 / 0.79, L15 / L18 support 1.21 / 1.44; Wood Wolf, Bear (L5 support 0.74, control 0.57), Archivist, Seer (0.57, 0.57); Air Sound boom L5 (1.24, 0.51, 0.50), L8 (0.74, 0.62), L15 (1.25, 1.21); Air Trickery mimic L5 (0.79, 0.63), L8 control 0.71, L11 (damage 0.79, control 0.76).
Weaver (17): Fire+Metal L15 survivability 0.80; Fire+Wood L5 control 0.71; Fire+Air L8 mobility 1.23, L18 support 1.28 and mobility 1.35; Metal+Water L15 support 1.29; Metal+Air L8 support 1.26, L18 support 1.53 and mobility 1.26; Water+Wood L2 control 1.63 and L5-L18 control 0.63 / 0.65 / 0.63 / 0.57 / 0.53 (L18 support 1.31); Water+Air L2 control 1.63, L15 0.80, L18 (support 1.66, control 0.69, mobility 1.23); Wood+Air L8 mobility 1.39.
Spirit (1): chassis only L15 survivability 0.79.

New residuals created by the corrections (text-faithful, not tuned back): Ice Glacier control (Rime speed 0), Water L2 control (Water bolt -10 ft), Arcana support (Warding Circle -2), Water+Wood control (Sap), Glass and Gravitation control (speed 0 prices), Dragon mobility (Wings), Blood support (15 ft ally moves).

## Text problems found (fixed in Round G unless noted)

1. **Blade Swarm / Endless Armory / Cleaver body** form a loop: "When you use Blade Swarm, one ally gains 4 temporary hit points" and the Cleaver body "When you use Blade Swarm, you gain temporary hit points" never trigger again once Endless Armory keeps the swarm until dismissed (L15+). Either say "when it appears or re-forms" or accept that both lines are first-fight-only.
2. **Elemental Body "Elemental Ward costs no chi" against Ward Improvement "A Redirect costs 3 chi points instead of 1"**: still unclear whether a Redirect is free in Body (carried over).
3. **Illusion (water>air) Twist, Bolt**: "the first attack roll made against the target by an enemy that can see the image has disadvantage" - the target of the bolt is an enemy, so an enemy attacking an enemy is not the intent; probably "against you" or "against the image".
4. **Weaver Time, Ward Twist**: you take the Ward-reduced damage at the start of your next turn "instead of now": a pure delay with no benefit stated (priced zero).
5. **Frozen**: the Signature says "speed is 0 until the end of its next turn" and the Deepening adds the disadvantage "on its next attack roll"; the Rime Twist gives two counters. A creature at max counters is re-Frozen every time a counter is added, so "Frozen" and "Rimed" overlap; no stated cap on how often Frozen refreshes (the model uses a coverage formula).
6. **Weaver Deepening Featherstep** (+10 ft speed "until your next turn" after a Ward): a Ward is a Reaction on the enemy's turn, so the speed lasts only the rest of that turn; effectively valueless (priced zero).
7. **Wood bolt effect** now has temporary hit points "equal to your proficiency bonus (they do not stack; keep the higher)" plus -5 ft, while Volley Focus, Heartwood Beast and Blade Swarm give other temporary hit points; "keep the higher" makes every one of them partly redundant with the Wood bolt in a Wood build (model counts them additively).
8. **Stale comments and docs** (code and docs, not text): the Ash line in `master.ts` said "temporary hit points equal to proficiency" (the text and the number are 8); `docs/class-design.md` Round E2 lists Prism Skin at 0.15 "between the halved and the 0.2" - it is now 0.2 like Pocket Space; `docs/sim-findings/v2-elementium.md` "No content was tuned to the band yet" is out of date after rounds D-F.
9. Round D's note "Guiding Bolt convention: halved 0.12" and Round E2's "speed halved 0.1" are two prices for the same effect; the model now uses 0.1 everywhere.

**Round G status.** Items 1 (Blade Swarm loop), 2 (Redirect in Body), 3 (Illusion), 4 (Time Ward), 5 (Frozen), 6 (Featherstep) and 8 (stale comments) were fixed in text or comments, see `docs/class-design.md` "Round G". Item 7 (Wood "keep the higher") is an accepted simplification (the 5e rule stands; the model adds the sources). Item 9 is moot (halved is 0.1 everywhere).
