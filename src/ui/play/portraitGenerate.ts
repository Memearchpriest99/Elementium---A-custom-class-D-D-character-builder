// The real wiring of the portrait flow: platform wrappers in, one shared flow out (the button, the Appearance shortcut and the
// dialog all use this single instance).
import { useSyncExternalStore } from 'react';
import racePrompts from '../../../scripts/imagegen/race-prompts.json';
import type { Character } from '../../core/character/character';
import { portraitPrompt, portraitWords } from '../../core/character/portraitPrompt';
import { readBytes } from '../../platform/files';
import { cancelImageGen, onImageGenEvent, startImageGen } from '../../platform/imagegen';
import { detectTierPlan } from '../../platform/hardware';
import { cancelModelDownload, downloadModel, modelStatus } from '../../platform/models';
import { loadTierChoice, saveTierChoice } from '../../state/imagegenChoice';
import { DATA } from '../../state/store';
import { usePortrait } from '../fileActions';
import { createPortraitFlow, type FlowState } from './portraitFlow';
import { portraitFromBlob } from './portrait';

/** The negative prompt the race portraits were made with. */
export const PORTRAIT_NEGATIVE = racePrompts.races[0]?.negative ?? '';

/** True inside the Tauri shell (the model runs there; plain `pnpm dev` has no Tauri). */
export const hasDesktop = (): boolean => '__TAURI_INTERNALS__' in globalThis;

export const portraitFlow = createPortraitFlow({
  desktop: hasDesktop,
  detectPlan: (saved) => detectTierPlan(saved),
  loadChoice: () => loadTierChoice(),
  saveChoice: (c) => saveTierChoice(c),
  modelStatus,
  downloadModel,
  cancelDownload: cancelModelDownload,
  startGenerate: startImageGen,
  onGenerateEvent: onImageGenEvent,
  cancelGenerate: cancelImageGen,
  loadResult: async (path) =>
    portraitFromBlob(new Blob([(await readBytes(path)).slice()], { type: 'image/png' })),
  usePortrait,
  newSeed: () => Math.floor(Math.random() * 2 ** 31),
});

export const usePortraitFlow = (): FlowState =>
  useSyncExternalStore(portraitFlow.subscribe, portraitFlow.getState);

/** Opens the dialog with the prompt of this character (race, background, then the Appearance text). */
export function openPortraitDialog(c: Character): void {
  const { race, cls } = portraitWords(c, DATA);
  void portraitFlow.open({
    prompt: portraitPrompt(race, cls, c.appearance),
    negative: PORTRAIT_NEGATIVE,
  });
}
