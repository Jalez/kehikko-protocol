#!/usr/bin/env bun
/**
 * Check five smells of a repository's code against the numbers its `health.json` records (each may only
 * go down): files over 500 lines, functions over 80, import cycles, exported values nothing uses, `any`.
 *
 *   bun run check:health [--write] [--against <git ref>] [--json] [<dir>]
 *
 * With no directory, the one it is run in. `--write` writes today's measure as the record (do it in the
 * change that lowered a number). `--against` (CI: `origin/main`) also fails when `health.json` is above
 * the one at that ref. Exits 1 when a number is above its record, when the record went up, or when there
 * is no record. The work is in `src/check/health.ts`.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { HEALTH_FILE, healthFails, healthRecordText, measureHealth, parseHealthRecord, saidHealth } from '../src/check/health.ts'

const args = process.argv.slice(2)
const at = args.indexOf('--against')
const against = at >= 0 ? (args.splice(at, 2)[1] ?? null) : null
const write = args.includes('--write')
const json = args.includes('--json')
const dir = resolve(args.find((arg) => !arg.startsWith('--')) ?? '.')
const file = join(dir, HEALTH_FILE)

const health = measureHealth(dir)
if (write) writeFileSync(file, healthRecordText(health.counts))
const record = existsSync(file) ? parseHealthRecord(readFileSync(file, 'utf8')) : null

let base = null
if (against) {
  const shown = spawnSync('git', ['show', `${against}:${HEALTH_FILE}`], { cwd: dir, encoding: 'utf8', timeout: 10_000 })
  base = shown.status === 0 ? parseHealthRecord(shown.stdout) : null
}

console.log(json ? JSON.stringify({ ...health, record, base }, null, 2) : saidHealth(health, record, base))
process.exit(healthFails(health, record, base) ? 1 : 0)
