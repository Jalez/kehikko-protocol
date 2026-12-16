import { BUILD_HEADER, START_HEADER, WELL_KNOWN, buildStamp, type Build, type Manifest } from '../index.js'
import { ORIGINS_ELEMENT, TICKET_HEADER } from '../page.js'
import { readJsonBody, readJsonRequest, type BodySource } from './body.js'
import { ELSEWHERE_REFUSAL, admits, asker, headerOf as headerIn, type HeaderSource } from './gate.js'
import { frameAncestors, frameOrigins } from './origins.js'
import { fillPage, pageDocument, ticketIn, withholdTicket, type PageOptions } from './page.js'
import { FRAME_PARAM, SECRET_REFUSAL, SESSION_REFUSAL, frameCodes, launchSecret, launched, requireSecret, sessionCookie } from './secret.js'
import { sameTicket, ticketOf } from './ticket.js'
import { serverPassReply } from './ask.js'
import { SERVER_PASS_PATH } from '../server-ask.js'
import { eventFrame } from './events.js'
import { TOOLS_WATCH_HEADER, mcpPathOf, sayingListChanged, toolStream, toolsWatch, wantsToolStream, wantsToolsWatch } from './tools-changed.js'

/**
 * Every door a module answers on, served by the process that serves its page: a module is ONE
 * ORIGIN. What stays the module's is `answer`, a pure function from a request to a status and a
 * body. `/app` is claimed here before Vite's resolver sees it. See docs/module-plumbing.md.
 *
 * Every door answers its own page and a program on this machine, and refuses a page on another
 * origin with 403 before `answer` is asked (`gate.ts`); a body has to say it is JSON (`body.ts`).
 *
 * Started with a launch secret (2.148.0, `secret.ts`), the doors also hold every MCP call and every
 * write to the launch: it carries the secret as its bearer token, or this process's own ticket (the
 * page). Every other read carries the secret, the person's session cookie or that ticket (2.152.0), but
 * for the manifest and a GET of `/healthz`. And `/app` prints the ticket only into a page asked for with the secret or the
 * session cookie, or opened with a frame code the host made for this module (2.151.0, `frameCodes`),
 * which also sets the session cookie on this module's origin. Started without one, nothing of that is asked.
 */

export interface Reply {
  status: number
  /** Sent as JSON. `null` is "answer with no body", which is what a notification gets. */
  body: unknown
  /**
   * Extra response headers. An empty value takes a header the doors would otherwise send off the
   * answer: `'cache-control': ''` is "send no `cache-control`", for bytes a browser may keep.
   */
  headers?: Record<string, string>
  /** Sent as it is, with this content type, instead of `body` as JSON: a PDF, plain text. */
  raw?: { bytes: Uint8Array | string; type: string }
}

/** `null` is "not ours": the request goes on to whatever is behind this (Vite). */
export type Answer = (
  method: string,
  path: string,
  query: URLSearchParams,
  body: Record<string, unknown> | null,
  ticket: string | null,
) => Reply | null | Promise<Reply | null>

/**
 * The server-sent-event doors, asked before `answer`. `emit` is handed each
 * event as it happens. The answer is a refusal to send instead of opening the
 * stream, the function to call when the reader goes away, or `null` for "not a
 * stream door".
 */
export type Stream = (
  method: string,
  path: string,
  query: URLSearchParams,
  emit: (event: unknown, name?: string) => void,
  ticket: string | null,
) => { reply: Reply } | { close: () => void } | null

