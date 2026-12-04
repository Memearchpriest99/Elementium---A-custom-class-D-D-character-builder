# Fire Callings and the Draconic Sorcerer

Read when tuning Fire or its Callings. Code: `src/sim/firePlays.ts`, `fireReport.ts`, `fire.test.ts` (writes `docs/reports/Fire_Report.md`). Calling text: `masterCalling.json` (Plasma, Ash, Arcana, Dragon).

- Benchmark: a Draconic Sorcerer (damage from the `sorcerer` model, control from Web, Hold Person, Hypnotic Pattern, Banishment, Hold Monster). A Calling's damage counts only where it beats just firing bolts (an action spent on a breath or cloud gives up the bolts).
- **Targets (vs the sorcerer, one enemy):** Plasma burst about 1.5x (glass cannon), Arcana nova about 1.4x (second in damage, sturdier), Ash and Dragon about 1.2-1.3x on nova and control.
- **Nudge applied (user: "a bit too high"):** Searing Bolt 1d4, Cinder Bolts half proficiency bonus, Searing Aftermath a third of level, Plasma one fewer use, Arcana a die per four levels, Dragon on recharge, Ash capped.
- **Why Fire runs high:** class chassis is 55-65% of its day-long damage (L8-18); the tree adds only about +18, each Calling +19 to +39 at L15-18. Level 18 is the weakest for the Callings because the sorcerer's 9th-level slot makes its burst and nova jump about 2x from L15.
