/**
 * `dev/pure.ts` marks dist/'s top-level calls pure, so a page's bundler can drop the schemas it never uses, and never
 * in the files that act on load (was test/pure.test.ts). A mark in one of those (the client's mailbox, its error
 * reporter, its entry, `mount`) lets a bundler drop the listener a page needs. So: every file `package.json` lists
 * under `sideEffects` exists and carries no mark, a marked file has no top-level call left unmarked, and marking
 * twice changes nothing.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { marked, pureAt } from '../pure.ts'
import type { Guard } from './guard.ts'

const ROOT = join(import.meta.dir, '..', '..')
const MARK = '/*#__PURE__*/'

export const pureGuard: Guard = {
  name: 'dev/pure.ts never marks the side-effect files',
  replaces: 'test/pure.test.ts',
  check() {
    const wrong: string[] = []
    const effectful = (JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).sideEffects as string[]).filter((path) => path.startsWith('./dist/'))
    for (const path of effectful) {
      const file = join(ROOT, path)
      if (!existsSync(file)) wrong.push(`package.json's sideEffects names ${path}, which is not built.`)
      else if (readFileSync(file, 'utf8').includes(MARK)) wrong.push(`${path} acts on load and is marked pure: a bundler may drop what it does.`)
    }
    const methods = readFileSync(join(ROOT, 'dist', 'methods.js'), 'utf8')
    if (!methods.includes(MARK) || pureAt(methods).length) wrong.push('dist/methods.js is not marked: run `bun run build`.')
    const sample = "export const a = z.object({ b: z.string() }).strict()\nexport function f() { return z.number() }\n"
    const once = marked(sample)
    if (once.includes(`return ${MARK}`) || !once.startsWith(`export const a = ${MARK} z.object`) || marked(once) !== once) {
      wrong.push('dev/pure.ts marks a call inside a function, misses one at the top level, or marks twice.')
    }
    return wrong
  },
}
