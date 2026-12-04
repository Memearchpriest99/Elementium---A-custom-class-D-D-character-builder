# Final fidelity judge of the Elementium six-axis model (text vs model)

Scope: base class features, the 16 Master sub-elements (Signature, Twist, Deepening incl. the "Bend list also gains" lines, Imprints, Body, Apex), the Weaver cards, Snag and Bindings, the Spirit Calling, and about 190 tree nodes (inner, outer clumps, exits, Boundary, mastery; all of the Stage A-C3 "old -> new" nodes that are in the model). Only `src/sim/v2/elementium/*` and `nodeAxes.json` were edited. Design text, data JSON, the docx and the other docs were not touched.

## Before / after (36 builds x 6 levels = 216 rows; `pnpm sim:elementium`)

Full rows (all six axes in 0.80-1.20) and cells in band (damage / survivability / support / control / mobility / utility, of 216 cells each; Master 720 cells = 120 per axis, Weaver 72, Spirit 24):

| Group | Rows before | Rows after | Cells before | Cells after |
|---|---|---|---|---|
| Master (120 rows) | 31 | 27 | 98 / 94 / 76 / 62 / 103 / 118 | 97 / 96 / 69 / 50 / 105 / 118 |
| Weaver (72 rows) | 23 | 23 | 69 / 58 / 40 / 60 / 66 / 48 | 70 / 60 / 40 / 58 / 66 / 48 |
| Spirit (24 rows) | 24 | 24 | all 24 | all 24 |
| All (216 rows) | 78 | 74 | 191 / 176 / 140 / 146 / 193 / 190 | 191 / 180 / 133 / 132 / 195 / 190 |

So about 4 full rows and 14 control cells (146 -> 132) and 7 support cells (140 -> 133) of the earlier "in band" result were model drift (the model valued things the text does not say); mobility (+2) and survivability (+4) cells moved the other way (text-supported value that was missing or mis-gated). The docs' C3 headline (Masters 33, Weavers 24, Spirits 24) already differed from the run at the start of this judging (31 / 23 / 24), probably later edits by other tuners.

Per-axis ratio min / median / max over all 36 builds, before -> after:

| Level | Damage | Survivability | Support | Control | Mobility | Utility |
|---|---|---|---|---|---|---|
| 2 | 1.01/1.08/1.08 same | 0.93/1.07/1.16 same | 0.83/0.83/0.97 same | 1.08/1.17/1.17 same | 1.07/1.07/1.07 same | 0.96/1.13/1.13 same |
| 5 | 0.95/0.99/1.43 -> 0.95/0.97/1.43 | 0.83/0.97/1.21 -> 0.83/0.96/1.14 | 0.49/0.79/1.28 -> 0.49/0.79/1.21 | 0.34/1.00/1.46 -> 0.34/0.97/1.46 | 1.11/1.11/1.81 same | 0.80/0.97/1.32 same |
| 8 | 0.81/0.95/1.32 -> 0.81/0.92/1.32 | 0.88/1.02/1.37 same | 0.53/0.82/1.22 -> 0.53/0.82/1.30 | 0.37/0.95/1.35 -> 0.37/0.95/1.47 | 1.03/1.03/2.30 same | 0.92/1.01/1.30 same |
| 11 | 0.79/0.99/1.21 same | 0.86/1.11/1.41 -> 0.86/1.11/1.38 | 0.50/0.89/1.28 -> 0.50/0.91/1.28 | 0.50/0.95/1.20 -> 0.50/0.95/1.30 | 0.91/0.91/1.77 same | 0.87/1.07/1.23 same |
| 15 | 0.81/1.06/1.46 -> 0.79/1.06/1.46 | 0.80/1.00/1.23 same | 0.56/0.97/1.68 -> 0.56/1.02/1.68 | 0.58/1.11/1.74 -> 0.58/1.11/1.85 | 0.87/0.87/1.84 -> 0.87/0.87/1.77 | 0.83/1.00/1.14 same |
| 18 | 0.80/1.06/1.37 same | 0.83/1.07/1.33 same | 0.70/1.04/1.73 -> 0.70/1.04/1.85 | 0.56/0.98/1.48 -> 0.56/1.01/1.79 | 0.85/0.97/1.91 -> 0.85/0.88/1.84 | 0.83/0.94/1.17 same |

Note on the control max rising (1.48 -> 1.79 at L18): the Strangling Thorns correction and the Protector's Ward / Blade Ward restoration raise Wood and Blade rows that the earlier tuning pushed under their text value; they were not in band before either (Wood Bear control was already 1.74).

