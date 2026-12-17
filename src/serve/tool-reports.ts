import { hostTooOld } from '../fit.js'
import { LIMITS } from '../limits.js'
import { TOOL_REPORT_EVERY_MS, type ToolPhase, type ToolReport } from '../tool-reports.js'
import { askHost } from './ask.js'
import { DELIVERY_SAFETY_MS } from './messages.js'

/**
 * 2.192.0. What an agent module calls from its program's tool hooks, so that the host knows when each session last made
 * a tool call (`sessions.tools`, `tool-reports.ts`). Node-only, like the rest of `/serve`.
 *
 *     const tools = toolReporter({ module: ID })
 *     tools.note(token, 'pre', toolUseId)    // a call is about to run, where the program says so
 *     tools.note(token, 'post', toolUseId)   // it ran, failed, or was refused
 *     tools.ended(token)                     // the turn ended or was interrupted, or the session is gone
 *
 * `note` returns at once: a hook never waits for the host. What it takes is a token and a phase, so nothing of the tool
 * can be sent.
 */
export interface ToolReporter {
  /** A tool call is about to run (`pre`) or is over (`post`). `call` is the program's own id for it, kept here only, to pair the two. */
  note(token: string, phase: ToolPhase, call?: string): void
  /** The session's turn is over: no call of it runs, and nothing more of it is reported (the module's activity says how it ended). */
  ended(token: string): void
  /** Nothing more is sent. */
  stop(): void
}

export interface ToolReporterOptions {
  /** This module's id. Its manifest declares `activity:report`, as every agent module's does. */
  module: string
  /** Default `TOOL_REPORT_EVERY_MS`. */
  everyMs?: number
  /** Injected by the tests. */
  now?: () => number
  /** Injected by the tests: `askHost`'s shape. Default `askHost`. */
  asker?: typeof askHost
}

/**
 * The first call is reported at once and everything after it once in `everyMs`, all sessions in one question, each with
 * its latest only; the last call before a silence is always sent. A question that fails is asked again with what is
 * latest then, after a wait that doubles up to `DELIVERY_SAFETY_MS`. A host older than the method is asked once: it
 * keeps the rule it had. Never throws.
 */
export function toolReporter(options: ToolReporterOptions): ToolReporter {
  const now = options.now ?? Date.now
  const asker = options.asker ?? askHost
  const every = options.everyMs ?? TOOL_REPORT_EVERY_MS
  /* The calls known to be running, by session: two can overlap, and one that ended does not end the other. */
  const running = new Map<string, Set<string>>()
  const waiting = new Map<string, ToolReport>()
  /* In the question being asked now; a session that ended meanwhile is taken off, so a failure does not bring it back. */
  const sent = new Map<string, ToolReport>()
  let timer: ReturnType<typeof setTimeout> | null = null
  let nextAt = 0
  let failures = 0
  let asking = false
  let off = false

  const plan = (): void => {
    if (off || asking || timer || waiting.size === 0) return
    timer = setTimeout(() => void send(), Math.max(0, nextAt - now()))
    timer.unref?.()
  }

  const failed = (): void => {
    failures += 1
    /* A later call of the session is already waiting: that one is the one to send. */
    for (const [token, one] of sent) if (!waiting.has(token)) waiting.set(token, one)
  }

  const send = async (): Promise<void> => {
    timer = null
    const some = [...waiting.values()].slice(0, LIMITS.SESSION_MODULES)
    if (some.length === 0) return
    asking = true
    for (const one of some) {
      waiting.delete(one.token)
      sent.set(one.token, one)
    }
    const said = await asker('sessions.tools', { reports: some }, { module: options.module }).catch(() => null)
    asking = false
    if (said?.ok) failures = 0
    else if (said && (hostTooOld(said) || said.reason === 'unknown-method')) stop()
    else failed()
    sent.clear()
    nextAt = now() + Math.min(every * 2 ** failures, Math.max(every, DELIVERY_SAFETY_MS))
    plan()
  }

  const stop = (): void => {
    off = true
    if (timer) clearTimeout(timer)
    timer = null
    waiting.clear()
    running.clear()
  }

  /** Where the session stands after this call: `pre` while any of its calls runs. */
  const phaseAfter = (token: string, phase: ToolPhase, call: string | undefined): ToolPhase => {
    if (call === undefined) return phase
    const open = running.get(token) ?? new Set<string>()
    if (phase === 'pre') open.add(call)
    else open.delete(call)
    if (open.size) running.set(token, open)
    else running.delete(token)
    return open.size ? 'pre' : 'post'
  }

  return {
    note(token, phase, call) {
      if (off) return
      waiting.set(token, { token, at: now(), phase: phaseAfter(token, phase, call) })
      plan()
    },
    ended(token) {
      running.delete(token)
      waiting.delete(token)
      sent.delete(token)
    },
    stop,
  }
}
