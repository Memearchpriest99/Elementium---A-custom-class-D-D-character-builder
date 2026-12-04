//! The CLIP BPE tokenizer of Stable Diffusion 1.x (same algorithm as src/core/character/clipTokenizer.ts and transformers'
//! CLIPTokenizer): lower-case, split into words, byte-level BPE with an end-of-word marker, 77 positions padded with the end token.
use regex::Regex;
use std::collections::HashMap;

pub const CONTEXT: usize = 77;

pub struct ClipTokenizer {
    vocab: HashMap<String, i32>,
    ranks: HashMap<(String, String), usize>,
    byte_to_char: Vec<char>,
    word: Regex,
    bos: i32,
    eos: i32,
}

fn is_cjk(c: char) -> bool {
    matches!(c as u32, 0x4E00..=0x9FFF | 0x3400..=0x4DBF | 0x20000..=0x2A6DF | 0x2A700..=0x2B73F | 0x2B740..=0x2B81F | 0x2B820..=0x2CEAF | 0xF900..=0xFAFF | 0x2F800..=0x2FA1F)
}

fn byte_chars() -> Vec<char> {
    let mut bs: Vec<u32> = (33..=126).chain(161..=172).chain(174..=255).collect();
    let mut cs = bs.clone();
    let mut n = 0;
    for b in 0..256u32 {
        if !bs.contains(&b) {
            bs.push(b);
            cs.push(256 + n);
            n += 1;
        }
    }
    let mut out = vec!['\0'; 256];
    for (b, c) in bs.iter().zip(cs.iter()) {
        out[*b as usize] = char::from_u32(*c).unwrap();
    }
    out
}

impl ClipTokenizer {
    /// `vocab_json` is the vocab.json object (token to id), `merges_txt` the merges.txt file (a header line, then one merge per line).
    pub fn new(vocab_json: &str, merges_txt: &str) -> Result<Self, String> {
        let v: serde_json::Value = serde_json::from_str(vocab_json).map_err(|e| format!("vocab.json: {e}"))?;
        let vocab: HashMap<String, i32> = v
            .as_object()
            .ok_or("vocab.json is not an object")?
            .iter()
            .map(|(k, v)| (k.clone(), v.as_i64().unwrap_or(0) as i32))
            .collect();
        let mut ranks = HashMap::new();
        // the reference keeps merges 1..48894 after the version header
        for (i, line) in merges_txt.lines().skip(1).take(49152 - 256 - 2).enumerate() {
            if let Some((a, b)) = line.split_once(' ') {
                ranks.insert((a.to_string(), b.to_string()), i);
            }
        }
        let bos = *vocab.get("<|startoftext|>").ok_or("vocab has no start token")?;
        let eos = *vocab.get("<|endoftext|>").ok_or("vocab has no end token")?;
        let word = Regex::new(r"<\|startoftext\|>|<\|endoftext\|>|'s|'t|'re|'ve|'m|'ll|'d|\p{L}+|\p{N}|[^\s\p{L}\p{N}]+").unwrap();
        Ok(ClipTokenizer { vocab, ranks, byte_to_char: byte_chars(), word, bos, eos })
    }

    fn bpe(&self, token: &str) -> Vec<String> {
        let chars: Vec<String> = token.chars().map(|c| c.to_string()).collect();
        let mut word = chars;
        if let Some(last) = word.last_mut() {
            last.push_str("</w>");
        }
        while word.len() > 1 {
            let mut best = usize::MAX;
            let mut at = usize::MAX;
            for i in 0..word.len() - 1 {
                if let Some(&r) = self.ranks.get(&(word[i].clone(), word[i + 1].clone())) {
                    if r < best {
                        best = r;
                        at = i;
                    }
                }
            }
            if at == usize::MAX {
                break;
            }
            let merged = format!("{}{}", word[at], word[at + 1]);
            word.splice(at..at + 2, [merged]);
        }
        word
    }

    /// Token ids of a text without the start and end tokens.
    pub fn tokens(&self, text: &str) -> Vec<i32> {
        // transformers' BasicTokenizer puts spaces around every CJK ideograph, so each one is its own word
        let spaced: String = text.chars().flat_map(|c| if is_cjk(c) { vec![' ', c, ' '] } else { vec![c] }).collect();
        let clean = spaced.split_whitespace().collect::<Vec<_>>().join(" ").to_lowercase();
        let mut out = Vec::new();
        for m in self.word.find_iter(&clean) {
            let mapped: String = m.as_str().bytes().map(|b| self.byte_to_char[b as usize]).collect();
            for piece in self.bpe(&mapped) {
                if let Some(id) = self.vocab.get(&piece) {
                    out.push(*id);
                }
            }
        }
        out
    }

    /// Exactly what the text encoder reads: start, up to 75 tokens, end, then end tokens as padding (77 ids).
    pub fn encode(&self, text: &str) -> Vec<i32> {
        let mut ids = vec![self.bos];
        ids.extend(self.tokens(text).into_iter().take(CONTEXT - 2));
        ids.push(self.eos);
        ids.resize(CONTEXT, self.eos);
        ids
    }
}
