import { z } from './zod.js'

import { LIMITS } from './limits.js'
import { KEHIKOT_DIR, STORAGE_TREE, TREE_MODULES, TREE_SPACES } from './project.js'
import { SPACE_ID, spaceIdsSchema } from './spaces.js'

/**
 * 2.136.0. `.kehikot/` mirrors the tree of spaces (see `TREE_MODULES` in `project.ts` and
 * docs/project-data.md, "The tree"). Pure: what a module needs to know whether a project has moved,
 * where its old epic-keyed data belongs now, and where a path it stored has gone. The I/O is in
 * `/serve` (`serve/tree.ts`).
 */

/** What `context.storage` may say: `'tree'` once the project's folder mirrors the tree. */
export const STORAGE = [STORAGE_TREE] as const
export type Storage = (typeof STORAGE)[number]

/**
 * How a module stores for this context: `'tree'` when the host says the project's `.kehikot/` mirrors
 * the tree (`context.storage`), else `'flat'` — an older host, or a project that has not moved — where
 * the module keeps its one flat folder (`moduleDir(p, id)`) exactly as before. Pure.
 */
export function storageOf(context: { storage?: unknown } | null | undefined): 'tree' | 'flat' {
  return context?.storage === STORAGE_TREE ? 'tree' : 'flat'
}

/**
 * Where an epic and a part are HELD now: the space whose folder is theirs. Older data is filed by epic
 * and part (`epicPartsOf`); a space moved across the top two levels keeps the epic and part it held, so
 * position no longer says it. The host lists every such holding in `spaces.tree`'s answer (`holds`).
 * `part` absent: the epic's own space.
 */
export const spaceHoldSchema = z.object({
  path: spaceIdsSchema,
  epic: z.string().regex(SPACE_ID),
  part: z.string().regex(SPACE_ID).optional(),
})
export type SpaceHold = z.infer<typeof spaceHoldSchema>

/** Every holding in a tree, as `spaces.tree` sends them (`holds`). */
export const spaceHoldsSchema = z.array(spaceHoldSchema).max(LIMITS.SPACES)

/**
 * The path of the space that holds this epic (and part) now, from `spaces.tree`'s `holds`; else the
 * position the protocol's mapping gives (`[epic]`, `[epic, part]`), which is right for every space that
 * was never moved and for a host that sends no `holds`. Null for an epic that is no id. Pure. What a
 * module moving its epic-keyed data into the tree files each epic's and part's data under.
 */
export function spaceOfHeld(holds: readonly SpaceHold[] | null | undefined, epic: string, part?: string | null): string[] | null {
  if (typeof epic !== 'string' || !SPACE_ID.test(epic)) return null
  const wanted = typeof part === 'string' && part ? part : undefined
  if (wanted !== undefined && !SPACE_ID.test(wanted)) return null
  const found = (holds ?? []).find((one) => one.epic === epic && (one.part ?? undefined) === wanted)
  if (found) return [...found.path]
  return wanted === undefined ? [epic] : [epic, wanted]
}

/**
 * One move the host made of a space's folder (`MOVES_FILE`, `.kehikot/modules/host/moves.json`): from
 * one path to another, when. `done` false is a move the host began and had not read back yet: a reader
 * follows only done ones.
 */
export const kehikotMoveSchema = z.object({
  at: z.string().min(1).max(40),
  from: spaceIdsSchema,
  to: spaceIdsSchema,
  done: z.boolean().default(true),
})
export type KehikotMove = z.infer<typeof kehikotMoveSchema>

/** The host's whole moves log, oldest first, at most `LIMITS.KEHIKOT_MOVES` entries. */
export const kehikotMovesSchema = z.object({
  version: z.literal(1).default(1),
  moves: z.array(kehikotMoveSchema).max(LIMITS.KEHIKOT_MOVES).default([]),
})
export type KehikotMoves = z.infer<typeof kehikotMovesSchema>

