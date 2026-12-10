import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  LIMITS,
  alsoListed,
  alsoParentsOf,
  alsoUnderOf,
  doorSpaceOf,
  familyOf,
  findSpace,
  flatten,
  inAnySubtree,
  inSubtree,
  nest,
  nodeOf,
  parentsOf,
  placesOf,
  reaches,
  rollUp,
  rooted,
  spaceIdsById,
  spaceMapNodeSchema,
  spaceNodeSchema,
  spaceOf,
  spaceTreeSchema,
  spacesTreeResult,
  strictlyBelowAny,
  unionOf,
  walk,
  type SpaceNode,
} from '../src/index.js'

/**
 * 2.160.0: a space with more than one parent. The case from Jalez/kehikko#675: Tool requests lives in Catalog › Tools
 * (its home) and is also listed under Support; the rule is checked at Root, at the top and deeper alike.
 */
const TREE: SpaceNode[] = [
  {
    id: 'catalog',
    name: 'Catalog',
    children: [{ id: 'tools', name: 'Tools', children: [{ id: 'tool-support', name: 'Tool requests', alsoUnder: ['support'], children: [{ id: 'drafting', name: 'Drafting', children: [] }] }] }],
  },
  { id: 'support', name: 'Support', children: [{ id: 'portal', name: 'Portal', children: [] }] },
  { id: 'bugs', name: 'Bug reports', children: [{ id: 'report', name: 'Report from the app', alsoUnder: ['support', 'nope'], children: [] }] },
]

const HOME = ['catalog', 'tools', 'tool-support']

describe('the record: alsoUnder, additive', () => {
  test('a node without it reads as before, with no key; alsoUnderOf says []', () => {
    const parsed = spaceNodeSchema.parse({ id: 'a', name: 'A', children: [] })
    expect(parsed).toEqual({ id: 'a', name: 'A', children: [] })
    expect('alsoUnder' in parsed).toBe(false)
    expect(alsoUnderOf(parsed)).toEqual([])
    expect(alsoUnderOf(null)).toEqual([])
  })

  test('ids are kept, others dropped, duplicates once, at most SPACE_ALSO_UNDER; a list that does not read is none', () => {
    const many = Array.from({ length: 12 }, (_, at) => `p${at}`)
    expect(spaceNodeSchema.parse({ id: 'a', name: 'A', alsoUnder: ['b', 'b', 'Bad Id', 3, 'c'], children: [] })).toEqual({ id: 'a', name: 'A', alsoUnder: ['b', 'c'], children: [] })
    expect((spaceNodeSchema.parse({ id: 'a', name: 'A', alsoUnder: many, children: [] }) as SpaceNode).alsoUnder).toHaveLength(LIMITS.SPACE_ALSO_UNDER)
    expect(spaceNodeSchema.parse({ id: 'a', name: 'A', alsoUnder: 'b', children: [] })).toEqual({ id: 'a', name: 'A', children: [] })
    expect(spaceNodeSchema.parse({ id: 'a', name: 'A', alsoUnder: [], children: [] })).toEqual({ id: 'a', name: 'A', children: [] })
  })

  test('the tree and spaces.tree carry it at any depth', () => {
    expect(spaceTreeSchema.parse(TREE)[0]!.children[0]!.children[0]!.alsoUnder).toEqual(['support'])
    const map = spacesTreeResult.parse({ tree: TREE })
    expect(map.tree[0]!.children[0]!.children[0]!.alsoUnder).toEqual(['support'])
    expect('alsoUnder' in map.tree[1]!).toBe(false)
    expect('alsoUnder' in spaceMapNodeSchema.parse({ id: 'x', name: 'X' })).toBe(false)
  })
})

