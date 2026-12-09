import { z } from 'zod'
import { LIMITS } from './limits.js'
import { EPIC_SLUG, slugFrom } from './ids.js'

/**
 * Spaces (2.89.0): one nested concept in place of the two fixed levels "epic → parts".
 *
 * A project holds a tree of spaces. A space can hold spaces, to any depth (`LIMITS.SPACE_DEPTH`). The
 * top-level spaces are what the protocol called epics, and their children what it called parts, with
 * the SAME ids: an epic's slug is its top-level space's id, and a part's id is its child space's id.
 * So everything a module keyed by epic or by part keeps resolving.
 *
 * A host goes on filling `context.epic` and `context.parts` for modules that read them, by the one
 * mapping `epicPartsOf` below. A module that knows spaces reads `context.space` and narrows by the
 * subtree with `inSubtree` (`subtree.ts`, 2.137.0: one rule at every depth, Root a node like any other). See
 * docs/spaces.md and docs/subtree.md.
 */

/** A space's id: the class of characters of an epic's slug and a part's id, which are spaces' ids. */
export const SPACE_ID = new RegExp(EPIC_SLUG.source)

const spaceId = z.string().regex(SPACE_ID, 'a space id is lowercase letters, digits and dashes')

/** One step of a space's path: its id and what a person calls it. */
export const spaceStepSchema = z.object({
  id: spaceId,
  name: z.string().max(LIMITS.TITLE).catch(''),
})
export type SpaceStep = z.infer<typeof spaceStepSchema>

/** A space's path from its top-level space to it, root first: at least one step, at most `LIMITS.SPACE_DEPTH`. */
export const spacePathSchema = z.array(spaceStepSchema).min(1).max(LIMITS.SPACE_DEPTH)

/**
 * A path by ids alone, root first, at least one step: a space that IS a node of the tree (a row, a link's end, a
 * worktree's space, a door argument resolved against the tree). A PLACE takes `spaceRefSchema`, where `[]` is Root.
 */
export const spaceIdsSchema = z.array(spaceId).min(1).max(LIMITS.SPACE_DEPTH)

/** A space named by its ids, root first, with `[]` for Root: what a door, a method, a place or a stored record carries. */
export const spaceRefSchema = z.array(spaceId).max(LIMITS.SPACE_DEPTH)
export type SpaceRef = z.infer<typeof spaceRefSchema>

/** 2.142.0. A space's path with names, root first, with `[]` for Root: what an Inbox item's place says. */
export const spaceRefPathSchema = z.array(spaceStepSchema).max(LIMITS.SPACE_DEPTH)

/**
 * Where the person stands, as `context.space` and a place carry it: the picked space (`id`, the last
 * step of `path`) and its path from the top. `picked` is the ids of the space's CHILDREN the person
 * picked out together — several siblings at once, which "parts" allowed — `[]` (or absent) for the
 * whole space. One picked child is never sent as `picked`: the host stands in that child instead.
 */
export const spaceSchema = z
  .object({
    id: spaceId,
    path: spacePathSchema,
    picked: z.array(spaceId).max(LIMITS.PARTS).default([]),
  })
  .refine((space) => space.path[space.path.length - 1]?.id === space.id, {
    message: "a space's id is the last step of its path",
    path: ['id'],
  })
export type Space = z.infer<typeof spaceSchema>

/** One space of a tree, with the spaces it holds, in their order. */
export interface SpaceNode {
  id: string
  name: string
  children: SpaceNode[]
}

/** A space of a tree, recursively. Depth and size are held by `spaceTreeSchema`, not here. */
export const spaceNodeSchema: z.ZodType<SpaceNode, z.ZodTypeDef, unknown> = z.lazy(() =>
  z.object({
    id: spaceId,
    name: z.string().max(LIMITS.TITLE).catch(''),
    children: z.array(spaceNodeSchema).default([]),
  }),
)

/**
 * A project's whole tree of spaces, top-level first, in order: at most `LIMITS.SPACES` spaces and
 * `LIMITS.SPACE_DEPTH` levels, and no two siblings sharing an id.
 */
export const spaceTreeSchema = z
  .array(spaceNodeSchema)
  .superRefine((tree, ctx) => {
    let count = 0
    const walk = (nodes: readonly SpaceNode[], depth: number): void => {
      if (depth > LIMITS.SPACE_DEPTH) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `spaces nest at most ${LIMITS.SPACE_DEPTH} deep` })
      const seen = new Set<string>()
      for (const node of nodes) {
        count += 1
        if (seen.has(node.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `two sibling spaces share the id ${node.id}` })
        seen.add(node.id)
        walk(node.children, depth + 1)
      }
    }
    walk(tree, 1)
    if (count > LIMITS.SPACES) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `a tree holds at most ${LIMITS.SPACES} spaces` })
  })

/** Anything a space can be named by: a space, a path of steps, or a path of ids. */
export type SpaceLike = { path: readonly { id: string }[]; picked?: readonly string[] } | readonly { id: string }[] | readonly string[]