/** The moves log out of anything; an unreadable one is no moves. Never throws. */
export function readKehikotMoves(value: unknown): KehikotMove[] {
  const parsed = kehikotMovesSchema.safeParse(value)
  if (parsed.success) return parsed.data.moves
  /* Keep what reads, one entry at a time. */
  const list = (value as { moves?: unknown } | null)?.moves
  if (!Array.isArray(list)) return []
  return list.flatMap((one) => {
    const entry = kehikotMoveSchema.safeParse(one)
    return entry.success ? [entry.data] : []
  })
}

/** One line of a module's `moved.json` (`MOVED_FILE`): a path under `.kehikot/` it moved, and where to. */
export const movedEntrySchema = z.object({
  from: z.string().min(1).max(LIMITS.KEHIKOT_PATH),
  to: z.string().min(1).max(LIMITS.KEHIKOT_PATH),
})
export type MovedEntry = z.infer<typeof movedEntrySchema>

/** A module's `moved.json`: when it moved its data and what went where. Folders or files; the longest match wins. */
export const movedFileSchema = z.object({
  version: z.literal(1).default(1),
  at: z.string().max(40).default(''),
  moved: z.array(movedEntrySchema).max(LIMITS.MOVED_ENTRIES).default([]),
})
export type MovedFile = z.infer<typeof movedFileSchema>

/** A `moved.json` out of anything; an unreadable one moved nothing. Never throws. */
export function readMovedFile(value: unknown): MovedEntry[] {
  const parsed = movedFileSchema.safeParse(value)
  return parsed.success ? parsed.data.moved : []
}

const clean = (path: string): string => path.replace(/\\/g, '/').replace(/\/+$/, '')

/** `path` re-rooted from `from` to `to` when it is `from` or under it, else null. */
function reroot(path: string, from: string, to: string): string | null {
  if (path === from) return to
  return path.startsWith(`${from}/`) ? `${to}${path.slice(from.length)}` : null
}

/** A space path as a `.kehikot`-relative folder, `.kehikot/spaces/a/spaces/b`. */
const folderOf = (ids: readonly string[]): string => ids.reduce((at, id) => `${at}/${TREE_SPACES}/${id}`, KEHIKOT_DIR)

/**
 * Where a path under `.kehikot/` that somebody stored is now (a note's anchor, a citation, a file a
 * checklist opens, a review's evidence): first through a module's own move into the tree (`moved`, the
 * longest `from` that is the path or above it), then through every move of a space folder the host made
 * since (`moves`, oldest first; only done ones). Paths are relative to the project or absolute with the
 * project folder in front: whatever comes before `.kehikot/` is kept. The path back unchanged when
 * nothing moved it. Pure.
 */
export function relocateKehikotPath(path: string, moves: readonly KehikotMove[] = [], moved: readonly MovedEntry[] = []): string {
  if (typeof path !== 'string' || !path) return path
  const spelled = path.replace(/\\/g, '/')
  let at = 0
  if (spelled !== KEHIKOT_DIR && !spelled.startsWith(`${KEHIKOT_DIR}/`)) {
    const inside = spelled.indexOf(`/${KEHIKOT_DIR}/`)
    if (inside < 0) return path
    at = inside + 1
  }
  const front = spelled.slice(0, at)
  let rest = spelled.slice(at)

  let best: MovedEntry | null = null
  for (const one of moved) {
    const from = clean(one.from)
    if ((rest === from || rest.startsWith(`${from}/`)) && (!best || from.length > clean(best.from).length)) best = one
  }
  if (best) rest = reroot(rest, clean(best.from), clean(best.to)) ?? rest

  for (const move of moves) {
    if (!move.done) continue
    const next = reroot(rest, folderOf(move.from), folderOf(move.to))
    if (next !== null) rest = next
  }
  return `${front}${rest}`
}

/** The `.kehikot`-relative folder of one module in one space: `.kehikot/spaces/a/modules/<folder>`; Root's for `[]`. Pure. */
export function treeModuleFolder(ids: readonly string[], folder: string): string {
  return `${folderOf(ids)}/${TREE_MODULES}/${folder}`
}
