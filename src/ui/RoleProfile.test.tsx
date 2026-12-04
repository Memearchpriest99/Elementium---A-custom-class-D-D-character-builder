// @vitest-environment jsdom
// The role-profile panel: six axes against the baseline, recomputed when the character's taken nodes change.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { newCharacter, type Character } from '../core/character/character';
import { loadGameData } from '../data';
import { AXES6, AXIS6_LABEL, profileOf, type Axis6 } from '../sim/v2/elementium/profile';
import { RoleProfile } from './RoleProfile';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const D = loadGameData();
const base = (taken: string[]): Character =>
  newCharacter({ level: 5, calling: 'master', el1: 'fire', mainElement: 'fire', taken });

const roots: Root[] = [];
afterEach(() => {
  act(() => {
    for (const r of roots.splice(0)) r.unmount();
  });
  document.body.innerHTML = '';
});

function mount(c: Character) {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  const draw = (x: Character, compact = false) =>
    act(() => {
      root.render(createElement(RoleProfile, { c: x, d: D, compact }));
    });
  draw(c);
  return { host, draw };
}

/** The table's Ratio column as text, in axis order (the panel shows two decimals and a ×). */
const ratioCells = (host: HTMLElement) =>
  [...host.querySelectorAll('table.radar-table tbody tr')].map((tr) => tr.children[3]!.textContent);

describe('RoleProfile', () => {
  it('shows the six axes, labelled, with the level in the title', () => {
    const { host } = mount(base([]));
    const labels = [...host.querySelectorAll('text.radar-label')].map(
      (t) => t.querySelector('tspan')?.textContent,
    );
    expect(labels).toEqual(AXES6.map((a) => AXIS6_LABEL[a]));
    expect(host.querySelector('figcaption')?.textContent).toBe('Role profile, level 5');
    expect(host.querySelectorAll('table.radar-table tbody tr')).toHaveLength(6);
  });

  it('its table matches the profile of the character (score, baseline, ratio)', () => {
    const c = base(['start', 'inner-r1-00']);
    const { host } = mount(c);
    const p = profileOf(c, D);
    const rows = [...host.querySelectorAll('table.radar-table tbody tr')];
    AXES6.forEach((a: Axis6, i) => {
      const cells = [...rows[i]!.children].map((td) => td.textContent);
      expect(cells).toEqual([
        AXIS6_LABEL[a],
        p.scores[a].toFixed(1),
        p.baseline[a].toFixed(1),
        `${p.ratios[a].toFixed(2)}×`,
      ]);
    });
  });

  it('recomputes the values when a node is taken, and again when it is given back', () => {
    const start = base(['start']);
    const { host, draw } = mount(start);
    const before = ratioCells(host);
    const takenMore = base(['start', 'inner-r1-00', 'inner-r2-00']);
    draw(takenMore);
    const after = ratioCells(host);
    expect(after).not.toEqual(before);
    const p = profileOf(takenMore, D);
    expect(after).toEqual(AXES6.map((a) => `${p.ratios[a].toFixed(2)}×`));
    draw(start);
    expect(ratioCells(host)).toEqual(before);
  });

  it('compact mode keeps the radar and drops the table and the notes', () => {
    const c = base(['start']);
    const { host, draw } = mount(c);
    expect(host.querySelector('table.radar-table')).not.toBeNull();
    draw(c, true);
    expect(host.querySelector('table.radar-table')).toBeNull();
    expect(host.querySelector('svg.radar-svg')).not.toBeNull();
    expect(host.textContent).not.toContain('Outside the band');
  });
});
