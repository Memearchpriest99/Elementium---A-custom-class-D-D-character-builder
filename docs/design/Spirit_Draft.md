# Spirit Calling: design draft (stages 1-3, with the change log at the end)

The design source of the Spirit Calling; `src/data/class/spiritCalling.json` and the sim (`src/sim/spirit/`) are kept in step with it by hand. The stage 1 and 2 text below is the original draft; where the change log at the end ("Stage 3 ...") changed a number or rule, the later entry wins (for example the Aspect rider is Rank x 1d3, not the 1d4 of the stage 1 review answers). The data JSON has the final text. **The last section, "Stage B: the six-axis balance pass", changed the Aspect riders, the picks, the Apex, three mixes, two tastes and the Light and Dark nodes; the numbers in the Stage 3 entries below describe the legacy sim and the text before it.** The sections above this note already show the Stage B text.

## How it differs from a Master
| | Master | Spirit |
|---|---|---|
| Element | one of six, fixed at creation | Light + Dark, fixed; **the lean is chosen along the way** |
| Calling shape | sub-element, Signature + Twist, Rite, Imprint | **paired picks** (a Light feature or a Dark feature) at L3, L7, L14, a **Turning** at L10, **Equilibrium** at L15 |
| Variant | one build of 8 | a lean (Dawn, Dusk or Twilight) plus a dip element and a second taste |
| Always on | Signature | the free **Aspect** toggle, strengthened by your picks |

## Vocabulary
- **Aspect** (L3): once on each of your turns, no action, choose **Dawn** or **Dusk**. It lasts until your next turn.
- **Rank**: your Rank in an Aspect = the features you picked from that side (0 to 3) + 1 if your Turning is on that side (Twilight gives +1 to both).
- **Lean**: Dawn (more Light picks), Dusk (more Dark picks), or Twilight (an even split, declared at the Turning).

