# Weaver Calling: balance report

Written by `src/sim/weaver.test.ts`. Numbers are sustained (the day), single target and three enemies (the latter from level 5). The design is in `docs/design/Weaver_Draft.md`; every number the sim reads is in `WEAVER` and the cards of `weaverPlays.ts`.

## Parity: the four modes of each pair, priced one at a time

Extra value over a Weaver with no Calling: damage + healing + support + damage the defenses prevent (sustained, mean of levels 8, 11, 15, 18 and one and three enemies). "spread" is the largest gap from the pair mean. The draft asks for within about 10%.

| Pair | A | B | A>B | B>A | spread |
|---|---:|---:|---:|---:|---:|
| earth+metal | 4.7 | 4.7 | 5.1 | 6.5 | 23% |
| earth+wood | 4.7 | 4.7 | 4.8 | 5.0 | 3% |
| earth+water | 4.7 | 4.7 | 4.4 | 4.5 | 3% |
| earth+fire | 4.7 | 4.7 | 5.3 | 5.2 | 7% |
| air+metal | 4.7 | 4.7 | 5.1 | 4.2 | 10% |
| air+wood | 4.7 | 4.7 | 4.7 | 4.2 | 9% |
| air+water | 4.7 | 4.7 | 5.6 | 5.4 | 10% |
| air+fire | 4.7 | 4.7 | 4.7 | 5.0 | 4% |
| metal+water | 4.7 | 4.7 | 5.3 | 4.6 | 10% |
| metal+fire | 4.7 | 4.7 | 4.9 | 4.5 | 4% |
| wood+water | 4.7 | 4.7 | 5.5 | 5.0 | 10% |
| wood+fire | 4.7 | 4.7 | 4.9 | 6.0 | 17% |

Same, with no Twists (the free Bolt effects alone):

| Pair | A | B | A>B | B>A | spread |
|---|---:|---:|---:|---:|---:|
| earth+metal | 4.7 | 4.7 | 4.5 | 4.4 | 5% |
| earth+wood | 4.7 | 4.7 | 4.0 | 3.3 | 21% |
| earth+water | 4.7 | 4.7 | 2.0 | 1.9 | 42% |
| earth+fire | 4.7 | 4.7 | 2.0 | 2.0 | 41% |
| air+metal | 4.7 | 4.7 | 3.3 | 3.3 | 18% |
| air+wood | 4.7 | 4.7 | 4.6 | 1.3 | 66% |
| air+water | 4.7 | 4.7 | 2.9 | 1.3 | 61% |
| air+fire | 4.7 | 4.7 | 1.3 | 1.3 | 56% |
| metal+water | 4.7 | 4.7 | 3.7 | 0.5 | 85% |
| metal+fire | 4.7 | 4.7 | 1.1 | 0.7 | 76% |
| wood+water | 4.7 | 4.7 | 0.7 | 3.6 | 81% |
| wood+fire | 4.7 | 4.7 | 3.3 | 2.9 | 26% |

## What each blend is for (share of its extra by axis, level 11, three enemies)

| Mix | role | damage | heal | support | defense |
|---|---|---:|---:|---:|---:|
| earth>metal Magnetism | control | -0.2 | 0.0 | 4.8 | 0.0 |
| metal>earth Shielding | defense | -0.2 | 0.0 | 4.1 | 4.5 |
| earth>wood Roots | control | -0.2 | 0.0 | 2.6 | 0.0 |
| wood>earth Control | control | -0.2 | 0.0 | 2.1 | 0.0 |
| earth>water Mud | control | -0.2 | 0.0 | 1.3 | 0.0 |
| water>earth Growth | support | -0.2 | 0.0 | 2.1 | 0.0 |
| earth>fire Magma/Lava | damage | 3.0 | 0.0 | 1.3 | 0.0 |
| fire>earth Meteor | damage | 3.8 | 0.0 | 1.3 | 0.0 |
| air>metal Acoustics | utility and support | 2.6 | 0.0 | 2.1 | 0.0 |
| metal>air Antimagic | defense | -0.2 | 0.0 | 2.1 | 0.0 |
| air>wood Luck | support | -0.2 | 0.0 | 3.0 | 0.0 |
| wood>air Time | control | -0.2 | 0.0 | 0.9 | 0.0 |
| air>water Mist | defense | -0.2 | 0.0 | 2.0 | 2.0 |
| water>air Illusion | utility | -0.2 | 0.0 | 0.9 | 0.0 |
| air>fire Friction | damage | 3.4 | 0.0 | 0.9 | 0.0 |
| fire>air Enchantment | control | -0.2 | 0.0 | 0.9 | 0.0 |
| metal>water Rust | control | -0.2 | 0.0 | 3.3 | 1.7 |
| water>metal Acid | damage | 4.2 | 0.0 | 0.0 | 0.0 |
| metal>fire Shrapnel | damage and support | 5.2 | 0.0 | 0.0 | 0.0 |
| fire>metal Explosion | damage | 3.6 | 0.0 | 0.4 | 0.0 |
| wood>water Sap | support | -0.2 | 3.2 | 0.4 | 0.0 |
| water>wood Life | healing | -0.2 | 4.6 | 0.0 | 0.0 |
| wood>fire Charcoal | damage and support | 1.8 | 0.0 | 2.1 | 0.0 |
| fire>wood Smoke | control and defense | -0.2 | 0.0 | 2.0 | 2.0 |

