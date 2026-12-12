import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { marked, pureAt } from '../dev/pure.ts'

describe('top-level calls marked pure in dist/ (dev/pure.ts)', () => {
  test('a schema built at load is marked; a call inside a function is not', () => {
    const source = "export const a = z.object({ b: z.string() }).strict()\nexport function f() { return z.number() }\nconst c = new Set(['x'])\n"
    const out = marked(source)
    expect(out).toContain('/*#__PURE__*/ z.object({ b: /*#__PURE__*/ z.string() }).strict()')
    expect(out).toContain('return z.number()')
    expect(out).toContain('/*#__PURE__*/ new Set')
  })

  test('marking twice changes nothing', () => {
    const once = marked('export const a = z.string().min(1)\n')
    expect(marked(once)).toBe(once)
    expect(pureAt(once)).toEqual([])
  })

  test('the committed dist/ is marked, and the files that act on load are not', () => {
    const methods = readFileSync(join(import.meta.dir, '..', 'dist', 'methods.js'), 'utf8')
    expect(methods).toContain('/*#__PURE__*/')
    expect(pureAt(methods)).toEqual([])
    const mailbox = readFileSync(join(import.meta.dir, '..', 'dist', 'client', 'mailbox.js'), 'utf8')
    expect(mailbox).not.toContain('/*#__PURE__*/')
  })
})
