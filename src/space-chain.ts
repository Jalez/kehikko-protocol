import type { LinkAsk, PlanSpaceEdge, SpacePlans } from './space-links.js'
import { spaceAt, spaceSaid, type SpaceNode } from './spaces.js'
import { nodeOf, type SubtreeNode } from './subtree.js'

/**
 * 2.145.0. A space's sub-spaces as an ordered chain to "done" (Jalez/kehikko#579): sub-space-driven work favours a
 * linear path, each sub-space after the one before it, ending in the one whose completion means the parent is done;
 * parallel branches are the exception. THE ONE reading of that chain, the same at Root (`[]`) and at every depth, for
 * every host and module (the host's my_place, Inbox and running of sub-spaces; the Map's drawing).
 *
 * There is ONE relation between spaces — "after" — held in two places the protocol already reads as one: blocks links
 * (`space-links.ts`, from → to: `to` comes after `from`) and the order of one plan's steps (`PlanSpaceEdge`, a step being
 * a child space since 2.138.0). `chainEdges` is their union, as `linkRefusal` takes it; nothing here keeps a second set.
 *
 * An edge between two spaces deeper in the subtree counts between the two children of the space it runs across
 * (`auth/login/a` blocks `auth/signup` puts Sign-up after Login in Auth's chain), so a chain reads the same at every
 * level. Pure; ids compared, never names.
 */

/** The "after" edges of a project: its blocks links and its plans' order, one list. */
export function chainEdges(links: readonly LinkAsk[], plans: Pick<SpacePlans, 'edges'> | null | undefined): PlanSpaceEdge[] {
  return [...links.filter((one) => one.kind === 'blocks').map((one) => ({ from: one.from, to: one.to })), ...(plans?.edges ?? [])]
}

/** One sub-space with no "after" edge to or from any sibling, and where it would go: after `after` (null: it would start the chain). */
export interface Unconnected {
  space: string[]
  after: string[] | null
}

/** A space's chain, as `chainOf` reads it. Every path is a whole path of ids, root first. */
export interface SpaceChain {
  /** The space read. */
  space: string[]
  /** Its sub-spaces in chain order: each after everything it comes after; ties (and a loop, which a host refuses to make) in tree order. */
  order: string[][]
  /** For each sub-space (by `order`'s index), the siblings it comes directly after. */
  after: string[][][]
  /** Sub-spaces linked to no sibling, each with where it would fit; empty when the space has fewer than two sub-spaces. */
  unconnected: Unconnected[]
  /** The first sub-space in `order` that is not done and all of whose predecessors are done: what runs next. Null when none is. */
  next: string[] | null
  /** The space's own "done" by its chain: every last link (a sub-space nothing comes after) done. Null with no sub-spaces. */
  done: boolean | null
}

/** The child of `space` an edge end lies under, or null when it is not strictly below `space`. */
function childOf(space: readonly string[], end: readonly string[]): string | null {
  if (end.length <= space.length) return null
  for (let at = 0; at < space.length; at += 1) if (end[at] !== space[at]) return null
  return end[space.length] ?? null
}

/**
 * THE RULE for a space's chain: its sub-spaces ordered by the "after" edges (`chainEdges`) that run between them (an edge
 * deeper in the subtree lifted to the two children it runs across), which are unconnected and where each would go (after
 * the chain's last link, then after one another, in tree order), what is next (the first not done whose predecessors are
 * all done) and whether the space is done by it (every last link done). `isDone` says whether a space is done (its state,
 * `spaceStateOf`, is `done`); a space it does not know is not done. Null when the tree has no such space. Pure.
 * 2.156.0: takes the tree rooted (`rooted`) as `nodeOf` does, so a caller asking about many spaces roots it once.
 */
