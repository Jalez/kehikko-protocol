import { execFile } from 'node:child_process'

import { NOTICE_LIMITS, projectPathOf, workFactsSchema, type WorkFacts } from '../notices.js'
import { checkoutRootOf } from './checkout.js'

/** How long one git command may take, in ms. */
const GIT_MS = 5_000

/**
 * Git, read-only: it takes no lock another git could wait on, runs no file-system monitor a repository
 * configures, and fetches nothing. Null when it fails or is slow.
 */
function git(folder: string, args: readonly string[]): Promise<string | null> {
  return new Promise((done) => {
    execFile(
      'git',
      ['-c', 'core.fsmonitor=false', '-C', folder, ...args],
      { timeout: GIT_MS, maxBuffer: 4 * 1024 * 1024, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0' } },
      (error, stdout) => done(error ? null : stdout),
    )
  })
}

/**
 * 2.114.0. What git says of a folder a conversation works in (`facts.work`), the same from every agent
 * module: its checkout, its branch, and the project's files changed there — not committed (untracked
 * ones too), or committed since `base` (a branch or ref; default `origin/HEAD`, and nothing when there is
 * none). Null for a folder in no git checkout. Never throws; what git could not say is left out.
 */
export async function workFactsOf(folder: string, options: { project: string; base?: string | null }): Promise<WorkFacts | null> {
  const checkout = checkoutRootOf(folder)
  if (!checkout) return null
  const base = options.base && !options.base.startsWith('-') ? options.base : 'origin/HEAD'
  const [branch, status, since] = await Promise.all([
    git(checkout.root, ['symbolic-ref', '--quiet', '--short', 'HEAD']),
    git(checkout.root, ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all']),
    git(checkout.root, ['diff', '--name-only', '-z', '--no-renames', '--no-ext-diff', '--no-textconv', `${base}...HEAD`]),
  ])
  const files = new Set([...(status ?? '').split('\0').filter(Boolean).map((one) => one.slice(3)), ...(since ?? '').split('\0').filter(Boolean)])
  const changed: string[] = []
  for (const file of files) {
    const path = projectPathOf(`${checkout.root === '/' ? '' : checkout.root}/${file}`, options.project, checkout)
    if (path !== null && path.length <= 1024 && changed.push(path) >= NOTICE_LIMITS.CHANGED) break
  }
  const said = workFactsSchema.safeParse({
    folder: checkout.root,
    checkout: checkout.root === checkout.main ? 'main' : 'linked',
    ...(branch?.trim() ? { branch: branch.trim() } : {}),
    ...(status === null && since === null ? {} : { changed }),
  })
  return said.success ? said.data : null
}