export interface DoorsOptions {
  /** Served at `WELL_KNOWN`. */
  manifest: Manifest
  answer: Answer
  stream?: Stream
  /**
   * This process's build (`establishBuild`). Given, it is added to the manifest, to the health
   * check's answer, to the page, and — as a stamp — to a header on every answer.
   */
  build?: Build
  /**
   * The page: what `pageDocument` takes (with this process's `ticket` in it),
   * or a function for a module that builds its own document.
   */
  page: PageOptions | (() => string)
  /** Paths that serve the page besides `/app`, `/app/` and `/`. */
  pages?: readonly string[]
  /**
   * Origins that may frame the page besides the ones the environment names (`frameOrigins`): a
   * development harness on a port of its own. Added to the page's `frame-ancestors`.
   */
  ancestors?: readonly string[]
  /**
   * `true` lets a page on any origin read the health check: `/healthz` answers with
   * `access-control-allow-origin: *` and exposes the build header, and a GET of it is answered
   * wherever it came from. For a module framed WITHOUT `allow-same-origin` (its manifest declares
   * no storage), whose page is on an opaque origin and could not otherwise `probeServer()`. Off by
   * default: no other door is opened by it.
   */
  openHealth?: boolean
  /**
   * Which paths go to `answer` and `stream`. Default: `/healthz`, `/mcp`, and
   * anything under `/api/`. Everything else is left to Vite unread.
   */
  ours?: (path: string) => boolean
  /** Default `MAX_BODY_BYTES`. */
  maxBodyBytes?: number
  /** How often an open stream is sent a comment so nothing in between closes it. Default 25000. */
  beatMs?: number
  /**
   * The launch secret this process was started with (2.148.0). Default `launchSecret()`, read once
   * from `KEHIKOT_LAUNCH_SECRET`; `null` holds nothing to it (a host that mints none). For tests.
   */
  secret?: string | null
}

/** The part of node's `IncomingMessage` the doors read. */
export interface DoorRequest extends BodySource {
  url?: string
  originalUrl?: string
  headers: Record<string, string | string[] | undefined>
  /** Asked not to hold small writes back when a stream opens on it, so an event leaves when it is emitted. */
  socket?: { setNoDelay?(on?: boolean): unknown } | null
  on(event: 'data', listener: (chunk: Uint8Array) => void): unknown
  on(event: 'end' | 'close', listener: () => void): unknown
  on(event: 'error', listener: (error: Error) => void): unknown
}

/** The part of node's `ServerResponse` the doors write. */
export interface DoorResponse {
  statusCode: number
  setHeader(name: string, value: string): unknown
  write(chunk: string): unknown
  end(chunk?: string | Uint8Array): unknown
  flushHeaders?(): unknown
}

export type DoorHandler = (request: DoorRequest, response: DoorResponse, next: (error?: unknown) => void) => void

export const PAGE_PATHS: readonly string[] = ['/app', '/app/', '/']

const oursByDefault = (path: string) => path === '/healthz' || path === '/mcp' || path.startsWith('/api/')

/** The path of a manifest's MCP door, of either transport; `/mcp` when it names none. */
function doorPathOf(manifest: Manifest): string {
  const url = (manifest.mcp as { url?: unknown } | undefined)?.url
  if (typeof url !== 'string') return '/mcp'
  try {
    return new URL(url, 'http://127.0.0.1').pathname
  } catch {
    return '/mcp'
  }
}

/** A method that reads and changes nothing. */
const reads = (method: string) => method === 'GET' || method === 'HEAD' || method === 'OPTIONS'

