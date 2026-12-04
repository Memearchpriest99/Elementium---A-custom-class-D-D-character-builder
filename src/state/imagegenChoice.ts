// The user's portrait tier choice, kept in localStorage so it survives restarts and can be changed later.
import { TIER_NAMES, type Device, type Tier, type TierChoice } from '../core/imagegenTier';

export const IMAGEGEN_CHOICE_KEY = 'elementium.imagegenChoice.v1';
const TIERS: readonly Tier[] = TIER_NAMES;
const DEVICES: Device[] = ['gpu', 'cpu'];

const storage = (): Storage | null => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

export function loadTierChoice(s: Storage | null = storage()): TierChoice | null {
  try {
    const v = JSON.parse(s?.getItem(IMAGEGEN_CHOICE_KEY) ?? 'null') as Partial<TierChoice> | null;
    return v && TIERS.includes(v.tier as Tier) && DEVICES.includes(v.device as Device)
      ? { tier: v.tier as Tier, device: v.device as Device }
      : null;
  } catch {
    return null;
  }
}

export function saveTierChoice(c: TierChoice | null, s: Storage | null = storage()): void {
  try {
    if (c) s?.setItem(IMAGEGEN_CHOICE_KEY, JSON.stringify(c));
    else s?.removeItem(IMAGEGEN_CHOICE_KEY);
  } catch {
    /* not kept: the choice then lasts for this run only */
  }
}
