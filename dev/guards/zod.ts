/**
 * zod comes only through `src/zod.ts` (was test/zod-lazy-bound.test.ts). That file makes every schema bind its
 * methods on first use instead of in zod's constructor; built eagerly, the ~4,300 schemas of this package held
 * ~107,000 functions and ~12 MB in every process that imported it. A file that took `z` from 'zod' itself would
 * build its schemas before the patch, or without it. So no file of `src/` imports a value from 'zod' but that one
 * (a type is free), and building 1,000 small object schemas makes fewer than 10,000 functions (eagerly, ~100,000).
 */
import { heapStats } from 'bun:jsc'
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { z } from '../../src/zod.ts'
import type { Guard } from './guard.ts'

const SRC = join(import.meta.dir, '..', '..', 'src')
/** An import of a value from 'zod': not `import type`, which leaves nothing in the built file. */
const VALUE_IMPORT = /^\s*(?:import|export)\s+(?!type\s)[^;'"]*?\sfrom\s+['"]zod(?:\/[^'"]*)?['"]|\b(?:import|require)\s*\(\s*['"]zod['"]/m
const BUDGET = 10_000

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sources(path)
    return /\.tsx?$/.test(entry.name) ? [path] : []
  })
}

const functions = () => {
  Bun.gc(true)
  return (heapStats().objectTypeCounts as Record<string, number>).Function ?? 0
}

export const zodGuard: Guard = {
  name: 'zod only through src/zod.ts, within its function budget',
  replaces: 'test/zod-lazy-bound.test.ts',
  check() {
    const wrong: string[] = []
    for (const file of sources(SRC)) {
      if (file === join(SRC, 'zod.ts')) continue
      if (VALUE_IMPORT.test(readFileSync(file, 'utf8'))) wrong.push(`src/${relative(SRC, file)} imports zod itself: take \`z\` from './zod.js' (src/zod.ts).`)
    }
    const before = functions()
    const kept = Array.from({ length: 1000 }, () => z.object({ a: z.string().optional(), b: z.number() }))
    const made = functions() - before
    if (made >= BUDGET) wrong.push(`building ${kept.length} object schemas made ${made} functions (budget ${BUDGET}): src/zod.ts no longer binds methods on first use.`)
    return wrong
  },
}
