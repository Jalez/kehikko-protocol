import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { NOTES_VERSION, familyOf, parentLine, rootFamily, treeLine, spaceUnder, startNotes, type SpaceNode } from '../src/index.js'

/** 2.129.0: the project is the root space, the parent of the top-level spaces. Additive. */

const REPO = join(import.meta.dir, '..')
const TREE: SpaceNode[] = [
  { id: 'auth', name: 'Auth', children: [{ id: 'login', name: 'Login', children: [] }] },
  { id: 'billing', name: 'Billing', children: [] },
]

describe('2.129.0 the root space', () => {
  test('is in the CHANGELOG and README, notes 16', () => {
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.129.0')
    expect(readFileSync(join(REPO, 'README.md'), 'utf8')).toContain('| 2.129.0 |')
    expect(NOTES_VERSION).toBeGreaterThanOrEqual(16)
  })

  test('the root has no parent, and the top-level spaces are its sub-spaces', () => {
    expect(rootFamily(TREE)).toEqual({ parent: null, children: [{ id: 'auth', name: 'Auth', ids: ['auth'] }, { id: 'billing', name: 'Billing', ids: ['billing'] }] })
    expect(rootFamily([])).toEqual({ parent: null, children: [] })
    /* A top-level space's parent is the root: [] since 2.137.0 (null before), Root being a space like any other. */
    expect(familyOf(TREE, ['auth'])?.parent).toEqual([])
    /* Root is the DIRECT parent of the top-level spaces only: a deeper space's parent is the space above it. */
    expect(familyOf(TREE, ['auth', 'login'])?.parent).toEqual([{ id: 'auth', name: 'Auth' }])
  })

  test('the root reaches every space; any other parent only below it', () => {
    expect(spaceUnder([], ['auth'])).toBe(true)
    expect(spaceUnder([], ['auth', 'login'])).toBe(true)
    expect(spaceUnder([], [])).toBe(false)
    expect(spaceUnder(['auth'], ['auth', 'login'])).toBe(true)
    expect(spaceUnder(['auth'], ['billing'])).toBe(false)
    expect(spaceUnder(['auth'], ['auth'])).toBe(false)
  })

  test('every start says the root, and no space is parentless', () => {
    const text = startNotes({ self: { module: 'kehikot.claude', name: 'Claude', door: 'kehikko-claude' }, place: { project: '/p', epic: 'auth', parts: [], kehikko: null }, modules: [], absent: [], hostDoor: 'kehikko' })
    expect(text).toContain(treeLine('kehikko'))
    expect(parentLine('kehikko')).toContain('The project itself is the root space')
    expect(parentLine('kehikko')).not.toContain('have no parent')
  })
})
