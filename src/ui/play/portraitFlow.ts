// The "Generate portrait" flow as a small state machine (ron-review-3 ticket 10). Pure TypeScript: every platform call
// (hardware check, model download, helper, files, saving) comes in through `FlowDeps`, so the tests fake them and the
// dialog (PortraitDialog.tsx) only draws `getState()` and calls the actions.
import type { TierChoice, TierPlan } from '../../core/imagegenTier';
import { providerFor } from '../../core/imagegenTier';
import type { ImageGenEvent, ImageGenRequest } from '../../platform/imagegen';
import type { ModelDownloadProgress, ModelStatus, ModelTier } from '../../platform/models';
import { progressFraction } from '../../platform/models';

export const MODEL_CREDIT =
  'Portraits are generated on this computer with Dungeons-and-Diffusion by 0xJustin (CreativeML OpenRAIL-M licence), finetuned from Protogen and Stable Diffusion.';
export const MODEL_RESTRICTIONS =
  'Use restrictions of the licence apply: do not use the model for anything illegal, harmful, deceptive or discriminatory. The pictures it makes are yours.';
export const DESKTOP_ONLY_MESSAGE =
  'Portrait generation needs the desktop app (it runs the model on this computer). It is not available in the browser preview.';

export type Phase =
  | 'closed'
  | 'unsupported'
  | 'checking'
  | 'choose'
  | 'downloading'
  | 'generating'
  | 'preview'
  | 'error';

export interface FlowState {
  phase: Phase;
  plan: TierPlan | null;
  choice: TierChoice | null;
  /** 0..1 of the download or the generation (0 while unknown). */
  progress: number;
  /** Short text under the progress bar. */
  detail: string;
  /** The result, already scaled for the portrait field (a PNG data URL). */
  image: string | null;
  seed: number | null;
  error: string | null;
  cancelling: boolean;
}

export interface FlowRequest {
  prompt: string;
  negative: string;
}

export interface FlowDeps {
  /** False under plain `pnpm dev` (no Tauri). */
  desktop: () => boolean;
  detectPlan: (saved: TierChoice | null) => Promise<{ plan: TierPlan }>;
  loadChoice: () => TierChoice | null;
  saveChoice: (c: TierChoice) => void;
  modelStatus: () => Promise<ModelStatus>;
  downloadModel: (
    tier: ModelTier,
    onProgress: (p: ModelDownloadProgress) => void,
    removeOthers: boolean,
  ) => Promise<void>;
  cancelDownload: () => Promise<void>;
  startGenerate: (req: ImageGenRequest) => Promise<void>;
  onGenerateEvent: (h: (e: ImageGenEvent) => void) => Promise<() => void>;
  cancelGenerate: () => Promise<void>;
  /** Reads the helper's PNG and scales it for the portrait field. */
  loadResult: (path: string) => Promise<string>;
  /** Stores the picture (portrait field and name.png). */
  usePortrait: (dataUrl: string) => Promise<unknown>;
  newSeed: () => number;
}

const INITIAL: FlowState = {
  phase: 'closed',
  plan: null,
  choice: null,
  progress: 0,
  detail: '',
  image: null,
  seed: null,
  error: null,
  cancelling: false,
};

const same = (a: TierChoice | null, b: TierChoice | null) =>
  !!a && !!b && a.tier === b.tier && a.device === b.device;

const STAGES: Record<string, string> = {
  loading: 'Loading the model',
  encoding: 'Reading the prompt',
  warmup: 'Warming up the graphics card',
  denoising: 'Painting',
  decoding: 'Finishing the picture',
};

