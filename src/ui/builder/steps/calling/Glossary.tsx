import { useId } from 'react';
import { Keywords } from '../../../keywords';
import type { Calling } from '../../../../core/config';
import {
  GLOSSARY,
  glossaryMeaning,
  splitTerms,
  type GlossaryId,
} from '../../../../core/character/callingBlurb';

/** A glossary term: the word with a "?" mark; its one-sentence meaning shows on hover or keyboard focus. */
export function Term({
  id,
  suffix = '',
  calling,
}: {
  id: GlossaryId;
  suffix?: string;
  calling?: Calling;
}) {
  const tip = useId();
  const entry = GLOSSARY[id];
  return (
    <span className="term">
      <button type="button" className="term-btn" aria-describedby={tip}>
        {entry.label}
        {suffix}
        <span className="term-mark" aria-hidden="true">
          ?
        </span>
      </button>
      <span role="tooltip" id={tip} className="term-tip">
        {glossaryMeaning(id, calling)}
      </span>
    </span>
  );
}

/** A blurb paragraph with its glossary terms turned into tooltips. */
export function BlurbText({ text, calling }: { text: string; calling?: Calling }) {
  return (
    <p className="text calling-blurb">
      {splitTerms(text).map((p, i) =>
        p.kind === 'term' ? (
          <Term key={i} id={p.id} suffix={p.suffix} calling={calling} />
        ) : (
          <span key={i}>
            <Keywords text={p.text} />
          </span>
        ),
      )}
    </p>
  );
}
