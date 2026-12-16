import type { Manifest } from '../index.js'
import type { Answer, Reply } from './doors.js'

/**
 * 2.62.0. A module's MCP door tells a connected agent that its tools changed: MCP's
 * `notifications/tools/list_changed`, on the door's listening stream (Streamable HTTP: a `GET` of the
 * door with `accept: text/event-stream`). The doors serve it for every module, from the tools its own
 * `/mcp` answer lists: nothing in a module changes. Design notes: docs/module-plumbing.md, "When a
 * door's tools change".
 *
 * A module's tools change when it is updated, and an update restarts it, so the stream a session held
 * is gone by then. What carries the news across is the event id: each event's id starts with a mark
 * of the tool list it was sent under (`toolsMark`). An agent that reconnects says the last id it had
 * (`last-event-id`), and a process whose tools have another mark tells it at once. A process whose
 * tools change while it runs calls `toolsChanged()`, and every open stream whose mark moved is told.
 *
 * The door's `initialize` answer is given `capabilities.tools.listChanged: true`, which is what an
 * agent reads to listen. Best effort: an agent that gave up reconnecting before the new process was
 * up keeps its old list until its conversation restarts, which the notes say (`CHANGED_TOOLS_LINE`).
 */

/** The notification, as MCP spells it. */
export const TOOLS_LIST_CHANGED = 'notifications/tools/list_changed'

/** The most listening streams one process holds open; past it a `GET` is answered 405, as before. */
export const MAX_TOOL_STREAMS = 64

/** How soon an agent is asked to reconnect after the stream drops (the SSE `retry` field), in ms. */
export const TOOLS_RETRY_MS = 1000

/**
 * 2.186.0. The host's watch of a door's tools: a listening `GET` of the MCP door that carries this header (`1`), and,
 * like every MCP call, the launch secret. It is told every `toolsChanged()` call, whether or not any mark moved
 * (`TOOLS_WATCH_EVENT`), and nothing else. A host that serves agents' listening streams itself, holding none at the
 * module, opens one of these per module process, asks each of its agents' queries for its mark again when told, and
 * tells the streams whose mark moved. Without it, a module that changes its tools while it runs would tell no one.
 */
export const TOOLS_WATCH_HEADER = 'x-kehikot-tools-watch'

/** The event a watch is told: `event: <this>` and an empty object as its data. */
export const TOOLS_WATCH_EVENT = 'tools-changed'

/** The most watches one process holds open; past it the `GET` is answered 405. One host needs one. */
export const MAX_TOOLS_WATCHES = 8

const HUB = Symbol.for('kehikot-module-protocol.tools-changed')

interface Hub {
  streams: Set<() => void>
  /** The host's watches (2.186.0), each told every call. */
  watches: Set<() => void>
  /** Per process: an event id is unique across processes and restarts. */
  nonce: string
  next: number
}

function hub(): Hub {
  const holder = globalThis as unknown as Record<symbol, Hub | undefined>
  let one = holder[HUB]
  if (!one) {
    one = { streams: new Set(), watches: new Set(), nonce: Math.random().toString(36).slice(2, 10), next: 0 }
    holder[HUB] = one
  }
  /* A hub an older copy of this package made in the same process has no watches yet. */
  one.watches ??= new Set()
  return one
}

/** Tell every open listening stream to look at the tools again; one whose list changed is told so. */
export function toolsChanged(): void {
  const state = hub()
  for (const look of [...state.streams]) look()
  for (const tell of [...state.watches]) tell()
}

/** Whether a listening `GET` is the host's watch (`TOOLS_WATCH_HEADER`), not an agent's stream. */
export function wantsToolsWatch(header: string | null | undefined): boolean {
  return typeof header === 'string' && header.trim() === '1'
}

/**
 * The host's watch, before it is opened: its first frame, and how to keep it; `null` past `MAX_TOOLS_WATCHES` (the door
 * then answers 405). It asks the module for nothing: what moved is for the host to ask, per query.
 */
export function toolsWatch(): { first: string; keep(write: (text: string) => void): () => void } | null {
  const state = hub()
  if (state.watches.size >= MAX_TOOLS_WATCHES) return null
  return {
    first: `retry: ${TOOLS_RETRY_MS}\n: ${TOOLS_WATCH_EVENT} watch\n\n`,
    keep(write) {
      const tell = () => write(`event: ${TOOLS_WATCH_EVENT}\ndata: {}\n\n`)
      state.watches.add(tell)
      return () => state.watches.delete(tell)
    },
  }
}

