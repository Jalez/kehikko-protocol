import { resolve } from 'node:path'

import { NEWS_FOR_METHOD } from '../news.js'
import { sourcesOf } from './parts.js'

/* 2.179.0: what a host reads a module's sources with, so it holds its own and its modules' timers to the same rule. */
export { sourcesOf }

/**
 * `bun run check:polling <module dir>…` (2.146.0): does a module ask the host again on a timer for something the host
 * already pushes news of (`NEWS_FOR_METHOD`, `src/news.ts`)? Such a module re-reads every few seconds whether or not
 * anything moved; it should re-read on its topic instead (`newsStamp`, `NewsReader`, `useNews`).
 *
 * From the files alone, like `check:serving`: a module's own sources (not its tests) fail when a timer that repeats
 * (`setInterval`) asks one of those methods in its own callback — written there, or in a function of the same file
 * the callback calls, followed `REACH` calls deep (2.178.1). A method asked elsewhere in a file that also has a timer is
 * not the timer's (an agent module's `spaces.tree`, asked once per session start, beside its unrelated clocks). A
 * timer with a real reason keeps it with `// kehikot-polling: allow <reason>` on its line. Node-only, and it writes
 * nothing.
 */

export interface PollingCheck {
  /** The module directory. */
  module: string
  /** Why the module fails. Empty is a pass. */
  failures: string[]
  /**
   * 2.179.0, check:polling v2, REPORT-ONLY in this release: every repeating timer that has no reason on its line or the
   * line above, and every one that asks a method with a topic inside its callback even with one. Printed, never failed
   * on; a later release fails them.
   */
  timers: PollingTimer[]
}

/** One repeating timer v2 reports. */
export interface PollingTimer {
  path: string
  /** 1-based. */
  line: number
  /** `interval` (`setInterval`), `rearm` (a `setTimeout` whose callback schedules its own function again), `refetch` (`refetchInterval:`). */
  kind: 'interval' | 'rearm' | 'refetch'
  /** `unsaid`: no `// kehikot-polling: allow <reason>`. `news`: it asks these methods with a topic inside its callback (with a reason or not). */
  why: 'unsaid' | 'news'
  methods?: string[]
  /** The reason it gives, when it gives one. */
  reason?: string
}

const ALLOW = /kehikot-polling:\s*allow\s+\S/
const REASON = /kehikot-polling:\s*allow\s+(.+?)\s*(?:\*\/)?\s*$/

/** How many calls deep a timer's callback is followed through the functions of its own file. */
export const REACH = 3

/** The methods with a topic a file asks for inside a repeating timer's callback with no allowance. Pure. */
export function pollsForNews(text: string): string[] {
  const said = text.split('\n')
  const code = withoutComments(text)
  const asked = new Set<string>()
  for (const callback of timerCallbacks(code, said)) {
    for (const body of reachedFrom(code, callback)) {
      for (const method of Object.keys(NEWS_FOR_METHOD)) if (quotes(body, method)) asked.add(method)
    }
  }
  return Object.keys(NEWS_FOR_METHOD).filter((method) => asked.has(method))
}

/**
 * 2.179.0, check:polling v2: every repeating timer in one file, judged. A timer repeats when it is a `setInterval(`, a
 * `setTimeout(` whose callback calls (`REACH` deep) the function the `setTimeout` is written in, or `refetchInterval:`
 * with a value other than `false`. Each needs `// kehikot-polling: allow <reason>` on its line or the line above; one
 * that asks a `NEWS_FOR_METHOD` method inside its callback is reported even with it. Answers only what is reported. Pure.
 */
