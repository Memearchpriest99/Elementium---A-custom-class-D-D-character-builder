# Elementium skill tree (Chakra): design draft

This is the working draft of every node in the tree. The same text lives in `src/data/abilities.json`, which the app
reads; edit either, then keep the other in step (`src/data/skillTree.test.ts` fails when names, texts, costs or variants differ). Node numbers (`#`)
match the hover panel and the printed tree; `#0` is the free start node.

## Decided rules

- **Ordinary nodes upgrade** an existing class feature (Bend, Bolt, Blast, Ward, Elemental Body), chi, or give a small
  general benefit. **Advanced (diamond) nodes never upgrade a feature**: they grant a **new, element-specific ability**
  that costs chi. Each diamond has one entry per element; a character sees the entry for their own element(s)
  (Master: main element; Weaver: choose one of their two each use; Spirit: Light or Dark each use).
- Inner band: simple, low-level (levels 2-8); the 8 entrance diamonds are 1-2 chi abilities that match the clump
  they lead into. Outer band: mid-level (6-14), themed by the clump specialty; the 8 exit diamonds are stronger new
  abilities of the same family (2-3 chi). Boundary: one wedge per element, about level 15 power, four distinct perks
  (Bolt, Ward, Bend + Blast, Body). Elemental mastery: 9 nodes per element, equal strength: 3 bolt, 2 Blast, 1 Ward,
  1 Bend, 1 Body signature benefit, 1 Body upgrade.
- **No double effects.** A node never repeats something a class feature already does: no resistance or immunity to
  your own damage types (Elemental Resistance at level 6 and One with the Element at level 18 cover that), nothing that
  copies the additional effect of your element's bolt (Fire: ignite a flammable object / dim light; Water: -10 speed; Air:
  push 5 feet; Earth: difficult terrain; Metal: pull 5 feet; Wood: temporary hit points equal to proficiency; Light: no
  benefit from invisibility or darkness; Dark: no healing until the next turn), and no flat stat bonus appears twice in
  the tree (max chi, bolt attack, HP per level, speed and unarmored AC each have exactly one source, plus the single
  Second Skin step). Diamond variants follow the same rule for their own element.
- **Elemental mastery is level 16+ power.** Every one of the 72 nodes is meant to rank with capstone features of other
  classes (Paladin Holy Nimbus, Sorcerer Draconic Presence, Fighter Action Surge, Monk Empty Body, Cleric Avatar of
  Battle): auras, extra bolts, maximum-damage turns, near-immunity windows, and once-per-rest 8d6-16d6 area attacks that
  cost 5 chi. The cost of reaching them (about 12-14 points of path) is the balance.
- Chi costs are set per node (inner 1-2, outer 2-3). The class has no spells: nothing here duplicates a spell or grants
  spellcasting.
- Decided earlier: the inner ring-1 **Elemental Guard** node is the defense option for unarmored characters; bolt damage
  scaling lives mainly in the Fire/Damage clump; chi gets more uses and efficiency from several outer and mastery nodes;
  the per-element Elemental Body benefits are mastery nodes.

## Upgrade coverage (number of upgrade nodes per feature and region)

| Feature | Inner | Outer | Boundary | Mastery |
|---|---|---|---|---|
| bend | 5 | 3 | 8 | 8 |
| bolt | 4 | 13 | 8 | 24 |
| blast | 2 | 7 | 8 | 16 |
| ward | 3 | 6 | 8 | 8 |
| body | 0 | 6 | 8 | 16 |
| chi | 2 | 4 | 0 | 0 |
| general | 5 | 13 | 0 | 0 |

## Node census

