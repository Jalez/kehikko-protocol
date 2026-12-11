import { describe, expect, test } from 'bun:test'

import { SCRATCH_LOCATIONS, TRY_RECIPE_FILE, TRY_RECIPE_FILES, scratchEnv, tryRecipeSchema } from '../src/index.js'

/** 2.169.0: a recipe committed outside `.kehikot/`, shared build caches, files a person is shown, Try it's own store on scratch. */
const base = { version: 1, processes: [{ name: 'app', start: 'bun run dev' }] }

describe('2.169.0 the try recipe, more', () => {
  test('two committed places, the module folder first', () => {
    expect(TRY_RECIPE_FILES).toEqual([TRY_RECIPE_FILE, 'kehikot.try.json'])
  })

  test('cache: variables of build caches, as names', () => {
    expect(tryRecipeSchema.parse({ ...base, cache: ['TURBO_CACHE_DIR'] }).cache).toEqual(['TURBO_CACHE_DIR'])
    expect(tryRecipeSchema.parse(base).cache).toEqual([])
    expect(tryRecipeSchema.safeParse({ ...base, cache: ['not a name'] }).success).toBe(false)
  })

  test('files: a name and a path under {scratch} or {root}, never ..', () => {
    const file = { name: 'Admin credentials', path: '{scratch}/home/.app/admin.txt' }
    expect(tryRecipeSchema.parse({ ...base, files: [file] }).files).toEqual([file])
    expect(tryRecipeSchema.parse(base).files).toEqual([])
    expect(tryRecipeSchema.safeParse({ ...base, files: [{ name: 'x', path: '/etc/passwd' }] }).success).toBe(false)
    expect(tryRecipeSchema.safeParse({ ...base, files: [{ name: 'x', path: '{scratch}/../../etc/passwd' }] }).success).toBe(false)
  })

  test('Try it’s own store is a scratch location', () => {
    expect(SCRATCH_LOCATIONS.map((one) => one.variable)).toContain('KEHIKOT_TRY_DIR')
    expect(scratchEnv('/s').KEHIKOT_TRY_DIR).toBe('/s/kehikot/try')
  })
})
