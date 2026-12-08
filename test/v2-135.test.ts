import { describe, expect, test } from 'bun:test'

import { eachSpace, mapSpaces, spacesTreeResult, type SpaceMapNode } from '../src/index.js'

describe('2.135.0 one walk of a tree of spaces', () => {
  const tree = [{ id: 'auth', name: 'Auth', children: [{ id: 'login', name: 'Login', children: [] }] }, { id: 'ci', name: 'CI', children: [] }]

  test('eachSpace: depth first, each with its path, the same at every depth', () => {
    expect(eachSpace(tree).map((one) => one.path.join('/'))).toEqual(['auth', 'auth/login', 'ci'])
    expect(eachSpace(tree[0]!.children, ['auth']).map((one) => one.path)).toEqual([['auth', 'login']])
    expect(eachSpace([])).toEqual([])
  })

  test('mapSpaces: the same shape, each made with its path and its children made', () => {
    const made = mapSpaces(tree, (_node, path, children: { key: string; n: number }[]) => ({ key: path.join('/'), n: children.length }))
    expect(made).toEqual([{ key: 'auth', n: 1 }, { key: 'ci', n: 0 }])
  })

  test('a SpaceMapNode may be written without its kehikko; parsed, it is null', () => {
    const written: SpaceMapNode = { id: 'auth', name: 'Auth', children: [] }
    expect(spacesTreeResult.parse({ tree: [written] }).tree[0]!.kehikko).toBeNull()
  })
})
