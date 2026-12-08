import { afterEach, describe, expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  ANSWERS_MORE_METHODS,
  METHODS,
  METHOD_SINCE,
  SERVER_METHODS,
  methodParams,
  methodResults,
  moduleDir,
  pickedOf,
  placeOfSpace,
  sessionsPlaceOfResult,
  spacesCreateResult,
} from '../src/index.js'
import { file, ProposalsUnreadable, type ProposalBook } from '../src/proposals/index.js'
import { bookPath, fileKeeper } from '../src/proposals/store.js'
import { copyIntoTree, moveLeftIntoTree, readMoved, spaceFoldersUnder, walkSpaceFolders } from '../src/serve/index.js'

/**
 * 2.144.0: the gaps module builders met on the tree, each held at Root, depth 1 and depth 3 by the same rule — the
 * proposals book in a space's folder (and moved there once), a session's place at any depth, a new space at any depth,
 * `pickedOf`, and the walk of the tree's folders saying what it skipped.
 */

const ID = 'kehikot.example'
/** Root, depth 1, depth 3: the one rule at each. */
const DEPTHS: [string, string[]][] = [
  ['Root', []],
  ['depth 1', ['a']],
  ['depth 3', ['a', 'b', 'c']],
]

const made: string[] = []
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})
/** A project; on the tree (the host's `space.json`) with spaces a › b › c, or not. */
function project(onTree = true): string {
  const p = realpathSync(mkdtempSync(join(tmpdir(), 'kehikot-gaps-')))
  made.push(p)
  mkdirSync(join(p, '.kehikot', 'modules', 'host'), { recursive: true })
  if (onTree) {
    writeFileSync(join(p, '.kehikot', 'modules', 'host', 'space.json'), '{}')
    mkdirSync(join(p, '.kehikot', 'spaces', 'a', 'spaces', 'b', 'spaces', 'c'), { recursive: true })
  }
  return p
}
const LINE = 'In this study two agents want the same farm.'
function book(id = 'p-1'): ProposalBook {
  const made = file(LINE, { file: 'f', scope: 'range', find: 'two agents', replace: 'z', why: 'w', by: { kind: 'agent', name: 'a' }, filer: 'a', id, now: 1 })
  if (!made.ok) throw new Error(made.why)
  return { proposals: [made.proposal] } as ProposalBook
}
const flatBook = (p: string) => join(p, '.kehikot', 'example', 'proposals', 'all.json')
const ids = (b: ProposalBook) => b.proposals.map((one) => one.id)

