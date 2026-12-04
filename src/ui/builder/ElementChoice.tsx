import { useId, type CSSProperties } from 'react';
import { type Element } from '../../core/config';
import { ELEMENT_COLOR, ElementIcon } from '../ElementIcon';

export interface ElementOption {
  value: Element;
  /** Extra text after the element's name, e.g. the ability it keys ("CON"). */
  note?: string;
  disabled?: boolean;
}

/**
 * An element picker as a row of colour-coded icon buttons (a radio group). `none` adds a first button that clears the
 * choice (for optional picks). A disabled element stays listed, so the player sees why it cannot be picked.
 */
export function ElementChoice({
  label,
  value,
  options,
  onChange,
  none,
}: {
  label: string;
  value: Element | '';
  options: ElementOption[];
  onChange: (v: Element | '') => void;
  none?: string;
}) {
  const id = useId();
  return (
    <div className="field el-choice">
      <span id={id}>{label}</span>
      <div role="radiogroup" aria-labelledby={id} className="el-choice-row">
        {none !== undefined && (
          <button
            type="button"
            role="radio"
            aria-checked={value === ''}
            data-value=""
            className="el-choice-btn"
            onClick={() => onChange('')}
          >
            {none}
          </button>
        )}
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            data-value={o.value}
            disabled={o.disabled}
            className="el-choice-btn"
            style={{ '--el': ELEMENT_COLOR[o.value] } as CSSProperties}
            onClick={() => onChange(o.value)}
          >
            <ElementIcon element={o.value} size={18} label />
            {o.note && <small>{o.note}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
