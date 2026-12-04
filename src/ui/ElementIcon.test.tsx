// Element icons: all 8 elements render, each with its own label, colour and shape, and the label prop shows the name.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ELEMENTS } from '../core/config';
import { ELEMENT_COLOR, ELEMENT_NAME, ElementIcon } from './ElementIcon';

const colorOf = (html: string) =>
  /<span class="element-icon[^"]*" style="color:(#[0-9a-f]{6})"/i.exec(html)?.[1];
const pathsOf = (html: string) =>
  [...html.matchAll(/<(path|circle)[^>]*>/g)].map((m) => m[0]).join('');

describe('ElementIcon', () => {
  it('covers all eight elements with a fixed colour and name each', () => {
    expect(Object.keys(ELEMENT_COLOR).sort()).toEqual([...ELEMENTS].sort());
    expect(new Set(Object.values(ELEMENT_COLOR)).size).toBe(8);
    expect(new Set(Object.values(ELEMENT_NAME)).size).toBe(8);
  });

  it('renders each element with a distinct aria-label, title and colour', () => {
    const htmls = ELEMENTS.map((el) => renderToStaticMarkup(<ElementIcon element={el} />));
    const labels = htmls.map((h) => /aria-label="([^"]+)"/.exec(h)?.[1]);
    expect(labels).toEqual(ELEMENTS.map((el) => ELEMENT_NAME[el]));
    expect(new Set(labels).size).toBe(8);
    ELEMENTS.forEach((el, i) => {
      const h = htmls[i]!;
      expect(h).toContain(`<title>${ELEMENT_NAME[el]}</title>`);
      expect(h).toContain('role="img"');
      expect(colorOf(h)).toBe(ELEMENT_COLOR[el]);
    });
    expect(new Set(htmls.map(colorOf)).size).toBe(8);
  });

  it('draws a different glyph for each element (colour-blind friendly)', () => {
    const shapes = ELEMENTS.map((el) =>
      pathsOf(renderToStaticMarkup(<ElementIcon element={el} />)),
    );
    expect(new Set(shapes).size).toBe(8);
  });

  it('shows the element name only with the label prop', () => {
    expect(renderToStaticMarkup(<ElementIcon element="fire" />)).not.toContain(
      'element-icon-label',
    );
    const labelled = renderToStaticMarkup(<ElementIcon element="water" label />);
    expect(labelled).toContain('<span class="element-icon-label">Water</span>');
    expect(labelled).toContain('aria-hidden="true"');
  });

  it('honours size and className', () => {
    const html = renderToStaticMarkup(<ElementIcon element="air" size={32} className="x" />);
    expect(html).toContain('width="32"');
    expect(html).toContain('height="32"');
    expect(html).toContain('class="element-icon x"');
  });
});
