import type { Axis6 } from '../axes';
import type { Ctx, Piece } from './kit';
import { NODE_AXES, type NodeEntry } from './nodeTable';

export type Host = 'blast' | 'ward' | 'body';
export type Extras = Record<Host, Partial<Record<Axis6, string[]>>>;

export interface NodeOut {
  pieces: Piece[];
  extras: Extras;
}

const join = (a?: string, b?: string) => (a && b ? `(${a}) + (${b})` : (a ?? b));

/** `base` with the per-axis additions of `variant` (diamond element text). */
function merged(e: NodeEntry, variant?: Record<string, string>): Partial<Record<Axis6, string>> {
  const out: Partial<Record<Axis6, string>> = { ...e.per };
  for (const [a, x] of Object.entries(variant ?? {}) as [Axis6, string][])
    out[a] = join(out[a], x)!;
  return out;
}

/** Turns the taken tree nodes of a character into pieces and host additions. Names come from the node data. */
export function nodePieces(x: Ctx): NodeOut {
  const extras: Extras = { blast: {}, ward: {}, body: {} };
  const pieces: Piece[] = [];
  for (const id of x.taken) {
    const e = NODE_AXES[id];
    if (!e || e.on === 'chassis' || e.origin) continue;
    const name = x.d.abilities[id]?.name ?? id;
    const source = `${name} (${id})`;
    const from = e.from;
    const els = e.v ? x.els.filter((el) => e.v![el]) : [];
    const variants: (Record<string, string> | undefined)[] = e.v
      ? els.length > 0
        ? els.map((el) => e.v![el])
        : [undefined]
      : [undefined];
    if (e.on === 'blast' || e.on === 'ward' || e.on === 'body') {
      for (const a of Object.keys(e.per ?? {}) as Axis6[])
        (extras[e.on][a] ??= []).push(e.per![a]!);
      continue;
    }
    const mk = (per: Partial<Record<Axis6, string>>, label: string): Piece => ({
      name: label,
      ...(from !== undefined ? { from } : {}),
      lane: e.on === 'own' ? (e.lane ?? 'free') : 'free',
      ...(e.chi ? { chi: e.chi } : {}),
      ...(e.uses ? { uses: { per: e.uses } } : {}),
      ...(e.rounds ? { rounds: e.rounds } : {}),
      per,
      source,
    });
    if (e.on === 'static' && variants.length > 1) {
      // a choice at each use: the best variant, not the sum
      const per: Partial<Record<Axis6, string>> = {};
      const parts = variants.map((v) => merged(e, v));
      for (const a of new Set(parts.flatMap((p) => Object.keys(p) as Axis6[])))
        per[a] = `max(${parts.map((p) => p[a] ?? '0').join(', ')})`;
      pieces.push(mk(per, name));
    } else
      variants.forEach((v, i) =>
        pieces.push(mk(merged(e, v), variants.length > 1 ? `${name} (${els[i]})` : name)),
      );
  }
  return { pieces, extras };
}
