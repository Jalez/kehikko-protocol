import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { bodiesOf, checkCopies, copiesFail, findCopies, moduleBodies, programOf, readCopiesRecord, saidCopies } from '../src/check/copies.js'

/**
 * `bun run check:copies`: the code the agent modules hold in more than one copy, as a count the agent
 * kit records and that may only go down.
 */

const lines = (n: number, tag = 'x') => Array.from({ length: n }, (_, i) => `  const ${tag}${i} = ${i}`).join('\n')
const fn = (name: string, body: string) => `export function ${name}() {\n${body}\n}\n`

describe('the bodies of a file', () => {
  test('a line at the margin and what is under it; comments and imports are not bodies', () => {
    const text = [
      "import { a } from 'a'",
      "export { b } from './b.ts'",
      '/** A comment that says a lot. */',
      'export const one = 1',
      '',
      'export function two(x: number) {',
      '  // a note',
      '  return x',
      '}',
      'class Three {',
      '  /* inside */ go() {}',
      '}',
    ].join('\n')
    const bodies = bodiesOf(text)
    expect(bodies.map((one) => [one.name, one.line, one.lines])).toEqual([
      ['one', 4, ['export const one = 1']],
      ['two', 6, ['export function two(x: number) {', 'return x', '}']],
      ['Three', 10, ['class Three {', 'go() {}', '}']],
    ])
  })

  test('a program’s name, in any case, is one placeholder, so a copy that only says another name is a copy', () => {
    const [a] = bodiesOf("const said = 'claude: put away'", ['claude', 'codex'])
    const [b] = bodiesOf("const said = 'Codex: put away'", ['claude', 'codex'])
    expect(a!.lines).toEqual(b!.lines)
  })

  test('spaces do not tell copies apart', () => {
    expect(bodiesOf('const a =   1')[0]!.lines).toEqual(bodiesOf('const a = 1')[0]!.lines)
  })

  test('the program of a repository', () => {
    expect(programOf('Jalez/kehikko-claude')).toBe('claude')
  })
})

describe('copies across modules', () => {
  const module = (name: string, ...texts: string[]) => ({ module: name, sources: texts.map((text, i) => ({ path: `f${i}.ts`, text })) })

  test('the same body of 8 or more lines in two modules is an exact copy; shorter, or in one module, is not', () => {
    const long = fn('long', lines(8))
    const short = fn('short', lines(4))
    const bodies = moduleBodies([module('a', long, short, long), module('b', long, short)], [])
    const found = findCopies(bodies)
    expect(found.groups.map((one) => [one.kind, one.bodies.length, one.redundant])).toEqual([['exact', 3, 20]])
    expect(found.exact).toBe(20)
    expect(findCopies(moduleBodies([module('a', long, long)], [])).count).toBe(0)
  })

  test('bodies of 30 or more lines that differ a little are a near copy; the variants but the longest count', () => {
    const base = lines(40)
    const changed = base.replace('const x3 = 3', 'const y3 = 3').replace('const x7 = 7', 'const y7 = 7')
    const found = findCopies(moduleBodies([module('a', fn('big', base)), module('b', fn('big', changed))], []))
    expect(found.groups.map((one) => one.kind)).toEqual(['near'])
    expect(found.near).toBe(42)
    const other = findCopies(moduleBodies([module('a', fn('big', base)), module('b', fn('big', lines(40, 'z')))], []))
    expect(other.count).toBe(0)
  })

  test('an allowance by hash or by name keeps a copy out of the count, and is counted as allowed', () => {
    const long = fn('long', lines(8))
    const bodies = moduleBodies([module('a', long), module('b', long)], [])
    expect(findCopies(bodies, [{ name: 'long', reason: 'a program’s own' }])).toMatchObject({ count: 0, allowed: 1 })
    expect(findCopies(bodies, [{ hash: bodies[0]!.hash, reason: 'a program’s own' }])).toMatchObject({ count: 0, allowed: 1 })
  })
})

describe('the record', () => {
  test('modules as owner/repo, a whole count, and a reason for every allowance', () => {
    expect(readCopiesRecord({ modules: ['o/a'], count: 3, allow: [{ name: 'x', reason: 'why' }] }).count).toBe(3)
    for (const bad of [null, { modules: [], count: 1 }, { modules: ['a'], count: 1 }, { modules: ['o/a'], count: -1 }, { modules: ['o/a'], count: 1, allow: [{ name: 'x' }] }, { modules: ['o/a'], count: 1, allow: [{ reason: 'r' }] }]) {
      expect(() => readCopiesRecord(bad)).toThrow()
    }
  })

  test('fails above the record, passes at or below it and says to lower it', () => {
    expect(copiesFail({ count: 11, recorded: 10 })).toBe(true)
    expect(copiesFail({ count: 10, recorded: 10 })).toBe(false)
    const said = saidCopies({ groups: [], exact: 5, near: 4, count: 9, allowed: 0, recorded: 10 })
    expect(said).toContain('9 redundant lines')
    expect(said).toContain('lower `count`')
    expect(saidCopies({ groups: [], exact: 11, near: 0, count: 11, allowed: 0, recorded: 10 })).toContain('FAILS check:copies')
  })
})

describe('module directories', () => {
  test('reads every script file, tests included, never node_modules or a build', () => {
    const root = mkdtempSync(join(tmpdir(), 'copies-'))
    try {
      for (const name of ['kehikko-a', 'kehikko-b']) {
        const dir = join(root, name)
        for (const sub of ['test', 'node_modules/x', 'dist']) mkdirSync(join(dir, sub), { recursive: true })
        writeFileSync(join(dir, 'test', 'one.test.ts'), fn('same', lines(10)))
        writeFileSync(join(dir, 'node_modules', 'x', 'index.ts'), fn('dep', lines(10)))
        writeFileSync(join(dir, 'dist', 'built.js'), fn('built', lines(10)))
      }
      const found = checkCopies({ modules: ['o/kehikko-a', 'o/kehikko-b'], count: 100, allow: [] }, [
        { repo: 'o/kehikko-a', dir: join(root, 'kehikko-a') },
        { repo: 'o/kehikko-b', dir: join(root, 'kehikko-b') },
      ])
      expect(found.groups.map((one) => one.bodies.map((body) => `${body.module}:${body.path}`))).toEqual([['a:test/one.test.ts', 'b:test/one.test.ts']])
      expect(found).toMatchObject({ count: 12, recorded: 100 })
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
