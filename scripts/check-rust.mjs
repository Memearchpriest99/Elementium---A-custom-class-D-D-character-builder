// Rust gate: cargo test --lib and clippy (warnings are errors) for both crates.
// Run by `pnpm check:rust` and by the pre-commit hook when Rust files are staged (see .husky/pre-commit).
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const crates = ['src-tauri', 'imagegen-helper']
const steps = [
  ['test', '--lib'],
  ['clippy', '--all-targets', '--', '-D', 'warnings'],
]

let failed = false
for (const crate of crates) {
  for (const args of steps) {
    console.log(`\n> [${crate}] cargo ${args.join(' ')}`)
    const r = spawnSync(process.platform === 'win32' ? 'cargo.exe' : 'cargo', args, { cwd: path.join(root, crate), stdio: 'inherit' })
    if (r.status !== 0) {
      failed = true
      console.error(`FAILED: [${crate}] cargo ${args.join(' ')}`)
    }
  }
}
if (failed) process.exit(1)
console.log('\ncheck:rust passed')
