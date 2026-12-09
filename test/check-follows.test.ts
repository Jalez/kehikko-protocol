import { afterAll, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { checkModuleAddresses } from '../src/check/addresses.ts'
import { checkDoorConfig } from '../src/check/door-config.ts'
import { builtForModules, sourcesOf } from '../src/check/parts.ts'
import { checkModuleServing } from '../src/check/serving.ts'

/*
 * 2.153.0. The checks that judge a module's code as a whole read the code of the packages built for
 * modules it depends on (a package naming this protocol as a peer), so code moved into one is still
 * judged, and a module whose code is partly there still passes.
 */

const made: string[] = []
afterAll(() => {
  for (const dir of made) rmSync(dir, { recursive: true, force: true })
})

const put = (root: string, files: Record<string, string>) => {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
}

/** A module depending on a package built for modules (`shared`), one that is not (`other`), and the protocol. */
const module = (shared: Record<string, string> = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'kehikot-check-follows-'))
  made.push(dir)
  put(dir, {
    'package.json': JSON.stringify({ name: 'm', dependencies: { shared: 'git+x', other: '1' }, devDependencies: { 'kehikot-module-protocol': 'git+y' } }),
    'server.ts': 'export const own = 1\n',
    'node_modules/shared/package.json': JSON.stringify({ name: 'shared', peerDependencies: { 'kehikot-module-protocol': '>=2 <3' } }),
    'node_modules/shared/src/serve/one.ts': 'export const shared = 1\n',
    'node_modules/shared/dist/serve/one.js': 'export const built = 1\n',
    'node_modules/shared/test/one.test.ts': 'fetch("./api/x")\n',
    'node_modules/other/package.json': JSON.stringify({ name: 'other' }),
    'node_modules/other/src/x.ts': 'fetch("./api/other")\n',
    'node_modules/kehikot-module-protocol/package.json': JSON.stringify({ name: 'kehikot-module-protocol', peerDependencies: { 'kehikot-module-protocol': '*' } }),
    'node_modules/kehikot-module-protocol/src/y.ts': 'fetch("./api/protocol")\n',
    ...Object.fromEntries(Object.entries(shared).map(([path, text]) => [`node_modules/shared/src/${path}`, text])),
  })
  return dir
}

describe('the packages built for modules', () => {
  test('are the dependencies that name the protocol as a peer, never the protocol itself, by their src/', () => {
    const dir = module()
    expect(builtForModules(dir)).toEqual([join(dir, 'node_modules', 'shared', 'src')])
  })

  test('are read only when asked: their source, not their build or tests', () => {
    const dir = module()
    expect(sourcesOf(dir).map((one) => one.path)).toEqual(['server.ts'])
    expect(sourcesOf(dir, { follow: true }).map((one) => one.path)).toEqual(['server.ts', 'node_modules/shared/src/serve/one.ts'])
  })

  test('a module with no package.json, or one not installed, follows nothing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kehikot-check-follows-'))
    made.push(dir)
    expect(builtForModules(dir)).toEqual([])
    put(dir, { 'package.json': JSON.stringify({ dependencies: { shared: '1' } }) })
    expect(builtForModules(dir)).toEqual([])
  })
})

describe('the checks follow them', () => {
  test('check:door-config fails a raw door spelt in the shared code', () => {
    const dir = module({ 'serve/doors.ts': 'export const config = { mcpServers: { a: { url: `http://127.0.0.1:${port}/mcp` } } }\n' })
    const check = checkDoorConfig(dir)
    expect(check.failures).toHaveLength(1)
    expect(check.failures[0]).toStartWith('node_modules/shared/src/serve/doors.ts:1:')
  })

  test('check:addresses fails a raw relative address in the shared page code, and nothing in a package that is not for modules', () => {
    expect(checkModuleAddresses(module()).failures).toEqual([])
    const check = checkModuleAddresses(module({ 'page/ask.ts': 'export const ask = () => fetch("./api/health")\n' }))
    expect(check.failures.map((one) => one.split(':')[0])).toEqual(['node_modules/shared/src/page/ask.ts'])
  })

  test('check:serving fails a server the shared code binds without the protocol', () => {
    expect(checkModuleServing(module()).failures).toEqual([])
    const check = checkModuleServing(module({ 'serve/listen.ts': 'export const s = Bun.serve({ port: 4100, fetch: () => new Response() })\n' }))
    expect(check.failures.join('\n')).toContain('node_modules/shared/src/serve/listen.ts')
  })
})
