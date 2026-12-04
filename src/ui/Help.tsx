import type { ReactNode } from 'react';
import { withKeywords } from './keywords';

/** A "?" that opens a longer note in place (docs/visual-theme.md: app copy beyond one sentence goes behind a "?").
 * A details element is not phrasing content: a parent must be a div, never a p. */
export function Help({ children }: { children: ReactNode }) {
  return (
    <details className="help">
      <summary aria-label="More">?</summary>
      <div className="help-body">{withKeywords(children)}</div>
    </details>
  );
}
