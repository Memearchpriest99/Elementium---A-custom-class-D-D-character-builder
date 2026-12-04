import type { Character } from '../../core/character/character';
import type { Update } from './PlayScreen';

/** Free text the player keeps: appearance, notes and the wide backstory box. Each keystroke autosaves through the store. */
export function PlayNotes({ c, update }: { c: Character; update: Update }) {
  return (
    <div className="play-grid">
      <label className="scroll-frame play-card play-text scroll-frame--wide">
        <h2>Appearance</h2>
        <textarea
          rows={6}
          value={c.appearance}
          placeholder="Height, build, clothes, distinguishing marks…"
          onChange={(e) => update((ch) => ({ ...ch, appearance: e.target.value }))}
        />
      </label>
      <label className="scroll-frame play-card play-text scroll-frame--wide">
        <h2>Notes</h2>
        <textarea
          rows={6}
          value={c.notes}
          placeholder="Contacts, debts, goals, session notes…"
          onChange={(e) => update((ch) => ({ ...ch, notes: e.target.value }))}
        />
      </label>
      <label className="scroll-frame play-card play-text play-wide scroll-frame--wide">
        <h2>Backstory</h2>
        <textarea
          rows={8}
          value={c.backstory}
          placeholder="Where you come from, what shaped you, what you want…"
          onChange={(e) => update((ch) => ({ ...ch, backstory: e.target.value }))}
        />
      </label>
    </div>
  );
}