describe('in every parent it is a sub-space, the same space', () => {
  test('alsoListed: by the parent’s home path; an id naming no space, the home parent or itself names none', () => {
    const listed = alsoListed(TREE)
    expect([...listed.keys()]).toEqual(['support'])
    expect(listed.get('support')!.map((one) => one.ids)).toEqual([HOME, ['bugs', 'report']])
    expect(alsoListed([{ id: 'a', name: 'A', children: [{ id: 'b', name: 'B', alsoUnder: ['a', 'b'], children: [] }] }]).size).toBe(0)
  })

  test('an id two older parts share names no parent', () => {
    const tree: SpaceNode[] = [
      { id: 'a', name: 'A', children: [{ id: 'x', name: 'X', children: [] }] },
      { id: 'b', name: 'B', children: [{ id: 'x', name: 'X', children: [] }, { id: 'y', name: 'Y', alsoUnder: ['x'], children: [] }] },
    ]
    expect(alsoListed(tree).size).toBe(0)
    expect(spaceIdsById(tree, 'x')).toBeNull()
    expect(spaceIdsById(tree, 'y')).toEqual(['b', 'y'])
  })

  test('rooted shows it under each parent, marked also, with its home ids, path and subtree', () => {
    const root = rooted(TREE)
    const support = nodeOf(root, ['support'])!
    expect(support.children.map((one) => one.id)).toEqual(['portal', 'tool-support', 'report'])
    const there = support.children[1]!
    expect(there.also).toBe(true)
    expect(there.ids).toEqual(HOME)
    expect(there.path.map((step) => step.name)).toEqual(['Catalog', 'Tools', 'Tool requests'])
    expect(there.depth).toBe(2)
    expect(there.children.map((one) => one.ids)).toEqual([[...HOME, 'drafting']])
    expect(there.children[0]!.also).toBeUndefined()
    const home = nodeOf(root, HOME)!
    expect(home.also).toBeUndefined()
    expect(home.alsoUnder).toEqual([[{ id: 'support', name: 'Support' }]])
    expect(there.alsoUnder).toEqual(home.alsoUnder)
  })

  test('familyOf lists it among the other parent’s sub-spaces by its home ids, and says its other parents', () => {
    const family = familyOf(TREE, ['support'])!
    expect(family.children).toEqual([
      { id: 'portal', name: 'Portal', ids: ['support', 'portal'] },
      { id: 'tool-support', name: 'Tool requests', ids: HOME, also: true },
      { id: 'report', name: 'Report from the app', ids: ['bugs', 'report'], also: true },
    ])
    expect(familyOf(TREE, HOME)!.parent!.map((step) => step.id)).toEqual(['catalog', 'tools'])
    expect(familyOf(TREE, HOME)!.alsoUnder).toEqual([[{ id: 'support', name: 'Support' }]])
    expect(familyOf(TREE, ['support', 'tool-support'])).toEqual(familyOf(TREE, HOME))
    expect(familyOf(TREE, ['support'])!.alsoUnder).toBeUndefined()
  })

  test('parentsOf: the home parent first, then the others; Root for a top-level space, none for Root', () => {
    expect(parentsOf(TREE, HOME).map((steps) => steps.map((step) => step.id))).toEqual([['catalog', 'tools'], ['support']])
    expect(parentsOf(TREE, ['support', 'tool-support'])).toEqual(parentsOf(TREE, HOME))
    expect(parentsOf(TREE, ['support'])).toEqual([[]])
    expect(parentsOf(TREE, [])).toEqual([])
    expect(parentsOf(TREE, ['nope'])).toEqual([])
    expect(alsoParentsOf(TREE, TREE[2]!.children[0]!, ['bugs', 'report'])).toEqual([['support']])
  })
})

describe('either path names the one space, answered with its home', () => {
  test('findSpace, spaceOf, nodeOf and doorSpaceOf', () => {
    const found = findSpace(TREE, { ids: ['support', 'tool-support'] })
    expect(found.ok && found.path.map((step) => step.id)).toEqual(HOME)
    const deeper = findSpace(TREE, { ids: ['support', 'tool-support', 'drafting'] })
    expect(deeper.ok && deeper.path.map((step) => step.id)).toEqual([...HOME, 'drafting'])
    expect(findSpace(TREE, { ids: ['portal', 'tool-support'] }).ok).toBe(false)
    expect(findSpace(TREE, { ids: ['support', 'nope'] })).toEqual({ ok: false, why: 'There is no space nope in Support.' })
    expect(spaceOf(TREE, ['support', 'tool-support'])?.path.map((step) => step.id)).toEqual(HOME)
    expect(nodeOf(TREE, ['support', 'tool-support'])?.ids).toEqual(HOME)
    const door = doorSpaceOf({ space: 'support/tool-support' }, TREE)
    expect(door.ok && door.ids).toEqual(HOME)
    const one = doorSpaceOf({ space: 'tool-support' }, TREE)
    expect(one.ok && one.ids).toEqual(HOME)
  })

  test('placesOf: the home path first, then each through another parent', () => {
    expect(placesOf(TREE, HOME)).toEqual([HOME, ['support', 'tool-support']])
    expect(placesOf(TREE, [...HOME, 'drafting'])).toEqual([[...HOME, 'drafting'], ['support', 'tool-support', 'drafting']])
    expect(placesOf(TREE, ['support'])).toEqual([['support']])
    expect(placesOf(TREE, [])).toEqual([[]])
    expect(placesOf(TREE, ['nope'])).toEqual([])
  })
})

