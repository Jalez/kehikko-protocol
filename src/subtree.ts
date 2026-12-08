import { z } from 'zod'
import { LIMITS } from './limits.js'
import { spaceFromEpicParts } from './compat.js'
import { placeSpaceIds } from './instance.js'
import { SPACE_ID, doorSpace, eachSpace, findSpace, mapSpaces, pickedOf, spaceIdsOf, spaceSaid, type SpaceLike, type SpaceNode, type SpaceStep } from './spaces.js'
import type { DoorPlace } from './door.js'
import { KEHIKOT_DIR, TREE_MODULES, TREE_SPACES } from './project.js'

/**
 * 2.137.0. A space's subtree: THE one rule every module and the host share for "a space shows what is specific to
 * it, and its whole subtree nested like the tree; Root shows everything" (docs/subtree.md).
 *
 * Root is a node like any other. `rooted(tree)` puts the project's tree under one node, `Root`, whose path is `[]`,
 * so Root, a top-level space and a space nine deep go through the same code: no helper here has a branch for Root,
 * for the top level or for any depth, and nothing here knows an epic or a part. A space is named by its ids, root
 * first, and `[]` (or `null`) is Root everywhere.
 *
 * - `nodeOf(tree, space)`: the space's node, or null when it is gone.
 * - `walk(node, visit)` / `flatten(node)`: the subtree pre-order, in tree order: the order a view shows it.
 * - `rollUp(node, own, combine)`: the ONE roll-up (latest, counts, states, refs), bottom-up.
 * - `nest(node, own)`: what each space holds itself, nested like the tree; a space holding nothing stays a node.
 * - `inSubtree(view, candidate)` / `strictlyBelow(view, candidate)`: the space itself or anything under it.
 * - `spaceArgument` / `doorSpaceOf(args, tree, place)`: the `space` a door tool takes, read once at the edge.
 *
 * Pure. Ids are compared, never names.
 */

/** What a person calls the root space: the project itself. The one spelling; every module and the host say it. */
export const ROOT_SPACE_NAME = 'Root'

/** A space named by its ids, root first, with `[]` for Root: what a door, a method or a stored record carries. */
export const spaceRefSchema = z.array(z.string().regex(SPACE_ID, 'a space id is lowercase letters, digits and dashes')).max(LIMITS.SPACE_DEPTH)
export type SpaceRef = z.infer<typeof spaceRefSchema>

/** One node of a rooted tree: a space with its whole path. Root is `{ id: '', name: 'Root', ids: [], path: [], depth: 0 }`. */
export interface SubtreeNode {
  /** The space's own id; `''` for Root. */
  id: string
  name: string
  /** Its ids, root first; `[]` for Root. */
  ids: string[]
  /** Its steps, root first, with names; `[]` for Root. `spaceSaid(path)` says it. */
  path: SpaceStep[]
  /** How deep it is in the project: Root 0, a top-level space 1. `relDepth` gives the depth under a viewed space. */
  depth: number
  children: SubtreeNode[]
}

/** The project's tree under its Root node: the one node every helper here starts from. Built by the one walk (`mapSpaces`). Pure. */
export function rooted(tree: readonly SpaceNode[]): SubtreeNode {
  const names = new Map<string, string>()
  for (const { node, path } of eachSpace(tree)) names.set(path.join('/'), node.name)
  const children = mapSpaces<SpaceNode, SubtreeNode>(tree, (node, ids, made) => ({
    id: node.id,
    name: node.name,
    ids,
    path: ids.map((id, at) => ({ id, name: names.get(ids.slice(0, at + 1).join('/')) ?? '' })),
    depth: ids.length,
    children: made,
  }))
  return { id: '', name: ROOT_SPACE_NAME, ids: [], path: [], depth: 0, children }
}

/**
 * The node of the space named by `space` (a space, a path of steps or ids; `null` or `[]` for Root), from a tree
 * (`spaces.tree`) or a rooted one. Null when the tree has no such space: it moved or was removed. Pure.
 */
