import { createHash } from 'node:crypto'
import { copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute } from 'node:path'

import { HOLDINGS_FILE, HOLDINGS_VERSION, partHoldings, type PartHoldings } from '../holdings.js'
import { LIMITS } from '../limits.js'
import { PLAN_FILE, PLAN_VERSION, planIn, planSchema, type Plan, type PlanInput } from '../plan.js'
import { KEHIKOT_DIR, MODULE_FOLDER, MOVED_FILE, MOVES_FILE, SPACE_RECORD_FILE, TREE_MODULES, TREE_SPACES, HOST_FOLDER, kehikotDir, moduleDir, moduleFolder, spaceDir, spaceDirUnder, within } from '../project.js'
import { SPACE_ID, spaceIdsOf, type SpaceLike } from '../spaces.js'
import { movedFileSchema, readKehikotMoves, readMovedFile, relocateKehikotPath, type KehikotMove, type MovedEntry } from '../tree.js'
import { nest, nodeOf, type Nested, type SubtreeNode } from '../subtree.js'
import { spaceOwnIn, spaceOwnSchema, type SpaceOwn, type SpaceOwnInput } from '../space-loop.js'
import type { SpaceNode } from '../spaces.js'

/**
 * 2.136.0. `.kehikot/` mirrors the tree of spaces (`TREE_MODULES` in `project.ts`): the I/O. A module
 * makes only its own `modules/<m>/` folder in a space the host has made (`ensureModuleDir`); it never
 * makes a space's folder, so a stale path cannot bring back the ghost of a space that moved. Reading
 * every space's files at once (`readSpaceHoldings`, `readSpacePlans`) is the host's. Moving a module's
 * old flat folder into the tree is `adoptRootFolder` (all of it to Root) or `copyIntoTree` (split by
 * space): copied, read back, and switched by writing `moved.json` LAST; the old folder is never touched.
 * Synchronous, like the other files here.
 */

/** The project's root, resolved, or null for no project, a relative path or a folder that is not there. */
function rootOf(projectPath: string | null | undefined): string | null {
  if (typeof projectPath !== 'string' || !projectPath.trim() || !isAbsolute(projectPath.trim())) return null
  try {
    return realpathSync(projectPath.trim())
  } catch {
    return null
  }
}

const isDir = (path: string): boolean => {
  try {
    return lstatSync(path).isDirectory()
  } catch {
    return false
  }
}

/** Why a module could not have its folder in a space: the space is not there (moved, removed) or the project has not moved. */
export class SpaceFolderMissing extends Error {
  readonly code = 'ESPACEGONE'
}

/**
 * Make (when missing) and answer ONE module's folder in ONE space: `<space>/modules/<m>`, Root's for
 * `null` / `[]`. Only that folder (and `modules/` beside the space's `spaces/`) is ever made: when the
 * space's own folder is not there — it moved or was removed, or the project's `.kehikot` has not moved
 * to the tree — this throws `SpaceFolderMissing` with a sentence, and the module reads the tree again
 * (`spaces.tree`) rather than making the folder. Null when there is no project. Throws when the folder
 * resolves outside the project.
 */
export function ensureModuleDir(projectPath: string | null | undefined, moduleId: string, space: SpaceLike | null): string | null {
  const root = rootOf(projectPath)
  const dir = moduleDir(projectPath, moduleId, space)
  const home = spaceDir(projectPath, space)
  if (root === null || dir === null || home === null) return null
  /* One rule at every depth, Root included: the space's own folder is there, made by the host. */
  if (!isDir(home)) {
    const ids = spaceIdsOf(space)
    throw new SpaceFolderMissing(
      `The space ${ids.length ? ids.join('/') : 'Root'} has no folder in ${KEHIKOT_DIR}/: it moved or was removed, or the project has no ${KEHIKOT_DIR}/ yet. Read the tree again (spaces.tree) and write where it is now.`,
    )
  }
  const real = realpathSync(home)
  if (!within(root, real)) throw new Error(`${home} resolves outside ${root}. A module writes inside the project it is about.`)
  mkdirSync(dir, { recursive: true })
  if (!within(root, realpathSync(dir))) throw new Error(`${dir} resolves outside ${root}. A module writes inside the project it is about.`)
  return dir
}

/** One space's folder found on disk: its path of ids (`[]` for Root) and its folder. */
export interface FoundSpace {
  ids: string[]
  dir: string
}