/** What both forms of the doors work out once, from the options. */
function standing(options: DoorsOptions) {
  const build = options.build
  const pages = new Set([...PAGE_PATHS, ...(options.pages ?? [])])
  const ours = options.ours ?? oursByDefault
  const open = options.openHealth === true
  /* Read per request, like `frame-ancestors`: the page is told the same list its header carries. */
  const origins = () => frameOrigins(process.env, options.ancestors)
  const page = options.page
  const secret = options.secret === undefined ? launchSecret() : options.secret
  /* The frame codes this module admits (2.151.0): single-use, held in memory until they expire. */
  const codes = secret === null ? null : frameCodes(secret, options.manifest.id)
  /* This process's ticket, which its own page carries on a write: read once, it is per process. */
  let ticket: string | null | undefined
  const minted = (): string | null => {
    if (ticket === undefined) ticket = typeof page === 'function' ? ticketIn(page()) : typeof page.ticket === 'string' && page.ticket ? page.ticket : null
    return ticket
  }
  /* The MCP door, whatever its transport: every call to it carries the launch. */
  const mcp = doorPathOf(options.manifest)
  return {
    pages,
    ours,
    build,
    manifest: build ? { ...options.manifest, build } : options.manifest,
    stamp: build ? buildStamp(build) : null,
    /* What every answer says about the process: its build stamp, and its start token (2.60.0). */
    marks: marksOf(build),
    /* A module's own document is told who may frame it too, unless it already says. */
    document:
      typeof page === 'function'
        ? () => {
            const built = page()
            return built.includes(`<script id="${ORIGINS_ELEMENT}"`) ? built : fillPage(built, { origins: origins() })
          }
        : () => pageDocument({ build, origins: origins(), ...page }),
    /**
     * The refusal for a request this server's doors do not answer, or `null`. Asked of every path
     * that is the doors' own, before anything is read or routed; what is left to Vite is not asked.
     */
    refusal: (method: string, path: string, headers: HeaderSource, host: string | null): Reply | null => {
      const document = pages.has(path)
      if (!document && path !== WELL_KNOWN && path !== SERVER_PASS_PATH && !ours(path)) return null
      if (open && path === '/healthz' && (method === 'GET' || method === 'HEAD')) return null
      const who = asker(headers, host)
      if (!admits(who, document)) return { status: 403, body: { ok: false, error: ELSEWHERE_REFUSAL } }
      /* The launch (2.148.0). Not held to it, each for a reason:
         - the page itself: it is served to whoever asks, but without its ticket (`shown`);
         - the manifest: shapes only, what a host and a starting process read to learn a module is there,
           before any session exists;
         - a GET of `/healthz`: says only that the process is up and which build, which a starting process
           and a page on an opaque origin (`openHealth`) ask with nothing to carry.
         Every other read carries the secret, the person's session cookie, or this process's ticket (2.152.0:
         a frame on its own name is cross-site to the host page, and a browser that blocks third-party
         cookies never sends the cookie the frame code set, so the page's ticket is what its reads carry);
         an MCP call and any write carry the secret, or are the page's own, with this process's ticket. */
      if (secret === null || document || path === WELL_KNOWN || (path === '/healthz' && reads(method))) return null
      const own = minted()
      if (own !== null && sameTicket(headerIn(headers, TICKET_HEADER), own)) return null
      if (path !== mcp && reads(method) && launched(headers, secret, true)) return null
      return requireSecret(headers, secret, who === 'page' ? SESSION_REFUSAL : SECRET_REFUSAL)
    },
    /**
     * The page as sent to this request: without its ticket unless the request carried the launch, or
     * was opened with a frame code the host made for this module (2.151.0). A frame code admitted also
     * sets the session cookie on this module's own origin, so what the page asks next carries it.
     */
    shown: (html: string, headers: HeaderSource, query: URLSearchParams): { html: string; headers: Record<string, string> } => {
      if (launched(headers, secret, true)) return { html, headers: {} }
      if (codes?.admit(query.get(FRAME_PARAM))) return { html, headers: { 'set-cookie': sessionCookie(secret!) } }
      return { html: withholdTicket(html), headers: {} }
    },
    /* Worked out per request: who may frame the page is read from the environment as it is then. */
    pageHeaders: (): Record<string, string> => ({
      ...(build?.start ? { [START_HEADER]: build.start } : {}),
      'content-type': 'text/html; charset=utf-8',
      /* Never cached: the ticket is per process. */
      'cache-control': 'no-store',
      'content-security-policy': frameAncestors(process.env, options.ancestors),
    }),
    open,
    /** The MCP door's path, whose listening stream the doors serve (2.62.0, `tools-changed.ts`); null for none. */
    mcpPath: mcpPathOf(options.manifest),
  }
}

/** The headers every answer carries about the process: `BUILD_HEADER`, and `START_HEADER` when it was handed a start token (2.60.0). */
function marksOf(build: Build | undefined): Record<string, string> {
  if (!build) return {}
  return { [BUILD_HEADER]: buildStamp(build), ...(build.start ? { [START_HEADER]: build.start } : {}) }
}

/** The one value of a header, from node's headers. */
const headerOf = (headers: Record<string, string | string[] | undefined>, name: string): string | null => {
  const value = headers[name]
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null)
}

const NO_TOOL_STREAM: Reply = { status: 405, body: { ok: false, error: 'This door sends nothing on its own just now; POST to it.' } }

/**
 * A reply as headers and a payload. Nothing the doors send may be cached — an answer is this
 * process's, now — unless the reply names a `cache-control` of its own, or an empty one for none.
 */