## Bindings: what each beat adds (damage-equivalent per round, sustained, mean of the 12 pairs; Deepening offense, offense, defense)

The L10 feature is measured at level 11 against the same Weaver with no Binding, the Body line and the Apex at level 15 against the same Weaver without that beat (the Body line is priced without the Apex). "defense" is damage its Ward and Body stop (Clash costs it).

| Binding | beat | enemies | damage | healing | support | defense | total |
|---|---|---:|---:|---:|---:|---:|---:|
| harmony | feature | 1 | 0.0 | 0.0 | 1.5 | 0.0 | 1.5 |
| harmony | feature | 3 | 0.0 | 0.0 | 0.8 | 0.0 | 0.8 |
| harmony | body | 1 | 1.1 | 0.4 | 0.0 | 0.0 | 1.5 |
| harmony | body | 3 | 1.1 | 0.1 | 0.0 | 0.0 | 1.2 |
| harmony | apex | 1 | 0.1 | 0.2 | 2.0 | 0.2 | 2.3 |
| harmony | apex | 3 | 0.1 | 0.9 | 3.7 | 1.3 | 4.7 |
| tension | feature | 1 | 0.2 | 0.0 | -0.3 | 0.1 | -0.1 |
| tension | feature | 3 | 0.2 | 0.5 | 0.3 | 0.2 | 1.0 |
| tension | body | 1 | 0.3 | 0.1 | 0.0 | 0.0 | 0.4 |
| tension | body | 3 | 0.4 | 0.0 | 0.0 | 0.0 | 0.4 |
| tension | apex | 1 | 0.4 | -0.0 | 1.7 | 0.2 | 2.0 |
| tension | apex | 3 | 0.4 | 0.2 | 1.2 | 0.5 | 1.8 |
| fusion | feature | 1 | 0.0 | 0.1 | 0.3 | 0.0 | 0.4 |
| fusion | feature | 3 | 0.0 | 0.1 | 1.2 | 0.0 | 1.3 |
| fusion | body | 1 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| fusion | body | 3 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| fusion | apex | 1 | 0.0 | 0.2 | 2.2 | 0.0 | 2.4 |
| fusion | apex | 3 | 0.0 | 0.2 | 1.4 | 0.0 | 1.6 |

## Deepening features: a role taken on both elements against the Utility feature on both (ratio points per feature, mean of the 12 pairs)

| Role | level | enemies | damage | healing | support |
|---|---:|---:|---:|---:|---:|
| off | 8 | 1 | 0.02 | 0.00 | 0.00 |
| off | 8 | 3 | 0.01 | 0.00 | 0.00 |
| off | 11 | 1 | 0.03 | 0.00 | 0.00 |
| off | 11 | 3 | 0.02 | 0.00 | 0.00 |
| off | 18 | 1 | 0.03 | 0.00 | 0.00 |
| off | 18 | 3 | 0.02 | 0.00 | 0.00 |
| def | 8 | 1 | 0.00 | 0.01 | 0.02 |
| def | 8 | 3 | 0.00 | 0.01 | 0.02 |
| def | 11 | 1 | 0.00 | 0.01 | 0.04 |
| def | 11 | 3 | 0.00 | 0.01 | 0.03 |
| def | 18 | 1 | 0.00 | 0.01 | 0.03 |
| def | 18 | 3 | 0.00 | 0.01 | 0.03 |

