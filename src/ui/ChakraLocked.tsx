import type { Character } from '../core/character/character';

/** The Chakra page is locked until level 2 (a level-1 character has no points to spend). */
export const chakraLocked = (c: Pick<Character, 'level'>) => c.level < 2;

/** A darkened veil over the Chakra tree: large "Locked", swallows every pointer and key event. */
export function ChakraLocked() {
  return (
    <div className="chakra-locked" role="status" aria-label="Chakra is locked until level 2">
      Locked
    </div>
  );
}
