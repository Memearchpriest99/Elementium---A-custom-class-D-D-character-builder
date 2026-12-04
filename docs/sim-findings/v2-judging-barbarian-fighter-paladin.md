# Independent judging: Barbarian, Fighter, Paladin (28 builds)

Judge read `src/data/5e/classes.json` and the build JSON, not the authors' notes. Numbers are `score (ratio to baseline mean)`; "L11" etc. are character levels. Fixes live in `scripts/sim-builds-{barbarian,fighter,paladin}.mjs` (regenerate, `node scripts/sim-builds-core-migrate.mjs`, prettier). The `spec`, `rules` and `evaluate` tests are green.

## Fixes applied (18 changes)

| Build | Issue | Evidence | Action | Before -> after |
|---|---|---|---|---|
| Storm Herald | Sea dice scale at 5/10/15; text is 1d6, 2d6 at 10, 3d6 at 15, 4d6 at 20 | "1d6 lightning damage ... 2d6 at 10th level, 3d6 at 15th level" | dice step fixed | damage L5 21.5->20.3 (1.52->1.44), L11 27.4->25.8 |
| Storm Herald | Storm Soul lightning resistance valued as 10% of all damage (`incoming/10`); resistance halves one type of the 10% that is not physical | "resistance to lightning damage" | `cut 0.01`; Shielding Storm support 0.05 -> 0.02 x incoming | surv L11 74.7->63.8 (1.18->1.00), L18 188->156 (1.51->1.25) |
| Battlerager | Spiked armor is medium armor (14 + Dex max 2), not "AC 18, no Fast Movement"; Rage and Fast Movement work in non-heavy armor; a two-handed greatsword excludes the shield | Rage: "if you aren't wearing heavy armor" | AC 18 -> 16, speed 40 from L5 | surv L11 74.0->63.9 (1.17->1.01); mobility L11 4.0->4.7 |
| Battlerager | Battlerager Charge and Spiked Retribution work only while raging, were always on | "while you are raging" | times rage coverage `min(1, rages / encounters)` | mobility L18 4.0->6.0 mostly from the speed fix |
| Barbarian (all 9) | Relentless Rage sourced as "drops to 2 x level HP" (2024 text); the 2014 text is 1 HP | "you drop to 1 hit point instead" | `level*0.17` -> `level*0.04` | Berserker surv L18 164->159 (with other Berserker fixes) |
| Barbarian (all 9) | Primal Knowledge second skill at 10 missing | "and again at 10th level" | added feature | utility +1 from L10 (Berserker L11 3.5->4.5, 0.28->0.36) |
| Berserker | Frenzy attack lacked the Rage damage bonus | Rage: "+2 bonus to the damage roll" on melee Str attacks | damage `(strike + hit*RB) * 2/3 * coverage` | damage L5 21.6->22.1, L18 37.3->39.1 |
| Berserker | Intimidating Presence DC uses Charisma (dump stat, -1); model used the generic secondary +2 | "DC equal to 8 + your proficiency bonus + your Charisma modifier" | pFail -> `clamp((6+prof-tgtSave)/20)` | control L11 6.3->3.6 (0.30->0.17) |
| Purple Dragon Knight | Rallying Cry (support) and Second Wind (survivability) are one use of one pool but counted as two plays, so each got half the pool | "When you use your Second Wind feature, you can choose up to three creatures" | `play: second-wind` on both | support L11 3.1->5.9 (0.23->0.42), L18 8.2->13.9; surv L11 70.6->73.1 |
| Purple Dragon Knight | Inspiring Surge multiplied `allyPerAttack` (already expected damage) by `allyHit` | allyPerAttack = allyDpr / attacks | `allyHit` dropped | in the support row above |
| Samurai | Tireless Spirit stacked a full extra use a fight on 3 Fighting Spirit a day (1.5 uses a fight); the regain only fills an empty pool, so the combined rate is at most 1 a fight | "regain one use of Fighting Spirit when you roll initiative with none left" | pool 1 -> 0.5 per encounter | damage L11 34.1->32.5 (1.43->1.36), L18 41.5->39.9 |
| Echo Knight | Legion of One regain: same stacking | "when you roll initiative and have no uses of Unleash Incarnation left" | pool = 1 - Con uses / 6 fights | damage L18 38.2->36.3 |
| Arcane Archer, Battle Master | Ever-Ready Shot and Relentless: same stacking | same wording | pool 1 -> 0.5 | AA control L15 8.4->6.3, damage L18 35.0->34.1; BM damage L18 37.7->37.2 |
| Psi Warrior | Telekinetic Movement missing; Psionic Strike used one attack's hit chance although the die is spent after a hit | "immediately after you hit a target" | added mobility 1.5 + utility 1; damage uses P(any hit) | mobility L11 3.0->4.5 (0.52->0.77), utility L11 2.0->3.0, damage L11 30.4->30.9 |
| Rune Knight | Storm Rune (a reaction giving advantage or disadvantage each round for a minute) worth 0.05 enemyDpr | text | control 0.1 enemyDpr | control L15 26.4->31.2 (0.85->1.00) |
| Ancients | Aura of Warding assumed 30% of damage is spell damage, above the whole `saveShare` (25%) | model constant | 0.3 -> 0.2 (cut 0.15 -> 0.10) | surv L11 112->104 (1.77->1.64), support L11 33.4->30.7 |
| Conquest | Guided Strike turned a miss into a hit but paid `strike`, not the damage of a hit | "+10 bonus to the roll ... after you see the roll" | `strike*(1-hit)/hit` | damage +0.2 |
| Redemption | Rebuke the Violent deals damage back, but was valued as control (damage denied) | "takes radiant damage equal to the damage it just dealt" | moved to damage | damage L11 27.0->29.0 (1.13->1.22), control 12.5->10.5 (0.60->0.50) |

