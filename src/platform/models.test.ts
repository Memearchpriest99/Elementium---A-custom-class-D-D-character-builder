import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
let handler: ((e: { payload: unknown }) => void) | undefined;
const unlisten = vi.fn();
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...a: unknown[]) => invoke(...a) }));
vi.mock('@tauri-apps/api/event', () => ({
  listen: (_n: string, h: (e: { payload: unknown }) => void) => {
    handler = h;
    return Promise.resolve(unlisten);
  },
}));

import {
  cancelModelDownload,
  downloadModel,
  modelStatus,
  progressFraction,
  removeModel,
} from './models';

describe('model download wrapper', () => {
  beforeEach(() => {
    invoke.mockReset();
    unlisten.mockReset();
  });

  it('forwards progress events and always stops listening', async () => {
    invoke.mockImplementation(async () => {
      handler?.({
        payload: {
          tier: 'int8',
          file: 'f',
          fileIndex: 0,
          fileCount: 1,
          bytesDone: 5,
          bytesTotal: 10,
        },
      });
    });
    const seen: number[] = [];
    await downloadModel('int8', (p) => seen.push(progressFraction(p)), true);
    expect(invoke).toHaveBeenCalledWith('model_download', { tier: 'int8', removeOthers: true });
    expect(seen).toEqual([0.5]);
    expect(unlisten).toHaveBeenCalled();
  });

  it('stops listening and passes the error on when the download fails', async () => {
    invoke.mockRejectedValue('Could not reach the model server');
    await expect(downloadModel('fp16', () => {})).rejects.toMatch('Could not reach');
    expect(unlisten).toHaveBeenCalled();
  });

  it('maps status, cancel and remove', async () => {
    invoke.mockResolvedValueOnce(['C:/data/models', ['fp16']]);
    expect(await modelStatus()).toEqual({ folder: 'C:/data/models', installed: ['fp16'] });
    await cancelModelDownload();
    await removeModel('int4');
    expect(invoke).toHaveBeenCalledWith('model_cancel');
    expect(invoke).toHaveBeenCalledWith('model_remove', { tier: 'int4' });
  });

  it('progressFraction handles an unknown total', () => {
    expect(
      progressFraction({
        tier: 'fp16',
        file: '',
        fileIndex: 0,
        fileCount: 1,
        bytesDone: 5,
        bytesTotal: 0,
      }),
    ).toBe(0);
  });
});
