import './Equipment.css';
import { lookup } from '../../../core/character/derived';
import { classProficiencies } from '../../../core/character/proficiencies';
import {
  backgroundItems,
  itemName,
  optionBlocked,
  pickCategory,
  weaponChoices,
} from '../../../core/character/equipment';
import { Field, Select, type P } from '../fields';
import { Help } from '../../Help';

function LockIcon() {
  return (
    <svg
      className="equip-lock"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      aria-hidden="true"
      focusable="false"
    >
      <path fill="currentColor" d="M4 7V5a4 4 0 1 1 8 0v2h1v8H3V7h1zm2 0h4V5a2 2 0 1 0-4 0v2z" />
    </svg>
  );
}

export function Equipment({ c, set, d }: P) {
  const prof = classProficiencies(c, d.cls);
  const bg = lookup.background(d, c.backgroundId);
  return (
    <>
      <div className="text">
        {`Proficient armor: ${prof.armor.join(', ') || 'none'}. Proficient weapons: ${prof.weapons.join(', ')}.`}{' '}
        <Help>Choices you are not proficient in are disabled.</Help>
      </div>
      {d.cls.equipment.map((g, i) => {
        const cat = c.equipment[i] === undefined ? null : pickCategory(g, c.equipment[i]!);
        const picks = cat ? weaponChoices(c, d, cat) : [];
        return (
          <div className="equip-choice" key={i}>
            <Field label={`Choice ${i + 1}: ${g.label}`}>
              <Select<string>
                value={c.equipment[i] === undefined ? '' : String(c.equipment[i])}
                placeholder="Choose…"
                options={g.options.map((o, j) => {
                  const why = optionBlocked(c, d, g, j);
                  return {
                    value: String(j),
                    label: `${itemName(o)}${why ? ` (${why})` : ''}`,
                    disabled: !!why,
                  };
                })}
                onChange={(v) =>
                  set((x) => {
                    const e = x.equipment.slice();
                    e[i] = Number(v);
                    return { ...x, equipment: e };
                  })
                }
              />
            </Field>
            {cat && (
              <Field label={`Which ${cat} weapon?`}>
                <Select<string>
                  value={c.weaponPicks[String(i)] ?? ''}
                  placeholder="Choose a weapon…"
                  options={picks.map((w) => ({
                    value: w.id,
                    label: `${w.name} - ${w.damage}${w.range ? `, range ${w.range}` : ''}${w.source === 'PHB' ? '' : ` (${w.source})`}`,
                  }))}
                  onChange={(v) =>
                    set((x) => ({ ...x, weaponPicks: { ...x.weaponPicks, [String(i)]: v } }))
                  }
                />
              </Field>
            )}
          </div>
        );
      })}
      <section
        className="equip-fixed scroll-frame scroll-frame--wide"
        aria-label="Fixed equipment from your background"
      >
        <h3 className="equip-fixed-title">
          <LockIcon />
          {bg ? `From your background: ${bg.name}` : 'From your background'}
        </h3>
        {bg ? (
          <>
            <ul className="equip-fixed-list">
              {backgroundItems(bg.equipment).map((item, k) => (
                <li key={k}>{item}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="equip-fixed-note">Choose a background to see its fixed equipment.</p>
        )}
      </section>
    </>
  );
}
