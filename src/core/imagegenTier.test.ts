import { describe, expect, it } from 'vitest';
import {
  GIB,
  UNKNOWN_HARDWARE,
  cpuEstimateSeconds,
  estimateText,
  planTier,
  providerFor,
  type GpuInfo,
  type HardwareReport,
} from './imagegenTier';

const gpu = (name: string, vramGiB: number, software = false): GpuInfo => ({
  name,
  dedicatedVram: vramGiB * GIB,
  sharedMemory: 8 * GIB,
  software,
});
const hw = (gpus: GpuInfo[], ramGiB: number | null = 16): HardwareReport => ({
  gpus,
  totalRam: ramGiB === null ? null : ramGiB * GIB,
  cpuThreads: 16,
});

describe('planTier', () => {
  it('picks fp16 on the GPU automatically with 6 GB or more', () => {
    const p = planTier(
      hw([gpu('Intel Arc', 0.125), gpu('RTX 5060', 7.71), gpu('Basic Render', 0, true)]),
    );
    expect(p.auto).toEqual({ tier: 'fp16', device: 'gpu' });
    expect(p.options).toEqual([]);
    expect(p.gpu?.name).toBe('RTX 5060');
    expect(p.warnings).toEqual([]);
  });

  it('treats a card that reports a hair under 6 GiB as 6 GB', () => {
    expect(planTier(hw([gpu('6GB card', 5.9)])).auto).not.toBeNull();
    expect(planTier(hw([gpu('4GB card', 4)])).auto).toBeNull();
  });

  it('offers a quantised GPU tier and the CPU with an estimate under 6 GB', () => {
    const p = planTier(hw([gpu('GTX 1650', 4)]), 95);
    expect(p.auto).toBeNull();
    expect(p.options.map((o) => [o.id, o.tier, o.device])).toEqual([
      ['gpu-int8', 'int8', 'gpu'],
      ['gpu-int4', 'int4', 'gpu'],
      ['cpu', 'fp16', 'cpu'],
    ]);
    expect(p.options[2]!.estimateText).toBe('about 2 minutes');
    expect(p.options[2]!.label).toContain('about 2 minutes');
    expect(p.options[2]!.label).toContain('smaller 384x512 picture');
    expect(p.recommended).toEqual({ tier: 'int8', device: 'gpu' });
  });

  it('with no GPU offers the CPU only, with a warning, never nothing', () => {
    const p = planTier(hw([gpu('Basic Render', 0, true)]), 190);
    expect(p.options).toHaveLength(1);
    expect(p.options[0]).toMatchObject({
      id: 'cpu',
      device: 'cpu',
      estimateText: 'about 1 minute',
    });
    expect(p.recommended.device).toBe('cpu');
    expect(p.warnings.join(' ')).toMatch(/software graphics/);
  });

  it('falls back safely when detection failed', () => {
    const p = planTier(UNKNOWN_HARDWARE, null);
    expect(p.options).toHaveLength(1);
    expect(p.options[0]!.estimateText).toBeUndefined();
    expect(p.options[0]!.label).toMatch(/slow/);
    expect(p.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it('warns about low RAM but keeps every option, and picks the smaller tier for the CPU', () => {
    const p = planTier(hw([gpu('RTX 4090', 24)], 6));
    expect(p.auto).toEqual({ tier: 'fp16', device: 'gpu' });
    expect(p.warnings.join(' ')).toMatch(/6\.0 GB of memory/);
    const q = planTier(hw([], 4), 100);
    expect(q.options[0]!.tier).toBe('int8');
    expect(q.options.length).toBeGreaterThan(0);
  });

  it('keeps a saved choice, unless it needs a GPU that is gone', () => {
    const big = hw([gpu('RTX 5060', 8)]);
    expect(planTier(big, null, { tier: 'int4', device: 'cpu' }).recommended).toEqual({
      tier: 'int4',
      device: 'cpu',
    });
    expect(planTier(hw([]), null, { tier: 'fp16', device: 'gpu' }).recommended.device).toBe('cpu');
  });
});

describe('estimate', () => {
  it('scales the reference time by the benchmark score', () => {
    expect(cpuEstimateSeconds('fp16', 190)).toBe(60);
    expect(cpuEstimateSeconds('fp16', 95)).toBe(120);
    expect(cpuEstimateSeconds('fp16', 0)).toBeNull();
    expect(cpuEstimateSeconds('fp16', null)).toBeNull();
  });
  it('words minutes', () => {
    expect(estimateText(20)).toBe('about 1 minute');
    expect(estimateText(150)).toBe('about 3 minutes');
  });
  it('maps device to the helper provider', () => {
    expect(providerFor({ tier: 'fp16', device: 'gpu' })).toBe('dml');
    expect(providerFor({ tier: 'fp16', device: 'cpu' })).toBe('cpu');
  });
});
