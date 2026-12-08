import { afterEach, describe, expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  MOVED_FILE,
  STORAGE_TREE,
  TREE_MODULES,
  TREE_SPACES,
  contextSchema,
  documentProposalsSchema,
  documentRoot,
  documentsFolder,
  moduleDir,
  moduleFile,
  moduleFolder,
  relocateKehikotPath,
  spaceDir,
  spaceFolder,
  spaceOfHeld,
  spacesTreeResult,
  storageOf,
} from '../src/index.js'
import {
  SpaceFolderMissing,
  adoptRootFolder,
  copyIntoTree,
  ensureModuleDir,
  movedIntoTree,
  readMoved,
  readMoves,
  readRuns,
  readSpaceHoldings,
  readSpacePlans,
  spaceFoldersUnder,
  writeRuns,
  writeSpaceHoldings,
  writeSpacePlan,
} from '../src/serve/index.js'

/** 2.135.0: `.kehikot/` mirrors the tree of spaces. */

const made: string[] = []
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})
function project(): string {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'kehikot-tree-')))
  made.push(dir)
  return dir
}
/** A project whose `.kehikot` has moved: Root's `modules/` and the given space folders, made as the host makes them. */
function moved(spaces: string[][] = []): string {
  const p = project()
  mkdirSync(join(p, '.kehikot', 'modules', 'host'), { recursive: true })
  for (const ids of spaces) mkdirSync(spaceDir(p, ids)!, { recursive: true })
  return p
}

describe('paths', () => {
  test('a space folder is spaces/<id> at every depth, Root is .kehikot', () => {
    expect(spaceDir('/p', null)).toBe('/p/.kehikot')
    expect(spaceDir('/p', [])).toBe('/p/.kehikot')
    expect(spaceDir('/p', ['billing', 'sign-in'])).toBe('/p/.kehikot/spaces/billing/spaces/sign-in')
    expect(spaceDir('/p', { path: [{ id: 'a' }], picked: ['b'] })).toBe('/p/.kehikot/spaces/a')
    expect(spaceDir(null, ['a'])).toBeNull()
    expect(spaceFolder(['a', 'b'])).toBe('.kehikot/spaces/a/spaces/b')
    expect(spaceFolder(null)).toBe('.kehikot')
  })

  test('an id that is no space id, or a path too deep, throws', () => {
    expect(() => spaceDir('/p', ['..'])).toThrow()
    expect(() => spaceDir('/p', ['a/b'])).toThrow()
    expect(() => spaceDir('/p', Array.from({ length: 33 }, (_, at) => `s${at}`))).toThrow()
  })

  test('moduleDir with a space is that space’s modules/<m>; without, the flat folder as before', () => {
    expect(moduleDir('/p', 'kehikot.notes')).toBe('/p/.kehikot/notes')
    expect(moduleDir('/p', 'kehikot.notes', null)).toBe('/p/.kehikot/modules/notes')
    expect(moduleDir('/p', 'kehikot.notes', [])).toBe('/p/.kehikot/modules/notes')
    expect(moduleDir('/p', 'kehikot.flows', ['a', 'b'])).toBe('/p/.kehikot/spaces/a/spaces/b/modules/flows')
    expect(moduleFile('/p', 'kehikot.flows', 'flow', ['a'])).toBe('/p/.kehikot/spaces/a/modules/flows/flow.json')
    expect(moduleFile('/p', 'kehikot.flows', 'flow')).toBe('/p/.kehikot/flows/flow.json')
  })

  test('modules and spaces are no module’s folder', () => {
    expect(TREE_MODULES).toBe('modules')
    expect(TREE_SPACES).toBe('spaces')
    expect(() => moduleFolder('kehikot.modules')).toThrow()
    expect(() => moduleFolder('kehikot.spaces')).toThrow()
    expect(moduleFolder('kehikot.space')).toBe('space')
  })
})

