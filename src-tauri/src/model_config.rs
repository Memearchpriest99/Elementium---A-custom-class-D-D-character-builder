//! The one place that says where the image-model tiers are downloaded from (ticket 08).
//! Release assets are flat, so a file `fp16/unet/model.onnx` is the asset `fp16__unet__model.onnx`
//! (see `asset_name`); `SHA256SUMS.txt` and `manifest.json` sit next to them. Ticket 11 publishes the release
//! and replaces the placeholder tag.

/// Base address of the downloads (always ends with a slash): the GitHub release URL pattern
/// `.../releases/download/<tag>/`. The tag is a PLACEHOLDER until ticket 11 publishes. This is the only config value for the address.
pub const MODEL_BASE_URL: &str = "https://github.com/Memearchpriest99/Elementium---A-custom-class-D-D-character-builder/releases/download/models-v1/";

/// The tiers that exist (the folder names in the release). The TypeScript list (`TIER_NAMES` in src/core/imagegenTier.ts)
/// must match; src/core/modelTiers.test.ts checks that.
pub const TIER_NAMES: [&str; 3] = ["fp16", "int8", "int4"];

/// A model tier. Deserialising a command argument into this type rejects any other name at the Tauri command boundary.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Tier {
    Fp16,
    Int8,
    Int4,
}

impl Tier {
    pub const ALL: [Tier; 3] = [Tier::Fp16, Tier::Int8, Tier::Int4];

    /// The folder name in the release (an entry of `TIER_NAMES`).
    pub fn as_str(self) -> &'static str {
        TIER_NAMES[self as usize]
    }
}

/// Release-asset name of a file path inside the release (slashes are not allowed in asset names).
pub fn asset_name(rel_path: &str) -> String {
    rel_path.replace('/', "__")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tier_names_and_enum_agree() {
        for (tier, name) in Tier::ALL.iter().zip(TIER_NAMES) {
            assert_eq!(tier.as_str(), name);
            let parsed: Tier = serde_json::from_str(&format!("\"{name}\"")).unwrap();
            assert_eq!(parsed, *tier);
        }
        assert!(serde_json::from_str::<Tier>("\"../x\"").is_err());
        assert!(serde_json::from_str::<Tier>("\"FP16\"").is_err());
    }
}
