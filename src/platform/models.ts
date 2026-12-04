import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { Tier } from '../core/imagegenTier';

/** The downloadable image-model tiers (folder names in the release). */
export type ModelTier = Tier;

export interface ModelDownloadProgress {
  tier: ModelTier;
  file: string;
  fileIndex: number;
  fileCount: number;
  bytesDone: number;
  bytesTotal: number;
}

export interface ModelStatus {
  /** Folder the tiers are stored in (app data directory). */
  folder: string;
  /** Tiers that are completely downloaded and usable offline. */
  installed: ModelTier[];
}

/** Fraction 0..1 of a progress event (0 when the total is unknown). */
export const progressFraction = (p: ModelDownloadProgress): number =>
  p.bytesTotal > 0 ? Math.min(1, p.bytesDone / p.bytesTotal) : 0;

/** The address the models are downloaded from (one config value, in the Rust shell). */
export const modelBaseUrl = (): Promise<string> => invoke<string>('model_base_url');

export async function modelStatus(): Promise<ModelStatus> {
  const [folder, installed] = await invoke<[string, ModelTier[]]>('model_status');
  return { folder, installed };
}

/**
 * Downloads one tier (resumes a partial download, verifies SHA-256). Only this tier is stored; pass
 * `removeOthers` when switching tiers to delete the old ones afterwards. Rejects with a readable message.
 */
export async function downloadModel(
  tier: ModelTier,
  onProgress: (p: ModelDownloadProgress) => void,
  removeOthers = false,
): Promise<void> {
  const unlisten = await listen<ModelDownloadProgress>('model-download-progress', (e) =>
    onProgress(e.payload),
  );
  try {
    await invoke('model_download', { tier, removeOthers });
  } finally {
    unlisten();
  }
}

/** Stops the running download; the partial files stay so the next download resumes. */
export const cancelModelDownload = (): Promise<void> => invoke('model_cancel');

/** Deletes a downloaded tier. */
export const removeModel = (tier: ModelTier): Promise<void> => invoke('model_remove', { tier });