const mb = (n: number) => Math.round(n / 1048576);
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function createPortraitFlow(deps: FlowDeps) {
  let state: FlowState = INITIAL;
  const listeners = new Set<() => void>();
  let req: FlowRequest | null = null;
  let token = 0; // bumped on every close/restart so late answers are ignored
  let stopListening: (() => void) | null = null;
  let modelRoot = '';

  const set = (p: Partial<FlowState>) => {
    state = { ...state, ...p };
    listeners.forEach((l) => l());
  };
  const stale = (t: number) => t !== token;
  const quiet = () => {
    stopListening?.();
    stopListening = null;
  };

  const close = () => {
    token++;
    quiet();
    req = null;
    set({ ...INITIAL });
  };

  async function generate(t: number) {
    const choice = state.choice;
    if (!choice || !req) return;
    const seed = deps.newSeed();
    set({
      phase: 'generating',
      progress: 0,
      detail: STAGES.loading ?? '',
      seed,
      error: null,
      cancelling: false,
    });
    const out = `${modelRoot}\\portrait-new.png`;
    try {
      const off = await deps.onGenerateEvent((e) => void onEvent(e, t));
      if (stale(t)) return off();
      stopListening = off;
      await deps.startGenerate({
        modelDir: `${modelRoot}\\${choice.tier}`,
        prompt: req.prompt,
        negative: req.negative,
        seed,
        provider: providerFor(choice),
        out,
      });
    } catch (e) {
      if (!stale(t)) fail(message(e));
    }
  }

  async function onEvent(e: ImageGenEvent, t: number) {
    if (stale(t) || state.phase !== 'generating') return;
    if (e.type === 'progress') {
      const frac = e.steps > 0 ? Math.min(1, e.step / e.steps) : 0;
      set({
        progress: e.stage === 'denoising' ? frac : state.progress,
        detail:
          (STAGES[e.stage] ?? e.stage) +
          (e.stage === 'denoising' && e.steps > 0 ? ` (step ${e.step} of ${e.steps})` : ''),
      });
    } else if (e.type === 'status') {
      set({ detail: e.message });
    } else if (e.type === 'done') {
      quiet();
      try {
        const image = await deps.loadResult(e.path);
        if (!stale(t)) set({ phase: 'preview', image, progress: 1, detail: '', cancelling: false });
      } catch (err) {
        if (!stale(t)) fail(`The picture could not be read: ${message(err)}`);
      }
    } else if (e.type === 'cancelled') {
      quiet();
      if (state.image) set({ phase: 'preview', cancelling: false, detail: '' });
      else close();
    } else {
      quiet();
      fail(e.message);
    }
  }

  function fail(msg: string) {
    quiet();
    set({ phase: 'error', error: msg, cancelling: false });
  }

  /** Tier chosen: download it when missing, then generate. */
  async function prepare(t: number) {
    const choice = state.choice;
    if (!choice) return;
    try {
      const status = await deps.modelStatus();
      if (stale(t)) return;
      modelRoot = status.folder;
      if (!status.installed.includes(choice.tier)) {
        set({
          phase: 'downloading',
          progress: 0,
          detail: 'Starting the download',
          cancelling: false,
        });
        await deps.downloadModel(
          choice.tier,
          (p) => {
            if (stale(t)) return;
            set({
              progress: progressFraction(p),
              detail: `${mb(p.bytesDone)} of ${mb(p.bytesTotal)} MB (file ${Math.min(p.fileIndex + 1, p.fileCount)} of ${p.fileCount})`,
            });
          },
          true,
        );
        if (stale(t)) return;
      }
      await generate(t);
    } catch (e) {
      if (stale(t)) return;
      // a cancelled download rejects: ours then goes back to the choice, a real failure shows the message
      if (!state.cancelling) fail(message(e));
      else if (state.plan?.auto) close();
      else set({ phase: 'choose', cancelling: false });
    }
  }

  return {
    getState: () => state,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },

    /** Opens the dialog and starts: hardware check, then the choice (when not automatic and not remembered). */
    async open(r: FlowRequest) {
      token++;
      quiet();
      const t = token;
      req = r;
      if (!deps.desktop()) {
        set({ ...INITIAL, phase: 'unsupported', error: DESKTOP_ONLY_MESSAGE });
        return;
      }
      set({ ...INITIAL, phase: 'checking', detail: 'Checking this computer' });
      try {
        const saved = deps.loadChoice();
        const { plan } = await deps.detectPlan(saved);
        if (stale(t)) return;
        const remembered = saved && same(saved, plan.recommended);
        if (plan.auto || remembered) {
          set({ plan, choice: plan.auto ?? plan.recommended });
          await prepare(t);
        } else set({ plan, choice: plan.recommended, phase: 'choose' });
      } catch (e) {
        if (!stale(t)) fail(message(e));
      }
    },

    /** The user picked a tier and device (remembered); continues with download or generation. */
    async choose(c: TierChoice) {
      if (state.phase !== 'choose') return;
      deps.saveChoice(c);
      set({ choice: c });
      await prepare(token);
    },

    /** Back to the tier list (the choice can be changed later). */
    changeTier() {
      if (state.phase === 'preview' || state.phase === 'error') set({ phase: 'choose' });
    },

    /** Another picture with a new seed. */
    async another() {
      if (state.phase !== 'preview' && state.phase !== 'error') return;
      await prepare(token);
    },

    /** Stops whatever runs: the check, the download or the generation; from the other phases just closes. */
    async cancel() {
      const p = state.phase;
      if (p === 'downloading') {
        set({ cancelling: true });
        await deps.cancelDownload().catch(() => undefined);
      } else if (p === 'generating') {
        set({ cancelling: true, detail: 'Stopping' });
        await deps.cancelGenerate().catch(() => close());
      } else close();
    },

    /** Use it: stores the picture (portrait field, PNG beside the JSON) and closes. */
    async useIt() {
      const image = state.image;
      if (state.phase !== 'preview' || !image) return;
      await deps.usePortrait(image);
      close();
    },

    /** Discard: closes and keeps the old portrait. */
    discard: close,
    close,

    /** Dev harness only: shows a phase without running anything. */
    debugSet: (p: Partial<FlowState>) => set(p),
  };
}

export type PortraitFlow = ReturnType<typeof createPortraitFlow>;

/** Why generation is not possible right now, or null (shown as the button's reason). Desktop is checked in the dialog. */
export const generationBlock = (over: boolean): string | null =>
  over ? 'The Appearance text is over the limit: trim it to generate a portrait.' : null;
