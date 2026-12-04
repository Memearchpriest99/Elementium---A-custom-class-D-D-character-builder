# 02: New dark-blue scroll design

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** Replace the current scroll style (a recolored frame) with a real scroll look like `assets/scroll.avif`, `scroll 2.webp` and `scroll 3.jpeg`: parchment shape with torn/ragged edges, and rolled cylinder ends on wide boxes; small boxes and chips get only the torn parchment shape (no rolls). Dark blue, a little lighter or different in hue from the app panels (small but noticeable contrast), text stays readable. One shared style (CSS and/or SVG masks) that resizes with any content, shown on one real element as a demo. Vector or CSS only, no bitmap texture of the references.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Wide scroll with rolled ends and small torn-edge variant exist as one shared style
- [x] Dark blue, not the exact app panel color, contrast small but noticeable
- [x] Resizes with its content at any width; text readable
- [x] Screenshot viewed at 1440x900 and 1000x650 against the three reference images
- [ ] Frame cost checked: no visible jank while scrolling the page (not verified by profiling: no filter on resting frames, static masks and gradients only)
