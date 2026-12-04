import { describe, expect, it, vi } from 'vitest';
import { dataUrlBytes, pngBeside } from '../platform/characterPath';
import { savePortrait, type PortraitDeps } from './portraitFile';

const URL = 'data:image/png;base64,AQID';
const setup = (path: string | null, agree = true) => {
  let p = path;
  const d = {
    getPath: () => p,
    askSaveFirst: vi.fn(async () => agree),
    saveCharacter: vi.fn(async () => {
      p = 'C:\\x\\Aang.json';
      return true;
    }),
    writeBytes: vi.fn(async () => {}),
    setPortrait: vi.fn(),
  } satisfies PortraitDeps;
  return d;
};

describe('paths', () => {
  it('png beside json', () => {
    expect(pngBeside('C:\\a.b\\Aang.json')).toBe('C:\\a.b\\Aang.png');
    expect(pngBeside('/h/x')).toBe('/h/x.png');
  });
  it('decodes data urls', () => {
    expect([...dataUrlBytes(URL)!]).toEqual([1, 2, 3]);
    expect(dataUrlBytes('nope')).toBeNull();
  });
});

describe('savePortrait', () => {
  it('file known: writes png beside it and sets the field', async () => {
    const d = setup('C:\\x\\Aang.json');
    expect(await savePortrait(URL, d)).toBe('C:\\x\\Aang.png');
    expect(d.setPortrait).toHaveBeenCalledWith(URL);
    expect(d.askSaveFirst).not.toHaveBeenCalled();
    expect(d.writeBytes).toHaveBeenCalledWith('C:\\x\\Aang.png', expect.any(Uint8Array));
  });
  it('no file: asks to save, then continues', async () => {
    const d = setup(null);
    expect(await savePortrait(URL, d)).toBe('C:\\x\\Aang.png');
    expect(d.askSaveFirst).toHaveBeenCalledTimes(1);
    expect(d.saveCharacter).toHaveBeenCalledTimes(1);
  });
  it('no file and declined: portrait still stored, no png', async () => {
    const d = setup(null, false);
    expect(await savePortrait(URL, d)).toBeNull();
    expect(d.setPortrait).toHaveBeenCalledWith(URL);
    expect(d.writeBytes).not.toHaveBeenCalled();
  });
});
