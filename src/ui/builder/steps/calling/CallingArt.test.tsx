// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { CALLINGS } from '../../../../core/config';
import { mountNode, unmountAll } from '../../../../testing/fixtures';
import { CallingArt } from './CallingArt';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';

afterEach(unmountAll);

const art = (k: (typeof CALLINGS)[number]) => mountNode(createElement(CallingArt, { calling: k }));

describe('CallingArt', () => {
  it('draws one decorative SVG per Calling, each different', () => {
    const marks = CALLINGS.map((k) => {
      const svg = art(k).querySelector('svg.calling-art')!;
      expect(svg).not.toBeNull();
      expect(svg.getAttribute('data-calling')).toBe(k);
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.querySelectorAll('path,circle,line,polygon').length).toBeGreaterThan(8);
      return svg.innerHTML;
    });
    expect(new Set(marks).size).toBe(CALLINGS.length);
  });

  it('Spirit has many drifting and pulsing light and dark motes, still under reduced motion', () => {
    const svg = art('spirit').querySelector('svg.calling-art')!;
    expect(svg.querySelectorAll('.ca-drift').length).toBeGreaterThanOrEqual(16);
    expect(svg.querySelectorAll('.ca-drift-light').length).toBeGreaterThanOrEqual(6);
    expect(svg.querySelectorAll('.ca-drift-dark').length).toBeGreaterThanOrEqual(6);
    expect(svg.querySelectorAll('.ca-halo').length).toBeGreaterThanOrEqual(1);
    const css = readFileSync('src/ui/builder/steps/Calling.css', 'utf8');
    const reduced = css.slice(css.indexOf('prefers-reduced-motion'));
    expect(reduced).toContain('.ca-drift');
    expect(reduced).toContain('.ca-halo');
  });

  it('uses no external images or fonts', () => {
    for (const k of CALLINGS) {
      const html = art(k).innerHTML;
      expect(html).not.toMatch(/<image|href=|url\(http/);
    }
  });

  it('Weaver is vibrant: many independently animated parts, each styled by the stylesheet', () => {
    const svg = art('weaver').querySelector('svg.calling-art')!;
    const classes = new Set<string>();
    svg.querySelectorAll('[class]').forEach((e) =>
      e
        .getAttribute('class')!
        .split(' ')
        .forEach((c) => classes.add(c)),
    );
    const moving = [...classes].filter((c) => c.startsWith('ca-w-'));
    expect(moving.length).toBeGreaterThanOrEqual(5);
    expect(svg.querySelectorAll('[class*="ca-w-"]').length).toBeGreaterThanOrEqual(20);
    const css = readFileSync('src/ui/builder/steps/Calling.css', 'utf8');
    for (const c of moving) expect(css).toContain('.' + c);
    // reduced motion: every Weaver animation class is switched off in the reduce block, giving a still frame
    const reduce = css.slice(css.indexOf('prefers-reduced-motion'));
    for (const c of moving.filter((m) => !/-(rev|b)$/.test(m))) expect(reduce).toContain('.' + c);
    expect(reduce).toMatch(/animation:\s*none/);
  });
});
