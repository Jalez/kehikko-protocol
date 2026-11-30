import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join, parse, resolve, sep } from 'node:path'

import { taskFolderSchema } from '../services.js'

/**
 * Why a folder is not one a task may run in. `spelling`: no folder is spelled so. `project`: the project itself
 * could not be read. `link`: the way to it goes through a symbolic link. `gone`: there is nothing there now.
 * `not-a-worktree`: it is no linked worktree. `broken`: it and its repository do not point at each other.
 * `other-repository`: it is a worktree of a repository that is neither the project nor standing directly in it.
 */
export type TaskFolderRefusal = 'spelling' | 'project' | 'link' | 'gone' | 'not-a-worktree' | 'broken' | 'other-repository'

/** The words of each, for the person. */
export const TASK_FOLDER_SAYS: Record<TaskFolderRefusal, string> = {
  spelling: 'That is not a folder a conversation can be started in.',
  project: 'The project’s folder is not there, so no conversation is started in a worktree of it.',
  link: 'The way to that folder goes through a link, so no conversation is started in it.',
  gone: 'That folder is gone: its worktree was removed.',
  'not-a-worktree': 'That folder is not a worktree of a repository, so no conversation is started in it: git there could act on another checkout.',
  broken: 'That folder and its repository do not point at each other any more, so no conversation is started in it: git there could act on another checkout.',
  'other-repository': 'That folder is a worktree of a repository that is not the project’s, so no conversation is started in it.',
}

/** `env`: what the program is run with besides (`GIT_CEILING_DIRECTORIES`), so that git in the folder finds that folder or nothing. */
export type TaskFolder = { ok: true; folder: string; env: { GIT_CEILING_DIRECTORIES: string } } | { ok: false; reason: TaskFolderRefusal; why: string }

/** One small file's text, or null; never through a link. */
function small(path: string): string | null {
  const found = lstatSync(path, { throwIfNoEntry: false })
  return found?.isFile() && found.size <= 4096 ? readFileSync(path, 'utf8').trim() : null
}

/** A path's real path, or null when there is nothing there. */
function real(path: string): string | null {
  try {
    return realpathSync.native(path)
  } catch {
    return null
  }
}

/**
 * The main working tree a linked worktree belongs to. Both ways round, as git holds it: the folder's `.git`
 * FILE names an entry of the repository (`<main>/.git/worktrees/<name>`), that entry's `gitdir` names this
 * folder's `.git` back, and its `commondir` the repository. A folder anybody could have written the one file
 * of, or whose entry was pruned, is not one.
 */
function mainOf(folder: string): { main: string } | 'not-a-worktree' | 'broken' {
  const said = /^gitdir: (.+)$/.exec(small(join(folder, '.git')) ?? '')
  if (!said) return 'not-a-worktree'
  const entry = real(resolve(folder, said[1]!))
  if (entry === null) return 'broken'
  const main = /^(.*)[\\/]\.git[\\/]worktrees[\\/][^\\/]+$/.exec(entry)
  if (!main) return 'not-a-worktree'
  const tree = main[1] || sep
  const back = small(join(entry, 'gitdir'))
  const common = small(join(entry, 'commondir'))
  if (!back || real(resolve(entry, back)) !== join(folder, '.git')) return 'broken'
  if (!common || real(resolve(entry, common)) !== join(tree, '.git') || small(join(entry, 'HEAD')) === null) return 'broken'
  return { main: tree }
}

/**
 * 2.117.0. Whether a task, or a conversation resumed later, may run in this folder for this project
 * (`agentTaskStartParams.folder`), and the folder's real path to run it in. It is where it is — beside the
 * repository, in the project, anywhere: what counts is that it is a LINKED git worktree, its `.git` file and
 * its entry pointing at each other, whose MAIN working tree is, by real path, the project folder or a
 * repository directly in it, and that no component of the way to it is a symbolic link (a host sends its real
 * path). Anything else is refused in words and never run elsewhere instead: in a folder whose `.git` is
 * missing, git acts on the repository ABOVE it (measured: `commit -a` there landed on the main branch). Ask it
 * at every start AND at every resume: a worktree is removed, and what is at a path changes. Reads; runs
 * nothing; never throws.
 */
export function taskFolder(project: string, folder: string): TaskFolder {
  const no = (reason: TaskFolderRefusal): TaskFolder => ({ ok: false, reason, why: TASK_FOLDER_SAYS[reason] })
  const said = taskFolderSchema.safeParse(folder)
  if (!said.success || !isAbsolute(said.data)) return no('spelling')
  try {
    const root = typeof project === 'string' && isAbsolute(project) ? real(project) : null
    if (root === null || !statSync(root).isDirectory()) return no('project')
    const path = resolve(said.data)
    let at = parse(path).root
    for (const name of path.slice(at.length).split(sep).filter(Boolean)) {
      at = join(at, name)
      const found = lstatSync(at, { throwIfNoEntry: false })
      if (!found) return no('gone')
      if (found.isSymbolicLink()) return no('link')
      if (!found.isDirectory()) return no('not-a-worktree')
    }
    /* As the disk spells it, where case does not matter. */
    const tree = real(at)
    if (tree === null) return no('gone')
    const main = mainOf(tree)
    if (typeof main === 'string') return no(main)
    if (main.main !== root && dirname(main.main) !== root) return no('other-repository')
    return { ok: true, folder: tree, env: { GIT_CEILING_DIRECTORIES: dirname(tree) } }
  } catch {
    return no('not-a-worktree')
  }
}
