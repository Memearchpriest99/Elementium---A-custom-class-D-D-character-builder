//! The helper's pieces against the Python reference (tests/fixtures/reference.json, made with transformers and diffusers from the tier files).
use elementium_imagegen::{rng, scheduler::DpmKarras, tokenizer::ClipTokenizer};
use std::fs;

fn reference() -> serde_json::Value {
    serde_json::from_str(&fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/fixtures/reference.json")).unwrap()).unwrap()
}
fn f32s(v: &serde_json::Value) -> Vec<f32> {
    v.as_array().unwrap().iter().map(|x| x.as_f64().unwrap() as f32).collect()
}

#[test]
fn tokenizer_matches_transformers() {
    let root = concat!(env!("CARGO_MANIFEST_DIR"), "/../src/data/clip/");
    let tok = ClipTokenizer::new(&fs::read_to_string(format!("{root}vocab.json")).unwrap(), &fs::read_to_string(format!("{root}merges.txt")).unwrap()).unwrap();
    for case in reference()["tokenizer"].as_array().unwrap() {
        let want: Vec<i32> = case["ids"].as_array().unwrap().iter().map(|x| x.as_i64().unwrap() as i32).collect();
        assert_eq!(tok.encode(case["text"].as_str().unwrap()), want, "{}", case["text"]);
    }
}

#[test]
fn scheduler_matches_diffusers() {
    for case in reference()["scheduler"].as_array().unwrap() {
        let steps = case["steps"].as_u64().unwrap() as usize;
        let mut s = DpmKarras::new(steps);
        let want_t: Vec<i64> = case["timesteps"].as_array().unwrap().iter().map(|x| x.as_i64().unwrap()).collect();
        assert_eq!(s.timesteps, want_t, "timesteps for {steps} steps");
        for (a, b) in s.sigmas.iter().zip(case["sigmas"].as_array().unwrap()) {
            let b = b.as_f64().unwrap();
            assert!((a - b).abs() <= 1e-4 * b.abs().max(1.0), "sigma {a} vs {b}");
        }
        let mut lat = f32s(&case["latent"]);
        for (k, e) in case["eps"].as_array().unwrap().iter().enumerate() {
            lat = s.step(&f32s(e), &lat);
            for (a, b) in lat.iter().zip(f32s(&case["traj"][k])) {
                assert!((a - b).abs() <= 1e-3 * b.abs().max(1.0), "step {k} of {steps}: {a} vs {b}");
            }
        }
        for (a, b) in lat.iter().zip(f32s(&case["final"])) {
            assert!((a - b).abs() < 2e-3, "final latent {a} vs {b} ({steps} steps)");
        }
    }
}

#[test]
fn noise_matches_torch_randn() {
    let r = &reference()["randn"];
    let n: usize = r["shape"].as_array().unwrap().iter().map(|x| x.as_u64().unwrap() as usize).product();
    let noise = rng::randn(r["seed"].as_u64().unwrap(), n);
    for (a, b) in noise.iter().zip(f32s(&r["head"])) {
        assert!((a - b).abs() < 1e-5, "head {a} vs {b}");
    }
    let tail = &noise[n - 16..];
    for (a, b) in tail.iter().zip(f32s(&r["tail"])) {
        assert!((a - b).abs() < 1e-5, "tail {a} vs {b}");
    }
    let sum: f64 = noise.iter().map(|&x| x as f64).sum();
    assert!((sum - r["sum"].as_f64().unwrap()).abs() < 0.5, "sum {sum}");
}
