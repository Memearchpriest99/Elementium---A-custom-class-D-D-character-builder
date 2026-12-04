# Independent judging: Monk, Rogue, Ranger (27 builds)

Judged from `src/data/5e/classes.json` feature text and the build JSON, before reading the authors' findings. Numbers are `evaluate(build, {level})`; "ratio" is build / baseline mean (`src/data/baseline.json`, not refreshed: `pnpm sim:baseline` was not run, so the report and the app data still show the pre-judging numbers). Fixes are in `scripts/sim-builds-{monk,rogue,ranger}.mjs`, regenerated, migrated; `spec`, `rules`, `evaluate`, `sanity` and the other v2 tests are green.

## Fixes applied

| Build | Issue | Evidence | Action (before -> after) |
|---|---|---|---|
| all Rogues | Sneak Attack assumed with no advantage: no Cunning Action Hide / Steady Aim. Champion ratio at L5-11 was 0.65 | Cunning Action: "bonus action ... Hide"; Steady Aim: "bonus action, advantage on your next attack roll"; hit ~0.69 without advantage, ~0.91 with | New bonus-lane feature `0.3 x` (full gain of advantage incl. sneak dice). Thief L5 12.4 -> 13.8, L11 19.6 -> 21.9 (0.66/0.64 -> 0.73/0.72 of Champion); Assassin L11 24.4 -> 26.7; Soulknife unchanged (its bonus blade wins the lane) |
| Arcane Trickster | Versatile Trickster valued at 0.8 availability; the hand must be kept next to the target and controlled with the same bonus action as Cunning Action | "As a bonus action ... designate a creature within 5 feet of the spectral hand" | 0.8 -> 0.6. L15 34.2 (1.25) -> 32.3 (1.18), L18 40.1 -> 38.0 |
| Scout | Skirmisher gave a `cut` of 0.2 every round: it stacks with Uncanny Dodge (cut and absolute prevention are played on different axes, both in the reaction lane), and the enemy simply walks back after a half-speed move. Also `+ ignore` counted twice (Cunning Action already has it) | "move up to half your speed as a reaction when an enemy ends its turn within 5 feet" | cut 0.2 -> 0.05, mobility `0.5*speed/10` (no `ignore`). Survivability L5 34.9 (1.25) -> 29.2 (1.05), L11 82.3 (1.30) -> 68.1 (1.07), L18 153.5 -> 126.7; mobility L5 6.5 -> 5.5 |
| Soulknife | Weapon die was the psychic blade d6 at L2 (before the subclass) | "Psychic Blades. 3rd-level Soulknife feature" | `die` 4.5 until L3, 3.5 from L3. L2 damage 6.6 -> 8.1 (now identical to every Rogue) |
| Mastermind | Misdirection cover available 60% of rounds | "a creature within 5 feet of you is granting you cover" | 0.6 -> 0.4. L18 survivability 124.1 -> 119.3 |
| Kensei | Longsword d8 as main weapon at L2, before Path of the Kensei | "Way of the Kensei 3" | `die` 2.5 until L3, 4.5 from L3. L2 damage 9.8 (1.59) -> 8.4 (1.36) |
| Four Elements | Fist of Unbroken Air and Water Whip valued as "fail only"; both deal half on a save. Their push/prone valued as control starved Stunning Strike of ki (the engine plays the action lane first), so 4E control was 0.5 at L11 against 6.9 for every other monk | PHB: "On a successful save, the creature takes half as much damage" | damage `DICE*5.5*pFail` -> `DICE*5.5*(pFail+0.5(1-pFail))`; control removed from Fist/Water Whip, `maxPerFight: 1` on the three disciplines. Control L11 0.5 -> 8.2, L15 0.9 -> 14.2; damage L5 17.9 -> 16.2, L11 21.5 -> 22.2 (see unresolved) |
| All Monks | Stunning Strike capped at one use a fight with one attempt (`hit*pFail`), although a monk re-stuns every round (the stun ends with the next turn) and has two attacks | "stunned until the end of your next turn" | cost 1.5 ki (about 1.5 attempts), no cap, `1-(1-hit*pFail)^2`. Control L11 6.9 -> 8.2 (0.33 -> 0.39), L18 10.2 -> 19.7 (0.25 -> 0.48) on Sun Soul; Open Hand moves less (it also has Quivering Palm in the ki pool) |
| Kensei | Unerring Accuracy: one reroll a turn was `(1-hit)*hit`, i.e. one attack; with Extra Attack and Flurry (all monk weapon attacks) a miss happens in about 66% of turns | "reroll it ... once on each of your turns" | `(1-hit^3)*hit*...`. L18 damage 35.4 -> 38.0 |
| Sun Soul | Sun Shield counted on every hit taken; it needs a melee hit | "hits you with a melee attack" | x0.7. L18 damage 33.3 -> 31.8 |
| Beast Master | Companion damage subtracted only the lost attack, not that attack's Hunter's Mark die; wolf given the ranger's Archery bonus; beast always alive. 1.42 of mean at L11 (Hunter 1.03) | "you can make one weapon attack yourself when you command the beast"; the wolf has no fighting style | Subtract `max(hit,spHit)*3.5` more, wolf `hit - 0.1`, x0.9 for a beast that is down. L5 18.6 -> 16.4, L11 33.8 (1.42) -> 27.3 (1.15), L18 40.8 (1.25) -> 33.6 (1.03) |
| Drakewarden | Elemental dice: `3.5*((L>=7) + 2*(L>=15))` is 3d6 at 15; Empowered Bite is "a total of 2d6 extra damage" | Perfected Bond 15 | `(L>=7)+(L>=15)`. L15 34.1 -> 32.1, L18 36.5 -> 34.6 |
| Diamond Soul, Slippery Mind, Iron Mind | Save proficiency valued without the `/saveFail` the chassis formula and the Aura of Protection rule use (stingy by 45%) | `docs/sim-v2.md` Survivability | added `/ saveFail`. Monk L15 survivability +5% (Long Death 130 -> 137), Rogue/Gloom Stalker about +1% |