## Aspect (L3, all Spirits)
Choose Dawn or Dusk on your turn. While it is active:
- **Dawn:** the first bolt that hits each turn also restores hit points to one creature of your choice within 30 feet (you included): **Rank** (Rank 1 = 1, Rank 4 = 4).
- **Dusk:** the first bolt that hits each turn deals extra necrotic damage equal to **Rank**, and the creature makes a Constitution saving throw against your Blast save DC or the next attack roll made against it has advantage.
- **Either one:** the creature hit also has disadvantage on its next attack roll. **From level 10** the Dusk save is gone.
(Your Bending already lets you choose Light or Dark each use for the bolt's damage type and additional effect; the Aspect only adds the rider.)

## The picks (each: choose ONE side's feature)
### L3: Signature and Twist
- **Light, Benediction** (Bonus Action, 1 chi): you or an ally within 60 feet regains 1d8 hit points and ends one condition of frightened, charmed or blinded that you choose.
  **Twist, Grace:** when you use Bolt, Blast or Elemental Ward you can spend 1 more chi. Bolt: one ally within 30 feet gains temporary hit points equal to your Wisdom modifier. Blast: allies in the area are cleansed of one condition. Ward: you also reduce the damage to an ally within 30 feet by your proficiency bonus.
- **Dark, Withering Gaze** (Bonus Action, 1 chi, first use each combat free): a creature you can see within 60 feet makes a Constitution saving throw against your Blast save DC or takes necrotic damage equal to half the sum of your Wisdom modifier and your proficiency bonus (rounded down).
  **Twist, Hollow:** when you use Bolt, Blast or Elemental Ward you can spend 1 more chi. Bolt: the target cannot regain hit points until the end of your next turn. Blast: creatures that fail the save are frightened of you until the end of your next turn. Ward: the attacker takes necrotic damage equal to your Wisdom modifier.

### L7: Deepening (and the Dip, below)
- **Light, Clear Sight:** you gain proficiency in Insight (expertise if you already have it). Benediction can reach 120 feet and can also end one poison or disease effect.
- **Dark, Long Shadow:** you gain proficiency in Stealth (expertise if you already have it). Withering Gaze reaches 120 feet and the creature has disadvantage on concentration saves for the turn. Your Dusk rider can hit a second creature near the first for half as much.

### L14: Body
Elemental Body takes the form of your Turning (see below) and you choose one more feature:
- **Light, Dawnlight Mantle:** while in Elemental Body, Benediction costs no chi, and at the start of each of your turns up to two allies of your choice within 10 feet regain hit points equal to your Rank.
- **Dark, Duskveil Mantle:** while in Elemental Body, Withering Gaze costs no chi, and up to two creatures of your choice that start their turn within 10 feet of you take necrotic damage equal to your Rank.

## The Dip (L7)
At L7 choose one of the six base elements (Earth, Fire, Metal, Water, Wood, Air). Light and Dark each mix with it in two ways, one per direction of the `elements.xlsx` grid (Light carrying the element, or the element carrying Light):

| Element | Light (Light vessel / element vessel) | Dark (Dark vessel / element vessel) |
|---|---|---|
| Earth | Creation / Prism | Undeath / Tomb |
| Fire | Holy Nova / Radiance | Hellfire / Brimstone |
| Metal | Sacred Blade, Artifice / Mirror | Chains / Iron Maiden |
| Water | Holy Water / Cleansing | Poison / Stagnation |
| Wood | Divination / Lotus | Fungus / Blight |
| Air | Lightning / Aurora | Storm / Vacuum |

You mix with the side you lean toward more (the side with more picks; at an even split you choose). The mix gives one small feature (a once-per-combat free action or a rider that scales with Rank) and grows at L10, L14 and L15 along with the rest of the Calling. **Stage 2** writes all 24 (name, cost, text); the grid names above are the working titles.

## The Turning (L10, replaces the Rite)
A story beat you play at the table, approved by the DM. You declare your lean and pick your Body form:
- **Dawn:** requires at least as many Light picks as Dark. Prompt: keep vigil through a whole night at a place of grief or danger until the sun rises. Light Rank +1.
- **Dusk:** requires at least as many Dark picks as Light. Prompt: sit in complete darkness, alone, until you stop being afraid of it. Dark Rank +1.
- **Twilight:** requires an even split (one Light pick and one Dark pick). Prompt: walk from dusk to dawn along a border (a shore, a threshold, a ridge) without stopping. Both Ranks +1.
A Spirit with an uneven split can only take the Turning of its leaning side; a Spirit at an even split can take any of the three.
Body forms: **Dawn Body** (a shape of radiant light), **Dusk Body** (a shape of deep shadow), **Twilight Body** (half light, half shadow).

## Apex (L15)
By Turning (not by tally):
- **Zenith (Dawn):** the Dawn rider (still the first bolt that hits each turn) also heals one other creature of your choice within 30 feet for a third as much (rounded up).
- **Nadir (Dusk):** the Dusk rider (still the first bolt that hits each turn) also hits every other creature of your choice within 10 feet of the target for half as much (replacing Long Shadow's second creature), and creatures damaged by it cannot regain hit points until the start of your next turn (replaces the Hollow Twist's rider while it is active).
- **Eclipse (Twilight):** you may have Dawn and Dusk riders active at once on your turn (no need to choose), each at your own Rank +1. The Dawn rider also heals one other creature of your choice within 30 feet for a quarter as much, and the Dusk rider also hits every other creature of your choice within 10 feet of the target for a quarter as much (both rounded up).

## Equilibrium (L15, all Spirits)
**Bonus Action, 5 chi, once per long rest.** For 3 rounds you manage Light and Dark at the same time:
- Both the Dawn and Dusk riders apply on every turn without choosing, each counting your Rank in that Aspect **+2** (**+3** for Twilight).
- Your Light and Dark features can be used in the same turn, and the first-use-free of Benediction and Withering Gaze is restored.
- When a bolt hits you can split the rider between the two sides as you like.
- You gain temporary hit points equal to your Elementium level plus twice your proficiency bonus when you use it.
When it ends you are drained: you cannot use the Aspect toggle until you finish a short rest. This is a once-a-day finisher, not a stance; balance it against Tornado and Sunburst-class once-per-rest effects.

## The second taste (L15)
Choose one more base element (not your dip element). You gain a one-off trait of that element mixed with your lean (a single sentence, once per short rest, like a taste of a different note). Written in stage 2 with the mixes.

## Decisions from review (stage 1)
1. Rank x 1d4 riders stay. 2. The L14 pick may be cross-side. 3. Equilibrium's drain stays. 4. The second taste is a free choice among the six base elements (Earth, Fire, Metal, Water, Wood, Air; the dip element included).

## Open questions for review (answered above)
1. Aspect riders use **Rank x 1d4**. Is that the right size (Light is healing, Dark is damage), or do you want Light to also add damage, and Dark also sustain?
2. Should a Spirit be allowed to pick cross-side at L14 after a Turning, or should the L14 pick be locked to the Turning's side? (The draft allows either, which means a Dawn Spirit can still pick Duskveil Mantle.)
3. Equilibrium costs 5 chi and drains the toggle until a short rest. Is that drain the right price, or would you prefer a different cost?
4. (answered: free choice among all six base elements, the dip element included.)


---

# Stage 2: the Dip mixes and the second taste

## Rules every mix follows
- **Activation.** Each mix is one feature at L7. Unless it says "rider", it is a Bonus Action costing 1 chi, and **the first use each combat is free**.
- **Growth.** It improves at L10 and L15 as listed. **In Elemental Body (L14)** its chi cost is 0 and its Rank-scaled numbers count your Rank **+1**.
- **Rank.** Your Rank in the mix's side (Light or Dark), as in the Aspect. **Wis** = Wisdom modifier, **PB** = proficiency bonus.
- Light mixes deal radiant damage and Dark mixes necrotic damage, plus the element's own damage type where the mix says so.
- Two names per element and side: the first has the side as the vessel (Light/Dark carrying the element), the second has the element as the vessel (the element carrying Light/Dark). You choose one when you take the Dip.

## Light mixes
**Earth**
- **Creation** (Light vessel): conjure a 10-foot wall segment of radiant crystal within 30 ft for 1 minute (AC 15, hit points 5 x your level); allies adjacent to it gain +1 AC. *L10:* 20 feet, and it sheds dim light. *L15:* allies within 10 ft of it regain Rank hit points at the start of their turns.
- **Prism** (Earth vessel), rider on Elemental Ward: the creature whose damage you reduce takes radiant damage equal to Rank x 1d4. *L10:* it also cannot benefit from being hidden or invisible until the start of your next turn. *L15:* the first Ward each combat that triggers one of your mixes costs no chi.

**Fire**
- **Holy Nova** (Light vessel): a pulse in a 10-foot radius around you: one ally of your choice in it regains 1d6 hit points, and enemies in it (Constitution save, your Blast DC) take 1d6 + Rank radiant damage, half on a save. *L10:* 15 ft and 2d6 for both. *L15:* 20 ft.
- **Radiance** (Fire vessel), rider: when your Dawn rider heals a creature, it burns with warm light until your next turn: creatures that hit it with melee attacks take fire damage equal to twice your Rank. *L10:* it also applies to a creature healed by Benediction, and the damage also adds your proficiency bonus. *L15:* no further growth (the Apex and Equilibrium carry that level).

**Metal**
- **Sacred Blade** (Light vessel): wreathe a willing creature's weapon in light for 1 minute: it deals extra radiant damage equal to Wis on its first weapon hit each turn. *L10:* two creatures. *L15:* the damage is Wis + PB.
- **Mirror** (Metal vessel), rider on Elemental Ward: if the damage came from a ranged attack, that creature has disadvantage on its attack rolls against you until the start of your next turn. *L10:* no further growth. *L15:* it works against melee attacks too, and the first Ward each combat that triggers one of your mixes costs no chi.

**Water**
- **Holy Water** (Light vessel): a creature within 30 ft gains temporary hit points equal to 2 x Rank + Wis and sheds one poison or disease effect; undead and fiends within 10 ft of it take radiant damage equal to Rank. *L10:* a second creature within 30 ft gains half as many. *L15:* the temporary hit points last for an hour.
- **Cleansing** (Water vessel): a cleansing rain in a 20-foot radius within 60 ft: allies in it end one condition (charmed, frightened, poisoned or blinded), and up to two of them (your choice) regain Rank x 1d4 hit points. *L10:* 30-foot radius. *L15:* they also gain resistance to poison and necrotic damage until the end of your next turn.

**Wood**
- **Divination** (Light vessel), rider on Elemental Ward: you glimpse what comes next, and the next attack roll made against an ally within 30 feet before the start of your next turn has disadvantage. *L10:* range 60 ft. *L15:* the first Ward each combat that triggers one of your mixes costs no chi.
- **Lotus** (Wood vessel): a floating radiant blossom follows you for 1 minute; at the start of each of your turns it heals the lowest-health ally within 30 ft for hit points equal to Rank. *L10:* it also ends one condition of frightened, charmed or poisoned on the ally it heals. *L15:* the blossom lasts 10 minutes.

**Air**
- **Lightning** (Light vessel), rider: the first bolt that hits each turn deals extra lightning damage equal to Rank, and the creature cannot take reactions until your next turn. *L10:* its speed is also halved until the start of your next turn. *L15:* no further growth (the Apex and Equilibrium carry that level).
- **Aurora** (Air vessel): a shimmering aurora in a 30-foot radius within 60 ft for 1 minute: allies in it have +10 feet of speed and do not provoke opportunity attacks, and enemies in it cannot see farther than 30 feet. *L10:* allies also have advantage on saving throws against being frightened. *L15:* 60-foot radius.

## Dark mixes
**Earth**
- **Undeath** (Dark vessel): raise a Medium skeleton or zombie servant in an unoccupied space within 30 ft for 1 minute (one at a time; AC 12 + PB, hit points 4 x your level; as your bonus action it makes one melee attack for 1d8 + Wis necrotic damage). *L10:* the attack deals 2d8 + Wis. *L15:* it rises once more per combat when destroyed.
- **Tomb** (Earth vessel): entomb a creature within 60 ft (Strength save, your Blast DC): it is restrained until the end of your next turn and takes bludgeoning damage equal to Wis + Rank. *L10:* it also takes necrotic damage equal to Rank. *L15:* a creature that fails by 5 or more is also blinded until your next turn.

**Fire**
- **Hellfire** (Dark vessel), rider: the first bolt that hits each turn deals extra fire damage equal to Rank and ignores resistance to fire. *L10:* it ignores immunity to fire damage as well. *L15:* no further growth (the Apex and Equilibrium carry that level).
- **Brimstone** (Fire vessel): a 10-foot cloud of choking sulfur at a point within 60 ft for 1 minute: up to two creatures of your choice that start their turn in it take poison damage equal to Rank and are poisoned until the start of their next turn (Constitution save each time). *L10:* 15 ft. *L15:* 20 ft.

**Metal**
- **Chains** (Dark vessel): spectral chains bind a creature within 60 ft (Strength save, your Blast DC): its speed is 0 until the start of your next turn and it has disadvantage on attack rolls. *L10:* it is also pulled 10 ft toward you. *L15:* two creatures.
- **Iron Maiden** (Metal vessel), rider on Elemental Ward against a melee attack: spikes erupt and the attacker takes piercing damage equal to Rank + half your Wis modifier (rounded down). *L10:* its next attack roll against you also has disadvantage. *L15:* the first Ward each combat that triggers one of your mixes costs no chi.

**Water**
- **Poison** (Dark vessel), rider: the first bolt that hits each turn deals poison damage equal to Rank, and the creature makes a Constitution saving throw against your Blast save DC or is poisoned until the end of your next turn. *L10:* the creature has disadvantage on Constitution saves while poisoned. *L15:* the poison damage ignores resistance.
- **Stagnation** (Water vessel): a still, rotting pool at a point within 60 ft, 15-foot radius, for 1 minute: creatures in it have half speed and cannot regain hit points, and up to two creatures of your choice that start their turn in it take necrotic damage equal to Rank. *L10:* 20-foot radius. *L15:* creatures that start in it also have disadvantage on Dexterity saves.

**Wood**
- **Fungus** (Dark vessel), rider: when a bolt of yours hits, spores bloom on the creature until the end of your next turn: it has disadvantage on attack rolls against creatures other than you, and when an ally damages it, it takes extra necrotic damage equal to Rank (once per round). *L10:* two creatures. *L15:* the spores spread to creatures within 5 ft.
- **Blight** (Wood vessel): a creature within 60 ft (Constitution save, your Blast DC) is blighted for 1 minute: its hit point maximum is reduced by Rank x PB (restored when the effect ends) and it takes necrotic damage equal to Rank at the start of each turn. *L10:* two creatures. *L15:* it cannot regain hit points while blighted.

**Air**
- **Storm** (Dark vessel): a roiling black cloud around you, 10-foot radius, for 1 minute: up to two creatures of your choice that start their turn within it take lightning or thunder damage equal to Rank (Constitution save for half) and have disadvantage on ranged attack rolls. *L10:* 15 ft. *L15:* 20 ft.
- **Vacuum** (Air vessel): the air is drawn from a 15-foot radius within 60 ft (Constitution save, your Blast DC): up to two creatures of your choice that fail cannot speak, cast verbal spells or breathe until the end of your next turn, take bludgeoning damage equal to Wis + Rank, and have disadvantage on attack rolls until then. *L10:* 20 ft. *L15:* they are also pulled 10 ft toward the center.

## The second taste (L15)
Choose one base element (Earth, Fire, Metal, Water, Wood or Air; your dip element is allowed). **Once per short rest**, as a Bonus Action, you invoke a taste of that element mixed with your leaning side (the side with more picks, or either side at Twilight). It lasts until the end of your next turn.
- **Earth:** you and allies within 10 ft gain temporary hit points equal to Rank + Wis (Light). Dark: enemies within 10 ft take necrotic damage equal to 3 x Rank + Wis instead.
- **Fire:** your next bolt this turn deals extra fire damage equal to 2 x Rank + PB and ignites the target (until the end of your next turn it takes fire damage equal to Rank at the start of its turn).
- **Metal:** you gain +2 AC, and the next attack against you that misses deals piercing damage equal to Rank + Wis to the attacker.
- **Water:** allies within 30 ft regain hit points equal to Rank (Light). Dark: enemies within 30 ft take necrotic damage equal to Rank x 1d4 (Constitution save for half).
- **Wood:** one creature you can see within 60 ft is rooted: speed 0 and disadvantage on Strength and Dexterity saving throws (Light: free an ally from a restraint instead).
- **Air:** you teleport up to 30 ft to a space you can see and one ally within 30 ft can do the same; creatures adjacent to the space you leave take thunder damage equal to Rank + PB.

## Open questions for review
1. Mix sizes: one active feature or rider at L7, growing at L10 and L15. Sensible, or should any be stronger or weaker?
2. (answered: the second taste recharges on a short rest.)
3. Proceed to stage 3 (sim and calibration against Cleric, Warlock-like and Paladin-like yardsticks), or edit the mixes first?


## Stage 3 changes (applied after the sim)
- The Apex riders (Zenith, Nadir) and the level 15 Lightning and Hellfire riders apply to the first bolt that hits each turn only, not every bolt.
- The second taste recharges on a short rest (it was once per long rest).
- Lotus heals one ally a turn at every level (it was two at level 10 and everyone at level 15, +98% to +168% of the healing yardstick; now about +40%), gaining a condition cleanse at level 10 and temporary hit points at level 15.
- Poison's poisoned condition needs a failed Constitution save (it was automatic, +110% of the support yardstick; now about +50-60%).
- Cleansing and Vacuum are Bonus Actions (as Actions they never beat firing bolts with the riders).
- Hellfire and Lightning deal Rank only (the +PB at level 10 is gone: it was worth about +0.16 of the damage mean at level 11); their level 10 growth is now a non-damage effect.
- Nadir hits every other creature within 10 feet of the target for half the Dusk rider, so it matches Zenith's reach in groups without adding single-target damage.
- The four Reaction mixes (Prism, Mirror, Divination, Iron Maiden) are riders on Elemental Ward instead of Reactions of their own: as Reactions they competed with the Ward for the one Reaction a round and lost (Ward 1 chi, about 17 damage prevented at level 8). As riders they cost nothing extra. Priced: Prism +21-37% of the damage yardstick, Divination +43-55% of the support yardstick, Mirror and Iron Maiden cut a Spirit's three-round hit-point loss at levels 8-11 (28% and 37% for the tree alone) by 12-24 points. Divination's level 10 and 15 growth was two and three disadvantaged attacks (+98% to +164% support), now one.
- Eclipse (Twilight's Apex) was worth about 5 damage + 6 healing a round at level 15 (Rank 2 and 3, one creature each), against Nadir's 10 damage and Zenith's 32 healing. It now adds 1 to both Ranks and gives each rider half-strength reach: about 7 damage + 20 healing a round, and a Twilight Spirit with no mix is 1.1x the damage mean and 1.3x the healing mean at level 15 (Dusk 1.4x damage, Dawn 0.8x damage and 1.8x healing). Zenith is still the largest Apex: its healing alone is 1.4x the six-mean at level 15.
- Zenith heals the creatures beyond the first for half as much (it healed them in full): its healing alone was 1.4x the six-mean at level 15 and a Dawn Spirit with no mix was 1.03x, 1.75x and 1.36x at levels 11, 15 and 18; now 1.03x, 1.22x and 0.97x. Eclipse's reach drops to a quarter so a Twilight Spirit does not out-heal a Dawn one (it is about 7 damage + 14 healing a round, against Zenith's 20 healing).
- Lotus's level 15 temporary hit points are half your Wis modifier (rounded down), not the whole modifier: the mix added +41%, +39%, +69% and +54% of the healing yardstick at levels 8, 11, 15 and 18, now +41%, +39%, +54% and +41%. A Dawn Spirit with Lotus is still 1.4-1.9x the six-mean on healing; the rest of that comes from Benediction and the Aspect rider at levels 5-8 and from the Water taste.
- Benediction no longer has a free first use each combat (Withering Gaze keeps it). With it a mix-less Dawn Spirit healed 1.74x, 1.38x, 1.03x, 1.22x and 0.97x the six-mean at levels 5-18, against Water's 1.41x, 1.16x, 1.03x, 1.23x and 1.03x for the same chassis and a full healing tree; now 1.26x, 1.12x, 0.90x, 1.14x and 0.91x, just under Water, which leaves room for a healing mix. (Withering Gaze's free first use is worth only about 0.06 of the damage mean at levels 5-8, so it stays.)
- The Aspect rider is Rank x 1d3 (it was Rank x 1d4; the mixes that say Rank x 1d4 keep it). Priced: a Dusk Spirit with Hellfire was 1.33x, 1.47x, 1.39x, 1.59x and 1.45x the damage mean at levels 5-18, now 1.30x, 1.41x, 1.33x, 1.52x and 1.39x; a Dawn Spirit with no mix heals 1.17x, 0.99x, 0.79x, 0.98x and 0.79x the six-mean (it was 1.26x to 0.91x, just under Water, now a little further under it, which leaves room for a healing mix). Rank + 1d4 and a cap of three dice were also priced and rejected: both make Equilibrium's +2 Rank worth almost nothing.
- Holy Nova heals up to two allies of your choice (it healed everyone in the pulse), its dice stop at 2d6 (they were 3d6 at level 15) and the level 15 temporary hit points are half your Wis modifier. It added +50%, +111%, +171% and +133% of the healing yardstick at levels 8, 11, 15 and 18 and +23% to +41% of the damage yardstick (+48% to +73% against three enemies); now +50%, +62%, +61% and +51% healing and +23% to +31% damage (+45% to +58% against three). A Twilight Spirit with Holy Nova heals 0.9x to 1.5x the six-mean (it was 0.9x to 2.4x).
- Dawn at level 15: a Dawn Spirit with Lotus healed 1.19x, 1.71x and 1.36x the six-mean at levels 11, 15 and 18. The stack was Rank 4 (the level 14 pick), Lotus (+0.5), the Water taste (+0.15) and Zenith, and the Healing yardstick grows faster than Dawn's healing from level 15 to 18. Lotus loses its level 15 temporary hit points (it lasts 10 minutes instead), Zenith heals the others for a third as much, and Eclipse's reach is a sixth: now 1.19x, 1.47x and 1.16x. The Mantles are not the cause: the engine never spends 5 chi on a Mantle (about 6 healing or 4 damage a round for three rounds) when 1-chi plays do more, so both Mantles are close to dead; they still need a redesign.
- The Mantles deal or heal Rank x 1d3 (they were a flat Rank) to at most two creatures: up to two allies within 10 feet for Dawnlight, up to two creatures for Duskveil (it hurt every creature within 10 feet). As written they added almost nothing to a three-round fight and nothing to a day: 5 chi for about 6 healing or 4 damage a round never beat a 1-chi play. Now a Mantle is a nova play, not a day-long one: at level 15 it lifts a Dawn Spirit's three-round healing from 30 to 42 a round and a Dusk Spirit's damage from 46 to 53, while the day-long ratios do not move (the capped Duskveil keeps three enemies at 1.48x the damage mean at level 15, uncapped it was 1.60x). The free Benediction and Withering Gaze inside Body are not priced.
- Vacuum deals 2 x (Wis + Rank) and gives disadvantage on attack rolls to creatures that fail the save. It lasts one round from one Bonus Action, so it has to beat Withering Gaze for the same Bonus Action, and at Wis + Rank (about 4 damage a use) it never did: it added 0% of any yardstick. Now it adds about +17% of the damage yardstick and +19% of the support yardstick at level 8 against one enemy (+65% damage and +30% support against three). Brimstone and Storm are far larger than the other Dark mixes (Storm +48% damage and +78% support at level 15 against one enemy, +93% and +143% against three): they need a look next.
- **Sim correction, and what it changed.** The sim let a lasting effect (a three-round zone, Lotus, the Mantles) be cast again every round and added up the copies; from now on a second casting while the first lasts adds nothing (`conc` in the engine, a once-per-fight pool for the Mantles). That had inflated every lasting mix, most of all at level 15 and 18: Storm's damage (+48% of the yardstick at level 15 against one enemy, now +27%), Sacred Blade's support (+74%, now +49%), Brimstone's (+78% support, now +55%), Creation, Stagnation and Blight. Lotus fell (+41/39/54/41% healing at levels 8-18, now +42/34/29/20%), and so did the Mantles' nova lift. Some of the earlier trims (Zenith's others at a third, Lotus's temporary hit points) were partly compensating for that, so Dawn with Lotus is now 1.17x, 1.41x, 1.13x, 1.42x and 1.11x the six-mean at levels 5-18, inside the band, and a Dawn Spirit with no mix is a little low (0.89x at level 15, 0.73x at level 18, Water 1.23x and 1.03x).
- Brimstone and Storm lose the level 15 "+ PB" (the same trim as Hellfire and Lightning), and Storm's damage allows a Constitution save for half. A Dusk Spirit with Storm was 1.65x and 1.52x the damage mean at levels 15 and 18 against one enemy and 1.89x against three; now 1.40x and 1.28x, and 1.49x against three. Brimstone: 1.45x, 1.34x, 1.59x and 1.37x, now 1.38x, 1.27x, 1.42x and 1.20x. Both stay the Dark control mixes, at about 1.3x-1.4x the six-mean on support (1.5x-1.7x against three).