describe('context and the tree answer', () => {
  test('context.storage is tree, null or absent; anything else reads as absent', () => {
    expect(contextSchema.parse({}).storage).toBeUndefined()
    expect(contextSchema.parse({ storage: 'tree' }).storage).toBe('tree')
    expect(contextSchema.parse({ storage: null }).storage).toBeNull()
    expect(contextSchema.parse({ storage: 'cloud' }).storage).toBeUndefined()
    expect(storageOf({ storage: STORAGE_TREE })).toBe('tree')
    expect(storageOf({})).toBe('flat')
    expect(storageOf(null)).toBe('flat')
  })

  test('spaces.tree says where each epic and part is held; an older host says none', () => {
    expect(spacesTreeResult.parse({ tree: [] }).holds).toEqual([])
    const holds = spacesTreeResult.parse({ tree: [], holds: [{ path: ['x', 'auth'], epic: 'auth' }, { path: ['x', 'auth', 'login'], epic: 'auth', part: 'login' }] }).holds
    expect(spaceOfHeld(holds, 'auth')).toEqual(['x', 'auth'])
    expect(spaceOfHeld(holds, 'auth', 'login')).toEqual(['x', 'auth', 'login'])
    /* Never moved, or an older host: where the position says. */
    expect(spaceOfHeld(holds, 'billing', 'card')).toEqual(['billing', 'card'])
    expect(spaceOfHeld([], 'billing')).toEqual(['billing'])
    expect(spaceOfHeld(holds, 'Not an id')).toBeNull()
  })
})

describe('documents', () => {
  test('{space} is the space folder; {epic} works as before', () => {
    const tree = documentProposalsSchema.parse({ name: 'Paper', root: '{space}/modules/paper', main: 'main.tex', tools: { sections: 'a', source: 'b', propose: 'c', proposals: 'd' } })
    expect(documentRoot(tree, 'auth', ['x', 'auth'])).toBe('.kehikot/spaces/x/spaces/auth/modules/paper')
    expect(documentRoot(tree, 'auth')).toBe('.kehikot/spaces/auth/modules/paper')
    expect(documentsFolder(tree)).toBe('.kehikot')
    const old = documentProposalsSchema.parse({ name: 'Paper', root: '.kehikot/paper/{epic}', main: 'main.tex', tools: { sections: 'a', source: 'b', propose: 'c', proposals: 'd' } })
    expect(documentRoot(old, 'auth')).toBe('.kehikot/paper/auth')
    expect(documentsFolder(old)).toBe('.kehikot/paper')
    expect(() => documentProposalsSchema.parse({ name: 'P', root: '.kehikot/paper', main: 'm', tools: { sections: 'a', source: 'b', propose: 'c', proposals: 'd' } })).toThrow()
  })
})

describe('relocateKehikotPath', () => {
  const moves = [
    { at: '2026-12-08', from: ['auth'], to: ['billing', 'auth'], done: true },
    { at: '2026-12-09', from: ['billing'], to: ['money'], done: true },
    { at: '2026-12-10', from: ['money'], to: ['nowhere'], done: false },
  ]
  test('follows a module’s own move, then every done folder move in order', () => {
    const own = [{ from: '.kehikot/paper/auth', to: '.kehikot/spaces/auth/modules/paper' }]
    expect(relocateKehikotPath('.kehikot/paper/auth/main.tex', moves, own)).toBe('.kehikot/spaces/money/spaces/auth/modules/paper/main.tex')
    expect(relocateKehikotPath('/home/me/p/.kehikot/paper/auth/main.tex', moves, own)).toBe('/home/me/p/.kehikot/spaces/money/spaces/auth/modules/paper/main.tex')
  })
  test('leaves alone what nothing moved', () => {
    expect(relocateKehikotPath('src/index.ts', moves)).toBe('src/index.ts')
    expect(relocateKehikotPath('.kehikot/notes/notes.json', moves)).toBe('.kehikot/notes/notes.json')
    expect(relocateKehikotPath('.kehikot/spaces/authx/modules/a', moves)).toBe('.kehikot/spaces/authx/modules/a')
  })
})

