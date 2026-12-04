import { describe, expect, it } from 'vitest';
import { camera, projectSky, resetCamera } from './camera';

describe('sky camera reset', () => {
  it('returns the sky to the opening view after the tree was zoomed in', () => {
    Object.assign(camera, { cx: 300, cy: -200, s: 3 });
    resetCamera();
    expect(camera).toEqual({ cx: 0, cy: 40, s: 0.62 });
  });
});

describe('sky parallax', () => {
  const cam = { cx: 0, cy: 40, s: 1 };
  it('a layer at depth z moves z times as far as the tree when the camera pans', () => {
    const W = 1000,
      H = 1000,
      sc = 1000 / 940;
    for (const z of [0.1, 0.3, 0.55]) {
      const [x0] = projectSky(cam, 100, 0, z, W, H);
      const [x1] = projectSky({ ...cam, cx: 200 }, 100, 0, z, W, H);
      expect(x0 - x1).toBeCloseTo(200 * z * sc, 6);
    }
  });
  it('a layer at depth 0 never moves, and a deeper layer follows the camera more', () => {
    expect(projectSky(cam, 50, 50, 0, 800, 600)[0]).toBeCloseTo(
      projectSky({ ...cam, cx: 300, cy: -200 }, 50, 50, 0, 800, 600)[0],
      9,
    );
    const move = (z: number) =>
      projectSky(cam, 0, 0, z, 800, 600)[0] - projectSky({ ...cam, cx: 100 }, 0, 0, z, 800, 600)[0];
    expect(move(0.5)).toBeGreaterThan(move(0.2));
  });
  it('zooming scales a layer by zoom^z, so near layers grow faster than far ones', () => {
    const scale = (z: number, s: number) => projectSky({ ...cam, s }, 0, 0, z, 940, 940)[2];
    expect(scale(0.5, 4) / scale(0.5, 1)).toBeCloseTo(2, 9);
    expect(scale(0.2, 4) / scale(0.2, 1)).toBeLessThan(scale(0.5, 4) / scale(0.5, 1));
  });
  it('mouse parallax shifts deeper layers more', () => {
    const d = (z: number) =>
      projectSky(cam, 0, 0, z, 800, 600)[0] - projectSky(cam, 0, 0, z, 800, 600, 0.5)[0];
    expect(d(0.5)).toBeGreaterThan(d(0.1));
  });
});