## Stage 3, final pass: every build and mix inside the bands
After the stacking correction a full audit of the report builds and of every mix on its lean build (taste and Equilibrium on, levels 5-18, one and three enemies) found these outside damage 1.45x / healing 1.45x / support 1.45x, and each is fixed:
- **Withering Gaze** deals half of (Wis + PB), rounded down. It carried most of the Dusk base at levels 5-11 (a Dusk Spirit with no mix was 1.20x-1.37x the damage mean), so any Dark mix at level 15 tipped it over 1.45x.
- **Duskveil Mantle** is a flat Rank to up to two creatures again. At Rank x 1d3 it beat the weakened Gaze for chi and became a day-long play (+0.3 of the damage mean at level 15).
- **Poison** loses its level 15 "+ PB" (1.70x damage at level 15). **Tomb** loses "incapacitated" at level 15 (1.69x-1.81x support at levels 15-18; a restrained creature is also worth only three quarters of the allies' advantage in the sim, since not every ally reaches it). **Iron Maiden** deals Rank + half Wis. **Undeath** makes one attack, 2d8 + Wis from level 10, instead of two attacks (1.48x). **Chains** gives disadvantage on all its attack rolls (it was 8-9% of a yardstick and now about 17-25% with the others). **Radiance** deals twice Rank, plus PB from level 10 (3-10% of a yardstick, now about 8-20%).
- **Zones.** Brimstone, Storm and Stagnation affect up to two creatures of your choice (1.54x-1.74x support against three enemies), and Vacuum up to two creatures, for Wis + Rank (2 x was 1.97x damage against three at level 8).
- **Healing mixes.** Holy Nova heals one ally (it was two; 1.49x-1.69x healing), Holy Water gives a second creature half as many temporary hit points from level 10 (it was a whole second creature, up to 1.86x), Cleansing heals up to two allies, Lotus is one ally at Rank x 1d4, and the Water taste is Rank x 1d4 (it was Rank x 1d6). Dawn with a healing mix is 1.0x-1.42x the six-mean at levels 5-18.
- Equilibrium is left as drafted: its sustained value after the drain is about zero, but it adds 10-11 damage or 20 healing a round to a three-round fight, in line with Tornado and Sunburst, which is what it is for.

## Stage 3b: the Light and Dark mastery nodes, modelled (not tuned)
The sim now takes the sun or the crescent clump with the Calling (two legal routes in `elementium.ts`: the +2 inner node, the Utility or Summoning clump to its exit, the Boundary wedge, then the clump; Verdict first, Soul Harvest and Eclipse first). Each node is coded by id from its text in `Skill_Tree.md` (`spiritPlays.ts`), Elemental Body is one gated play that carries the Mantle and the Body nodes, and advantage and disadvantage from several riders count once.
- **Chassis only, the Calling is inside every band** (unchanged). **With the mastery nodes it is not:** a Dawn Spirit on the Light route is 2.5-2.7x the support mean from level 11, a Dusk Spirit on the Dark route 1.8-2.3x from level 15, and a few damage and healing cells pass 1.45x as well (Dawn with Lightning 1.60x damage at level 15, Twilight 1.7-1.8x damage, Dawn with Lotus 1.50x healing at level 15). Mix totals on the Light route were 2.8-3.5x support before the stacking cap was added (not re-measured since).
- **What drives it** (ratio points added to a Dawn or Dusk build, one enemy, levels 11/15/18): Light: Searing Mark +0.63/+0.49/+0.43 support (free advantage on the marked creature every turn), Shield of Dawn +0.49/+0.55/+0.50 (a Ward that blinds), Dazzling Volley +0.33/+0.36/+0.33, Dawn's Aegis +0.38/+0.40 support and +0.17/+0.23 healing, Verdict +0.43/+0.40/+0.34 damage. Dark: Gloom Bolts and Gloom Volley +0.44 and +0.57 support each at levels 15 and 18 (they overlap, so together less), Soul Siphon +0.28 healing (self-healing), Eclipse +0.27 damage against three enemies. Sunburst, Radiant Aura and Eclipse against one enemy add about nothing: they lose the Action or 5 chi to plays that already carry the riders.
- **Why it matters:** the mixes were sized for a chassis at 0.7-1.0x; the mastery nodes add 0.5-1.5x of support on top, and the Calling's own support mixes (Divination, Poison, Brimstone) sit on that. Pricing trims with `SPIRIT.nodeScale` (Searing Mark at a quarter, Dazzling Volley and Shield of Dawn at a third, Gloom Bolts and Gloom Volley at a third, Verdict at three quarters) brought Dawn with Lotus to 1.4-1.5x support (measured before the stacking cap), but the mixes still passed the band, so the nodes and the mixes both need to give. Free every-turn conditions (Searing Mark, Gloom Bolts, Gloom Volley) and the Ward riders (Shield of Dawn, Veil Ward, Shadow Ward) are the place to start. The Light and Dark clumps are Spirit-only, so their text can change without touching the shared tree.
- **Decision: accept the higher band for a Spirit with mastery.** The test band with the nodes is damage 1.9x, healing 1.6x, support 3.4x (measured ceilings 1.83x, 1.52x and 3.26x); the chassis-only band stays 1.45x. Nothing in the nodes or the mixes was changed.

## Stage 3c: mastery nodes tuned, dual route, durability check
- **Support band cut from 3.4x to 2.3x** (measured ceilings with mastery: damage 1.73x, healing 1.42x, support 2.19x; test band 1.8x / 1.5x / 2.3x; chassis only stays 1.45x). The nodes were trimmed (text changed in `abilities.json` and `Skill_Tree.md`): **Searing Mark** advantage on the next three attack rolls against the marked creature (it was all of them), **Dazzling Volley** and **Shield of Dawn** give disadvantage on the creature's next attack roll (they blinded it), **Blinding Burst** the same, **Dawn's Aegis** gives half your level in temporary hit points, **Verdict** 3d6 (it was 4d8), **Radiant Aura** 1d6 (the text said 1d4, the sim 1d6), **Eclipse** 4d8 a turn (it was 6d8) and a Bonus Action, **Sunburst** a Bonus Action. Two disadvantage sources on the same creature count once, and a zone mix counts only the disadvantage the riders have not already given.
- **Dark leads on damage by a little**: Soul Siphon now deals extra necrotic damage equal to half your proficiency bonus (rounded up) and heals you by that much, and Necrotic Decay (it did nothing in the sim) deals your level in extra necrotic damage once per short rest. Dusk with Hellfire is 1.29x, 1.65x and 1.52x the damage mean at levels 11, 15 and 18 (one enemy), Dawn with Lightning 1.28x, 1.47x and 1.35x.
- **No dead pieces**: every mastery node on the Light, Dark and dual routes now moves something by 0.05 or more (day-long, in a three-round fight, or in hit points saved), except seven utility nodes that have no combat number by design: Dawnfall, Master of Light, Resplendent, Radiant Body, Master of Darkness, Umbral Aura and Umbral Body. Sunburst and Eclipse were dead because they took the Action from bolts that already carried the riders; as Bonus Actions they are not.
- **Both clumps**: modelled as the Light route to Verdict, then back across the inner band (four more inner points) and the Summoning clump into the crescent; Eclipse arrives at level 18. It is no better than the Light route alone before level 18, so it is a poor choice, not a trap by accident: the cost of the second entrance is the whole benefit.

## Stage B: the six-axis balance pass (the later entry wins over every number above)
The six-axis model (`src/sim/v2/elementium/`, report `docs/reports/Elementium6_Report.md`) puts every Elementium build against the class-weighted baseline on damage, survivability, support, control, mobility and utility, band 0.8-1.2. The Spirit's four report builds (chassis only, Light path, Dark path, both) were 1.0-3.6x on support, 0.25-0.7x on control and 1.1-1.5x on utility, so the Calling was trimmed and given a control rider. Now 20 of 24 rows are inside the band (the four level 2 rows fail on survivability 0.75, a base-class matter). The full old -> new list with the reasons is in `docs/class-design.md` ("Stage B: Spirit Calling and the Light and Dark nodes"). In short:
- **Aspect.** Dawn heals **Rank** and Dusk deals **Rank** necrotic damage (they were Rank x 1d3). Dusk also makes the creature make a Constitution save or give the next attack roll against it advantage (no save from level 10). Whichever Aspect you choose, the creature hit has disadvantage on its next attack roll against a creature other than you; from level 7 against anyone; from level 10 on all its attack rolls until the start of your next turn. (Owner decision 2026-11-22: the ladder is gone; the creature hit has disadvantage on its next attack roll at every level. The Dusk save still ends at level 10.)
- **Picks.** Benediction heals 1d8 (no Wisdom modifier); Grace's Bolt gives half your Wisdom modifier (back to the full modifier in Round M); Withering Gaze no longer gives disadvantage (the Aspect does); Clear Sight gives Insight only and no second Dawn target; Long Shadow gives Stealth only; the Dawnlight Mantle heals Rank.
- **Apex.** Zenith heals one other creature for a third (rounded up); Eclipse heals one other creature, and the Dusk rider hits every other creature near the target, for a quarter (rounded up). Equilibrium splits the rider, not its dice.
- **Mixes and tastes.** Holy Nova's ally heals 1d6 (no Rank, no level 15 temporary hit points); Lotus heals Rank; the Light Earth taste is Rank + Wis; the Light Water taste is Rank. The Dark versions and the other 21 mixes are unchanged.
- **Light and Dark nodes** (`Skill_Tree.md`): Searing Mark and Radiant Aura became small radiant damage riders (half your proficiency bonus), Dawn's Aegis gives the temporary hit points to you, Verdict 2d6, Radiant Body 15 feet, Eye for Detail Investigation only, Gloom Bolts "cannot take reactions", Shadowed Blast necrotic damage plus temporary hit points, Eclipse once per short rest for 1d8, Soul Harvest half your level. (Owner decision 2026-11-22: Radiant Aura is the ally buff again, allies of your choice in the light add 1d6 to attack rolls and saving throws.)
- **Bend lists** (`elementium.json`): Light and Dark have three utilities each (not four) and one advanced utility each (not two); Muffle your footsteps gives no Stealth advantage.
