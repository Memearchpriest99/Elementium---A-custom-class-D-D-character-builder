import type { ReactNode } from 'react';
import { EL_NAME, type Element } from '../core/config';

export type ElementId = Element;

/**
 * Element colours. Same values as the TINTS map in TreeSvg.tsx (not exported there); keep the two in step.
 * Each element also has its own glyph shape, so colour is never the only cue (colour-blind friendly).
 */
export const ELEMENT_COLOR: Record<ElementId, string> = {
  fire: '#ff9b6b',
  wood: '#94d97c',
  earth: '#d9b47c',
  metal: '#cdd6e3',
  water: '#74c6ff',
  air: '#b9f2e7',
  light: '#ffe7a1',
  dark: '#b9a0ff',
};

export const ELEMENT_NAME: Record<ElementId, string> = EL_NAME;

type Glyph = (color: string) => ReactNode;

const stroke = (color: string) => ({
  fill: 'none',
  stroke: color,
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

/** One distinct shape per element, drawn on a 24 x 24 grid. */
const GLYPHS: Record<ElementId, Glyph> = {
  // flame: a body with a flickering tip
  fire: (c) => (
    <path
      d="M12 2 C13 6 18.5 8.5 18.5 14.5 A6.5 6.5 0 0 1 5.5 14.5 C5.5 10.5 8 9 9 5.5 C10.5 7.5 11 9 11 9 C11.3 6.5 11.7 4 12 2 Z"
      fill={c}
    />
  ),
  // leaf with a stem
  wood: (c) => (
    <g>
      <path d="M4.5 19.5 C4.5 9.5 10.5 5 20 4 C20 13.5 15 19.5 4.5 19.5 Z" fill={c} />
      <path d="M4.5 19.5 L13 11" {...stroke(c)} />
    </g>
  ),
  // mountain peaks
  earth: (c) => <path d="M2 20.5 L9 7.5 L13 14 L15.8 9.5 L22 20.5 Z" fill={c} />,
  // hexagonal coin
  metal: (c) => (
    <path d="M12 2.5 L20.2 7.25 L20.2 16.75 L12 21.5 L3.8 16.75 L3.8 7.25 Z" fill={c} />
  ),
  // two rolling waves
  water: (c) => (
    <g>
      <path d="M2.5 9 Q5.5 5.5 8.5 9 T14.5 9 T20.5 9 T22.5 9" {...stroke(c)} />
      <path d="M2.5 16 Q5.5 12.5 8.5 16 T14.5 16 T20.5 16 T22.5 16" {...stroke(c)} />
    </g>
  ),
  // swirl of wind
  air: (c) => (
    <g>
      <path d="M2.5 9 H14 A3 3 0 1 0 11 6" {...stroke(c)} />
      <path d="M2.5 15 H18 A3 3 0 1 1 15 18" {...stroke(c)} />
    </g>
  ),
  // sun: disc with rays
  light: (c) => (
    <g>
      <circle cx="12" cy="12" r="4.8" fill={c} />
      <path
        d="M12 2 V4.5 M12 19.5 V22 M2 12 H4.5 M19.5 12 H22 M4.9 4.9 L6.6 6.6 M17.4 17.4 L19.1 19.1 M4.9 19.1 L6.6 17.4 M17.4 6.6 L19.1 4.9"
        {...stroke(c)}
      />
    </g>
  ),
  // crescent moon
  dark: (c) => <path d="M15.5 2.8 A9.5 9.5 0 1 0 21.2 16.5 A7.5 7.5 0 1 1 15.5 2.8 Z" fill={c} />,
};

export interface ElementIconProps {
  element: ElementId;
  /** Width and height in px. */
  size?: number;
  /** Show the element name next to the icon. */
  label?: boolean;
  className?: string;
}

export function ElementIcon({ element, size = 18, label = false, className }: ElementIconProps) {
  const color = ELEMENT_COLOR[element];
  const name = ELEMENT_NAME[element];
  const classes = ['element-icon', className].filter(Boolean).join(' ');
  return (
    <span className={classes} style={{ color }}>
      <svg
        className="element-icon-svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        role="img"
        aria-label={name}
        aria-hidden={label ? true : undefined}
        data-element={element}
      >
        <title>{name}</title>
        {GLYPHS[element](color)}
      </svg>
      {label && <span className="element-icon-label">{name}</span>}
    </span>
  );
}
