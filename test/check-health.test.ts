import { afterEach, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { cyclesOf, FILE_LINES, FUNCTION_LINES, healthFails, healthRecordText, isTestPath, measureHealth, parseHealthRecord, saidHealth, type HealthCounts } from '../src/check/health.js'

/** `bun run check:health`: five smells of a repository, each a number that may only go down. */

const made: string[] = []
afterEach(() => made.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })))

function repo(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'kehikot-health-'))
  made.push(dir)
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
  }
  return dir
}

const zero: HealthCounts = { files: 0, functions: 0, cycles: 0, unused: 0, any: 0 }
const body = (n: number) => Array.from({ length: n }, (_, i) => `  const v${i} = ${i}`).join('\n')

describe('what is measured', () => {
  test('a file over the limit, but not a test', () => {
    const long = Array.from({ length: FILE_LINES + 1 }, (_, i) => `const x${i} = ${i}`).join('\n')
    const dir = repo({ 'big.ts': long, 'small.ts': 'const a = 1\n', 'test/big.test.ts': long })
    const health = measureHealth(dir)
    expect(health.counts.files).toBe(1)
    expect(health.findings.find((one) => one.measure === 'files')?.at).toBe('big.ts')
  })

  test('a function whose body is over the limit, nested ones on their own; arrows and methods too', () => {
    const dir = repo({
      'fns.ts': [
        `function long() {\n${body(FUNCTION_LINES)}\n}`,
        `function short() {\n${body(3)}\n}`,
        `const arrow = () => {\n${body(FUNCTION_LINES)}\n}`,
        `class K {\n  method() {\n${body(FUNCTION_LINES)}\n  }\n}`,
        'long(); short(); arrow(); new K()',
      ].join('\n'),
    })
    const found = measureHealth(dir).findings.filter((one) => one.measure === 'functions').map((one) => one.what.split(',')[0])
    expect(found).toEqual(['long', 'arrow', 'method'])
  })

  test('an import cycle, once per group; a type-only import is no edge', () => {
    const dir = repo({
      'a.ts': "import { b } from './b.ts'\nexport const a = () => b\n",
      'b.ts': "import { a } from './a.js'\nexport const b = () => a\n",
      'c.ts': "import type { D } from './d.ts'\nexport type C = D\n",
      'd.ts': "import type { C } from './c.ts'\nexport type D = C | 1\n",
    })
    const cycles = measureHealth(dir).findings.filter((one) => one.measure === 'cycles')
    expect(cycles.map((one) => one.what)).toEqual(['a.ts → b.ts'])
  })

  test('cyclesOf finds each strongly connected group and a file that imports itself', () => {
    const edges = new Map([['a', ['b']], ['b', ['c']], ['c', ['a']], ['d', ['d']], ['e', ['a']]])
    expect(cyclesOf(edges)).toEqual([['a', 'b', 'c'], ['d']])
  })

  test('a path alias from tsconfig.json is followed', () => {
    const dir = repo({
      'tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
      'src/a.ts': "import { b } from '@/b.ts'\nexport const a = () => b\n",
      'src/b.ts': "import { a } from '@/a.ts'\nexport const b = () => a\n",
    })
    expect(measureHealth(dir).counts.cycles).toBe(1)
  })

  test("a nested project's alias is read from its own tsconfig.json", () => {
    const dir = repo({
      'tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
      'template/tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
      'template/src/app.ts': "import { part } from '@/parts/menu'\nconsole.log(part)\n",
      'template/src/parts/menu.ts': 'export const part = 1\n',
    })
    expect(measureHealth(dir).findings.filter((one) => one.measure === 'unused')).toEqual([])
  })

  test('an exported value nothing uses is dead; a test, its own file, an entry point or a whole import keeps it', () => {
    const dir = repo({
      'package.json': JSON.stringify({ main: './dist/index.js' }),
      'src/index.ts': 'export const api = 1\n',
      'lib.ts': 'export const dead = 1\nexport const tested = 2\nexport const ownUse = 3\nexport const used = 4\nexport type T = 1\nconsole.log(ownUse)\n',
      'all.ts': 'export const whole = 1\n',
      'user.ts': "import { used } from './lib.ts'\nimport * as all from './all.ts'\nconsole.log(used, all)\n",
      'test/lib.test.ts': "import { tested } from '../lib.ts'\nconsole.log(tested)\n",
    })
    const unused = measureHealth(dir).findings.filter((one) => one.measure === 'unused')
    expect(unused.map((one) => one.what)).toEqual(['dead'])
    expect(unused[0]?.at).toBe('lib.ts:1')
  })

  test('any written out counts in source, not in tests; dist and node_modules are not read', () => {
    const dir = repo({
      'a.ts': 'export const f = (x: any): any[] => [x]\n',
      'test/a.test.ts': 'const y: any = 1\n',
      'dist/a.js': 'const z: any = 1\n',
      'node_modules/p/a.ts': 'const z: any = 1\n',
      'types.d.ts': 'declare const q: any\n',
    })
    expect(measureHealth(dir).counts.any).toBe(2)
  })

  test('what a test is', () => {
    expect(['test/a.ts', 'src/__tests__/b.tsx', 'c.test.ts', 'd.spec.mjs'].every(isTestPath)).toBe(true)
    expect(['src/testing.ts', 'latest.ts', 'contest/a.ts'].some(isTestPath)).toBe(false)
  })
})

describe('the record', () => {
  test('written in a fixed order and read back; a missing or broken number is refused', () => {
    const counts = { files: 3, functions: 2, cycles: 1, unused: 4, any: 0 }
    expect(parseHealthRecord(healthRecordText(counts))).toEqual(counts)
    expect(() => parseHealthRecord('{ "files": 1 }')).toThrow('"functions"')
    expect(() => parseHealthRecord('{ "files": -1, "functions": 0, "cycles": 0, "unused": 0, "any": 0 }')).toThrow('"files"')
  })

  test('above the record fails and names what is above; below says to lower it', () => {
    const health = { counts: { ...zero, any: 2, files: 1 }, findings: [{ measure: 'any' as const, at: 'a.ts:1', what: 'any' }, { measure: 'any' as const, at: 'a.ts:2', what: 'any' }] }
    const record = { ...zero, any: 1, files: 3 }
    expect(healthFails(health, record, null)).toBe(true)
    const said = saidHealth(health, record, null)
    expect(said).toContain('Above the record: any 2 > 1')
    expect(said).toContain('a.ts:2')
    expect(said).toContain('Below the record: files')
    expect(healthFails(health, { ...record, any: 2 }, null)).toBe(false)
  })

  test('a record that went up against the base fails, even when the code is within it', () => {
    const health = { counts: { ...zero, unused: 5 }, findings: [] }
    const record = { ...zero, unused: 5 }
    expect(healthFails(health, record, { ...zero, unused: 4 })).toBe(true)
    expect(saidHealth(health, record, { ...zero, unused: 4 })).toContain('raised unused from 4 to 5')
    expect(healthFails(health, record, { ...zero, unused: 9 })).toBe(false)
  })

  test('no record fails and says how to write one', () => {
    expect(healthFails({ counts: zero, findings: [] }, null, null)).toBe(true)
    expect(saidHealth({ counts: zero, findings: [] }, null, null)).toContain('--write')
  })
})
