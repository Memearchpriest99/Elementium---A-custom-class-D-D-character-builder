# Design review of the six-axis changes (working table, 2026-11-22)

Every change flagged vetoable in `docs/class-design.md` (Stage A, Stage B, C1-C3, rounds D-K) is listed here once (grouped by node or feature where one node changed in several rounds), with the decision of the Round M design review. Target used (a safety margin inside the class-comparison verdict of `src/sim/v2/classVerdict.ts`): every axis at most about 1.05 x the top class mean (the verdict allows 1.15), damage and survivability at least 0.85 of the class-weighted mean where possible (verdict 0.8), no new zero axis. Sim effects are the v2 Elementium evaluation (`pnpm sim:elementium`, 288 rows = 48 builds x levels 2/5/8/11/15/18); "x top" = score / the top class mean at that level; "rank" = place among the 13 class means (1 = at or above all). State after Round M: **288 of 288 pass**, 0 zero warnings, 8 rows rank 1 (damage at L15, at most 1.045 x top).

## Owner decisions (2026-11-22)

The owner decided all ten cards on 2026-11-22; each card ends with the choice and its sim effect (log in `docs/class-design.md`, "Round N"). State after Round N: **272 of 288 pass** (all 16 failures are L18 survivability of Earth- and Metal-main builds, cards 1 and 10 together), 0 zero warnings, 25 rows rank first on an axis.

### 1. Medium armour for Earth and Metal (decided 2026-11-22)
- **What**: Round E1 removed Medium armour (and the chain shirt start) from the Strength (Earth) and Constitution (Metal) proficiencies; every element is Light-armour at most. One of the three remaining balance limits.
- **Current text**: armour proficiency Light only; starting armour clothes or leather.
- **Alternative**: Light and Medium armour for Earth and Metal, chain shirt (AC 13 + Dex, max 2) as a starting choice.
- **Sim**: current: Earth/Metal survivability 0.85-1.21 x the mean, 0.56-0.83 x top, rank 3-10. With medium armour: +0.1-0.16 of the mean on every Earth/Metal Master and Weaver row (e.g. Metal L11 1.21 -> 1.35, 0.92 x top, rank 4 -> 2; Earth L18 1.15 -> 1.24, rank 5 -> 3), **287 of 288 pass**: War Marshal L18 damage drops to 0.7998 of the mean (the engine spends chi differently), a hair under the 0.8 floor.
- **Recommendation**: give it back if a Strength character in leather bothers you; it is a flavour cost, not a balance need (the only failure is a 0.0002 edge on Marshal damage, which a +1 on War's own damage would fix). Otherwise keep.
- **Owner's decision (2026-11-22)**: Light and Medium armour for Earth and Metal, chain shirt as a starting choice. Sim: Earth/Metal survivability +0.1-0.16 of the mean; Marshal L18 damage 0.7998 was fixed with the Marshal own die 1d4 -> 1d6 (0.81). Together with card 10 every Earth/Metal row at L18 fails the ceiling (see below).

### 2. Spirit Aspect: the universal disadvantage rider (decided 2026-11-22)
- **What**: Stage B added to the Aspect (Dawn or Dusk on a bolt): "the creature hit also has disadvantage on its next attack roll made against a creature other than you; from level 7 that includes attack rolls against you; from level 10 all its attack rolls until the start of your next turn". The biggest single Spirit change.
- **Alternatives**: (a) keep; (b) remove it; (c) a flat one-roll version at every level (simpler; Stage B measured it 1.30 of the mean at L5, now well inside the verdict).
- **Sim**: current Spirit control 0.83-1.18 x the mean, 0.38-0.54 x top, rank 7-8. Removed: 0.26-0.33 at L5-L11 (rank 11), 0.5-0.75 at L15-L18 (rank 9-10); all rows still pass.
- **Recommendation**: keep, or take (c) if the three-step ladder reads fiddly at the table. Removing it leaves a Light or chassis Spirit with almost no control before L15.
- **Owner's decision (2026-11-22)**: (c), the flat version: "Whichever you chose, the creature hit also has disadvantage on its next attack roll. From level 10 the Dusk save is gone." (the Dusk save line is the Dusk mark's own Stage B step and stays). Sim: Spirit control L5 5.2 -> 6.5, L11 19.9 -> 12.8, L15 35.5 -> 26.1; all Spirit rows pass.

