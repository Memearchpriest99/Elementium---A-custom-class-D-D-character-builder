// @vitest-environment jsdom
// The portrait downscale helper, with Image, the object URL and the canvas mocked (jsdom has none of them).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PORTRAIT_MAX, readPortrait } from './portrait';

let size = { w: 2000, h: 1000 };
let fail = false;
const draw = vi.fn();
const toDataURL = vi.fn((type: string) => `data:${type};base64,XX`);
const revoke = vi.fn();

class FakeImage {
  naturalWidth = 0;
  naturalHeight = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(_v: string) {
    queueMicrotask(() => {
      if (fail) return this.onerror?.();
      this.naturalWidth = size.w;
      this.naturalHeight = size.h;
      this.onload?.();
    });
  }
}

beforeEach(() => {
  size = { w: 2000, h: 1000 };
  fail = false;
  vi.clearAllMocks();
  vi.stubGlobal('Image', FakeImage);
  URL.createObjectURL = () => 'blob:x';
  URL.revokeObjectURL = revoke;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage: draw,
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(
    toDataURL as unknown as HTMLCanvasElement['toDataURL'],
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const file = (type: string) => new File(['x'], 'p', { type });

describe('readPortrait', () => {
  it('scales a large image down to the limit on its longer side', async () => {
    await readPortrait(file('image/png'));
    expect(draw).toHaveBeenCalledWith(expect.anything(), 0, 0, PORTRAIT_MAX, PORTRAIT_MAX / 2);
  });

  it('never enlarges a small image', async () => {
    size = { w: 100, h: 80 };
    await readPortrait(file('image/png'));
    expect(draw).toHaveBeenCalledWith(expect.anything(), 0, 0, 100, 80);
  });

  it('keeps a PNG as PNG and turns anything else into JPEG', async () => {
    expect(await readPortrait(file('image/png'))).toMatch(/^data:image\/png/);
    expect(await readPortrait(file('image/webp'))).toMatch(/^data:image\/jpeg/);
    expect(toDataURL).toHaveBeenLastCalledWith('image/jpeg', 0.9);
  });

  it('rejects a file that is not a readable image, and still frees the object URL', async () => {
    fail = true;
    await expect(readPortrait(file('text/plain'))).rejects.toThrow('could not be decoded');
    expect(revoke).toHaveBeenCalledWith('blob:x');
  });

  it('rejects when there is no canvas context', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await expect(readPortrait(file('image/png'))).rejects.toThrow('no canvas');
    expect(revoke).toHaveBeenCalled();
  });
});