## Findings (item | text | model | verdict | fix)

Area codes: B base class, M Master, W Weaver, S Spirit, N tree node. Direction: over (model values more than the text supports), under, missing (text effect not in the model), extra (model effect the text does not have).

| # | Area | Item | Text | Model (before) | Verdict | Fix |
|---|---|---|---|---|---|---|
| 1 | N | Rattling Bolt `inner-r3-01` | "-2 penalty to its next attack roll" | control `$P1 * $ONE` (a full disadvantage) plus damage `0.5 * $P1 * 2.5` | over (control about 2.4x: -2 is 2/20 of a hit, `$ONE` is a disadvantage) and extra (the text has no damage) | control `$P1 * 0.1 * $DPH`, damage removed |
| 2 | N | Crippling Strike `outer-metal-control-e` | "-2 penalty to its next attack roll" after two hits | `0.25 * $P2 * $ONE` (C2 cut it from 0.4 "value only") | under: same effect as #1, it was valued at 1/4 of Rattling and below 2/20 of a hit | `0.1 * $P2 * $DPH` (same unit as #1) |
| 3 | N | Unbalancing Bolt `outer-metal-control-a` | +1 to the next three attack rolls made against the target "by creatures other than you" | support correct, plus damage `0.05 * (attacks-1) * strike / hit * $P1` for your own bolts | extra (own bolts are excluded by the text) | damage removed |
| 4 | N | Deflecting Ward `inner-r3-03` | the attacker has disadvantage on its next attack roll "against you" | control `0.5 * $ONE` plus survivability | extra: disadvantage against you is survivability only (Mirage, Bulwark, Veil, Heat Haze are priced that way; the Spirit Aspect before level 7 counts only the "against others" part as control) | control removed |
| 5 | M | Arcane Brand (Arcana Signature) | the branded creature's attack rolls "against you have disadvantage" | control `0.25 * $DIS` plus survivability `0.25 * $DISYOU` | extra (same reason as #4) | control removed |
| 6 | N | Protector's Ward `outer-wood-support-b` | ward an ally within 10 ft instead of 5 ft | `0.1 * $WARDS` (C2 "value only" 0.2 -> 0.1); the note in the file and `v2-elementium.md` still say 0.6 in all | under: 10 ft is 0.6 of the ally Ward by the model's own rationale (5 ft 0.4, 30 ft the whole $WARDS) | 0.2 restored |
| 7 | M | Blade Twist, Ward | ally within 15 ft instead of you | 0.25 on top of the base 0.4 (0.65, less than the 10 ft node when the node is 0.6) | under (ordering 5 ft 0.4 < 10 ft 0.6 < 15 ft 0.7) | 0.3 |
| 8 | N | Strangling Thorns `element-wood-tree-0` | speed 0 until end of its next turn on a failed Str save, after two hits | `0.4 * $P2 * pFail * 0.3 * E` (a leftover 0.4 from the restrained version) | under: speed 0 is 0.2-0.3 elsewhere (Sinkhole 0.3, Mag-Lock 0.15 conditional, Iron Bands 0.2, Snare Earth 0.3), here 0.12 | `0.2 * $P2 * pFail * E` |
| 9 | N | Stormstep `element-air-wind-1` | teleport 10 ft "once per short rest" | mobility 1 with no `uses` (the C2 3 -> 1 cut was by hand) | over by 2x against Slipstream's convention (a use per short rest counts 0.5) | `uses: short` (value 0.5) |
| 10 | N | Phoenix Heart `element-fire-flame-8` | once per long rest: heal 3 x level once | body survivability `0.5 * level * $EFF` every round of every Body (about 7 x level a day against 2.4) | over about 3x | `level * $EFF / 6` |
| 11 | N | Swift Allies `inner-r3-11` | an ally moves 10 ft | mobility 0.5 | extra (the ally moves, not you); Evasive Ward's ally move is support | support `0.07 * $DPA`, axes support |
| 12 | M | Hawk imprint trait | the beast flies 60 ft, bolt range doubled | utility 1 plus mobility 1.5 | extra mobility (the character does not move) | mobility removed |
| 13 | M | Hawk body, Wolf body | fly 30 ft in Body; +10 ft in Body | 3 and 1 mobility | over: Stormborne fly 30 is 1.5 and Swift Body +10 ft is 0.3 for the same text | 1.5 and 0.3 |
| 14 | M | Spearhead trait and body | allies +10 ft; +10 ft in Body near a foe | mobility 0.5 and 1 | trait extra (allies), body over | trait removed, body 0.3 |
| 15 | M | Snowfall, Wake bodies | walk on water/liquid, +10 ft in Body | 2 and 2 | over (+10 ft 0.3 plus a surface walk 0.15) | 0.45 each; Snowfall trait (allies +10 ft) removed |
| 16 | M | Glacier, Aegis bodies | ignore difficult terrain (Glacier also no prone) | mobility 1 each | over: Skirmisher (all difficult terrain, always on) is 0.4 | 0.2 each (Body only) |
| 17 | M | Crimson Strings | you move another creature up to 20 ft | mobility 0.5 | extra (control and support already price the move) | removed |
| 18 | M | Ice Deep Winter | ice and snow never difficult terrain | mobility 0.5 | over (Skirmisher, all terrain, is 0.4) | 0.1 |
| 19 | M | Cleaver imprint (Blade) | temp hp = PB "when you use Blade Swarm" is the Body line (L14); two blades halve speed | survivability `prof/3` from L10; at L15+ Endless Armory dropped the speed halving | over before L14, under from L15 | survivability only at L14, control kept through L15+ |
| 20 | M | Space Fold, ally Fold | "they are out of reach of one creature": the ally is protected | survivability `$HOY * $DPA / 9` for the character as well | extra | removed |
| 21 | M | Ash Signature | Survival is the Deepening's (L7) | utility 1.5 from level 3 including Survival | over at L3-L6 | 0.5 at L3, +1 (Survival) at L7 |
| 22 | W | Weave Twist on Elemental Ward | Weave (L3) gives "both Weave Twists" | `Ward + Twist` pieces from level 7 | missing at L3-L6 | `from: 3` |
| 23 | W | Focus | half PB rounded down, minimum 1 | `0.5 * prof` | over at PB 3 and 5 (1.5 against 1, 2.5 against 2) | `max(1, floor(prof / 2))` |
| 24 | W | Shielding (Metal>Earth) Ward Twist | "after the Ward, you gain the Bolt's absorption" (you only) | `both()`: survivability and support | extra support | survivability only |
| 25 | W | Mud (Earth>Water) Ward Twist | extra PB "if the damage is fire damage" | wardAdd `0.25 * prof` (fire is 0.08 of incoming) | over 3x | `0.08 * prof` |
| 26 | W | Skybound (Air util Deepening) | carry a willing creature 20 ft with a gust (a Bend, no speed) | mobility 2 | over | 0.5 |
| 27 | S | Grace, Ward Twist (Light pick) | "you also reduce the damage to an ally within 30 feet by your proficiency bonus" (+1 chi) | not modelled | missing | Ward Twist piece (ally half weight as in the Weaver cards) |
| 28 | S | Hollow, Ward Twist (Dark pick) | the attacker takes necrotic damage = Wisdom modifier (+1 chi) | not modelled | missing | Ward Twist piece `$HOY * mod` (Plasma and Glass Ward Twists are priced alike) |
| 29 | S | Taste of Air | teleport 30 ft once per short rest | thunder damage only | missing (no baseline Spirit build takes it) | mobility 3 (halved by the use limit) |