export function chainOf(tree: readonly SpaceNode[] | SubtreeNode, edges: readonly PlanSpaceEdge[], space: readonly string[], isDone: (ids: readonly string[]) => boolean): SpaceChain | null {
  const node = nodeOf(tree, [...space])
  if (!node) return null
  const ids = node.children.map((child) => child.id)
  const index = new Map(ids.map((id, at) => [id, at]))
  const before = ids.map(() => new Set<number>())
  const touched = new Set<number>()
  for (const edge of edges) {
    const a = childOf(space, edge.from)
    const b = childOf(space, edge.to)
    if (a === null || b === null || a === b || !index.has(a) || !index.has(b)) continue
    before[index.get(b)!]!.add(index.get(a)!)
    touched.add(index.get(a)!).add(index.get(b)!)
  }
  /* Kahn's order, ties in tree order; what a loop leaves is appended in tree order. */
  const placed: number[] = []
  const left = new Set(ids.map((_, at) => at))
  while (left.size) {
    const ready = [...left].find((at) => [...before[at]!].every((one) => !left.has(one))) ?? Math.min(...left)
    placed.push(ready)
    left.delete(ready)
  }
  const path = (at: number): string[] => [...space, ids[at]!]
  const order = placed.map(path)
  const after = placed.map((at) => [...before[at]!].sort((x, y) => x - y).map(path))
  const unconnected: Unconnected[] = []
  if (ids.length > 1) {
    const last = [...placed].reverse().find((at) => touched.has(at))
    let tail: string[] | null = last === undefined ? null : path(last)
    for (let at = 0; at < ids.length; at += 1) {
      if (touched.has(at)) continue
      unconnected.push({ space: path(at), after: tail })
      tail = path(at)
    }
  }
  const done = (at: number): boolean => isDone(path(at))
  const nextAt = placed.find((at) => !done(at) && [...before[at]!].every(done))
  const hasAfter = new Set(before.flatMap((set) => [...set]))
  const lasts = ids.map((_, at) => at).filter((at) => !hasAfter.has(at))
  return {
    space: [...space],
    order,
    after,
    unconnected,
    next: nextAt === undefined ? null : path(nextAt),
    done: ids.length ? lasts.every(done) : null,
  }
}

/** A space in words: "Auth › Login (auth/login)". */
function said(tree: readonly SpaceNode[], ids: readonly string[]): string {
  const at = spaceAt(tree, ids)
  return `${at ? spaceSaid(at) : ids.join(' › ')} (${ids.join('/')})`
}

/**
 * What a space's conversation (my_place, the Inbox) is told of its chain's next step: "Next up: Auth › Login
 * (auth/login), …" or that its chain is done. Null with no sub-spaces, or when nothing can start (every one left waits
 * on one not done, or is under way already).
 */
export function nextUpLine(tree: readonly SpaceNode[], chain: SpaceChain | null): string | null {
  if (!chain || chain.done === null) return null
  if (chain.done) return 'Its chain of sub-spaces is done: every last link is done.'
  if (!chain.next) return null
  return `Next up: ${said(tree, chain.next)} — the first sub-space not done whose predecessors are done. Hand it out with start_in_space.`
}

/**
 * The sub-spaces linked to no sibling, each with the one-line suggestion of where it belongs in the chain. A
 * suggestion, never forced: a piece that truly does not depend on the others may run beside them, said why. Null when
 * every sub-space is linked (or there are fewer than two).
 */
export function unconnectedLine(tree: readonly SpaceNode[], chain: SpaceChain | null): string | null {
  if (!chain?.unconnected.length) return null
  const each = chain.unconnected.map((one) => `${said(tree, one.space)} — ${one.after ? `after ${said(tree, one.after)}?` : 'first in the chain?'}`)
  return (
    `Sub-spaces not linked to any sibling: ${each.join('; ')}. Sub-spaces work best as an ordered chain to done: link each after the one it follows `
    + '(edit_space create’s follows, or link_spaces). Leave one unlinked only when it truly depends on none of the others, and say why.'
  )
}
