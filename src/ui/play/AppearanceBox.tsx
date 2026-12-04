import {
  portraitWords,
  appearanceBudget,
  acceptAppearance,
} from '../../core/character/portraitPrompt';
import type { Character } from '../../core/character/character';
import { DATA } from '../../state/store';
import { GeneratePortraitButton } from './GeneratePortraitButton';
import type { Update } from './PlayScreen';

/**
 * The Appearance text box with a live word counter from the real CLIP token budget (the race and background words of the
 * portrait prompt take their share of 77 tokens). Typing stops at the limit; older text over the limit is kept, flagged,
 * and `over` tells the portrait generator to stay disabled until it is trimmed.
 */
export function AppearanceBox({ c, update }: { c: Character; update: Update }) {
  const { race, cls } = portraitWords(c, DATA);
  const b = appearanceBudget(race, cls, c.appearance);
  return (
    <label className="scroll-frame play-card play-text scroll-frame--wide">
      <h2>Appearance</h2>
      <textarea
        rows={6}
        value={c.appearance}
        placeholder="Height, build, clothes, distinguishing marks…"
        onChange={(e) => {
          const next = e.target.value;
          if (acceptAppearance(race, cls, c.appearance, next))
            update((ch) => ({ ...ch, appearance: next }));
        }}
      />
      <p
        className={'appearance-count' + (b.over ? ' over' : '')}
        aria-live="polite"
        data-over={b.over}
      >
        {b.over
          ? `Over the limit by about ${b.wordsOver} words: trim it to generate a portrait`
          : `${b.wordsLeft} words left`}
      </p>
      <GeneratePortraitButton c={c} />
    </label>
  );
}
