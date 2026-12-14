import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { bodiesOf, checkCopies, copiedLines, copiesAbove, copiesFail, copiesJson, findCopies, moduleBodies, programOf, readCopiesRecord, saidCopies } from '../src/check/copies.js'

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

describe('the copied lines', () => {
  const module = (name: string, text: string) => ({ module: name, sources: [{ path: 'live.ts', text }] })
  const NAMES = ['a', 'b', 'c', 'd', 'e']
  /** Near copies of one body: `shared` lines every module has, then `own` lines only that module has. */
  const copies = (shared: number, own: number, names = NAMES) =>
    findCopies(
      moduleBodies(
        names.map((name) => {
          const common = Array.from({ length: shared }, (_, i) => `  const s${i} = ${i}`)
          const mine = Array.from({ length: own }, (_, i) => `  const ${name}own${i} = ${i}`)
          return module(`m${name}`, fn('Runs', [...common, ...mine].join('\n')))
        }),
        [],
      ),
    )
  const body = (module: string, lines: string[], path = 'f.ts', line = 1) => ({ module, path, line, lines })
  const run = (n: number, tag = 'l') => Array.from({ length: n }, (_, i) => `${tag}${i}`)

  test('a run of 8 or more lines another module has is copied, beyond its first occurrence; shorter, or in one module, is not', () => {
    expect(copiedLines([body('a', run(10)), body('b', run(10))]).copied).toBe(10)
    expect(copiedLines([body('a', run(10)), body('b', run(10)), body('c', run(10))]).copied).toBe(20)
    expect(copiedLines([body('a', run(7)), body('b', run(7))]).copied).toBe(0)
    expect(copiedLines([body('a', run(10)), body('a', run(10), 'g.ts')]).copied).toBe(0)
    expect(copiedLines([body('a', run(10)), body('b', [...run(10), 'own', 'lines'])]).perBody).toEqual([0, 10])
  })

  test('a line covered by many copies counts once; a run split across a file’s bodies is still one run', () => {
    const long = run(20)
    expect(copiedLines([body('a', long), body('b', long.slice(0, 12)), body('b', long.slice(8), 'g.ts')]).copied).toBe(24)
    expect(copiedLines([body('a', long), body('b', long.slice(0, 10), 'f.ts', 1), body('b', long.slice(10), 'f.ts', 30)]).copied).toBe(20)
  })

  test('the same input gives the same number, and the first occurrence is the first module given', () => {
    const bodies = [body('a', [...run(10), 'x']), body('b', run(12)), body('c', [...run(9), ...run(9, 'k')]), body('d', run(9, 'k'))]
    const once = copiedLines(bodies)
    expect(copiedLines(bodies)).toEqual(once)
    expect(once.perBody[0]).toBe(0)
    expect(copiedLines([bodies[1]!, bodies[0]!]).perBody).toEqual([0, 10])
  })

  test('an exact group: the same as its count', () => {
    const long = fn('long', lines(8))
    const found = findCopies(moduleBodies([module('a', long), module('b', long), module('c', long)], []))
    expect(found).toMatchObject({ count: 20, copied: 20 })
    expect(found.groups[0]!.copied).toBe(20)
  })

  test('a near group: the copied lines only, never a module’s own', () => {
    const found = copies(1000, 50)
    expect(found.groups.map((one) => [one.kind, one.bodies.length])).toEqual([['near', 5]])
    expect(found.count).toBe(4 * 1052) // the four variants but the longest, header and brace included
    expect(found.copied).toBe(4 * 1001) // the header and the shared run, four times over; the own lines and the lone brace are not
    expect(found.copiedFiles.map((one) => [one.module, one.copied])).toEqual(['mb', 'mc', 'md', 'me'].map((m) => [m, 1001]))
  })

  test('five near copies, 200 copied lines removed from each: both fall by 800', () => {
    const before = copies(1000, 50)
    const after = copies(800, 50)
    expect(before.count - after.count).toBe(800)
    expect(before.copied - after.copied).toBe(800)
  })

  test('five near copies, 200 copied lines each replaced by the module’s own: the count does not move, the copied lines fall by 800', () => {
    const before = copies(2000, 100)
    const after = copies(1800, 300)
    expect(after.groups.map((one) => [one.kind, one.bodies.length])).toEqual([['near', 5]])
    expect(after.count).toBe(before.count)
    expect(before.copied - after.copied).toBe(800)
  })

  test('the cliff: at 0.86 a near copy counts whole, at 0.84 nothing; the copied lines move by the two lines that changed', () => {
    const above = copies(84, 14, ['a', 'b']) // Dice (84 + 2) / (98 + 2) = 0.86
    const below = copies(82, 16, ['a', 'b']) // (82 + 2) / (98 + 2) = 0.84
    expect(above.count).toBe(100)
    expect(below.count).toBe(0)
    expect(above.copied).toBe(85)
    expect(below.copied).toBe(83)
  })

  test('an allowed body takes no part in the copied lines', () => {
    const long = fn('long', lines(8))
    expect(findCopies(moduleBodies([module('a', long), module('b', long)], []), [{ name: 'long', reason: 'a program’s own' }])).toMatchObject({ count: 0, copied: 0 })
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
    const said = saidCopies({ groups: [], exact: 5, near: 4, count: 9, copied: 8, copiedFiles: [], allowed: 0, recorded: 10 })
    expect(said).toContain('9 redundant lines')
    expect(said).toContain('8 copied lines, recorded none')
    expect(said).toContain('lower `count` to 9')
    expect(saidCopies({ groups: [], exact: 11, near: 0, count: 11, copied: 11, copiedFiles: [], allowed: 0, recorded: 10 })).toContain('FAILS check:copies')
  })

  test('a record with `copied` holds both; one that rises fails, and says which', () => {
    expect(readCopiesRecord({ modules: ['o/a'], count: 3, copied: 2, allow: [] }).copied).toBe(2)
    expect(readCopiesRecord({ modules: ['o/a'], count: 3 }).copied).toBeUndefined()
    expect(() => readCopiesRecord({ modules: ['o/a'], count: 3, copied: 1.5 })).toThrow('`copied`')
    expect(copiesAbove({ count: 10, recorded: 10, copied: 9, recordedCopied: 8 })).toEqual(['copied'])
    expect(copiesAbove({ count: 11, recorded: 10, copied: 8, recordedCopied: 9 })).toEqual(['count'])
    expect(copiesAbove({ count: 11, recorded: 10, copied: 9, recordedCopied: 8 })).toEqual(['count', 'copied'])
    expect(copiesAbove({ count: 10, recorded: 10, copied: 999, recordedCopied: null })).toEqual([])
    const lowerOneRaiseOther = { groups: [], exact: 9, near: 0, count: 9, copied: 9, copiedFiles: [], allowed: 0, recorded: 10, recordedCopied: 8 }
    expect(copiesFail(lowerOneRaiseOther)).toBe(true)
    const said = saidCopies(lowerOneRaiseOther)
    expect(said).toContain('FAILS check:copies: the copied lines are 1 more than recorded')
    expect(said).not.toContain('the count is')
    expect(saidCopies({ ...lowerOneRaiseOther, copied: 7 })).toContain('lower `count` to 9 and `copied` to 7')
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
      expect(found).toMatchObject({ count: 12, copied: 12, recorded: 100, recordedCopied: null })
      expect(copiesJson(found)).toMatchObject({ count: 12, copied: 12, above: [], groups: [{ kind: 'exact', name: 'same', redundant: 12, copied: 12 }] })
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
