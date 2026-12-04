import type { Abilities } from '../data/schemas';

/** Chakra search: the ids of the nodes matching the text and the selected tags (empty when nothing is searched). */
export function matchNodes(
  abilities: Abilities,
  text: string,
  tags: readonly string[],
): Set<string> {
  const q = text.trim().toLowerCase();
  const out = new Set<string>();
  if (!q && tags.length === 0) return out;
  for (const [id, a] of Object.entries(abilities)) {
    const hay = [a.name, a.text, ...Object.values(a.elementModifiers ?? {})]
      .join('\n')
      .toLowerCase();
    const textOk = !q || hay.includes(q);
    const tagOk = tags.length === 0 || tags.some((t) => a.tags.includes(t));
    if (textOk && tagOk) out.add(id);
  }
  return out;
}
