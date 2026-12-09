#!/usr/bin/env bun
/**
 * Check that a module re-reads on news, not on a timer.
 *
 *   bun run check:polling [<module dir> …]
 *
 * With no directory, the one it is run in. Fails a module whose own sources
 * ask the host on a repeating timer for something it already pushes news of
 * (`NEWS_FOR_METHOD`). Exits 1 on a failure. The work is in
 * `src/check/polling.ts`.
 */
import { checkModulePolling, saidPolling } from '../src/check/polling.ts'

const dirs = process.argv.slice(2)
let failed = false
for (const dir of dirs.length ? dirs : ['.']) {
  const check = checkModulePolling(dir)
  console.log(saidPolling(check))
  if (check.failures.length) failed = true
}
process.exit(failed ? 1 : 0)
