/**
 * `docs/methods.md` lists every method with the capability it is held to (was test/v1-4.test.ts, "7. every method
 * has a capability the host checks"): one row `| \`method\` | \`capability\` |` per entry of METHODS, and no row for
 * a method there is not, or under another capability.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { CAPABILITY_NAMES, METHODS } from '../../src/index.ts'
import type { Guard } from './guard.ts'

const DOC = join(import.meta.dir, '..', '..', 'docs', 'methods.md')
const ROW = /^\| `([a-z][\w.]*)` \| `([a-z][\w:-]*)` \|/gm

export const methodsDocGuard: Guard = {
  name: 'docs/methods.md matches METHODS',
  replaces: 'test/v1-4.test.ts ("every method has a capability the host checks")',
  check() {
    const text = readFileSync(DOC, 'utf8')
    const capabilities = new Set<string>(CAPABILITY_NAMES)
    const rows = new Map<string, string>()
    for (const [, method, capability] of text.matchAll(ROW)) if (capabilities.has(capability!)) rows.set(method!, capability!)
    const wrong: string[] = []
    for (const [method, capability] of Object.entries(METHODS)) {
      const said = rows.get(method)
      if (said === undefined) wrong.push(`docs/methods.md has no row \`| \`${method}\` | \`${capability}\` |\`.`)
      else if (said !== capability) wrong.push(`docs/methods.md files ${method} under ${said}; METHODS says ${capability}.`)
    }
    for (const method of rows.keys()) if (!Object.hasOwn(METHODS, method)) wrong.push(`docs/methods.md lists ${method}, which is not in METHODS.`)
    if (readFileSync(join(import.meta.dir, '..', '..', 'src', 'methods.ts'), 'utf8').includes('nothing checks one')) {
      wrong.push('src/methods.ts still says nothing checks a capability.')
    }
    return wrong
  },
}