describe('serve: a module’s folder in a space', () => {
  test('made only inside a space the host made; a missing space refuses with a sentence and makes nothing', () => {
    const p = moved([['a']])
    expect(ensureModuleDir(p, 'kehikot.flows', ['a'])).toBe(join(p, '.kehikot/spaces/a/modules/flows'))
    expect(existsSync(join(p, '.kehikot/spaces/a/modules/flows'))).toBe(true)
    expect(ensureModuleDir(p, 'kehikot.flows', null)).toBe(join(p, '.kehikot/modules/flows'))
    expect(() => ensureModuleDir(p, 'kehikot.flows', ['gone'])).toThrow(SpaceFolderMissing)
    expect(existsSync(join(p, '.kehikot/spaces/gone'))).toBe(false)
  })

  test('Root is a space like any other: with no folder there is nothing to write in', () => {
    const p = project()
    expect(() => ensureModuleDir(p, 'kehikot.flows', null)).toThrow(SpaceFolderMissing)
  })

  test('one walk of the folders for every subtree, Root’s being the whole project', () => {
    const p = moved([['a'], ['a', 'b'], ['c']])
    expect(spaceFoldersUnder(join(p, '.kehikot')).map((one) => one.ids.join('/'))).toEqual(['', 'a', 'a/b', 'c'])
    expect(spaceFoldersUnder(join(p, '.kehikot'), ['a']).map((one) => one.ids.join('/'))).toEqual(['a', 'a/b'])
    expect(spaceFoldersUnder(join(p, '.kehikot'), ['gone'])).toEqual([])
  })
})

describe('serve: holdings, plans and runs in the tree', () => {
  test('a space’s parts.json says what one module holds for that space', () => {
    const p = moved([['a'], ['a', 'b']])
    expect(writeSpaceHoldings(p, 'kehikot.paper', ['a', 'b'], { documents: ['.kehikot/spaces/a/spaces/b/modules/paper/main.tex'], refs: ['https://x/pr/1'] })!.changed).toBe(true)
    expect(writeSpaceHoldings(p, 'kehikot.paper', ['a', 'b'], { documents: ['.kehikot/spaces/a/spaces/b/modules/paper/main.tex'], refs: ['https://x/pr/1'] })!.changed).toBe(false)
    expect(readSpaceHoldings(p)).toEqual([{ ids: ['a', 'b'], folder: 'paper', holdings: { documents: ['.kehikot/spaces/a/spaces/b/modules/paper/main.tex'], refs: ['https://x/pr/1'] } }])
    /* Root holds like any space, and a subtree reads only its own. */
    writeSpaceHoldings(p, 'kehikot.paper', [], { refs: ['https://x/pr/2'] })
    expect(readSpaceHoldings(p).map((one) => one.ids.join('/'))).toEqual(['', 'a/b'])
    expect(readSpaceHoldings(p, ['a', 'b']).map((one) => one.ids.join('/'))).toEqual(['a/b'])
    expect(() => writeSpaceHoldings(p, 'kehikot.paper', ['z'], { refs: [] })).toThrow(SpaceFolderMissing)
  })

  test('a space’s steps.json is one module’s plan for that space', () => {
    const p = moved([['a']])
    writeSpacePlan(p, 'kehikot.journeys', ['a'], { steps: [{ id: 'one', title: 'One' }] })
    const plans = readSpacePlans(p)
    expect(plans.length).toBe(1)
    expect(plans[0]!.ids).toEqual(['a'])
    expect(plans[0]!.module).toBe('kehikot.journeys')
    expect(plans[0]!.plan.steps.map((step) => step.id)).toEqual(['one'])
    expect(writeSpacePlan(p, 'kehikot.journeys', ['a'], null)!.changed).toBe(true)
    expect(readSpacePlans(p)).toEqual([])
  })

  test('runs at Root are read beside the flat ones', () => {
    const p = moved()
    const run = { id: 'r1', label: 'Suite', kind: 'tests', state: 'passed', queuedAt: 1 }
    writeRuns(p, 'kehikot.queue', [run as never], { space: null })
    expect(existsSync(join(p, '.kehikot/modules/queue/runs.json'))).toBe(true)
    expect(readRuns(p).map((one) => [one.id, one.from])).toEqual([['r1', 'queue']])
  })
})

