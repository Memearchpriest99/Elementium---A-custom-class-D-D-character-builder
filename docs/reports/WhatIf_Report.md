# What-if report: the shared Body purchase (Weaver) and a mixed party

Written by `src/sim/whatIf.test.ts`. Both knobs are OFF in every other report. Sustained values; level 14 is not a sim level (the casters' tables are for 2, 5, 8, 11, 15, 18), so the Body is first seen at 15.

## B. Weaver `bodyShared`: the Binding Body line as one purchase with the chassis Body

Beat value of the Body line (damage-equivalent per round, mean of 12 pairs, level 15, with and without the line). OFF = a stand-alone 5-chi play; ON = one 5-chi Body that carries the line, the temporary hit points and the free Twists (5 chi minus three rounds of Twist chi).

| Binding | enemies | OFF total | ON total | ON damage | ON healing | ON support | ON defense |
|---|---:|---:|---:|---:|---:|---:|---:|
| harmony | 1 | 1.49 | 8.26 | 2.15 | 0.62 | 5.48 | 0.27 |
| harmony | 3 | 1.15 | 6.31 | 2.19 | 0.62 | 3.50 | 0.85 |
| tension | 1 | 0.39 | 3.08 | 1.06 | 0.33 | 1.69 | 1.35 |
| tension | 3 | 0.41 | 4.15 | 1.43 | 0.20 | 2.52 | 3.36 |
| fusion | 1 | 0.11 | 1.49 | 0.50 | 0.17 | 0.82 | 0.00 |
| fusion | 3 | 0.12 | 2.24 | 0.58 | 0.17 | 1.50 | 0.00 |

Sensitivity: ON with only half of the Twist chi refunded (`bodyTwistRefund` 0.5), total:

| Binding | 1 enemy | 3 enemies |
|---|---:|---:|
| harmony | 2.71 | 2.50 |
| tension | 1.23 | 1.27 |
| fusion | 0.56 | 0.63 |

Peak ratio to the yardsticks (largest over 12 pairs and four Deepening layouts):

| Binding | level | enemies | damage OFF | damage ON | support OFF | support ON | healing OFF | healing ON |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| none | 15 | 1 | 1.27 | 1.27 | 1.05 | 1.05 | 0.29 | 0.29 |
| none | 15 | 3 | 1.12 | 1.12 | 0.93 | 0.93 | 0.29 | 0.29 |
| none | 18 | 1 | 1.21 | 1.21 | 1.11 | 1.11 | 0.28 | 0.28 |
| none | 18 | 3 | 1.00 | 1.00 | 0.98 | 0.98 | 0.28 | 0.28 |
| harmony | 15 | 1 | 1.33 | 1.41 | 1.07 | 1.37 | 0.38 | 0.47 |
| harmony | 15 | 3 | 1.15 | 1.20 | 0.95 | 1.16 | 0.44 | 0.58 |
| harmony | 18 | 1 | 1.32 | 1.39 | 1.11 | 1.39 | 0.35 | 0.44 |
| harmony | 18 | 3 | 1.04 | 1.08 | 0.98 | 1.22 | 0.41 | 0.52 |
| tension | 15 | 1 | 1.37 | 1.43 | 1.25 | 1.25 | 0.33 | 0.40 |
| tension | 15 | 3 | 1.18 | 1.23 | 1.08 | 1.08 | 0.78 | 0.83 |
| tension | 18 | 1 | 1.32 | 1.39 | 1.34 | 1.36 | 0.33 | 0.40 |
| tension | 18 | 3 | 1.07 | 1.11 | 1.12 | 1.15 | 0.74 | 0.83 |
| fusion | 15 | 1 | 1.32 | 1.43 | 1.40 | 1.53 | 0.39 | 0.48 |
| fusion | 15 | 3 | 1.14 | 1.22 | 1.09 | 1.09 | 0.39 | 0.48 |
| fusion | 18 | 1 | 1.33 | 1.42 | 1.42 | 1.59 | 0.38 | 0.41 |
| fusion | 18 | 3 | 1.04 | 1.10 | 1.14 | 1.16 | 0.38 | 0.41 |

The same peaks with half of the Twist chi refunded (`bodyTwistRefund` 0.5), a Weaver that Twists on only one lane or not every round:

| Binding | level | enemies | damage | support | healing |
|---|---:|---:|---:|---:|---:|
| harmony | 15 | 1 | 1.40 | 1.07 | 0.45 |
| harmony | 15 | 3 | 1.20 | 0.95 | 0.48 |
| harmony | 18 | 1 | 1.39 | 1.11 | 0.39 |
| harmony | 18 | 3 | 1.08 | 0.98 | 0.44 |
| tension | 15 | 1 | 1.41 | 1.25 | 0.38 |
| tension | 15 | 3 | 1.22 | 1.08 | 0.78 |
| tension | 18 | 1 | 1.39 | 1.34 | 0.36 |
| tension | 18 | 3 | 1.09 | 1.12 | 0.74 |
| fusion | 15 | 1 | 1.41 | 1.40 | 0.45 |
| fusion | 15 | 3 | 1.20 | 1.09 | 0.45 |
| fusion | 18 | 1 | 1.42 | 1.42 | 0.40 |
| fusion | 18 | 3 | 1.10 | 1.14 | 0.40 |

Pure mode against blend (parity table means): OFF 4.7 / 5.0, ON 4.7 / 5.0.

## C. Party mix: one Fighter, one Rogue, one Cleric, one Wizard (averaged over the three allies)

Attack-roll damage per ally and the gain from advantage (damage-weighted), one enemy:

| Level | Fighter-only dpr | mixed dpr | Fighter-only advantage gain | mixed advantage gain |
|---|---:|---:|---:|---:|
| 2 | 7.1 | 4.5 | 0.35 | 0.36 |
| 5 | 16.2 | 9.3 | 0.35 | 0.36 |
| 8 | 17.5 | 10.6 | 0.35 | 0.36 |
| 11 | 26.2 | 15.1 | 0.35 | 0.36 |
| 15 | 27.3 | 16.8 | 0.35 | 0.36 |
| 18 | 27.3 | 17.4 | 0.35 | 0.37 |

Weaver mixes, parity value (damage + healing + support, mean of levels 8-18 and one and three enemies), Fighter-only party against the mixed party, largest swing first:

| Mix | Fighter-only | mixed | change |
|---|---:|---:|---:|
| earth>metal Magnetism | 5.1 | 3.3 | -35% (-1.8) |
| water>earth Growth | 4.5 | 3.7 | -17% (-0.8) |
| air>wood Luck | 4.7 | 4.8 | +3% (+0.1) |
| metal>earth Shielding | 6.5 | 6.5 | +0% (+0.0) |
| earth>wood Roots | 4.8 | 4.8 | +0% (+0.0) |
| wood>earth Control | 5.0 | 5.0 | +0% (+0.0) |
| earth>water Mud | 4.4 | 4.4 | +0% (+0.0) |
| earth>fire Magma/Lava | 5.3 | 5.3 | +0% (+0.0) |
| fire>earth Meteor | 5.2 | 5.2 | +0% (+0.0) |
| air>metal Acoustics | 5.1 | 5.1 | +0% (+0.0) |
| metal>air Antimagic | 4.2 | 4.2 | +0% (+0.0) |
| wood>air Time | 4.2 | 4.2 | +0% (+0.0) |
| air>water Mist | 5.6 | 5.6 | +0% (+0.0) |
| water>air Illusion | 5.4 | 5.4 | +0% (+0.0) |
| air>fire Friction | 4.7 | 4.7 | +0% (+0.0) |
| fire>air Enchantment | 5.0 | 5.0 | +0% (+0.0) |
| metal>water Rust | 5.3 | 5.3 | +0% (+0.0) |
| water>metal Acid | 4.6 | 4.6 | +0% (+0.0) |
| metal>fire Shrapnel | 4.9 | 4.9 | +0% (+0.0) |
| fire>metal Explosion | 4.5 | 4.5 | +0% (+0.0) |
| wood>water Sap | 5.5 | 5.5 | +0% (+0.0) |
| water>wood Life | 5.0 | 5.0 | +0% (+0.0) |
| wood>fire Charcoal | 4.9 | 4.9 | +0% (+0.0) |
| fire>wood Smoke | 6.0 | 6.0 | +0% (+0.0) |
| *mean of 24* | 5.0 | 4.9 | -2% |

Pure mode against blend: Fighter-only 4.7 / 5.0 (1.06), mixed 4.7 / 4.9 (1.04).

Weaver peak ratios (against the six healers' and four damage classes' own numbers under the same party):

| Binding | level | enemies | damage F | damage mixed | support F | support mixed | healing F | healing mixed |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| none | 11 | 1 | 1.09 | 1.09 | 1.01 | 1.12 | 0.31 | 0.31 |
| none | 11 | 3 | 1.10 | 1.10 | 0.87 | 0.96 | 0.31 | 0.31 |
| none | 15 | 1 | 1.27 | 1.27 | 1.05 | 1.12 | 0.29 | 0.29 |
| none | 15 | 3 | 1.12 | 1.12 | 0.93 | 1.00 | 0.29 | 0.29 |
| none | 18 | 1 | 1.21 | 1.21 | 1.11 | 1.17 | 0.28 | 0.28 |
| none | 18 | 3 | 1.00 | 1.00 | 0.98 | 1.04 | 0.28 | 0.28 |
| harmony | 11 | 1 | 1.09 | 1.09 | 1.03 | 1.14 | 0.31 | 0.31 |
| harmony | 11 | 3 | 1.10 | 1.10 | 0.87 | 0.96 | 0.31 | 0.31 |
| harmony | 15 | 1 | 1.33 | 1.33 | 1.07 | 1.15 | 0.38 | 0.38 |
| harmony | 15 | 3 | 1.15 | 1.15 | 0.95 | 1.02 | 0.44 | 0.44 |
| harmony | 18 | 1 | 1.32 | 1.32 | 1.11 | 1.17 | 0.35 | 0.35 |
| harmony | 18 | 3 | 1.04 | 1.04 | 0.98 | 1.04 | 0.41 | 0.41 |
| tension | 11 | 1 | 1.13 | 1.13 | 1.01 | 1.12 | 0.31 | 0.31 |
| tension | 11 | 3 | 1.12 | 1.12 | 0.97 | 1.07 | 0.67 | 0.67 |
| tension | 15 | 1 | 1.37 | 1.37 | 1.25 | 1.34 | 0.33 | 0.33 |
| tension | 15 | 3 | 1.18 | 1.18 | 1.08 | 1.16 | 0.78 | 0.78 |
| tension | 18 | 1 | 1.32 | 1.32 | 1.34 | 1.41 | 0.33 | 0.33 |
| tension | 18 | 3 | 1.07 | 1.07 | 1.12 | 1.18 | 0.74 | 0.74 |
| fusion | 11 | 1 | 1.10 | 1.10 | 1.08 | 1.20 | 0.35 | 0.35 |
| fusion | 11 | 3 | 1.10 | 1.10 | 1.02 | 1.05 | 0.35 | 0.35 |
| fusion | 15 | 1 | 1.32 | 1.32 | 1.40 | 1.49 | 0.39 | 0.39 |
| fusion | 15 | 3 | 1.14 | 1.14 | 1.09 | 1.13 | 0.39 | 0.39 |
| fusion | 18 | 1 | 1.33 | 1.33 | 1.42 | 1.50 | 0.38 | 0.38 |
| fusion | 18 | 3 | 1.04 | 1.04 | 1.14 | 1.16 | 0.38 | 0.38 |

Spirit mixes, gain over the same lean build (damage + healing + support, mean of levels 8-18, one and three enemies):

| Mix | Fighter-only | mixed | change |
|---|---:|---:|---:|
| sacred-blade | 13.5 | 11.2 | -17% (-2.3) |
| tomb | 7.6 | 6.5 | -15% (-1.1) |
| brimstone | 8.3 | 8.4 | +1% (+0.1) |
| storm | 9.5 | 9.6 | +1% (+0.1) |
| stagnation | 12.6 | 12.7 | +1% (+0.1) |
| aurora | 6.1 | 6.1 | 0% (-0.0) |
| creation | 11.8 | 11.8 | 0% (-0.0) |
| vacuum | 5.4 | 5.4 | +0% (+0.0) |
| chains | 1.7 | 1.7 | +0% (+0.0) |
| prism | 8.5 | 8.5 | +0% (+0.0) |
| holy-nova | 15.1 | 15.1 | +0% (+0.0) |
| radiance | 6.0 | 6.0 | +0% (+0.0) |
| mirror | 1.1 | 1.1 | +0% (+0.0) |
| holy-water | 6.3 | 6.3 | +0% (+0.0) |
| cleansing | 6.4 | 6.4 | +0% (+0.0) |
| divination | 14.4 | 14.4 | +0% (+0.0) |
| lotus | 5.9 | 5.9 | +0% (+0.0) |
| lightning | 3.2 | 3.2 | +0% (+0.0) |
| undeath | 3.9 | 3.9 | +0% (+0.0) |
| hellfire | 2.5 | 2.5 | +0% (+0.0) |
| iron-maiden | 2.8 | 2.8 | +0% (+0.0) |
| poison | 8.5 | 8.5 | +0% (+0.0) |
| fungus | 16.6 | 16.6 | +0% (+0.0) |
| blight | 4.8 | 4.8 | +0% (+0.0) |

Master Calling support, sustained, one enemy, ratio to the mean of the six support yardsticks:

| Calling | party | L2 | L5 | L8 | L11 | L15 | L18 |
|---|---|---:|---:|---:|---:|---:|---:|
| Water Ice | Fighters | 1.50 | 1.34 | 1.14 | 1.31 | 1.29 | 1.17 |
| Water Ice | mixed | 1.84 | 1.61 | 1.27 | 1.42 | 1.34 | 1.20 |
| Water Blood | Fighters | 1.50 | 1.08 | 0.99 | 1.14 | 1.11 | 1.24 |
| Water Blood | mixed | 1.84 | 1.30 | 1.11 | 1.24 | 1.16 | 1.29 |
| Air Trickery | Fighters | 1.50 | 1.08 | 0.96 | 0.92 | 0.97 | 0.92 |
| Air Trickery | mixed | 1.84 | 1.27 | 1.07 | 1.06 | 1.02 | 0.97 |
| Earth Space | Fighters | 2.00 | 1.34 | 1.18 | 1.19 | 1.11 | 1.11 |
| Earth Space | mixed | 2.46 | 1.61 | 1.32 | 1.32 | 1.19 | 1.17 |
