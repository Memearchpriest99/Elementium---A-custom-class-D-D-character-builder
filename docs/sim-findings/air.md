# Air Callings and the Monk defender

Read when tuning Air or its Callings. Code: `src/sim/airPlays.ts`, `airReport.ts`, `air.test.ts` (writes `docs/reports/Air_Report.md`). Calling text: `masterCalling.json` (Sound, Trickery).

- Air = `AIR_BASE_BUILD` (Slipstream, Mobility clump, Boundary, wind clump: Chain Lightning, Lightning Strike, Tornado, Thunderclap, Windshear Ward), studded leather (AC 12 + Dex). Damage held against the mean of Monk and Sorcerer, durability against Monk (`MONK_DEFENDER`: unarmored, Patient Defense, Deflect Missiles) and Fighter, support against the six.
- **Evasion** counts as damage not taken (Windshear Ward's miss, Eye of the Storm, Mirage's disadvantage).
- **Sound** (damage): sustained 1.10/1.11/1.42/1.51/1.41x the Monk-Sorcerer mean at L5-18 (tree alone 0.84/0.80/1.07/1.19/1.09x). **Trickery** (evasion and support): no damage of its own, support 0.9-1.1x the six, three-enemy durability 0.96/0.62/0.65x at L5/8/11.
- **Master-ring nudges applied (user approved):** Windshear Ward's miss once per combat; Thunderclap 2d8; Tornado 5d6+5d6.
- **Open:** one-enemy durability saturates from L15 (Ward alone loses 30-33% like a Fighter, Ward + Body + Eye of the Storm 0%; not a recast artifact, see `spirit.md`); three-enemy damage is 1.1-1.5x the yardstick for Air's tree.