/**
 * A short fingerprint of a tool list (FNV-1a over each tool's name, description and input schema,
 * by name), or null for something that is not one.
 */
export function toolsMark(tools: unknown): string | null {
  if (!Array.isArray(tools)) return null
  const text = JSON.stringify(
    tools
      .filter((one): one is Record<string, unknown> => !!one && typeof one === 'object' && typeof (one as { name?: unknown }).name === 'string')
      .map((one) => [one.name, one.description ?? null, one.inputSchema ?? null])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
  )
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/** The mark an event id was sent under: `<mark>.<nonce>.<n>` → `<mark>`; null for any other id. */
export function markOfEventId(id: string | null | undefined): string | null {
  if (typeof id !== 'string') return null
  const mark = id.split('.', 1)[0] ?? ''
  return /^[0-9a-f]{8}$/.test(mark) ? mark : null
}

/** The path of the module's MCP door on its own origin, when it has one over HTTP. */
export function mcpPathOf(manifest: Pick<Manifest, 'mcp'>): string | null {
  const mcp = manifest.mcp as { url?: unknown; transport?: unknown } | undefined
  if (!mcp || typeof mcp.url !== 'string' || mcp.transport === 'sse') return null
  try {
    return new URL(mcp.url, 'http://127.0.0.1').pathname
  } catch {
    return null
  }
}

/** Whether a request is an agent opening the door's listening stream. */
export function wantsToolStream(method: string, path: string, mcpPath: string | null, accept: string | null | undefined): boolean {
  return mcpPath !== null && method === 'GET' && path === mcpPath && typeof accept === 'string' && accept.includes('text/event-stream')
}

/** The tools the module's own door lists for this query, as a mark; null when it would not say. */
async function markNow(answer: Answer, path: string, query: URLSearchParams, ticket: string | null): Promise<string | null> {
  try {
    const reply = await answer('POST', path, query, { jsonrpc: '2.0', id: 'kehikot-tools-mark', method: 'tools/list', params: {} }, ticket)
    const result = (reply?.body as { result?: { tools?: unknown } } | null | undefined)?.result
    return reply && reply.status < 300 ? toolsMark(result?.tools) : null
  } catch {
    return null
  }
}

/**
 * One listening stream, before it is opened: its first frames, and how to keep it. `null` when the
 * stream is not to be opened (the door lists no tools, or too many streams are open) — the door then
 * answers 405, which an agent reads as "this server sends nothing on its own".
 */
export async function toolStream(options: {
  answer: Answer
  path: string
  query: URLSearchParams
  ticket: string | null
  lastEventId: string | null
}): Promise<{ first: string; keep(write: (text: string) => void): () => void } | null> {
  const state = hub()
  if (state.streams.size >= MAX_TOOL_STREAMS) return null
  let mark = await markNow(options.answer, options.path, options.query, options.ticket)
  if (mark === null) return null
  const id = (at: string) => `${at}.${state.nonce}.${state.next++}`
  const told = markOfEventId(options.lastEventId)
  /* The priming event (an id and no data), so an agent that loses the stream reconnects saying it. */
  let first = `retry: ${TOOLS_RETRY_MS}\nid: ${id(mark)}\ndata:\n\n`
  if (told !== null && told !== mark) first += changedFrame(id(mark))
  return {
    first,
    keep(write) {
      const look = () => {
        void markNow(options.answer, options.path, options.query, options.ticket).then((now) => {
          if (now === null || now === mark) return
          mark = now
          write(changedFrame(id(now)))
        })
      }
      state.streams.add(look)
      return () => state.streams.delete(look)
    },
  }
}

const changedFrame = (id: string): string => `id: ${id}\ndata: ${JSON.stringify({ jsonrpc: '2.0', method: TOOLS_LIST_CHANGED })}\n\n`

/**
 * The door's answer to `initialize`, saying it tells of tool changes (`capabilities.tools.listChanged`).
 * Any other answer, or one without a tools capability, as it was.
 */
export function sayingListChanged(body: Record<string, unknown> | null, reply: Reply): Reply {
  if (body?.method !== 'initialize') return reply
  const answer = reply.body as { result?: { capabilities?: { tools?: unknown } } } | null | undefined
  const capabilities = answer?.result?.capabilities
  if (!capabilities || typeof capabilities !== 'object' || !capabilities.tools || typeof capabilities.tools !== 'object') return reply
  return {
    ...reply,
    body: { ...answer, result: { ...answer.result, capabilities: { ...capabilities, tools: { ...(capabilities.tools as object), listChanged: true } } } },
  }
}
