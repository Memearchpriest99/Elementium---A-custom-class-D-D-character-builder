import { type ReactNode } from 'react';
import type { Character } from '../../core/character/character';
import { type GameData } from '../../core/character/derived';
import { asiAbilityFull, withSlots } from '../../core/character/feats';
import { type Scores } from '../../core/character/pointBuy';
import { ABILITY_NAME, SKILLS, SKILL_BY_ID } from '../../core/character/skills';
import { type Ability } from '../../data/schemas';
import { Dropdown } from '../Dropdown';
import { Keywords } from '../keywords';

export const A = (a: Ability) => a.toUpperCase();

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Select<T extends string>({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: T | '';
  onChange: (v: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  placeholder?: string;
}) {
  return (
    <Dropdown<T> value={value} onChange={onChange} options={options} placeholder={placeholder} />
  );
}
export const Text = ({ children }: { children: string }) => (
  <p className="text">
    <Keywords text={children} />
  </p>
);

/** `count` ability pickers drawn from `from` (used for racial, feat and ASI choices). */
export function AbilityPicks({
  from,
  picks,
  count,
  onChange,
  before,
}: {
  from: Ability[];
  picks: (Ability | null)[];
  count: number;
  /** picks by slot; a slot not picked yet is null (never a gap, which a save cannot store) */
  onChange: (p: (Ability | null)[]) => void;
  before?: Scores;
}) {
  return (
    <div className="row">
      {Array.from({ length: count }, (_, i) => (
        <Select<Ability>
          key={i}
          value={picks[i] ?? ''}
          placeholder="Ability…"
          options={from.map((a) => ({
            value: a,
            label: ABILITY_NAME[a],
            disabled: !!before && asiAbilityFull(before, picks, i, a),
          }))}
          onChange={(v) => onChange(withSlots(picks, i, [v]))}
        />
      ))}
    </div>
  );
}

export const inSources = (src: string, sources: string[] | null) =>
  !sources || sources.includes(src);

export type P = {
  c: Character;
  set: (fn: (c: Character) => Character) => void;
  d: GameData;
  sources: string[] | null;
};

/** One scroll dropdown per pick, side by side on a row (replaces tickboxes). The value stays a plain skill-id list. */
export function SkillDropdowns({
  count,
  from,
  value,
  blocked,
  onChange,
}: {
  count: number;
  from: string[] | null;
  value: string[];
  blocked: string[];
  onChange: (v: string[]) => void;
}) {
  const ids = from ?? SKILLS.map((s) => s.id);
  const label = (id: string) => {
    const s = SKILL_BY_ID.get(id);
    return s ? `${s.name} (${A(s.ability)})` : id;
  };
  return (
    <div className="skill-dropdowns">
      {Array.from({ length: count }, (_, i) => (
        <Dropdown<string>
          key={i}
          ariaLabel={`Skill ${i + 1} of ${count}`}
          placeholder="Choose a skill"
          value={value[i] ?? ''}
          options={ids.map((id) => ({
            value: id,
            label: label(id),
            disabled: id !== value[i] && (value.includes(id) || blocked.includes(id)),
          }))}
          onChange={(v) => {
            const next = value.filter((_, j) => j !== i);
            if (v) next.splice(Math.min(i, next.length), 0, v);
            onChange(next);
          }}
        />
      ))}
    </div>
  );
}

export function SkillPicker({
  count,
  from,
  value,
  blocked,
  onChange,
}: {
  count: number;
  from: string[] | null;
  value: string[];
  blocked: string[];
  onChange: (v: string[]) => void;
}) {
  const options = from ?? SKILLS.map((s) => s.id);
  return (
    <div className="chips">
      {options.map((id) => {
        const on = value.includes(id),
          off = !on && (value.length >= count || blocked.includes(id));
        return (
          <label key={id} className={`chip ${off ? 'off' : ''}`}>
            <input
              type="checkbox"
              checked={on}
              disabled={off}
              onChange={() => onChange(on ? value.filter((v) => v !== id) : [...value, id])}
            />
            {SKILL_BY_ID.get(id)?.name ?? id}
            {SKILL_BY_ID.get(id) ? ` (${A(SKILL_BY_ID.get(id)!.ability)})` : ''}
          </label>
        );
      })}
    </div>
  );
}
