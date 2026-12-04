import { invoke } from '@tauri-apps/api/core';
import {
  UNKNOWN_HARDWARE,
  planTier,
  type HardwareReport,
  type TierPlan,
} from '../core/imagegenTier';

/** GPU adapters, RAM and threads from the Rust shell (DXGI). Never rejects: a failure gives the safe "no GPU, RAM unknown" report. */
export async function detectHardware(): Promise<HardwareReport> {
  try {
    return await invoke<HardwareReport>('hardware_report');
  } catch {
    return UNKNOWN_HARDWARE;
  }
}

/** The short all-core CPU test (about 0.3 s): GFLOPS, or null when it fails. */
export async function cpuBenchmark(): Promise<number | null> {
  try {
    const g = await invoke<number>('cpu_benchmark');
    return Number.isFinite(g) && g > 0 ? g : null;
  } catch {
    return null;
  }
}

/** Detects the hardware and decides the tier; the timing test only runs when the CPU may be offered (no automatic fp16). */
export async function detectTierPlan(
  saved: TierPlan['recommended'] | null = null,
): Promise<{ report: HardwareReport; plan: TierPlan }> {
  const report = await detectHardware();
  const first = planTier(report, null, saved);
  const gflops = first.auto ? null : await cpuBenchmark();
  return { report, plan: first.auto ? first : planTier(report, gflops, saved) };
}