function wire(reply: Reply, marks: Record<string, string>): { headers: Record<string, string>; payload: string | Uint8Array | null } {
  const headers: Record<string, string> = { 'cache-control': 'no-store', ...marks }
  for (const [name, value] of Object.entries(reply.headers ?? {})) {
    /* An empty value is "do not send this one": the only way to answer with no `cache-control`. */
    if (value === '') delete headers[name.toLowerCase()]
    else headers[name.toLowerCase()] = value
  }
  if (reply.raw) return { headers: { ...headers, 'content-type': reply.raw.type }, payload: reply.raw.bytes }
  if (reply.body === null || reply.body === undefined) return { headers, payload: null }
  return { headers: { ...headers, 'content-type': 'application/json; charset=utf-8' }, payload: JSON.stringify(reply.body, null, 2) }
}

const STREAM_HEADERS: Record<string, string> = {
  'content-type': 'text/event-stream; charset=utf-8',
  'cache-control': 'no-store',
  connection: 'keep-alive',
  'x-accel-buffering': 'no',
}

const frame = eventFrame

/** What lets a page on another origin — an opaque one — read the health check, and the build on it. */
const OPEN_HEALTH: Record<string, string> = { 'access-control-allow-origin': '*', 'access-control-expose-headers': `${BUILD_HEADER}, ${START_HEADER}` }

/**
 * The health check says which build is answering, without each module spelling it; and, for a
 * module that asked (`openHealth`), that any page may read it. A header the reply names wins.
 */
function healthy(reply: Reply, path: string, build: Build | undefined, open: boolean): Reply {
  if (path !== '/healthz') return reply
  const body = reply.body
  const said = build && body && typeof body === 'object' && !Array.isArray(body) ? { ...reply, body: { ...(body as Record<string, unknown>), build } } : reply
  return open ? { ...said, headers: { ...OPEN_HEALTH, ...said.headers } } : said
}

/**
 * The doors as a plain node handler — `(request, response, next)` — for a
 * module that is not served by Vite, and for tests. `transform` is where Vite's
 * `transformIndexHtml` goes; without one the document is sent as built.
 */
