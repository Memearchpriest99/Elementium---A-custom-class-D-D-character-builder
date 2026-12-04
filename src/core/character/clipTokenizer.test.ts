import { describe, expect, it } from 'vitest';
import { clipIds } from './clipTokenizer';

// reference: transformers CLIPTokenizer over the repo's tokenizer folder (ids copied from a run of it)
const REF: [string, number[]][] = [
  [
    'close-up face portrait of a elf wizard, D&D, fantasy, detailed face',
    [
      49406, 2660, 268, 705, 1710, 5352, 539, 320, 11924, 14295, 267, 323, 261, 323, 267, 5267, 267,
      12609, 1710, 49407,
    ],
  ],
  [
    'Tall, scarred half-elf with a crooked nose; wears a green cloak (patched) and carries a lute!',
    [
      49406, 7771, 267, 4171, 736, 2349, 268, 11924, 593, 320, 25644, 8231, 282, 11869, 320, 1901,
      36528, 263, 1300, 2146, 264, 537, 17982, 320, 664, 756, 256, 49407,
    ],
  ],
  [
    "She's 6'2\" tall, can't smoke, we'll see... 12 scars",
    [
      49406, 1043, 568, 277, 262, 273, 257, 7771, 267, 753, 713, 6664, 267, 649, 1342, 862, 678,
      272, 273, 20747, 49407,
    ],
  ],
  [
    'Antidisestablishmentarianism supercalifragilistic',
    [49406, 3120, 4262, 7726, 12658, 1585, 44351, 1642, 2857, 13093, 2076, 1561, 49407],
  ],
  ['   multiple   spaces\n and newlines  ', [49406, 6470, 9006, 537, 1218, 3418, 49407]],
  ['ÉCLAIR café naïve', [49406, 3459, 14039, 15304, 1097, 35689, 563, 49407]],
  ['', [49406, 49407]],
  [
    'Hello, World! 123 4567 #hashtag @user http://x.y/z',
    [
      49406, 3306, 267, 1002, 256, 272, 273, 274, 275, 276, 277, 278, 258, 9238, 287, 7031, 15066,
      12441, 343, 269, 344, 270, 345, 49407,
    ],
  ],
];

describe('CLIP tokenizer', () => {
  it.each(REF)('matches the reference ids for %j', (text, ids) => {
    expect(clipIds(text)).toEqual(ids);
  });
});