describe('serve: moving a module’s old folder into the tree', () => {
  test('adoptRootFolder copies, reads back, switches last and keeps the old folder', () => {
    const p = moved()
    mkdirSync(join(p, '.kehikot/notes/sub'), { recursive: true })
    writeFileSync(join(p, '.kehikot/notes/notes.json'), '{"notes":[]}\n')
    writeFileSync(join(p, '.kehikot/notes/sub/a.txt'), 'a')
    expect(movedIntoTree(p, 'kehikot.notes')).toBe(false)
    const done = adoptRootFolder(p, 'kehikot.notes')
    expect(done).toEqual({ outcome: 'moved', why: '', files: 2 })
    expect(readFileSync(join(p, '.kehikot/modules/notes/notes.json'), 'utf8')).toBe('{"notes":[]}\n')
    expect(readFileSync(join(p, '.kehikot/modules/notes/sub/a.txt'), 'utf8')).toBe('a')
    expect(existsSync(join(p, '.kehikot/notes/notes.json'))).toBe(true)
    expect(movedIntoTree(p, 'kehikot.notes')).toBe(true)
    expect(readMoved(p, 'kehikot.notes')).toEqual([{ from: '.kehikot/notes', to: '.kehikot/modules/notes' }])
    expect(adoptRootFolder(p, 'kehikot.notes').outcome).toBe('already')
  })

  test('nothing to move is nothing; no .kehikot at all refuses', () => {
    expect(adoptRootFolder(moved(), 'kehikot.notes').outcome).toBe('nothing')
    expect(copyIntoTree(project(), 'kehikot.notes', [{ from: 'a.json', to: { space: [], path: 'a.json' } }]).outcome).toBe('refused')
  })

  test('copyIntoTree splits by space and refuses whole when a space has no folder', () => {
    const p = moved([['auth'], ['x', 'billing']].flatMap((ids) => (ids.length > 1 ? [[ids[0]!], ids] : [ids])))
    mkdirSync(join(p, '.kehikot/flows'), { recursive: true })
    writeFileSync(join(p, '.kehikot/flows/auth.json'), '{"a":1}')
    writeFileSync(join(p, '.kehikot/flows/billing.json'), '{"b":1}')
    writeFileSync(join(p, '.kehikot/flows/settings.json'), '{"s":1}')
    const refused = copyIntoTree(p, 'kehikot.flows', [{ from: 'auth.json', to: { space: ['gone'], path: 'flow.json' } }])
    expect(refused.outcome).toBe('refused')
    expect(existsSync(join(p, '.kehikot/modules/flows', `${MOVED_FILE}.json`))).toBe(false)

    const done = copyIntoTree(p, 'kehikot.flows', [
      { from: 'auth.json', to: { space: ['auth'], path: 'flow.json' } },
      { from: 'billing.json', to: { space: spaceOfHeld([{ path: ['x', 'billing'], epic: 'billing' }], 'billing')!, path: 'flow.json' } },
      { from: 'settings.json', to: { space: null, path: 'settings.json' } },
    ])
    expect(done.outcome).toBe('moved')
    expect(readFileSync(join(p, '.kehikot/spaces/auth/modules/flows/flow.json'), 'utf8')).toBe('{"a":1}')
    expect(readFileSync(join(p, '.kehikot/spaces/x/spaces/billing/modules/flows/flow.json'), 'utf8')).toBe('{"b":1}')
    expect(readFileSync(join(p, '.kehikot/modules/flows/settings.json'), 'utf8')).toBe('{"s":1}')
    expect(readMoved(p, 'kehikot.flows').map((one) => one.to)).toEqual([
      '.kehikot/spaces/auth/modules/flows/flow.json',
      '.kehikot/spaces/x/spaces/billing/modules/flows/flow.json',
      '.kehikot/modules/flows/settings.json',
    ])
    expect(existsSync(join(p, '.kehikot/flows/auth.json'))).toBe(true)
  })

  test('the host’s moves log reads, and an unreadable one is no moves', () => {
    const p = moved()
    expect(readMoves(p)).toEqual([])
    writeFileSync(join(p, '.kehikot/modules/host/moves.json'), JSON.stringify({ version: 1, moves: [{ at: 'x', from: ['a'], to: ['b', 'a'] }, { at: 'y', from: ['Nope'] }] }))
    expect(readMoves(p)).toEqual([{ at: 'x', from: ['a'], to: ['b', 'a'], done: true }])
  })
})
