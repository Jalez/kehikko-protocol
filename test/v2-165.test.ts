import { describe, expect, test } from 'bun:test'

import {
  SCRATCH_LOCATIONS,
  SCRATCH_SWITCHES,
  TRY_RECIPE_FILE,
  fillPlaceholders,
  placeholdersIn,
  scratchDrops,
  scratchEnv,
  scratchFolders,
  serviceDescriptor,
  tryRecipeSchema,
  viewsOf,
  workQueueSchema,
} from '../src/index.js'

/** 2.165.0: the scratch locations, the try recipe, and a work queue's lease line. */
describe('2.165.0 scratch locations', () => {
  test('every location is moved by its own variable, under one root', () => {
    const variables = SCRATCH_LOCATIONS.map((one) => one.variable)
    expect(new Set(variables).size).toBe(variables.length)
    expect(variables[0]).toBe('HOME')
    for (const name of ['KEHIKOT_MODULES_DIR', 'KEHIKOT_FRAME_DB', 'KEHIKOT_INSTALLS_DIR', 'KEHIKOT_LOGS_DIR', 'CLAUDE_CONFIG']) {
      expect(variables).toContain(name)
    }
    for (const one of SCRATCH_LOCATIONS) expect(one.at.startsWith('/') || one.at.includes('..')).toBe(false)
  })

  test('scratchEnv points every location under the root, drops the host wiring and credentials, keeps the rest', () => {
    const env = scratchEnv('/tmp/s', {
      PATH: '/usr/bin',
      HOME: '/Users/real',
      KEHIKOT_ORIGINS: 'http://127.0.0.1:4181',
      KEHIKKO_PORT: '4180',
      KEHIKOT_MODULES_DIR: '/Users/real/x',
      GH_TOKEN: 'secret',
      CLAUDECODE: '1',
      LANG: 'C',
      GONE: undefined,
    })
    expect(env.PATH).toBe('/usr/bin')
    expect(env.LANG).toBe('C')
    expect(env.HOME).toBe('/tmp/s/home')
    expect(env.KEHIKOT_MODULES_DIR).toBe('/tmp/s/kehikot/modules')
    expect(env.KEHIKOT_FRAME_DB).toBe('/tmp/s/kehikot/frame.sqlite')
    expect(env.KEHIKOT_ORIGINS).toBeUndefined()
    expect(env.KEHIKKO_PORT).toBeUndefined()
    expect(env.GH_TOKEN).toBeUndefined()
    expect(env.CLAUDECODE).toBeUndefined()
    expect('GONE' in env).toBe(false)
    for (const [name, value] of Object.entries(SCRATCH_SWITCHES)) expect(env[name]).toBe(value)
    for (const one of SCRATCH_LOCATIONS) expect(env[one.variable]!.startsWith('/tmp/s/')).toBe(true)
  })

  test('a trailing slash on the root is the same root', () => {
    expect(scratchEnv('/tmp/s/').HOME).toBe('/tmp/s/home')
  })

  test('a relative root, or one with .., is refused', () => {
    expect(() => scratchEnv('tmp/s')).toThrow()
    expect(() => scratchEnv('/tmp/../etc')).toThrow()
    expect(() => scratchFolders('s')).toThrow()
  })

  test('scratchFolders: each folder, and each file’s folder, once', () => {
    const folders = scratchFolders('/tmp/s')
    expect(folders).toContain('/tmp/s/home')
    expect(folders).toContain('/tmp/s/kehikot')
    expect(folders).toContain('/tmp/s/kehikot/modules')
    expect(folders).not.toContain('/tmp/s/kehikot/frame.sqlite')
    expect(new Set(folders).size).toBe(folders.length)
  })

  test('scratchDrops', () => {
    expect(scratchDrops('KEHIKOT_HOST')).toBe(true)
    expect(scratchDrops('GITHUB_TOKEN')).toBe(true)
    expect(scratchDrops('PATH')).toBe(false)
  })
})

const host = {
  version: 1,
  install: ['bun install --frozen-lockfile'],
  processes: [
    { name: 'api', start: 'bun run server/server.ts' },
    { name: 'web', start: 'bunx vite --port "$PORT" --strictPort', env: { HOST_PORT: '{port:api}' } },
  ],
  views: [{ name: 'App', process: 'web' }],
}

describe('2.165.0 the try recipe', () => {
  test('the file is under the module folder .kehikot/try/', () => {
    expect(TRY_RECIPE_FILE).toBe('.kehikot/try/recipe.json')
  })

  test('a host’s recipe reads, with its defaults', () => {
    const recipe = tryRecipeSchema.parse(host)
    expect(recipe.processes[0]!.port).toBe('PORT')
    expect(recipe.processes[0]!.ready).toBe('/')
    expect(recipe.views[0]!.path).toBe('/')
    expect(recipe.data).toEqual([])
  })

  test('a value names only a process started before it', () => {
    const later = { ...host, processes: [host.processes[1]!, host.processes[0]!] }
    expect(tryRecipeSchema.safeParse(later).success).toBe(false)
  })

  test('within.* is known only with a within', () => {
    const module = {
      version: 1,
      processes: [{ name: 'module', start: 'bunx vite --port "$PORT"', env: { KEHIKOT_ORIGINS: '{origin:within.web}' } }],
      views: [{ name: 'In Kehikot', process: 'within.web' }],
    }
    expect(tryRecipeSchema.safeParse(module).success).toBe(false)
    const within = tryRecipeSchema.parse({ ...module, within: { repo: 'Jalez/kehikko' } })
    expect(within.within!.ref).toBe('main')
  })

  test('a view names a process there is', () => {
    expect(tryRecipeSchema.safeParse({ ...host, views: [{ name: 'App', process: 'nope' }] }).success).toBe(false)
  })

  test('names once, one version, one line', () => {
    expect(tryRecipeSchema.safeParse({ ...host, processes: [host.processes[0], host.processes[0]] }).success).toBe(false)
    expect(tryRecipeSchema.safeParse({ ...host, version: 2 }).success).toBe(false)
    expect(tryRecipeSchema.safeParse({ ...host, install: ['a\nb'] }).success).toBe(false)
    expect(tryRecipeSchema.safeParse({ ...host, views: [{ name: 'A', process: 'web', path: 'x' }] }).success).toBe(false)
  })

  test('viewsOf: the listed views, or the first process at /', () => {
    const recipe = tryRecipeSchema.parse({ ...host, views: [] })
    expect(viewsOf(recipe)).toEqual([{ name: 'App', process: 'api', path: '/' }])
  })

  test('placeholders', () => {
    expect(placeholdersIn('{port:api} {origin:within.web} {port:api} {scratch}')).toEqual(['api', 'within.web'])
    expect(fillPlaceholders('{port:api}|{origin:within.web}|{scratch}/db|{root}|{port:none}', { ports: { api: 5281, 'within.web': 5282 }, scratch: '/s', root: '/r' })).toBe(
      '5281|http://127.0.0.1:5282|/s/db|/r|{port:none}',
    )
  })
})

describe('2.165.0 a work queue’s lease line', () => {
  const queue = { name: 'Queue', run: { test: 'q run -- {command}' } }

  test('a lease line says where the command goes', () => {
    expect(workQueueSchema.parse({ ...queue, lease: 'q lease dev --label {label} -- sh -c {command}' }).lease).toContain('{command}')
    expect(workQueueSchema.safeParse({ ...queue, lease: 'q lease dev' }).success).toBe(false)
  })

  test('a queue without one leases nothing, and still reads', () => {
    expect(serviceDescriptor('work.queue', queue)?.lease).toBeUndefined()
  })
})
