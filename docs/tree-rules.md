# Tree rules, invariants and data model

Read when working in `src/core` (rules, buildTree, invariants) or changing who can take what.

## Game rules (source of truth)

### Points and levels
- Levels 1 to 20. Taking a node costs 1 point. The shared **start node is free** and not counted
  as spent.
- **Level 1 grants no chakra points** — a level-1 Elementium has only the free start node.
  **Level 2 grants 2 points** (it catches up the level-1 allotment in one jump); from level 3 on,
  each level grants 1 point as before. So the baseline total at level L (L >= 2) is simply L, and
  the level-20 endpoint (20) is unchanged — only the level-1/2 ramp differs from a flat +1/level.
- **Master** gets **+1 extra point at every even level** on top of the baseline (30 points at
  level 20).
- **Spirit** gets **+1 extra point every third level** (levels 3, 6, 9, 12, 15, 18) on top of the
  baseline (26 points at level 20).
- **Weaver** uses the baseline with no point bonus (20 points at level 20) — see "Callings"
  below for the level-15 element-ring access it gets instead.
- The level (1 to 20) is set with the level star row (20 stars joined like a constellation, min and max labeled, keyboard usable) on the Basics step or the Level up button on the Chakra step; lowering the level removes the most
  recently taken nodes until spent points fit the pool (`trimToPool`).

### Elements
- Exactly **8 elements**. "Wind" and "Air" are the same thing; keep **Air** only.
- Order, clockwise from the top: **Fire, Metal, Earth, Light, Water, Wood, Air, Dark**.
- Opposites sit across from each other: Fire/Water, Metal/Wood, Earth/Air, Light/Dark.
- Each element maps 1:1 to an outer-band clump specialty:

| Element | Outer clump specialty |
|---|---|
| Fire | Damage |
| Metal | Control |
| Earth | Defense |
| Light | Utility |
| Water | Healing |
| Wood | Support |
| Air | Mobility |
| Dark | Summoning |

### Structure and movement
- Everyone starts at the **same single center node**. Branching in the inner band is free-form.
- A node can be taken only if it is **adjacent to an already taken node** (or is the start node).
- **Inner band**: 30 nodes. Weak, cheap nodes. Intended to be filled before leaving.
- **Inner requirement**: to take any node in the outer band or beyond, the character must already
  have at least **N inner nodes** (start node excluded). **N is fixed at 5** (`INNER_REQ_N` in `config.ts`) and is not exposed in the UI.
