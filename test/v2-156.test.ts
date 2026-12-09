import { afterEach, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { chainOf, familyOf, flatFolders, holdingsOfFolders, plansOfFolders, rooted, spokenOfFolders, type FolderDocument, type SpaceNode } from '../src/index.js'
import { holdingsSpoken, readHoldings, readPlans } from '../src/serve/index.js'

/**
 * 2.156.0. The readers of every module's top-level `parts.json` and `steps.json` are pure functions over documents the
 * caller passes in (a host keeps the files in memory and reads nothing again), and the disk readers are those functions
 * over what they read. `familyOf` and `chainOf` take a rooted tree, as `nodeOf` does, so a caller roots it once.
 */

const made: string[] = []
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const write = (root: string, folder: string, file: string, value: unknown): void => {
  mkdirSync(join(root, '.kehikot', folder), { recursive: true })
  writeFileSync(join(root, '.kehikot', folder, file), typeof value === 'string' ? value : JSON.stringify(value))
}

describe('the flat readers, pure', () => {
  test('flatFolders: module folders only, the project file left out, by name', () => {
    expect(flatFolders(['zeta', 'project.json', 'Alpha', 'alpha', '.hidden', 'beta'])).toEqual(['alpha', 'beta', 'zeta'])
  })

  test('the disk readers equal the pure ones over what was read, in folder order whatever order is given', () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'kehikot-v2-156-')))
    made.push(root)
    const partsB = { version: 1, epics: { auth: { login: { documents: ['b.md'], refs: ['#2'] } } }, published: { auth: ['documents', 'refs'] } }
    const partsA = { version: 1, epics: { auth: { login: { documents: ['a.md'], refs: [] } } } }
    const steps = { version: 1, module: 'kehikot.beta', epics: { auth: { phases: [], steps: [{ id: 'one', title: 'One' }] } } }
    write(root, 'beta', 'parts.json', partsB)
    write(root, 'alpha', 'parts.json', partsA)
    write(root, 'beta', 'steps.json', steps)
    write(root, 'gamma', 'steps.json', 'not json')

    const parts: FolderDocument[] = [
      { folder: 'beta', document: partsB },
      { folder: 'alpha', document: partsA },
      { folder: 'project.json', document: partsA },
    ]
    expect(holdingsOfFolders(parts)).toEqual(readHoldings(root))
    /* alpha's before beta's, though beta was given first; the project file is no module's. */
    expect(holdingsOfFolders(parts).auth!.login).toEqual({ documents: ['a.md', 'b.md'], refs: ['#2'] })
    expect(spokenOfFolders(parts, 'auth')).toEqual(holdingsSpoken(root, 'auth'))
    expect(spokenOfFolders(parts, 'other')).toEqual({ documents: false, refs: false })
    expect(plansOfFolders([{ folder: 'beta', document: steps }, { folder: 'gamma', document: 'not json' }])).toEqual(readPlans(root))
    expect(plansOfFolders([{ folder: 'beta', document: steps }])[0]!.module).toBe('kehikot.beta')
    expect(plansOfFolders([{ folder: 'alpha', document: steps }])[0]!.module).toBeNull()
  })
})

describe('a tree rooted once', () => {
  const tree: SpaceNode[] = [
    { id: 'a', name: 'A', children: [{ id: 'a1', name: 'A1', children: [] }, { id: 'a2', name: 'A2', children: [] }] },
    { id: 'b', name: 'B', children: [] },
  ]
  const top = rooted(tree)

  test('familyOf reads a rooted tree as it reads the plain one, at every depth', () => {
    for (const ids of [[], ['a'], ['a', 'a2'], ['b'], ['nope']]) expect(familyOf(top, ids)).toEqual(familyOf(tree, ids))
  })

  test('chainOf reads a rooted tree as it reads the plain one', () => {
    const edges = [{ from: ['a', 'a1'], to: ['a', 'a2'] }]
    for (const space of [[], ['a'], ['b']]) expect(chainOf(top, edges, space, () => false)).toEqual(chainOf(tree, edges, space, () => false))
  })
})
