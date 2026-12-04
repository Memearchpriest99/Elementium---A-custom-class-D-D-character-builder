import { describe, expect, it } from 'vitest';
import { loadGameData } from '../data';
import { FEATURES, MIX_LIST } from './weaverPlays';

/** The sim keeps its own card table (pricing only); names, vessel, payload and role must match the app's JSON. */
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
/** "damage (lingering) and support" -> ["damage", "support"]. The sim may list only the primary role (the first one). */
const roleWords = (s: string) =>
  norm(s)
    .replace(/\([^)]*\)/g, '')
    .split(/,| and |&|\//)
    .map((x) => x.trim())
    .filter(Boolean);

const { weaver } = loadGameData();

describe('sim Weaver cards vs weaverCalling.json', () => {
  it('has the same 24 ids', () => {
    expect(MIX_LIST.map((m) => m.id).sort()).toEqual(weaver.mixes.map((m) => m.id).sort());
    expect(MIX_LIST).toHaveLength(24);
  });

  it.each(weaver.mixes.map((m) => [m.id, m] as const))(
    '%s: name, vessel, payload and role agree',
    (id, json) => {
      const sim = MIX_LIST.find((m) => m.id === id)!;
      expect(sim, `sim has no card ${id}`).toBeDefined();
      expect(sim.name).toBe(json.name);
      expect(sim.vessel).toBe(json.vessel);
      expect(sim.payload).toBe(json.payload);
      const simRoles = roleWords(sim.role);
      const jsonRoles = roleWords(json.role);
      expect(simRoles[0], `primary role: sim "${sim.role}" vs json "${json.role}"`).toBe(
        jsonRoles[0],
      );
      for (const r of simRoles)
        expect(jsonRoles, `sim role "${r}" is not in json "${json.role}"`).toContain(r);
    },
  );

  it('the Deepening features have the same ids, names, elements and roles', () => {
    expect(FEATURES.map((f) => ({ id: f.id, name: f.name, element: f.el, role: f.role }))).toEqual(
      weaver.deepening.features.map((f) => ({
        id: f.id,
        name: f.name,
        element: f.element,
        role: f.role,
      })),
    );
  });
});
