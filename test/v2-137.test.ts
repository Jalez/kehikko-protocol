import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  DOOR_ARGUMENTS,
  NOTES_VERSION,
  PROTOCOL,
  ROOT_SPACE_NAME,
  SPACE_ALIASES,
  doorSpaceOf,
  familyOf,
  flatten,
  inSubtree,
  methodParams,
  nest,
  nodeOf,
  relDepth,
  rollUp,
  rooted,
  sameSpace,
  spaceArgument,
  spaceOfKehikotPath,
  spaceRefSchema,
  moduleDir,
  strictlyBelow,
  trackerScopeOf,
  unionOf,
  walk,
  type SpaceNode,
  type SubtreeNode,
} from '../src/index.js'
import { readSubtree } from '../src/serve/index.js'

/**
 * 2.137.0: a space's subtree, one rule at every depth. Root is a node like any other, so every helper is run at
 * Root, at depth 1 and at depth 5 with the SAME assertions: the helper is told only "this node", never which depth.
 */

const REPO = join(import.meta.dir, '..')

const leaf = (id: string): SpaceNode => ({ id, name: id.toUpperCase(), children: [] })
/** Two children under every viewed node, a grandchild under the first: the same shape below Root, depth 1 and depth 5. */
const shape = (prefix: string): SpaceNode[] => [
  { id: `${prefix}a`, name: `${prefix}A`, children: [leaf(`${prefix}a1`)] },
  leaf(`${prefix}b`),
]
const deep = (depth: number, prefix: string): SpaceNode => {
  let node: SpaceNode = { id: `d${depth}`, name: `D${depth}`, children: shape(prefix) }
  for (let at = depth - 1; at >= 1; at -= 1) node = { id: `d${at}`, name: `D${at}`, children: [node] }
  return node
}
/** Root holds `ra` (with `ra1`) and `rb` like any viewed space, plus `d1` (whose own children are `xa`, `xb`) and a chain to `d5`. */
const TREE: SpaceNode[] = [...shape('r'), { id: 'd1', name: 'D1', children: shape('x') }, { id: 'c1', name: 'C1', children: [{ id: 'c2', name: 'C2', children: [{ id: 'c3', name: 'C3', children: [{ id: 'c4', name: 'C4', children: [{ ...deep(1, 'y'), id: 'c5', name: 'C5' }] }] }] }] }]

/** The three viewed spaces and the prefix of the children each holds. Root's extra children are skipped by `own`. */
const VIEWS: { name: string; ids: string[]; prefix: string }[] = [
  { name: 'Root', ids: [], prefix: 'r' },
  { name: 'depth 1', ids: ['d1'], prefix: 'x' },
  { name: 'depth 5', ids: ['c1', 'c2', 'c3', 'c4', 'c5'], prefix: 'y' },
]

const mine = (view: SubtreeNode, prefix: string) => (node: SubtreeNode) => node === view || node.id.startsWith(prefix)

