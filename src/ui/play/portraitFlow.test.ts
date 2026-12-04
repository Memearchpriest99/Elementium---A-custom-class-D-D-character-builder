import { describe, expect, it, vi, type Mock } from 'vitest';
import type { TierChoice, TierPlan } from '../../core/imagegenTier';
import type { ImageGenEvent } from '../../platform/imagegen';
import { createPortraitFlow, generationBlock, type FlowDeps } from './portraitFlow';

const GPU: TierChoice = { tier: 'fp16', device: 'gpu' };
const autoPlan: TierPlan = { gpu: null, auto: GPU, options: [], recommended: GPU, warnings: [] };
const CPU: TierChoice = { tier: 'fp16', device: 'cpu' };
const askPlan: TierPlan = {
  gpu: null,
  auto: null,
  options: [{ id: 'cpu', ...CPU, label: 'cpu', estimateText: 'about 2 minutes' }],
  recommended: CPU,
  warnings: ['No graphics card'],
};
const REQ = { prompt: 'p', negative: 'n' };

function setup(over: Partial<FlowDeps> = {}, plan = autoPlan) {
  let emit: (e: ImageGenEvent) => void = () => undefined;
  let saved: TierChoice | null = null;
  let seed = 0;
  const deps = {
    desktop: () => true,
    detectPlan: vi.fn(async () => ({ plan })),
    loadChoice: () => saved,
    saveChoice: vi.fn((c: TierChoice) => {
      saved = c;
    }),
    modelStatus: vi.fn(async () => ({ folder: 'C:\\m', installed: ['fp16' as const] })),
    downloadModel: vi.fn(async () => undefined),
    cancelDownload: vi.fn(async () => undefined),
    startGenerate: over.startGenerate ?? vi.fn(async () => undefined),
    onGenerateEvent: vi.fn(async (h: (e: ImageGenEvent) => void) => {
      emit = h;
      return () => undefined;
    }),
    cancelGenerate: vi.fn(async () => undefined),
    loadResult: vi.fn(async (p: string) => 'data:image/png;base64,' + p),
    usePortrait: vi.fn(async () => 'x.png'),
    newSeed: () => ++seed,
    ...over,
  } satisfies FlowDeps;
  const flow = createPortraitFlow(deps);
  const start = deps.startGenerate as Mock<FlowDeps['startGenerate']>;
  return { deps, start, flow, emit: (e: ImageGenEvent) => emit(e) };
}
const done: ImageGenEvent = {
  type: 'done',
  path: 'a.png',
  provider: 'dml',
  steps: 20,
  width: 512,
  height: 640,
  seconds: 9,
};
const tick = () => new Promise((r) => setTimeout(r, 0));

