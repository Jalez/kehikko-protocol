#!/usr/bin/env bun
/**
 * Check how much code the agent modules hold in more than one copy, against the number the agent kit
 * records (it may only go down).
 *
 *   bun run check:copies [--kit <copies.json>] [--clone] [--json] [<module dir> …]
 *
 * `--kit` is the kit's record (default `node_modules/kehikot-agent-kit/copies.json`, or `./copies.json`
 * in the kit itself): the modules to read (`owner/repo`), the count and what may stay copied. With no
 * directory, each module is the one this is run in when its `origin` is that repository, else a folder
 * of the repository's name beside it, else (`--clone`) a shallow clone of its `main` into a temporary
 * folder, removed after. Directories given are read in the record's order. Two numbers: the count (a
 * near group's variants but the longest) and the copied lines (every occurrence of a line beyond its first
 * copy, 2.181.0). Exits 1 when either is above its record (`count`, `copied`). `--json` prints the result
 * as JSON instead of words. The work is in `src/check/copies.ts`.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'

import { checkCopies, copiesFail, copiesJson, readCopiesFile, saidCopies } from '../src/check/copies.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => {
  const at = args.indexOf(name)
  if (at < 0) return null
  const value = args[at + 1]
  args.splice(at, 2)
  return value ?? null
}
const kitArg = flag('--kit')
const clone = args.includes('--clone')
const json = args.includes('--json')
const dirs = args.filter((arg) => arg !== '--clone' && arg !== '--json')

const own = (() => {
  try {
    return JSON.parse(readFileSync('package.json', 'utf8')).name === 'kehikot-agent-kit'
  } catch {
    return false
  }
})()
const kitFile = resolve(kitArg ?? (own ? 'copies.json' : join('node_modules', 'kehikot-agent-kit', 'copies.json')))
const record = readCopiesFile(kitFile)

const originHere = (() => {
  const said = spawnSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8', timeout: 10_000 })
  return said.status === 0 ? said.stdout.trim().replace(/\.git$/, '') : ''
})()

let scratch: string | null = null
const missing: string[] = []
const found = record.modules.map((repo, at) => {
  if (dirs.length) return { repo, dir: dirs[at] ?? '' }
  if (originHere.endsWith(`/${repo}`) || originHere.endsWith(`:${repo}`)) return { repo, dir: '.' }
  const beside = resolve('..', basename(repo))
  if (existsSync(join(beside, 'package.json'))) return { repo, dir: beside }
  if (!clone) {
    missing.push(repo)
    return { repo, dir: '' }
  }
  scratch ??= mkdtempSync(join(tmpdir(), 'kehikot-copies-'))
  const into = join(scratch, basename(repo))
  const cloned = spawnSync('git', ['clone', '--quiet', '--depth', '1', `https://github.com/${repo}.git`, into], { stdio: 'inherit', timeout: 120_000 })
  if (cloned.status !== 0) missing.push(repo)
  return { repo, dir: into }
})

try {
  if (dirs.length && dirs.length !== record.modules.length) {
    console.error(`check:copies: ${dirs.length} directories given for the ${record.modules.length} modules in ${kitFile} (${record.modules.join(', ')}).`)
    process.exitCode = 1
  } else if (missing.length) {
    console.error(`check:copies: not found: ${missing.join(', ')}. Put each beside this one under its repository's name, pass every directory in order, or add --clone.`)
    process.exitCode = 1
  } else {
    const result = checkCopies(record, found)
    console.log(json ? JSON.stringify(copiesJson(result), null, 2) : saidCopies(result))
    process.exitCode = copiesFail(result) ? 1 : 0
  }
} finally {
  if (scratch) rmSync(scratch, { recursive: true, force: true })
}
