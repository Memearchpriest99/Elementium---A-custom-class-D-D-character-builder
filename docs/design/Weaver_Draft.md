# Weaver Calling: structure and all 24 mix cards, with the sim verdicts at the end

This file is the design source of the Weaver Calling: `pnpm gen:weaver` generates `src/data/class/weaverCalling.json` from it (see `scripts/weaverDraft.ts`; `src/data/weaverDraft.test.ts` checks it), so keep the structure of the Beats, mix cards and Deepening sections. Numbers were calibrated in the sim (`src/sim/weaver/`; the verdicts are under "Stage 3" at the end, the method in `docs/sim-findings/weaver.md`). Decisions that shaped this draft are listed under "Decisions".

## Decisions (settled with the user)
- The **mix is the Calling**: `docs/design/elements.xlsx` is a Vessel/Payload grid (**row = vessel, column = payload**, the same reading `docs/design/Spirit_Draft.md` uses for its Dip table). A Weaver's two elements give two mixes, one per direction.
- **Four modes, chosen freely at each use, no cost, no limit:** element A, element B, **A>B** (A vessel, B payload), **B>A**. The blends are *sidegrades*: they do not cost chi and are not stronger, they are different.
- **No Rite, no Imprint.** L10 is a **Binding** (a story beat like Spirit's Turning). No unawakened fallback.
- **Power: equal total to a Master, wider.** Same sim band as Masters, but a lower peak in any one role.
- **All 24 mixes are hand-written** (stage 2).
- **Opposite pairs are forbidden** for Weavers: Earth/Air, Metal/Wood, Water/Fire have no cells in the grid. 12 legal pairs x 2 directions = 24 mixes. (Enforced in the app, see "Rules applied alongside this draft".)

## Vocabulary
- **Element A** is your main element (it sets your main ability); **element B** is your second. Both are fixed at creation.
- **Vessel**: the element that carries the effect (its damage types, its reach, its shape). **Payload**: the element whose nature rides inside it (the effect that happens).
- **Mode**: A, B, A>B or B>A. You choose **one mode per Action** (all the bolts or Bend uses of one Bending Action share it). A Bonus Action Bending, a Blast and each Elemental Ward use are separate uses and choose their own mode. A Blast counts as one of the Action's uses, so its mode is the Action's mode.
- **Pure mode**: A or B. It works exactly as it does for a Master of that element (that element's damage types and additional effect, its Bend utilities, its Ward damage-type bonus).
- **Blend mode**: A>B or B>A. It uses the **mix card** (below) instead of the elements' own additional effect.

## The mix card (what each of the 24 mixes will contain, stage 2)
Each mix is a hand-written card with five lines, sized so no card is "more" than another:
1. **Weave effect (Bolt, free):** replaces the pure element's additional effect on a hit. Same tier as the existing additional effects: small, no saving throw, no extra damage. The **damage type** of the bolt is chosen from the **Vessel's** options.
2. **Weave Twist (Bolt / Blast / Ward, +1 chi, free by Combo):** the Master Twist tier (`masterCalling.json`), a rider on that use. One sentence each.
3. **Weave Bend (Bend):** one named minor utility, in place of the elements' usual list while in the blend.
4. **Role tag** for the sim and parity review: damage, control, mobility, defense, support or utility.

A blend never adds damage dice or a second additional effect: it swaps the rider for a different one, so a Weaver is not strictly better for blending.

## Beats
### L3: Weave (replaces the Master's Signature and Twist)
You gain the four modes and the mix cards for both of your pair's mixes, **including both Weave Twists**. You know the Bend lines of both mixes from now on. (user answer: learn both at L3; the six-axis stagger of Stage B was reverted in Round M.) Same-pair Weavers differ from L7 on, through the Deepening picks and the Binding. Two rules tie the modes together:
- **Combo:** a Weave Twist on a Bolt or a Blast costs no chi if the previous Weave Twist you used on a Bolt or a Blast this combat was from the **other mix** of your pair and cost chi. (Alternate the two mixes from turn to turn and every second Twist is free. A Weave Twist on an Elemental Ward is never free this way, and a free Twist does not start another Combo.)
- **Focus:** once per turn, when a bolt in a **pure** mode hits, it deals extra damage equal to half PB (minimum 1) of the bolt's damage type. A pure mode has no Twist; Focus is what a blend's Bolt effect and Twist are worth in exchange.

### L7: Deepening
Take **one feature per element** from the menu below (an A feature and a B feature; 18 features, three per element). Each deepens that element's **pure mode** and every **blend whose Vessel is that element** (its "Vessel bolts"). Two Weavers of the same pair can differ here (offense, defense or utility on each side). Also from 7th level, once per turn, when a bolt in a **blend** mode hits, the target takes a -1 penalty to attack rolls until the start of your next turn (-2 from 11th level).

### L10: Binding (replaces the Rite)
A story beat approved by the DM. Choose how the two elements bind; it gives you one feature now, changes your Elemental Body (L14) and sets your Apex (L15). No prerequisite: any Weaver may choose any Binding.
- **Harmony** (prompt: perform each element's act of creation in the same place, one after the other). **Duet:** once per turn, a bolt in a **pure** mode also applies the other element's own additional effect (for example a Fire bolt that also applies Earth's difficult terrain).
- **Tension** (prompt: stand where both elements are fighting, such as a storm on a cliff or a volcanic shore, until neither wins). **Clash:** once per turn, when you use a Weave Twist, you can let the elements clash: you take damage equal to PB (of the Vessel's damage type; it cannot be reduced or resisted) and the Twist's numbers are doubled (damage or bonuses, distances, and "until your next turn" becomes "until the start of your turn after that").
- **Fusion** (prompt: make something with both elements and keep it as a keepsake). **Fuse:** once per turn, a bolt in a **blend** mode also applies the Bolt effect of the pair's other mix.

### L14: Elemental Body
Elemental Body takes both elements' forms: **Harmony Body** (the two elements side by side, half and half), **Tension Body** (seams where they grind against each other), **Fusion Body** (one new substance). While you are in Elemental Body every Weave Twist costs no chi (as a Master's Signature does), the first Weave Twist you use in it each combat also gives you temporary hit points equal to one and a half times your PB (rounded up), and you gain your Binding's Body line:
- **Harmony Body:** you choose a mode for **each use** in an Action rather than one mode for the whole Action.
- **Tension Body:** Clash costs you no damage.
- **Fusion Body:** whenever you use a Weave Twist on a Bolt or a Blast, you also gain the Twist of the pair's other mix for that same use. If both deal damage, you get both.
Also at L14: take **one more Deepening feature** from either element's menu (one you do not already have).

### L15: Apex (by Binding, not by tally)
- **Concord (Harmony):** Duet applies to every bolt of your Action instead of once per turn, and a bolt in a pure mode may also take the Bolt effect of one blend of your choice.
- **Breaking Point (Tension):** the first Clash of each combat costs you no damage, and once per combat you can Clash a second time in the same turn.
- **Convergence (Fusion):** you gain the Twist of the pair's other mix on every Weave Twist, in or out of Elemental Body, for the chi of one Twist. If both Twists deal damage, only the larger applies (in Elemental Body Fusion Body lets both apply).
(All working titles; numbers priced in the sim. They must not repeat tree-node effects.)

Also at L15: the Weaver can enter the **Boundary wedges of both of its elements** (existing rule); this is tree access and is not repeated in the Calling.

## The 12 legal pairs and 24 mixes (vessel > payload, names from the grid)
Role tags are first guesses for parity: each pair's four modes (A, B, A>B, B>A) should cover different roles.

| Pair | A > B | B > A |
|---|---|---|
| Earth + Metal | Earth>Metal **Magnetism** (control: pull, hold) | Metal>Earth **Shielding** (defense) |
| Earth + Wood | Earth>Wood **Roots** (control: anchor, snare) | Wood>Earth **Control** (mobility: shove, redirect) |
| Earth + Water | Earth>Water **Mud** (control: slow, difficult ground) | Water>Earth **Growth** (support: nourish) |
| Earth + Fire | Earth>Fire **Magma/Lava** (damage: zone) | Fire>Earth **Meteor** (damage: burst, ranged) |
| Air + Metal | Air>Metal **Acoustics** (damage/utility: resonance) | Metal>Air **Antimagic** (defense: ward against effects) |
| Air + Wood | Air>Wood **Luck** (support: rerolls, advantage) | Wood>Air **Time** (control: penalty, slow) |
| Air + Water | Air>Water **Mist** (defense: concealment) | Water>Air **Illusion** (utility: deception) |
| Air + Fire | Air>Fire **Friction** (damage: ignition over time) | Fire>Air **Enchantment** (control: charm, fascination) |
| Metal + Water | Metal>Water **Rust** (control: weaken gear) | Water>Metal **Acid** (damage: over time) |
| Metal + Fire | Metal>Fire **Shrapnel** (damage: area, many hits) | Fire>Metal **Explosion** (damage: area, knockback) |
| Wood + Water | Wood>Water **Sap** (support: stick, slow) | Water>Wood **Life** (support: healing) |
| Wood + Fire | Wood>Fire **Charcoal** (damage: lingering burn) | Fire>Wood **Smoke** (control: obscure, blind) |

(Pairs are listed with the first-named element as A. The mix names do not change if you swap which is main; only which one you reach by "A>B" does.)

## Overlap and balance rules (for stage 2 and 3)
- A blend's Weave effect must not repeat any pure element's additional effect (Fire ignite/dim light, Water speed reduction, Air push, Earth difficult terrain, Metal pull, Wood temp HP, Light outline, Dark no-healing) or any tree-node effect (`docs/tree-content.md`, `src/data/abilities.test.ts` enforces names/texts unique and no doubles).
- Parity (stage 3): per pair, each of the four modes within about 10% of the pair's mean on a damage-equivalent total, differing by axis. Target band: the Master band (about 0.8-1.45x the yardsticks), peak in one role below a Master's.
- No spells (the class never casts).

## Stage 1 answers (settled)
1. **One mode per Action** (see Vocabulary).
2. **Mix cards are as long as they need to be** (five lines below).
3. **Binding Apexes:** Harmony, Tension, Fusion as drafted.
4. **Both Weave Twists at L3.**

## Uniqueness rule (added by the user)
Effects and abilities must **feel different from each other, from the skill-tree abilities and from the other Callings** (Master sub-elements, Spirit mixes). How stage 2 keeps to it:
- Every mix has one **signature verb** that no other Weaver mix uses (ledger below), chosen from verbs the tree and the Callings barely use: attracting metal and snatching objects, absorbing a hit, hostile footing, growing, tracking, delayed impact, echo-location, critical-hit manipulation, rolling a d20 as a 10, rewinding a position, delaying damage, souring a weapon, forcing a target switch, a free Hit Die, hiding in smoke.
- Not reused here because the tree or a Calling already owns them: marks and counters (Rime, Brand, Resonance, Mirage, Gravity Mark), summoned servants, clouds and zones as the main effect, tethers and teleports, deafen, "cannot take reactions", cover as the main effect (Barrier), rerolling a missed attack (Seeking Bolts), AC reduction (Unbalancing Bolt, Armor Breaker), -2 to the next attack (Rattling Bolt), no Dash or Disengage (Pinning Bolt), disadvantage on concentration (Disrupting Bolt), a move after Ward (Evasive Ward), disadvantage on attacks against you after Ward (Heat Haze), a start-of-turn slashing rider on a metal Blast (Shrapnel), prone on a Blast (Fissure), restrained by metal (Mag-Lock Bolts).
- A mix may **name** an effect the tree has (damage, cover, speed) only where its own twist is clearly different (different trigger, target or duration), and a Weave effect never repeats the Bolt rider of its own pure elements (Fire ignite/dim light, Water speed reduction, Air push, Earth difficult terrain, Metal pull, Wood temporary hit points).
- Verification (below) greps the 24 cards against `abilities.json`, `masterCalling.json` and `spiritCalling.json` for shared keywords and exact phrases.

## Stage 2: the 24 mix cards
Conventions: **PB** = proficiency bonus; **main modifier** = your main ability modifier. The **bolt's damage type** is chosen from the **Vessel's** damage types (Earth and Metal: bludgeoning, piercing, slashing; Air: lightning, thunder, bludgeoning; Water: cold, bludgeoning; Wood: bludgeoning, poison; Fire: fire). The **Bolt** line is the Weave effect (a small, no-save, no-damage rider that replaces the elements' own rider, used whenever the Action's mode is this mix). A **Twist** costs 1 more chi on that use, as for a Master's Twist. Blast Twists use your Blast save DC. Damage-dealing Twists deal the bolt's or Blast's damage type. "Until your next turn" means the start of your next turn.

### Earth + Metal
**1. Magnetism (Earth>Metal)** · control · verb: attract
- **Bolt:** attack rolls that up to two creatures of your choice make against the target with nonmagical metal weapons or metal ammunition have a +1 bonus until your next turn.
- **Twist, Bolt:** if the target holds a nonmagical metal object, it drops it, and the object lands in a space within 10 feet of the target.
- **Twist, Blast:** creatures in the area that wear metal armor have disadvantage on the saving throw.
- **Twist, Ward:** if the attack was made with a metal weapon or metal ammunition, the damage is reduced by an additional PB.
- **Bend:** draw a loose nonmagical metal object of up to 10 pounds within 30 feet into your hand, or sense the direction and rough size of the nearest large mass of metal within 60 feet.

**2. Shielding (Metal>Earth)** · defense · verb: absorb
- **Bolt:** if it hits, you choose yourself or one ally within 30 feet: the next time before your next turn that creature takes damage from a weapon attack, the damage is reduced by half your main modifier (rounded down, minimum 1). The target of the bolt also has disadvantage on the next attack roll it makes against that creature before your next turn.
- **Twist, Bolt:** the absorption applies to the next two weapon attacks that hit that creature.
- **Twist, Blast:** allies of your choice in the area gain the Bolt's absorption.
- **Twist, Ward:** after the Ward, you gain the Bolt's absorption.
- **Bend:** reinforce an object (a door, a strap, a latch) so it holds for 1 hour as if it were twice as strong, or repair a broken nonmagical metal or stone object of up to 10 pounds.

### Earth + Wood
**3. Roots (Earth>Wood)** · control · verb: entangle (extra cost to leave a space)
- **Bolt:** the first time the target moves before your next turn, it spends 15 extra feet of movement leaving its space.
- **Twist, Bolt:** the roots climb the target: it also has disadvantage on the next Dexterity saving throw it makes before your next turn.
- **Twist, Blast:** roots erupt under the area: creatures that fail the saving throw are restrained by the roots until your next turn (escape DC = your Blast save DC).
- **Twist, Ward:** the attacker cannot make another attack with the weapon or natural weapon it just used until the start of its next turn.
- **Bend:** coax a plant within 30 feet to grow, bloom or wither, or weave roots into a rope or ladder up to 30 feet long that holds 300 pounds for 1 hour.

**4. Control (Wood>Earth)** · control · verb: redirect
- **Bolt:** the target has disadvantage on the next ability check or saving throw it makes before your next turn to resist being moved, pushed, pulled or grappled, and one ally of your choice within 30 feet can move up to 10 feet without provoking opportunity attacks.
- **Twist, Bolt:** redirect: the next attack the target makes before your next turn must be made against a creature of your choice within its reach or range, if there is one.
- **Twist, Blast:** each creature that fails the saving throw is slid 10 feet in a straight line you choose (it stops at obstacles) and has its speed reduced to 0 until the end of its next turn.
- **Twist, Ward:** redirect the blow: the attack's damage to you is reduced as usual, and the attacker rolls the same attack against another creature of your choice within 5 feet of it, if there is one.
- **Bend:** shape a wooden object of up to 100 pounds, or move a loose wooden object of up to 15 feet.

**5. Mud (Earth>Water)** · control · verb: ground
- **Bolt:** until your next turn, the target cannot fly or hover higher than 5 feet off the ground (a flying target descends to 5 feet) and its jump distance is 0.
- **Twist, Bolt:** the muck seizes the target: until your next turn its speed is halved and it has disadvantage on Strength checks and Strength saving throws.
- **Twist, Blast:** creatures that fail the saving throw are plastered: until the end of your next turn they have disadvantage on attack rolls and their speed is halved.
- **Twist, Ward:** if the damage is fire damage, it is reduced by an additional PB.
- **Bend:** turn ordinary ground in a 10-foot square into mud, or back, or shape a quantity of wet clay into a simple tool or small pit.

**6. Growth (Water>Earth)** · support · verb: enlarge
- **Bolt:** if it hits, you choose yourself or one ally within 30 feet: that creature counts as one size larger for grappling, shoving and carrying until your next turn.
- **Twist, Bolt:** the creature also gains temporary hit points equal to PB plus your main modifier and has advantage on the next Strength check or Strength saving throw it makes before your next turn.
- **Twist, Blast:** allies of your choice in the area gain the Bolt's growth.
- **Twist, Ward:** after the Ward, you gain the Bolt's growth.
- **Bend:** bring a seed to full growth within 30 feet (a crop, a plant up to 10 feet tall) in 1 minute, or encourage a crystal or mineral deposit to grow a few inches.

### Earth + Fire
**7. Magma/Lava (Earth>Fire)** · damage · verb: scorch (a lasting hazard on the ground)
- **Bolt:** the target leaves glowing footprints for 1 minute: creatures of your choice can follow its trail without a check, and it has disadvantage on Dexterity (Stealth) checks made to hide from you. One ally of your choice within 30 feet can also move up to 10 feet along the trail without provoking opportunity attacks.
- **Twist, Bolt:** a pool of molten rock fills a 5-foot square within 5 feet of the target until the end of your next turn; a creature that enters it or starts its turn there takes fire damage equal to PB.
- **Twist, Blast:** the whole area becomes molten ground until the end of your next turn, with the same effect.
- **Twist, Ward:** molten crust rings you in a 5-foot radius until your next turn: creatures other than you that enter it or end their turn in it take fire damage equal to PB.
- **Bend:** soften or harden a 5-foot cube of stone, glass or metal for 1 minute (soft: it can be shaped like clay; hard: it cools into rock), or keep a patch of ground within 30 feet at a comfortable heat.

**8. Meteor (Fire>Earth)** · damage · verb: delay
- **Bolt:** this bolt's range is 60 feet, and the target has disadvantage on the next Strength or Dexterity saving throw it makes before your next turn.
- **Twist, Bolt:** at the start of your next turn a fragment crashes into the target's current space: creatures of your choice within 5 feet of that point make a Dexterity saving throw against your Blast save DC and take damage equal to PB on a failure.
- **Twist, Blast:** choose any point you can see within 90 feet as the Blast's origin; creatures that fail the saving throw are dazzled by the flash and have disadvantage on attack rolls and saving throws until the end of their next turn.
- **Twist, Ward:** the force splits: one other creature of your choice within 5 feet of the attacker takes damage equal to PB.
- **Bend:** send a flare skyward that can be seen from 10 miles away, or drop a pebble on a small object, lock or latch within 60 feet to strike or break it.

### Air + Metal
**9. Acoustics (Air>Metal)** · utility and support · verb: steady (a clear note sharpens the mind)
- **Bolt:** you and each ally within 10 feet of you have advantage on the next Wisdom saving throw each of you makes before your next turn.
- **Twist, Bolt:** the echo rings through a second creature: a creature of your choice within 10 feet of the target takes damage equal to PB of the bolt's damage type, no saving throw.
- **Twist, Blast:** the Blast ignores half cover and three-quarters cover and passes through a barrier up to 1 foot thick (sound goes around and through).
- **Twist, Ward:** the noise masks the blow: reduce the damage by an additional PB, and creatures within 10 feet of you have advantage on Dexterity (Stealth) checks until your next turn.
- **Bend:** mimic a sound or voice you have heard, carry a whisper to a creature within 120 feet, or make a sound seem to come from a point within 60 feet.

**10. Antimagic (Metal>Air)** · defense · verb: suppress
- **Bolt:** until your next turn, you and each ally within 10 feet of you have a +2 bonus to saving throws against spells or magical effects, and the target has disadvantage on the next Strength or Constitution saving throw it makes before your next turn.
- **Twist, Bolt:** the target loses any magical bonus to AC or saving throws until your next turn.
- **Twist, Blast:** magical darkness and magical silence in the area are suppressed until your next turn, and creatures that fail the saving throw cannot gain temporary hit points from magical sources until then.
- **Twist, Ward:** reduce the damage by an additional PB, or by twice that if it came from a spell or magical effect.
- **Bend:** sense whether an object within 30 feet is magical, or sharpen, polish or mend a nonmagical metal object.

### Air + Wood
**11. Luck (Air>Wood)** · support · verb: fortune (a d20 roll)
- **Bolt:** one ally of your choice within 30 feet has advantage on the next attack roll it makes before your next turn.
- **Twist, Bolt:** you choose yourself or one ally within 30 feet: the next d20 roll that creature makes before the end of your next turn is treated as a 10 if it is lower.
- **Twist, Blast:** enemies that fail the saving throw cannot score a critical hit until the end of your next turn.
- **Twist, Ward:** reduce the damage by an additional PB; if the damage is reduced to 0, you do not use up your Reaction.
- **Bend:** predict the weather for the next 24 hours, or spend 1 minute searching a place and find one mundane item the DM judges plausible there.

**12. Time (Wood>Air)** · control · verb: rewind
- **Bolt:** the target subtracts PB from the next saving throw it makes before your next turn.
- **Twist, Bolt:** rewind: you choose yourself or one ally within 30 feet; at the start of your next turn that creature returns to the space it occupies now (or the nearest unoccupied space) if it is within 60 feet of it; the stutter also gives the target disadvantage on the next Dexterity saving throw it makes before the end of your next turn.
- **Twist, Blast:** creatures that fail the saving throw are slowed: until the end of your next turn they can take either an action or a bonus action on their turn, not both.
- **Twist, Ward:** you take the Ward-reduced damage at the start of your next turn instead of now (it cannot be reduced again), and the time you gain gives the attacker disadvantage on its next attack roll against you before the end of its next turn.
- **Bend:** slow a falling creature or object within 30 feet to 60 feet per round for 1 minute, or age a plant, fruit or fresh wound-dressing by a few days (ripen, wither, set).

### Air + Water
**13. Mist (Air>Water)** · defense · verb: blur (distance)
- **Bolt:** until your next turn, attack rolls against you from more than 30 feet away have disadvantage.
- **Twist, Bolt:** the mist clings: until your next turn attack rolls against you from more than 10 feet away have disadvantage, and until the end of your turn you can move through the spaces of other creatures (you cannot end your move in one).
- **Twist, Blast:** the area fills with fog until your next turn: ranged attacks into or out of it have disadvantage.
- **Twist, Ward:** if the attack was ranged, the attacker has disadvantage on all attack rolls against you until your next turn.
- **Bend:** condense a gallon of drinkable water from the air, or create fog in a 10-foot cube for 1 minute.

**14. Illusion (Water>Air)** · utility · verb: counterfeit
- **Bolt:** you create a minor illusory image or sound (nothing larger than a 5-foot cube, no real effect) within 30 feet of the target; it lasts until your next turn, and the reassuring sight lets one ally of your choice within 30 feet regain hit points equal to half your main modifier (rounded down, minimum 1).
- **Twist, Bolt:** the image is a Medium creature of your choice that moves 30 feet on your turn as part of your Bonus Action; the target, distracted by the image, takes a penalty equal to your PB to the first attack roll it makes before your next turn.
- **Twist, Blast:** creatures that fail the saving throw believe a feature you choose (a wall, a chasm, a doorway) is present or absent until the end of your next turn, will not willingly walk through a false wall or into a false chasm, and have disadvantage on attack rolls against targets on the far side of it.
- **Twist, Ward:** an illusion of you stays in your space until your next turn while you are 10 feet away from it (you appear there); reduce the damage by an additional PB.
- **Bend:** create a minor illusion (an image or sound no larger than a 5-foot cube) for 1 minute that creatures can see through with an Investigation check against your Blast save DC.

### Air + Fire
**15. Friction (Air>Fire)** · damage · verb: momentum (damage from movement)
- **Bolt:** until your next turn the target cannot move more than 20 feet on its turn, and one ally of your choice within 30 feet can move up to 10 feet without provoking opportunity attacks.
- **Twist, Bolt:** heat of motion: if the target ends its next move having moved at least 10 feet, it takes damage equal to PB + your main modifier.
- **Twist, Blast:** creatures that fail the saving throw and move at least 10 feet on their next turn take damage equal to PB.
- **Twist, Ward:** turn the blow into momentum: reduce the damage by an additional PB, and you have advantage on the next bolt attack roll you make before the end of your next turn.
- **Bend:** make a 10-foot-square surface slippery or grippy for 1 hour, or rub two objects together to make heat for a fire, smoothing a rough edge in the process.

**16. Enchantment (Fire>Air)** · control · verb: sway
- **Bolt:** the target has disadvantage on Wisdom (Insight) checks against you for 1 minute, and you have advantage on Charisma (Persuasion and Deception) checks against it.
- **Twist, Bolt:** the target is charmed by you until the end of your next turn: it cannot attack you or target you with harmful effects, and it has disadvantage on attack rolls against your allies, and the charm ends if you or an ally harms it.
- **Twist, Blast:** creatures that fail the saving throw must use their next movement to approach the center of the area (if able, and they will not move into obvious danger).
- **Twist, Ward:** the attacker makes a Wisdom saving throw against your Blast save DC and cannot attack you until the end of its next turn on a failure; reduce the damage by an additional PB.
- **Bend:** kindle a flame that carries your voice 60 feet, read the mood of creatures within 30 feet (calm, wary, hostile), or calm a nonhostile beast.

### Metal + Water
**17. Rust (Metal>Water)** · control · verb: corrode (gear)
- **Bolt:** until your next turn, the damage rolls of the target's weapon attacks (natural weapons count) are reduced by PB.
- **Twist, Bolt:** the corrosion lasts 1 minute, each further Rust bolt that hits the target increases the reduction by 1, up to PB and a half (rounded down), and the target's weapon attack rolls take a -1 penalty. Rust effects do not otherwise stack.
- **Twist, Blast:** creatures that fail the saving throw and wear nonmagical metal armor have disadvantage on Dexterity checks and Dexterity saving throws until the end of your next turn.
- **Twist, Ward:** the attacker's weapon attacks deal PB less damage until the end of its next turn, and the damage you take is reduced by an additional PB. Rust reductions on the same creature do not add together: use the largest.
- **Bend:** rust or clean a nonmagical metal object of up to 10 pounds, or test whether a metal object is pure.

**18. Acid (Water>Metal)** · damage · verb: dissolve (cover and shields)
- **Bolt:** if a nonmagical object of wood, cloth or leather up to 1 foot thick gives the target cover, the bolt dissolves it for this attack: the target does not benefit from that cover. If it hits, the cleansing runoff lets one ally of your choice within 30 feet regain hit points equal to half your main modifier (rounded down, minimum 1).
- **Twist, Bolt:** the acid clings: at the end of the target's next turn it takes damage equal to PB.
- **Twist, Blast:** a creature that fails the saving throw and holds a nonmagical shield loses the shield's AC bonus until the end of your next turn.
- **Twist, Ward:** if the attacker used a natural weapon (a claw, a bite, a tail), it has disadvantage on the next melee attack roll it makes before the end of its next turn; reduce the damage by an additional PB.
- **Bend:** etch a surface or dissolve a nonmagical rope, hinge or lock mechanism within 30 feet over 1 minute.

### Metal + Fire
**19. Shrapnel (Metal>Fire)** · damage and support · verb: splinter (a hit breaks the next shot open)
- **Bolt:** if it hits, the next bolt attack roll you make this turn has advantage, and one ally of your choice within 30 feet regains hit points equal to half your main modifier (rounded down, minimum 1).
- **Twist, Bolt:** the splinters keep flying: each later bolt that hits this turn deals extra damage equal to half PB (minimum 1) of its damage type.
- **Twist, Blast:** each creature that fails the saving throw takes damage equal to half PB (minimum 1), of the Blast's damage type, the first time an ally hits it with an attack before your next turn.
- **Twist, Ward:** the next attack roll an ally makes against the attacker before your next turn has advantage; reduce the damage by an additional PB.
- **Bend:** shape a handful (about 20) of nonmagical caltrops or needles from a metal object in 1 minute, or heat and shatter a metal object of up to 5 pounds.

**20. Explosion (Fire>Metal)** · damage · verb: concuss (the blast unsteadies everything near it)
- **Bolt:** if it hits, the target and each other creature of your choice within 5 feet of it have disadvantage on the next Strength, Dexterity or Constitution saving throw they make before your next turn.
- **Twist, Bolt:** the target takes extra damage of the bolt's damage type equal to PB if it is within 5 feet of a wall, a Large or larger object, or another creature (not you), since the explosion has nowhere to go, and equal to half PB (rounded down, minimum 1) otherwise.
- **Twist, Blast:** creatures that fail the saving throw are hurled 15 feet away from the center of the area and have disadvantage on the first attack roll and the first saving throw they make before the end of their next turn.
- **Twist, Ward:** a burst knocks the attacker back 10 feet if it is Large or smaller; reduce the damage by an additional PB.
- **Bend:** shatter a lock, door or fragile object within 30 feet (DM judgment, up to 5 inches thick), or set off a harmless display of sparks and noise.

### Wood + Water
**21. Sap (Wood>Water)** · support and control · verb: seal
- **Bolt:** one creature of your choice within 30 feet that has 0 hit points is stable, and the clinging sap halves the speed of the target of the bolt and gives it disadvantage on the next Dexterity saving throw it makes, both until the start of your next turn.
- **Twist, Bolt:** the creature is also sealed: it regains hit points equal to PB, and until the end of your next turn it cannot be poisoned and any bleeding or ongoing damage on it ends.
- **Twist, Blast:** sticky sap covers the area: creatures that fail the saving throw have their speed reduced to 0 and disadvantage on Dexterity saving throws until the end of your next turn, and can end the speed loss early by using an action to make a Strength check against your Blast save DC.
- **Twist, Ward:** reduce the damage by an additional PB; one ally within 5 feet of you of your choice benefits from the same reduction against the same attack.
- **Bend:** tap a gallon of sap or resin, or make an adhesive that bonds objects permanently (up to 50 pounds).

**22. Life (Water>Wood)** · healing · verb: vitality (Hit Dice)
- **Bolt:** one creature of your choice within 30 feet can immediately spend one Hit Die to heal (no action, once per turn).
- **Twist, Bolt:** the creature adds your main modifier to the healing of that Hit Die.
- **Twist, Blast:** allies of your choice in the area can each spend one Hit Die as the Bolt.
- **Twist, Ward:** as part of the Ward you may spend one Hit Die to heal; reduce the damage by an additional PB.
- **Bend:** sprout or heal a plant within 30 feet, or sense the number and position of living creatures within 30 feet.

### Wood + Fire
**23. Charcoal (Wood>Fire)** · damage (lingering) and support · verb: smolder (slow-burning embers)
- **Bolt:** a warm glow settles on a creature of your choice within 30 feet: it has advantage on the next Constitution saving throw it makes before your next turn.
- **Twist, Bolt:** embers lodge in the target: at the start of your next turn it takes damage equal to half PB (rounded down, minimum 1).
- **Twist, Blast:** the area smolders until the end of your next turn; creatures of your choice (other than you) that end their turn there take damage equal to half PB (rounded down, minimum 1), and unattended flammable objects in it ignite.
- **Twist, Ward:** reduce the damage by an additional PB; any ongoing burning on you ends, and you have advantage on saving throws against catching fire or ongoing damage until your next turn.
- **Bend:** carry a flame in a closed hand for 8 hours, make charcoal or ink from wood, or preserve food for a week.

**24. Smoke (Fire>Wood)** · control and defense · verb: veil (hide in smoke)
- **Bolt:** a puff of smoke covers you: you can take the Hide action as part of the Action even without cover or concealment.
- **Twist, Bolt:** the target has disadvantage on attack rolls against creatures more than 10 feet away, and its speed is reduced by 5 feet, until your next turn.
- **Twist, Blast:** creatures that fail the saving throw are blinded until the end of your next turn, and allies of your choice in the area cannot be targeted by ranged attacks from more than 30 feet away until your next turn.
- **Twist, Ward:** reduce the damage by an additional PB; as a free action you move 5 feet and take the Hide action.
- **Bend:** produce and shape smoke (a signal, a 10-foot cube of harmless smoke, a smoke trail), or clear smoke from a space within 30 feet.

## Deepening features (L7, and one more at L14)
"**Vessel bolts**" of an element = your bolts in that element's pure mode and in any blend whose Vessel is that element. "Half PB" is rounded down, minimum 1. Each feature's Ward effect applies to Elemental Wards you use in a mode of that element (pure or Vessel). Every element has three features: **offense**, **defense** and **utility**; the offense feature has a different trigger per element so no two feel alike.

| Element | Offense | Defense | Utility |
|---|---|---|---|
| **Earth** | **Fault Line:** once per turn, when a Vessel bolt hits a creature standing on the ground, it takes extra damage equal to half PB plus 1. | **Stoneheart:** your Earth Wards reduce damage by an additional half PB, until your next turn you have advantage on Strength saving throws, and the creature whose attack triggered the Ward has its speed reduced by 10 feet until the start of its next turn. | **Quarrymaster:** proficiency in Athletics (expertise if you have it). Your Earth Bends reach 60 feet and can shape or soften up to 20 feet of stone; you climb stone at your full speed. |
| **Air** | **Crosswind:** once per turn, when a Vessel bolt hits a creature already hit by one of your bolts this turn, it takes extra damage equal to half PB plus 1. | **Featherstep:** your Air Wards reduce damage by an additional half PB, and you can move up to 5 feet without provoking opportunity attacks as part of the Ward. | **Skybound:** proficiency in Acrobatics (expertise if you have it). Your Air Bends can carry a willing Medium creature up to 20 feet with a gust; it takes no fall damage from the move. |
| **Metal** | **Edgewise:** once per turn, when a Vessel bolt hits a creature wearing metal armor or wielding a metal weapon, it takes extra damage equal to half PB plus 1. | **Plated:** your Metal Wards reduce damage by an additional half PB, and you gain a +1 bonus to AC until your next turn. | **Smithcraft:** proficiency in Investigation (expertise if you have it). Your Metal Bends can mend a broken metal object and tell you the composition and purity of any metal you touch. |
| **Water** | **Undertow:** once per turn, when a Vessel bolt hits a creature below its hit point maximum, it takes extra damage equal to half PB plus 1. | **Ebb and Flow:** your Water Wards reduce damage by an additional half PB, and you regain hit points equal to half PB. | **Wellspring Hands:** proficiency in Medicine (expertise if you have it). Your Water Bends can purify or create up to 10 gallons, and you can breathe water and swim at your full speed for 1 hour. |
| **Wood** | **Packbond:** once per turn, when a Vessel bolt hits a creature with one of your allies within 5 feet of it, it takes extra damage equal to half PB plus 1. | **Heartwood Skin:** your Wood Wards reduce damage by an additional half PB, and you have advantage on the next saving throw against poison or disease before your next turn. | **Green Thumb:** proficiency in Nature (expertise if you have it). Your Wood Bends can speak to plants (they answer simply) and grow or shape them across 20 feet. |
| **Fire** | **Close Burn:** once per turn, when a Vessel bolt hits a creature within 15 feet of you, it takes extra damage equal to half PB. | **Cinder Cloak:** your Fire Wards reduce damage by an additional half PB, and any ongoing fire damage on you ends. | **Hearth-Keeper:** proficiency in Intimidation (expertise if you have it). Your Fire Bends can warm and dry a 20-foot area, cook, and carry a signal flame to 10 miles. |

Notes for the sim: the five offense features other than Fire's are small (half PB plus 1 once per turn; Close Burn stays at half PB because the Fire trees carry more damage already; raised from half PB in Round E3) on purpose, since a Master's tree and Imprint carry more damage; the defense features add a rider to Ward use of that element. Where the offense or defense feature repeats a tree effect, rewrite it (see the check below).

## Signature-verb ledger (for the uniqueness check)
attract and disarm (Magnetism), absorb (Shielding), entangle (Roots), redirect (Control), ground (Mud), enlarge (Growth), scorch (Magma/Lava), delay (Meteor), steady (Acoustics), suppress (Antimagic), fortune (Luck), rewind (Time), blur by distance (Mist), counterfeit (Illusion), momentum (Friction), sway (Enchantment), corrode (Rust: weapon damage reduction), dissolve cover (Acid), splinter (Shrapnel: advantage chain), concuss (Explosion), seal (Sap), vitality/Hit Dice (Life), smolder (Charcoal), veil/hide (Smoke). No verb is used twice.

## Overlap check done on this draft
A keyword scan of the 24 cards against all 194 `abilities.json` nodes, `masterCalling.json` and `spiritCalling.json` found that most signature mechanics are unused (no hits for rewind, fortune as a d20 treated as 10, hurling, sealing, size growth, footprint tracking, illusory images, corrosion, caltrops, hiding in smoke, and so on). Near-misses that were fixed: Magnetism's disarm overlapped **Master of Metal** (tear weapons from creatures), so its Bolt is now a +1 attraction bonus and the drop is a Twist; Luck's "critical hit becomes a normal hit" duplicated **Living Metal**, so it is now "no Reaction used if reduced to 0". Near-misses kept on purpose: Mist's Ward (**Mist Ward** also obscures you; ours is only vs ranged attackers), Shrapnel's ally crit range (**Lethal Edge** and **Living Metal** are about your own crits and crits against you), Life's Hit Die (**Recuperation** is a short-rest bonus). Stage 3 should repeat this scan after any text change.

## Stage 2 answers (settled)
Tier is fine, flagged cards are fine for now, damage Twists stay as written and the sim decides, **pure modes get no Twist**, and the Deepening/Body/Apex text was written (above).

## Rules applied alongside this draft
Opposite pairs are now forbidden for Weavers in the app (`isWeaverPair` in `src/core/config.ts`, `makeLegal`, `validateCharacter`, the builder's disabled second-element options, `elementium.json`, `Elementium_4.docx`, `docs/tree-rules.md`, tests).

## Stage 3: sim verdicts and the changes applied
Measured by `src/sim/weaver.test.ts` (tables in `docs/reports/Weaver_Report.md`, method and knobs in `docs/sim-findings/weaver.md`). Numbers are damage-equivalent per round, sustained, mean of the 12 pairs unless noted; the card values are first-pass estimates, so read the ratios, not the digits.

**What the first run found:** the draft was inside the Master band, but a Twist (+1 chi) was worth about a third of a plain Ward per chi, so every Twist-based Binding beat was worth about nothing (Tension and Fusion Bodies 0.0, Fusion Apex 0.0), a pure mode was worth about 65% of a blend, Fusion Body was a no-op, and four cards were nearly dead (Shrapnel 0.5, Explosion 1.0, Acoustics 1.3, Rust 1.4 against a pair mean of 2.6).

**Applied (the text above):**
1. **Combo** (L3): every second Bolt or Blast Twist is free if you alternate the two mixes. Priced at half chi on the Action's Twists only; a Ward Twist is never free (making it half price pushed support to 1.65x).
2. **Focus** (L3): pure bolts deal half PB extra once a turn. Tested at 0 to 1 PB with and without Combo: with Combo alone blend/pure is 1.99, with Focus alone 0.85, with both 1.11 (the best balance; 0.25 PB Focus is 1.37).
3. **Fusion Body:** both mixes' Twists on every Bolt and Blast Twist in Elemental Body (first adopted on every use including Ward, trimmed after the `bodyShared` what-if: see the trim note below); **Convergence** now gives both Twists on every Twist (one chi, the larger damage only). **Tension Body:** Clash costs no damage; **Breaking Point:** the second Clash is once a combat (twice a turn was 4.4 at one enemy against Harmony's 1.3).
4. **Four new cards** (Acoustics, Rust, Shrapnel, Explosion), drafted, then checked and priced by a separate review agent over two rounds (it found five overlaps with tree and Calling nodes, including `abilities.json` line 665, and re-priced several lines). The agent's wording was adopted for Shrapnel's Twist Bolt and Explosion's Bolt.

**Result:** damage peak 1.43x (Tension) and 1.37x (Fusion) against the Master band, support peak 1.42x (Fusion), healing at most 0.88x. The Bodies of Tension and Fusion price at only 0.2-0.4 because the Body line is modelled as a stand-alone 5-chi play (the free Twists inside the Body are not counted); the Apexes carry those Bindings (Harmony 1.5 and 4.3, Tension 3.0 and 2.3, Fusion 1.4 and 1.2).

**Card parity pass** (reviewed by the same agent in a third round, which re-priced nine cards blind and found new overlaps and four generous prices): pair spreads fell from 5-49% to 2-24% (largest Earth+Metal, Magnetism 5.3 against Shielding 6.6); every blend is now between 4.3 and 6.6 against a mean of 5.3. Trimmed: Meteor (Twist Bolt PB, no main modifier), Charcoal (Twist Bolt half PB, the Blast smolders for a turn, allies are not burned), Magnetism (the dropped object lands near the target), Sap (Blast Twist speed 0, Ward Twist shares the full reduction with an ally, Bolt priced near zero as the reviewer found, Twist Bolt also heals PB). Raised: Antimagic (+2 to saves against spells or magical effects, Ward Twist double against magic), Mud (speed halved), Growth (temporary hit points PB plus main modifier), Mist (the Twist Bolt adds disadvantage from more than 10 feet), Roots (10 extra feet), Rust (Bolt PB, stacking to PB and a half, no adding with other Rust reductions), Explosion (Twist Bolt PB if the target is confined, half PB otherwise). Highest left: Shielding 6.6, Smoke 6.1; lowest: Time 4.3, Antimagic 4.4. The reviewer's own blind estimates were 3 to 4x lower on a few support riders (Sap's Bolt, Antimagic's Bolt, Growth's Twist Bolt, Mud's Twist Bolt); those lines were cut in the sim, so the sim and the reviewer now agree within about 30% on them.

**Still open:** the Deepening features (about +0.03 of a yardstick each), and the Body-line pricing model.

**Fusion Body trim (after the `bodyShared` what-if):** with the Body and its free Twists as one purchase, both Twists on every Ward pushed Fusion's support peak to 1.64-1.72x (band 1.45). Fusion Body now applies to the Action's Bolt and Blast Twists only, never to a Ward Twist. Measured outcome in `docs/sim-findings/weaver.md`.
