# v2 six-axis scores: Artificer

Six-axis scores of the four Artificer builds (script: scripts/sim-builds-artificer.mjs, file src/sim/v2/builds/artificer.json). Prepared spells = level/2 + Int modifier, infusions modelled as AC (Enhanced Defense, Repulsion Shield), Enhanced Arcane Focus or Weapon, Boots of the Winding Path (10), Homunculus (14).

| build | level | damage | survivability | support | control | mobility | utility |
|---|---|---|---|---|---|---|---|
| artificer-alchemist | 2 | 4.4 | 9.4 | 0.7 | 0.0 | 0.0 | 9.5 |
| artificer-alchemist | 5 | 12.0 | 20.8 | 3.4 | 1.2 | 0.2 | 13.2 |
| artificer-alchemist | 8 | 13.1 | 34.7 | 9.1 | 11.9 | 0.2 | 15.2 |
| artificer-alchemist | 11 | 19.4 | 50.3 | 19.0 | 41.3 | 4.7 | 17.7 |
| artificer-alchemist | 15 | 24.7 | 76.6 | 28.8 | 56.5 | 6.0 | 23.2 |
| artificer-alchemist | 18 | 31.9 | 93.6 | 35.8 | 70.0 | 6.9 | 25.2 |
| artificer-armorer | 2 | 4.0 | 9.4 | 0.7 | 0.0 | 0.0 | 9.5 |
| artificer-armorer | 5 | 12.4 | 21.0 | 3.8 | 3.6 | 0.0 | 13.0 |
| artificer-armorer | 8 | 13.9 | 35.2 | 9.3 | 14.4 | 0.0 | 15.0 |
| artificer-armorer | 11 | 19.6 | 51.7 | 18.6 | 45.7 | 4.5 | 17.0 |
| artificer-armorer | 15 | 27.5 | 76.1 | 25.1 | 67.9 | 5.8 | 20.5 |
| artificer-armorer | 18 | 33.3 | 93.6 | 32.4 | 86.1 | 6.7 | 22.5 |
| artificer-artillerist | 2 | 4.3 | 9.4 | 0.7 | 0.0 | 0.0 | 9.5 |
| artificer-artillerist | 5 | 19.8 | 23.9 | 14.0 | 0.7 | 0.0 | 13.0 |
| artificer-artillerist | 8 | 20.6 | 38.0 | 20.7 | 11.3 | 0.0 | 15.0 |
| artificer-artillerist | 11 | 30.4 | 53.2 | 30.0 | 40.4 | 4.5 | 16.5 |
| artificer-artillerist | 15 | 43.2 | 76.6 | 56.5 | 55.0 | 5.8 | 20.0 |
| artificer-artillerist | 18 | 48.1 | 94.7 | 65.4 | 66.0 | 6.7 | 22.0 |
| artificer-battle-smith | 2 | 4.0 | 9.4 | 0.7 | 0.0 | 0.0 | 9.5 |
| artificer-battle-smith | 5 | 19.6 | 22.7 | 6.0 | 2.8 | 0.0 | 13.0 |
| artificer-battle-smith | 8 | 21.3 | 37.8 | 12.6 | 15.9 | 0.0 | 15.0 |
| artificer-battle-smith | 11 | 26.9 | 53.2 | 23.1 | 45.9 | 4.5 | 16.5 |
| artificer-battle-smith | 15 | 33.6 | 76.6 | 31.0 | 66.3 | 5.8 | 20.0 |
| artificer-battle-smith | 18 | 39.2 | 94.7 | 40.3 | 80.8 | 6.7 | 22.0 |

Numbers trusted least:
- Artillerist support 65 and damage 48 at L18: Protector and two cannons (x2 at 15) are generous.
- Armorer control 86 at L18: mostly the always-prepared Wall of Force, Hypnotic Pattern, Lightning Bolt; Thunder Gauntlets control is a guess.
- Alchemist elixir support (average of the d6 table).
- Spell-Storing Item as Web x 2 x Int uses.
- Survivability ~94 at L18 for all four: AC 20 plus the survivability cap gap.

Core-code gaps worked around: pact slots top out at 5th level so Mystic Arcanum is a pooled feature; riders apply once per spell (Agonizing Blast scaled by beams); the survivability features cap and maxPerFight are modelled as is.
