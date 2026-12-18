import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { ROWS_FILE } from './rows.js'

/**
 * 2.205.0. A module's `kehikot.rows.json` is what its page declares (`kehikot-check-module`). The file is what
 * `kehikot-check-rows` judges; written by hand, or once and left, it says what the page no longer does, and the
 * check passes over rows nobody draws. Where the module builds its rows in code — `dev/rows.ts` exporting `rows`,
 * `rowsStates()` or `rowsText()`, or answering `--check` — the file has to be what that makes. Node-only.
 */

const EXPORTS = ['rows', 'rowsStates', 'rowsText'] as const

/** The rows the module's code makes, when it says them: from an export of `dev/rows.ts`, or null. */
async function rowsFromCode(file: string): Promise<unknown> {
  const exported = (await import(pathToFileURL(file).href)) as Record<string, unknown>
  for (const name of EXPORTS) {
    const value = exported[name]
    if (value === undefined) continue
    const made = typeof value === 'function' ? await (value as () => unknown)() : value
    return typeof made === 'string' ? JSON.parse(made) : made
  }
  return null
}

/** The rows file against what the page's code says, when the module says it. */
export async function rowsDrift(dir: string): Promise<{ failures: string[]; notes: string[] }> {
  const file = join(dir, ROWS_FILE)
  const code = ['dev/rows.ts', 'dev/rows.js'].map((name) => join(dir, name)).find((one) => existsSync(one))
  if (!existsSync(file)) return { failures: [], notes: [] }
  if (!code) return { failures: [], notes: [`${ROWS_FILE} is not made from the page's code (no dev/rows.ts), so nothing holds it to what the page declares.`] }
  const made = await rowsFromCode(code)
  if (made === null) {
    if (!readFileSync(code, 'utf8').includes('--check')) return { failures: [], notes: [`dev/rows.ts exports none of ${EXPORTS.join(', ')} and takes no --check: ${ROWS_FILE} is not compared.`] }
    const done = spawnSync(process.execPath, [code, '--check'], { cwd: dir, encoding: 'utf8', timeout: 60_000 })
    return done.status === 0 ? { failures: [], notes: [] } : { failures: [`dev/rows.ts --check: ${`${done.stdout}${done.stderr}`.trim().split('\n').at(-1) ?? 'failed'}`], notes: [] }
  }
  const kept = JSON.parse(readFileSync(file, 'utf8')) as unknown
  return JSON.stringify(kept) === JSON.stringify(made)
    ? { failures: [], notes: [] }
    : { failures: [`${ROWS_FILE} is not what dev/rows.ts makes from the page's code: write it again from there.`], notes: [] }
}
