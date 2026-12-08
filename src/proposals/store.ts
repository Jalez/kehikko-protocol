import { mkdirSync, readFileSync, realpathSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'

import { DATA_FILE, moduleDir } from '../project.js'
import { ensureModuleDir, moveLeftIntoTree, projectOnTree } from '../serve/tree.js'
import type { SpaceLike } from '../spaces.js'
import { bookOf, emptyBook, type ProposalBook } from './core.js'
import { ProposalsUnreadable, type ProposalKeeper } from './site.js'

/**
 * The node half of proposals (2.71.0): the book kept as a file in the module's
 * own folder of the project, and texts read and written under a folder with
 * the path confined to it. Everything else is `kehikot-module-protocol/proposals`.
 *
 * The book lives at `<project>/.kehikot/<module>/proposals/<name>.json`, inside
 * the project rather than on the machine, so a project carried to another
 * machine carries what was proposed and what became of it; the host's
 * per-project setting decides whether `.kehikot/` is committed, as for every
 * other file a module keeps there.
 *
 * 2.144.0, on the tree of spaces: with `space` the book is in that space's folder,
 * `<space>/modules/<m>/proposals/<name>.json` — `[]` is Root's, `.kehikot/modules/<m>/proposals/`, where a module
 * whose proposals are the whole project's keeps it. The one rule at every depth, Root a space like any other.
 */

/** The folder, under the module's, that holds its books. */
export const PROPOSALS_FOLDER = 'proposals'

/**
 * Where one book is: `<project>/.kehikot/<module>/proposals/<name>.json`, or null with no project. `name` is a `DATA_FILE`.
 * 2.144.0: with `space` (`[]` or `null`: Root), the book in that space's module folder (`moduleDir(p, id, space)`).
 */
export function bookPath(project: string | null | undefined, moduleId: string, name = 'all', space?: SpaceLike | null): string | null {
  if (!DATA_FILE.test(name)) throw new Error(`"${name}" is not a name a proposals book may have: lowercase letters, digits and dashes.`)
  const dir = moduleDir(project, moduleId, space)
  return dir === null ? null : `${dir}/${PROPOSALS_FOLDER}/${name}.json`
}

/** The options of `fileKeeper`. */
export interface FileKeeperOptions {
  /** Which book, per project: `DATA_FILE`; `all` by default. */
  name?: string | ((project: string) => string)
  /**
   * 2.144.0. The space whose module folder keeps the book once the host has moved the project to the tree
   * (`projectOnTree`): `[]` for Root — what a module whose proposals are the whole project's passes — or any space's
   * path, or a function of the project. Absent (or the function answers `undefined`): the flat folder, as before.
   */
  space?: SpaceLike | null | ((project: string) => SpaceLike | null | undefined)
}

function writeAtomically(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true })
  const scratch = `${path}.${process.pid}.${Date.now().toString(36)}.tmp`
  writeFileSync(scratch, text)
  renameSync(scratch, path)
}

/**
 * The keeper over that file. `name` picks a book per kind of text a module has
 * several of (`fileKeeper(ID, { name: epic })` keeps one per epic); the default
 * is one book for the project. 2.144.0: `space` keeps it in a space's folder on the
 * tree (`fileKeeper(ID, { space: [] })`: Root's). There the book follows the module's
 * own move into the tree: until the module has moved (`moved.json`), it is read and
 * written in the flat folder, where the module's data still is; once it has, a book
 * the move left in the flat folder is moved into the space once (`moveLeftIntoTree`:
 * copied, read back, noted in `moved.json`; the flat file kept), and a book in both
 * places is `ProposalsUnreadable` until one is put away. A space with no folder is
 * never made (`ensureModuleDir`). An empty book removes the file. A file that is
 * there and is not a book (2.115.1: not JSON, JSON of another shape, no
 * permission to read it) is `ProposalsUnreadable`, on a read and on a write:
 * it is never taken for an empty one, and never written over or removed. An entry of the list that is
 * not a proposal (2.115.2) is kept in the file as it is, through every write, and the others are read.
 */