export function nodeOf(tree: readonly SpaceNode[] | SubtreeNode, space: SpaceLike | null | undefined): SubtreeNode | null {
  let node: SubtreeNode | null = Array.isArray(tree) ? rooted(tree as readonly SpaceNode[]) : (tree as SubtreeNode)
  for (const id of spaceIdsOf(space)) {
    node = node.children.find((child) => child.id === id) ?? null
    if (!node) return null
  }
  return node
}

/** How deep `node` is under the viewed space `view`: 0 for the space itself, 1 for its children. Pure. */
export function relDepth(node: Pick<SubtreeNode, 'depth'>, view: Pick<SubtreeNode, 'depth'>): number {
  return node.depth - view.depth
}

/**
 * Every space of `node`'s subtree, the node itself first, pre-order in tree order: the order a view shows them.
 * `visit` is told each node and its depth under `node`; returning `false` skips that node's children. Pure.
 */
export function walk(node: SubtreeNode, visit: (node: SubtreeNode, relDepth: number) => void | false): void {
  const go = (at: SubtreeNode): void => {
    if (visit(at, relDepth(at, node)) === false) return
    for (const child of at.children) go(child)
  }
  go(node)
}

/** `walk` as a list: each space of the subtree with its depth under `node`, for a list rendering. Pure. */
export function flatten(node: SubtreeNode): { node: SubtreeNode; relDepth: number }[] {
  return [{ node, relDepth: 0 }, ...eachSpace(node.children).map((one) => ({ node: one.node, relDepth: relDepth(one.node, node) }))]
}

/**
 * THE roll-up: what a space shows for itself and everything under it. `own(node)` is what the space holds itself;
 * `combine(own, children, node)` is applied bottom-up, `children` being each child's rolled-up result in tree order.
 * The same at every depth, Root included: latest (max), counts (sum), state (all done ⇒ done; any failing ⇒
 * failing), refs (union) are each one `combine`. Pure.
 */
export function rollUp<Own, Rolled>(node: SubtreeNode, own: (node: SubtreeNode) => Own, combine: (own: Own, children: Rolled[], node: SubtreeNode) => Rolled): Rolled {
  return combine(
    own(node),
    node.children.map((child) => rollUp(child, own, combine)),
    node,
  )
}

/**
 * Everything the spaces of a subtree hold, in tree order, each value once: the union roll-up (a space's refs, the
 * files it holds). `key` tells two values apart (the value itself by default). Pure.
 */
export function unionOf<T>(node: SubtreeNode, own: (node: SubtreeNode) => readonly T[], key: (value: T) => unknown = (value) => value): T[] {
  const seen = new Set<unknown>()
  const out: T[] = []
  walk(node, (at) => {
    for (const value of own(at)) {
      const k = key(value)
      if (seen.has(k)) continue
      seen.add(k)
      out.push(value)
    }
  })
  return out
}

/** What one space holds itself (`own`, null for nothing), with its sub-spaces' the same way, nested like the tree. */
export interface Nested<T> {
  node: SubtreeNode
  own: T | null
  children: Nested<T>[]
}

/**
 * What every space of `node`'s subtree holds itself, nested like the tree, in tree order. A space that holds nothing
 * is kept as a node with `own: null`, so a view can still say "nothing here yet" under its heading. Pure; `/serve`'s
 * readers call it with a reader of each space's folder.
 */
export function nest<T>(node: SubtreeNode, own: (node: SubtreeNode) => T | null): Nested<T> {
  return { node, own: own(node), children: node.children.map((child) => nest(child, own)) }
}

/**
 * THE RULE for "in this space or below": whether `candidate` is the space `view` names or any space under it, at any
 * depth. Root (`null`, `[]`) holds everything, including what has no space. With children picked in `view` (a
 * `Space`'s `picked`), only those children and what is under them are in. Pure; ids only.
 */
export function inSubtree(view: SpaceLike | null | undefined, candidate: SpaceLike | null | undefined): boolean {
  const above = spaceIdsOf(view)
  const below = spaceIdsOf(candidate)
  if (below.length < above.length) return false
  for (let at = 0; at < above.length; at += 1) if (above[at] !== below[at]) return false
  const picked = pickedOf(view)
  if (picked.length === 0) return true
  const child = below[above.length]
  return child !== undefined && picked.includes(child)
}

