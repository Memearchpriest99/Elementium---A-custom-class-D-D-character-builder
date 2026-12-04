import type { Calling } from '../config';

/** Display names of the Callings, as the builder and the sheet show them. */
export const CALLING_NAME: Record<Calling, string> = {
  master: 'Master',
  weaver: 'Weaver',
  spirit: 'Spirit',
};

/** Capitalises the first letter (class texts start lower-case after a bold label). */
export const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The part of a class text that is about one Calling, so a Weaver never reads Master-only text (and the other way round).
 * Handles the two shapes the class data uses: "Master: your element. Weaver: one of two. Spirit: Light or Dark." and
 * "Master (one element), Weaver (two elements) or Spirit (Light and Dark)". A text that matches neither shape is
 * returned whole, so editing the data can never hide a rule.
 */
export function clauseOf(calling: Calling, text: string): string {
  const me = CALLING_NAME[calling];
  const others = (Object.keys(CALLING_NAME) as Calling[])
    .filter((c) => c !== calling)
    .map((c) => escape(CALLING_NAME[c]))
    .join('|');
  const labelled = new RegExp(`(?:^|\\s)${escape(me)}: (.*?)(?=\\s(?:${others}): |$)`, 's').exec(
    text,
  );
  if (labelled) return `${me}: ${labelled[1]!.trim()}`;
  const bracketed = new RegExp(`${escape(me)} \\(([^)]*)\\)`).exec(text);
  if (bracketed) return `${me}: ${bracketed[1]!.trim()}.`;
  return text;
}
