// Ticket status guard (retro tooling point 6).
// A ticket under .scratch/**/issues/*.md with Status "resolved" must not have an unticked box
// ("- [ ]") unless that line says "not verified". Run by `pnpm check`.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function isResolved(text) {
  return /^\*{0,2}Status:?\*{0,2}:?\s*resolved\b/im.test(text)
}

/** Returns the offending lines (1-based line numbers) of one ticket's text. */
export function ticketProblems(text) {
  if (!isResolved(text)) return []
  const out = []
  text.split(/\r?\n/).forEach((line, i) => {
    if (/^\s*[-*]\s+\[ \]/.test(line) && !/not verified/i.test(line)) out.push({ line: i + 1, text: line.trim() })
  })
  return out
}

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, files)
    else if (name.endsWith('.md') && /[\\/]issues[\\/]/.test(p)) files.push(p)
  }
  return files
}

export function checkTickets(root = '.scratch') {
  const bad = []
  for (const f of walk(root)) {
    for (const p of ticketProblems(readFileSync(f, 'utf8'))) bad.push({ file: f, ...p })
  }
  return bad
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const root = process.argv[2] ?? '.scratch'
  const bad = checkTickets(root)
  for (const b of bad) console.error(`${b.file}:${b.line}: resolved ticket has an unticked box without "not verified": ${b.text}`)
  if (bad.length) {
    console.error(`check-tickets: ${bad.length} problem(s). Tick the box only if verified, or add "not verified" and the reason.`)
    process.exit(1)
  }
  console.log('check-tickets: ok')
}
