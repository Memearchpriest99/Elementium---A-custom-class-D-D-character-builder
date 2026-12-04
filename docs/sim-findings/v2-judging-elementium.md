# Judging the Elementium six-axis model (model error vs real shortfall)

Independent pass over `src/sim/v2/elementium/` (design text and data untouched). Ratios are build / class-weighted baseline, min / median / max over the 36 builds.

## Before and after (all 216 rows failed before, 216 still fail: no build reaches the band on all six axes)

| Level | Axis | Before (min/med/max) | After (min/med/max) |
|---|---|---|---|
| 2 | damage / surv / supp / ctrl / mob / util | 1.01/1.08/1.08, 0.75/0.89/0.98, 0/0/0, 0/0/1.17, 0/0/0, 0.78/0.78/1.04 | same, same, 0/0/0, 0/0/1.17, 0/0/0, 0.78/0.96/1.39 |
| 5 | damage | 0.95/0.99/1.66 | 0.95/0.99/1.66 |
| 5 | survivability | 0.84/0.95/1.26 | 0.83/0.97/1.26 |
| 5 | support | 0/0/4.09 | 0/0.39/3.78 |
| 5 | control | 0/0.70/1.69 | 0/0.84/3.05 |
| 5 | mobility | 0/0/2.23 | 0/0/2.23 |
| 5 | utility | 0.57/0.80/0.86 | 0.57/1.03/1.26 |
| 8 | damage | 0.81/1.00/1.88 | 0.81/0.99/2.04 |
| 8 | survivability | 0.86/1.03/1.26 | 0.88/1.03/1.41 |
| 8 | support | 0/1.01/4.78 | 0/1.08/4.18 |
| 8 | control | 0/0.61/2.31 | 0/0.61/2.31 |
| 8 | mobility | 0/0/4.28 | 0/0/4.28 |
| 8 | utility | 0.53/0.72/1.11 | 0.63/0.96/1.25 |
| 11 | damage | 0.76/1.05/1.83 | 0.78/1.06/1.83 |
| 11 | survivability | 0.85/1.04/1.29 | 0.88/1.11/1.41 |
| 11 | support | 0/0.93/4.83 | 0/1.04/3.93 |
| 11 | control | 0/0.62/1.93 | 0/0.68/2.02 |
| 11 | mobility | 0/0/2.88 | 0/0/2.88 |
| 11 | utility | 0.44/0.59/1.19 | 0.55/0.79/1.31 |
| 15 | damage | 0.82/1.11/2.40 | 0.83/1.11/2.65 |
| 15 | survivability | 0.77/1.00/1.08 | 0.80/1.00/1.26 |
| 15 | support | 0/1.30/4.73 | 0.03/1.53/4.69 |
| 15 | control | 0/1.05/2.37 | 0/1.20/2.42 |
| 15 | mobility | 0/0/2.61 | 0/0.07/3.47 |
| 15 | utility | 0.38/0.55/1.14 | 0.48/0.76/1.25 |
| 18 | damage | 0.79/1.10/2.40 | 0.80/1.09/2.64 |
| 18 | survivability | 0.82/1.00/1.06 | 0.79/1.25/3.55 |
| 18 | support | 0/1.12/4.72 | 0.03/1.67/4.42 |
| 18 | control | 0.33/0.74/1.68 | 0.33/0.88/1.99 |
| 18 | mobility | 0/0/2.95 | 0/0.13/3.71 |
| 18 | utility | 0.46/0.56/1.02 | 0.59/0.71/1.11 |

Out-of-band cells over 216 rows after the fixes (below / in / above 0.8-1.2): damage 2/160/54, survivability 6/163/47, support 115/19/82, control 113/50/53, mobility 191/7/18, utility 87/109/20.

## Verdict table

