import { describe, expect, test } from 'bun:test'

import { chainEdges, chainOf, nextUpLine, unconnectedLine, type SpaceNode } from '../src/index.ts'

const n = (id: string, name: string, children: SpaceNode[] = []): SpaceNode => ({ id, name, children }) as SpaceNode

/*
 * Root › { Auth › { Design, Build › { A, B, C › { X, Y, Z } }, Ship }, Docs }: the same rule at Root, depth 1 and depth 3.
 */
const TREE: SpaceNode[] = [
  n('auth', 'Auth', [n('design', 'Design'), n('build', 'Build', [n('a', 'A'), n('b', 'B'), n('c', 'C', [n('x', 'X'), n('y', 'Y'), n('z', 'Z')])]), n('ship', 'Ship')]),
  n('docs', 'Docs'),
]
const p = (s: string) => s.split('/')
const blocks = (from: string, to: string) => ({ from: p(from), to: p(to), kind: 'blocks' as const })
const doneOf = (done: string[]) => (ids: readonly string[]) => done.includes(ids.join('/'))

describe('2.145.0: a space’s sub-spaces as an ordered chain (space-chain.ts)', () => {
  test('chainEdges: blocks links and plans’ order, one relation; shares links are no order', () => {
    const edges = chainEdges([blocks('auth/design', 'auth/build'), { from: p('auth'), to: p('docs'), kind: 'shares' }], { edges: [{ from: p('auth/build'), to: p('auth/ship') }] })
    expect(edges.map((one) => `${one.from.join('/')}>${one.to.join('/')}`)).toEqual(['auth/design>auth/build', 'auth/build>auth/ship'])
  })

  test('depth 1: a linear chain is ordered, nothing unconnected, next is the first not done whose predecessors are done', () => {
    const edges = chainEdges([blocks('auth/design', 'auth/build'), blocks('auth/build', 'auth/ship')], null)
    const none = chainOf(TREE, edges, ['auth'], doneOf([]))!
    expect(none.order).toEqual([p('auth/design'), p('auth/build'), p('auth/ship')])
    expect(none.after).toEqual([[], [p('auth/design')], [p('auth/build')]])
    expect(none.unconnected).toEqual([])
    expect(none.next).toEqual(p('auth/design'))
    expect(none.done).toBe(false)
    expect(chainOf(TREE, edges, ['auth'], doneOf(['auth/design']))!.next).toEqual(p('auth/build'))
    const all = chainOf(TREE, edges, ['auth'], doneOf(['auth/design', 'auth/build', 'auth/ship']))!
    expect(all.next).toBeNull()
    expect(all.done).toBe(true)
    /* A space's done is its last link done. */
    expect(chainOf(TREE, edges, ['auth'], doneOf(['auth/ship']))!.done).toBe(true)
  })

  test('Root: the top-level spaces are a chain like any other', () => {
    const chain = chainOf(TREE, chainEdges([blocks('docs', 'auth')], null), [], doneOf([]))!
    expect(chain.order).toEqual([p('docs'), p('auth')])
    expect(chain.next).toEqual(p('docs'))
    expect(chain.unconnected).toEqual([])
  })

  test('depth 3: an edge deeper in the subtree counts between the two children it runs across', () => {
    const edges = chainEdges([blocks('auth/build/c/z/q', 'auth/build/c/x')], null)
    const chain = chainOf(TREE, edges, p('auth/build/c'), doneOf([]))!
    expect(chain.order).toEqual([p('auth/build/c/y'), p('auth/build/c/z'), p('auth/build/c/x')])
    expect(chain.after[2]).toEqual([p('auth/build/c/z')])
    /* Y is linked to nothing: flagged, after the chain's last link. */
    expect(chain.unconnected).toEqual([{ space: p('auth/build/c/y'), after: p('auth/build/c/x') }])
    /* An edge into Build from Design is Auth's, not Build's. */
    expect(chainOf(TREE, chainEdges([blocks('auth/design', 'auth/build/a')], null), p('auth/build'), doneOf([]))!.unconnected.length).toBe(3)
  })

  test('nothing linked: each is unconnected, suggested in tree order as a chain', () => {
    const chain = chainOf(TREE, [], p('auth/build'), doneOf([]))!
    expect(chain.unconnected).toEqual([
      { space: p('auth/build/a'), after: null },
      { space: p('auth/build/b'), after: p('auth/build/a') },
      { space: p('auth/build/c'), after: p('auth/build/b') },
    ])
    expect(chain.next).toEqual(p('auth/build/a'))
  })

  test('parallel branches: both are next candidates, the first in order wins; done needs every last link', () => {
    const edges = chainEdges([blocks('auth/design', 'auth/build'), blocks('auth/design', 'auth/ship')], null)
    const chain = chainOf(TREE, edges, ['auth'], doneOf(['auth/design', 'auth/build']))!
    expect(chain.next).toEqual(p('auth/ship'))
    expect(chain.done).toBe(false)
  })

  test('a leaf has no chain; a space the tree lacks is null', () => {
    const leaf = chainOf(TREE, [], ['docs'], doneOf([]))!
    expect(leaf.order).toEqual([])
    expect(leaf.done).toBeNull()
    expect(leaf.next).toBeNull()
    expect(chainOf(TREE, [], ['gone'], doneOf([]))).toBeNull()
  })

  test('a loop (which a host refuses to make) still orders every sub-space once', () => {
    const chain = chainOf(TREE, chainEdges([blocks('auth/design', 'auth/build'), blocks('auth/build', 'auth/design')], null), ['auth'], doneOf([]))!
    expect(chain.order.map((one) => one.join('/')).sort()).toEqual(['auth/build', 'auth/design', 'auth/ship'])
  })

  test('the words: next up by its whole path, done, and unconnected with a suggestion that is never forced', () => {
    const edges = chainEdges([blocks('auth/design', 'auth/build')], null)
    const chain = chainOf(TREE, edges, ['auth'], doneOf(['auth/design']))
    expect(nextUpLine(TREE, chain)).toContain('Next up: Auth › Build (auth/build)')
    expect(nextUpLine(TREE, chain)).toContain('start_in_space')
    expect(unconnectedLine(TREE, chain)).toContain('Auth › Ship (auth/ship) — after Auth › Build (auth/build)?')
    expect(unconnectedLine(TREE, chain)).toContain('truly depends on none of the others, and say why')
    expect(nextUpLine(TREE, chainOf(TREE, [], ['auth'], () => true))).toContain('chain of sub-spaces is done')
    expect(nextUpLine(TREE, chainOf(TREE, [], ['docs'], doneOf([])))).toBeNull()
    expect(unconnectedLine(TREE, chainOf(TREE, chainEdges([blocks('auth/design', 'auth/build'), blocks('auth/build', 'auth/ship')], null), ['auth'], doneOf([])))).toBeNull()
    expect(unconnectedLine(TREE, chainOf(TREE, [], ['docs'], doneOf([])))).toBeNull()
  })
})
