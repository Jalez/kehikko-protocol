import { afterEach, describe, expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { moduleFile, spaceDir } from '../src/index.js'
import { adoptRootFolder, copyIntoTree, movedIntoTree, projectOnTree, readMoved } from '../src/serve/index.js'

/** 2.141.0: a piece moved into the tree may be written, so one old file is split by space. */

const made: string[] = []
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})
function moved(spaces: string[][]): string {
  const p = realpathSync(mkdtempSync(join(tmpdir(), 'kehikot-written-')))
  made.push(p)
  mkdirSync(join(p, '.kehikot', 'modules', 'host'), { recursive: true })
  for (const ids of spaces) mkdirSync(spaceDir(p, ids)!, { recursive: true })
  return p
}

describe('copyIntoTree with written pieces', () => {
  test('one old file becomes a file per space, each read back, the old file kept, moved.json naming it', () => {
    const p = moved([['auth'], ['auth', 'login']])
    mkdirSync(join(p, '.kehikot', 'example'), { recursive: true })
    const old = '{"notes":[{"epic":"auth"},{"epic":"auth","part":"login"},{"epic":null}]}\n'
    writeFileSync(join(p, '.kehikot', 'example', 'notes.json'), old)
    const done = copyIntoTree(p, 'kehikot.example', [
      { from: 'notes.json', text: '{"notes":[{"epic":"auth"}]}\n', to: { space: ['auth'], path: 'notes.json' } },
      { from: 'notes.json', text: '{"notes":[{"epic":"auth","part":"login"}]}\n', to: { space: ['auth', 'login'], path: 'notes.json' } },
      { from: 'notes.json', text: '{"notes":[{"epic":null}]}\n', to: { space: [], path: 'notes.json' } },
    ])
    expect(done).toEqual({ outcome: 'moved', why: '', files: 3 })
    expect(readFileSync(moduleFile(p, 'kehikot.example', 'notes', ['auth', 'login'])!, 'utf8')).toBe('{"notes":[{"epic":"auth","part":"login"}]}\n')
    expect(readFileSync(moduleFile(p, 'kehikot.example', 'notes', [])!, 'utf8')).toBe('{"notes":[{"epic":null}]}\n')
    expect(readFileSync(join(p, '.kehikot', 'example', 'notes.json'), 'utf8')).toBe(old)
    expect(readMoved(p, 'kehikot.example').map((one) => one.from)).toEqual(['.kehikot/example/notes.json', '.kehikot/example/notes.json', '.kehikot/example/notes.json'])
  })

  test('two written pieces for one file are refused before anything is written', () => {
    const p = moved([['auth']])
    mkdirSync(join(p, '.kehikot', 'example'), { recursive: true })
    writeFileSync(join(p, '.kehikot', 'example', 'notes.json'), '{}')
    const done = copyIntoTree(p, 'kehikot.example', [
      { from: 'notes.json', text: 'a', to: { space: ['auth'], path: 'notes.json' } },
      { from: 'notes.json', text: 'b', to: { space: ['auth'], path: 'notes.json' } },
    ])
    expect(done.outcome).toBe('refused')
    expect(existsSync(moduleFile(p, 'kehikot.example', 'notes', ['auth'])!)).toBe(false)
  })
})

describe('projectOnTree', () => {
  test("is the host's switch: Root's modules/host/space.json", () => {
    const p = moved([])
    expect(projectOnTree(p)).toBe(false)
    writeFileSync(join(p, '.kehikot', 'modules', 'host', 'space.json'), '{}')
    expect(projectOnTree(p)).toBe(true)
    expect(projectOnTree(null)).toBe(false)
  })
})

describe('nothing to move', () => {
  test('in a project the host moved, the switch is written all the same; in one it has not, nothing is', () => {
    const p = moved([])
    expect(copyIntoTree(p, 'kehikot.example', [{ from: 'notes.json', to: { space: [], path: 'notes.json' } }]).outcome).toBe('nothing')
    expect(movedIntoTree(p, 'kehikot.example')).toBe(false)
    writeFileSync(join(p, '.kehikot', 'modules', 'host', 'space.json'), '{}')
    expect(copyIntoTree(p, 'kehikot.example', [{ from: 'notes.json', to: { space: [], path: 'notes.json' } }]).outcome).toBe('nothing')
    expect(movedIntoTree(p, 'kehikot.example')).toBe(true)
    expect(readMoved(p, 'kehikot.example')).toEqual([])
    expect(adoptRootFolder(p, 'kehikot.other').outcome).toBe('nothing')
    expect(movedIntoTree(p, 'kehikot.other')).toBe(true)
  })
})

describe('a project named through a link', () => {
  test('moves into the tree as the folder it resolves to (2.141.0)', () => {
    const real = moved([])
    const link = `${real}-link`
    symlinkSync(real, link)
    made.push(link)
    mkdirSync(join(real, '.kehikot', 'linked'), { recursive: true })
    writeFileSync(join(real, '.kehikot', 'linked', 'data.json'), '{"a":1}\n')
    const done = adoptRootFolder(link, 'kehikot.linked')
    expect(done.outcome).toBe('moved')
    expect(readFileSync(join(real, '.kehikot', 'modules', 'linked', 'data.json'), 'utf8')).toBe('{"a":1}\n')
  })
})
