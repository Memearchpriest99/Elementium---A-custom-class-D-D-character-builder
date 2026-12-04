import { useState } from 'react';
import { useStore } from '../state/store';
import { isPristine } from './builder/loadFile';
import { leaveThen } from './BurgerMenu';
import { loadCharacterFile } from './fileActions';
import { quitApp } from '../platform/files';

/** The opening screen: continue the autosaved character, start a new one, load one, or exit. */
export function MainMenu() {
  const message = useStore((s) => s.message);
  const notify = useStore((s) => s.notify);
  const reset = useStore((s) => s.reset);
  const setScreen = useStore((s) => s.setScreen);
  const resume = useStore((s) => s.resume);
  const character = useStore((s) => s.character);
  // the autosave restores the last character; offer it back rather than dropping it silently on New
  const canContinue = !isPristine(character);
  // only one button glows: the hovered one, else the default (Continue with a saved character, otherwise New)
  const [hovered, setHovered] = useState<string | null>(null);
  const glowing = hovered ?? (canContinue ? 'continue' : 'new');
  const hover = (id: string) => ({
    className: `menu-big${glowing === id ? ' glow' : ''}`,
    onMouseEnter: () => setHovered(id),
    onMouseLeave: () => setHovered(null),
    onFocus: () => setHovered(id),
    onBlur: () => setHovered(null),
  });

  return (
    <div className="main-menu">
      <h1 className="main-menu-title">Elementium</h1>
      <p className="main-menu-sub">A Wu Xing calling for the table</p>
      <div className="main-menu-actions">
        {canContinue && (
          <button type="button" {...hover('continue')} onClick={resume}>
            Continue {character.name.trim() || 'character'}
          </button>
        )}
        <button
          type="button"
          {...hover('new')}
          onClick={() => {
            const start = () => {
              reset();
              setScreen('build');
            };
            // New replaces the autosaved character, so it always asks while there is one to lose
            leaveThen(start, canContinue);
          }}
        >
          New character
        </button>
        <button
          type="button"
          {...hover('load')}
          onClick={() =>
            leaveThen(async () => {
              if (await loadCharacterFile()) resume();
            })
          }
        >
          Load character
        </button>
        <button type="button" className="menu-small" onClick={() => leaveThen(() => quitApp())}>
          Exit app
        </button>
      </div>
      {message && (
        <p className="main-menu-msg" onClick={() => notify(null)}>
          {message}
        </p>
      )}
    </div>
  );
}