describe('2.137.0 the subtree core', () => {
  test('is in the CHANGELOG and README, and says the rule in docs/subtree.md', () => {
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.137.0')
    expect(readFileSync(join(REPO, 'README.md'), 'utf8')).toContain('| 2.137.0 |')
    expect(readFileSync(join(REPO, 'docs/subtree.md'), 'utf8')).toContain('inSubtree')
    expect(PROTOCOL).toBe(2)
    expect(NOTES_VERSION).toBeGreaterThanOrEqual(19)
  })

  test('Root is a node: path [], depth 0, called Root, holding the top-level spaces', () => {
    const root = rooted(TREE)
    expect(root).toMatchObject({ id: '', name: ROOT_SPACE_NAME, ids: [], path: [], depth: 0 })
    expect(root.children.map((child) => child.id)).toEqual(TREE.map((node) => node.id))
    expect(nodeOf(TREE, null)?.depth).toBe(0)
    expect(nodeOf(TREE, [])?.ids).toEqual([])
    expect(nodeOf(TREE, ['nope'])).toBeNull()
  })

  for (const view of VIEWS) {
    describe(`at ${view.name}`, () => {
      const at = nodeOf(TREE, view.ids)!
      const p = view.prefix
      const own = mine(at, p)

      test('nodeOf finds it with its whole path, from a tree or a rooted tree', () => {
        expect(at.ids).toEqual(view.ids)
        expect(at.depth).toBe(view.ids.length)
        expect(nodeOf(rooted(TREE), view.ids)).toEqual(at)
        expect(nodeOf(TREE, { path: view.ids.map((id) => ({ id })) })?.ids).toEqual(view.ids)
      })

      test('walk and flatten go pre-order in tree order, depths relative to the view', () => {
        const listed = flatten(at).filter((one) => own(one.node))
        expect(listed.map((one) => [one.node.id, one.relDepth])).toEqual([
          [at.id, 0],
          [`${p}a`, 1],
          [`${p}a1`, 2],
          [`${p}b`, 1],
        ])
        const seen: string[] = []
        walk(at, (node) => {
          if (own(node)) seen.push(node.id)
          return node.id === `${p}a` ? false : undefined
        })
        expect(seen).toEqual([at.id, `${p}a`, `${p}b`])
        expect(relDepth(nodeOf(TREE, [...view.ids, `${p}a`, `${p}a1`])!, at)).toBe(2)
      })

      test('rollUp is applied bottom-up the same way: counts and states', () => {
        const count = rollUp<number, number>(at, (node) => (own(node) ? 1 : 0), (self, kids) => self + kids.reduce((a, b) => a + (b ?? 0), 0))
        expect(count).toBe(4)
        const state = rollUp<'done' | 'open', 'done' | 'open'>(
          at,
          (node) => (node.id === `${p}b` ? 'open' : 'done'),
          (self, kids) => (self === 'done' && kids.every((kid) => kid === 'done') ? 'done' : 'open'),
        )
        expect(state).toBe('open')
        expect(rollUp<string, string>(nodeOf(TREE, [...view.ids, `${p}a`])!, (node) => node.id, (self, kids) => [self, ...kids].join('+'))).toBe(`${p}a+${p}a1`)
      })

      test('unionOf gathers what the subtree holds, in tree order, once', () => {
        const refs = unionOf(at, (node) => (own(node) ? [`gh#${node.id.length}`, node.id] : []))
        expect(refs.filter((ref) => !ref.startsWith('gh#'))).toEqual([at.id, `${p}a`, `${p}a1`, `${p}b`])
        expect(new Set(refs).size).toBe(refs.length)
      })

      test('nest keeps a space that holds nothing as a node', () => {
        const nested = nest(at, (node) => (node.id === `${p}a1` ? ['note'] : null))
        const a = nested.children.find((child) => child.node.id === `${p}a`)!
        expect(a.own).toBeNull()
        expect(a.children[0]!.own).toEqual(['note'])
        expect(nested.children.find((child) => child.node.id === `${p}b`)!.own).toBeNull()
      })

      test('inSubtree: itself and everything under it, never beside or above it', () => {
        expect(inSubtree(view.ids, view.ids)).toBe(true)
        expect(inSubtree(view.ids, [...view.ids, `${p}a`, `${p}a1`])).toBe(true)
        expect(strictlyBelow(view.ids, view.ids)).toBe(false)
        expect(strictlyBelow(view.ids, [...view.ids, `${p}b`])).toBe(true)
        expect(sameSpace(view.ids, at)).toBe(true)
        if (view.ids.length) {
          expect(inSubtree(view.ids, view.ids.slice(0, -1))).toBe(false)
          expect(inSubtree(view.ids, [...view.ids.slice(0, -1), 'elsewhere'])).toBe(false)
        }
      })

      test('familyOf: its parent is the space directly above it, its children its own', () => {
        const family = familyOf(TREE, view.ids)!
        expect(family.parent).toEqual(view.ids.length ? at.path.slice(0, -1) : null)
        expect(family.children.map((child) => child.id).filter((id) => id.startsWith(p))).toEqual([`${p}a`, `${p}b`])
        expect(familyOf(TREE, [...view.ids, `${p}a`])!.parent).toEqual(at.path.length ? at.path : [])
        expect(familyOf(TREE, [...view.ids, `${p}a`, `${p}a1`])!.parent!.map((step) => step.id)).toEqual([...view.ids, `${p}a`])
      })

      test('doorSpaceOf: a path names it, and so does the conversation’s own place', () => {
        const asked = doorSpaceOf({ space: view.ids.length ? view.ids.join('/') : '/' }, TREE)
        expect(asked).toMatchObject({ ok: true, ids: view.ids, from: 'arguments' })
        const session = doorSpaceOf({}, TREE, { epic: null, parts: [], space: at.path.length ? at.path : null })
        expect(session).toMatchObject({ ok: true, ids: view.ids, from: 'session' })
        expect(doorSpaceOf({ space: [...view.ids, 'missing'] }, TREE).ok).toBe(false)
      })
    })
  }

  test('Root holds everything, including what has no space', () => {
    expect(inSubtree(null, null)).toBe(true)
    expect(inSubtree([], ['c1', 'c2', 'c3'])).toBe(true)
    expect(inSubtree(['d1'], null)).toBe(false)
  })

  test('picked children narrow inSubtree to those children, at any depth', () => {
    const picked = { path: [{ id: 'd1' }], picked: ['xa'] }
    expect(inSubtree(picked, ['d1', 'xa', 'xa1'])).toBe(true)
    expect(inSubtree(picked, ['d1', 'xb'])).toBe(false)
  })
})

