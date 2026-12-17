import { describe, expect, test } from 'bun:test'
import { TRY_LIMITS, tryPathMatches, tryRecipeSchema, tryViewSchema } from '../src/index.ts'

const base = { version: 1, processes: [{ name: 'web', start: 'bunx vite --port "$PORT"' }] }

describe('2.189.0 the files a try view concerns: paths', () => {
  test('absent or empty: the view concerns every change', () => {
    expect(tryViewSchema.parse({ name: 'App', process: 'web' }).paths).toBeUndefined()
    expect(tryViewSchema.parse({ name: 'App', process: 'web', paths: [] }).paths).toEqual([])
  })

  test('a view carries its globs, as written', () => {
    const recipe = tryRecipeSchema.parse({ ...base, views: [{ name: 'Inbox', process: 'web', path: '/inbox', paths: ['src/canvas/Inbox*.tsx', 'server/inbox/**'] }] })
    expect(recipe.views[0]!.paths).toEqual(['src/canvas/Inbox*.tsx', 'server/inbox/**'])
  })

  test('a glob is a path from the repository root: no leading /, no .., one line', () => {
    const view = (glob: string) => tryViewSchema.safeParse({ name: 'A', process: 'web', paths: [glob] }).success
    expect(view('src/**/*.ts')).toBe(true)
    expect(view('/src/a.ts')).toBe(false)
    expect(view('src/../secret')).toBe(false)
    expect(view('src/a\nb')).toBe(false)
    expect(view('')).toBe(false)
    expect(view('a'.repeat(TRY_LIMITS.PATH + 1))).toBe(false)
  })

  test('at most TRY_LIMITS.VIEW_PATHS globs', () => {
    const paths = Array.from({ length: TRY_LIMITS.VIEW_PATHS + 1 }, (_, at) => `src/${at}/**`)
    expect(tryViewSchema.safeParse({ name: 'A', process: 'web', paths: paths.slice(1) }).success).toBe(true)
    expect(tryViewSchema.safeParse({ name: 'A', process: 'web', paths }).success).toBe(false)
  })

  test('tryPathMatches: * within a part, ** across parts, ? one character', () => {
    expect(tryPathMatches('src/canvas/Inbox*.tsx', 'src/canvas/InboxRow.tsx')).toBe(true)
    expect(tryPathMatches('src/canvas/*.tsx', 'src/canvas/deep/Row.tsx')).toBe(false)
    expect(tryPathMatches('server/inbox/**', 'server/inbox/store/rows.ts')).toBe(true)
    expect(tryPathMatches('server/inbox/**', 'server/inbox.ts')).toBe(false)
    expect(tryPathMatches('**/*.css', 'styles.css')).toBe(true)
    expect(tryPathMatches('**/*.css', 'src/a/b.css')).toBe(true)
    expect(tryPathMatches('src/**/test.ts', 'src/test.ts')).toBe(true)
    expect(tryPathMatches('a?.ts', 'ab.ts')).toBe(true)
    expect(tryPathMatches('a?.ts', 'a/.ts')).toBe(false)
    expect(tryPathMatches('README.md', 'README.md')).toBe(true)
    expect(tryPathMatches('README.md', 'docs/README.md')).toBe(false)
    expect(tryPathMatches('a.(b)+[c].ts', 'a.(b)+[c].ts')).toBe(true)
  })
})
