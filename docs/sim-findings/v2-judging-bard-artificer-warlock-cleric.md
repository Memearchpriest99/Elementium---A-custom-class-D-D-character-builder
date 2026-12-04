# v2 judging: Bard, Artificer, Warlock, Cleric

Independent pass (feature text vs build JSON, evaluation at levels 2/5/8/11/15/18). Ratios are build / baseline mean (`src/data/baseline.json`, not refreshed). Generators changed, JSON regenerated, `node scripts/sim-builds-core-migrate.mjs`, prettier.

## Changes (before -> after)

| build | issue | evidence | action |
|---|---|---|---|
| warlock-archfey/fiend/hexblade/fathomless, cleric-life/twilight/arcana | `COUNT_EXEMPT` entries | Archfey Darkness, Fiend Hunger of Hadar, Hexblade Blink, Fathomless Gust of Wind are last-priority picks that re-enter only when the table grows: `gate` emitted `from` with no `until`, so they were held across the gap | `gate` (`scripts/sim-builds-lib.mjs`) now keeps only the first contiguous run; Genie listed Fire Shield twice, second replaced by Dispel Magic. All four Warlock violations gone |
| cleric-twilight | 14/20/24/28/31 spells vs 9/13/16/20/23 | bug in `spellRules.ts` `sameSubclass`: substring match read "Twilight Domain" as the Light Domain, so Twilight's own domain spells were not free | whole-word match (the only `.ts` edit; checker, not engine). Twilight is within the table with no list change |
| cleric-life | hand-written list 35 spells at L18 vs 23 | utility 44 (2.8x), more than Knowledge | regenerated through the gated domain list (heals first). Utility L18 44 -> 21.5, survivability 163.6 -> 148, damage 26.5 -> 24.1; support unchanged 113.8 |
| cleric-arcana | 27 vs 23 at L18 | the four free Arcane Mastery picks are `choose` entries the checker cannot see | four lowest non-domain picks end at 17 (Plane Shift, Beacon of Hope...). L18 control 65.5 -> 61.2, support 75.5 unchanged |
| `COUNT_EXEMPT` | 20 -> 13 entries | | removed life, arcana, twilight, archfey, fiend, hexblade, fathomless; only Wizards remain |
| artificer-artillerist | Protector support doubled at 15 for two cannons | temporary hit points do not stack | removed `(1 + (level >= 15))` from the support term. Support L15 56.5 -> 45.1, L18 65.4 -> 54.0 (still 2.4x: Aid 16, Fortified Position 10, Protector 11) |
| all artificers | Spell-Storing Item (stored Web, no slot) was a second concentration spell on top of Web | control from it 21 at L18 | `conc: true` (it shares the lock with Web). Control L18: Alchemist 54.6 -> 39.1, Armorer 64.9 -> 49.0, Artillerist 51.8 -> 36.9, Battle Smith 63.0 -> 47.9 |
| warlock-hexblade | Master of Hexes counted 0.3 of the Curse on every round, but the Curse is one use a short rest (about half the rounds); Lifedrinker and Eldritch Smite apply only to pact weapon hits | L18 damage 61.2 (1.88x), Master 4.7 vs Curse itself 7.1 | Master x0.5, `needs: 'attack'` on Lifedrinker and Smite. L18 damage 61.2 -> 55.3 (1.70x), L11 32.8 -> 30.4, L15 43.9 -> 33.8 |
| cleric-war | Avatar of Battle (resist nonmagical BPS) valued 1/3 of all damage at CR 17+ | L18 survivability 240 (1.92x) | 0.2 of incoming. L18 240 -> 189.3 (1.52x) |
| cleric-forge | Saint of Forge and Fire 0.1 + 1/3, on top of Soul of the Forge 0.1 (same fire resistance) and AC 22 | L18 survivability 361 (2.89x) | 0.25 of incoming. L18 361.3 -> 257.9 (2.07x) |
| bard-glamour | Mantle of Inspiration used 2 x die (7/9/11/13) | text: flat 5, 8 at 5, 11 at 10, 14 at 15 | table expression. Support L5 13.1 -> 12.3, L8 22.1 -> 21.1, L15 41.9 -> 43.0 |

