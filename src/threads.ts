import { LIMITS } from './limits.js'
import type { AgentMessage } from './agent-messages.js'

/**
 * 2.121.0. Threads between conversations, DERIVED from the messages a host already keeps (`agentMessageSchema`):
 * nothing new is stored. A question and the answers to it stay together, so a host can show "Login asks Docs:
 * …, 2 replies, open". Pure. Design notes: docs/space-links.md.
 *
 * - A message with `kind: 'question'` and no `replyTo` opens a thread.
 * - A message joins a thread through its `replyTo` chain, back to the question that opened it; or, with no
 *   `replyTo`, through the same `thread` name between the same two conversations.
 * - `a` is the conversation that asked; `b` the one it asked (the question's `to.session`), else the first one
 *   that answered. `open`: the thread's last message is a question nobody answered after it.
 */

/** One side of a thread: a conversation by its module and its own id (null: the person, writing through a module). */
export interface ThreadSide {
  module: string
  session: string | null
}

/** One thread: the question that opened it (`root`, its message id), its two sides, how many messages came after it, and whether it waits. */
export interface Thread {
  root: number
  a: ThreadSide
  b: ThreadSide | null
  /** The ids of the messages after the root, in order. */
  replies: number[]
  open: boolean
  /** When its last message was sent (ISO). */
  at: string
}

/** What `threadsOf` reads of a message: enough of `AgentMessage`. */
export type ThreadMessage = Pick<AgentMessage, 'id' | 'at' | 'kind' | 'replyTo' | 'thread'> & {
  from: Pick<AgentMessage['from'], 'module' | 'session'>
  to: { session?: { module: string; session: string } | undefined } & Record<string, unknown>
}

const sideKey = (side: ThreadSide | null | undefined): string => (side ? `${side.module}\u0000${side.session ?? ''}` : '')
const sideOf = (from: ThreadMessage['from']): ThreadSide => ({ module: from.module, session: from.session })
const toSide = (to: ThreadMessage['to']): ThreadSide | null => (to.session ? { module: to.session.module, session: to.session.session } : null)

/**
 * The threads among `messages`, the newest first (by the last message), at most `LIMITS.THREADS`. Messages may
 * come in any order; they are read by id. A reply whose question is not among them joins nothing. Pure.
 */
export function threadsOf(messages: readonly ThreadMessage[]): Thread[] {
  const byId = new Map<number, ThreadMessage>()
  for (const one of messages) byId.set(one.id, one)
  const ordered = [...byId.values()].sort((x, y) => x.id - y.id)
  const threads = new Map<number, Thread & { name: string | null; last: ThreadMessage }>()
  const rootOf = new Map<number, number>()
  for (const message of ordered) {
    const from = sideOf(message.from)
    if (message.kind === 'question' && message.replyTo === null) {
      threads.set(message.id, { root: message.id, a: from, b: toSide(message.to), replies: [], open: true, at: message.at, name: message.thread, last: message })
      rootOf.set(message.id, message.id)
      continue
    }
    let root: number | undefined
    if (message.replyTo !== null) root = rootOf.get(message.replyTo)
    else if (message.thread) {
      const to = toSide(message.to)
      const pair = new Set([sideKey(from), sideKey(to)])
      for (const one of [...threads.values()].reverse()) {
        if (one.name !== message.thread) continue
        /* Between the same two: both sides when the thread knows them, else one of them is the side that asked. */
        const same = one.b ? to !== null && pair.size === 2 && pair.has(sideKey(one.a)) && pair.has(sideKey(one.b)) : pair.has(sideKey(one.a))
        if (same) {
          root = one.root
          break
        }
      }
    }
    if (root === undefined) continue
    const thread = threads.get(root)!
    rootOf.set(message.id, root)
    if (!thread.b) thread.b = sideKey(from) !== sideKey(thread.a) ? from : toSide(message.to)
    thread.replies.push(message.id)
    thread.last = message
    thread.at = message.at
  }
  for (const thread of threads.values()) thread.open = thread.last.kind === 'question'
  return [...threads.values()]
    .sort((x, y) => (x.last.id === y.last.id ? 0 : y.last.id - x.last.id))
    .slice(0, LIMITS.THREADS)
    .map(({ root, a, b, replies, open, at }) => ({ root, a, b, replies, open, at }))
}
