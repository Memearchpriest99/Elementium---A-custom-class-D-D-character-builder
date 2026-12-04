import { z } from 'zod';
import raw from './nodeAxes.json';
import { AXES6 } from '../axes';

/**
 * The six-axis weight table of the 194 tree nodes (`nodeAxes.json`, documented in docs/sim-findings/v2-elementium.md).
 * Browser-safe: plain JSON plus Zod. Expressions use the v2 variables and the `$MACROS` of `macros.ts`.
 *
 * `on` says where the value lands:
 *  - `rider`   a free-lane feature that applies every round (first-bolt-hits riders);
 *  - `blast`, `ward`, `body`  added into that host feature (the Blast Action, the Ward Reaction, Elemental Body);
 *  - `own`     a feature of its own (a diamond or a once-per-rest power): `lane`, `chi`, `uses`, `rounds`;
 *  - `static`  points or flat values with no action (mobility, utility, passive survivability);
 *  - `chassis` realised in the character's numbers (chi pool, AC, hp, speed, bolt attack, crit range, Blast dice, DC), `axes`
 *    names where it shows.
 * `v` holds per-element additions (diamonds); a Weaver reads both of its elements, a Spirit Light and Dark.
 */
const AxisMap = z.partialRecord(z.enum(AXES6), z.string());
export const NodeEntrySchema = z
  .object({
    on: z.enum(['rider', 'blast', 'ward', 'body', 'own', 'static', 'chassis']),
    per: AxisMap.optional(),
    /** the axes this node is expected to move (tested: adding the node raises one of them) */
    axes: z.array(z.enum(AXES6)),
    lane: z.enum(['action', 'bonus', 'reaction', 'free']).optional(),
    chi: z.number().optional(),
    uses: z.enum(['short', 'long']).optional(),
    rounds: z.number().optional(),
    from: z.number().optional(),
    chiDay: z.number().optional(),
    chiDayM: z.number().optional(),
    v: z.record(z.string(), AxisMap).optional(),
    origin: z.boolean().optional(),
    note: z.string().optional(),
  })
  .strict();
export type NodeEntry = z.infer<typeof NodeEntrySchema>;

export const NODE_AXES: Record<string, NodeEntry> = z
  .record(z.string(), NodeEntrySchema)
  .parse(raw);

/** Chi a taken node adds to the day's budget (Chi Flow, Second Wind of Chi, Thrifty Bending, Revitalizing Rest). */
export function chiDayBonus(taken: Iterable<string>, chiMax: number): number {
  let sum = 0;
  for (const id of taken) {
    const e = NODE_AXES[id];
    if (e) sum += (e.chiDay ?? 0) + (e.chiDayM ?? 0) * chiMax;
  }
  return sum;
}
