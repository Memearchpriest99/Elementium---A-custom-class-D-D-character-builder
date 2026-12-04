# Tree geometry and rendering rules

Read when changing `core/config.ts`, `buildTree`, node markers, labels or the print/SVG output.

## Geometry spec

Angles start at the **top (-90 degrees)** and increase **clockwise** (SVG y-down). Sector `k`
(0..7, in element order above) is centered at `-90 + 45k` degrees. All coordinates are in SVG user
units with the origin at the center. The print SVG uses viewBox `-450 -470 900 940`; the screen camera (`ui/camera.ts`) eases its own viewBox.

Rings (node counts and radii):

| ring | band | nodes | radius | angular offset (in steps) | notes |
|---|---|---|---|---|---|
| 0 | inner | 1 | 0 | n/a | shared start node, drawn large with an outer halo ring |
| 1 | inner | 4 | 40 | 0.5 | each linked to the center |
| 2 | inner | 9 | 70 | 0 | |
| 3 | inner | 16 | 100 | 0 | even indices are **entrance diamonds** (8), at sector centers |
| 4 | outer | 16 | 148 | 0.5 | 2 per clump |
| 5 | outer | 20 | 178 | 0 | 2 or 3 per clump |
| 6 | outer | 24 | 208 | 0 | 3 per clump; the node nearest each sector center is an **exit diamond** |
| 7 | master | 32 | 252 | 0.5 | 4 per wedge; **chain only within a wedge** |

Node `i` in a ring sits at angle `-90deg + 360deg * (i + offset) / n`. A node's sector is
`floor(((angle + 90deg + 22.5deg) mod 360deg) / 45deg) % 8`. The offsets are chosen so that no
sectored node (rings 4+) lies exactly on a sector boundary; keep that property if you change counts.
The odd ring-3 nodes *do* sit on boundaries, which is harmless because inner nodes have
`sector: null`.

"Nearest" ties are real: both the ring-3 entrance and the ring-6 exit sit exactly between two
candidates in the next ring. Break ties toward the **lowest ring index** so the output is
deterministic.

Edges:
- Neighbors in the same ring are linked (wrapping), **except** that in rings 4 to 7 a link is
  made only between nodes of the **same sector**.
- Adjacent rings within a band (1-2, 2-3, 4-5, 5-6) are linked radially: every node links to the
  nearest node (by angle) of the neighboring ring, in both directions; in the outer band only
  within the same sector. Ring 1 nodes all link to the center.
- Band crossings use only the diamond nodes: ring 3 entrance -> nearest ring 4 node of the same
  sector; ring 6 exit -> nearest ring 7 node of the same sector. Render these dashed.
- Weaver edges: for each divider `k` (angle `-90 + 22.5 + 45k` degrees), do this for ring 4 and again for ring 6: link the node of
  sector `k` nearest the divider to the node of sector `k+1` nearest the divider.

Element symbol clumps: 9 nodes each, centered at radius **318** on the sector center. Each node is
defined in local `(u, v)` coordinates (`u` along the tangent, clockwise; `v` radially outward) and
mapped by `pos = center + u * tangent + v * outward`. Symbols therefore point outward (the ones in
the bottom half appear upside down; this is accepted for now). Entrance = the node(s) with the
lowest `v`, linked to the nearest ring-7 node **of the same sector**. Exceptions: Earth uses indices
4 and 5 explicitly (four base nodes tie on lowest `v`), and Light uses the **hub** (index 0).

Polar definitions (swirl, crescent, sun rays) use `(u, v) = (r·cos θ, r·sin θ)`, with θ measured
from `+u` toward `+v`. This matches the prototype SVG.

