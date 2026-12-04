// Which portrait-model tier and device to use (ron-review-3 ticket 07). Pure decisions over a hardware report; the report
// comes from the Rust command `hardware_report` (src/platform/hardware.ts) and is faked in the tests.
// The feature is never turned off: low RAM or a weak machine only produces warnings.

export const GIB = 1024 ** 3;
/** A GPU with this much dedicated memory runs fp16 on its own. DXGI reports a "6 GB" card as slightly under 6 GiB, hence the slack. */
export const FP16_VRAM_BYTES = 5.75 * GIB;
/** Below this much installed RAM the app warns (the CPU path loads the whole model into memory). */
export const LOW_RAM_BYTES = 8 * GIB;

export const TIER_NAMES = ['fp16', 'int8', 'int4'] as const;
export type Tier = (typeof TIER_NAMES)[number];
export type Device = 'gpu' | 'cpu';

export interface GpuInfo {
  name: string;
  dedicatedVram: number;
  sharedMemory: number;
  software: boolean;
}

/** What the Rust command returns (bytes). `null` RAM means it could not be read. */
export interface HardwareReport {
  gpus: GpuInfo[];
  totalRam: number | null;
  availableRam?: number | null;
  cpuThreads: number;
  errors?: string[];
}

export interface TierChoice {
  tier: Tier;
  device: Device;
}

export interface TierOption extends TierChoice {
  id: 'gpu-int8' | 'gpu-int4' | 'cpu';
  label: string;
  /** Rough seconds for one portrait (CPU option only; from the timing test). */
  estimateSeconds?: number;
  /** "about 2 minutes" (CPU option only). */
  estimateText?: string;
}

export interface TierPlan {
  /** The best real GPU (most dedicated memory), if any. */
  gpu: GpuInfo | null;
  /** Set when the machine qualifies for fp16 on the GPU: no question is asked. */
  auto: TierChoice | null;
  /** Shown when `auto` is null: the quantised tiers on the GPU (int8, and int4 as the smallest; only when a real GPU exists) and the CPU. Never empty. */
  options: TierOption[];
  /** The option or choice to preselect. */
  recommended: TierChoice;
  /** Plain-language warnings (low RAM, no GPU, failed detection). Never blocks anything. */
  warnings: string[];
}

export const bestGpu = (r: HardwareReport): GpuInfo | null =>
  r.gpus
    .filter((g) => !g.software)
    .reduce<GpuInfo | null>(
      (best, g) => (!best || g.dedicatedVram > best.dedicatedVram ? g : best),
      null,
    );

/**
 * CPU timing: the helper was timed at 384x512, 10 steps on the dev laptop (Core Ultra 7 255H, scripts/imagegen/NOTES.md:
 * fp16 44 s on a quiet machine, 69 s while busy; int8 81 s, int4 77 s), where `cpu_benchmark` (all-core f32 matrix multiply,
 * about 0.3 s, release build) scored about 190 GFLOPS. A machine's estimate is that time scaled by 190 / its score.
 */
export const CPU_REFERENCE_GFLOPS = 190;
/** The picture size the helper makes on the CPU (scripts/imagegen/NOTES.md); the graphics card makes 512x640. */
export const CPU_PICTURE = '384x512';
export const CPU_REFERENCE_SECONDS: Record<Tier, number> = { fp16: 60, int8: 81, int4: 77 };

export function cpuEstimateSeconds(tier: Tier, gflops: number | null | undefined): number | null {
  if (!gflops || !Number.isFinite(gflops) || gflops <= 0) return null;
  return Math.round((CPU_REFERENCE_SECONDS[tier] * CPU_REFERENCE_GFLOPS) / gflops);
}

/** "about 2 minutes" (minimum "about 1 minute"). */
export function estimateText(seconds: number): string {
  const m = Math.max(1, Math.round(seconds / 60));
  return `about ${m} minute${m === 1 ? '' : 's'}`;
}

