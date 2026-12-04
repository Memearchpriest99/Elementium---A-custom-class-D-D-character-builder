import { useState, type ReactNode } from 'react';
import { isLongRulesText } from '../../data/rulesText';
import { summaryFor } from '../../data/summaries';
import { usePrefs } from '../../state/prefs';

/** Every kind of builder section. */
export type SectionKind =
  | 'hit-point-rolls'
  | 'sources'
  | 'elemental-calling'
  | 'chi'
  | 'master-rite'
  | 'master-calling-entry'
  | 'spirit-calling-entry'
  | 'weaver-weave'
  | 'weaver-weave-part'
  | 'weaver-mix'
  | 'weaver-mix-line'
  | 'weaver-deepening-intro'
  | 'weaver-deepening-pick'
  | 'weaver-deepening-menu'
  | 'weaver-deepening-option'
  | 'weaver-binding-intro'
  | 'weaver-binding'
  | 'weaver-binding-body'
  | 'weaver-binding-apex'
  | 'bending'
  | 'bending-how'
  | 'bending-limits'
  | 'feat-text'
  | 'chakra-feature'
  | 'background-feature'
  | 'racial-trait';

/**
 * A builder section. It starts closed; "Show explanations" opens every one, and the user opens or closes one section at
 * a time (never its neighbours of the same kind). `rule` is the id of the rules text entry the section's text is (from `enumerateRulesText`): its summary is
 * looked up here, so a call site cannot forget it. Pass null for app copy and for a text the screen clips or joins with
 * others. `rules` is the rules text on screen: 60 characters or fewer shows in full, open, with no disclosure.
 */
export function Section({
  heading,
  rule,
  rules,
  open,
  boxed,
  children,
}: {
  /** what the section is (documents the call site; each section opens on its own) */
  kind: SectionKind;
  heading: ReactNode;
  rule: string | null;
  rules?: string;
  /** a fixed default open state (the Chakra step's newest feature) */
  open?: boolean;
  /** a short text is still covered by its own scroll-frame box (racial traits) */
  boxed?: boolean;
  children?: ReactNode;
}) {
  const explain = usePrefs((s) => s.explain);
  // opened or closed by hand: belongs to this one section, so opening a feature leaves the ones beside it closed
  const [byHand, setByHand] = useState<boolean | null>(null);
  if (rules !== undefined && !isLongRulesText(rules)) {
    return (
      <div className={boxed ? 'section-inline scroll-frame scroll-frame--wide' : 'section-inline'}>
        <p>
          <b>{heading}</b>
        </p>
        {children}
      </div>
    );
  }
  const summary = summaryFor(rule);
  const isOpen = explain || (byHand ?? open ?? false);
  return (
    <details
      className="scroll-frame scroll-frame--wide"
      open={isOpen}
      onToggle={(e) => {
        // a change the user made by hand (the switch's own changes match isOpen and are not recorded)
        const now = e.currentTarget.open;
        if (now !== isOpen) setByHand(now);
      }}
    >
      <summary>
        {heading}
        {summary && <span className="section-summary"> {summary}</span>}
      </summary>
      {children}
    </details>
  );
}
