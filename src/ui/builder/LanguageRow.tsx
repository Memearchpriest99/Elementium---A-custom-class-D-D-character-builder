import { lookup } from '../../core/character/derived';
import { withSlots } from '../../core/character/feats';
import { languageName, languageSlots, type LanguageSlot } from '../../core/character/languages';
import { Dropdown } from '../Dropdown';
import { Field, type P } from './fields';

/**
 * The languages one source gives, side by side on a single row: the fixed ones as locked, greyed dropdowns, then a
 * dropdown for each choice. Picks are the shared `Character.languages`, index-aligned with `languageSlots`
 * (race slots first), so the Proficiencies step and the sheet read the same data.
 */
export function LanguageRow({
  c,
  set,
  d,
  source,
  showFixed = true,
}: Omit<P, 'sources'> & { source: LanguageSlot['source']; showFixed?: boolean }) {
  const race = lookup.race(d, c.raceId),
    bg = lookup.background(d, c.backgroundId);
  const fixed = showFixed ? ((source === 'race' ? race : bg)?.languages.fixed ?? []) : [];
  const allFixed = [...(race?.languages.fixed ?? []), ...(bg?.languages.fixed ?? [])];
  const mine = languageSlots(race, bg)
    .map((s, i) => ({ s, i }))
    .filter((x) => x.s.source === source);
  return (
    <div className="language-row">
      {fixed.map((l) => (
        <Field key={l} label="Known">
          <Dropdown
            value={l}
            locked
            options={[{ value: l, label: languageName(l) }]}
            onChange={() => {}}
          />
        </Field>
      ))}
      {mine.map(({ s, i }) => {
        const taken = new Set([...allFixed, ...c.languages.filter((_, j) => j !== i)]);
        return (
          <Field key={i} label={`Choose: ${s.label}`}>
            <Dropdown
              value={c.languages[i] ?? ''}
              placeholder="Choose a language…"
              options={s.from.map((l) => ({
                value: l,
                label: languageName(l),
                disabled: taken.has(l),
              }))}
              onChange={(v) => set((x) => ({ ...x, languages: withSlots(x.languages, i, [v]) }))}
            />
          </Field>
        );
      })}
    </div>
  );
}