describe('the proposals keeper on the tree', () => {
  for (const [label, space] of DEPTHS) {
    test(`${label}: the book is in that space's module folder`, () => {
      const p = project()
      copyIntoTree(p, ID, [])
      const keeper = fileKeeper(ID, { space })
      keeper.write(p, book())
      const path = bookPath(p, ID, 'all', space)!
      expect(path).toBe(`${moduleDir(p, ID, space)}/proposals/all.json`)
      expect(existsSync(path)).toBe(true)
      expect(ids(keeper.read(p))).toEqual(['p-1'])
      expect(existsSync(flatBook(p))).toBe(false)
    })

    test(`${label}: a book the module's move left behind moves in once, and never again`, () => {
      const p = project()
      mkdirSync(join(p, '.kehikot', 'example', 'proposals'), { recursive: true })
      writeFileSync(flatBook(p), JSON.stringify(book()))
      /* The module's own move, leaving its proposals behind (as a module did before the keeper had a space). */
      copyIntoTree(p, ID, [])
      const keeper = fileKeeper(ID, { space })
      expect(ids(keeper.read(p))).toEqual(['p-1'])
      expect(existsSync(bookPath(p, ID, 'all', space)!)).toBe(true)
      expect(existsSync(flatBook(p))).toBe(true)
      expect(readMoved(p, ID).map((one) => one.from)).toEqual(['.kehikot/example/proposals/all.json'])
      /* Emptied, the tree's book is removed; the flat one is not read again. */
      keeper.write(p, { proposals: [] } as ProposalBook)
      expect(existsSync(bookPath(p, ID, 'all', space)!)).toBe(false)
      expect(ids(keeper.read(p))).toEqual([])
      expect(moveLeftIntoTree(p, ID, 'proposals/all.json', { space, path: 'proposals/all.json' }).outcome).toBe('already')
    })
  }

  test('before the host moved the project: the flat folder, as before', () => {
    const p = project(false)
    const keeper = fileKeeper(ID, { space: [] })
    keeper.write(p, book())
    expect(existsSync(flatBook(p))).toBe(true)
    expect(ids(keeper.read(p))).toEqual(['p-1'])
  })

  test('on the tree, before the module moved: the flat book, where its data still is', () => {
    const p = project()
    mkdirSync(join(p, '.kehikot', 'example', 'proposals'), { recursive: true })
    writeFileSync(flatBook(p), JSON.stringify(book()))
    const keeper = fileKeeper(ID, { space: ['a'] })
    expect(ids(keeper.read(p))).toEqual(['p-1'])
    expect(existsSync(bookPath(p, ID, 'all', ['a'])!)).toBe(false)
    /* The module's own move carries it, and the keeper reads it there. */
    expect(copyIntoTree(p, ID, [{ from: 'proposals', to: { space: ['a'], path: 'proposals' } }]).outcome).toBe('moved')
    expect(ids(keeper.read(p))).toEqual(['p-1'])
    expect(moveLeftIntoTree(p, ID, 'proposals/all.json', { space: ['a'], path: 'proposals/all.json' }).outcome).toBe('already')
  })

  test('a book in both places is unreadable until one is put away; nothing is written over', () => {
    const p = project()
    mkdirSync(join(p, '.kehikot', 'example', 'proposals'), { recursive: true })
    writeFileSync(flatBook(p), JSON.stringify(book('p-1')))
    copyIntoTree(p, ID, [])
    const tree = bookPath(p, ID, 'all', [])!
    mkdirSync(join(tree, '..'), { recursive: true })
    writeFileSync(tree, JSON.stringify(book('p-2')))
    const keeper = fileKeeper(ID, { space: [] })
    expect(() => keeper.read(p)).toThrow(ProposalsUnreadable)
    expect(() => keeper.write(p, book('p-3'))).toThrow(ProposalsUnreadable)
    expect(JSON.parse(readFileSync(tree, 'utf8')).proposals[0].id).toBe('p-2')
    rmSync(flatBook(p))
    expect(ids(keeper.read(p))).toEqual(['p-2'])
  })

  test("a space with no folder is never made by a write", () => {
    const p = project()
    copyIntoTree(p, ID, [])
    const keeper = fileKeeper(ID, { space: ['gone'] })
    expect(ids(keeper.read(p))).toEqual([])
    expect(() => keeper.write(p, book())).toThrow()
    expect(existsSync(join(p, '.kehikot', 'spaces', 'gone'))).toBe(false)
  })

  test('the space may be a function of the project; undefined is the flat folder', () => {
    const p = project()
    copyIntoTree(p, ID, [])
    fileKeeper(ID, { space: () => undefined }).write(p, book())
    expect(existsSync(flatBook(p))).toBe(true)
    fileKeeper(ID, { space: () => ['a', 'b'], name: 'other' }).write(p, book())
    expect(existsSync(bookPath(p, ID, 'other', ['a', 'b'])!)).toBe(true)
  })
})

describe('sessions.placeOf says the space', () => {
  for (const [label, space] of DEPTHS) {
    test(`${label}: the space is the whole path of ids`, () => {
      const parsed = sessionsPlaceOfResult.parse({ place: { epic: space[0] ?? null, parts: space[1] ? [space[1]] : [], kehikko: 'k1', space } })
      expect(parsed.place?.space).toEqual(space)
      expect(placeOfSpace(parsed.place)).toEqual(space)
    })
  }

  test('an older host says no space: the epic and parts, read back; no epic is not said to be Root', () => {
    expect(placeOfSpace(sessionsPlaceOfResult.parse({ place: { epic: 'a', parts: ['b'], kehikko: null } }).place)).toEqual(['a', 'b'])
    expect(placeOfSpace(sessionsPlaceOfResult.parse({ place: { epic: 'a', parts: ['b', 'c'], kehikko: null } }).place)).toEqual(['a'])
    expect(placeOfSpace(sessionsPlaceOfResult.parse({ place: { epic: null, parts: [], kehikko: null } }).place)).toBeNull()
    expect(placeOfSpace(null)).toBeNull()
  })
})