export function doorsHandler(
  options: DoorsOptions,
  transform?: (html: string, url: string, originalUrl?: string) => Promise<string>,
): DoorHandler {
  const { pages, ours, build, manifest, marks, document, pageHeaders, refusal, shown, open, mcpPath } = standing(options)

  return (request, response, next) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')
    const path = url.pathname
    const method = (request.method ?? 'GET').toUpperCase()

    const send = (reply: Reply) => {
      const { headers, payload } = wire(reply, marks)
      response.statusCode = reply.status
      for (const [name, value] of Object.entries(headers)) response.setHeader(name, value)
      if (payload === null) response.end()
      else response.end(payload)
    }

    const refused = refusal(method, path, request.headers, null)
    if (refused) return send(refused)

    if (path === WELL_KNOWN) return send({ status: 200, body: manifest })

    /* The host asking whether this process minted a pass for a question its server asked (2.19.0). */
    const passed = serverPassReply(method, path, url.searchParams)
    if (passed) return send(passed)

    if (pages.has(path)) {
      const built = shown(document(), request.headers, url.searchParams)
      void (transform ? transform(built.html, request.url ?? '/app', request.originalUrl) : Promise.resolve(built.html))
        .then((html) => {
          response.statusCode = 200
          for (const [name, value] of Object.entries({ ...pageHeaders(), ...built.headers })) response.setHeader(name, value)
          response.end(html)
        })
        .catch(next)
      return
    }

    if (!ours(path)) return next()
    const ticket = ticketOf(request.headers)

    if (options.stream) {
      const early: [unknown, string | undefined][] = []
      let opened = false
      const event = (data: unknown, name?: string) => response.write(frame(data, name))
      /* An event emitted while the door is still deciding is held until the stream is open. */
      const live = options.stream(
        method,
        path,
        url.searchParams,
        (data, name) => (opened ? event(data, name) : early.push([data, name])),
        ticket,
      )
      if (live && 'reply' in live) return send(live.reply)
      if (live) {
        response.statusCode = 200
        for (const [name, value] of Object.entries(STREAM_HEADERS)) response.setHeader(name, value)
        for (const [name, value] of Object.entries(marks)) response.setHeader(name, value)
        /* An event is a few bytes; held back for more, a live line arrives a beat late. */
        try {
          request.socket?.setNoDelay?.(true)
        } catch {
          /* A socket that is already gone. The close below says so. */
        }
        response.flushHeaders?.()
        response.write(': open\n\n')
        opened = true
        for (const [data, name] of early.splice(0)) event(data, name)
        const beat = setInterval(() => response.write(': beat\n\n'), options.beatMs ?? 25_000)
        /* Once, whichever of the two a reader that went away is reported as: node fires both on some failures. */
        let gone = false
        const leave = () => {
          if (gone) return
          gone = true
          clearInterval(beat)
          live.close()
        }
        request.on('close', leave)
        request.on('error', leave)
        return
      }
    }

    /* The MCP door's listening stream: where an agent hears that the door's tools changed (2.62.0). */
    if (wantsToolStream(method, path, mcpPath, headerOf(request.headers, 'accept'))) {
      void (wantsToolsWatch(headerOf(request.headers, TOOLS_WATCH_HEADER))
        ? Promise.resolve(toolsWatch())
        : toolStream({ answer: options.answer, path, query: url.searchParams, ticket, lastEventId: headerOf(request.headers, 'last-event-id') }))
        .then((stream) => {
          if (!stream) return send(NO_TOOL_STREAM)
          response.statusCode = 200
          for (const [name, value] of Object.entries(STREAM_HEADERS)) response.setHeader(name, value)
          for (const [name, value] of Object.entries(marks)) response.setHeader(name, value)
          try {
            request.socket?.setNoDelay?.(true)
          } catch {
            /* A socket that is already gone. The close below says so. */
          }
          response.flushHeaders?.()
          response.write(stream.first)
          const stop = stream.keep((text) => response.write(text))
          const beat = setInterval(() => response.write(': beat\n\n'), options.beatMs ?? 25_000)
          let gone = false
          const leave = () => {
            if (gone) return
            gone = true
            clearInterval(beat)
            stop()
          }
          request.on('close', leave)
          request.on('error', leave)
        })
        .catch(next)
      return
    }

    /* Only these paths read a body. Vite has to keep seeing an unconsumed request for everything else. */
    void readJsonBody(request, { maxBytes: options.maxBodyBytes })
      .then(async (read) => {
        if (!read.ok) {
          return send({ status: read.status, body: { ok: false, error: read.error }, headers: { connection: 'close' } })
        }
        const reply = await options.answer(method, path, url.searchParams, read.body, ticket)
        if (!reply) return next()
        send(healthy(path === mcpPath ? sayingListChanged(read.body, reply) : reply, path, build, open))
      })
      .catch(next)
  }
}

/** The doors for a server that speaks `Request` and `Response`. `null` is "not ours". */
export type DoorFetch = (request: Request) => Promise<Response | null>

/**
 * The same doors as one function from a `Request` to a `Response`, for a server that is not node's
 * (`Bun.serve`, a test): `fetch: async (request) => (await doors(request)) ?? notFound()`. `null`
 * is what `next()` is in the other form — the module's own assets, or its 404. `transform` is as
 * in `doorsHandler`; a page built ahead of time is `page: () => fillPage(built, { ticket, build })`.
 */
