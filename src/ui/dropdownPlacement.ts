/** Where an open dropdown list goes (docs/visual-theme.md): below the button, else above it, else in columns
 *  pinned to the window (a list is never clipped and never scrolls inside). Pure, so it is testable without layout. */
export type Placement = { top: number; left: number; columns: number; width: number };

const MARGIN = 8;
const GAP = 4;

export function placeList(
  btn: { top: number; bottom: number; left: number; width: number },
  list: { height: number; width: number },
  view: { width: number; height: number },
): Placement {
  const below = view.height - btn.bottom - GAP - MARGIN;
  const above = btn.top - GAP - MARGIN;
  const colW = Math.max(list.width, btn.width);
  const clampLeft = (w: number) => Math.max(MARGIN, Math.min(btn.left, view.width - w - MARGIN));
  if (list.height <= below)
    return { top: btn.bottom + GAP, left: clampLeft(colW), columns: 1, width: colW };
  if (list.height <= above)
    return { top: btn.top - GAP - list.height, left: clampLeft(colW), columns: 1, width: colW };
  const avail = view.height - 2 * MARGIN;
  const fit = Math.floor(view.width - 2 * MARGIN) / colW;
  const columns = Math.max(
    1,
    Math.min(Math.ceil(list.height / (avail * 0.9)), Math.floor(fit) || 1),
  );
  const width = columns * colW;
  return { top: MARGIN, left: clampLeft(width), columns, width };
}
