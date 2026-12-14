import { describe, expect, test } from 'bun:test'
import { heapStats } from 'bun:jsc'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { z } from '../src/zod.ts'
import { manifestSchema } from '../src/index.ts'

/*
 * `src/zod.ts`: every schema of this package is built with its methods bound on first use, not in zod's
 * constructor. Built eagerly, ~4,300 schemas held ~107,000 functions and ~12 MB in every process that
 * imported this package.
 */

const functions = () => {
  Bun.gc(true)
  return (heapStats().objectTypeCounts as Record<string, number>).Function ?? 0
}
const own = (object: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(object, key)

describe('schemas bind their methods on first use (src/zod.ts)', () => {
  test('building schemas makes almost no functions', () => {
    const before = functions()
    const kept = Array.from({ length: 1000 }, () => z.object({ a: z.string().optional(), b: z.number() }))
    expect(kept).toHaveLength(1000)
    /* Eagerly bound: ~25 per schema, 4 schemas each, so ~100,000. Now: the few an object's shape holds. */
    expect(functions() - before).toBeLessThan(10_000)
  })

  test('a schema holds no bound method until one is read, then keeps the same one', () => {
    const schema = z.string()
    expect(own(schema, 'parse')).toBe(false)
    const { parse } = schema
    expect(own(schema, 'parse')).toBe(true)
    expect(schema.parse).toBe(parse)
    expect(parse('x')).toBe('x')
    expect(['a', 'b'].map((one) => parse(one))).toEqual(['a', 'b'])
  })

  test('parsing, async parsing, its alias and the standard schema interface', async () => {
    const schema = z.string().transform(async (s) => s.length)
    expect(await schema.parseAsync('abc')).toBe(3)
    expect((await schema.spa('ab')).success).toBe(true)
    const { safeParse } = z.object({ a: z.string() })
    expect(safeParse({ a: 1 }).success).toBe(false)
    const standard = z.number()['~standard']
    expect(standard.vendor).toBe('zod')
    expect(await standard.validate(1)).toEqual({ value: 1 })
  })

  test('the chained builders, and the methods zod’s own subclasses define', () => {
    expect(z.string().default('d').parse(undefined)).toBe('d')
    expect(z.string().nullish().isOptional()).toBe(true)
    expect(z.string().nullable().isNullable()).toBe(true)
    expect(z.string().describe('said').description).toBe('said')
    expect(z.string().or(z.number()).parse(2)).toBe(2)
    expect(z.number().array().parse([1, 2])).toEqual([1, 2])
    expect(z.string().refine((s) => s.length > 1).safeParse('a').success).toBe(false)
    expect(z.string().catch('c').parse(5)).toBe('c')
    const extended = z.object({ a: z.string() }).extend({ b: z.number() }).partial().strict()
    expect(extended.parse({ b: 1 })).toEqual({ b: 1 })
    expect(z.string().transform((s) => s.length).innerType()).toBeInstanceOf(z.ZodString)
    expect(z.string().min(2).optional().unwrap().safeParse('a').success).toBe(false)
  })

  test('assigning a method on one schema changes only that one', () => {
    const one = z.string()
    const other = z.string()
    one.parse = (() => 'mine') as typeof one.parse
    expect(one.parse('x')).toBe('mine')
    expect(other.parse('x')).toBe('x')
  })

  test('a subclass made outside zod that overrides a method keeps it bound, as before', () => {
    class Shouting extends z.ZodString {
      override parse(data: unknown): string {
        return super.parse(data).toUpperCase()
      }
    }
    const { parse } = new Shouting({ ...z.string()._def })
    expect(parse('hey')).toBe('HEY')
  })

  test('the package’s own schemas parse as before', () => {
    expect(manifestSchema.safeParse({}).success).toBe(false)
  })

  test('every file of the package takes z from src/zod.ts', () => {
    const offenders: string[] = []
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name)
        if (entry.isDirectory()) walk(path)
        else if (/\.tsx?$/.test(entry.name) && path !== join(SRC, 'zod.ts') && /^import \{[^}]*\bz\b[^}]*\} from 'zod'/m.test(readFileSync(path, 'utf8'))) offenders.push(path)
      }
    }
    walk(SRC)
    expect(offenders).toEqual([])
  })
})

const SRC = join(import.meta.dir, '..', 'src')
const ROOT = join(import.meta.dir, '..')

describe('a zod that no longer binds in its constructor (a host that patched it, Jalez/kehikko#819)', () => {
  test('is left alone: nothing is installed, and its schemas answer as its own patch made them', () => {
    const dir = mkdtempSync(join(tmpdir(), 'protocol-patched-zod-'))
    try {
      /* zod as the host's patch leaves it: the constructor binds nothing. */
      cpSync(join(ROOT, 'node_modules', 'zod'), join(dir, 'node_modules', 'zod'), { recursive: true })
      for (const file of ['v3/types.js', 'v3/types.cjs']) {
        const path = join(dir, 'node_modules', 'zod', file)
        const source = readFileSync(path, 'utf8')
        const stripped = source.replace(/^ {8}this\.(\w+) = this\.\1\.bind\(this\);\n/gm, '')
        expect(stripped).not.toBe(source)
        writeFileSync(path, stripped)
      }
      mkdirSync(join(dir, 'src'))
      cpSync(join(SRC, 'zod.ts'), join(dir, 'src', 'zod.ts'))
      writeFileSync(
        join(dir, 'probe.ts'),
        [
          "import { ZodType } from 'zod'",
          "import { z } from './src/zod.ts'",
          "const installed = Object.prototype.hasOwnProperty.call(ZodType.prototype, Symbol.for('kehikot-module-protocol.lazy-bound'))",
          "const accessor = Object.getOwnPropertyDescriptor(ZodType.prototype, 'parse')?.get !== undefined",
          "const schema = z.object({ a: z.string().optional() })",
          "console.log(JSON.stringify({ installed, accessor, parsed: schema.parse({ a: 'x' }), refused: schema.safeParse({ a: 1 }).success }))",
        ].join('\n'),
      )
      const run = Bun.spawnSync([process.execPath, 'probe.ts'], { cwd: dir, stdout: 'pipe', stderr: 'pipe' })
      expect(run.stderr.toString()).toBe('')
      expect(JSON.parse(run.stdout.toString())).toEqual({ installed: false, accessor: false, parsed: { a: 'x' }, refused: false })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
