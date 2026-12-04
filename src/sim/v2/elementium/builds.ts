import { newCharacter, type Character } from '../../../core/character/character';
import type { GameData } from '../../../core/character/derived';
import { BASE_ELEMENTS, ELEMENTS, isWeaverPair, type Element } from '../../../core/config';
import { pool } from '../../../core/rules';
import type { Ability } from '../../../data/schemas';
import { buildPath } from './path';

/**
 * The representative Elementium builds the v2 sim scores (docs/sim-findings/v2-elementium.md): every Master sub-element
 * (both Imprints where the model tells them apart), the 24 ordered legal Weaver pairs (12 pairs x 2 orders), and four Spirits. Each is a full Character at
 * level 20 with the standard array (main ability 16, +2 at levels 4 and 8, the later increases to Constitution, no feats), a
 * tree path from `buildPath`, and the Calling picks below. `atLevel` cuts one to a lower level (the path prefix that fits the
 * pool, the Calling beats that exist at that level).
 */
export interface ElementiumBuild {
  id: string;
  label: string;
  /** Report group: Master, Weaver (original order), Weaver (reversed order), Spirit. */
  group: string;
  character: Character;
}

/** Imprints the model treats differently, besides the first one of each sub-element. */
const MODELED_IMPRINTS: Record<string, string[]> = {
  animal: ['wolf', 'bear'],
  knowledge: ['archivist', 'seer'],
  blade: ['cleaver', 'needle'],
  war: ['marshal'],
};

const armorFor = (d: GameData, main: Ability): number => {
  const armor = d.cls.proficienciesByAbility[main]?.armor ?? [];
  // a chain shirt (13 + Dex, max 2) beats leather (11 + Dex) at the builds' Dex 14; Medium armor is Earth and Metal's (owner 2026-11-22)
  const want = armor.includes('Medium')
    ? 'chain shirt'
    : armor.includes('Light')
      ? 'leather armor'
      : 'clothes';
  const group = d.cls.equipment.findIndex((g) => g.label.startsWith('Armor'));
  const idx = d.cls.equipment[group]!.options.findIndex((o) => o.includes(want));
  return Math.max(0, idx);
};

function base(d: GameData, over: Partial<Character>, main: Ability): Character {
  const scores = { str: 8, dex: 14, con: 14, int: 8, wis: 8, cha: 8 };
  scores[main] = 16;
  if (main === 'dex') scores.dex = 16;
  const group = d.cls.equipment.findIndex((g) => g.label.startsWith('Armor'));
  const equipment: number[] = d.cls.equipment.map(() => 0);
  equipment[group] = armorFor(d, main);
  const asi: Character['asi'] = {
    '4': { kind: 'asi', picks: [main, main] },
    '8': { kind: 'asi', picks: [main, main] },
    '12': { kind: 'asi', picks: ['con', 'con'] },
    '16': { kind: 'asi', picks: ['con', 'con'] },
    '19': { kind: 'asi', picks: ['con', 'con'] },
  };
  return newCharacter({
    level: 20,
    baseScores: scores,
    equipment,
    asi,
    classSkills: ['athletics', 'perception'],
    ...over,
  });
}

export function elementiumBuilds(d: GameData): ElementiumBuild[] {
  const out: ElementiumBuild[] = [];
  const mainOf = (el: Element) => d.cls.elementAbility[el] as Ability;

  for (const el of BASE_ELEMENTS)
    for (const sub of d.calling.elements[el]?.subElements ?? []) {
      const imprints = [sub.imprints[0]!.id, ...(MODELED_IMPRINTS[sub.id] ?? [])].filter(
        (id, i, a) => a.indexOf(id) === i && sub.imprints.some((im) => im.id === id),
      );
      for (const imp of imprints) {
        const taken = buildPath({ calling: 'master', elements: [el] });
        out.push({
          id: `master-${el}-${sub.id}-${imp}`,
          label: `Master ${el} / ${sub.name} / ${imp}`,
          group: 'Master',
          character: base(
            d,
            {
              calling: 'master',
              el1: el,
              el2: el,
              mainElement: el,
              taken,
              subElement: sub.id,
              riteSubElement: sub.id,
              imprint: imp,
            },
            mainOf(el),
          ),
        });
      }
    }

  // Weaver: every ORDERED legal pair (12 pairs x 2 orders). The first element is the main element, so the order decides which
  // outer clump the path reaches, the main ability, the Stride and the Weave rule. Pass 0 = the original 12 (BASE_ELEMENTS
  // order, Air second); pass 1 = the same pairs the other way round (Air first for air+fire, air+metal, air+water, air+wood).
  for (const reversed of [false, true])
    for (const x of BASE_ELEMENTS)
      for (const y of BASE_ELEMENTS) {
        if (BASE_ELEMENTS.indexOf(y) <= BASE_ELEMENTS.indexOf(x) || !isWeaverPair(x, y)) continue;
        const [a, b] = reversed ? [y, x] : [x, y];
        const taken = buildPath({ calling: 'weaver', elements: [a, b] });
        out.push({
          id: `weaver-${a}-${b}`,
          label: `Weaver ${a} + ${b}`,
          group: reversed ? 'Weaver (reversed order)' : 'Weaver (original order)',
          character: base(
            d,
            {
              calling: 'weaver',
              el1: a,
              el2: b,
              mainElement: a,
              taken,
              weaverDeepening: [`${a}-off`, `${b}-off`, `${a}-def`],
              weaverBinding: 'harmony',
            },
            mainOf(a),
          ),
        });
      }

  const spirit = (id: string, label: string, sides: Element[], over: Partial<Character>) =>
    out.push({
      id,
      label,
      group: 'Spirit',
      character: base(
        d,
        {
          calling: 'spirit',
          el1: 'light',
          el2: 'dark',
          mainElement: 'light',
          taken: buildPath({ calling: 'spirit', elements: sides }),
          ...over,
        },
        'wis',
      ),
    });
  spirit('spirit-chassis', 'Spirit, chassis only', [], {
    spiritPicks: ['light', 'dark', 'light'],
    spiritTurning: 'twilight',
    spiritMix: 'holy-nova',
    spiritTaste: 'fire',
    spiritTasteSide: 'light',
  });
  spirit('spirit-light', 'Spirit, Light path', ['light'], {
    spiritPicks: ['light', 'light', 'light'],
    spiritTurning: 'dawn',
    spiritMix: 'lotus',
    spiritTaste: 'water',
    spiritTasteSide: 'light',
  });
  spirit('spirit-dark', 'Spirit, Dark path', ['dark'], {
    spiritPicks: ['dark', 'dark', 'dark'],
    spiritTurning: 'dusk',
    spiritMix: 'poison',
    spiritTaste: 'fire',
    spiritTasteSide: 'dark',
  });
  spirit('spirit-both', 'Spirit, Light and Dark paths', ['light', 'dark'], {
    spiritPicks: ['light', 'dark', 'light'],
    spiritTurning: 'twilight',
    spiritMix: 'holy-nova',
    spiritTaste: 'fire',
    spiritTasteSide: 'light',
  });
  void ELEMENTS;
  return out;
}

/** The same character at a lower level: the path prefix that fits the pool; Calling beats follow the level. */
export function atLevel(c: Character, level: number): Character {
  const points = pool({ level, calling: c.calling });
  return { ...c, level, taken: c.taken.slice(0, 1 + points) };
}
