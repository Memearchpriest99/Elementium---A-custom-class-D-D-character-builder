# 08: Model download manager

**Spec:** ../spec.md (binding; the owner decided every line must be satisfied)

**What to build:** On first use download the chosen tier from the address in one config value into the app data folder: progress, checksum check, resume, cancel, only the chosen tier; switching tiers later removes or keeps the old one on request. Works offline once downloaded.

**Blocked by:** 05 Model optimisation

**Status:** ready-for-agent

- [ ] Download with progress, checksum verified, resumes after an interruption
- [ ] Only the chosen tier is stored; switching tiers works
- [ ] Address is one config value; clear error when unreachable
- [ ] Tests with a local test server