By element (ratio points at level 11 against one enemy, mean over the pairs that have the element): offense is damage, defense is support.

| Element | offense | defense |
|---|---:|---:|
| earth | 0.07 | 0.07 |
| air | 0.04 | 0.08 |
| metal | 0.02 | 0.07 |
| water | 0.06 | 0.08 |
| wood | 0.06 | 0.07 |
| fire | 0.02 | 0.07 |

## Stage 3 changes, before and after

The first draft (a Twist costs +1 chi, no Focus, the first Fusion and Tension Bodies, Breaking Point with a free second Clash a turn) against the adopted rules (Combo, Focus, both-Twists Fusion Body, Clash-free Tension Body, Convergence on Bolts, Breaking Point second Clash once a combat).

| Rules | pure mode | blend | blend / pure |
|---|---:|---:|---:|
| first draft | 2.6 | 3.9 | 1.49 |
| adopted | 4.7 | 5.0 | 1.06 |
| adopted without Focus | 2.6 | 5.0 | 1.90 |
| adopted without Combo | 4.7 | 3.9 | 0.84 |

| Rules | beat | enemies | damage | healing | support | defense | total |
|---|---|---:|---:|---:|---:|---:|---:|
| harmony, first draft | feature | 1 | 0.0 | 0.0 | 1.6 | 0.0 | 1.6 |
| harmony, adopted | feature | 1 | 0.0 | 0.0 | 1.5 | 0.0 | 1.5 |
| harmony, first draft | body | 1 | 0.8 | 0.3 | 0.0 | 0.0 | 1.2 |
| harmony, adopted | body | 1 | 1.1 | 0.4 | 0.0 | 0.0 | 1.5 |
| harmony, first draft | apex | 1 | 0.0 | 0.1 | 3.0 | 0.2 | 3.1 |
| harmony, adopted | apex | 1 | 0.1 | 0.2 | 2.0 | 0.2 | 2.3 |
| tension, first draft | feature | 1 | 0.2 | 0.2 | 0.0 | 0.0 | 0.5 |
| tension, adopted | feature | 1 | 0.2 | 0.0 | -0.3 | 0.1 | -0.1 |
| tension, first draft | body | 1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| tension, adopted | body | 1 | 0.3 | 0.1 | 0.0 | 0.0 | 0.4 |
| tension, first draft | apex | 1 | 0.8 | 0.2 | 1.7 | 0.3 | 2.7 |
| tension, adopted | apex | 1 | 0.4 | -0.0 | 1.7 | 0.2 | 2.0 |
| fusion, first draft | feature | 1 | 0.0 | 0.1 | 1.6 | 0.0 | 1.8 |
| fusion, adopted | feature | 1 | 0.0 | 0.1 | 0.3 | 0.0 | 0.4 |
| fusion, first draft | body | 1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| fusion, adopted | body | 1 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| fusion, first draft | apex | 1 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| fusion, adopted | apex | 1 | 0.0 | 0.2 | 2.2 | 0.0 | 2.4 |
| harmony, first draft | feature | 3 | 0.0 | 0.0 | 0.8 | 0.0 | 0.8 |
| harmony, adopted | feature | 3 | 0.0 | 0.0 | 0.8 | 0.0 | 0.8 |
| harmony, first draft | body | 3 | 0.8 | 0.1 | 0.0 | 0.0 | 0.9 |
| harmony, adopted | body | 3 | 1.1 | 0.1 | 0.0 | 0.0 | 1.2 |
| harmony, first draft | apex | 3 | 0.0 | 0.8 | 4.6 | 1.3 | 5.4 |
| harmony, adopted | apex | 3 | 0.1 | 0.9 | 3.7 | 1.3 | 4.7 |
| tension, first draft | feature | 3 | 0.3 | 0.1 | 0.0 | 0.0 | 0.4 |
| tension, adopted | feature | 3 | 0.2 | 0.5 | 0.3 | 0.2 | 1.0 |
| tension, first draft | body | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| tension, adopted | body | 3 | 0.4 | 0.0 | 0.0 | 0.0 | 0.4 |
| tension, first draft | apex | 3 | 1.0 | 0.2 | 0.2 | 0.2 | 1.5 |
| tension, adopted | apex | 3 | 0.4 | 0.2 | 1.2 | 0.5 | 1.8 |
| fusion, first draft | feature | 3 | 0.0 | 0.0 | 1.2 | 0.0 | 1.2 |
| fusion, adopted | feature | 3 | 0.0 | 0.1 | 1.2 | 0.0 | 1.3 |
| fusion, first draft | body | 3 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 |
| fusion, adopted | body | 3 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| fusion, first draft | apex | 3 | 0.1 | 0.0 | 0.0 | 0.0 | 0.1 |
| fusion, adopted | apex | 3 | 0.0 | 0.2 | 1.4 | 0.0 | 1.6 |

