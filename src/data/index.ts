import { z } from 'zod';
import type { GameData } from '../core/character/derived';
import classJson from './class/elementium.json';
import racesJson from './5e/races.json';
import backgroundsJson from './5e/backgrounds.json';
import featsJson from './5e/feats.json';
import weaponsJson from './5e/weapons.json';
import abilitiesJson from './abilities.json';
import callingJson from './class/masterCalling.json';
import spiritJson from './class/spiritCalling.json';
import weaverJson from './class/weaverCalling.json';
import { AbilitiesSchema, BackgroundSchema, ClassDataSchema, FeatSchema, MasterCallingSchema, RaceSchema, SpiritCallingSchema, WeaponSchema, WeaverCallingSchema } from './schemas';

/** Parsed and validated game data (throws on a malformed snapshot so problems surface at boot). */
export function loadGameData(): GameData {
  return {
    races: z.array(RaceSchema).parse(racesJson),
    backgrounds: z.array(BackgroundSchema).parse(backgroundsJson),
    feats: z.array(FeatSchema).parse(featsJson),
    weapons: z.array(WeaponSchema).parse(weaponsJson),
    cls: ClassDataSchema.parse(classJson),
    abilities: AbilitiesSchema.parse(abilitiesJson),
    calling: MasterCallingSchema.parse(callingJson),
    spirit: SpiritCallingSchema.parse(spiritJson),
    weaver: WeaverCallingSchema.parse(weaverJson),
  };
}