/**
 * 2.144.0. A name under a space's `spaces/` that the walk did not take as a space, and why: `name` — not a space id
 * (`SPACE_ID`); `not-folder` — a file or a link, not a folder; `deep` — a folder below `LIMITS.SPACE_DEPTH`; `many` — past
 * `LIMITS.SPACES` spaces. `above` is the path of ids of the space whose `spaces/` holds it, `dir` its path. A name
 * starting with `.` (`.DS_Store`, a move's staging folder) is the system's or a move's, and is not reported.
 */
export interface BadSpaceFolder {
  above: string[]
  name: string
  dir: string
  why: 'name' | 'not-folder' | 'deep' | 'many'
}

/**
 * 2.144.0. THE walk of the tree's folders, whole: every space folder at and under `from` (`spaceFoldersUnder`'s
 * answer) and every name under a `spaces/` it did not take (`BadSpaceFolder`), so a check of a project's `.kehikot`
 * reports what the walk skips instead of walking the folders a second way. Same bounds and order; links are never
 * followed. Read-only.
 */
export function walkSpaceFolders(kehikotFolder: string, from: SpaceLike | null = []): { spaces: FoundSpace[]; bad: BadSpaceFolder[] } {
  const start = spaceIdsOf(from)
  const top = spaceDirUnder(kehikotFolder, start)
  const bad: BadSpaceFolder[] = []
  if (!isDir(top)) return { spaces: [], bad }
  const out: FoundSpace[] = [{ ids: start, dir: top }]
  const walk = (dir: string, above: string[]): void => {
    let names: string[]
    try {
      names = readdirSync(`${dir}/${TREE_SPACES}`).sort()
    } catch {
      return
    }
    for (const name of names) {
      if (name.startsWith('.')) continue
      const at = `${dir}/${TREE_SPACES}/${name}`
      const why: BadSpaceFolder['why'] | null = !SPACE_ID.test(name)
        ? 'name'
        : !isDir(at)
          ? 'not-folder'
          : above.length >= LIMITS.SPACE_DEPTH
            ? 'deep'
            : out.length > LIMITS.SPACES
              ? 'many'
              : null
      if (why) {
        bad.push({ above: [...above], name, dir: at, why })
        continue
      }
      const ids = [...above, name]
      out.push({ ids, dir: at })
      walk(at, ids)
    }
  }
  walk(top, start)
  return { spaces: out, bad }
}

/**
 * THE walk of the tree's folders: the space at `from` (`[]`, Root, by default) and every space folder under it,
 * depth first, by name — the one helper every subtree read is made of, at every depth, Root being a space like any
 * other. Under a `.kehikot` folder or a copy of one. Bounded by `LIMITS.SPACES` and `LIMITS.SPACE_DEPTH`; links
 * are not followed and a name that is no space id is skipped (2.144.0: `walkSpaceFolders` is the same walk and says
 * what it skipped); `[]` when `from` has no folder. The HOST's read of what is on disk: a module reads the tree from
 * `spaces.tree` and its own subtree through the protocol's subtree core (`readSubtree`), never from folders.
 */
export function spaceFoldersUnder(kehikotFolder: string, from: SpaceLike | null = []): FoundSpace[] {
  return walkSpaceFolders(kehikotFolder, from).spaces
}

