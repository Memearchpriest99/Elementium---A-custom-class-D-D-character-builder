import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Radar } from './Radar';

const axes = [
  { id: 'a', label: 'Damage', ratio: 1.0 },
  { id: 'b', label: 'Survivability', ratio: 0.5 },
  { id: 'c', label: 'Support', ratio: 1.5 },
  { id: 'd', label: 'Control', ratio: 0.9 },
  { id: 'e', label: 'Mobility', ratio: 1.2 },
  { id: 'f', label: 'Utility', ratio: 9 },
];

describe('Radar', () => {
  const html = renderToStaticMarkup(<Radar axes={axes} title="Role profile" />);
  it('labels every axis with its ratio and an accessible summary', () => {
    for (const a of axes) expect(html).toContain(a.label);
    expect(html).toContain('1.50×');
    expect(html).toContain('role="img"');
    expect(html).toContain('Band 0.8 to 1.2 of the baseline');
  });
  it('marks low and high values beyond colour (hollow dot, halo) and keeps the shape in range', () => {
    expect(html).toContain('radar-dot low');
    expect(html).toContain('radar-dot high');
    expect(html).toContain('radar-halo');
    expect(html).toContain('radar-dot ok');
    expect(html).not.toContain('NaN');
  });
});