Counts by area: tree nodes 9, Master Calling 12, Weaver 5, Spirit 3, base class 0 (29 items). By direction (a two-sided item counts in both): over 13, under 5, extra 11, missing 4.

No mismatch was found in: Bolt (free bonus action before level 5), Blast (2d6/3d6, prone for the failed save, half and no prone on success), Ward (1d8 + mod + level, +PB for a matching type, ally at 5 ft = 0.4 of an ally Ward, free self Ward before level 5), Redirect (3 chi, attack-roll vs save split, self only), Bend lists (the base lists, the fifth sense lines for Fire, Metal and Water, the two advanced utilities per element at L11, Spirit three-line lists, a Weaver's second list at L3), the Weaver Bend line stagger (3 / 7), Elemental Stride (+10/20/30 in `strideSpeed`, 2 x level feet from L8), Resistance, One with the Element, Body (temp hp 2 x level, +PB on the first bolt that hits), the chi arithmetic, the 13 "Bend list also gains" counts (checked line by line against `masterCalling.json`: 2/2 for Animal, Blade, War, Blood, Plasma, Ash, Dragon; 1/1 for Ice, Sand, Glass, Space, Gravitation, Sound; none for Arcana, Knowledge, Trickery), Snag (-1 / -2, blend bolts only, 0.1 / 0.15 enemy rounds is about right for a -1 / -2 on all its attacks), the Spirit Aspect (Dawn / Dusk riders, disadvantage 0.75 x `$ONE` before L7, `$ONE` L7-9, `$DIS` from L10, mark gone at L10), Equilibrium, Mantles, Zenith / Nadir / Eclipse, the 24 mixes and 6 tastes except #28-29, Overcharge (1d4 per two levels, PB - 1 uses, backlash 1/4 then 1/8), Dragon's Breath (recharge arithmetic 1.67 uses / 2.0 with Body), Healing Blast, Restoration, Life Bloom, Mending Bolt, Lifespring, Volley Focus, Heat Haze, Searing Aftermath / Inferno Bolts / Meteor Strike, Mountain Hammer, Sinkhole, Gravity Mark, Sandstorm, Fold, Heartwood Beast, Vanguard's Cry, Marshal, Guiding Bolt, Selective Blast, Sinkhole, Windrunner, Slipstream (distances and `uses: short`), Snare variants, Radiant Body, Searing Mark, Verdict, Dawn's Aegis, Radiant Aura, Gloom Bolts, Shadowed Blast, Eclipse, Soul Harvest, Eye for Detail.

Nodes read one by one: all inner-r2 / inner-r3 nodes, every outer clump node and exit, every Boundary node and every mastery node of all eight elements (about 190 of 194), including all 50+ stage "old -> new" nodes that exist in the model.

## Not fixed (model value that the text does not carry, owner or later judge decision)

1. **Flat utility estimates attached to the Master Signature (level 3) with no text behind them**: Blade 0.5, Sand 1, Glass 1, Gravitation 1, Sound 2.5 ("carry and mimic" 1.5 + position 1), Trickery 2, Dragon 1.5, Arcana 2, Animal companion 1.5, Space 1, plus Blade Deepening 1. These predate the tuning stages and were accepted by the earlier judge, but they are what keeps Master utility at 0.8-1.0; the Signature texts give no utility. Removing them would put most Masters under 0.8 on utility. Reported, not changed.
2. **Body-only mobility and utility lines in `master.ts` are always on** (not weighted by Body being 5 chi once a fight), unlike the tree's Body nodes which carry the factor in their number. After #13-18 the values match the tree's, so the remaining issue is only the convention.
3. **"Speed 0" is priced 0.15 / 0.2 / 0.3** (Snare Metal, Mag-Lock; Iron Bands; Snare Earth, Sinkhole). One rate would be cleaner; left as is except Strangling Thorns.
4. **Blinded is priced three ways**: `$BLINDED` for nodes, 0.3 x E for the Weaver Smoke Blast, and `$BLINDED` for "restrained" in Deep Freeze Bolts (RESTRAINED is the lower macro).
5. **Body "Blast and Ward cost no chi"** and **Banner of the Host "Cry once a round with no Bonus Action"** are not valued (small under-valuations).
6. **Space Ward Twist teleport** (`$HOY * $DPA * 0.25`, survivability): a Ward reduces a hit that already landed, the teleport happens afterwards.
7. **Seer Foresight / Archivist** need a Study use first; Study is free once per turn from level 7, so the one chi is right, but the Study on a Bolt still needs the Bolt's use.
8. **Equilibrium drain** (no Aspect until a short rest) is not modelled; the effect is under 0.01 of baseline damage, ignored.

## Design text that looks mis-stated or contradictory (not changed)

- `Rattling Bolt` carries the tag "(Damage + Control)" but the text has no damage. Either the tag or the text is stale.
- `Swift Allies` is tagged "(Support + Mobility)" but only an ally moves; there is no mobility for the character.
- Elemental Body says "Elemental Ward costs no chi" while Elemental Ward Improvement says "A Redirect costs 3 chi points instead of 1": it is unclear whether a Redirect is free in Body. The model prices the Redirect at 3 chi regardless.
- Weaver Tension, Clash: "until the start of your turn after that" doubles durations; `weaver.ts` prices it as 1.7x of the Twist value less the PB cost, not as a duration change. Worth a re-read.
- `docs/class-design.md` Stage A still quotes the 40-ft Stride step at 18th level; the text and `strideSpeed` stop at 30 since C1. Only the Stage A paragraph is stale.
- `docs/sim-findings/v2-elementium.md` and the comment in `base.ts` say Protector's Ward adds 0.2 (0.6 in all); the node was 0.1 (0.5 in all) until this judging and is 0.2 again.
