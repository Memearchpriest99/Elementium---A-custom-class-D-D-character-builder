import type { Character } from '../../core/character/character';
import { appearanceBudget, portraitWords } from '../../core/character/portraitPrompt';
import { DATA } from '../../state/store';
import { generationBlock } from './portraitFlow';
import { openPortraitDialog } from './portraitGenerate';

/**
 * Opens the portrait dialog. Disabled, with the reason shown, while the Appearance text is over the limit; without the
 * desktop app the dialog itself explains that generation needs it.
 */
export function GeneratePortraitButton({ c }: { c: Character }) {
  const { race, cls } = portraitWords(c, DATA);
  const block = generationBlock(appearanceBudget(race, cls, c.appearance).over);
  return (
    <span className="generate-portrait">
      <button
        type="button"
        disabled={block !== null}
        title={block ?? 'Make a portrait with AI from the race, background and Appearance'}
        onClick={() => openPortraitDialog(c)}
      >
        Generate portrait
      </button>
      {block && <span className="generate-portrait-reason">{block}</span>}
    </span>
  );
}