Each Binding at the Apex (largest ratio over the 12 pairs and four Deepening layouts), first draft against adopted:

| Binding | level | enemies | damage draft | damage adopted | support draft | support adopted |
|---|---:|---:|---:|---:|---:|---:|
| harmony | 11 | 1 | 1.09 | 1.09 | 1.03 | 1.03 |
| harmony | 11 | 3 | 1.10 | 1.10 | 0.91 | 0.87 |
| harmony | 15 | 1 | 1.27 | 1.33 | 1.06 | 1.07 |
| harmony | 15 | 3 | 1.12 | 1.15 | 0.96 | 0.95 |
| harmony | 18 | 1 | 1.21 | 1.32 | 1.07 | 1.11 |
| harmony | 18 | 3 | 0.98 | 1.04 | 0.95 | 0.98 |
| tension | 11 | 1 | 1.13 | 1.13 | 1.01 | 1.01 |
| tension | 11 | 3 | 1.12 | 1.12 | 0.91 | 0.97 |
| tension | 15 | 1 | 1.40 | 1.37 | 1.14 | 1.25 |
| tension | 15 | 3 | 1.20 | 1.18 | 0.86 | 1.08 |
| tension | 18 | 1 | 1.36 | 1.32 | 1.12 | 1.34 |
| tension | 18 | 3 | 1.06 | 1.07 | 0.93 | 1.12 |
| fusion | 11 | 1 | 1.10 | 1.10 | 1.13 | 1.08 |
| fusion | 11 | 3 | 1.10 | 1.10 | 1.06 | 1.02 |
| fusion | 15 | 1 | 1.28 | 1.32 | 1.01 | 1.40 |
| fusion | 15 | 3 | 1.12 | 1.14 | 0.91 | 1.09 |
| fusion | 18 | 1 | 1.22 | 1.33 | 1.02 | 1.42 |
| fusion | 18 | 3 | 1.00 | 1.04 | 0.89 | 1.14 |

| Deepening change | role | level | enemies | damage | healing | support |
|---|---|---:|---:|---:|---:|---:|
| half PB (the draft) | off | 11 | 1 | 0.03 | 0.00 | 0.00 |
| half PB (the draft) | off | 11 | 3 | 0.02 | 0.00 | 0.00 |
| half PB (the draft) | off | 18 | 1 | 0.03 | 0.00 | 0.00 |
| half PB (the draft) | off | 18 | 3 | 0.02 | 0.00 | 0.00 |
| half PB (the draft) | def | 11 | 1 | 0.00 | 0.01 | 0.04 |
| half PB (the draft) | def | 11 | 3 | 0.00 | 0.01 | 0.03 |
| half PB (the draft) | def | 18 | 1 | 0.00 | 0.01 | 0.03 |
| half PB (the draft) | def | 18 | 3 | 0.00 | 0.01 | 0.03 |
| full PB | off | 11 | 1 | 0.06 | 0.00 | 0.00 |
| full PB | off | 11 | 3 | 0.04 | 0.00 | 0.00 |
| full PB | off | 18 | 1 | 0.07 | 0.00 | 0.00 |
| full PB | off | 18 | 3 | 0.04 | 0.00 | 0.00 |
| full PB | def | 11 | 1 | 0.00 | 0.01 | 0.07 |
| full PB | def | 11 | 3 | 0.00 | 0.01 | 0.06 |
| full PB | def | 18 | 1 | 0.00 | 0.01 | 0.07 |
| full PB | def | 18 | 3 | 0.00 | 0.01 | 0.06 |