export function doorsFetch(options: DoorsOptions, transform?: (html: string, url: string) => Promise<string>): DoorFetch {
  const { pages, ours, build, manifest, marks, document, pageHeaders, refusal, shown, open, mcpPath } = standing(options)

  const send = (reply: Reply): Response => {
    const { headers, payload } = wire(reply, marks)
    return new Response(payload as BodyInit | null, { status: reply.status, headers })
  }

  return async (request) => {
    const url = new URL(request.url)
    const path = url.pathname
    const method = request.method.toUpperCase()

    const refused = refusal(method, path, request.headers, url.host)
    if (refused) return send(refused)

    if (path === WELL_KNOWN) return send({ status: 200, body: manifest })

    /* The host asking whether this process minted a pass for a question its server asked (2.19.0). */
    const passed = serverPassReply(method, path, url.searchParams)
    if (passed) return send(passed)

    if (pages.has(path)) {
      const built = shown(document(), request.headers, url.searchParams)
      return new Response(transform ? await transform(built.html, `${path}${url.search}`) : built.html, {
        status: 200,
        headers: { ...pageHeaders(), ...built.headers },
      })
    }

    if (!ours(path)) return null
    const ticket = request.headers.get(TICKET_HEADER) || null

    if (options.stream) {
      const bytes = new TextEncoder()
      const early: string[] = []
      let pipe: ReadableStreamDefaultController<Uint8Array> | null = null
      const write = (text: string) => {
        try {
          pipe?.enqueue(bytes.encode(text))
        } catch {
          /* The reader has gone; `leave` is on its way. */
        }
      }
      const live = options.stream(method, path, url.searchParams, (data, name) => (pipe ? write(frame(data, name)) : early.push(frame(data, name))), ticket)
      if (live && 'reply' in live) return send(live.reply)
      if (live) {
        let beat: ReturnType<typeof setInterval> | null = null
        let gone = false
        const leave = () => {
          if (gone) return
          gone = true
          if (beat !== null) clearInterval(beat)
          live.close()
          try {
            pipe?.close()
          } catch {
            /* Already closed by the reader. */
          }
        }
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            pipe = controller
            write(': open\n\n')
            for (const text of early.splice(0)) write(text)
            beat = setInterval(() => write(': beat\n\n'), options.beatMs ?? 25_000)
            if (request.signal.aborted) leave()
            else request.signal.addEventListener('abort', leave)
          },
          cancel: leave,
        })
        return new Response(body, { status: 200, headers: { ...STREAM_HEADERS, ...marks } })
      }
    }

    /* The MCP door's listening stream: where an agent hears that the door's tools changed (2.62.0). */
    if (wantsToolStream(method, path, mcpPath, request.headers.get('accept'))) {
      const stream = wantsToolsWatch(request.headers.get(TOOLS_WATCH_HEADER))
        ? toolsWatch()
        : await toolStream({ answer: options.answer, path, query: url.searchParams, ticket, lastEventId: request.headers.get('last-event-id') })
      if (!stream) return send(NO_TOOL_STREAM)
      const bytes = new TextEncoder()
      let stop: (() => void) | null = null
      let beat: ReturnType<typeof setInterval> | null = null
      let pipe: ReadableStreamDefaultController<Uint8Array> | null = null
      let gone = false
      const write = (text: string) => {
        try {
          pipe?.enqueue(bytes.encode(text))
        } catch {
          /* The reader has gone; `leave` is on its way. */
        }
      }
      const leave = () => {
        if (gone) return
        gone = true
        if (beat !== null) clearInterval(beat)
        stop?.()
        try {
          pipe?.close()
        } catch {
          /* Already closed by the reader. */
        }
      }
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          pipe = controller
          write(stream.first)
          stop = stream.keep(write)
          beat = setInterval(() => write(': beat\n\n'), options.beatMs ?? 25_000)
          if (request.signal.aborted) leave()
          else request.signal.addEventListener('abort', leave)
        },
        cancel: leave,
      })
      return new Response(body, { status: 200, headers: { ...STREAM_HEADERS, ...marks } })
    }

    const read = await readJsonRequest(request, { maxBytes: options.maxBodyBytes })
    if (!read.ok) return send({ status: read.status, body: { ok: false, error: read.error }, headers: { connection: 'close' } })
    const reply = await options.answer(method, path, url.searchParams, read.body, ticket)
    return reply ? send(healthy(path === mcpPath ? sayingListChanged(read.body, reply) : reply, path, build, open)) : null
  }
}

/** The part of Vite's dev server the plugin touches. */
export interface DoorsServerLike {
  middlewares: { use(handler: DoorHandler): unknown }
  transformIndexHtml(url: string, html: string, originalUrl?: string): Promise<string>
}

export interface DoorsPlugin {
  name: string
  apply: 'serve'
  configureServer(server: DoorsServerLike): void
}

/**
 * The Vite plugin. It goes after `serves()`, which claims the port, and before
 * the framework's own plugins:
 *
 *     plugins: [serves({ id: ID, prefer: PREFERRED_PORT }), doors({ … }), react(), tailwindcss()]
 */
export function doors(options: DoorsOptions): DoorsPlugin {
  return {
    name: 'kehikot-module-doors',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(doorsHandler(options, (html, url, originalUrl) => server.transformIndexHtml(url, html, originalUrl)))
    },
  }
}
