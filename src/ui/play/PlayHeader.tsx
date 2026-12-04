import { useRef } from 'react';
import { affinityLine, type Character } from '../../core/character/character';
import { implementationFor } from '../../core/character/calling';
import { lookup, type GameData } from '../../core/character/derived';
import { ElementIcon } from '../ElementIcon';
import { useStore } from '../../state/store';
import { readPortrait } from './portrait';
import { GeneratePortraitButton } from './GeneratePortraitButton';
import type { Update } from './PlayScreen';

/** Portrait, name, level, race, Calling and element icons. */
export function PlayHeader({ c, d, update }: { c: Character; d: GameData; update: Update }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const notify = useStore((s) => s.notify);
  const race = lookup.race(d, c.raceId);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = await readPortrait(file);
      update((ch) => ({ ...ch, portrait: data }));
    } catch {
      notify('That file could not be read as an image');
    }
  };

  return (
    <header className="play-header">
      <div className="play-portrait">
        {c.portrait ? (
          <img src={c.portrait} alt={c.name ? `Portrait of ${c.name}` : 'Character portrait'} />
        ) : (
          <span className="play-portrait-empty">No portrait</span>
        )}
        <div className="play-portrait-actions">
          <button type="button" onClick={() => fileRef.current?.click()}>
            {c.portrait ? 'Change' : 'Add portrait'}
          </button>
          {c.portrait && (
            <button type="button" onClick={() => update((ch) => ({ ...ch, portrait: '' }))}>
              Remove
            </button>
          )}
          <GeneratePortraitButton c={c} />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      </div>
      <div className="play-identity">
        <input
          className="play-name"
          aria-label="Character name"
          placeholder="Character name"
          value={c.name}
          onChange={(e) => update((ch) => ({ ...ch, name: e.target.value }))}
        />
        <p className="play-identity-line">
          Level {c.level} · {race?.name ?? 'No race chosen'} · {affinityLine(c)}
        </p>
        <p className="play-elements">
          {implementationFor(c.calling)
            .primaryElements(c)
            .map((e) => (
              <ElementIcon key={e} element={e} size={18} label />
            ))}
        </p>
      </div>
    </header>
  );
}
