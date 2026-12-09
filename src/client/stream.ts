import { probeServer, ticket } from './ask.js'
import { rooted, withQuery, type Query } from './query.js'
import { StreamSource } from './source.js'
import { TICKET_HEADER } from '../page.js'

/**
 * A page following its own server's events. A stream gives up for good when the answer is not a
 * stream; this reconnects then too, and says `detached` in the meantime. Read with `fetch`
 * (`StreamSource`, 2.152.0) so it carries the page's ticket, as `ask` does: a module's frame is
 * cross-site to the host page, and its reads cannot count on a cookie there.
 */
export type Attachment = 'connecting' | 'attached' | 'detached'

export interface FollowOptions {
  /** Appended to the path as a query string. A list repeats its key. */
  query?: Query
  /**
   * The named events to hear as well (`event: line`). Each is handed over like an unnamed one,
   * with its name second. Names not listed are not heard: that is `EventSource`'s rule.
   */
  events?: readonly string[]
  /** Told every change: `connecting`, then `attached`, and `detached` whenever the stream is not open. */
  onAttachment?: (attachment: Attachment) => void
  /**
   * Ask the server whether it is there each time the stream drops (`probeServer`), so a page that
   * asks nothing on a timer learns its server has stopped, or is another process: a stream
   * cannot tell a refusal from silence. `true` asks `/healthz`; a string is the door to ask.
   */
  probe?: boolean | string
  /** The first pause before reconnecting, doubled up to `maxRetryMs`. Default 1000. */
  retryMs?: number
  /** Default 15000. */
  maxRetryMs?: number
  /** For tests: a stream shaped like `EventSource`. Default: `StreamSource`, which carries the ticket. */
  EventSource?: typeof EventSource
  /** For tests: the `fetch` the default stream reads with. Default: the page's own. */
  fetch?: typeof fetch
}

/** What `follow` uses of a stream: the part `EventSource` and `StreamSource` share. */
interface Live {
  readyState: number
  onopen: ((event: never) => void) | null
  onmessage: ((message: { data: unknown }) => void) | null
  onerror: ((event: never) => void) | null
  addEventListener(name: string, listener: (message: { data: unknown }) => void): void
  close(): void
}

/** The ticket, when this page has one, as `ask` sends it: asked at every (re)connection. */
const ticketed = (): Record<string, string> => {
  const carried = ticket()
  return carried ? { [TICKET_HEADER]: carried } : {}
}

/**
 * Follow a server-sent-event door. Each event's data is parsed as JSON and
 * handed over; one that is not JSON is dropped. Unnamed events are heard, and
 * the named ones listed in `events`. Returns the function that stops following.
 */
export function follow<T = unknown>(
  path: string,
  onEvent: (event: T, name?: string) => void,
  options: FollowOptions = {},
): () => void {
  const reader = options.fetch ?? (typeof fetch === 'undefined' ? null : fetch)
  const Given = options.EventSource
  const make: ((url: string) => Live) | null = Given
    ? (url) => new Given(url) as unknown as Live
    : reader
      ? (url) => new StreamSource(url, { headers: ticketed, fetch: reader }) as unknown as Live
      : null
  const say = (attachment: Attachment) => options.onAttachment?.(attachment)
  if (!make) {
    say('detached')
    return () => {}
  }

  const url = withQuery(rooted(path), options.query)

  const first = options.retryMs ?? 1000
  const most = options.maxRetryMs ?? 15_000
  let pause = first
  let source: Live | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let stopped = false

  const open = () => {
    if (stopped) return
    say('connecting')
    const live = make(url)
    source = live
    live.onopen = () => {
      pause = first
      say('attached')
    }
    const hear = (data: unknown, name?: string) => {
      try {
        const event = JSON.parse(String(data)) as T
        if (name === undefined) onEvent(event)
        else onEvent(event, name)
      } catch {
        /* Not JSON, so not ours. */
      }
    }
    live.onmessage = (message) => hear(message.data)
    for (const name of options.events ?? []) {
      live.addEventListener(name, (message) => {
        if (!stopped) hear(message.data, name)
      })
    }
    live.onerror = () => {
      if (stopped) return
      say('detached')
      if (options.probe) void probeServer(options.probe === true ? undefined : options.probe)
      /* Still CONNECTING means the stream is retrying by itself. CLOSED means it gave up. */
      if (live.readyState !== 2) return
      live.close()
      timer = setTimeout(open, pause)
      pause = Math.min(pause * 2, most)
    }
  }
  open()

  return () => {
    stopped = true
    if (timer !== null) clearTimeout(timer)
    source?.close()
  }
}