## Verdicts with no change

| Build | Verdict |
|---|---|
| Fighter Champion | Anchor, within spec. Survivor at L18 (3.6 a round) fair. |
| Battle Master | Damage fair (1.33 vs Champion 1.29 at L11). Control 0.08 and support 0.08 are low, but a table-ready BM is not a controller. Accept. |
| Eldritch Knight | War Magic 0.15 strike is stingy but only cantrip rounds use it; survivability 1.22-1.48 (Shield, AC 20) matches experience. |
| Cavalier, Echo Knight, Arcane Archer | Accept. Echo has no flanking (not core 5e). |
| Totem Warrior (Wolf), Ancestral Guardian, Zealot, Beast, Wild Magic, Giant | Expressions match the text. Wild Magic blend is the least checkable. |
| Devotion, Vengeance, Oathbreaker, Crown, Glory, Watchers | Expressions match the text. Vengeance damage +8% at L5, +25% at L15 over Devotion: "damage-leaning" holds. Oathbreaker L15 physical resistance 0.25 fair. |

## Unresolved (orchestrator)

1. **Barbarian AC.** The anchor gives AC 16/17/18 "with a shield" next to a two-handed greatsword (die 7); without the shield it is 14/15/16. Left (anchor, same shape as the Champion). Dropping 2 AC would cost Barbarian survivability about 15% (ratio 1.0 -> 0.85 at L11).
2. **Rage vs Hill Rune.** Rage cut is 0.5 x 0.9 = 0.45; Hill Rune, the same physical resistance for a minute, is `1/3`. Raising it would push Rune Knight survivability (already 1.51 at L11, 1.87 at L15) toward 2.2. The real drivers are AC 20 (plate + shield from L5) and Cloud Rune counted as a whole attack prevented. Rune Knight L15-18 survivability 1.7-1.9 is more than 30% above the Barbarian (1.1-1.3), against "Barbarian is the tank".
3. **Barbarian survivability is about 1.0 of baseline at L5-L11**: Reckless Attack (-0.175 cut at half the turns) cancels most of Rage's uptime-weighted 0.225. A model decision (Reckless usage, rage coverage of 3 rages for 6 fights).
4. **Paladin survivability and support are 1.4-1.6x and 1.8-2.4x baseline for all nine oaths** (AC 20 at L5, the save aura counted for self and three allies, Bless/Aid, Lay on Hands). Common experience: durable, good aura, not 2x on support.
5. **Zealot Rage beyond Death** `0.08*hp` a round gives +28% survivability at L15; the text keeps you up only while the rage lasts and three failed death saves still kill when it ends.
6. **Berserker exhaustion** is not charged (one level per rage); Berserker damage 1.2-1.5 is the top Barbarian result.
7. Pool-share limitation: Crown's Turn the Tide (one use for support and survivability) shares the Channel pool with Champion Challenge, so each axis gets a third; the heal should get half on both axes.

## Five least trustworthy builds now

1. Rune Knight (stacked runes, Hill 1/3 vs Rage 0.45, Cloud Rune as a full attack prevented).
2. Barbarian Wild Magic (the d8 table averaged into one blend).
3. Paladin Crown and Redemption (damage-transfer auras valued as support at no cost to the Paladin; Rebuke assumes half the attacks aimed at allies).
4. Battle Master (maneuver use split by hand-set `poolShare`; control and support near zero for the tactics class).
5. Barbarian Zealot (Rage beyond Death valuation).