/** The tier used on the CPU: fp16 is fastest there; with little RAM (under 8 GiB) take the smaller int8 download. */
export const cpuTier = (r: HardwareReport): Tier =>
  r.totalRam !== null && r.totalRam < LOW_RAM_BYTES ? 'int8' : 'fp16';

/** Warnings only; none of them disables the feature. */
export function hardwareWarnings(r: HardwareReport, device?: Device): string[] {
  const w: string[] = [];
  const gpu = bestGpu(r);
  if (r.totalRam === null)
    w.push('Could not read how much memory this computer has; generation will still be tried.');
  else if (r.totalRam < LOW_RAM_BYTES)
    w.push(
      `This computer has about ${(r.totalRam / GIB).toFixed(1)} GB of memory. Portraits may be very slow or fail; you can still try.`,
    );
  if (!gpu && r.gpus.length === 0)
    w.push('No graphics card was detected (or detection failed); the processor will be used.');
  else if (!gpu) w.push('Only a software graphics adapter was found; the processor will be used.');
  if (device === 'cpu' && gpu) w.push('Using the processor is much slower than the graphics card.');
  return w;
}

/**
 * Decides the tier. `cpuGflops` is the result of the timing test (null when it was not run or failed: then the option has no
 * estimate and says so). `saved` is a choice the user made earlier ("the tier can be changed later"): it wins over the automatic
 * pick, except a saved GPU choice on a machine with no GPU any more.
 */
export function planTier(
  report: HardwareReport,
  cpuGflops: number | null = null,
  saved: TierChoice | null = null,
): TierPlan {
  const gpu = bestGpu(report);
  const warnings = hardwareWarnings(report);
  const cpuT = cpuTier(report);
  const secs = cpuEstimateSeconds(cpuT, cpuGflops);
  const cpuOption: TierOption = {
    id: 'cpu',
    tier: cpuT,
    device: 'cpu',
    label:
      secs === null
        ? `Use the processor (slow, smaller ${CPU_PICTURE} picture)`
        : `Use the processor (${estimateText(secs)} per portrait, smaller ${CPU_PICTURE} picture)`,
    ...(secs === null ? {} : { estimateSeconds: secs, estimateText: estimateText(secs) }),
  };
  const gpuOptions: TierOption[] = gpu
    ? [
        {
          id: 'gpu-int8',
          tier: 'int8',
          device: 'gpu',
          label: 'Use the graphics card with the smaller 8-bit model',
        },
        {
          id: 'gpu-int4',
          tier: 'int4',
          device: 'gpu',
          label: 'Use the graphics card with the smallest 4-bit model (least memory)',
        },
      ]
    : [];
  const gpuOption = gpuOptions[0] ?? null;

  const fits = !!gpu && gpu.dedicatedVram >= FP16_VRAM_BYTES;
  const auto: TierChoice | null = fits ? { tier: 'fp16', device: 'gpu' } : null;
  const options = auto ? [] : [...gpuOptions, cpuOption];

  const valid = saved && (saved.device === 'cpu' || gpu);
  const recommended: TierChoice = valid
    ? saved
    : (auto ??
      (gpuOption
        ? { tier: gpuOption.tier, device: 'gpu' }
        : { tier: cpuOption.tier, device: 'cpu' }));
  return {
    gpu,
    auto,
    options,
    recommended,
    warnings: [...warnings, ...hardwareWarnings(report, recommended.device).slice(warnings.length)],
  };
}

/** Helper provider flag for a choice. */
export const providerFor = (c: TierChoice): 'dml' | 'cpu' => (c.device === 'gpu' ? 'dml' : 'cpu');

/** Safe stand-in when detection throws: no GPU, unknown RAM. Everything still works (CPU, warned). */
export const UNKNOWN_HARDWARE: HardwareReport = {
  gpus: [],
  totalRam: null,
  cpuThreads: 1,
  errors: ['hardware detection failed'],
};
