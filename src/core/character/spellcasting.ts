import { lookup, takenFeats, type GameData } from './derived';
import type { Character } from './character';
import { hasSpellcasting } from './feats';

/**
 * Feats that give the character a spell or cantrip to cast. Elementium itself casts no spells, so these (and racial spellcasting) are the only
 * ways a character has a spell list. Feats that only improve spells the character already casts (War Caster, Elemental Adept, Flames of
 * Phlegethos, Metamagic Adept) are not here. Eldritch Adept is: its invocation may be one that casts a spell, and the choice is not tracked.
 */
export const SPELL_FEATS = [
  'Aberrant Dragonmark',
  'Adept of the Black Robes',
  'Adept of the Red Robes',
  'Adept of the White Robes',
  'Artificer Initiate',
  'Cartomancer',
  'Divinely Favored',
  'Drow High Magic',
  'Eldritch Adept',
  'Fey Teleportation',
  'Fey Touched',
  'Gift of the Metallic Dragon',
  'Initiate of High Sorcery',
  'Outlands Envoy',
  'Ritual Caster',
  'Rune Shaper',
  'Scion of the Outer Planes',
  'Shadow Touched',
  'Spell Sniper',
  'Strixhaven Initiate',
  'Strixhaven Mascot',
  'Svirfneblin Magic',
  'Telekinetic',
  'Telepathic',
  'Wood Elf Magic',
];

/** A racial trait that gives a cantrip or a spell to cast ("You know the light cantrip", "you can cast misty step", Spells of the Mark...). */
const RACIAL_SPELL =
  /you know the [^.]*cantrip|you know one cantrip|you (?:can )?cast (?:the )?[^.]*spell|you can cast [a-z' -]+|you learn the [^.]*(?:cantrip|spell)|innate spellcasting|spellcasting ability|spells of the mark/i;

export const grantsSpells = (featName: string) =>
  hasSpellcasting([featName]) || SPELL_FEATS.includes(featName);

/** What lets the character cast a spell: the names of the feats and racial traits that do. Empty for a character with no spells. */
export function spellSources(c: Character, d: GameData): string[] {
  const out = takenFeats(c, d)
    .filter((t) => grantsSpells(t.feat.name))
    .map((t) => t.feat.name);
  const race = lookup.race(d, c.raceId);
  for (const t of race?.traits ?? [])
    if (RACIAL_SPELL.test(t.text)) out.push(`${race!.name}: ${t.name}`);
  return out;
}

/** Whether the exported sheet needs the spellcasting page: only a character with a spell of its own does. */
export const canCastSpells = (c: Character, d: GameData) => spellSources(c, d).length > 0;
