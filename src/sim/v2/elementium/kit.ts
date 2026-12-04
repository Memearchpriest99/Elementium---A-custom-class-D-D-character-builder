import type { Character } from '../../../core/character/character';
import { computeDerived, type Derived, type GameData } from '../../../core/character/derived';
import type { Element } from '../../../core/config';
import type { Axis6 } from '../axes';
import { expand, macrosFor } from './macros';
import { type Feature, type Pool } from '../spec';
import { chiDayBonus } from './nodeTable';
import { matchShare } from './types';

/** Share of the day's chi the axis being measured may spend (the v2 convention for slots: 0.75, survivability 0.25 -> 0.5 for the 1-chi Ward). */
export const CHI_SHARE: Record<Axis6, number> = {
  damage: 0.75,
  support: 0.75,
  control: 0.75,
  survivability: 0.5,
  mobility: 1,
  utility: 1,
};
const ENGINE: Axis6[] = ['damage', 'survivability', 'support', 'control'];

/** Everything the compiler reads off a character, computed once. */
export interface Ctx {
  c: Character;
  d: GameData;
  der: Derived;
  level: number;
  prof: number;
  mod: number;
  main: string;
  /** elements whose diamonds / mastery apply: [el1] (Master), [el1, el2] (Weaver), [light, dark] (Spirit) */
  els: Element[];
  taken: Set<string>;
  has: (id: string) => boolean;
  /** max chi (level + prof + tree) and the day's budget (max plus the once-a-day short-rest top-up to half) */
  chiMax: number;
  chiDay: number;
  boltAtk: number;
  critMin: number;
  dcBonus: number;
  /** bolts per Action */
  uses: number;
  macros: Record<string, string>;
}

export function makeCtx(c: Character, d: GameData): Ctx {
  const der = computeDerived(c, d);
  const taken = new Set(c.taken);
  const has = (id: string) => taken.has(id);
  const fxChi = der.chi.max - c.level - der.prof;
  const critMin = has('outer-fire-damage-a') ? 19 : 20;
  const mod = der.mods[der.mainAbility];
  const els: Element[] =
    c.calling === 'spirit' ? ['light', 'dark'] : c.calling === 'weaver' ? [c.el1, c.el2] : [c.el1];
  const chiMax = der.prof + c.level + fxChi;
  return {
    c,
    d,
    der,
    level: c.level,
    prof: der.prof,
    mod,
    main: der.mainAbility,
    els,
    taken,
    has,
    chiMax,
    chiDay: chiMax + Math.ceil(chiMax / 2) + chiDayBonus(taken, chiMax),
    boltAtk: der.boltAttack,
    critMin,
    dcBonus: has('inner-r2-06') ? 1 : 0,
    uses: der.boltsPerAction,
    macros: macrosFor({ boltAtk: der.boltAttack, critMin, match: matchShare(d, els) }),
  };
}

export interface Piece {
  name: string;
  from?: number;
  until?: number;
  lane?: Feature['lane'];
  /** chi per use (ignored when `uses` limits the piece) */
  chi?: number;
  /** the first use each combat costs no chi (Master Signatures) */
  freeFirst?: boolean;
  /** limited uses: per fight, short rest or long rest */
  uses?: {
    per: 'fight' | 'short' | 'long';
    n?: number;
    /** pieces with the same key share one pool */ key?: string;
  };
  /** pieces of one `uses` pool with the same `play` are one use that serves their axes at once (the engine splits a shared pool otherwise) */
  play?: string;
  rounds?: number;
  conc?: boolean;
  laneRounds?: number;
  maxPerFight?: number;
  /** expressions per axis (macros allowed). Engine axes are split into one Feature each so each draws on its own chi share. */
  per: Partial<Record<Axis6, string>>;
  /** proportional mitigation (a share of all incoming damage removed, `Feature.cut`), played with the survivability pool share */
  cut?: string;
  source?: string;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Collects pools and features while a character is compiled. */
export class KitBuilder {
  readonly features: Feature[] = [];
  readonly pools = new Map<string, Pool>();
  constructor(readonly x: Ctx) {}

  ex(src: string): string {
    return expand(src, this.x.macros);
  }

  private pool(id: string, per: Pool['per'], n: string): string {
    if (!this.pools.has(id)) this.pools.set(id, { id, per, n, from: 1 });
    return id;
  }
  private chiPool(axis: Axis6): string {
    return this.pool(`chi-${axis}`, 'long', `${(this.x.chiDay * CHI_SHARE[axis]).toFixed(3)}`);
  }

  add(p: Piece): void {
    const base = {
      from: p.from ?? 1,
      ...(p.until !== undefined ? { until: p.until } : {}),
    };
    const source = p.source ?? p.name;
    if (p.cut)
      this.features.push({
        name: `${p.name} (cut)`,
        ...base,
        lane: 'free',
        rounds: 1,
        cut: this.ex(p.cut),
        per: {},
        source,
      });
    for (const [axis, raw] of Object.entries(p.per) as [Axis6, string][]) {
      let expr = this.ex(raw);
      if (!ENGINE.includes(axis)) {
        // a limited use of a mobility or utility line counts for the share of the day's six fights it is available in: a use per short
        // rest (three windows a day) is every other fight, a use per long rest one fight in six
        if (p.uses && p.uses.per !== 'fight') {
          const share = (p.uses.n ?? 1) * (p.uses.per === 'short' ? 0.5 : 1 / 6);
          expr = `(${expr}) * ${share.toFixed(4)}`;
        }
        this.features.push({
          name: p.name,
          ...base,
          lane: 'free',
          rounds: 1,
          per: { [axis]: expr },
          source,
        });
        continue;
      }
      const rounds = p.rounds ?? 1;
      const f: Feature = {
        name: p.name,
        ...base,
        lane: p.lane ?? 'free',
        rounds,
        // nothing in the class is concentration: a lasting effect locks itself by name only ("you can have only one at a time")
        ...(p.conc ? { conc: true } : {}),
        ...(p.laneRounds !== undefined ? { laneRounds: p.laneRounds } : {}),
        ...(p.maxPerFight !== undefined ? { maxPerFight: p.maxPerFight } : {}),
        ...(p.play !== undefined ? { play: p.play } : {}),
        per: { [axis]: expr },
        source,
      };
      if (p.uses) {
        const per = p.uses.per === 'fight' ? 'encounter' : p.uses.per;
        f.pool = this.pool(`u-${slug(p.uses.key ?? p.name)}`, per, String(p.uses.n ?? 1));
        this.features.push(f);
      } else if (p.chi && p.chi > 0) {
        if (p.freeFirst)
          this.features.push({
            ...f,
            // same name as the paid cast: a lasting effect locks by name (one beast, one swarm, one cry at a time)
            pool: this.pool(`ff-${slug(p.name)}`, 'encounter', '1'),
          });
        this.features.push({ ...f, pool: this.chiPool(axis), cost: p.chi });
      } else this.features.push(f);
    }
  }
}