export function fileKeeper(moduleId: string, options: FileKeeperOptions = {}): ProposalKeeper {
  const nameOf = (project: string) => (typeof options.name === 'function' ? options.name(project) : options.name ?? 'all')
  /* The space the book is kept in, or undefined for the flat folder: the one decision, for a read and a write alike. */
  const spaceOf = (project: string, name: string): SpaceLike | null | undefined => {
    const space = typeof options.space === 'function' ? options.space(project) : options.space
    if (space === undefined || !projectOnTree(project)) return undefined
    const rel = `${PROPOSALS_FOLDER}/${name}.json`
    const moved = moveLeftIntoTree(project, moduleId, rel, { space, path: rel })
    if (moved.outcome === 'waiting') return undefined
    if (moved.outcome === 'refused') throw new ProposalsUnreadable(bookPath(project, moduleId, name, space) ?? rel, moved.why)
    return space
  }
  const placed = (project: string): { path: string; space: SpaceLike | null | undefined } => {
    const name = nameOf(project)
    const space = spaceOf(project, name)
    const path = bookPath(project, moduleId, name, space)
    if (path === null) throw new Error('A proposals book needs a project.')
    return { path, space }
  }
  const pathOf = (project: string): string => placed(project).path
  const readAt = (path: string): { raw: object; book: ProposalBook } => {
    let text: string
    try {
      text = readFileSync(path, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { raw: {}, book: emptyBook() }
      throw new ProposalsUnreadable(path, `${(error as Error).message}.`)
    }
    let value: unknown
    try {
      value = JSON.parse(text)
    } catch {
      throw new ProposalsUnreadable(path, /^(<{7}|={7}|>{7})/m.test(text) ? 'a git merge was left in it.' : 'it is not JSON.')
    }
    if (!value || typeof value !== 'object' || !Array.isArray((value as { proposals?: unknown }).proposals)) {
      throw new ProposalsUnreadable(path, 'it is JSON, and not a list of proposals.')
    }
    return { raw: value, book: bookOf(value) }
  }
  return {
    read: (project) => readAt(pathOf(project)).book,
    write(project, book: ProposalBook) {
      const { path, space } = placed(project)
      /* On the tree, only into a space whose folder the host made: a stale path never brings a moved space back. */
      if (space !== undefined) ensureModuleDir(project, moduleId, space)
      /* Never over what cannot be read: this throws. What is odd is the file's, whatever book is handed over. */
      const { raw, book: had } = readAt(path)
      const { odd: _moved, ...rest } = { ...raw, ...book }
      const proposals = [...book.proposals, ...(had.odd ?? [])]
      if (!proposals.length) {
        try {
          unlinkSync(path)
        } catch {
          /* Already gone. */
        }
        return
      }
      writeAtomically(path, `${JSON.stringify({ ...rest, proposals }, null, 2)}\n`)
    },
  }
}

/**
 * `text` and `write` for a `ProposalSite` over text files under a folder:
 * `dir(project)` is the folder (null when the project has none), `name(file)`
 * turns the module's name for a text into a path inside it (null to refuse).
 * A path that resolves outside the folder is refused; a write is atomic.
 */
export function textFiles(options: { dir(project: string): string | null; name?(file: string): string | null; encoding?: BufferEncoding }): {
  text(project: string, file: string): string | null
  write(project: string, file: string, text: string): { ok: true } | { ok: false; why: string }
  pathOf(project: string, file: string): string | null
} {
  const encoding = options.encoding ?? 'utf8'
  const pathOf = (project: string, file: string): string | null => {
    const dir = options.dir(project)
    if (!dir) return null
    const name = options.name ? options.name(file) : file
    if (!name || name.includes('\0')) return null
    const root = resolve(dir)
    const path = resolve(root, name)
    if (path !== root && !path.startsWith(root + sep)) return null
    /* A symlink inside the folder that points out of it is a path out of it. */
    try {
      const real = realpathSync(path)
      const realRoot = realpathSync(root)
      if (real !== realRoot && !real.startsWith(realRoot + sep)) return null
    } catch {
      /* Not there yet: a write creates it under the folder. */
    }
    return path
  }
  return {
    pathOf,
    text(project, file) {
      const path = pathOf(project, file)
      if (!path) return null
      try {
        return readFileSync(path, encoding)
      } catch {
        return null
      }
    },
    write(project, file, text) {
      const path = pathOf(project, file)
      if (!path) return { ok: false, why: `${file} is not a text this module keeps.` }
      try {
        writeAtomically(path, text)
        return { ok: true }
      } catch (error) {
        return { ok: false, why: `${file} could not be written: ${(error as Error).message}` }
      }
    },
  }
}