/** Whether two spaces are the same space (ids only; picked children are not read). Root is `[]`. Pure. */
export function sameSpace(a: SpaceLike | null | undefined, b: SpaceLike | null | undefined): boolean {
  const one = spaceIdsOf(a)
  const two = spaceIdsOf(b)
  return one.length === two.length && one.every((id, at) => two[at] === id)
}

/**
 * Whether `candidate` is strictly under `view`: in its subtree and not the space itself. What a space's conversation
 * reaches as their parent (its sub-spaces at any depth, never itself). Root's subtree is every space. Picked
 * children are not read: a parent's subtree is all of it. Pure; ids only.
 */
export function strictlyBelow(view: SpaceLike | null | undefined, candidate: SpaceLike | null | undefined): boolean {
  return inSubtree(spaceIdsOf(view), candidate) && !sameSpace(view, candidate)
}

/** 2.128.0. A space's family in its tree: the path of its parent space, and its direct sub-spaces, in order. */
export interface SpaceFamily {
  /** The parent's steps: `[]` when the parent is Root (a top-level space); null only for Root, which has no parent. */
  parent: SpaceStep[] | null
  children: SpaceStep[]
}

/**
 * 2.128.0. The parent and the direct sub-spaces of the space at `ids`, at any depth, Root (`[]`) included: what every
 * space's conversation is told of its place. 2.137.0: Root is a node like any other, so `familyOf(tree, [])` is
 * Root's family (no parent; the top-level spaces as its children), and a top-level space's parent is Root, `[]`.
 * Null when the tree has no such space. Pure; ids only.
 */
export function familyOf(tree: readonly SpaceNode[], ids: readonly string[]): SpaceFamily | null {
  const node = nodeOf(tree, ids)
  if (!node) return null
  return {
    parent: node.depth === 0 ? null : node.path.slice(0, -1),
    children: node.children.map((child) => ({ id: child.id, name: child.name })),
  }
}

/** @deprecated 2.137.0: `familyOf(tree, [])`, Root being a space like any other. */
export function rootFamily(tree: readonly SpaceNode[]): SpaceFamily {
  return familyOf(tree, [])!
}

/** @deprecated 2.137.0: `inSubtree`, the same rule under its one name. */
export const spaceWithin = inSubtree

/** @deprecated 2.137.0: `strictlyBelow`, which reads Root (`[]`) as every space's parent the same way. */
export const spaceUnder = strictlyBelow

/**
 * 2.137.0. Which space and module a path into `.kehikot/` is a file of: `.kehikot/spaces/<a>/spaces/<b>/modules/<m>/…`
 * is `{ ids: ['a', 'b'], module: '<m>', rest: '…' }`, and `.kehikot/modules/<m>/…` is Root's. The inverse of
 * `moduleDir(p, id, space)`; readers (owner labels, notes, file opens) use it and never parse such a path by hand.
 * Takes a path relative to the project (`.kehikot/…`) or to `.kehikot` itself; null for anything else, a flat
 * `.kehikot/<m>/` path included. Pure.
 */
export function spaceOfKehikotPath(path: string): { ids: string[]; module: string; rest: string } | null {
  const parts = path.replace(/\\/g, '/').split('/').filter((one) => one !== '' && one !== '.')
  if (parts[0] === KEHIKOT_DIR) parts.shift()
  const ids: string[] = []
  while (parts[0] === TREE_SPACES) {
    const id = parts[1]
    if (id === undefined || !SPACE_ID.test(id) || ids.length >= LIMITS.SPACE_DEPTH) return null
    ids.push(id)
    parts.splice(0, 2)
  }
  if (parts[0] !== TREE_MODULES || !parts[1]) return null
  return { ids, module: parts[1], rest: parts.slice(2).join('/') }
}

/* ------------------------------------------------------------------------ *
 * The `space` a door tool takes
 * ------------------------------------------------------------------------ */