describe('2.137.0 the door’s space', () => {
  test('one argument, advertised once; the older names are read, never advertised', () => {
    expect(DOOR_ARGUMENTS.space).toBe('space')
    expect(Object.keys(spaceArgument)).toEqual(['space'])
    expect(SPACE_ALIASES).toEqual(['epic', 'part', 'parts'])
    expect(JSON.stringify(spaceArgument)).not.toContain('epic')
  })

  test('order: space, then epic with part(s), then the place, then Root', () => {
    const place = { epic: 'd1', parts: [], space: [{ id: 'd1', name: 'D1' }] }
    expect(doorSpaceOf({ space: 'ra', epic: 'd1' }, TREE, place)).toMatchObject({ ok: true, ids: ['ra'], deprecated: [] })
    expect(doorSpaceOf({ epic: 'd1', part: 'xa' }, TREE, null)).toMatchObject({ ok: true, ids: ['d1', 'xa'], deprecated: ['epic', 'part'] })
    expect(doorSpaceOf({ epic: 'd1', parts: ['xa', 'xb'] }, TREE, null)).toMatchObject({ ok: true, ids: ['d1'] })
    expect(doorSpaceOf({}, TREE, place)).toMatchObject({ ok: true, ids: ['d1'], from: 'session' })
    expect(doorSpaceOf({}, TREE, null)).toMatchObject({ ok: true, ids: [], said: ROOT_SPACE_NAME, from: 'root' })
    expect(doorSpaceOf({ space: [] }, TREE, place)).toMatchObject({ ok: true, ids: [], said: ROOT_SPACE_NAME })
  })

  test('one id names its space when it is unique, and is refused with the paths when it is not', () => {
    expect(doorSpaceOf({ space: 'c3' }, TREE)).toMatchObject({ ok: true, ids: ['c1', 'c2', 'c3'], said: 'C1 › C2 › C3' })
    const twice = [...TREE, { id: 'z', name: 'Z', children: [leaf('c3')] }]
    const refused = doorSpaceOf({ space: 'c3' }, twice)
    expect(refused.ok).toBe(false)
    expect(refused.ok ? '' : refused.why).toContain('Name it by its path')
  })
})

describe('2.137.0 the tracker’s scope is a subtree', () => {
  test('space is a scope; [] is the whole project', () => {
    expect(methodParams['tracker.get'].safeParse({ space: ['d1', 'xa'] }).success).toBe(true)
    expect(methodParams['tracker.get'].safeParse({ space: [] }).success).toBe(true)
    expect(methodParams['tracker.refresh'].safeParse({ space: ['d1'] }).success).toBe(true)
    expect(methodParams['tracker.get'].safeParse({ space: ['d1'], epic: 'd1' }).success).toBe(false)
    expect(spaceRefSchema.safeParse(['Not An Id']).success).toBe(false)
  })

  test('epic and project are the older spellings of a space; parts no longer needs epic and changes nothing', () => {
    expect(trackerScopeOf({ epic: 'd1' })).toEqual({ space: ['d1'] })
    expect(trackerScopeOf({ project: true })).toEqual({ space: [] })
    expect(trackerScopeOf({ space: ['d1', 'xa'] })).toEqual({ space: ['d1', 'xa'] })
    expect(trackerScopeOf({ refs: ['gh#1'] })).toEqual({ refs: ['gh#1'] })
    expect(methodParams['tracker.get'].safeParse({ project: true, parts: true }).success).toBe(true)
  })
})

describe('2.137.0 the subtree on disk', () => {
  test('spaceOfKehikotPath is moduleDir read backwards, at Root, depth 1 and depth 5', () => {
    for (const view of VIEWS) {
      const dir = moduleDir('/p', 'kehikot.notes', view.ids)!
      expect(spaceOfKehikotPath(`${dir.slice('/p/'.length)}/notes.json`)).toEqual({ ids: view.ids, module: 'notes', rest: 'notes.json' })
    }
    expect(spaceOfKehikotPath('spaces/auth/modules/paper/section.tex')).toEqual({ ids: ['auth'], module: 'paper', rest: 'section.tex' })
    expect(spaceOfKehikotPath('.kehikot/paper/auth/main.tex')).toBeNull()
    expect(spaceOfKehikotPath('.kehikot/spaces/Not An Id/modules/paper/x')).toBeNull()
    expect(spaceOfKehikotPath('src/index.ts')).toBeNull()
  })

  test('readSubtree reads each space’s folder, nested in the tree’s order, at Root, depth 1 and depth 5', () => {
    const project = mkdtempSync(join(tmpdir(), 'subtree-'))
    try {
      for (const view of VIEWS) {
        for (const child of [`${view.prefix}b`, `${view.prefix}a`]) {
          const dir = moduleDir(project, 'kehikot.notes', [...view.ids, child])!
          mkdirSync(dir, { recursive: true })
          writeFileSync(join(dir, 'notes.json'), JSON.stringify([child]))
        }
        const read = readSubtree(project, 'kehikot.notes', TREE, view.ids, (dir) => JSON.parse(readFileSync(join(dir, 'notes.json'), 'utf8')) as string[])!
        expect(read.node.ids).toEqual(view.ids)
        expect(read.own).toBeNull()
        const mine = read.children.filter((child) => child.node.id.startsWith(view.prefix))
        expect(mine.map((child) => child.own)).toEqual([[`${view.prefix}a`], [`${view.prefix}b`]])
        expect(mine[0]!.children[0]!.own).toBeNull()
      }
      expect(readSubtree(project, 'kehikot.notes', TREE, ['gone'], () => 1)).toBeNull()
    } finally {
      rmSync(project, { recursive: true, force: true })
    }
  })
})
