/**
 * No template-literal `className` in the shipped UI (was test/v2-149.test.ts, "every class is written out whole").
 * A module's Tailwind finds a class in this package's dist only when the whole name is written there; a class
 * built in a template literal (`className={\`p-\${n}\`}`) is never generated, and the UI draws unstyled. Use `cn()`
 * with whole names.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import type { Guard } from './guard.ts'

const SRC = join(import.meta.dir, '..', '..', 'src')
/** `className={\`…\`}` in JSX, `className: \`…\`` in createElement props. */
const TEMPLATE = /\bclassName\s*(?:=\s*\{\s*|:\s*)`/

function ui(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return ui(path)
    return /\.tsx?$/.test(entry.name) ? [path] : []
  })
}

export const classNameGuard: Guard = {
  name: 'no template-literal className in the shipped UI',
  replaces: 'test/v2-149.test.ts ("every class is written out whole")',
  check() {
    const wrong: string[] = []
    for (const file of ui(SRC)) {
      readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
        if (TEMPLATE.test(line)) wrong.push(`src/${relative(SRC, file)}:${i + 1}: a className built in a template literal; write each class whole.`)
      })
    }
    return wrong
  },
}
