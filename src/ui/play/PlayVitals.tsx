import { useState } from 'react';
import type { Character } from '../../core/character/character';
import type { Derived } from '../../core/character/derived';
import { fmtMod } from '../../core/character/pointBuy';
import { currentOf, damage, heal, setCurrent, setTemp } from './hp';
import { Stat } from './PlayParts';
import type { Update } from './PlayScreen';
import { useScreenGlow } from './ScreenGlow';

/** Armor class, speed and the hit point tracker. Edits go through `update` (autosaved). */
export function PlayVitals({ c, x, update }: { c: Character; x: Derived; update: Update }) {
  const [amount, setAmount] = useState(1);
  const [draft, setDraft] = useState<string | null>(null);
  const { flash, glow } = useScreenGlow();
  const n = Number.isFinite(amount) && amount > 0 ? Math.floor(amount) : 1;
  const current = currentOf({ max: x.hp, currentHp: c.currentHp, tempHp: c.tempHp });

  // the hit point actions read the latest character inside the update, so quick clicks never lose a step
  const hpOf = (ch: Character) => ({ max: x.hp, currentHp: ch.currentHp, tempHp: ch.tempHp });

  // typed current HP: commits on Enter or blur; a lower value plays the damage glow, a higher one the heal glow
  const commitCurrent = () => {
    if (draft === null) return;
    const typed = draft.trim() === '' ? current : Number(draft);
    setDraft(null);
    const next = currentOf({ ...hpOf(c), ...setCurrent(hpOf(c), typed) });
    if (next === current) return;
    update((ch) => ({ ...ch, ...setCurrent(hpOf(ch), typed) }));
    flash(next < current ? 'damage' : 'heal');
  };

  return (
    <section className="play-vitals" aria-label="Vitals">
      {glow}
      <Stat label="Armor class" value={x.ac} />
      <Stat label="Speed" value={`${x.speed} ft`} />
      <Stat label="Initiative" value={fmtMod(x.initiative)} />
      <Stat label="Proficiency" value={`+${x.prof}`} />
      <div className="scroll-frame play-hp">
        <span className="play-stat-label">Hit points</span>
        <p className="play-hp-now">
          <input
            className="play-hp-input"
            type="number"
            min={0}
            max={x.hp}
            aria-label="Current HP"
            value={draft ?? current}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitCurrent}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />{' '}
          / {x.hp}
          {c.tempHp > 0 && <span className="play-temp"> · {c.tempHp} temp</span>}
        </p>
        <div className="play-hp-row">
          <label className="play-amount">
            <span>Amount</span>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              update((ch) => ({ ...ch, ...damage(hpOf(ch), n) }));
              flash('damage');
            }}
          >
            Damage
          </button>
          <button
            type="button"
            onClick={() => {
              update((ch) => ({ ...ch, ...heal(hpOf(ch), n) }));
              flash('heal');
            }}
          >
            Heal
          </button>
        </div>
        <div className="play-hp-row">
          <span className="play-stat-label">Temp HP</span>
          <button
            type="button"
            aria-label="Temp HP minus one"
            onClick={() => update((ch) => ({ ...ch, tempHp: setTemp(ch.tempHp - 1) }))}
          >
            −1
          </button>
          <b>{c.tempHp}</b>
          <button
            type="button"
            aria-label="Temp HP plus one"
            onClick={() => update((ch) => ({ ...ch, tempHp: setTemp(ch.tempHp + 1) }))}
          >
            +1
          </button>
        </div>
      </div>
    </section>
  );
}
