import vocabJson from '../../data/clip/vocab.json';
import mergesTxt from '../../data/clip/merges.txt?raw';

/**
 * The CLIP BPE tokenizer of Stable Diffusion 1.x (the text encoder of Dungeons-and-Diffusion), ported from the reference
 * CLIPTokenizer: lower-case, split into words, byte-level BPE with an end-of-word marker. Counts match transformers'
 * CLIPTokenizer (clipTokenizer.test.ts). The text encoder reads 77 positions: start token, up to 75 text tokens, end token.
 */
export const CLIP_CONTEXT = 77;

const vocab = vocabJson as Record<string, number>;
const BOS = vocab['<|startoftext|>']!;
const EOS = vocab['<|endoftext|>']!;

/** GPT-2 style byte to printable unicode map. */
const byteToChar = (() => {
  const bs: number[] = [];
  for (let b = 33; b <= 126; b++) bs.push(b);
  for (let b = 161; b <= 172; b++) bs.push(b);
  for (let b = 174; b <= 255; b++) bs.push(b);
  const cs = [...bs];
  let n = 0;
  for (let b = 0; b < 256; b++) {
    if (!bs.includes(b)) {
      bs.push(b);
      cs.push(256 + n++);
    }
  }
  const m = new Map<number, string>();
  bs.forEach((b, i) => m.set(b, String.fromCodePoint(cs[i]!)));
  return m;
})();

const ranks = (() => {
  const m = new Map<string, number>();
  // the first line is a version header; the reference keeps merges 1..48894
  mergesTxt
    .split('\n')
    .slice(1, 49152 - 256 - 2 + 1)
    .forEach((l, i) => m.set(l, i));
  return m;
})();

const WORD =
  /<\|startoftext\|>|<\|endoftext\|>|'s|'t|'re|'ve|'m|'ll|'d|[\p{L}]+|[\p{N}]|[^\s\p{L}\p{N}]+/gu;
const cache = new Map<string, string[]>();

function bpe(token: string): string[] {
  const hit = cache.get(token);
  if (hit) return hit;
  const chars = [...token];
  let word = [...chars.slice(0, -1), chars[chars.length - 1] + '</w>'];
  while (word.length > 1) {
    let best = Infinity;
    let at = -1;
    for (let i = 0; i < word.length - 1; i++) {
      const r = ranks.get(word[i] + ' ' + word[i + 1]);
      if (r !== undefined && r < best) {
        best = r;
        at = i;
      }
    }
    if (at < 0) break;
    word = [...word.slice(0, at), word[at]! + word[at + 1]!, ...word.slice(at + 2)];
  }
  cache.set(token, word);
  return word;
}

/** Token ids of a text, without the start and end tokens. */
export function clipTokens(text: string): number[] {
  const clean = text.replace(/\s+/g, ' ').trim().toLowerCase();
  const out: number[] = [];
  for (const m of clean.matchAll(WORD)) {
    const bytes = new TextEncoder().encode(m[0]);
    const mapped = [...bytes].map((b) => byteToChar.get(b)!).join('');
    for (const piece of bpe(mapped)) {
      const id = vocab[piece];
      if (id !== undefined) out.push(id);
    }
  }
  return out;
}

/** Ids as the text encoder sees them (start token, text, end token); what the reference tokenizer returns. */
export const clipIds = (text: string): number[] => [BOS, ...clipTokens(text), EOS];