describe('portrait flow', () => {
  it('explains that generation needs the desktop app without Tauri', async () => {
    const { flow, deps } = setup({ desktop: () => false });
    await flow.open(REQ);
    expect(flow.getState().phase).toBe('unsupported');
    expect(flow.getState().error).toMatch(/desktop app/);
    expect(deps.detectPlan).not.toHaveBeenCalled();
  });

  it('runs automatically on a machine that qualifies, with progress, then previews', async () => {
    const { flow, start, emit } = setup();
    await flow.open(REQ);
    expect(flow.getState().phase).toBe('generating');
    const call = start.mock.calls[0]?.[0];
    expect(call).toMatchObject({ prompt: 'p', provider: 'dml', seed: 1, modelDir: 'C:\\m\\fp16' });
    emit({ type: 'progress', stage: 'denoising', step: 5, steps: 20 });
    expect(flow.getState().progress).toBeCloseTo(0.25);
    emit(done);
    await tick();
    expect(flow.getState()).toMatchObject({
      phase: 'preview',
      image: 'data:image/png;base64,a.png',
    });
  });

  it('asks for a tier when not automatic, remembers it, and skips the question next time', async () => {
    const { flow, deps } = setup({}, askPlan);
    await flow.open(REQ);
    expect(flow.getState().phase).toBe('choose');
    expect(flow.getState().plan?.warnings).toHaveLength(1);
    await flow.choose(CPU);
    expect(deps.saveChoice).toHaveBeenCalledWith(CPU);
    expect(flow.getState().phase).toBe('generating');
    flow.close();
    await flow.open(REQ);
    expect(flow.getState().phase).toBe('generating');
  });

  it('downloads a missing tier with progress, then generates', async () => {
    const { flow, deps } = setup({
      modelStatus: vi.fn(async () => ({ folder: 'C:\\m', installed: [] })),
      downloadModel: vi.fn(async (_t, on) => {
        on({ tier: 'fp16', file: 'f', fileIndex: 0, fileCount: 3, bytesDone: 50, bytesTotal: 200 });
      }),
    });
    await flow.open(REQ);
    expect(deps.downloadModel).toHaveBeenCalledWith('fp16', expect.any(Function), true);
    expect(flow.getState().phase).toBe('generating');
  });

  it('cancels a download and returns to the choice', async () => {
    let reject: (e: Error) => void = () => undefined;
    const { flow, deps } = setup(
      {
        modelStatus: vi.fn(async () => ({ folder: 'C:\\m', installed: [] })),
        downloadModel: vi.fn(() => new Promise<void>((_, r) => (reject = r))),
      },
      askPlan,
    );
    await flow.open(REQ);
    const p = flow.choose(CPU);
    await tick();
    expect(flow.getState().phase).toBe('downloading');
    await flow.cancel();
    reject(new Error('cancelled'));
    await p;
    expect(deps.cancelDownload).toHaveBeenCalled();
    expect(flow.getState().phase).toBe('choose');
  });

  it('cancels generation (closes when there is no earlier picture)', async () => {
    const { flow, deps, emit } = setup();
    await flow.open(REQ);
    await flow.cancel();
    expect(deps.cancelGenerate).toHaveBeenCalled();
    expect(flow.getState().cancelling).toBe(true);
    emit({ type: 'cancelled' });
    expect(flow.getState().phase).toBe('closed');
  });

  it('cancels while checking and while choosing', async () => {
    const slow = setup({ detectPlan: vi.fn(() => new Promise<never>(() => undefined)) });
    void slow.flow.open(REQ);
    expect(slow.flow.getState().phase).toBe('checking');
    await slow.flow.cancel();
    expect(slow.flow.getState().phase).toBe('closed');
    const ask = setup({}, askPlan);
    await ask.flow.open(REQ);
    await ask.flow.cancel();
    expect(ask.flow.getState().phase).toBe('closed');
  });

  it('Generate another uses a new seed; cancelling it keeps the earlier picture; Discard keeps the old portrait', async () => {
    const { flow, deps, start, emit } = setup();
    await flow.open(REQ);
    emit(done);
    await tick();
    await flow.another();
    expect(start.mock.calls.map((c) => c[0].seed)).toEqual([1, 2]);
    await flow.cancel();
    emit({ type: 'cancelled' });
    expect(flow.getState().phase).toBe('preview');
    flow.discard();
    expect(flow.getState().phase).toBe('closed');
    expect(deps.usePortrait).not.toHaveBeenCalled();
  });

  it('Use it saves the picture and closes', async () => {
    const { flow, deps, emit } = setup();
    await flow.open(REQ);
    emit(done);
    await tick();
    await flow.useIt();
    expect(deps.usePortrait).toHaveBeenCalledWith('data:image/png;base64,a.png');
    expect(flow.getState().phase).toBe('closed');
  });

  it('shows helper errors and start failures', async () => {
    const a = setup();
    await a.flow.open(REQ);
    a.emit({ type: 'error', message: 'boom' });
    expect(a.flow.getState()).toMatchObject({ phase: 'error', error: 'boom' });
    const b = setup({ startGenerate: vi.fn(async () => Promise.reject(new Error('not built'))) });
    await b.flow.open(REQ);
    expect(b.flow.getState()).toMatchObject({ phase: 'error', error: 'not built' });
  });

  it('blocks generation while the Appearance text is over the limit', () => {
    expect(generationBlock(true)).toMatch(/over the limit/);
    expect(generationBlock(false)).toBeNull();
  });
});
