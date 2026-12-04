import { useState } from 'react';

const CAP = 3;

/** The footer problem list: at most 3 lines, then a "+N more" toggle, so it cannot crowd out the step body. */
export function IssueList({ issues }: { issues: { message: string }[] }) {
  const [open, setOpen] = useState(false);
  if (issues.length === 0) return null;
  const hidden = issues.length - CAP;
  const shown = open || hidden <= 0 ? issues : issues.slice(0, CAP);
  return (
    <>
      <ul className="issues">
        {shown.map((i, k) => (
          <li key={k}>{i.message}</li>
        ))}
      </ul>
      {hidden > 0 && (
        <button className="issues-more" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show fewer' : `+${hidden} more`}
        </button>
      )}
    </>
  );
}
