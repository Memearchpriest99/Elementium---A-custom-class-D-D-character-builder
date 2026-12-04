/** World units visible at zoom 1 (the 770 tree plus room for the HUD). */
export const VIEW = 940;

/**
 * The tree's eased camera (centre in world units, zoom), written every frame by `TreeSvg` and read by the starfield so the sky
 * parallaxes with pan and zoom. Not React state on purpose: it changes every frame and only canvas code reads it.
 */
export const camera = { cx: 0, cy: 40, s: 0.62 };

/** Puts the sky camera back at the tree's opening view. A screen without the tree (the character sheet) must call this, or the sky keeps the zoom of the last tree visit and looks blurred. */
export function resetCamera(): void {
  Object.assign(camera, { cx: 0, cy: 40, s: 0.62 });
}

/**
 * Where a sky layer at world position (`x`, `y`) and depth `z` lands on a `W` x `H` canvas: the camera moves it `z` times as far as the
 * tree and zooms it `zoom^z` times as much (`z` 0 is fixed to the screen, 1 would move with the tree), plus mouse parallax (`mx`, `my` in -0.5..0.5).
 * Returns the screen x, y and the layer's scale.
 */
export function projectSky(
  cam: { cx: number; cy: number; s: number },
  x: number,
  y: number,
  z: number,
  W: number,
  H: number,
  mx = 0,
  my = 0,
): [number, number, number] {
  const sc = (Math.min(W, H) / VIEW) * Math.pow(cam.s, z);
  return [
    W / 2 + (x - cam.cx * z) * sc - mx * 40 * z,
    H / 2 + (y - cam.cy * z) * sc - my * 40 * z,
    sc,
  ];
}
