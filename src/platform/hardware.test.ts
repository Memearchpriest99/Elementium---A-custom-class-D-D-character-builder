import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...a: unknown[]) => invoke(...a) }));

import { cpuBenchmark, detectHardware, detectTierPlan } from './hardware';

const GIB = 1024 ** 3;
const rtx = { name: 'RTX', dedicatedVram: 8 * GIB, sharedMemory: 0, software: false };

describe('hardware wrapper', () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it('falls back to a safe report when the command fails', async () => {
    invoke.mockImplementation(async () => {
      throw new Error('no');
    });
    const r = await detectHardware();
    expect(r.gpus).toEqual([]);
    expect(await cpuBenchmark()).toBeNull();
  });

  it('skips the timing test when fp16 on the GPU is automatic', async () => {
    invoke.mockImplementation(async (cmd: string) =>
      cmd === 'hardware_report' ? { gpus: [rtx], totalRam: 16 * GIB, cpuThreads: 16 } : 190,
    );
    const { plan } = await detectTierPlan();
    expect(plan.auto).toEqual({ tier: 'fp16', device: 'gpu' });
    expect(invoke).not.toHaveBeenCalledWith('cpu_benchmark');
  });

  it('runs the timing test and gives an estimate without a big GPU', async () => {
    invoke.mockImplementation(async (cmd: string) =>
      cmd === 'hardware_report' ? { gpus: [], totalRam: 16 * GIB, cpuThreads: 8 } : 95,
    );
    const { plan } = await detectTierPlan();
    expect(plan.options[0]!.estimateText).toBe('about 2 minutes');
  });
});