### 3. Weaver Snag (new Weaver rule, Stage C3) (decided 2026-11-22)
- **What**: "from 7th level, once per turn, when a bolt in a blend mode hits, the target takes a -1 penalty to attack rolls until the start of your next turn (-2 from 11th level)".
- **Alternatives**: keep; remove; a flat -1 at every level from 7 (simpler).
- **Sim**: current Weaver control 0.79-1.24 x the mean, rank 6-8. Removed: control falls 0.1-0.4 of the mean on all 24 pairs (e.g. Wood+Fire L8 0.87 -> 0.45, rank 7 -> 9; Earth+Fire L18 0.84 -> 0.45, rank 8 -> 11); all rows still pass.
- **Recommendation**: keep (it is the Weaver's only shared control line); a flat -1 is fine if you want one number.
- **Owner's decision (2026-11-22)**: keep. No change.

### 4. Radiant Aura (Light mastery Body node) (decided 2026-11-22)
- **What**: Stage B rewrote "allies add 1d6 to attack rolls and saving throws" (an ally buff) to "enemies that start their turn in it take radiant damage equal to half your proficiency bonus (rounded up)".
- **Alternatives**: keep the damage aura; restore the ally 1d6 buff.
- **Sim**: only the Light Spirit at L18 takes it. Restored: damage 1.10 -> 1.01 of the mean (rank 4 -> 7), support 1.18 -> 1.23 (rank 6); passes.
- **Recommendation**: a flavour call. The ally buff is the more "Light" feeling node and passes; restore it if Light should be the support side.
- **Owner's decision (2026-11-22)**: restore the ally buff: "allies of your choice in it add 1d6 to attack rolls and saving throws". Sim: Light Spirit L18 damage 1.10 -> 1.01 of the mean, support 23.2 -> 33.2 (rank 5); passes.

### 5. Vanguard's Cry (War Signature) (decided 2026-11-22)
- **What**: Stage B/C2/G cut it from "Elementium level plus Constitution modifier" temporary hit points to "up to two allies ... half your proficiency bonus (rounded up)", apex doubled only with a hostile creature within 10 feet.
- **Alternative**: "Allies of your choice gain temporary hit points equal to your proficiency bonus (doubled while a hostile creature is within 5 feet of you; always doubled from the Apex)".
- **Sim**: War support now 0.81-1.19 x the mean, rank 6-7. Alternative: 1.12-1.63, 0.49-0.70 x top (Cleric), rank 5-6; passes.
- **Recommendation**: take the alternative (simpler and the War Signature has room); kept for you because it is a Signature's size.
- **Owner's decision (2026-11-22)**: the proposed text: "Allies of your choice that can hear it gain temporary hit points equal to your proficiency bonus ... If you are within 5 feet of a hostile creature when you use it, the temporary hit points are doubled."; Apex: "its temporary hit points are always doubled". Sim: War support L15 19.4 -> 25.4, L18 23.3 -> 31.2 (rank 5-6); passes.

### 6. Restoration (Water exit diamond) (decided 2026-11-22)
- **What**: Stage B/Round D: "up to three creatures, 2d8 + modifier" at 3 chi -> "one creature, 1d8 + modifier (2d8/3d8/4d8 at 11/15/19)" at 2 chi.
- **Alternative**: "up to two creatures" (at 2 chi).
- **Sim**: Water and Water-Weaver support L15-L18 +0.25-0.35 of the mean (Ice L18 1.44 -> 1.67, Water+Air L18 1.75 -> 2.08, 0.88 x top, rank 3); passes.
- **Recommendation**: two creatures at 2 chi; the healing diamond reads small for an exit. Close because Water+Air L18 would rank 3rd on support.
- **Owner's decision (2026-11-22)**: two creatures at 2 chi (each heals and can end one condition). Sim: Ice L18 support 28.3 -> 35.5, Water+Air L18 34.2 -> 42.8 (0.93 x top, rank 3); passes.

### 7. Fire Signature dice (Overcharge, Dragon's Breath, Ashfall) (decided 2026-11-22)
- **What**: Overcharge 1d6 per level -> 1d4 per three levels; Dragon's Breath 1d10 per level -> 1d6 per three levels (at least 2d6); Ashfall -> a flat 1d4.
- **Alternative**: Overcharge 1d4 per two levels (the Round C2 text).
- **Sim**: Plasma damage L15 1.19 -> 1.26 of the mean, **1.094 x top** (rank 1), L18 0.95 -> 1.03 x top (rank 2 -> 1); passes (ceiling 1.15) but over the 1.05 margin. Fire is the damage element and already holds three of the eight rank-1 rows.
- **Recommendation**: keep (damage at L15 is the one axis with little room).
- **Owner's decision (2026-11-22)**: keep.

### 8. Heartwood Beast attack (Animal Signature) (decided 2026-11-22)
- **What**: Stage C2 cut the beast's attack from "1d8 + your Wisdom modifier" to "1d6" (Round M restored its hit points to 4 x level, Bear 6 x).
- **Alternatives**: keep 1d6; 1d8; 1d8 + Wisdom.
- **Sim**: 1d8: Wolf L15 damage 1.017 -> **1.074 x top** (rank 1), Bear L15 rank 4 -> 1; passes. 1d8 + Wisdom: Wolf L11 1.17 x top and L15 1.33 x top, Bear L15 1.20 x top: **3 rows fail** (ceiling).
- **Recommendation**: keep 1d6 (or 1d8 if a d6 companion feels too weak at the table; it passes but sits over the margin).
- **Owner's decision (2026-11-22)**: 1d8 (no Wisdom). Sim: Wolf L15 damage 1.074 x top (rank 1), Bear L15 1.009 x top (rank 1); passes (owner accepted the margin).

### 9. Weaver Body and Spirit Equilibrium temporary hit points (decided 2026-11-22)
- **What**: Rounds I/J added "the first Weave Twist you use in Elemental Body each combat also gives you temporary hit points equal to one and a half times your PB (rounded up)" (Weaver) and "temporary hit points equal to your Elementium level plus twice your proficiency bonus" (Equilibrium), to lift L15 survivability edge cells created by the Hardy cut (now reverted).
- **Alternatives**: keep; remove (cleaner text).
- **Sim**: removing the Weaver line: L15 Weaver survivability -0.03 of the mean on all 24 pairs; seven pairs fall to 0.80-0.85 (Wood+Water 0.80, Wood+Fire 0.81); all pass, rank 7-10 unchanged.
- **Recommendation**: keep (both are small, and removing them sits on the 0.8 floor).
- **Owner's decision (2026-11-22)**: keep both.

### 10. One with the Element (capstone) (decided 2026-11-22)
- **What**: Stage A: "immunity to the type of damage your element can deal (all of them)" -> "the resistance from Elemental Resistance becomes immunity".
- **Alternatives**: (a) keep; (b) element-wide immunity (old text): Earth and Metal 1.45-1.88 x top at L18, **16 rows fail**; (c) immunity to the chosen type and resistance to the element's other types.
- **Sim (c)**: Earth L18 survivability 1.15 -> 1.53 of the mean, **1.063 x top** (Paladin), rank 1; Metal 1.06 -> 1.45 (1.008 x top, rank 1); Air, Ice +0.03-0.05; passes.
- **Recommendation**: (c) if the capstone should feel bigger (it passes but sits just over the margin); otherwise keep.
- **Owner's decision (2026-11-22)**: (c): immunity to the chosen type and resistance to the element's other damage types. Sim: alone it passes (Earth L18 1.063, Metal 1.140 x top); **with card 1 it fails 16 rows** (every Earth/Metal Master and Weaver at L18: Earth 1.161, Metal 1.240-1.248 x top, over the 1.15 ceiling). Measured fix that keeps both: resistance to one other type instead of all (288/288, at most 1.075 x top). Owner (2026-11-23): keep both as written and accept the 16 L18 rows over the ceiling.

## Resolved table

Decision: KEEP (the change stays), REVERT (old text back), ADJUST (a midpoint or simpler wording), OWNER (one of the ten cards above). Applied changes are logged in `docs/class-design.md`, "Round M: design review (2026-11-22)". Id prefix = stage or round (A Stage A, B Stage B, C Stage C1-C3, D Round D, E Rounds E1-E3, F-K Rounds F-K).

| Id | Node / feature | Change (old -> new) | Original reason | Decision | Reason |
|---|---|---|---|---|---|
| A1 | Elemental Stride (L2 feature) | new: +10/20/30 ft speed, Bonus Action move from L8 | mobility 0 outside Air | KEEP | without it 209 rows have a zero on mobility |
| A2 | Elemental Ward protects an ally within 5 ft | self only -> you or an ally within 5 ft | support 0 at L2 | KEEP | the only early support for most builds |
| A3 | Blast knocks prone (L5) | no effect on a failed save -> prone (Large or smaller) | control floor | KEEP | clean, one line |
| A4 | Bend: fourth utility and advanced utilities | three -> four per element, two advanced from L11 | utility floor | KEEP | more options, no fiddly rule |
| A5 | One with the Element | immunity to all element types -> the chosen resistance type | Earth/Metal 3x survivability | OWNER (card 10: immunity + resistance to the other types) | old text fails 16 rows; a middle option passes |
| B1 | Weave Bend staggered | both Bend lines at L3 -> B>A line at L7 | Weaver utility L5 | REVERT | utility has room (Weaver 0.87 x top at most) |
| B2 | Time (Wood>Air) Bolt | speed +10 ft -> PB off the next save | no Calling mobility for Air pairs | KEEP | a control card is the better identity |
| B3 | Shielding (Metal>Earth) Bolt | main modifier -> half (rounded down, min 1) | Metal+Earth survivability/support | KEEP | small card number; later rounds built on it |
| B4 | Control Twists raised (Roots, Mud, Meteor, Smoke ...) | buffs | Weaver control 0.2-0.5 | KEEP | buffs |
| B5 | Protector's Ward | ally within 30 ft -> 10 ft | Wood support 3-4x | KEEP | Wood support 1.3-1.6 x the mean already, rank 5-6 |
| B6 | Blade Twist Ward | ally within 30 ft -> 15 ft | duplicated Protector's Ward | KEEP | keeps the two nodes distinct |
| B7 | Guiding Bolt | advantage -> +2 -> +1 (+ speed halved, C2) | Wood support | REVERT (advantage) | advantage is cleaner than +1; support passes |
| B8 | Heartwood Beast hit points | 4 x level -> 2 x -> level + PB (Bear 4 x -> 2 x + PB) | decoy support | ADJUST (4 x level, Bear 6 x) | passes, rank unchanged; level + PB read thin |
| B9 | Heartwood Beast attack / speed halving | 1d8 + Wis -> 1d6; halving removed (no double effects) | damage, double effect | OWNER (card 8: 1d8) / KEEP halving | 1d8 + Wis fails 3 rows |
| B10 | Life Bloom | 4d8 -> 2d6 -> 1d4 | Wood support at L18 | ADJUST (1d8) | 1d4 was a dull mastery node |
| B11 | Strangling Thorns | restrained -> speed 0 (two bolts) -> halved (three bolts) | Wood control | REVERT (two bolts, speed 0) | control has room |
| B12 | Study (Knowledge Twist) | allies -> one ally | support | KEEP | small |
| B13 | Vanguard's Cry | level + Con -> PB -> two allies half PB; apex within 10 ft | War support | OWNER (card 5: proposed text, all allies PB, Apex always doubled) | Signature size |
| B14 | Marshal | one ally once a round; apex die; own d4; within 30 ft | War support | KEEP | already reworked into a clean trait |
| B15 | Unbalancing Bolt | AC -2 -> -1 -> +1 to the next three/two attack rolls | support | KEEP | reads fine; an AC cut needs a new pricing row |
| B16 | Crippling Strike | disadvantage -> -2 -> -1 | Metal control | REVERT (disadvantage) | control has room (Metal 0.67-0.74 x top) |
| B17 | Overcharge / Dragon's Breath / Ashfall dice | see card | Fire damage 1.4-2.6x | OWNER (card 7: keep) | damage at L15 is the tight axis |
| B18 | Wyrmling Wings | permanent fly = speed -> short rest half -> quarter -> fifth | Dragon mobility | ADJUST (half speed, short rest) | "a fifth" was fiddly; mobility has room |
| B19 | Pyroclast / Cinder | 2d6 -> 1d6; Cha -> half Cha | Ash damage | KEEP | damage tight at L15 (Ash 1.045 x top) |
| B20 | Arcane Brand | Cha + 1d8/4 -> Cha -> half -> a third of Cha; ally 8 -> 6 thp | Arcana damage/support | KEEP | damage tight (Arcana 1.034 x top) |
| B21 | Warding Circle / Circle apex / Grand Sigil | resistance -> reductions -> -1 penalty; once per combat | Arcana support | KEEP | a reworked Imprint; reverting stacks support |
| B22 | Sandstorm / Dust Devil | AC -2 -> -1 (Dust Devil 2); 2d6 -> 1d6; no prone | Sand support/damage/control | KEEP | Sand passes with margin; text is clean |
| B23 | Fold distances | 15 -> 10 ft, Pocket 30 -> 20 | Space mobility | KEEP | distances are clean |
| B24 | Gravity Mark | disadvantage -> first attack; 30 -> 10 ft; -10 ft; half Str | Gravitation control/damage | KEEP | passes, already one sentence |
| B25 | Mountain Hammer / Sinkhole | 2d8 -> 1d8; 3d6 -> 2d6; restrained -> speed 0 | Earth damage/control | KEEP | damage tight |
| B26 | Mending Bolt | PB + mod -> PB -> half PB | Water support | ADJUST (PB) | half PB rounded up was fiddly |
| B27 | Healing Blast | 2d6/3d6/4d6 -> 1d6.. -> 1d4/2d4 (no L17) | Water support | ADJUST (1d6, 2d6 at 11) | support has room |
| B28 | Restoration | three creatures 2d8 at 3 chi -> one at 2 chi | Water support | OWNER (card 6: two creatures, 2 chi) | close: Water+Air would rank 3 |
| B29 | Wellspring / Rising Tide / Absolute Zero | PB + mod -> PB; 2d8 -> 1d6; 2d8 -> 1d6 | support, damage | KEEP | damage tight (Ice 1.03 x top) |
| B30 | Air distances (Hit and Run, Evasive, Gale, Stormstep, Windshear, Swift Body) | shorter moves, Stormstep once per short rest | Air mobility 3-5x | KEEP | Air Masters now 0.98 x top with the full Stride |
| B31 | Stormborne / Storm Run fly | 60 -> 30 -> 20 -> 10 ft | Air mobility | REVERT to 20 ft | "barely fly" at 10; 20 passes (0.98 x top) |
| B32 | Spirit Dawn / Dusk / Mantle / Zenith / Eclipse / Equilibrium | Rank x 1d3 -> Rank; one creature | Spirit support | KEEP | simpler (no dice) |
| B33 | Spirit Aspect disadvantage rider | new | Spirit control 0.26 | OWNER (card 2: flat one-roll version) | biggest Spirit change |
| B34 | Benediction | 1d8 + Wis -> 1d8 | Spirit support | KEEP | small |
| B35 | Grace (Bolt) | Wis -> half Wis (rounded up) | Spirit support | REVERT | "half rounded up" fiddly; support has room |
| B36 | Withering Gaze | loses its disadvantage | the Aspect gives it | KEEP | no double effect |
| B37 | Clear Sight / Long Shadow | two skills -> one; second Dawn target gone | Spirit utility | KEEP | Spirit utility rank 5-8 already |
| B38 | Holy Nova / Lotus / Earth and Water tastes | Rank dice cut | Light support 2-3x | KEEP | support spread |
| B39 | Eye for Detail / Verdict / Soul Harvest / Eclipse (Dark) | smaller numbers | utility, damage | KEEP | damage tight at L15 (Spirit both 1.02 x top) |
| B40 | Searing Mark | support -> half PB radiant damage | Light damage low | KEEP | a reworked node |
| B41 | Radiant Body | teleport 30 -> 15 ft | mobility | KEEP | Light Spirit mobility passes either way; low value |
| B42 | Dawn's Aegis | allies -> you | support | KEEP | support from the Aspect is enough |
| B43 | Radiant Aura | ally 1d6 buff -> damage aura | support | OWNER (card 4: ally 1d6 buff restored) | flavour |
| B44 | Gloom Bolts / Shadowed Blast | see 10 ft -> no reactions; new damage line | control duplicates | KEEP | no double effects |
| B45 | Light and Dark Bend lists | level-1 and level-11 lines cut | Spirit utility 1.5x | REVERT (level-1 lines only) | utility passes (+0.1-0.17) |
| C1 | Slipstream distances | about halved | Air/Space mobility | KEEP | clean distances |
| C2 | Bend fifth utility (Fire, Metal, Water) | new lines | utility floor | KEEP | buffs |
| C3 | Volley Focus | you -> you or an ally; PB -> half PB (E2) | Fire support | REVERT (PB, ally kept) | support has room |
| C4 | Searing Aftermath / Inferno Bolts / Meteor Strike / Immolating Ward | smaller numbers, Inferno once per short rest | Fire damage | KEEP | damage tight |
| C5 | Mag-Lock Bolts | restrained -> speed 0 -> -10 ft | Metal control | REVERT (speed 0) | control has room |
| C6 | Anvil Strike | once per short rest -> long rest | Metal control | ADJUST (short rest) | same rest as Spore and Deep Freeze |
| C7 | Iron Bands / Exposed Weakness / Disrupting Bolt | smaller control | Metal control | KEEP | clean |
| C8 | Lead from the Front | move + attack -> attack with no modifier; Ward thp third | War support | KEEP | part of card 5 |
| C9 | Seismic Bolts / Quake Bolts | once per turn -> once per short rest | Earth control | KEEP | Earth control passes; reverting adds per-turn prone |
| C10 | Conductive Bolts | PB -> half PB -> once per turn, rounded down | Ice damage | KEEP | damage tight (Ice 1.03 x top) |
| C11 | Lifespring Bolts | damage -> half -> a quarter | Water support | REVERT (half) | support has room |
| C12 | Cleansing Ward | 15 ft, three conditions -> 10 ft, frightened | support | REVERT | support has room |
| C13 | Blood Calling values and moves | several moves shortened, once per combat apex | Blood control/support | KEEP | reworked lines |
| C14 | Heartwood Beast 1d6, Guiding Bolt halving, Spore Burst, Thorn Bolts | damage cuts, control lines | Wood damage | KEEP | damage at L15 Wolf 1.02 x top |
| C15 | Spore Bolts | once per turn -> short rest -> long rest | Wood control | ADJUST (short rest) | long rest read dead; control has room |
| C16 | Mirage | each ally -> one ally a round | Trickery support | KEEP | clean |
| C17 | Snag (Weaver, L7) | new rule | Weaver control | OWNER (card 3: keep) | a new rule |
| C18 | Master Bend gifts | "Your Bend list also gains" | Master utility | KEEP | buffs |
| C19 | Slipstream once per short rest | new limit | Air mobility | REVERT | a once-per-X clause on a 1-chi node; mobility passes |
| C20 | Wood bolt -5 ft | new | Wood control at L2 | ADJUST (see G1) | merged |
| D1 | Searing Bolt | 1d4 -> 1 + ally +1 | Fire damage/support | ADJUST (2 extra damage) | 1d4 is 1.06 x top at L15; 2 is 1.045 |
| D2 | Through the Glass / Shard Skin / Fold control lines | new control and support lines | Glass/Space floors | KEEP | buffs |
| D3 | Armored Body / Living Metal | +2 -> +1 AC; 18 -> 17 | Metal survivability | REVERT | survivability has room (0.83 x top max) |
| D4 | Razorstorm / Whirling Guard | 8d8 -> 6d8; two blades | Cleaver damage | KEEP | damage |
| D5 | Cleaver trait and apex | three blades; prone -> ally attack | Cleaver control | KEEP | reworked apex |
| D6 | Revitalizing Rest | two thirds -> three fifths | chi | REVERT | "three fifths" fiddly |
| D7 | Deep Freeze Bolts | short -> long rest | Blood control | ADJUST (short rest) | control has room |
| D8 | Rime / Glacier / Frozen wording | several | Ice control | KEEP | Round G fixed wording |
| D9 | Selective Blast / Seed of Ruin / Overgrowth | restrained or halved -> speed cuts | Wood control | KEEP | consistent speed wording |
| D10 | Banner | 2 -> 3 chi; Air variant +1 Dex saves | Wood support | REVERT cost (2 chi); KEEP Air variant | support has room |
| D11 | Bolstering Bend | once per short rest | Knowledge utility | REVERT | a once-per-X clause on a Bend line |
| D12 | Hit and Run / Evasive Ward | move -> slow; self+ally -> ally | Air mobility | KEEP | clear text, control/support transfer |
| E1 | Air Master smaller Stride | new | Air mobility | REVERT (limit) | owner rule; 0.98 x top |
| E2 | No Medium armour | Earth/Metal Light only | survivability | OWNER (card 1: Light + Medium, chain shirt) | limit, flavour |
| E3 | Weaver second Bend list three utilities until L15 | new limit | Weaver utility | REVERT (limit) | owner rule; 0.87 x top |
| E4 | Weaver E3 card riders (Explosion, Meteor, ally moves, heals, Antimagic, Sap, Luck, Time, Magnetism, Deepening +1) | buffs and transfers | Weaver support/control floors | KEEP | buffs |
| E5 | Fire E2 flat thp gifts (Plasma, Ash, Arcana, Dragon, Gravity, Fold) | new | L5 support | KEEP | buffs |
| E6 | Dragon fear DC ladder | DC -1 / equal / +5 | Dragon control | ADJUST (Blast DC, +2 at the apex) | a three-step DC ladder; passes |
| E7 | Sand Scour / Dune Walker / Dust Devil | moved halving, lost prone | Sand control | KEEP | clean |
| F1 | Hardy | 1 per level -> 2 per 3 levels (rounded up) | Metal/Trickery survivability | REVERT | survivability has room; rounding was fiddly |
| F2 | Fold movement cost | new | Space mobility | REVERT | mobility has room |
| F3 | Blade Swarm / Crimson Strings thp | new | support floors | KEEP | buffs |
| F4 | Perfect Pitch | half PB -> a third of PB | Sound damage | KEEP | damage tight (Sound 1.035 x top) |
| G1 | Wood bolt effect | -5 ft; L5-6 ally gift; halved L5-10 | Wood L5 floors | ADJUST (-10 ft, no gates) | level gates were fiddly; L5 still above the lowest class |
| G2 | Water bolt effect | -10 ft -> -5 ft | Water L2 control | KEEP | clean |
| G3 | Glacier apex / Mend L17 / Healing Blast L17 | ally +2 -> +1; no L17 step | support | KEEP | clean |
| G4 | Blood Strung / Ward Twist / apex | speed -10, 10 ft, once per combat | Blood | KEEP | clean |
| G5 | Vanguard apex 10 ft | always -> within 10 ft | War support | OWNER (card 5: proposed text, all allies PB, Apex always doubled) | part of card 5 |
| G6 | Prism Skin | speed 0 -> -30 ft | Glass control | ADJUST (speed 0, as Pocket Space) | one wording for one effect; passes |
| G7 | Air bolt -1 from L5 | new | Air control | KEEP | buff |
| G8 | Sound Resonance ally +1 / Boom / Mimic +PB | new and trims | Sound/Trickery | KEEP | reworked |
| G9 | Ash Twist -1 / Warding Circle -1 | -2 -> -1 | control/support | KEEP | damage-side Imprints |
| H1 | Lash, Air variant | 10 -> 5 ft | Weaver mobility | KEEP | small |
| H2 | Through the Mass | speed 0 -> halved | Gravitation control | KEEP | clean |
| I1 | Illusion Twist PB penalty / Smoke -5 ft / Tempered Mend +1 / Acoustics | penalties and trims | Weaver edges | KEEP | clean |
| I2 | Sound Resonance L5-10 -5 ft | new, level-gated | Sound control | ADJUST (every level) | level gate removed; passes |
| I3 | Mirage thp / Equilibrium thp / Weaver Body thp | new | floors | OWNER (card 9: keep) | compensations for Hardy |
| K1 | Stoneheart speed -10 ft | new | Earth-first control | KEEP | buff |

## Damage and survivability cells still under 0.85 of the mean (all above the 0.8 floor)

23 cells after Round M (38 before): master-metal-war-spearhead L8 damage ratio 0.836; master-metal-war-marshal L8 damage ratio 0.836; master-metal-war-marshal L15 damage ratio 0.828; master-metal-war-marshal L18 damage ratio 0.822; master-water-blood-marionette L8 damage ratio 0.824; master-wood-knowledge-archivist L8 damage ratio 0.808; master-wood-knowledge-seer L8 damage ratio 0.808; master-air-trickery-mimic L8 damage ratio 0.808; master-air-trickery-mimic L11 damage ratio 0.808; weaver-water-air L18 damage ratio 0.82; weaver-wood-air L15 damage ratio 0.834; weaver-wood-fire L15 damage ratio 0.834; weaver-wood-fire L15 survivability ratio 0.833; weaver-earth-metal L5 survivability ratio 0.842; weaver-air-metal L18 damage ratio 0.844; weaver-wood-water L15 damage ratio 0.839; weaver-wood-water L15 survivability ratio 0.831; spirit-chassis L5 survivability ratio 0.838; spirit-chassis L15 survivability ratio 0.822; spirit-chassis L18 survivability ratio 0.841; spirit-light L5 survivability ratio 0.838; spirit-dark L5 survivability ratio 0.828; spirit-both L5 survivability ratio 0.838. They are the low end of the class (War, Knowledge and Trickery damage at L8-L11, Wood-first Weavers at L15, the Spirit's Light armour at L5); none was created by Round M, and lifting them is new design, not a review of old changes.