| element | symbol | node coordinates (u, v) | edges (index pairs) |
|---|---|---|---|
| Fire | flame | (6,36) (-11,20) (-20,0) (-17,-20) (0,-34) (17,-20) (18,3) (10,20) (0,-8) | outline loop 0-1-2-3-4-5-6-7-0, plus 8-3 and 8-5 |
| Wood | tree | (0,-36) (0,-19) (0,-2) (0,15) (0,32) (-17,6) (-30,18) (17,6) (30,18) | trunk 0-1-2-3-4, branches 2-5-6 and 2-7-8 |
| Earth | mountain | (0,34) (-15,11.3) (-30,-11.3) (-45,-34) (-15,-34) (15,-34) (45,-34) (30,-11.3) (15,11.3) | closed triangle loop 0-1-...-8-0; entrances: indices 4 and 5 |
| Light | sun | hub (0,0) = index 0, plus 8 rays at radius 30, every 45 degrees from θ = 0 | spokes 0-k for k in 1..8; **entrance is the hub**, so it is always taken first. Its link to ring 7 passes about 5 px from the nearest ray (verified) |
| Water | wave | (-64,0) (-46,6) (-28,-4) (-10,14) (8,-2) (26,30) (46,34) (60,18) (48,2) — a swell that builds and curls over, not a uniform sine | chain 0-1-...-8 |
| Metal | blade | (0,36) (0,19) (0,2) (-34,-15) (-17,-15) (0,-15) (17,-15) (34,-15) (0,-32) | blade 0-1-2-5, guard 3-4-5-6-7, handle 5-8 |
| Air | wind swirl | r = 12+3.2i, theta = 1.25i radians, i in 0..8 | chain 0-1-...-8 |
| Dark | crescent | outer: 6 points on a radius-36 circle at 80,120,160,200,240,280 degrees; inner: 3 points on a radius-14 circle at 95,180,265 degrees (close to the outer circle for a slim crescent, not the fat ~radius-4-to-19 inner arc of the original design); all shifted +15 in u | outer chain 0-1-2-3-4-5; inner 0-6-7-8-5 |

Tuning note for the crescent (and any other symbol defined as two nearby chains): these clumps
render as unfilled dots-and-lines, like the rest of the constellation, not as a filled vector
shape. If the inner chain sits too close to the outer chain (tried radius 27, gap ~9px), the two
chains visually fuse into a single zigzag/snake instead of reading as "two arcs around a sliver".
Radius 14 (gap ~22px at the belly) was the smallest gap that still read clearly as a crescent when
screenshotted at in-app scale; re-check visually before going thinner.

**Naming/visuals:** the 32-node element ring is called the **Boundary** in the UI (ids still say
`element-ring-*`); the 72-node symbol clumps are **Elemental mastery**. The four regions (inner, outer,
Boundary, mastery) are separated by wider radial gaps plus tinted zone rings (`BAND_EDGES` in `config.ts`,
drawn in `TreeSvg` / `printSvg`). Element labels sit at radius 395.
**Weaver-only connections** are drawn as **solid lines and only when the Calling is Weaver**; for everyone else they
are not rendered at all (screen or print). Rules logic is unchanged.

## Rendering rules (these were explicit user requirements)

1. **Every connection must be clearly visible.** The visible length of an edge (center distance
   minus both node radii) must be at least ~6 px. Node markers: ordinary circles r = 6, diamonds 8
   (center to vertex), start r = 11, element ring squares **10 px side**, element clump squares **8 px
   side** (squares are measured by side length, as in the prototype SVG; use half the side as the
   "radius" in the visible-length check). Normal edges are 1.6 px
   `--text-secondary`; taken-to-taken edges 3 px dark. Keep decorative lines (sector dividers,
   band boundaries) fainter than connections and drawn **beneath** them.
2. **Text must never hide a connection.** Draw all text under edges and nodes, with no text
   halos/outlines over lines, and place labels only where no edges pass:
   - Element names sit outside the outer circle (radius ~395).
   - Clump specialty labels sit in the gap between the outer band and the element ring (radius
     ~230), offset clockwise from the sector center so they clear the exit link; the dashed band
     boundary circle is broken around them.
3. **Print-friendly:** meaning is carried by shape and line weight, not only color (black-and-white
   must work). Shapes: circle = ordinary, diamond = advanced, square = element band (ring or clump),
   large haloed circle = start, solid line visible only to a Weaver = weaver-only connection, dashed short line = band crossing.
4. Colors via CSS variables so the screen ("sky") theme and the print theme both work. See
   "Visual theme".
5. Locked nodes are dashed, dimmed; available nodes have a thick accent outline.
6. Hovering a node shows why it is available or locked (Calling, points, inner requirement,
   not connected, committed element, etc).