/** The ids of a space's path, root first. Pure. */
export function spaceIdsOf(space: SpaceLike | null | undefined): string[] {
  if (!space) return []
  const steps = Array.isArray(space) ? space : (space as { path: readonly { id: string }[] }).path
  return (steps as readonly (string | { id: string })[]).map((step) => (typeof step === 'string' ? step : step.id))
}

/** The children picked in a space (`Space.picked`); `[]` for a path. Pure. */
export const pickedOf = (space: SpaceLike | null | undefined): readonly string[] =>
  space && !Array.isArray(space) ? ((space as { picked?: readonly string[] }).picked ?? []) : []

/** A space's path in words, root first: `Auth › Sign-in › Errors`. A step without a name is said by its id. */
export function spaceSaid(path: readonly { id: string; name?: string }[]): string {
  return path.map((step) => (step.name && step.name.trim() ? step.name : step.id)).join(' › ')
}

/**
 * The id a new space is given from its name: `slugFrom(name)` (or `space`), told apart from every id
 * already in the tree — at every depth, not only among its siblings — so a space a host makes is named
 * by its id alone anywhere in the project. Ids that came from parts of two epics may still repeat;
 * those are told apart by their path. Made once; a rename or a move keeps it.
 */
export function spaceIdFor(name: unknown, tree: readonly SpaceNode[]): string {
  const taken: string[] = []
  const walk = (nodes: readonly SpaceNode[]): void => {
    for (const node of nodes) {
      taken.push(node.id)
      walk(node.children)
    }
  }
  walk(tree)
  const used = new Set(taken)
  const wanted = (typeof name === 'string' ? slugFrom(name.trim().slice(0, LIMITS.TITLE)) : '') || 'space'
  let id = wanted
  for (let n = 2; used.has(id); n += 1) id = `${wanted.slice(0, LIMITS.EPIC_SLUG - 1 - String(n).length)}-${n}`
  return id
}

/** The argument a door takes a space under, beside `project` and `epic`. */
export const DOOR_SPACE_ARGUMENT = 'space'

/**
 * A `space` door argument, read: a path of ids (`["auth", "sign-in"]`, or `"auth/sign-in"`) or one id
 * (`"sign-in"`), which `findSpace` resolves against the tree. Null when absent or not one of those.
 */
export function doorSpace(args: Record<string, unknown>): { ids: string[] } | { id: string } | null {
  const raw = Object.hasOwn(args, DOOR_SPACE_ARGUMENT) ? args[DOOR_SPACE_ARGUMENT] : undefined
  if (Array.isArray(raw)) {
    const parsed = spaceIdsSchema.safeParse(raw)
    return parsed.success ? { ids: parsed.data } : null
  }
  if (typeof raw !== 'string' || !raw.trim()) return null
  const parts = raw.trim().split('/').map((one) => one.trim()).filter(Boolean)
  if (parts.length > 1) {
    const parsed = spaceIdsSchema.safeParse(parts)
    return parsed.success ? { ids: parsed.data } : null
  }
  return SPACE_ID.test(parts[0] ?? '') ? { id: parts[0]! } : null
}

/**
 * Which space of a tree a door argument names: its path, steps with names. A path must exist step by
 * step; one id must name exactly one space anywhere in the tree, else the answer says where it is
 * ambiguous and asks for the path. Pure.
 */
export function findSpace(
  tree: readonly SpaceNode[],
  asked: { ids: readonly string[] } | { id: string },
): { ok: true; path: SpaceStep[] } | { ok: false; why: string } {
  if ('ids' in asked) {
    const path: SpaceStep[] = []
    let level = tree
    for (const id of asked.ids) {
      const node = level.find((one) => one.id === id)
      if (!node) {
        return { ok: false, why: `There is no space ${id} ${path.length ? `in ${spaceSaid(path)}` : 'at the top of this project'}.` }
      }
      path.push({ id: node.id, name: node.name })
      level = node.children
    }
    return { ok: true, path }
  }
  const found: SpaceStep[][] = []
  const walk = (nodes: readonly SpaceNode[], above: SpaceStep[]): void => {
    for (const node of nodes) {
      const here = [...above, { id: node.id, name: node.name }]
      if (node.id === asked.id) found.push(here)
      walk(node.children, here)
    }
  }
  walk(tree, [])
  if (found.length === 1) return { ok: true, path: found[0]! }
  if (found.length === 0) return { ok: false, why: `There is no space ${asked.id} in this project.` }
  return {
    ok: false,
    why: `${asked.id} names ${found.length} spaces (${found.map((path) => spaceIdsOf(path).join('/')).join(', ')}). Name it by its path.`,
  }
}

/** The steps of a tree's space at a path of ids, or null when the tree has no such space. Pure. */
export function spaceAt(tree: readonly SpaceNode[], ids: readonly string[]): SpaceStep[] | null {
  if (ids.length === 0) return null
  const found = findSpace(tree, { ids })
  return found.ok ? found.path : null
}

