import { afterEach, describe, expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { moduleDir, moduleFile } from '../src/index.js'
import { readRuns, rootModuleSpace, writeRuns } from '../src/serve/index.js'

/** 2.143.0: a moved module's kept flat runs are not read twice; `rootModuleSpace` is the Root-folder glue as one call. */

const made: string[] = []
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})
function project(onTree: boolean): string {
  const p = realpathSync(mkdtempSync(join(tmpdir(), 'kehikot-root-module-')))
  made.push(p)
  mkdirSync(join(p, '.kehikot', 'modules', 'host'), { recursive: true })
  if (onTree) writeFileSync(join(p, '.kehikot', 'modules', 'host', 'space.json'), '{}')
  return p
}
const run = (id: string, queuedAt: number) => ({ id, label: 'Suite', kind: 'tests', state: 'passed', queuedAt })

describe('readRuns after a module moved', () => {
  test('a flat folder whose module has moved.json in Root is the kept old copy and is not read', () => {
    const p = project(true)
    mkdirSync(join(p, '.kehikot', 'queue'), { recursive: true })
    writeFileSync(join(p, '.kehikot', 'queue', 'runs.json'), JSON.stringify({ version: 1, runs: [run('r1', 1)] }))
    const at = rootModuleSpace(p, 'kehikot.queue')
    expect(at).toEqual({ space: [], dir: moduleDir(p, 'kehikot.queue', [])! })
    writeRuns(p, 'kehikot.queue', [run('r1', 1), run('r2', 2)] as never, { space: [] })
    expect(readRuns(p).map((one) => [one.id, one.from])).toEqual([['r1', 'queue'], ['r2', 'queue']])
    /* The old file is kept untouched. */
    expect(existsSync(join(p, '.kehikot', 'queue', 'runs.json'))).toBe(true)
  })

  test('a flat folder of a module that has not moved is still read, beside a moved one', () => {
    const p = project(true)
    mkdirSync(join(p, '.kehikot', 'tests'), { recursive: true })
    writeFileSync(join(p, '.kehikot', 'tests', 'runs.json'), JSON.stringify({ version: 1, runs: [run('t1', 1)] }))
    mkdirSync(join(p, '.kehikot', 'queue'), { recursive: true })
    writeFileSync(join(p, '.kehikot', 'queue', 'runs.json'), JSON.stringify({ version: 1, runs: [run('q1', 1)] }))
    rootModuleSpace(p, 'kehikot.queue')
    expect(readRuns(p).map((one) => [one.id, one.from]).sort()).toEqual([['q1', 'queue'], ['t1', 'tests']])
  })
})

describe('rootModuleSpace', () => {
  test('before the host moved the project: the flat folder, space undefined, nothing moved', () => {
    const p = project(false)
    mkdirSync(join(p, '.kehikot', 'example'), { recursive: true })
    writeFileSync(join(p, '.kehikot', 'example', 'notes.json'), '{}')
    expect(rootModuleSpace(p, 'kehikot.example')).toEqual({ space: undefined, dir: moduleDir(p, 'kehikot.example')! })
    expect(existsSync(moduleDir(p, 'kehikot.example', [])!)).toBe(false)
  })

  test("on the tree: Root's folder, the flat one moved in once and kept", () => {
    const p = project(true)
    mkdirSync(join(p, '.kehikot', 'example'), { recursive: true })
    writeFileSync(join(p, '.kehikot', 'example', 'notes.json'), '{"a":1}')
    const at = rootModuleSpace(p, 'kehikot.example')
    expect(at).toEqual({ space: [], dir: moduleDir(p, 'kehikot.example', [])! })
    expect(readFileSync(moduleFile(p, 'kehikot.example', 'notes', [])!, 'utf8')).toBe('{"a":1}')
    expect(existsSync(join(p, '.kehikot', 'example', 'notes.json'))).toBe(true)
    /* Asked again: the same answer, nothing copied over what Root now holds. */
    writeFileSync(moduleFile(p, 'kehikot.example', 'notes', [])!, '{"a":2}')
    expect(rootModuleSpace(p, 'kehikot.example')).toEqual(at)
    expect(readFileSync(moduleFile(p, 'kehikot.example', 'notes', [])!, 'utf8')).toBe('{"a":2}')
  })

  test('on the tree with nothing to move: Root, switched', () => {
    const p = project(true)
    expect(rootModuleSpace(p, 'kehikot.example')).toEqual({ space: [], dir: moduleDir(p, 'kehikot.example', [])! })
    expect(existsSync(join(moduleDir(p, 'kehikot.example', [])!, 'moved.json'))).toBe(true)
  })

  test('a refused move is its sentence', () => {
    const p = project(true)
    mkdirSync(join(p, '.kehikot', 'example'), { recursive: true })
    writeFileSync(join(p, '.kehikot', 'example', 'notes.json'), '{}')
    mkdirSync(moduleDir(p, 'kehikot.example', [])!, { recursive: true })
    writeFileSync(join(moduleDir(p, 'kehikot.example', [])!, 'b.json'), '{}')
    const at = rootModuleSpace(p, 'kehikot.example')
    expect(at && 'refused' in at && at.refused).toContain('already holds something')
  })

  test('no project: null', () => {
    expect(rootModuleSpace(null, 'kehikot.example')).toBeNull()
    expect(rootModuleSpace('  ', 'kehikot.example')).toBeNull()
  })
})