- **Outer band**: 60 nodes in **8 separate clumps** (one per sector). Clumps are **not connected
  to each other**. Each clump has exactly **one entrance** (a diamond node on the outer edge of
  the inner band, at the sector center) and **one exit** (a diamond node at the sector center on
  the clump's outer edge) leading to the element band.
- Since the inner ring is continuous, reaching a given clump costs points to walk to its entrance.
- **Diamond nodes** are "advanced nodes": their effect is a **global modifier that depends on the
  character's element(s)**. A Fire Elementium and a Water Elementium taking the same diamond
  get different effects. Ordinary nodes are element-neutral.
- **Element band** is the general name for the ring + clumps together; full access (both parts) is
  Master/Spirit only. A Weaver gets *partial* access (element-ring wedges only — see "Callings").
  It has two parts (the UI calls the ring the **Boundary** and the symbol clumps **Elemental mastery**):
  - **Element ring**: 32 nodes, split into **8 separate wedges** of 4 nodes (one wedge per element,
    not connected to neighboring wedges). Each wedge is entered only from the matching outer clump's exit.
  - **Element clumps**: 8 clumps of 9 nodes (72 total), each shaped like a symbol for its element
    (flame, tree, mountain, sun, wave, blade, wind swirl, crescent moon). Each has a **single
    entrance** from its own element-ring wedge.
- **Key invariant: elements are walled off.** There is no direct path from one element's region
  to another's. You cannot go from Fire to Dark except by walking back down through the inner
  band. The **only exception** is the Weaver-only connections below.
- Total nodes: 30 + 60 + 32 + 72 = **194**.

### Callings

There is no "None" Calling — every character picks one of the three below. **Master is the
default** (e.g. the initial selection in a fresh character-creation flow).

| Calling | Points @20 | Special rules |
|---|---|---|
| **Master** (default) | 30 | Full element-band access (element ring + element clumps). In the element clumps the Master may use **one element of their choice**, picked from the **6 base elements** (Light and Dark excluded — see below). **This choice is made at character creation and is binding from the start** — it is not derived from, or changeable by, which element-clump node happens to be taken first; every other element is closed to them before they take any element-clump node at all. **Light and Dark are closed to Masters.** |
| **Weaver** | 20 (no point bonus) | Picks **two of the 6 base elements** at creation, **never opposites** (Fire/Water, Metal/Wood, Earth/Air; 12 legal pairs, enforced by `isWeaverPair` in `core/config.ts`, `makeLegal`, `validateCharacter` and the builder's disabled options) (diamond modifiers read both). Can traverse **weaver-only connections** (below). No element-clump access, ever. **At level 15 and above, gains access to the element-ring wedges of their own two elements only** (not the other six wedges, and never the element clumps themselves). |
| **Spirit** | 26 | No element choice: fixed to **Light + Dark**. Diamond modifiers read **Light + Dark**. The **only** Calling that can take **both** Light and Dark element clumps. Closed to the other six element clumps. Can use the element ring to reach them. **Gets +1 extra chakra point every third level** (see "Points and levels"). |

The "6 base elements" are all eight elements except Light and Dark: Fire, Wood, Earth, Water,
Metal, Air.

**Weaver-only connections**: there are 16, two on each divider between adjacent outer clumps (one on ring 4, the first outer ring, one on ring 6, the third). Each
joins the two nodes of its ring nearest the divider, one on either side. They are **connections
(edges), not nodes**, cost nothing to cross, and only a Weaver can use them. Everyone else does not see
them at all. Do not add nodes for them.

### Removing nodes
- Clicking a taken node again **removes** it, but only if (a) every other taken node is still
  connected to the start node, and (b) the inner requirement N is still satisfied for any outer
  nodes that remain. Otherwise refuse and tell the user why. The start node can only be removed
  when it is the last taken node.
- The Calling module (`core/character/calling.ts`): each Calling's clearing, open choices, sheet entries and Elemental Resistance options live in its own file (`callingMaster.ts`, `callingWeaver.ts`, `callingSpirit.ts`) and are reached through the interface, so `makeLegal` and `validate.ts` loop over `CALLINGS`. The Affinity answers (`settleAffinity`, `primaryElements`, `mainAbility`, `damageTypes`, the Weaver's secondary element) are Calling interface members too, asked through `implementationFor(c.calling)`; the Chakra tree rules here are the only part that stays outside.
- Changing Calling or element re-validates the build and drops anything now illegal, plus anything
  that was only reachable through it. This happens in `makeLegal` (`core/character/legal.ts`):
  every store path (edit, autosave restore, file import, reset) runs it, and it also clears the other stale
  choices (another Calling's picks, a Master sub-element or Imprint, a Resistance type or immunity element the
  elements no longer offer, and any Calling choice above a lowered level: Spirit picks, Dip mix, Turning, second
  taste, Weaver Deepening and Binding, Master sub-element, Rite and Imprint, Resistance and immunity). It never
  fills an open choice. A change of race or background keeps every pick that still fits the new slots (ability
  bonuses and languages slot by slot, race and background skills, race feats up to the count, replacement skills up
  to the overlap) and clears the rest; class skills and the second save follow the Affinity. A skill granted twice
  is left for the player to resolve (`validate.ts`). Terms: `GLOSSARY.md` (legal character, stale choice).

### Character creation, save/load, and leveling

The builder wizard (`docs/builder-and-export.md`) owns creation; the tree rules above only need these hooks.

- **Creation**: the Basics step asks for a name, level (1-20) and Calling (Master/Weaver/Spirit, Master default); the Calling step
  adapts the element fields to the Calling: Master gets one dropdown (6 base elements), Weaver gets two (must differ and not be
  opposite), Spirit gets none (fixed to Light + Dark). A new character starts with `taken = [start]`.
- **Local save**: every state-mutating action autosaves the character to `localStorage` (best-effort; failures are swallowed).
- **Save/load file**: "Save file" / "Load file" in the builder header use the native Tauri dialogs (`src/platform/files.ts`); the JSON is the
  same character shape as the autosave (`v: 4`). "New" asks for confirmation before resetting.
- **Leveling up**: the "Level up" button on the Chakra step adds one level and reports the unspent chakra points and the choices still
  to make; there is no blocking prompt. The "Chakra points" HUD number is a persistent reminder of unspent points.


## Invariants to enforce in tests (`core/invariants.ts`)

- Node counts: 30 inner (including start), 60 outer, 32 element ring, 72 element = 194.
- No edge (other than weaver edges) joins nodes whose sectors differ, in rings 4+ or in element clumps.
- No path exists from one element clump to another that avoids the inner band (rings 0 to 3).
- Every non-weaver node is reachable from the start node.
- Every edge has visible length >= 6 px.
- No sectored node (rings 4 to 7, element clumps) lies on a sector boundary angle.
- Exactly 8 entrance diamonds on ring 3, 8 exit diamonds on ring 6, 16 weaver edges (8 on ring 4, 8 on ring 6).
- Rules: Master cannot take Light/Dark; Master's committed element is fixed at creation (`state.el1`),
  never derived from or changed by which element-clump node is taken first; Spirit takes only
  Light/Dark; non-Master/Spirit cannot take any element-clump node; only Master/Spirit/a level-15+
  Weaver (own two elements' wedges only) can take element-ring nodes; Weaver edges only traversable
  by Weaver; removal refuses when it would orphan nodes; level 1 grants 0 chakra points, level 2
  grants 2; Master/Spirit's point bonus follows their respective every-2nd/every-3rd-level formula.

## Data model (`core/buildTree.ts`, `data/schemas.ts`)

Stable, human-readable ids (never array indexes), so ability text can be attached:
`inner-r3-07`, `outer-fire-damage-a`, `element-ring-fire-2`, `element-fire-flame-4`.

```ts
interface TreeNode {
  id: string; band: 'inner' | 'outer' | 'ring' | 'element';  // 'ring' = 32-node Boundary, 'element' = 72 symbol-clump nodes
  ring: number; i: number; x: number; y: number;
  sector: number | null;                                    // 0..7 element sector, null for inner
  kind: NodeKind;                                           // start | ordinary | advanced (diamond)
  edges: Set<string>; weaver: Set<string>;                  // weaver = Weaver-only connections
}
// data/abilities.json: { [nodeId]: NodeAbility }  (name, text, kind 'upgrade' | 'ability', tier, cost?, action?, tags, effects?, elementModifiers?)
```

Advanced nodes carry an `elementModifiers` map (8 entries); the displayed effect depends on the
character's element(s) (two for Weaver, Light + Dark for Spirit).