describe('the subtree through every parent, each space once', () => {
  test('inAnySubtree and strictlyBelowAny: under Support by its listing, and under Catalog by its home', () => {
    expect(inSubtree(['support'], HOME)).toBe(false)
    expect(inAnySubtree(TREE, ['support'], HOME)).toBe(true)
    expect(inAnySubtree(TREE, ['support'], [...HOME, 'drafting'])).toBe(true)
    expect(inAnySubtree(TREE, ['catalog'], HOME)).toBe(true)
    expect(inAnySubtree(TREE, ['bugs'], HOME)).toBe(false)
    expect(inAnySubtree(TREE, [], HOME)).toBe(true)
    expect(strictlyBelowAny(TREE, ['support'], HOME)).toBe(true)
    expect(strictlyBelowAny(TREE, ['support', 'tool-support'], HOME)).toBe(false)
    expect(strictlyBelowAny(TREE, HOME, ['support'])).toBe(false)
  })

  test('walk, flatten, rollUp, unionOf and nest read it under Support, and once at Root', () => {
    const root = rooted(TREE)
    const support = nodeOf(root, ['support'])!
    expect(flatten(support).map((one) => [one.node.id, one.relDepth])).toEqual([
      ['support', 0],
      ['portal', 1],
      ['tool-support', 1],
      ['drafting', 2],
      ['report', 1],
    ])
    const seen: string[] = []
    walk(root, (node) => void seen.push(node.ids.join('/')))
    expect(seen.filter((key) => key === HOME.join('/'))).toHaveLength(1)
    expect(seen).toHaveLength(9)
    const count = (node: typeof root) => rollUp(node, () => 1, (own: number, kids: number[]) => own + kids.reduce((a, b) => a + b, 0))
    expect(count(root)).toBe(9)
    expect(count(support)).toBe(5)
    expect(unionOf(root, (node) => [node.id])).toHaveLength(9)
    const nested = nest(support, (node) => node.id)
    expect(nested.children.map((one) => one.node.id)).toEqual(['portal', 'tool-support', 'report'])
    const all = nest(root, (node) => node.id)
    expect(all.children.find((one) => one.node.id === 'support')!.children.map((one) => one.node.id)).toEqual(['portal'])
  })
})

describe('cycles: no space is its own ancestor by any path', () => {
  test('reaches: through its home and through every parent', () => {
    expect(reaches(TREE, ['catalog'], HOME)).toBe(true)
    expect(reaches(TREE, ['support'], HOME)).toBe(true)
    expect(reaches(TREE, ['support'], [...HOME, 'drafting'])).toBe(true)
    expect(reaches(TREE, HOME, HOME)).toBe(true)
    expect(reaches(TREE, HOME, ['support'])).toBe(false)
    expect(reaches(TREE, ['bugs'], ['support'])).toBe(false)
  })

  test('a hand-written cycle is not followed: rooted ends, and the space is shown once on each path', () => {
    const tree: SpaceNode[] = [{ id: 'a', name: 'A', alsoUnder: ['b'], children: [{ id: 'b', name: 'B', children: [] }] }]
    const root = rooted(tree)
    expect(nodeOf(root, ['a', 'b'])!.children).toEqual([])
    expect(flatten(root).map((one) => one.node.id)).toEqual(['', 'a', 'b'])
  })
})

describe('the docs', () => {
  test('docs/space-parents.md says the rule, and README and docs/subtree.md point to it', () => {
    const REPO = join(import.meta.dir, '..')
    const doc = readFileSync(join(REPO, 'docs/space-parents.md'), 'utf8')
    for (const word of ['alsoUnder', 'parentsOf', 'placesOf', 'inAnySubtree', 'reaches', 'home']) expect(doc).toContain(word)
    expect(readFileSync(join(REPO, 'README.md'), 'utf8')).toContain('docs/space-parents.md')
    expect(readFileSync(join(REPO, 'docs/subtree.md'), 'utf8')).toContain('space-parents.md')
  })
})