/** A `Space` built from a tree and a path of ids (and children picked), or null when it is not there. Pure. */
export function spaceOf(tree: readonly SpaceNode[], ids: readonly string[], picked: readonly string[] = []): Space | null {
  const path = spaceAt(tree, ids)
  if (!path) return null
  const node = nodeAt(tree, ids)
  const children = new Set((node?.children ?? []).map((child) => child.id))
  const kept = picked.filter((id) => children.has(id))
  if (kept.length === 1) {
    const child = node!.children.find((one) => one.id === kept[0])!
    return { id: child.id, path: [...path, { id: child.id, name: child.name }], picked: [] }
  }
  return { id: path[path.length - 1]!.id, path, picked: kept }
}

/**
 * 2.135.0. Every space of a tree, depth first, each with its path of ids from the top: the one walk of a tree of spaces,
 * the same at every depth, so a host and a module walk it alike rather than each with a copy. Works on any tree whose
 * nodes have an `id` and `children` of their own kind (`SpaceNode`, `SpaceMapNode`, a map's nodes). Pure.
 */
export function eachSpace<N extends { id: string; children: readonly N[] }>(tree: readonly N[], above: readonly string[] = []): { node: N; path: string[] }[] {
  const out: { node: N; path: string[] }[] = []
  const walk = (nodes: readonly N[], at: readonly string[]): void => {
    for (const node of nodes) {
      const path = [...at, node.id]
      out.push({ node, path })
      walk(node.children, path)
    }
  }
  walk(tree, above)
  return out
}

/**
 * 2.135.0. A tree of spaces made into another tree of the same shape: `make` is called for each space with its path of
 * ids and its children already made, top-level first, at every depth alike. Pure.
 */
export function mapSpaces<N extends { id: string; children: readonly N[] }, T>(
  tree: readonly N[],
  make: (node: N, path: string[], children: T[]) => T,
  above: readonly string[] = [],
): T[] {
  return tree.map((node) => {
    const path = [...above, node.id]
    return make(node, path, mapSpaces(node.children, make, path))
  })
}

/** The node of a tree at a path of ids, or null. Pure. */
export function nodeAt(tree: readonly SpaceNode[], ids: readonly string[]): SpaceNode | null {
  let level: readonly SpaceNode[] = tree
  let node: SpaceNode | null = null
  for (const id of ids) {
    node = level.find((one) => one.id === id) ?? null
    if (!node) return null
    level = node.children
  }
  return node
}

/**
 * A place's space, as a place, a jump or a message carries it beside `epic` (2.89.0): a path of ids.
 * It goes with the epic it is in — its first id is the `epic` — so a host before 2.89.0, which strips
 * it, still goes to (or reaches) that epic. 2.149.1: `[]` is Root, a place like any other (`spaceRefSchema`),
 * said with `epic` null.
 */
export const placeSpace = spaceRefSchema

/** A place's step as the words about it take it: an id, or an id with a name. */
type StepLike = string | { id: string; name?: string }

const stepSaid = (step: StepLike): string => (typeof step === 'string' ? step : step.name && step.name.trim() ? step.name.trim() : step.id)
const stepId = (step: StepLike): string => (typeof step === 'string' ? step : step.id)

/**
 * 2.92.0. A place's space in the words agents read (notes, markers, a door's sentences): `space Auth ›
 * Login`, `space Auth (sub-spaces Login + Errors)` for several children picked together, `no space`.
 * Read from `space` (a path of steps or ids) when the place carries one, else from the older `epic` and
 * `parts` by the compatibility mapping read backwards (`spaceFromEpicParts`), so a place from a host or
 * a record before 2.89.0 is said the same way. With `ids`, the path of ids follows in parentheses
 * (`space Auth › Login (auth/login)`), for an agent to pass as a `space` argument. Pure.
 */
export function spaceWords(
  place: { epic?: string | null; parts?: readonly StepLike[]; space?: readonly StepLike[] | null },
  options: { ids?: boolean } = {},
): string {
  const parts = place.parts ?? []
  let path: readonly StepLike[]
  let picked: readonly StepLike[] = []
  if (place.space && place.space.length) {
    path = place.space
    if (place.space.length === 1 && parts.length > 1) picked = parts
  } else if (place.epic) {
    path = parts.length === 1 ? [place.epic, parts[0]!] : [place.epic]
    if (parts.length > 1) picked = parts
  } else {
    return 'no space'
  }
  const said = path.map(stepSaid).join(' › ')
  const ids = options.ids && path.some((step) => stepSaid(step) !== stepId(step)) ? ` (${path.map(stepId).join('/')})` : ''
  const children = picked.length ? ` (sub-spaces ${picked.map(stepSaid).join(' + ')})` : ''
  return `space ${said}${ids}${children}`
}