## The whole Calling against the yardsticks (largest ratio over the 12 pairs and four Deepening layouts, sustained)

| Binding | level | enemies | damage | healing | support |
|---|---:|---:|---:|---:|---:|
| chassis (no Calling) | 5 | 1 | 0.84 | 0.00 | 0.83 |
| chassis (no Calling) | 5 | 3 | 0.96 | 0.00 | 0.82 |
| chassis (no Calling) | 8 | 1 | 0.87 | 0.00 | 0.76 |
| chassis (no Calling) | 8 | 3 | 0.92 | 0.00 | 0.72 |
| chassis (no Calling) | 11 | 1 | 0.85 | 0.00 | 0.77 |
| chassis (no Calling) | 11 | 3 | 0.94 | 0.00 | 0.70 |
| chassis (no Calling) | 15 | 1 | 1.01 | 0.00 | 0.69 |
| chassis (no Calling) | 15 | 3 | 0.96 | 0.00 | 0.63 |
| chassis (no Calling) | 18 | 1 | 0.93 | 0.00 | 0.68 |
| chassis (no Calling) | 18 | 3 | 0.82 | 0.00 | 0.62 |
| none | 5 | 1 | 1.06 | 0.88 | 1.11 |
| none | 5 | 3 | 0.98 | 0.88 | 1.20 |
| none | 8 | 1 | 1.10 | 0.50 | 0.99 |
| none | 8 | 3 | 0.97 | 0.50 | 1.00 |
| none | 11 | 1 | 1.09 | 0.31 | 1.01 |
| none | 11 | 3 | 1.10 | 0.31 | 0.87 |
| none | 15 | 1 | 1.27 | 0.29 | 1.05 |
| none | 15 | 3 | 1.12 | 0.29 | 0.93 |
| none | 18 | 1 | 1.21 | 0.28 | 1.11 |
| none | 18 | 3 | 1.00 | 0.28 | 0.98 |
| harmony | 5 | 1 | 1.06 | 0.88 | 1.11 |
| harmony | 5 | 3 | 0.98 | 0.88 | 1.20 |
| harmony | 8 | 1 | 1.10 | 0.50 | 0.99 |
| harmony | 8 | 3 | 0.97 | 0.50 | 1.00 |
| harmony | 11 | 1 | 1.09 | 0.31 | 1.03 |
| harmony | 11 | 3 | 1.10 | 0.31 | 0.87 |
| harmony | 15 | 1 | 1.33 | 0.38 | 1.07 |
| harmony | 15 | 3 | 1.15 | 0.44 | 0.95 |
| harmony | 18 | 1 | 1.32 | 0.35 | 1.11 |
| harmony | 18 | 3 | 1.04 | 0.41 | 0.98 |
| tension | 5 | 1 | 1.06 | 0.88 | 1.11 |
| tension | 5 | 3 | 0.98 | 0.88 | 1.20 |
| tension | 8 | 1 | 1.10 | 0.50 | 0.99 |
| tension | 8 | 3 | 0.97 | 0.50 | 1.00 |
| tension | 11 | 1 | 1.13 | 0.31 | 1.01 |
| tension | 11 | 3 | 1.12 | 0.67 | 0.97 |
| tension | 15 | 1 | 1.37 | 0.33 | 1.25 |
| tension | 15 | 3 | 1.18 | 0.78 | 1.08 |
| tension | 18 | 1 | 1.32 | 0.33 | 1.34 |
| tension | 18 | 3 | 1.07 | 0.74 | 1.12 |
| fusion | 5 | 1 | 1.06 | 0.88 | 1.11 |
| fusion | 5 | 3 | 0.98 | 0.88 | 1.20 |
| fusion | 8 | 1 | 1.10 | 0.50 | 0.99 |
| fusion | 8 | 3 | 0.97 | 0.50 | 1.00 |
| fusion | 11 | 1 | 1.10 | 0.35 | 1.08 |
| fusion | 11 | 3 | 1.10 | 0.35 | 1.02 |
| fusion | 15 | 1 | 1.32 | 0.39 | 1.40 |
| fusion | 15 | 3 | 1.14 | 0.39 | 1.09 |
| fusion | 18 | 1 | 1.33 | 0.38 | 1.42 |
| fusion | 18 | 3 | 1.04 | 0.38 | 1.14 |