describe('spaces.create', () => {
  test('a page method under parts:set, the tree’s edit at every depth; a server does not ask it', () => {
    expect(METHODS['spaces.create']).toBe('parts:set')
    expect(METHODS['parts.set']).toBe('parts:set')
    expect(METHOD_SINCE['spaces.create']).toBe('2.144.0')
    expect(ANSWERS_MORE_METHODS as readonly string[]).toContain('spaces.create')
    expect(SERVER_METHODS as readonly string[]).not.toContain('spaces.create')
    expect(methodResults['spaces.create']).toBe(spacesCreateResult)
  })

  for (const [label, space] of DEPTHS) {
    test(`${label}: a new space made in it`, () => {
      const params = methodParams['spaces.create']
      expect(params.parse({ space, name: '  Errors ' })).toEqual({ space, name: 'Errors' })
      expect(params.safeParse({ space, name: 'Errors', after: null }).success).toBe(true)
      expect(params.safeParse({ space, name: 'Errors', after: 'x' }).success).toBe(true)
      expect(spacesCreateResult.parse({ outcome: 'changed', space: [...space, 'errors'] }).space).toEqual([...space, 'errors'])
    })
  }

  test('refused: no name, a bad id, too deep; a no says why, a yes says where', () => {
    const params = methodParams['spaces.create']
    expect(params.safeParse({ space: [], name: ' ' }).success).toBe(false)
    expect(params.safeParse({ space: ['Bad'], name: 'x' }).success).toBe(false)
    expect(params.safeParse({ space: Array(40).fill('a'), name: 'x' }).success).toBe(false)
    expect(params.safeParse({ name: 'x' }).success).toBe(false)
    expect(spacesCreateResult.safeParse({ outcome: 'declined' }).success).toBe(false)
    expect(spacesCreateResult.safeParse({ outcome: 'changed' }).success).toBe(false)
    expect(spacesCreateResult.parse({ outcome: 'declined', why: 'No such space.' }).space).toBeNull()
  })
})

describe('pickedOf', () => {
  test('is exported from the root: the picked children of a space, [] for a path', () => {
    expect(pickedOf({ path: [{ id: 'a' }], picked: ['b', 'c'] })).toEqual(['b', 'c'])
    expect(pickedOf(['a', 'b'])).toEqual([])
    expect(pickedOf(null)).toEqual([])
  })
})

describe('walkSpaceFolders says what the walk skipped', () => {
  for (const [label, space] of DEPTHS) {
    test(`${label}: a badly named folder, a file and a link under spaces/ are reported, the rest walked`, () => {
      const p = project()
      const base = join(p, '.kehikot')
      const at = space.reduce((dir, id) => join(dir, 'spaces', id), base)
      mkdirSync(join(at, 'spaces', 'Bad Name'), { recursive: true })
      mkdirSync(join(at, 'spaces', 'good'), { recursive: true })
      writeFileSync(join(at, 'spaces', 'stray'), '')
      symlinkSync(join(at, 'spaces', 'good'), join(at, 'spaces', 'linked'))
      writeFileSync(join(at, 'spaces', '.DS_Store'), '')
      const walked = walkSpaceFolders(base)
      expect(walked.bad.map((one) => [one.above, one.name, one.why])).toEqual([
        [space, 'Bad Name', 'name'],
        [space, 'linked', 'not-folder'],
        [space, 'stray', 'not-folder'],
      ])
      expect(walked.spaces.map((one) => one.ids)).toContainEqual([...space, 'good'])
      /* The walk every read is made of is the same walk. */
      expect(spaceFoldersUnder(base)).toEqual(walked.spaces)
    })
  }

  test('from a space: only its subtree, and what is bad under it', () => {
    const p = project()
    const base = join(p, '.kehikot')
    mkdirSync(join(base, 'spaces', 'Top'), { recursive: true })
    mkdirSync(join(base, 'spaces', 'a', 'spaces', 'b', 'spaces', 'X'), { recursive: true })
    const walked = walkSpaceFolders(base, ['a', 'b'])
    expect(walked.spaces.map((one) => one.ids)).toEqual([['a', 'b'], ['a', 'b', 'c']])
    expect(walked.bad.map((one) => [one.above, one.name])).toEqual([[['a', 'b'], 'X']])
  })
})
