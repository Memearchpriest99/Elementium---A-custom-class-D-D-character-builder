import { sorcerer, wizard } from './casters';
import {
  FIRE_BUILD,
  METAL_BLADE_BUILD,
  WOOD_ANIMAL_BUILD,
  WOOD_KNOWLEDGE_BUILD,
  elementium,
} from './elementium';
import { fighter, monk } from './martial';
import { LEVELS, type ClassModel, type ClassResult } from './scenario';

export interface Contender {
  id: string;
  label: string;
  model: ClassModel;
  elementium: boolean;
}

/** The comparison classes (2014 PHB, unoptimised) and the two Elementium builds. */
export const COMPARISON: Contender[] = [
  { id: 'fighter', label: 'Fighter (Champion)', model: fighter, elementium: false },
  { id: 'monk', label: 'Monk (Open Hand)', model: monk, elementium: false },
  { id: 'sorcerer', label: 'Sorcerer (Draconic)', model: sorcerer, elementium: false },
  { id: 'wizard', label: 'Wizard (Evocation)', model: wizard, elementium: false },
];
export const ELEMENTIUM: Contender[] = [
  {
    id: 'elementium-fire',
    label: FIRE_BUILD.label,
    model: elementium(FIRE_BUILD),
    elementium: true,
  },
  {
    id: 'elementium-metal-blade',
    label: METAL_BLADE_BUILD.label,
    model: elementium(METAL_BLADE_BUILD),
    elementium: true,
  },
  {
    id: 'elementium-wood-animal',
    label: WOOD_ANIMAL_BUILD.label,
    model: elementium(WOOD_ANIMAL_BUILD),
    elementium: true,
  },
  {
    id: 'elementium-wood-knowledge',
    label: WOOD_KNOWLEDGE_BUILD.label,
    model: elementium(WOOD_KNOWLEDGE_BUILD),
    elementium: true,
  },
];
export const CONTENDERS = [...COMPARISON, ...ELEMENTIUM];

export const METRICS = ['burst', 'nova', 'sustained', 'atWill'] as const;
export type Metric = (typeof METRICS)[number];

/** Mean of the comparison classes for one metric: the yardstick Elementium is held against. */
export function benchmark(
  metric: Metric,
  level: number,
  targets: number,
  acOffset: number,
  items = false,
): number {
  const vals = COMPARISON.map((c) => c.model({ level, targets, acOffset, items })[metric]);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

export function table(targets: number, acOffset = 0): Record<string, Record<number, ClassResult>> {
  const out: Record<string, Record<number, ClassResult>> = {};
  for (const c of CONTENDERS) {
    out[c.id] = {};
    for (const level of LEVELS) out[c.id]![level] = c.model({ level, targets, acOffset });
  }
  return out;
}