/** A small JSON object file under the project, or null: no link out, a regular file, at most `bytes`. */
function readSmall(root: string, file: string, bytes: number): Record<string, unknown> | null {
  try {
    const real = realpathSync(file)
    if (!within(root, real)) return null
    const found = statSync(real)
    if (!found.isFile() || found.size > bytes) return null
    const parsed: unknown = JSON.parse(readFileSync(real, 'utf8'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** The module folders in one space's `modules/`, by name, the host's own left out. */
function moduleFoldersIn(spaceFolder: string): string[] {
  try {
    return readdirSync(`${spaceFolder}/${TREE_MODULES}`)
      .filter((name) => MODULE_FOLDER.test(name) && name !== HOST_FOLDER)
      .sort()
      .slice(0, LIMITS.HOLDINGS_MODULES)
  } catch {
    return []
  }
}

/** What one module holds for one space, as `readSpaceHoldings` found it. */
export interface SpaceHoldings {
  ids: string[]
  folder: string
  holdings: PartHoldings
}

/**
 * What every module holds for every space of a subtree (`from`, Root's by default: the whole project, Root
 * itself included), in the tree layout: each space's `modules/<m>/parts.json` says what THAT module holds for
 * THAT space (`{ documents, refs }`). The host's reader; never throws,
 * never writes; `[]` for no project or a project that has not moved. A file over
 * `LIMITS.HOLDINGS_BYTES`, not a regular file, or resolving outside the project is skipped.
 */
export function readSpaceHoldings(projectPath: string | null | undefined, from: SpaceLike | null = []): SpaceHoldings[] {
  const root = rootOf(projectPath)
  const base = kehikotDir(projectPath)
  if (root === null || base === null) return []
  const out: SpaceHoldings[] = []
  for (const space of spaceFoldersUnder(base, from)) {
    for (const folder of moduleFoldersIn(space.dir)) {
      const held = partHoldings(readSmall(root, `${space.dir}/${TREE_MODULES}/${folder}/${HOLDINGS_FILE}.json`, LIMITS.HOLDINGS_BYTES))
      if (held) out.push({ ids: space.ids, folder, holdings: held })
    }
  }
  return out
}

/** Write a JSON text beside and rename it into place: a reader never finds half. */
function writeAtomic(file: string, text: string): void {
  const temporary = `${file}.${process.pid}.tmp`
  try {
    rmSync(temporary, { force: true })
    writeFileSync(temporary, text, { flag: 'wx' })
    renameSync(temporary, file)
  } catch (error) {
    rmSync(temporary, { force: true })
    throw error
  }
}

/** The file's text when it is a regular file, else null (a link or a folder is never read through). */
function before(file: string): string | null {
  const found = lstatSync(file, { throwIfNoEntry: false })
  if (!found?.isFile()) return null
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

/**
 * Publish what ONE module holds for ONE space, in the tree layout: the space's `modules/<m>/parts.json`
 * becomes `{ version, documents, refs }`; nothing held removes what it said (the file says nothing
 * held). Documents are project-relative paths. Atomic. Null when there is no project; throws
 * `SpaceFolderMissing` when the space has no folder (`ensureModuleDir`).
 */
export function writeSpaceHoldings(
  projectPath: string | null | undefined,
  moduleId: string,
  space: SpaceLike,
  holdings: { documents?: readonly string[]; refs?: readonly string[] },
): { file: string; changed: boolean } | null {
  const dir = ensureModuleDir(projectPath, moduleId, space)
  if (dir === null) return null
  const file = `${dir}/${HOLDINGS_FILE}.json`
  const held = partHoldings({ documents: [...(holdings.documents ?? [])], refs: [...(holdings.refs ?? [])] }) ?? { documents: [], refs: [] }
  const text = `${JSON.stringify({ version: HOLDINGS_VERSION, ...held }, null, 2)}\n`
  if (before(file) === text) return { file, changed: false }
  writeAtomic(file, text)
  return { file, changed: true }
}

/** One module's plan for one space, as `readSpacePlans` found it. */
export interface SpacePlan {
  ids: string[]
  folder: string
  /** The module the file says wrote it, when that module's folder is this folder; else null. */
  module: string | null
  plan: Plan
  /** 2.138.0. What the space holds of its own in this module's file (`spaceOwnSchema`): Done when, the done mark, set aside, kind. Null: none. */
  own: SpaceOwn | null
}

/**
 * Every module's plan for every space of a subtree (`from`, Root's by default, Root included), in the tree layout (`<space>/modules/<m>/steps.json`,
 * `{ version, module, plan }`). The host's reader; never throws, never writes.
 */
export function readSpacePlans(projectPath: string | null | undefined, from: SpaceLike | null = []): SpacePlan[] {
  const root = rootOf(projectPath)
  const base = kehikotDir(projectPath)
  if (root === null || base === null) return []
  const out: SpacePlan[] = []
  for (const space of spaceFoldersUnder(base, from)) {
    for (const folder of moduleFoldersIn(space.dir)) {
      const raw = readSmall(root, `${space.dir}/${TREE_MODULES}/${folder}/${PLAN_FILE}.json`, LIMITS.HOLDINGS_BYTES)
      /* 2.138.0: a file may hold only the space's own facts (`own`), and then says no loose steps. */
      const own = raw ? spaceOwnIn(raw.own) : null
      const plan = raw ? (planIn(raw.plan) ?? (own ? { phases: [], steps: [] } : null)) : null
      if (!raw || !plan) continue
      let module: string | null = null
      try {
        if (typeof raw.module === 'string' && moduleFolder(raw.module) === folder) module = raw.module
      } catch {
        /* Not a module id: the file names no module. */
      }
      out.push({ ids: space.ids, folder, module, plan, own })
    }
  }
  return out
}

/**
 * Publish ONE module's plan for ONE space, in the tree layout; `null` takes it out (the file is
 * removed). Held to `planSchema` and refused whole with the issue. Atomic. Null when there is no
 * project; throws `SpaceFolderMissing` when the space has no folder.
 */
export function writeSpacePlan(projectPath: string | null | undefined, moduleId: string, space: SpaceLike, plan: PlanInput | null): { file: string; changed: boolean } | null {
  const dir = ensureModuleDir(projectPath, moduleId, space)
  if (dir === null) return null
  const file = `${dir}/${PLAN_FILE}.json`
  if (plan === null) {
    const own = ownBefore(file)
    if (own) {
      /* 2.138.0: the space's own facts stay; only the plan goes. */
      const next = `${JSON.stringify({ version: PLAN_VERSION, module: moduleId, own }, null, 2)}\n`
      if (before(file) === next) return { file, changed: false }
      writeAtomic(file, next)
      return { file, changed: true }
    }
    const had = before(file) !== null
    if (had) rmSync(file, { force: true })
    return { file, changed: had }
  }
  const parsed = planSchema.safeParse(plan)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new Error(`The plan for ${spaceIdsOf(space).join('/')} does not fit the protocol's shape: ${issue?.path.join('.') || 'plan'} — ${issue?.message ?? 'malformed'}.`)
  }
  const own = ownBefore(file)
  const text = `${JSON.stringify({ version: PLAN_VERSION, module: moduleId, plan: planIn(parsed.data), ...(own ? { own } : {}) }, null, 2)}\n`
  if (before(file) === text) return { file, changed: false }
  writeAtomic(file, text)
  return { file, changed: true }
}

/** What a space's plan file held of its own, as written (`own`), or null. */
function ownBefore(file: string): SpaceOwn | null {
  const text = before(file)
  if (text === null) return null
  try {
    return spaceOwnIn((JSON.parse(text) as { own?: unknown }).own)
  } catch {
    return null
  }
}

/**
 * 2.138.0. Publish what ONE space holds of its own in ONE module's file (`spaceOwnSchema`: Done when, the person's done
 * mark, set aside, kind), beside that module's plan for the space, which is kept as it was; `null` takes it out. The
 * same at every depth, Root included. Held to `spaceOwnSchema` and refused whole with the issue. Atomic. Null when
 * there is no project; throws `SpaceFolderMissing` when the space has no folder.
 */
export function writeSpaceOwn(projectPath: string | null | undefined, moduleId: string, space: SpaceLike, own: SpaceOwnInput | null): { file: string; changed: boolean } | null {
  const dir = ensureModuleDir(projectPath, moduleId, space)
  if (dir === null) return null
  const file = `${dir}/${PLAN_FILE}.json`
  let said: SpaceOwn | null = null
  if (own !== null) {
    const parsed = spaceOwnSchema.safeParse(own)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      throw new Error(`What ${spaceIdsOf(space).join('/') || 'Root'} holds of its own does not fit the protocol's shape: ${issue?.path.join('.') || 'own'} — ${issue?.message ?? 'malformed'}.`)
    }
    said = parsed.data
  }
  const text = before(file)
  let had: Record<string, unknown> = {}
  try {
    if (text !== null) had = JSON.parse(text) as Record<string, unknown>
  } catch {
    had = {}
  }
  const plan = planIn(had.plan)
  if (said === null && plan === null) {
    if (text !== null) rmSync(file, { force: true })
    return { file, changed: text !== null }
  }
  const next = `${JSON.stringify({ version: PLAN_VERSION, module: moduleId, ...(plan ? { plan } : {}), ...(said ? { own: said } : {}) }, null, 2)}\n`
  if (text === next) return { file, changed: false }
  writeAtomic(file, next)
  return { file, changed: true }
}

/**
 * 2.141.0. Whether the host has moved this project's `.kehikot` to the tree: Root's `modules/host/space.json` is there.
 * The same switch `context.storage` says, for a module's server that has no page's context (its MCP door). Never throws.
 */
export function projectOnTree(projectPath: string | null | undefined): boolean {
  const base = kehikotDir(projectPath)
  if (base === null) return false
  try {
    return statSync(`${base}/${TREE_MODULES}/${HOST_FOLDER}/${SPACE_RECORD_FILE}.json`).isFile()
  } catch {
    return false
  }
}

/**
 * 2.143.0. Where a project-wide module keeps its files in a project, as one call: `space` to pass to `moduleDir` /
 * `moduleFile` and the folder it names. Once the host has moved the project to the tree (`projectOnTree`) that is
 * Root's `modules/<m>/`, `space: []` — Root, a space like any other — and the module's old flat folder is moved in
 * first, once and whole (`adoptRootFolder`; idempotent, so every call may ask). Before that (an older host, a project
 * not moved) it is the flat `.kehikot/<m>/`, `space: undefined`, exactly as before. A move the protocol refuses is
 * `{ refused }` with its sentence, and the module reads and writes nothing. Null when there is no project. Throws only
 * for a module id that is not one (a constant in the module).
 */
export function rootModuleSpace(projectPath: string | null | undefined, moduleId: string): { space: [] | undefined; dir: string } | { refused: string } | null {
  const flat = moduleDir(projectPath, moduleId)
  if (flat === null) return null
  if (!projectOnTree(projectPath)) return { space: undefined, dir: flat }
  const adopted = adoptRootFolder(projectPath, moduleId)
  if (adopted.outcome === 'refused') return { refused: adopted.why }
  return { space: [], dir: moduleDir(projectPath, moduleId, [])! }
}

/** The host's moves log of a project (`MOVES_FILE` in Root's `modules/host/`), oldest first; `[]` when none. Never throws. */
export function readMoves(projectPath: string | null | undefined): KehikotMove[] {
  const root = rootOf(projectPath)
  const base = kehikotDir(projectPath)
  if (root === null || base === null) return []
  return readKehikotMoves(readSmall(root, `${base}/${TREE_MODULES}/${HOST_FOLDER}/${MOVES_FILE}.json`, LIMITS.HOLDINGS_BYTES * 4))
}

/** A module's `moved.json` in a project (Root's `modules/<m>/`), or `[]`: what it moved where. Never throws. */
export function readMoved(projectPath: string | null | undefined, moduleId: string): MovedEntry[] {
  const root = rootOf(projectPath)
  const dir = moduleDir(projectPath, moduleId, null)
  if (root === null || dir === null) return []
  return readMovedFile(readSmall(root, `${dir}/${MOVED_FILE}.json`, LIMITS.HOLDINGS_BYTES * 4))
}

/** Every regular file under a folder, relative to it, with a hash of its bytes; links are not followed. Bounded. */
function filesUnder(dir: string, limit = 10_000): Map<string, string> {
  const out = new Map<string, string>()
  const walk = (at: string, rel: string): void => {
    let names: string[]
    try {
      names = readdirSync(at).sort()
    } catch {
      return
    }
    for (const name of names) {
      if (out.size >= limit) return
      const full = `${at}/${name}`
      const one = rel ? `${rel}/${name}` : name
      const found = lstatSync(full, { throwIfNoEntry: false })
      if (found?.isDirectory()) walk(full, one)
      else if (found?.isFile()) out.set(one, createHash('sha1').update(readFileSync(full)).digest('hex'))
    }
  }
  walk(dir, '')
  return out
}

/** Copy a file or a folder (regular files and folders only; links are left out). */
function copyInto(from: string, to: string): void {
  const found = lstatSync(from, { throwIfNoEntry: false })
  if (found?.isDirectory()) {
    mkdirSync(to, { recursive: true })
    for (const name of readdirSync(from)) copyInto(`${from}/${name}`, `${to}/${name}`)
  } else if (found?.isFile()) {
    copyFileSync(from, to)
  }
}

/** What moving a module's old folder into the tree did. */
export interface TreeAdopted {
  /**
   * `moved`: copied, read back and switched; `already`: `moved.json` was there; `nothing`: no old folder (2.141.0: in a
   * project the host moved, `moved.json` is written all the same, with nothing in it); `refused`: see `why`.
   */
  outcome: 'moved' | 'already' | 'nothing' | 'refused'
  why: string
  /** How many files were copied. */
  files: number
}

const stamp = (): string => new Date().toISOString()

/**
 * The whole of a project-wide module's old flat folder (`.kehikot/<m>/`) moved to Root's
 * `.kehikot/modules/<m>/`: copied into a staging folder beside it, read back (every file, by hash),
 * renamed into place, and switched by writing `modules/<m>/moved.json` LAST (`{ from: .kehikot/<m>,
 * to: .kehikot/modules/<m> }`). The old folder is kept untouched. Idempotent: with `moved.json` there
 * it does nothing. Refuses, with a sentence, when the project's `.kehikot` has not moved to the tree,
 * or Root already has a folder for the module that holds something and no `moved.json`. Never throws.
 */
export function adoptRootFolder(projectPath: string | null | undefined, moduleId: string): TreeAdopted {
  const folder = (() => {
    try {
      return moduleFolder(moduleId)
    } catch {
      return null
    }
  })()
  const root = rootOf(projectPath)
  const base = kehikotDir(projectPath)
  if (folder === null || root === null || base === null) return { outcome: 'refused', why: 'There is no project, or no module of that id.', files: 0 }
  /* The whole folder is one piece, for Root: the general move, not a second one. */
  return copyIntoTree(projectPath, moduleId, isDir(`${base}/${folder}`) ? [{ from: '', to: { space: [], path: '' } }] : [])
}

/** One piece of a module's old folder and where in the tree it goes: `from` relative to `.kehikot/<m>/` (`''`: all of it), `to.path` relative to the space's `modules/<m>/`. */
export interface TreeCopy {
  from: string
  to: { space: SpaceLike | null; path: string }
  /**
   * 2.141.0. The piece's content, written instead of copying `from`: for a module whose one old file holds every
   * epic's data and is split by space (each space's part of `notes.json` as its own file). `from` still names the old
   * file it came from, for `moved.json`; one `from` may go to many spaces. Read back byte for byte like a copy.
   */
  text?: string
}

const safeRel = (rel: string): boolean => rel === '' || rel.split('/').every((one) => one !== '' && one !== '.' && one !== '..' && !one.includes('\\'))

/**
 * A module's old flat folder moved into the tree, split as the module says (`entries`: each piece of
 * `.kehikot/<m>/` and the space it belongs to; `spaceOfHeld` says where epic-keyed data goes): every
 * piece copied into a staging name beside where it goes, read back by hash, renamed into place, and the
 * move switched by writing Root's `modules/<m>/moved.json` LAST with every piece's `from` and `to`. The
 * old folder is never touched. A space with no folder refuses the whole move before anything is copied
 * (the module reads the tree again). A piece whose place already holds something refuses it too. Never
 * throws; idempotent once `moved.json` is written.
 */
export function copyIntoTree(projectPath: string | null | undefined, moduleId: string, entries: readonly TreeCopy[]): TreeAdopted {
  const refused = (why: string): TreeAdopted => ({ outcome: 'refused', why, files: 0 })
  let folder: string
  try {
    folder = moduleFolder(moduleId)
  } catch (error) {
    return refused((error as Error).message)
  }
  const root = rootOf(projectPath)
  if (root === null) return refused('There is no project.')
  /* 2.141.0: every path from the project as it resolves, so a project named through a link (macOS's /var, a linked
     projects folder) is compared with the folders it really holds instead of refused as outside itself. */
  projectPath = root
  const base = kehikotDir(projectPath)
  if (base === null) return refused('There is no project.')
  const rootDir = moduleDir(projectPath, moduleId, [])!
  const switchFile = `${rootDir}/${MOVED_FILE}.json`
  if (before(switchFile) !== null) return { outcome: 'already', why: '', files: 0 }

  /* Every piece checked and placed before anything is copied. */
  const old = `${base}/${folder}`
  const plan: { from: string; to: string; relFrom: string; relTo: string; text?: string }[] = []
  for (const entry of entries) {
    if (!safeRel(entry.from) || !safeRel(entry.to.path)) return refused(`"${entry.from}" → "${entry.to.path}" is not a path inside the module's folder.`)
    const ids = spaceIdsOf(entry.to.space)
    let dir: string
    try {
      dir = moduleDir(projectPath, moduleId, ids)!
    } catch (error) {
      return refused((error as Error).message)
    }
    if (!isDir(spaceDir(projectPath, ids)!)) return refused(`The space ${ids.length ? ids.join('/') : 'Root'} has no folder in ${KEHIKOT_DIR}/: read the tree again and say where its data goes now.`)
    const from = entry.from ? `${old}/${entry.from}` : old
    if (!lstatSync(from, { throwIfNoEntry: false })) continue
    const to = entry.to.path ? `${dir}/${entry.to.path}` : dir
    if (lstatSync(to, { throwIfNoEntry: false }) && !(isDir(to) && readdirSync(to).length === 0)) return refused(`${to.slice(root.length + 1)} already holds something, so ${folder} was not moved.`)
    if (!within(root, from) || !within(root, to)) return refused(`${from} or ${to} is outside the project.`)
    if (entry.text !== undefined && (!entry.to.path || plan.some((one) => one.to === to))) return refused(`"${entry.to.path}" in ${ids.length ? ids.join('/') : 'Root'} is not one file of its own, so ${folder} was not moved.`)
    plan.push({ from, to, relFrom: from.slice(root.length + 1), relTo: to.slice(root.length + 1), ...(entry.text !== undefined ? { text: entry.text } : {}) })
  }
  if (!plan.length && !isDir(old)) {
    /* 2.141.0: nothing to move in a project the host moved is still this module's switch, so it reads the tree from now on. */
    if (projectOnTree(projectPath)) {
      try {
        mkdirSync(rootDir, { recursive: true })
        writeAtomic(switchFile, `${JSON.stringify({ version: 1, at: stamp(), moved: [] }, null, 2)}\n`)
      } catch (error) {
        return refused(`${folder} could not be switched to the tree: ${(error as Error).message}.`)
      }
    }
    return { outcome: 'nothing', why: '', files: 0 }
  }

  let files = 0
  const staged: { staging: string; to: string }[] = []
  try {
    for (const one of plan) {
      const staging = `${one.to}.staging-${process.pid}`
      rmSync(staging, { recursive: true, force: true })
      mkdirSync(`${one.to}/..`, { recursive: true })
      if (one.text !== undefined) writeFileSync(staging, one.text)
      else copyInto(one.from, staging)
      /* Read back: the same files with the same bytes (a written piece: the text it was given). */
      const want = one.text !== undefined
        ? new Map([['', createHash('sha1').update(one.text).digest('hex')]])
        : isDir(one.from) ? filesUnder(one.from) : new Map([['', createHash('sha1').update(readFileSync(one.from)).digest('hex')]])
      const got = isDir(staging) ? filesUnder(staging) : new Map([['', createHash('sha1').update(readFileSync(staging)).digest('hex')]])
      if (want.size !== got.size || [...want].some(([name, hash]) => got.get(name) !== hash)) {
        throw new Error(`${one.relFrom} did not read back as copied`)
      }
      files += want.size
      staged.push({ staging, to: one.to })
    }
    for (const one of staged) {
      if (isDir(one.to)) rmSync(one.to, { recursive: true })
      renameSync(one.staging, one.to)
    }
    mkdirSync(rootDir, { recursive: true })
    const moved = plan.map((one) => ({ from: one.relFrom, to: one.relTo }))
    writeAtomic(switchFile, `${JSON.stringify({ version: 1, at: stamp(), moved }, null, 2)}\n`)
  } catch (error) {
    for (const one of staged) rmSync(one.staging, { recursive: true, force: true })
    return refused(`${folder} was not moved into the tree: ${(error as Error).message}. Its old folder is as it was.`)
  }
  return { outcome: 'moved', why: '', files }
}

/** Whether a module has moved its data into the tree in this project: its Root `moved.json` is there. */
export function movedIntoTree(projectPath: string | null | undefined, moduleId: string): boolean {
  const dir = moduleDir(projectPath, moduleId, null)
  return dir !== null && before(`${dir}/${MOVED_FILE}.json`) !== null
}

/**
 * 2.144.0. One file a module LEFT in its old flat folder when it moved into the tree, moved after: `rel` (relative to
 * `.kehikot/<m>/`) copied to `to` (a path in a space's `modules/<m>/`), read back byte for byte, and noted in the
 * module's `moved.json` — the same record the whole move wrote, so it happens once and `relocateKehikotPath` follows
 * it. The flat file is never touched. `waiting`: the module has not moved (no `moved.json`), and the file stays where
 * the module still reads it — it moves with the module's own move, or after it; `already`: `moved.json` covers it
 * (moved with its folder, or before); `nothing`: there is no such file (nothing is written); `moved`; `refused` with a sentence: the place it
 * goes holds something already, the space has no folder, or `moved.json` cannot be read. Never throws.
 */
export function moveLeftIntoTree(
  projectPath: string | null | undefined,
  moduleId: string,
  rel: string,
  to: { space: SpaceLike | null; path: string },
): { outcome: 'moved' | 'already' | 'nothing' | 'waiting' | 'refused'; why: string } {
  const refused = (why: string) => ({ outcome: 'refused' as const, why })
  const root = rootOf(projectPath)
  if (root === null || !rel || !to.path || !safeRel(rel) || !safeRel(to.path)) return refused('There is no project, or that is not a path inside the module’s folder.')
  let folder: string
  let rootDir: string
  let dir: string
  try {
    folder = moduleFolder(moduleId)
    rootDir = moduleDir(root, moduleId, [])!
    dir = moduleDir(root, moduleId, to.space)!
  } catch (error) {
    return refused((error as Error).message)
  }
  const switchFile = `${rootDir}/${MOVED_FILE}.json`
  const text = before(switchFile)
  if (text === null) return { outcome: 'waiting', why: '' }
  let had: { version: 1; at: string; moved: MovedEntry[] }
  try {
    had = movedFileSchema.parse(JSON.parse(text))
  } catch {
    return refused(`${switchFile.slice(root.length + 1)} cannot be read, so nothing more was moved.`)
  }
  const relFrom = `${KEHIKOT_DIR}/${folder}/${rel}`
  if (relocateKehikotPath(relFrom, [], had.moved) !== relFrom) return { outcome: 'already', why: '' }
  const from = `${root}/${relFrom}`
  const target = `${dir}/${to.path}`
  const relTo = target.slice(root.length + 1)
  const note = (): void => writeAtomic(switchFile, `${JSON.stringify({ ...had, moved: [...had.moved, { from: relFrom, to: relTo }] }, null, 2)}\n`)
  const found = lstatSync(from, { throwIfNoEntry: false })
  try {
    if (!found?.isFile()) return { outcome: 'nothing', why: '' }
    if (!isDir(spaceDir(root, to.space)!)) return refused(`The space ${spaceIdsOf(to.space).join('/') || 'Root'} has no folder in ${KEHIKOT_DIR}/: read the tree again.`)
    if (lstatSync(target, { throwIfNoEntry: false })) return refused(`${relTo} is there already, and so is ${relFrom}: put one of them away, and the other is read.`)
    if (!within(root, from) || !within(root, target)) return refused(`${relFrom} or ${relTo} is outside the project.`)
    if (had.moved.length >= LIMITS.MOVED_ENTRIES) return refused(`${switchFile.slice(root.length + 1)} is full.`)
    const bytes = readFileSync(from)
    const staging = `${target}.staging-${process.pid}`
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(staging, bytes)
    if (!readFileSync(staging).equals(bytes)) {
      rmSync(staging, { force: true })
      return refused(`${relFrom} did not read back as copied; it is where it was.`)
    }
    renameSync(staging, target)
    note()
  } catch (error) {
    return refused(`${relFrom} was not moved into the tree: ${(error as Error).message}. It is where it was.`)
  }
  return { outcome: 'moved', why: '' }
}

/**
 * 2.137.0. What a module holds for a space and every space under it, read from the tree, nested like the tree in its
 * order (`spaces.tree`, not the folders' alphabetical one): the one read behind "a space shows its whole subtree; Root
 * shows everything". `read(dir, node)` reads one space's `modules/<module>/` folder; it is not called for a space whose
 * folder is missing, and one that throws is read as holding nothing. A space holding nothing stays a node (`own: null`).
 * Null when the viewed space is not in the tree (it moved or was removed). Writing stays one space at a time
 * (`ensureModuleDir`).
 */
export function readSubtree<T>(
  projectPath: string | null | undefined,
  moduleId: string,
  tree: readonly SpaceNode[],
  view: SpaceLike | null,
  read: (dir: string, node: SubtreeNode) => T | null,
): Nested<T> | null {
  const node = nodeOf(tree, view)
  if (!node) return null
  return nest(node, (at) => {
    const dir = moduleDir(projectPath, moduleId, at.ids)
    if (!dir || !isDir(dir)) return null
    try {
      return read(dir, at)
    } catch {
      return null
    }
  })
}