Start #0; inner ring 1 #1-4, ring 2 #5-13, ring 3 #14-29 (8 entrance diamonds on the even positions); outer #30-89
(8 exit diamonds #66, 69, 72, 75, 78, 81, 84, 87); Boundary #90-121 (4 per element); Elemental mastery #122-193
(9 per element: Fire 122-130, Metal 131-139, Earth 140-148, Light 149-157, Water 158-166, Wood 167-175, Air 176-184,
Dark 185-193).

## Inner band

### Start node

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 0 | `start` | Origin | general | The shared starting star. It is free and not counted as a spent point. |

### Ordinary nodes (21)

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 1 | `inner-r1-00` | Attunement | chi | Your maximum chi increases by 1. |
| 2 | `inner-r1-01` | Elemental Guard | general | While you wear no armor, your AC equals 10 + your Dexterity modifier + your main ability modifier (this part is at most +3). |
| 3 | `inner-r1-02` | Student of the Elements | general | You gain proficiency in one skill of your choice. |
| 4 | `inner-r1-03` | Hardy | general | Your hit point maximum increases by 1 for each Elementium level you have. |
| 5 | `inner-r2-00` | Wider Bend | bend | Your Bend effects can affect a 10-foot cube of material or a 40-foot radius of light or dim light. |
| 6 | `inner-r2-01` | Lasting Bend | bend | A lasting Bend effect can last up to 10 minutes instead of 1 minute. |
| 7 | `inner-r2-02` | Far Bend | bend | Your Bend effects can reach elements within 60 feet of you. |
| 8 | `inner-r2-03` | Steady Aim | bolt | You gain a +1 bonus to bolt attack rolls. |
| 9 | `inner-r2-04` | Keen Bolt | bolt | The first bolt that hits on each of your turns deals 2 extra damage. |
| 10 | `inner-r2-05` | Wide Blast | blast | The area of your Blast is a 10-foot-radius sphere instead of 5 feet. |
| 11 | `inner-r2-06` | Potent Blast | blast | The save DC of your Blast increases by 1. |
| 12 | `inner-r2-07` | Stout Ward | ward | Elemental Ward reduces damage by 2 more. |
| 13 | `inner-r2-08` | Chi Flow | chi | Once per turn, when a bolt of yours reduces a creature to 0 hit points, you regain 1 chi. |
| 15 | `inner-r3-01` | Rattling Bolt | bolt | The first bolt that hits on each of your turns gives the target a -2 penalty to its next attack roll before the start of your next turn. (Damage + Control) |
| 17 | `inner-r3-03` | Deflecting Ward | ward | When you use Elemental Ward against an attack roll, the attacker has disadvantage on its next attack roll against you before the end of its next turn. (Control + Defense) |
| 19 | `inner-r3-05` | Prepared Mind | general | You gain a +2 bonus to initiative and to passive Perception. (Defense + Utility) |
| 21 | `inner-r3-07` | Gentle Hands | bend | Once per long rest, as part of a Bend you can let one creature you touch regain hit points equal to your Elementium level. (Utility + Healing) |
| 23 | `inner-r3-09` | Shared Resolve | ward | When you use Elemental Ward, one ally you can see within 15 feet gains +1 AC until the start of your next turn. (Healing + Support) |
| 25 | `inner-r3-11` | Swift Allies | bend | When you use Elemental Bending as a Bonus Action, one ally you can see within 30 feet can move up to 10 feet without provoking opportunity attacks. (Support + Mobility) |
| 27 | `inner-r3-13` | Nimble | general | Your speed increases by 5 feet. (Mobility + Summoning) |
| 29 | `inner-r3-15` | Marked Target | bolt | A creature hit by your bolt is marked until the start of your next turn; the next bolt you hit it with deals 1d4 extra damage. (Summoning + Damage) |

### Entrance diamonds: new abilities (8)

**#14 Lash** (`inner-r3-00`): 1 chi, Action. An elemental strike of its own (not a bolt): make a melee attack with reach 10 feet using your bolt attack bonus. On a hit it deals 2d6 damage of a type from your element's options, plus the effect of your element below.

| Element | Variant |
|---|---|
| Fire | Ember Lash: the target ignites and takes 1d4 fire damage at the start of its next turn. |
| Metal | Chain Lash: the target's AC is reduced by 2 until the end of its next turn. |
| Earth | Stone Lash: the target must succeed on a Strength saving throw against your Blast save DC or fall prone. |
| Light | Dawn Lash: the target is dazzled: it has disadvantage on its next attack roll. |
| Water | Tide Lash: the target has disadvantage on Dexterity saving throws until the end of its next turn. |
| Wood | Thorn Lash: the target takes 1d4 poison damage at the start of its next turn. |
| Air | Whip Crack: the target is deafened until the end of its next turn and you can move up to 5 feet without provoking opportunity attacks. |
| Dark | Gloom Lash: you gain temporary hit points equal to your proficiency bonus. |

**#16 Snare** (`inner-r3-02`): 1 chi, Action. Choose one creature within 30 feet. It must succeed on a saving throw against your Blast save DC or suffer a condition until the end of your next turn.

| Element | Variant |
|---|---|
| Fire | Scorching Dread: Wisdom save; on a failure it is frightened of you. |
| Metal | Iron Tether: Strength save; on a failure bands of metal hold it: its speed is reduced by 20 feet and it has disadvantage on attack rolls. |
| Earth | Stone Grasp: Strength save; on a failure its feet are held by stone: its speed is 0 and it cannot be moved against its will. |
| Light | Dazzle: Constitution save; on a failure it is blinded. |
| Water | Numbing Cold: Constitution save; on a failure it has disadvantage on attack rolls and Dexterity saving throws. |
| Wood | Rooting Vines: Strength save; on a failure it is restrained by roots. |
| Air | Gale Slam: Strength save; on a failure it is knocked prone and deafened. |
| Dark | Shroud of Dread: Wisdom save; on a failure it has disadvantage on attack rolls and cannot see farther than 10 feet. |

**#18 Barrier** (`inner-r3-04`): 2 chi, Action. Create a wall of your element 10 feet long, 10 feet high and 1 foot thick on solid ground within 30 feet. It lasts 1 minute, provides half cover, and has AC 12 and 20 hit points. Its material gives it the property below.

| Element | Variant |
|---|---|
| Fire | Wall of Flame: a creature that touches or ends its turn next to the wall takes 1d6 fire damage. |
| Metal | Iron Plate: the wall has AC 16 and 30 hit points. |
| Earth | Stone Wall: the wall has 40 hit points and cannot be moved by force. |
| Light | Radiant Screen: the wall sheds bright light in a 20-foot radius and enemies that touch it have disadvantage on their next attack roll. |
| Water | Wall of Water: ranged attacks through the wall have disadvantage and the ground next to it is difficult terrain. |
| Wood | Thicket Wall: the wall's sides are difficult terrain for enemies. |
| Air | Wall of Wind: ranged weapon attacks through the wall have disadvantage and small objects cannot cross it. |
| Dark | Wall of Shadow: the wall blocks line of sight. |

**#20 Attune** (`inner-r3-06`): 1 chi, Action. Attune your senses to your element for 10 minutes and gain the sense below.

| Element | Variant |
|---|---|
| Fire | Heat Sight: you see warm-blooded creatures within 60 feet through darkness and smoke. |
| Metal | Metal Sense: you sense metal objects, constructs and armored creatures within 60 feet. |
| Earth | Tremorsense: you gain tremorsense out to 20 feet. |
| Light | True Sight: you can see through magical and mundane illusions of light within 30 feet and read any writing, however faded. |
| Water | Tide Sense: you breathe water and gain a swim speed equal to your speed. |
| Wood | Verdant Sense: you sense living creatures within 30 feet, even behind cover. |
| Air | Wind Whisper: you clearly hear sounds within 120 feet and have advantage on Perception checks that rely on hearing. |
| Dark | Night Sight: you gain darkvision out to 60 feet (or extend yours by 30 feet). |

**#22 Mend** (`inner-r3-08`): 1 chi, Bonus Action. One creature within 30 feet regains 1d8 + your main ability modifier hit points (2d8 at level 9), plus the benefit below.

| Element | Variant |
|---|---|
| Fire | Cauterize: it also ends the frightened condition on itself. |
| Metal | Tempered Mend: it also gains +1 AC until the end of its next turn. |
| Earth | Stone Mend: it also gains temporary hit points equal to your proficiency bonus. |
| Light | Soothing Light: it also ends the blinded or deafened condition. |
| Water | Cleansing Mend: it also ends one effect that is restraining or slowing it. |
| Wood | Verdant Mend: it regains additional hit points equal to your proficiency bonus. |
| Air | Breath of Life: it can stand up from prone without spending movement and moves 10 feet without provoking opportunity attacks. |
| Dark | Borrowed Life: one creature you can see within 30 feet takes necrotic damage equal to half the healing. |

**#24 Rally** (`inner-r3-10`): 1 chi, Bonus Action. One ally you can see within 30 feet gains a benefit until the end of your next turn.

| Element | Variant |
|---|---|
| Fire | Kindled Strikes: their next hit deals an extra 1d4 fire damage. |
| Metal | Tempered Guard: they gain +1 AC. |
| Earth | Steadfast: they gain temporary hit points equal to your proficiency bonus. |
| Light | Guiding Light: they add 1d4 to attack rolls. |
| Water | Calm Waters: they have advantage on their next saving throw. |
| Wood | Fresh Growth: they regain hit points equal to your proficiency bonus at the start of their next turn. |
| Air | Tailwind: their speed increases by 10 feet and they do not provoke opportunity attacks. |
| Dark | Shadow Edge: their next hit deals an extra 1d4 necrotic damage. |

**#26 Slipstream** (`inner-r3-12`): 1 chi, Bonus Action. Reposition yourself without provoking opportunity attacks, as described below.

| Element | Variant |
|---|---|
| Fire | Flare Dash: move up to 15 feet in a straight line, leaving a trail of embers that light the path. |
| Metal | Magnetic Dash: launch yourself up to 15 feet toward a metal surface or a creature wearing metal. |
| Earth | Burrow Step: sink into earth or stone and emerge up to 10 feet away. |
| Light | Beam Step: move up to 15 feet to a space you can see along a beam of light. |
| Water | Slide: move up to 15 feet, ignoring difficult terrain. |
| Wood | Vine Swing: gain a climb speed of 20 feet and move up to 10 feet. |
| Air | Gust Hop: jump up to 10 feet, horizontally or vertically. |
| Dark | Shadow Step: move up to 15 feet to a space in dim light or darkness you can see. |

**#28 Conjure** (`inner-r3-14`): 2 chi, Action. Conjure a small servant of your element for 1 minute. It has AC 12, hit points equal to 5 + twice your Elementium level, speed 30 feet, and acts on your turn: you command it as part of your Bonus Action. Its attack uses your bolt attack bonus and deals 1d6 damage of your element's type.

| Element | Variant |
|---|---|
| Fire | Ember Sprite: its hits ignite the target, which takes 1d4 fire damage at the start of its turn. |
| Metal | Iron Pup: it has AC 15. |
| Earth | Clay Guardian: it has double hit points. |
| Light | Mote of Dawn: it sheds bright light in a 20-foot radius and allies within 10 feet of it add 1d4 to attack rolls. |
| Water | Water Mote: it has a swim speed of 40 feet and its hits give the target disadvantage on its next Dexterity saving throw. |
| Wood | Sapling Warden: it regains 2 hit points at the start of each of your turns. |
| Air | Zephyr: it has a fly speed of 40 feet. |
| Dark | Gloom Wisp: it can move through other creatures' spaces and has advantage on attack rolls against creatures in dim light or darkness. |

## Outer band

### Fire clump: Damage

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 30 | `outer-fire-damage-b` | Searing Bolt | bolt | The first bolt that hits on each of your turns deals 2 extra damage of its type. |
| 45 | `outer-fire-damage-a` | Lethal Edge | bolt | Your bolt attack rolls score a critical hit on a roll of 19 or 20. |
| 46 | `outer-fire-damage-d` | Greater Blast | blast | Your Blast deals 3d6 damage instead of 2d6. |
| 47 | `outer-fire-damage-e` | Pinning Bolt | bolt | A creature hit by two of your bolts in the same turn cannot take the Dash or Disengage action until the start of your next turn. |
| 65 | `outer-fire-damage-c` | Volley Focus | bolt | When you make three or more bolts with one use of Elemental Bending, you or one ally you can see within 30 feet gains temporary hit points equal to your proficiency bonus (they do not stack; keep the higher). |
| 67 | `outer-fire-damage-h` | Cauterize | bolt | When a bolt of yours reduces a creature to 0 hit points, you regain hit points equal to your proficiency bonus plus your main ability modifier (once per turn). |
| 89 | `outer-fire-damage-f` | Piercing Force | bolt | Your bolts and Blast ignore resistance to their damage type. |

**#66 Cataclysm** (`outer-fire-damage-g`): 3 chi, Action. Unleash a 15-foot cone or a 30-foot line (5 feet wide) of your element. Creatures in it make a Dexterity saving throw against your Blast save DC, taking 4d8 damage of a type from your element's options on a failure, or half as much on a success, plus the effect below on a failure.

| Element | Variant |
|---|---|
| Fire | Inferno Cone: creatures catch fire and take 1d6 fire damage at the start of each of their turns until they use an action to douse the flames. |
| Metal | Shrapnel Cone: creatures' AC is reduced by 2 for 1 minute. |
| Earth | Quake Line: creatures are knocked prone. |
| Light | Radiant Beam: creatures are blinded until the end of your next turn. |
| Water | Frost Wave: creatures have disadvantage on attack rolls until the end of your next turn. |
| Wood | Briar Burst: creatures are restrained by thorns until they use an action to break free. |
| Air | Thunder Cone: creatures are deafened and cannot take reactions until the end of your next turn. |
| Dark | Void Cone: creatures are frightened of you until the end of your next turn. |

### Metal clump: Control

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 31 | `outer-metal-control-a` | Unbalancing Bolt | bolt | The first bolt that hits on each of your turns gives the next two attack rolls made against the target by creatures other than you, before the start of your next turn, a +1 bonus. |
| 32 | `outer-metal-control-b` | Staggering Blast | blast | Creatures that fail the saving throw against your Blast cannot take reactions until the start of their next turn. |
| 48 | `outer-metal-control-c` | Exposed Weakness | blast | A creature hit by one of your bolts has disadvantage on the next saving throw it makes against your Blast before the start of your next turn. |
| 49 | `outer-metal-control-d` | Disrupting Bolt | bolt | Once per turn, when you hit a creature that is concentrating on an effect with a bolt, it has disadvantage on the saving throw it makes. |
| 68 | `outer-metal-control-e` | Crippling Strike | bolt | A creature hit by two of your bolts in the same turn has disadvantage on its next attack roll. |
| 70 | `outer-metal-control-g` | Shackled | blast | A creature that fails a saving throw against your Blast or one of your abilities takes a -2 penalty to its next saving throw before the end of your next turn. |

**#69 Constrict** (`outer-metal-control-f`): 2 chi, Action. Choose a point within 60 feet. Creatures in a 10-foot-radius sphere around it make a saving throw against your Blast save DC or suffer a condition for 1 minute, repeating the save at the end of each of their turns.

| Element | Variant |
|---|---|
| Fire | Searing Terror: Wisdom save; frightened of you. |
| Metal | Iron Bands: Strength save; speed halved by bands of metal. |
| Earth | Stone Binding: Strength save; their feet are held by stone: speed 0 and they cannot be moved against their will. |
| Light | Blinding Flash: Constitution save; blinded. |
| Water | Deep Freeze: Constitution save; disadvantage on attack rolls and Dexterity saving throws. |
| Wood | Grasping Thicket: Strength save; restrained by roots and vines. |
| Air | Cyclone: Strength save; knocked prone and attack rolls against them have advantage. |
| Dark | Smothering Gloom: Wisdom save; blinded and disadvantage on attack rolls. |

### Earth clump: Defense

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 33 | `outer-earth-defense-a` | Second Skin | general | While you wear no armor, your AC increases by 1 (requires Elemental Guard). |
| 34 | `outer-earth-defense-b` | Guarded | general | While you have temporary hit points, you gain +1 AC. |
| 50 | `outer-earth-defense-c` | Retaliating Ward | ward | When Elemental Ward reduces damage from a creature within 10 feet, that creature takes bludgeoning damage equal to your proficiency bonus. |
| 51 | `outer-earth-defense-d` | Ward Surge | ward | Once per short rest, Elemental Ward costs you no chi. |
| 52 | `outer-earth-defense-e` | Unyielding | general | You have advantage on death saving throws, and when you are reduced to 0 hit points you can use your Reaction to drop to 1 hit point and be knocked prone instead (once per long rest). |
| 71 | `outer-earth-defense-f` | Resilient Frame | body | While you are in Elemental Body, the temporary hit points you gain increase by an amount equal to your Elementium level. |
| 73 | `outer-earth-defense-h` | Reflexive Ward | ward | You can use Elemental Ward twice per round. |

**#72 Bastion** (`outer-earth-defense-g`): 3 chi, Action. Raise a protective dome 15 feet in radius centered on you or on a point within 30 feet. It lasts 1 minute. You and allies inside gain the protection below while they remain in it.

| Element | Variant |
|---|---|
| Fire | Hearthfire Dome: resistance to cold damage; creatures that hit an ally inside in melee take 1d6 fire damage. |
| Metal | Iron Dome: +2 AC against attacks from outside. |
| Earth | Stone Dome: 10 temporary hit points when it appears and +1 to saving throws. |
| Light | Dome of Dawn: advantage on saving throws against being frightened or charmed; bright light inside. |
| Water | Mist Dome: resistance to fire damage; ranged attacks from outside have disadvantage. |
| Wood | Grove Dome: regain 1d4 hit points at the start of each of your turns. |
| Air | Wind Dome: ranged attacks against those inside have disadvantage. |
| Dark | Dome of Dusk: those inside are heavily obscured to creatures outside. |

### Light clump: Utility

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 35 | `outer-light-utility-a` | Dual Bend | bend | You can maintain two lasting Bend effects at once. |
| 36 | `outer-light-utility-b` | Tool Mastery | general | Choose a skill or tool you are proficient with: your proficiency bonus is doubled for it. |
| 53 | `outer-light-utility-c` | Second Wind of Chi | chi | Once per long rest, as a Bonus Action, you regain 3 chi. |
| 54 | `outer-light-utility-d` | Eye for Detail | general | You have advantage on Investigation checks. |
| 74 | `outer-light-utility-e` | Prolonged Body | body | Elemental Body lasts up to 10 minutes, ending early only for the reasons it already lists. |
| 76 | `outer-light-utility-g` | Thrifty Bending | chi | The first time on each of your turns that you use Elemental Bending as a Bonus Action, it costs no chi. |

**#75 Resonance** (`outer-light-utility-f`): 2 chi, Action. Share your element's gift with up to 5 willing creatures within 30 feet for 1 hour: each gains the benefit below.

| Element | Variant |
|---|---|
| Fire | Hearth Resonance: no penalties from heat or cold and advantage on saving throws against exhaustion from the elements. |
| Metal | Craft Resonance: advantage on checks to find or disable traps and to work with tools. |
| Earth | Footing Resonance: rough or broken ground does not slow them and they have advantage on saves against being knocked prone. |
| Light | Clear Resonance: darkvision 60 feet and advantage on saves against being blinded. |
| Water | Tide Resonance: a swim speed equal to their speed and water breathing. |
| Wood | Trail Resonance: advantage on Survival checks and they leave no tracks. |
| Air | Breeze Resonance: speed +10 feet and no damage from falling up to 30 feet. |
| Dark | Veil Resonance: darkvision 60 feet and advantage on Stealth checks. |

### Water clump: Healing

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 37 | `outer-water-healing-a` | Cleansing Bend | bend | Your Bend can end a nonmagical poison, disease or similar ailment on a creature you touch. |
| 38 | `outer-water-healing-b` | Recuperation | general | When you spend a Hit Die during a short rest, you regain additional hit points equal to your proficiency bonus. |
| 55 | `outer-water-healing-c` | Mending Bolt | bolt | Once per turn, when a bolt of yours hits, one ally you can see within 30 feet who is at or below half their hit point maximum regains hit points equal to your proficiency bonus. |
| 56 | `outer-water-healing-d` | Cleansing Ward | ward | When you use Elemental Ward, you or one ally within 15 feet can end one condition: charmed, frightened or poisoned. |
| 57 | `outer-water-healing-e` | Revitalizing Rest | chi | When you finish a short rest, your chi rises to two thirds of your maximum (rounded up) instead of half. |
| 77 | `outer-water-healing-f` | Healing Blast | blast | When you use Blast, you can choose creatures in the area to be healed for 1d6 instead of harmed (2d6 at level 11). |
| 79 | `outer-water-healing-h` | Surging Recovery | body | When you enter Elemental Body, you regain hit points equal to your Elementium level. |

**#78 Restoration** (`outer-water-healing-g`): 2 chi, Action. Up to two creatures you can see within 30 feet each regain 1d8 + your main ability modifier hit points (2d8 at level 11, 3d8 at level 15, 4d8 at level 19), and each can end one condition from the list below.

| Element | Variant |
|---|---|
| Fire | Purifying Flame: charmed or frightened. |
| Metal | Tempered Restoration: paralyzed or stunned (once per long rest per creature). |
| Earth | Grounded Restoration: prone effects, exhaustion level 1, or restrained. |
| Light | Healing Dawn: blinded or deafened. |
| Water | Cleansing Tide: grappled, restrained or held fast. |
| Wood | Renewing Bloom: poisoned, and each target also regains 1d4 hit points at the start of its next turn. |
| Air | Breath of Renewal: charmed or restrained. |
| Dark | Mercy of Night: frightened, and each target also gains temporary hit points equal to your proficiency bonus. |

### Wood clump: Support

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 39 | `outer-wood-support-a` | Guiding Bolt | bolt | The first bolt that hits on each of your turns gives one ally within 30 feet advantage on their next attack roll against that creature, and halves that creature's speed until the start of your next turn. |
| 40 | `outer-wood-support-b` | Protector's Ward | ward | Elemental Ward can protect an ally you can see within 10 feet of you instead of 5 feet. |
| 58 | `outer-wood-support-c` | Selective Blast | blast | You choose which creatures in your Blast's area are affected, and a creature that fails the saving throw also has its speed reduced by 10 feet until the start of your next turn. |
| 59 | `outer-wood-support-d` | Bolstering Bend | bend | Your Bend can give one creature within reach advantage on its next ability check or saving throw. |
| 80 | `outer-wood-support-e` | Empowered Allies | body | While you are in Elemental Body, allies within 10 feet of you add your proficiency bonus to their saving throws. |
| 82 | `outer-wood-support-g` | Inspiring Chi | chi | When an ally you can see within 30 feet drops to 0 hit points, you can use your Reaction and spend 1 chi to leave them at 1 hit point instead (once per long rest). |

**#81 Banner** (`outer-wood-support-f`): 2 chi, Action. Raise a banner of your element. For 1 minute, up to five allies within 30 feet of you gain the benefit below.

| Element | Variant |
|---|---|
| Fire | Banner of Embers: once per turn, one hit deals an extra 1d4 fire damage. |
| Metal | Banner of Iron: +1 AC. |
| Earth | Banner of Stone: temporary hit points equal to twice your proficiency bonus when it appears. |
| Light | Banner of Dawn: +1 to attack rolls. |
| Water | Banner of the Tide: +1 to saving throws. |
| Wood | Banner of Spring: regain 2 hit points at the start of each of their turns. |
| Air | Banner of Winds: speed +10 feet and a +1 bonus to Dexterity saving throws. |
| Dark | Banner of Dusk: advantage on Stealth checks and once per turn one hit deals an extra 1d4 necrotic damage. |

### Air clump: Mobility

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 41 | `outer-air-mobility-a` | Light Landing | general | You take no damage from falls of up to 10 feet per Elementium level. |
| 42 | `outer-air-mobility-b` | Hit and Run | bolt | When a bolt of yours hits, the creature's speed is reduced by 10 feet until the start of your next turn and it cannot make opportunity attacks against you (once per turn). |
| 60 | `outer-air-mobility-c` | Skirmisher | general | Difficult terrain does not slow you. |
| 61 | `outer-air-mobility-d` | Evasive Ward | ward | When you use Elemental Ward, the ally it protects (if any) can move up to 10 feet without provoking opportunity attacks. |
| 62 | `outer-air-mobility-e` | Untouchable | general | Opportunity attacks against you have disadvantage. |
| 83 | `outer-air-mobility-f` | Swift Body | body | While you are in Elemental Body, your speed increases by 10 feet. |
| 85 | `outer-air-mobility-h` | Acrobat's Reach | general | Your jumping distance is tripled and you climb at your full speed. |

**#84 Windrunner** (`outer-air-mobility-g`): 2 chi, Bonus Action. Surge forward until the end of your turn without provoking opportunity attacks; you can bring one willing creature within 5 feet along with you. The surge works as described below.

| Element | Variant |
|---|---|
| Fire | Rocket Run: you gain a fly speed of 20 feet. |
| Metal | Magnetic Sprint: your speed increases by 10 feet and you ignore difficult terrain. |
| Earth | Tunnel Run: you gain a burrow speed of 20 feet through earth and stone. |
| Light | Beam Leap: teleport up to 20 feet to a space you can see. |
| Water | Tide Run: your speed increases by 10 feet and you gain a swim speed equal to it. |
| Wood | Canopy Run: you gain a climb speed of 20 feet and your speed increases by 10 feet. |
| Air | Storm Run: you gain a fly speed of 20 feet. |
| Dark | Umbral Leap: teleport up to 20 feet to a space in dim light or darkness you can see. |

### Dark clump: Summoning

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 43 | `outer-dark-summoning-a` | Tough Servants | general | Your Conjure and Legion servants have 10 additional hit points. |
| 44 | `outer-dark-summoning-b` | Coordinated Strike | bolt | When one of your servants hits a creature, the next bolt you hit it with before the end of your next turn deals an extra 1d6 damage. |
| 63 | `outer-dark-summoning-c` | Shadowed Blast | blast | Creatures that fail the saving throw against your Blast take extra necrotic damage equal to half your proficiency bonus (rounded up), and you gain the same number of temporary hit points (once per Blast). |
| 64 | `outer-dark-summoning-d` | Spectral Aid | general | Your servants add your proficiency bonus to their damage rolls. |
| 86 | `outer-dark-summoning-e` | Dark Body | body | While you are in Elemental Body, your servants gain temporary hit points equal to your Elementium level. |
| 88 | `outer-dark-summoning-g` | Death Rattle | general | When one of your servants drops to 0 hit points, it bursts: creatures of your choice within 5 feet take necrotic damage equal to twice your proficiency bonus. |

**#87 Legion** (`outer-dark-summoning-f`): 3 chi, Action. Conjure two servants (or one larger one) of your element for 1 minute. Each servant has AC 13, hit points equal to 10 + three times your Elementium level, speed 30 feet, and attacks with your bolt attack bonus for 1d8 damage of your element's type. You command them as part of your Bonus Action. The variant adds the benefit below.

| Element | Variant |
|---|---|
| Fire | Ember Legion: their hits ignite the target for 1d6 fire damage at the start of its turn. |
| Metal | Iron Legion: AC 16 and they ignore the first hit against them each round. |
| Earth | Stone Legion: double hit points. |
| Light | Dawn Legion: they shed bright light in 20 feet and allies within 10 feet of them add 1d4 to attack rolls. |
| Water | Tide Legion: swim speed 40 feet; their hits give the target disadvantage on its next Dexterity saving throw. |
| Wood | Thornwood Legion: each servant regains 3 hit points at the start of each of your turns. |
| Air | Storm Legion: fly speed 40 feet; they can move 10 feet after attacking without provoking opportunity attacks. |
| Dark | Night Legion: they can move through other creatures' spaces and are heavily obscured beyond 10 feet. |


## Boundary (element ring)

### Fire wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 90 | `element-ring-fire-3` | Flame Jet | blast, bend | Your fire Blast can instead be a 30-foot line (5 feet wide) or a 15-foot cone. Your fire Bend can shape and move flames within 60 feet. |
| 91 | `element-ring-fire-4` | Far-Flung Flame | body | While you are in Elemental Body, the range of your fire bolts is 60 feet. |
| 120 | `element-ring-fire-1` | Cinder Bolts | bolt | Once per turn, when a fire bolt hits, creatures of your choice within 5 feet of the target take fire damage equal to half your proficiency bonus (rounded up). |
| 121 | `element-ring-fire-2` | Heat Haze | ward | After you use Elemental Ward, attack rolls against you or against the ally the Ward protected have disadvantage until the start of your next turn. |

### Metal wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 92 | `element-ring-metal-1` | Seeking Bolts | bolt | Your metal bolts ignore half cover and three-quarters cover, and once per turn you can reroll a bolt attack roll that missed. |
| 93 | `element-ring-metal-2` | Blade Ward | ward | When you use Elemental Ward, you gain +1 AC until the start of your next turn. |
| 94 | `element-ring-metal-3` | Shrapnel | blast, bend | Creatures that fail the saving throw against your metal Blast also take 1d6 slashing damage at the start of their next turn. Your metal Bend can shape objects up to 10 feet and open or close any lock or latch. |
| 95 | `element-ring-metal-4` | Armored Body | body | While you are in Elemental Body, you gain +2 AC. |

### Earth wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 96 | `element-ring-earth-1` | Seismic Bolts | bolt | Once per short rest, a creature hit by an earth bolt must succeed on a Strength saving throw against your Blast save DC or fall prone. |
| 97 | `element-ring-earth-2` | Stone Ward | ward | After you use Elemental Ward, you cannot be moved against your will until the start of your next turn. |
| 98 | `element-ring-earth-3` | Fissure | blast, bend | Creatures that fail the saving throw against your earth Blast fall prone. Your earth Bend can open a 10-foot-deep pit or raise a 10-foot pillar. |
| 99 | `element-ring-earth-4` | Colossal Body | body | While you are in Elemental Body, you become Large (if there is room), your reach is 10 feet and you have advantage on Strength checks and saving throws. |

### Light wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 100 | `element-ring-light-1` | Searing Mark | bolt | Once per turn, when a light bolt hits a creature, it takes extra radiant damage equal to half your proficiency bonus (rounded up). |
| 101 | `element-ring-light-2` | Shield of Dawn | ward | When you use Elemental Ward against a creature within 30 feet, it must succeed on a Constitution saving throw against your Blast save DC or have disadvantage on its next attack roll. |
| 102 | `element-ring-light-3` | Blinding Burst | blast, bend | Creatures that fail the saving throw against your light Blast have disadvantage on their next attack roll. Your light Bend can create bright light in a 60-foot radius for 1 hour. |
| 103 | `element-ring-light-4` | Radiant Body | body | While you are in Elemental Body, you can use a Bonus Action to teleport up to 15 feet to a space you can see. |

### Water wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 104 | `element-ring-water-1` | Conductive Bolts | bolt | Once per turn, a creature hit by a water bolt takes extra damage equal to half your proficiency bonus (rounded down) from the next cold or lightning damage it takes before your next turn. |
| 105 | `element-ring-water-2` | Ice Ward | ward | When you use Elemental Ward against a creature within 30 feet, it takes cold damage equal to your proficiency bonus. |
| 106 | `element-ring-water-3` | Tidal Wave | blast, bend | Creatures that fail the saving throw against your water Blast are pushed 10 feet away from the center. Your water Bend can create or move up to 100 gallons of water. |
| 107 | `element-ring-water-4` | Fluid Body | body | While you are in Elemental Body, you can move through spaces as narrow as 1 inch and you cannot be grappled or restrained. |

### Wood wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 108 | `element-ring-wood-1` | Thorn Bolts | bolt | A creature hit by a wood bolt takes 1d4 poison damage at the start of each of its turns for 1 minute; it can end this by using an action to pull out the thorns. |
| 109 | `element-ring-wood-2` | Thorn Ward | ward | When you use Elemental Ward against a creature within 10 feet, it takes poison damage equal to your proficiency bonus. |
| 110 | `element-ring-wood-3` | Spore Burst | blast, bend | Creatures that fail the saving throw against your wood Blast have disadvantage on the next attack roll they make before the end of your next turn. Your wood Bend can grow a 20-foot-wide thicket that lasts 1 hour. |
| 111 | `element-ring-wood-4` | Thornhide Body | body | While you are in Elemental Body, a creature that hits you with a melee attack takes 1d8 piercing damage. |

### Air wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 112 | `element-ring-air-1` | Thunderous Bolts | bolt | A creature hit by an air bolt is deafened and cannot take reactions until the start of its next turn (once per turn). |
| 113 | `element-ring-air-2` | Gale Ward | ward | When you use Elemental Ward, you can move up to 5 feet without provoking opportunity attacks, and so can the ally it protects. |
| 114 | `element-ring-air-3` | Tempest | blast, bend | Creatures that fail the saving throw against your air Blast are deafened and cannot take reactions until the end of your next turn. Your air Bend can create a gust that lifts a Medium or smaller creature 10 feet. |
| 115 | `element-ring-air-4` | Far-Reaching Storm | body | While you are in Elemental Body, the range of your air bolts is 120 feet. |

### Dark wedge

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 116 | `element-ring-dark-1` | Gloom Bolts | bolt | A creature hit by a dark bolt cannot take reactions until the start of your next turn. |
| 117 | `element-ring-dark-2` | Veil Ward | ward | When you use Elemental Ward, you are heavily obscured to the attacker until the start of your next turn. |
| 118 | `element-ring-dark-3` | Nightfall | blast, bend | Creatures that fail the saving throw against your dark Blast are frightened of you until the end of your next turn. Your dark Bend can fill a 60-foot radius with magical darkness for 1 hour. |
| 119 | `element-ring-dark-4` | Umbral Body | body | While you are in Elemental Body, you can move through other creatures' spaces and through objects up to 1 foot thick. |


## Elemental mastery

### Fire mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 122 | `element-fire-flame-0` | Inferno Bolts | bolt | Once per short rest, when a fire bolt hits, the target and every creature within 10 feet of it make a Dexterity saving throw against your Blast save DC or catch fire: a burning creature takes 1d4 fire damage at the start of each of its turns for 1 minute (an action puts the fire out). |
| 123 | `element-fire-flame-1` | Chain of Fire | bolt | When a fire bolt reduces a creature to 0 hit points or hits a burning creature, the flames leap to another creature of your choice within 15 feet, which takes the same damage (no roll). Once per turn. |
| 124 | `element-fire-flame-2` | Overheat | bolt | Once per long rest, when you use Elemental Bending as an Action, every bolt in it deals maximum damage on a hit. |
| 125 | `element-fire-flame-3` | Meteor Strike | blast | Once per long rest, as an Action, spend 5 chi: a meteor lands on a point you can see within 120 feet. Creatures in a 20-foot-radius sphere make a Dexterity saving throw against your Blast save DC, taking 6d6 fire and 6d6 bludgeoning damage, or half as much on a success. |
| 126 | `element-fire-flame-4` | Searing Aftermath | blast | Creatures that fail the saving throw against your fire Blast burst into flame: they take fire damage equal to a sixth of your Elementium level (rounded up) at the start of each of their next two turns, and if any creature fails you restore 1 chi (once per Blast). |
| 127 | `element-fire-flame-5` | Immolating Ward | ward | When you use Elemental Ward, creatures of your choice within 10 feet of you take fire damage equal to a quarter of the damage the Ward prevented. |
| 128 | `element-fire-flame-6` | Master of Flame | bend | You can bend any fire within 120 feet: shape it into any form up to 20 feet that lasts 1 hour, move it, or smother it. Fire you bend sheds no smoke and cannot be put out by nonmagical means. |
| 129 | `element-fire-flame-7` | Burning Aura | body | While you are in Elemental Body, you shed an aura of flame in a 15-foot radius: creatures of your choice that start their turn in it take 2d6 fire damage, and you shed bright light in 30 feet. |
| 130 | `element-fire-flame-8` | Phoenix Heart | body | Once per long rest, when Elemental Body ends because its temporary hit points are gone, you regain hit points equal to three times your Elementium level and immediately enter Elemental Body again without spending chi. |

### Metal mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 131 | `element-metal-blade-0` | Mag-Lock Bolts | bolt | Once per turn, when a metal bolt hits a creature that wears metal armor, wields a metal weapon or is made of metal, it must succeed on a Strength saving throw against your Blast save DC or have its speed reduced to 0 until the end of your next turn. |
| 132 | `element-metal-blade-1` | Forged Volley | bolt | When you use Elemental Bending as an Action, you can spend 2 chi to make one additional bolt or Bend as part of it. |
| 133 | `element-metal-blade-2` | Anvil Strike | bolt | Once per short rest, when a metal bolt hits, the target must succeed on a Constitution saving throw against your Blast save DC or be stunned until the end of your next turn. |
| 134 | `element-metal-blade-3` | Razorstorm | blast | Once per short rest, as an Action, spend 3 chi: a 30-foot cone of metal shards erupts from you. Creatures in it make a Dexterity saving throw against your Blast save DC, taking 6d8 slashing damage or half as much on a success; creatures that fail bleed for 2d4 damage at the start of each of their turns until a creature uses an action to staunch the wound. |
| 135 | `element-metal-blade-4` | Armor Breaker | blast | Creatures that fail the saving throw against your metal Blast have their AC reduced by 3 for 1 minute (this does not stack), and the next bolt that hits each affected creature deals double damage. |
| 136 | `element-metal-blade-5` | Iron Rebuke | ward | When Elemental Ward reduces damage from a creature within 30 feet, you can make a bolt attack against that creature as part of the same Reaction. |
| 137 | `element-metal-blade-6` | Master of Metal | bend | You can bend any metal within 120 feet: reshape objects up to 20 feet, tear weapons and armor from creatures (Strength saving throw against your Blast save DC), or forge a nonmagical weapon or tool in 1 minute. |
| 138 | `element-metal-blade-7` | Living Metal | body | While you are in Elemental Body, your AC cannot be lower than 18 and any critical hit against you becomes a normal hit. |
| 139 | `element-metal-blade-8` | Alloy Surge | body | The temporary hit points you gain from Elemental Body are doubled. |

### Earth mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 140 | `element-earth-mountain-0` | Quake Bolts | bolt | Once per short rest, when an earth bolt hits, creatures of your choice within 10 feet of the target make a Strength saving throw against your Blast save DC or fall prone. |
| 141 | `element-earth-mountain-1` | Mountain Hammer | bolt | The first earth bolt that hits on each of your turns deals an extra 1d8 damage. |
| 142 | `element-earth-mountain-2` | Petrifying Bolt | bolt | Once per long rest, when an earth bolt hits, the target makes a Constitution saving throw against your Blast save DC. On a failure it begins to turn to stone and is restrained; it repeats the save at the end of each of its turns. After three failures it is petrified for 1 minute; after three successes the effect ends. |
| 143 | `element-earth-mountain-3` | Avalanche | blast | Once per long rest, as an Action, spend 5 chi: a 30-foot cube of falling rock appears within 120 feet. Creatures in it make a Dexterity saving throw against your Blast save DC, taking 6d10 bludgeoning damage or half as much on a success. |
| 144 | `element-earth-mountain-4` | Sinkhole | blast | Creatures that fail the saving throw against your earth Blast are swallowed by the ground: they take 2d6 bludgeoning damage and have their speed reduced to 0 until the end of your next turn. |
| 145 | `element-earth-mountain-5` | Granite Ward | ward | When you use Elemental Ward, you gain temporary hit points equal to twice your Elementium level, and the next damage you take before the start of your next turn is reduced by an additional amount equal to your Elementium level. Together, the Ward, the temporary hit points and the reduction can never prevent more than the damage of the attack you used the Ward against. |
| 146 | `element-earth-mountain-6` | Master of Earth | bend | You can bend any earth or stone within 120 feet: carve a tunnel 10 feet wide through 30 feet of rock in an hour, shape walls and bridges, or cause a localized tremor. |
| 147 | `element-earth-mountain-7` | Tremor Body | body | While you are in Elemental Body, you gain a burrow speed equal to your speed and tremorsense out to 30 feet. |
| 148 | `element-earth-mountain-8` | Bedrock | body | While you are in Elemental Body, reduce the first hit that would deal damage to you each round by an amount equal to your Elementium level. |

### Light mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 149 | `element-light-sun-0` | Dazzling Volley | bolt | When you use Elemental Bending as an Action and hit with three or more bolts, every creature you hit must succeed on a Constitution saving throw against your Blast save DC or have disadvantage on its next attack roll. |
| 150 | `element-light-sun-1` | Verdict | bolt | Once per turn, when a light bolt hits a creature at or below half its hit point maximum, it takes an extra 2d6 radiant damage. |
| 151 | `element-light-sun-2` | Dawn's Wrath | bolt | Once per long rest, when you use Elemental Bending as an Action, creatures of your choice within 30 feet of you each take radiant damage equal to three times your Elementium level (no roll). |
| 152 | `element-light-sun-3` | Sunburst | blast | Once per long rest, as a Bonus Action, spend 5 chi: a burst of sunlight explodes in a 30-foot radius around you. Creatures of your choice in it make a Constitution saving throw against your Blast save DC, taking 8d6 radiant damage and being blinded for 1 minute (repeating the save each turn) on a failure, or half damage on a success. |
| 153 | `element-light-sun-4` | Dawnfall | blast | The area of your light Blast fills with bright light for 1 minute; creatures in it cannot hide, and undead and fiends in it have disadvantage on saving throws against your abilities. |
| 154 | `element-light-sun-5` | Dawn's Aegis | ward | When you use Elemental Ward, you gain temporary hit points equal to half your Elementium level (rounded up). |
| 155 | `element-light-sun-6` | Master of Light | bend | You can bend any light within 120 feet: bend, split or darken it, create a 30-foot luminous image of anything you can describe, or send a beam that reaches 300 feet. |
| 156 | `element-light-sun-7` | Radiant Aura | body | While you are in Elemental Body, you shed bright light in 30 feet; allies of your choice in it add 1d6 to attack rolls and saving throws. |
| 157 | `element-light-sun-8` | Resplendent | body | While you are in Elemental Body, you cannot be blinded, charmed or frightened, and allies in your Radiant Aura have advantage on saving throws against those conditions. |

### Water mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 158 | `element-water-wave-0` | Deep Freeze Bolts | bolt | Once per short rest, when a creature is hit by two or more of your water bolts in the same turn, it must succeed on a Constitution saving throw against your Blast save DC or be restrained by ice until the end of its next turn. |
| 159 | `element-water-wave-1` | Lifespring Bolts | bolt | Once per turn, when a water bolt hits, one ally you can see within 30 feet regains hit points equal to half the damage dealt (rounded up). |
| 160 | `element-water-wave-2` | Rising Tide | bolt | Once per long rest, as a Bonus Action, spend 3 chi: for 1 minute your water bolts deal an extra 1d6 cold damage, and creatures within 10 feet of a target you hit take half that damage. |
| 161 | `element-water-wave-3` | Maelstrom | blast | Once per long rest, as an Action, spend 5 chi: a whirlpool 30 feet in radius forms at a point within 120 feet and lasts 1 minute. A creature that starts its turn there makes a Strength saving throw against your Blast save DC, taking 4d8 bludgeoning damage and becoming restrained until the start of its next turn on a failure, or half damage on a success. |
| 162 | `element-water-wave-4` | Absolute Zero | blast | Creatures that fail the saving throw against your water Blast take an extra 1d6 cold damage, and that damage ignores any protection against cold damage the creatures have. |
| 163 | `element-water-wave-5` | Mist Ward | ward | When you use Elemental Ward, you become heavily obscured to the attacker and gain resistance to fire damage until the start of your next turn. |
| 164 | `element-water-wave-6` | Master of Water | bend | You can bend any water within 120 feet: part a 30-foot channel, turn up to 1000 gallons to ice or steam, or breathe and move freely underwater. |
| 165 | `element-water-wave-7` | Riptide | body | While you are in Elemental Body, you gain a swim speed equal to your speed and regain 5 temporary hit points at the start of each of your turns while you are in water. |
| 166 | `element-water-wave-8` | Wellspring | body | While you are in Elemental Body, allies within 30 feet of you regain hit points equal to your proficiency bonus at the start of each of your turns. |

### Wood mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 167 | `element-wood-tree-0` | Strangling Thorns | bolt | A creature hit by two or more of your wood bolts in the same turn must succeed on a Strength saving throw against your Blast save DC or have its speed reduced to 0 by vines until the end of its next turn. |
| 168 | `element-wood-tree-1` | Spore Bolts | bolt | When a wood bolt hits, the target makes a Constitution saving throw against your Blast save DC or is poisoned until the end of your next turn (once per short rest). |
| 169 | `element-wood-tree-2` | Seed of Ruin | bolt | Once per long rest, when a wood bolt hits, you plant a seed in the target. At the start of its next turn it makes a Constitution saving throw against your Blast save DC, taking 6d6 poison damage and having its speed reduced to 0 until the end of its next turn on a failure, or half damage on a success. |
| 170 | `element-wood-tree-3` | Overgrowth | blast | Once per long rest, as an Action, spend 5 chi: a thicket 40 feet in radius erupts at a point within 120 feet and lasts 1 minute. Creatures of your choice in it make a Strength saving throw against your Blast save DC or have their speed reduced to 0 until the end of their next turn; creatures in the thicket with speed 0 take 4d6 piercing damage at the start of their turns. |
| 171 | `element-wood-tree-4` | Life Bloom | blast | Allies of your choice in the area of your wood Blast regain 1d8 hit points. |
| 172 | `element-wood-tree-5` | Rooted Ward | ward | When you use Elemental Ward, you regain hit points equal to half the damage the Ward prevented. |
| 173 | `element-wood-tree-6` | Master of Wood | bend | You can bend any plant or wood within 120 feet: grow a grove in 1 minute, command roots and vines, or shape wooden objects up to 20 feet. |
| 174 | `element-wood-tree-7` | Regeneration | body | While you are in Elemental Body, you regain 10 hit points at the start of each of your turns. |
| 175 | `element-wood-tree-8` | Elder Grove | body | While you are in Elemental Body, a 30-foot thicket surrounds you: it is difficult terrain for enemies, allies in it have half cover, and enemies that start their turn there take 1d8 piercing damage. |

### Air mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 176 | `element-air-wind-0` | Chain Lightning | bolt | Once per turn, when an air bolt hits, lightning arcs to up to two other creatures of your choice within 30 feet of the target, dealing the same damage to each (no roll). |
| 177 | `element-air-wind-1` | Stormstep | bolt | When an air bolt hits, you can teleport up to 10 feet to a space you can see (once per short rest). |
| 178 | `element-air-wind-2` | Lightning Strike | bolt | Once per short rest, when an air bolt hits, it deals an extra 6d8 lightning damage. |
| 179 | `element-air-wind-3` | Tornado | blast | Once per long rest, as an Action, spend 5 chi: a tornado 30 feet in radius appears at a point within 120 feet. Creatures of your choice in it make a Strength saving throw against your Blast save DC, taking 5d6 lightning and 5d6 thunder damage and being lifted 20 feet and held until the end of your next turn on a failure (they then fall, taking falling damage), or half damage on a success. |
| 180 | `element-air-wind-4` | Thunderclap | blast | Creatures that fail the saving throw against your air Blast take an extra 2d8 thunder damage and are knocked prone. |
| 181 | `element-air-wind-5` | Windshear Ward | ward | When you use Elemental Ward, you can move up to half your speed without provoking opportunity attacks. Once per combat, if you end that move out of the attack's range or reach, the attack misses. |
| 182 | `element-air-wind-6` | Master of Air | bend | You can bend any air within 120 feet: create a gale, calm winds, carry sound a mile, or let yourself and willing creatures fall slowly. |
| 183 | `element-air-wind-7` | Stormborne | body | While you are in Elemental Body, you gain a fly speed of 20 feet and cannot be knocked prone. |
| 184 | `element-air-wind-8` | Eye of the Storm | body | While you are in Elemental Body, ranged attacks against you have disadvantage and you can use your Reaction to take no damage from the first lightning or thunder damage each round. |

### Dark mastery

| # | Node | Name | Upgrades | Effect |
|---|---|---|---|---|
| 185 | `element-dark-crescent-0` | Soul Siphon | bolt | Once per turn, when a dark bolt hits, it deals extra necrotic damage equal to half your proficiency bonus (rounded up), and you regain hit points equal to that extra damage. |
| 186 | `element-dark-crescent-1` | Gloom Volley | bolt | When you use Elemental Bending as an Action, each creature hit by your dark bolts has disadvantage on its next attack roll. |
| 187 | `element-dark-crescent-2` | Necrotic Decay | bolt | Once per short rest, when a dark bolt hits, the target takes extra necrotic damage equal to your Elementium level, and its hit point maximum is reduced by the damage dealt until the end of your next long rest. |
| 188 | `element-dark-crescent-3` | Eclipse | blast | Once per short rest, as a Bonus Action, spend 5 chi: magical darkness fills a 60-foot radius around you for 1 minute. You and allies of your choice see normally in it; enemies in it make a Constitution saving throw against your Blast save DC or are blinded, and take 1d8 necrotic damage at the start of their turns while they remain. |
| 189 | `element-dark-crescent-4` | Soul Harvest | blast | Creatures that fail the saving throw against your dark Blast take extra necrotic damage equal to half your Elementium level (rounded up); for each creature your Blast reduces to 0 hit points, you regain 1 chi and gain temporary hit points equal to your proficiency bonus. |
| 190 | `element-dark-crescent-5` | Shadow Ward | ward | When you use Elemental Ward while in dim light or darkness, you become invisible until the start of your next turn. |
| 191 | `element-dark-crescent-6` | Master of Darkness | bend | You can bend any shadow or darkness within 120 feet: snuff all nonmagical light in a 100-foot radius, pull shadows into a creature to blind it, or step between shadows within sight. |
| 192 | `element-dark-crescent-7` | Umbral Aura | body | While you are in Elemental Body, magical darkness that only you can see through surrounds you in a 20-foot radius, and you have advantage on Stealth checks. |
| 193 | `element-dark-crescent-8` | Hollow Heart | body | While you are in Elemental Body, when a creature within 30 feet of you dies, you regain hit points equal to your Elementium level and 1 chi. |


## Open questions

1. **Weaver choice:** the diamond abilities let a Weaver choose between their two elements each use (assumed). Say if it
   should instead be fixed when the node is taken.
2. **Stacking:** upgrades that add damage stack with Elemental Body's +proficiency per bolt. Playtest the total at levels
   11 and 17; the Fire clump is the main source and the first thing to tune.
3. **Servants:** Conjure and Legion use one compact stat block scaled by level (defined in each ability's text);
   Dark Body and Spectral Aid upgrade them.
4. **Damage diamonds:** Lash and Cataclysm are separate attacks and do not share Bolt's scaling nodes.
