import { resolve } from 'node:path'

import { NEWS_FOR_METHOD } from '../news.js'
import { sourcesOf } from './parts.js'

/**
 * `bun run check:polling <module dir>…` (2.146.0): does a module ask the host again on a timer for something the host
 * already pushes news of (`NEWS_FOR_METHOD`, `src/news.ts`)? Such a module re-reads every few seconds whether or not
 * anything moved; it should re-read on its topic instead (`newsStamp`, `NewsReader`, `useNews`).
 *
 * From the files alone, like `check:serving`: a module's own sources (not its tests) fail when one file both runs a
 * timer that repeats (`setInterval`) and asks one of those methods. A file with a real reason keeps its timer with
 * `// kehikot-polling: allow <reason>` on the timer's line. Node-only, and it writes nothing.
 */

export interface PollingCheck {
  /** The module directory. */
  module: string
  /** Why the module fails. Empty is a pass. */
  failures: string[]
}

const ALLOW = /kehikot-polling:\s*allow\s+\S/

/** The methods with a topic a file asks for, when it also runs a repeating timer with no allowance. Pure. */
export function pollsForNews(text: string): string[] {
  const said = text.split('\n')
  const code = withoutComments(text)
  const timers = code.split('\n').filter((line, at) => /\bsetInterval\s*\(/.test(line) && !ALLOW.test(said[at] ?? ''))
  if (!timers.length) return []
  return Object.keys(NEWS_FOR_METHOD).filter((method) => new RegExp(`['"\`]${method.replace('.', '\\.')}['"\`]`).test(code))
}

/** The checks on what was read. Pure. */
export function checkPollingSources(module: string, sources: readonly { path: string; text: string }[]): PollingCheck {
  const failures: string[] = []
  for (const { path, text } of sources) {
    const methods = pollsForNews(text)
    if (!methods.length) continue
    const topics = [...new Set(methods.map((method) => NEWS_FOR_METHOD[method]))]
    failures.push(
      `${path}: asks ${methods.join(', ')} on a repeating timer, but the host pushes news of it (topic ${topics.join(', ')}). `
        + 'Re-read when newsStamp moves (NewsReader, or useNews from kehikot-module-protocol/client/react), or say why on the timer’s line: // kehikot-polling: allow <reason>.',
    )
  }
  return { module, failures }
}

/** One module directory, read and checked. */
export function checkModulePolling(dir: string): PollingCheck {
  const at = resolve(dir)
  return checkPollingSources(at, sourcesOf(at))
}

/** What a person is told. */
export function saidPolling(check: PollingCheck): string {
  if (!check.failures.length) return `${check.module}: re-reads on news, not on a timer.`
  return [`${check.module}: FAILS check:polling`, ...check.failures.map((failure) => `  - ${failure}`)].join('\n')
}

/** Comments out, so a sentence about `messages.mine` is not a call. Lines are kept where they were, so a line's allowance is read beside it. */
function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}
