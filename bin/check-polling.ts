#!/usr/bin/env bun
/**
 * Check that a module re-reads on news, not on a timer.
 *
 *   bun run check:polling [<module dir> …]
 *
 * With no directory, the one it is run in. Fails a module whose own sources
 * ask the host on a repeating timer for something it already pushes news of
 * (`NEWS_FOR_METHOD`), with no reason on the timer. Then, check:polling v2
 * (2.179.0, REPORT-ONLY): every repeating timer with no
 * `// kehikot-polling: allow <reason>`, and every one that asks a method with a
 * topic inside it, is printed with a count; it does not fail yet. Exits 1 on a
 * failure. The work is in `src/check/polling.ts`.
 */
import { checkModulePolling, saidPolling } from '../src/check/polling.ts'

const dirs = process.argv.slice(2)
let failed = false
let reported = 0
for (const dir of dirs.length ? dirs : ['.']) {
  const check = checkModulePolling(dir)
  console.log(saidPolling(check))
  reported += check.timers.length
  if (check.failures.length) failed = true
}
console.log(`check:polling v2 (report-only): ${reported} repeating timer${reported === 1 ? '' : 's'} to answer for.`)
process.exit(failed ? 1 : 0)