/**
 * The JSON-schema property every door tool that is about a space spreads into its `inputSchema.properties`:
 * `space`, a path of ids (`"auth/sign-in"` or `["auth", "sign-in"]`), one id when it names exactly one space, or
 * `[]` (or `"/"`) for Root. The older `epic`, `part` and `parts` are still read by `doorSpaceOf`, never advertised.
 */
export const spaceArgument = {
  space: {
    description:
      'The space this is about: its path of ids ("auth/sign-in" or ["auth","sign-in"]), or one id when it names exactly one space; [] or "/" is Root, the whole project. '
      + 'Absent: this conversation’s own space. A space includes everything under it.',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' }, maxItems: LIMITS.SPACE_DEPTH }],
  },
} as const

/** The door arguments `doorSpaceOf` reads besides `space`, in the order it tries them; read, never advertised. */
export const SPACE_ALIASES = ['epic', 'part', 'parts'] as const

/** What `doorSpaceOf` found: the space's ids and steps, what to call it, and which aliases the call used. */
export type DoorSpace =
  | { ok: true; ids: string[]; path: SpaceStep[]; said: string; from: 'arguments' | 'session' | 'root'; deprecated: string[] }
  | { ok: false; why: string }

const stringsOf = (value: unknown): string[] =>
  typeof value === 'string' && value.trim() ? [value.trim()] : Array.isArray(value) ? value.filter((one): one is string => typeof one === 'string' && one.trim() !== '').map((one) => one.trim()) : []

const found = (tree: readonly SpaceNode[], ids: readonly string[], from: 'arguments' | 'session' | 'root', deprecated: string[]): DoorSpace => {
  if (ids.length === 0) return { ok: true, ids: [], path: [], said: ROOT_SPACE_NAME, from, deprecated }
  const at = findSpace(tree, { ids })
  return at.ok ? { ok: true, ids: at.path.map((step) => step.id), path: at.path, said: spaceSaid(at.path), from, deprecated } : at
}

/**
 * THE RULE for which space a door call is about, read once at the edge: the `space` argument; else the older `epic`
 * with `part`/`parts` (`spaceFromEpicParts`: one part is that child, several are the epic); else the conversation's
 * own place (`DoorPlace.space`, or its epic and parts); else Root. A path must exist step by step and one id must name
 * one space (`findSpace`); `[]` or `"/"` is Root. `deprecated` lists the aliases the call used, so a door can say so.
 * Pure.
 */
export function doorSpaceOf(args: Record<string, unknown>, tree: readonly SpaceNode[], place: Pick<DoorPlace, 'epic' | 'parts' | 'space'> | null = null): DoorSpace {
  const raw = Object.hasOwn(args, 'space') ? args.space : undefined
  if ((Array.isArray(raw) && raw.length === 0) || (typeof raw === 'string' && raw.trim() === '/')) return found(tree, [], 'arguments', [])
  if (raw !== undefined && raw !== null && !(typeof raw === 'string' && raw.trim() === '')) {
    const asked = doorSpace(args)
    if (!asked) return { ok: false, why: 'space is a path of ids ("auth/sign-in"), one id, or [] for Root.' }
    if ('ids' in asked) return found(tree, asked.ids, 'arguments', [])
    const one = findSpace(tree, asked)
    return one.ok ? found(tree, one.path.map((step) => step.id), 'arguments', []) : one
  }
  const epic = stringsOf(Object.hasOwn(args, 'epic') ? args.epic : undefined)[0]
  if (epic !== undefined) {
    const parts = [...stringsOf(Object.hasOwn(args, 'part') ? args.part : undefined), ...stringsOf(Object.hasOwn(args, 'parts') ? args.parts : undefined)]
    const deprecated = SPACE_ALIASES.filter((name) => Object.hasOwn(args, name) && stringsOf(args[name]).length > 0)
    const space = spaceFromEpicParts(epic, parts)
    if (!space) return { ok: false, why: `${epic} is not a space id.` }
    return found(tree, space.ids, 'arguments', [...deprecated])
  }
  if (place) {
    return found(tree, placeSpaceIds({ epic: place.epic, parts: place.parts, space: place.space?.map((step) => step.id) }), 'session', [])
  }
  return found(tree, [], 'root', [])
}
