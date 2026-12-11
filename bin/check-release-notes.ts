#!/usr/bin/env bun
/**
 * Check release notes against the format every Kehikot release uses (`src/release-notes.ts`): each change a bullet
 * opening with a bold headline of a few words, under its kind.
 *
 *   kehikot-check-release-notes notes/1.4.0.md            a module release: 1 to 5 changes
 *   kehikot-check-release-notes --all notes/0.1.90.md     the app's notes: any number of changes
 *   kehikot-check-release-notes --kind feature --line "**Space runs chart.** Each space's runs…"
 *                                                          a pull request's one line
 *
 * Prints GitHub annotations (`::error file=…,line=…::…`, `::warning …`) and a summary; exits 1 on a failure.
 */
import { readFileSync } from 'node:fs'

import { checkNoteLine, checkReleaseNote, type NoteKind } from '../src/release-notes.ts'

const args = process.argv.slice(2)
const value = (flag: string) => {
  const at = args.indexOf(flag)
  return at >= 0 ? args[at + 1] : undefined
}

const line = value('--line')
if (line !== undefined) {
  const kind = value('--kind') as NoteKind | undefined
  if (kind !== 'breaking' && kind !== 'feature' && kind !== 'fix') {
    console.log('::error::Say the kind of the line: --kind breaking, feature or fix.')
    process.exit(1)
  }
  const failures = checkNoteLine(line, kind)
  for (const message of failures) console.log(`::error title=Release note::${message}`)
  console.log(failures.length ? `The release note line does not read at a glance.` : 'The release note line reads at a glance.')
  process.exit(failures.length ? 1 : 0)
}

const taken = new Set<number>()
const at = args.indexOf('--most')
if (at >= 0) taken.add(at).add(at + 1)
const file = args.find((arg, i) => !taken.has(i) && !arg.startsWith('--'))
if (!file) {
  console.log('::error::Name a notes file: kehikot-check-release-notes notes/<version>.md')
  process.exit(1)
}
const most = args.includes('--all') ? Infinity : Number(value('--most') ?? NaN)
const check = checkReleaseNote(readFileSync(file, 'utf8'), Number.isFinite(most) || most === Infinity ? { most } : {})
for (const one of check.failures) console.log(`::error file=${file},line=${one.line}::${one.message}`)
for (const one of check.warnings) console.log(`::warning file=${file},line=${one.line}::${one.message}`)
console.log(check.failures.length ? `${file}: ${check.failures.length} to fix.` : `${file}: ${check.changes.length} change${check.changes.length === 1 ? '' : 's'}, each a headline at a glance.`)
process.exit(check.failures.length ? 1 : 0)
