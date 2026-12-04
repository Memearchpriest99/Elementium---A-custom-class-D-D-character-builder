import type { Character } from '../../../core/character/character';
import type { GameData } from '../../../core/character/derived';
import { ABILITIES } from '../../../data/schemas';
import { BuildSchema, type Build } from '../spec';
import { baseFeatures } from './base';
import { KitBuilder, makeCtx } from './kit';
import { masterFeatures } from './master';
import { nodePieces } from './nodes';
import { spiritFeatures } from './spirit';
import { weaverFeatures } from './weaver';

/**
 * Character -> v2 Build (docs/sim-findings/v2-elementium.md). A compiled build is valid for `c.level` only (taken nodes,
 * Calling choices and ability scores are those of the character); evaluate it at that level.
 * Pure TypeScript over the Zod `Character` and `GameData`, no Node built-ins: the app calls it on every tree click.
 */
export function compileCharacter(c: Character, d: GameData): Build {
  const x = makeCtx(c, d);
  const kb = new KitBuilder(x);
  const { pieces, extras } = nodePieces(x);
  // the Master Calling adds its Body lines to extras.body, so it runs before the base features read them
  if (c.calling === 'master') masterFeatures(kb, extras);
  baseFeatures(kb, extras);
  for (const p of pieces) kb.add(p);
  if (c.calling === 'weaver') weaverFeatures(kb, extras);
  else if (c.calling === 'spirit') spiritFeatures(kb, extras);

  const die = 8;
  const con = x.der.mods.con;
  const baseHp = die + con + (c.level - 1) * (Math.floor(die / 2) + 1 + con);
  const fxAtk = x.boltAtk - x.prof - x.mod;
  return BuildSchema.parse({
    id: `elementium-${c.calling}-${c.el1}${c.calling === 'weaver' ? `-${c.el2}` : ''}-l${c.level}`,
    class: 'Elementium',
    subclass: c.calling,
    source: 'Elementium',
    note: `compiled from a character: ${c.taken.length - 1} tree nodes, level ${c.level}`,
    chassis: {
      hitDie: die,
      mainAbility: x.main,
      ac: x.der.ac,
      saves: ABILITIES.filter((a) => x.der.saves[a].prof),
      speed: x.der.speed,
      attacks: x.uses,
      weapon: { die: 4.5, flat: -x.mod, atk: fxAtk, critMin: x.critMin },
      hpPerLevel: (x.der.hp - baseHp) / c.level,
      mod: x.mod,
      conMod: con,
      castMod: x.mod + x.dcBonus,
    },
    resources: { pools: [...kb.pools.values()] },
    features: kb.features,
  });
}