export function pollingTimers(path: string, text: string): PollingTimer[] {
  if (isBundle(text)) return []
  const said = text.split('\n')
  const code = withoutComments(text)
  const ranges = functionRanges(code)
  const out: PollingTimer[] = []
  const reasonAt = (line: number): string | undefined => {
    for (const at of [line, line - 1]) {
      const found = (said[at] ?? '').match(REASON)
      if (found) return found[1]!.trim()
    }
    return undefined
  }
  const judge = (kind: PollingTimer['kind'], at: number, callback: string | null) => {
    const line = code.slice(0, at).split('\n').length - 1
    const reason = reasonAt(line)
    const methods = callback === null ? [] : Object.keys(NEWS_FOR_METHOD).filter((method) => reachedFrom(code, callback).some((body) => quotes(body, method)))
    if (methods.length) out.push({ path, line: line + 1, kind, why: 'news', methods, ...(reason ? { reason } : {}) })
    else if (!reason) out.push({ path, line: line + 1, kind, why: 'unsaid' })
  }
  for (const found of code.matchAll(/\bsetInterval\s*\(/g)) {
    const start = (found.index ?? 0) + found[0].length
    judge('interval', found.index ?? 0, code.slice(start, argumentEnd(code, start)))
  }
  for (const found of code.matchAll(/\bsetTimeout\s*\(/g)) {
    const at = found.index ?? 0
    const start = at + found[0].length
    const callback = code.slice(start, argumentEnd(code, start))
    const inside = ranges.filter((range) => range.start <= at && at < range.end).sort((a, b) => a.end - a.start - (b.end - b.start))[0]
    if (!inside) continue
    const reached = reachedNames(code, callback)
    if (!reached.has(inside.name)) continue
    judge('rearm', at, callback)
  }
  for (const found of code.matchAll(/\brefetchInterval\s*:(?!\s*false\b)/g)) judge('refetch', found.index ?? 0, null)
  return out.sort((a, b) => a.line - b.line)
}

/**
 * A built bundle, not a source: Bun's banner (after a `#!` line, as a module's `serve.ts` has it), a path comment the
 * bundler writes over each file it took from `node_modules/`, one of the bundler's own helpers near the top, or a file too
 * big to be written by hand. Neither rule reads one: what it calls is the code of everything it bundled.
 */
export function isBundle(text: string): boolean {
  if (text.length > 2_000_000) return true
  const head = text.slice(0, 4096).replace(/^#![^\n]*\n/, '')
  return head.startsWith('// @bun') || /^\/\/ node_modules\//m.test(head) || /\b(?:function|var|const|let) __(?:accessProp|toESM|commonJS|defProp|export|require)\b/.test(head)
}

/** The checks on what was read. Pure. */
export function checkPollingSources(module: string, sources: readonly { path: string; text: string }[]): PollingCheck {
  const failures: string[] = []
  const timers: PollingTimer[] = []
  for (const { path, text } of sources) {
    if (isBundle(text)) continue
    timers.push(...pollingTimers(path, text))
    const methods = pollsForNews(text)
    if (!methods.length) continue
    const topics = [...new Set(methods.map((method) => NEWS_FOR_METHOD[method]))]
    failures.push(
      `${path}: asks ${methods.join(', ')} on a repeating timer, but the host pushes news of it (topic ${topics.join(', ')}). `
        + 'Re-read when newsStamp moves (NewsReader, or useNews from kehikot-module-protocol/client/react), or say why on the timer’s line: // kehikot-polling: allow <reason>.',
    )
  }
  return { module, failures, timers }
}

/** One module directory, read and checked. */
export function checkModulePolling(dir: string): PollingCheck {
  const at = resolve(dir)
  return checkPollingSources(at, sourcesOf(at))
}

/** What a person is told. The v2 report (`timers`) follows, said as report-only. */
export function saidPolling(check: PollingCheck): string {
  const head = !check.failures.length
    ? [`${check.module}: re-reads on news, not on a timer.`]
    : [`${check.module}: FAILS check:polling`, ...check.failures.map((failure) => `  - ${failure}`)]
  if (!check.timers.length) return head.join('\n')
  return [...head, `  check:polling v2 (report-only, 2.179.0): ${check.timers.length} repeating timer${check.timers.length === 1 ? '' : 's'} to answer for`, ...check.timers.map((timer) => `    ${saidTimer(timer)}`)].join('\n')
}

/** One reported timer, on one line. */
export function saidTimer(timer: PollingTimer): string {
  const what = timer.kind === 'interval' ? 'setInterval' : timer.kind === 'rearm' ? 'setTimeout that schedules itself again' : 'refetchInterval'
  if (timer.why === 'news') return `${timer.path}:${timer.line}: ${what} asks ${timer.methods!.join(', ')} inside it; the host pushes news of that — follow the topic (followNews, useNews), whatever the reason${timer.reason ? ` ("${timer.reason}")` : ''}`
  return `${timer.path}:${timer.line}: ${what} with no reason — say why on its line: // kehikot-polling: allow <reason>`
}

/** Comments out, so a sentence about `messages.mine` is not a call. Lines are kept where they were, so a line's allowance is read beside it. */
function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

const quotes = (code: string, method: string): boolean => new RegExp(`['"\`]${method.replace('.', '\\.')}['"\`]`).test(code)

/** The first argument of each `setInterval(` whose line carries no allowance. */
function timerCallbacks(code: string, said: readonly string[]): string[] {
  const callbacks: string[] = []
  for (const found of code.matchAll(/\bsetInterval\s*\(/g)) {
    const at = found.index ?? 0
    const line = code.slice(0, at).split('\n').length - 1
    if (ALLOW.test(said[line] ?? '')) continue
    const start = at + found[0].length
    callbacks.push(code.slice(start, argumentEnd(code, start)))
  }
  return callbacks
}

/** The names a callback reaches through the functions of its file, `REACH` calls deep. */
function reachedNames(code: string, callback: string): Set<string> {
  const names = new Set<string>()
  let edge = [callback]
  for (let depth = 0; depth < REACH && edge.length; depth++) {
    const next: string[] = []
    for (const body of edge) {
      for (const name of calledNames(body)) {
        if (names.has(name)) continue
        names.add(name)
        next.push(...definitionsOf(code, name))
      }
    }
    edge = next
  }
  return names
}

/** Where each named function of a file starts and ends: `function name(…) {…}`, `name = (…) => {…}` or `function`, a method `name(…) {…}`. */
function functionRanges(code: string): { name: string; start: number; end: number }[] {
  const out: { name: string; start: number; end: number }[] = []
  for (const found of code.matchAll(/\bfunction\b\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/g)) {
    const open = code.indexOf('{', argumentEnd(code, (found.index ?? 0) + found[0].length))
    if (open >= 0) out.push({ name: found[1]!, start: open, end: blockEnd(code, open) })
  }
  for (const found of code.matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)\s*(?::[^=\n]+)?=(?![=>])\s*(?:async\s*)?(?:function\b[^{]*|\([^)]*\)\s*(?::[^=]+)?=>\s*|[A-Za-z_$][\w$]*\s*=>\s*)\{/g)) {
    const open = (found.index ?? 0) + found[0].length - 1
    out.push({ name: found[1]!, start: open, end: blockEnd(code, open) })
  }
  for (const found of code.matchAll(/^[ \t]*(?:(?:public|private|protected|static|async|override)\s+)*#?([A-Za-z_$][\w$]*)\s*\(/gm)) {
    if (NOT_NAMES.has(found[1]!)) continue
    const close = argumentEnd(code, (found.index ?? 0) + found[0].length)
    const after = code.slice(close + 1).match(/^\s*(?::[^{;\n]*)?\{/)
    if (!after) continue
    const open = close + 1 + after[0].length - 1
    out.push({ name: found[1]!, start: open, end: blockEnd(code, open) })
  }
  return out
}

/** The callback and the bodies of the functions of this file it reaches, `REACH` calls deep. */
function reachedFrom(code: string, callback: string): string[] {
  const bodies = [callback]
  const seen = new Set<string>()
  let edge = [callback]
  for (let depth = 0; depth < REACH && edge.length; depth++) {
    const next: string[] = []
    for (const body of edge) {
      for (const name of calledNames(body)) {
        if (seen.has(name)) continue
        seen.add(name)
        for (const found of definitionsOf(code, name)) next.push(found)
      }
    }
    bodies.push(...next)
    edge = next
  }
  return bodies
}

const NOT_NAMES = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'typeof', 'void', 'await', 'new', 'function', 'setInterval', 'setTimeout', 'clearInterval', 'clearTimeout'])

/** The names a piece of code calls: `name(` and `this.name(`, never `other.name(`. */
function calledNames(code: string): string[] {
  const names = new Set<string>()
  /* A callback handed by name: `setInterval(poll, …)`, `setInterval(this.tick.bind(this), …)`. */
  const named = code.match(/^\s*(?:this\.)?([A-Za-z_$][\w$]*)\s*(?:\.bind\s*\(|$)/)
  if (named && !NOT_NAMES.has(named[1]!)) names.add(named[1]!)
  for (const found of code.matchAll(/(?:\bthis\.#?|(?<![.\w$#]))([A-Za-z_$][\w$]*)\s*\(/g)) {
    if (!NOT_NAMES.has(found[1]!)) names.add(found[1]!)
  }
  return [...names]
}

/** What the file defines under a name: `function name(…) {…}`, `name = …` (const, let, var or a class field), or a method `name(…) {…}`. */
function definitionsOf(code: string, name: string): string[] {
  const bodies: string[] = []
  const escaped = name.replace(/\$/g, '\\$')
  for (const found of code.matchAll(new RegExp(`\\bfunction\\b\\s*\\*?\\s*${escaped}\\s*\\(`, 'g'))) {
    const open = code.indexOf('{', argumentEnd(code, (found.index ?? 0) + found[0].length))
    if (open >= 0) bodies.push(code.slice(open, blockEnd(code, open)))
  }
  for (const found of code.matchAll(new RegExp(`(?<![.\\w$])${escaped}\\s*(?::[^=\\n]+)?=(?![=>])`, 'g'))) {
    const start = (found.index ?? 0) + found[0].length
    bodies.push(code.slice(start, expressionEnd(code, start)))
  }
  for (const found of code.matchAll(new RegExp(`^[ \\t]*(?:(?:public|private|protected|static|async|override|get)\\s+)*#?${escaped}\\s*\\(`, 'gm'))) {
    const close = argumentEnd(code, (found.index ?? 0) + found[0].length)
    const after = code.slice(close + 1).match(/^\s*(?::[^{;\n]*)?\{/)
    if (!after) continue
    const open = close + 1 + after[0].length - 1
    bodies.push(code.slice(open, blockEnd(code, open)))
  }
  return bodies
}

/** Skips a string or template that starts at `at`; returns the index after it. */
function pastString(code: string, at: number): number {
  const quote = code[at]
  let i = at + 1
  while (i < code.length && code[i] !== quote) {
    if (code[i] === '\\') i++
    i++
  }
  return i + 1
}

/** From inside an argument list: the index of the `,` or `)` that ends the current argument. */
function argumentEnd(code: string, start: number): number {
  let depth = 0
  for (let i = start; i < code.length; i++) {
    const c = code[i]!
    if (c === "'" || c === '"' || c === '`') { i = pastString(code, i) - 1; continue }
    if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') { if (depth === 0) return i; depth-- }
    else if (c === ',' && depth === 0) return i
  }
  return code.length
}

/** From a `{`: the index after its matching `}`. */
function blockEnd(code: string, open: number): number {
  let depth = 0
  for (let i = open; i < code.length; i++) {
    const c = code[i]!
    if (c === "'" || c === '"' || c === '`') { i = pastString(code, i) - 1; continue }
    if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') { depth--; if (depth === 0) return i + 1 }
  }
  return code.length
}

/** From after an `=`: where the expression ends — a `;`, a `,` or a closing bracket at its own depth, or a line end that does not continue it. */
function expressionEnd(code: string, start: number): number {
  let depth = 0
  let last = ''
  for (let i = start; i < code.length; i++) {
    const c = code[i]!
    if (c === "'" || c === '"' || c === '`') { i = pastString(code, i) - 1; last = c; continue }
    if (c === '(' || c === '[' || c === '{') depth++
    else if (c === ')' || c === ']' || c === '}') { if (depth === 0) return i; depth-- }
    else if (depth === 0 && (c === ';' || c === ',')) return i
    else if (depth === 0 && c === '\n' && last && !/[=>,(+\-?:&|]/.test(last)) return i
    if (!/\s/.test(c)) last = c
  }
  return code.length
}
