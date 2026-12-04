import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';

/** What the portrait generator helper reports (one JSON line each; Tauri event `imagegen`). */
export type ImageGenEvent =
  | {
      type: 'progress';
      stage: 'loading' | 'encoding' | 'warmup' | 'denoising' | 'decoding';
      step: number;
      steps: number;
    }
  | { type: 'status'; message: string }
  | {
      type: 'done';
      path: string;
      provider: 'dml' | 'cpu';
      steps: number;
      width: number;
      height: number;
      seconds: number;
    }
  | { type: 'cancelled' }
  | { type: 'error'; message: string };

export interface ImageGenRequest {
  /** A tier folder (fp16, int8 or int4) with text_encoder, unet, vae_decoder and tokenizer. */
  modelDir: string;
  prompt: string;
  negative?: string;
  seed?: number;
  steps?: number;
  cfg?: number;
  /** "512x640" (GPU default) or "384x512" (CPU default); multiples of 64. */
  size?: string;
  /** "auto" (default: DirectML, then CPU), "dml" or "cpu". */
  provider?: 'auto' | 'dml' | 'cpu';
  /** PNG file to write. */
  out: string;
}

/** Starts one generation (Rust command `imagegen_start`); rejects with a readable message when the helper is not built or busy. */
export const startImageGen = (req: ImageGenRequest): Promise<void> =>
  invoke<void>('imagegen_start', { req });

/** Asks the helper to stop; it answers with a `cancelled` event (and is killed after five seconds otherwise). */
export const cancelImageGen = (): Promise<void> => invoke<void>('imagegen_cancel');

export const onImageGenEvent = (handler: (e: ImageGenEvent) => void): Promise<UnlistenFn> =>
  listen<ImageGenEvent>('imagegen', (e) => handler(e.payload));