## Verdicts without a change (valuations judged defensible)

| Build | Verdict |
|---|---|
| Rogue Assassin | Front-loaded as expected (Assassinate once a fight, surprise 30%); Death Strike formula doubles the crit-doubled total correctly. L11 1.12 after the Hide fix. OK |
| Rogue Thief | Fast Hands and Second-Story fairly priced; Thief's Reflexes (a whole extra turn once per fight, +33% damage at 17-18) matches the text. Weakest rogue L5-15 (0.92-0.98), as in common experience |
| Rogue Inquisitive, Swashbuckler | Insightful Fighting and Rakish Audacity only add the 90% -> 100% sneak availability: right. Eye for Weakness +3d6 priced at 0.9 coverage: right. Swashbuckler Panache control small: OK |
| Rogue Mastermind | Help gives one ally one attack with advantage: support 2.8-3.2 is right but low (0.14-0.22 of mean at L11-18); no damage capstone (0.90 at L18) is true to the text |
| Rogue Phantom | Wails is a second target only (almost nothing against one enemy: right). Ghost Walk survivability 1.25 at L15 is not generous: trinkets give a use nearly every fight, 3 a day is conservative |
| Rogue Soulknife | Homing Strikes (0.275 conversions per attack) and the free bonus blade give 1.13-1.29 damage: the highest rogue, as the subclass is built; pool arithmetic OK |
| Rogue Arcane Trickster | Utility 1.5-1.7 (spells, mage hand) and low damage L5-11 match experience; Booming Blade is not on the list (sneak attack needs a weapon attack anyway) |
| Monk Open Hand | Anchor pinned by the sanity test (within 10% of legacy `monk()`): damage 1.27 (L5) down to 0.87 (L18) matches "monk falls behind at 11+". Quivering Palm has no damage for the success (10d10 = 55): left out on purpose, the anchor cannot move |
| Monk Shadow, Long Death, Drunken Master, Mercy, Astral Self, Ascendant Dragon | Features present at the right levels; Redirect Attack / Frenzy discounted for a single enemy: right (Frenzy needs different targets). Astral Self 1.27 damage at 11 and 18 comes from Empowered Arms and Astral Barrage: matches the text |
| Ranger Hunter, Gloom Stalker, Horizon Walker, Monster Slayer, Fey Wanderer, Swarmkeeper | Dice, availability and levels check out (Colossus Slayer d8 once, Planar Warrior 2d8 at 11, Stalker's Flurry on a miss, Gathered Swarm d6/d8, Dreadful Strikes d4/d6). Hunter 1.43 at L5 falling to 0.86 at L18 is the usual "ranger flattens" curve |

## Unresolved disagreements

1. **Monk Step of the Wind** counts a Dash/Disengage every round although each use costs a ki point that Flurry wants; I would value it at 0.5. The mobility ranking test (`Monk is in the top four by best build`) fails at L11 with 0.5 and with 0.75, so it stays at 1.0. Monk mobility (1.0-2.2x mean) is probably 20-40% generous.
2. **Four Elements damage**: the engine plays the action lane first and spends the ki pool on a discipline (3-4 ki for 16-21 damage) before the 1-ki Flurry, which is what no player does. 4E damage (0.82-1.14) is therefore about 10% low at L5-8 and L15. Fixing it needs a core change (ki opportunity cost).
3. **Quivering Palm** (Open Hand 17): success damage (10d10) and the kill are valued only as ~1.5 rounds of denial; a fair damage value would add 20-30% to Open Hand damage at L18, which the anchor test forbids.
4. **Mercy support** (0.25 of mean at L11) gets one twelfth of the ki pool by the `poolShare` split; a Mercy player spends more ki on healing. A weight of 3 on the healing features would roughly double it.
5. **Rogue advantage availability (0.3)** is a judgement; 0.2-0.5 are all defensible. Rogue L5-11 damage is now 0.92-0.98 of mean (73% of Champion), consistent with the table assumption "sneak attack every round, flanking or Help, some Hide or Steady Aim".

## Least trustworthy builds (after this pass)

1. `monk-four-elements`: engine artifact on damage, poor discipline picks (Wave of Rolling Earth) assumed.
2. `monk-open-hand`: anchor-locked, Quivering Palm and Step of the Wind both mis-priced in opposite directions.
3. `monk-mercy`: support underweighted by the shared-pool split; Hand of Harm / healing share one ki pool.
4. `ranger-horizon-walker` (mobility 1.6-1.7 from Haste + Misty Step + Distant Strike + Ethereal Step all counted additively) and `ranger-beast-master` (the beast's survival and pack tactics are guesses).
5. `rogue-mastermind` (support from Help alone, the bonus action is used on Hide in damage runs and on Help in support runs, so it scores both).