| # | Item | Problem | Evidence | Fix |
|---|---|---|---|---|
| 1 | Redirect (L9) | Not modelled at all | `elementium.json` "Elemental Ward Improvement ... A Redirect costs 3 chi ... equal or exceed that attack roll ... you take no damage and ... turn it on a creature" | Ward at L9+ becomes `Elemental Ward (Redirect)`: chance MATCH (share of incoming damage of the character's element types) of a 3-chi Redirect (success chance from the real d20 + prof + mod vs `enemyAtk` / `enemyDc`, macros `RDA`, `RDS`), else the 1-chi Ward. Survivability = prevented hit, damage = reflected hit x 0.5. Chi cost `1 + 2 MATCH` |
| 2 | Ward prof bonus | Used a flat half of prof, but a Fire/Light/Dark character matches 3-8% of benchmark damage, Earth/Metal 75% | "reduce it by an additional amount equal to your proficiency bonus" if the type is one the elements deal | `$MATCH` macro from `types.ts` (type shares of the benchmark enemy, convention documented there) in `WARD`, `WARDS`, `WARDF` |
| 3 | Ally Ward (`$WARDS`) | Divided the hit by `enemyHit` and ignored the chance an ally is hit; roughly 2.4x too high, drove Wood support to 4x | Protector's Ward and Ward Twists protect one hit per Reaction | `WARDS = (1 - (1 - 0.75 enemyHit)^2) x min(ward, hit)` |
| 4 | Elemental Resistance L6 | Flat 0.1 incoming for every element, 0.15 physical | "choose one of those types" | A `cut` of half the chosen type's share (Earth/Metal 0.14, Fire 0.04, Wood/Air/Water about 0.1) |
| 5 | One with the Element L18 | Same flat value as resistance although the text is **immunity to every type** of the element (Earth/Metal: bludgeoning, piercing, slashing) | "you are immune to all of them" | `cut` of the full share of the element's types (0.75 for Earth/Metal, Weaver picks its better element) |
| 6 | Bend | No mobility; no credit for senses, stealth, light | per-element lists in `elementBending.elements` (Earth senses creatures, Wood senses plants, Dark cloaks in shadow) | +0.5 to +1 utility per element where a Bend is a sense or stealth feature |
| 7 | Lasting casts with a free first use | The free first cast and the paid cast had different names, so the engine let both run (a second beast, swarm, cry or sandstorm in the same fight) | "you can have only one at a time" in every Signature | Same feature name, two pools: the lock by name now applies |
| 8 | Lasting casts | Every lasting cast was tagged concentration, so a node Conjure blocked the Beast, a Rime blocked a Signature | The class has no concentration | Concentration only when a piece asks for it |
| 9 | Vanguard's Cry | Temporary hit points counted as a fresh pool every round and above what allies take | "gain temporary hit points equal to your Elementium level plus your Constitution modifier" | Once per fight, capped at 0.75 x enemy hits over the fight |
| 10 | Master Twists | All 16 Twists (Bolt / Blast / Ward, 1 more chi) were missing except fragments; Ward Twists for allies (Blade 30 ft, Animal beast, Blood, War) absent. "Ward and move" (Blood) gave ally Ward support it does not have | e.g. blade twist "the Ward can protect an ally within 30 feet instead of you" | Every Twist valued per sub-element as a chi-costed rider or Ward / Blast variant (`master.ts`) |
| 11 | Master Body and Apex | Body lines (aura, no-chi, mobility, resistances) and Apexes valued only for Beast, Swarm, Ashfall, Breath, Mirage | `masterCalling.json` body.text, apex.text | Body lines go into `extras.body` (per round of Body); Apex lines are passive pieces from L15 |
| 12 | Imprints | Replaced by a flat factor 1.15 / 1.25 on every axis, plus a few explicit lines (one of which counted blades wrong) | `imprints.*.trait/body/apex` | All 45 Imprints valued line by line (trait L10, body L14, apex L15); factor removed |
| 13 | Aegis imprint | `acValue * (1 + (prof >= 4))`: gave +2 AC with two blades; text is +1 with two blades, +2 with four, and a Master has at most three | "with four or more blades, +2" | `count >= 4 ? 2 : count >= 2 ? 1 : 0` |
| 14 | Plasma | Body halves the Body temporary hit points; ignored | "temporary hit points you gain ... are halved" | Negative body survivability |
| 15 | Dragon's Breath | Body "ready again on 4, 5 or 6" ignored; Wings of fire (fly) ignored | deepening.text, body.text | 2 uses a fight in Body from L14; fly mobility 6 from L7 |
| 16 | Mobility nodes | Stormstep valued as one 15 ft teleport (1.5); rubric is 15 ft x uses a fight / 10; Windshear Ward moves up to your speed but gave no mobility; Radiant Body teleport 1.5 | node text | 4.5, 3, 4 |
| 17 | Weaver Bend | One utility point for two mix cards with one Bend line each | `weaverCalling.json` mixes[].bend | 3 utility (+0.5 mobility for wood>air, earth>wood, air>fire) |
| 18 | Tree node table | 194 nodes checked against tags: every node tagged Support / Mobility / Utility / Control / Healing / Summoning (and every `*-mobility`, `*-support`, `*-utility`, `*-healing`, `*-control` clump node) reaches its axis; Fire, Air, Wood, Light Boundary and mastery nodes (52) read one by one; 4 mis-valued (row 16), no zero or wrong-axis node found | script over `abilities.json` vs `nodeAxes.json` | none beyond row 16 |
| 19 | Weaver, Spirit | Already carry Twists, modes, Mantles, taste; not modelled by design: Binding body lines, Spirit Body forms, Equilibrium drain | file headers of `weaver.ts`, `spirit.ts` | left (small) |
| 20 | Paths | `buildPath` is a maximiser inside the own element: Fire Master takes the Fire damage clump, Boundary and all 9 mastery nodes plus 9-10 inner nodes (no mobility, no support node); Air Master takes all 8 Air mobility nodes; Wood takes the Support clump; Light/Spirit the Utility clump | node counts per build at L20 | not changed; reported below |

Counts of model errors fixed: base class 8 (rows 1-6, 9 partly, 16), engine/kit 2 (7, 8), Master Calling 5 (10-15 plus row 9), tree nodes 3 nodes (row 16), Weaver 1 (17). Not fixed, flagged as estimates: Master Imprint and Body numbers are estimates (listed per line in `master.ts`); the type-share convention (`types.ts`, bps 0.75) drives rows 2, 4, 5 and the Redirect.

## Real design shortfalls that remain (ranked)

1. **Mobility**: median 0 at every level (191 of 216 rows below 0.8; baseline 0.9 at L2 to 7.8 at L18). Only Air builds, Space, and a few Imprints reach it. Needs an inner-band or base-class mobility source (a Bend or Bolt feature), for every Calling.
2. **Support at low levels and for non-Wood/Metal builds**: 0 at L2 for all, median 0.39 at L5; a build with no ally-facing node (Fire, Earth, Air, Dark, Light chassis) sits at 0 to 0.3 until L11. Wood Animal/Knowledge and Metal War are 3 to 4x the baseline at L5-L11 (Protector's Ward on allies, Vanguard's Cry): the spread is the problem, from 0 to 4x.
3. **Control**: Metal, Earth Gravitation, Ice at 1.7-2.3x from L8, Wood and Fire plasma/dragon at 0.4-0.7x. Median 0.6-0.7 at L5-L11.
4. **Utility**: median 0.71-0.96 now; Fire, Earth, Air (no utility Calling line) end at 0.5-0.6 from L8.
5. **Damage overshoot**: Fire (Ash, Dragon) 2.0-2.6x from L8, Earth/Air 1.4-1.9x; the representative path takes all damage nodes, so this is the specialist ceiling, not a mid-optimised player.
6. **Survivability L18 overshoot for Earth and Metal** (and Weaver pairs with them): 3.2-3.5x because One with the Element is immunity to bludgeoning, piercing and slashing (cut 0.75 under the 0.75 weapon-share convention). It is a texts issue, not a model one: any value of the share above 0.4 puts the build over the band.
7. **L2 control and utility are fine; L2 support, mobility 0** is inherited from item 1-2.

## Representative path choices (what the builds take)

At L20 (30 points for a Master): 9-10 inner nodes, the whole specialty clump of the own element (Fire damage 8, Metal control 7, Earth defence 8, Water healing 8, Wood support 7, Air mobility 8, Light utility 7), the four Boundary nodes, all nine Elemental mastery nodes. A Weaver (20 points) takes 10 inner, 6 and 3 outer nodes, a single Boundary node. Spirit chassis only takes 19 inner nodes and the Light utility clump. No build takes the Fire mobility, Wood mobility or Light mobility entrances a real player might pick; a mobility- or support-minded Fire build is not represented.