## Verdicts by class (builds judged: Bard 8, Artificer 4, Warlock 9, Cleric 14)

- **Bard** (ratios L11): Lore dmg 0.41 surv 0.68 sup 2.1 ctl 1.5 util 1.6; Glamour sup 2.6; Eloquence ctl 1.6; Creation damage spikes to 1.09 at L15 (Animating Performance plus Mote). Damage 0.3-0.7 of baseline and survivability 0.55-0.8 match community experience (support/control class). Features present and read correctly; Valor Battle Magic has no `needs: 'spell'` (acceptable, the bonus lane is otherwise idle). Eloquence Unfailing Inspiration at x1.2 is a guess. Spirits' Tales table valued by one blended number (fine).
- **Artificer**: Alchemist/Armorer/Battle Smith/Artillerist agree with consensus (Artillerist damage 1.4-1.6x, Battle Smith 1.2x, Armorer tank 1.2x survivability; utility 1.3-1.7x). Armorer Infiltrator and Guardian Perfected Armor ok. Survivability 1.15-1.65x everywhere is AC 20 + Shield/Absorb Elements; slightly generous for Alchemist (Chemical Mastery 0.15 of incoming for acid and poison).
- **Warlock**: Hexblade/Genie/Celestial/Undead damage 1.2-1.7x, other patrons 1.0-1.3x; survivability 0.55-0.8 for everyone but Hexblade; control 1.6-2.3x (Archfey L18 92.8, Undying 94.8: Mystic Arcanum plus Hold Monster/Banishment); support about 0 except Celestial/Archfey. Celestial healing support ratio about 0.8-1.0 is below community expectation (it should be a healer): Healing Light (d6 pool) is not in the build's features, only Cure Wounds.
- **Cleric**: control 1.6-2.3x and support 2.3-5x of baseline for every domain (dominated by shared Spirit Guardians, Banishment, Aid, Mass Healing Word, Heal); damage 0.6-1.2x; mobility about 0 (correct). Life support 113.8 at L18 (5x) is the model's healing ceiling (Mass Heal 168 per cast, uncapped by ally hit points).

## Unresolved disagreements (engine or shared data, not edited)

1. **Aid** (`spellOverrides.json`): `daily` buff valued at the highest slot (9th: +40 hit points) so it is 32 support and 10 survivability for a L18 Life Cleric (28% of its support). A table would cast it with a 4th-5th level slot: `(5 + 5 * (min(slotLevel, 5) - 2))`. Shared by Paladin, Ranger and Artificer, so left alone.
2. **Counterspell** in the Fiend: removing it raises Fiend L18 control by 24 (73 -> 98). The reaction competes for slots with nothing worth more; engine allocation, not the build.
3. **Hex** shows zero marginal value in Hexblade and Fiend at L18 (slot competition) although Hex is the standard first-bonus-action. Engine.
4. Hexblade Curse should also widen the crit range of Eldritch Blast beams (only weapon attacks counted): small under-count, left.
5. Hexblade L18 damage 55 (1.7x) remains above Fiend 35 by 1.57x; community says 1.2-1.4x. Melee path stacks Lifedrinker + Curse + Smite.
6. Cleric Mass Heal is uncapped by ally hit points.

## Five least trustworthy builds
1. cleric-life (support 5x: Mass Heal, Aid, healing uncapped)
2. warlock-hexblade (damage 1.7x at L18)
3. artificer-artillerist (support 2.4x from Protector, Fortified Position, Aid)
4. cleric-forge (survivability 2.1x at L18: AC 22 plus stacked cuts)
5. warlock-archfey (control 2.3x at L15-18 with Mystic Arcanum and Hold Monster; support ~0.6x at L18)
