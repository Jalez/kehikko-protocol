import { readFileSync, statSync } from 'node:fs'
import { join, normalize, sep } from 'node:path'

import { START_HEADER, WELL_KNOWN } from '../index.js'
import { beforeInfo, type Before } from '../serve/before.js'
import { launchSecret, launched } from '../serve/secret.js'
import { commitOf } from '../serve/build.js'
import { PAGE_PATHS, doorsFetch, type DoorsOptions } from '../serve/doors.js'
import { frameOrigins } from '../serve/origins.js'
import { fillPage } from '../serve/page.js'
import { anyPort, anyPortOrLeave, claimOrLeave, preferred, registerBound } from '../serve/plugin.js'
import { WORKER_LISTENING, inWorker, stopOnMessage, tellParent } from '../serve/worker.js'
import { bindRetrying } from './bind.js'
import { readStamp, readiness, type Readiness } from './stamp.js'

export {
  WORKER_LEAVING,
  WORKER_LISTENING,
  WORKER_STOP,
  WORKER_STOPPED,
  inWorker,
  type FromWorker,
  type LeavingStatus,
  type WorkerLeaving,
  type WorkerListening,
  type WorkerStop,
  type WorkerStopped,
} from '../serve/worker.js'
export { STAMP_FILE, readStamp, readiness, type Readiness } from './stamp.js'
export { beforeDoors, beforeHandler, beforeInfo, type Before, type BeforeInfo } from '../serve/before.js'

/**
 * A module served from its BUILT page (2.17.0): one Bun server, the same doors the dev server
 * mounts (`doorsFetch`, the adapter `doors()` is the other form of), the files of `dist/`, and a
 * WebSocket hook for a module that holds sockets. Bun-only. Design notes: docs/ready-built.md.
 *
 *     // serve.ts
 *     import { run } from 'kehikot-module-protocol/run'
 *     await run({ id: ID, prefer: PREFERRED_PORT, dir: import.meta.dirname, manifest: MANIFEST, answer, build: BUILD, ticket: TICKET })
 *
 * What it decides the way the dev server does, by the same functions: the port (`PORT`, else
 * `prefer`, then the drift rules of `claim`; `PORT=0` is any free port, 2.65.0), loopback only, and the registration of the port it
 * actually bound. What it adds: it serves a build only when the build's stamp is the commit this
 * process started at, and otherwise answers the page with a 503 that says why — a stale page is
 * never served with a 200.
 */

/** The part of Bun's `ServerWebSocket` a module's socket handlers are handed. */
export interface RunSocket<T = unknown> {
  readonly data: T
  /** 0 connecting, 1 open, 2 closing, 3 closed. */
  readonly readyState: number
  /** Bytes sent, -1 when queued behind backpressure, 0 when dropped. */
  send(data: string | Uint8Array, compress?: boolean): number
  close(code?: number, reason?: string): void
  terminate(): void
  getBufferedAmount(): number
}

/**
 * A module's WebSocket doors. A handshake on one of `paths` is upgraded only from this module's own
 * page: an `Origin` and a `Host` that name this server's own loopback address (`socketFence`). Every
 * other handshake is a bare 403 — the reason goes to `refused`, not to the caller.
 */
export interface RunSockets<T = unknown> {
  paths: readonly string[]
  /** What each socket carries, made from its handshake. */
  data?: (request: Request) => T
  open?(socket: RunSocket<T>): void
  message(socket: RunSocket<T>, message: string | Uint8Array): void
  close?(socket: RunSocket<T>, code: number, reason: string): void
  drain?(socket: RunSocket<T>): void
  refused?(why: string): void
  /**
   * A socket door the module fences ITSELF (2.150.0), for a client that is not its page and so sends
   * no `Origin` (a program speaking the DevTools protocol, say) or a path that carries a secret of
   * its own (`/cdp/<token>`). Asked for a WebSocket handshake on a path NOT in `paths`, after the
   * `Host` fence, before `before`: `null` is "not mine" and the request goes on; `{ refused }` is a
   * bare 403, the reason going to `refused`; `{ data }` upgrades with that data, and the handlers
   * above get the socket as they get any other (tell them apart by `data`).
   *
   * Never a looser `socketFence`: the module holds the handshake to a secret at least as strong
   * (a random token compared in constant time) and to its own loopback `Host`.
   */
  own?(request: Request, port: number): { data: T } | { refused: string } | null
  /** Bun's: how much one socket may queue before a send is dropped. Default Bun's (16 MiB). */
  backpressureLimit?: number
  /** Bun's: the largest message read. Default 1 MiB. */
  maxPayloadLength?: number
}

export interface RunOptions<T = unknown> extends Omit<DoorsOptions, 'page'> {
  /** The module's own id. */
  id: string
  /** The port to take when nothing else has it; `PORT` from the environment wins, as for `serves()`. */
  prefer: number
  /** The module's checkout: where `dist/` is, whose commit the stamp must name, and what is registered. */
  dir: string
  /** Default `<dir>/dist`. */
  dist?: string
  /** This process's write ticket, printed into the page. */
  ticket?: string | null
  /**
   * `true` answers a GET for an address that is not a door and not a file with the page, for a
   * module whose page routes by its address (a browser asking for `text/html` only). Default off:
   * an address that is nothing is a 404.
   */
  spa?: boolean
  sockets?: RunSockets<T>
  /** How far the port may drift, and how long a squatter gets to say who it is (`claim`). */
  span?: number
  timeoutMs?: number
  /**
   * Called once when the process is asked to stop (SIGINT, SIGTERM) or exits: end what it started.
   * In a Worker (2.177.0), when the supervisor posts `kehikot.stop` instead; awaited the same way.
   * A promise it returns is awaited on a signal (2.18.1), for at most `stopTimeoutMs`, before the
   * process exits: a browser told to close writes its cookies, one killed does not. On a plain exit
   * (`process.exit`, the event loop running dry) nothing can be awaited: it is called and not waited for.
   */
  onStop?: () => void | Promise<void>
  /**
   * How long a signal waits for `onStop` before the process exits anyway, in ms (2.18.1). Default
   * `STOP_TIMEOUT_MS`, 2500. Keep it under the host's 3 s quit grace, after which the process group is
   * killed whatever it is doing.
   */
  stopTimeoutMs?: number
  /** Bun's idle timeout in seconds. Default 0, none: an event stream or a long MCP call is not idle. */
  idleTimeout?: number
  /**
   * A door of the module's own, asked before the protocol's doors and the files of `dist/` (2.18.0):
   * a `Response` answers, `undefined` hands the request on. The same function a module mounts on
   * Vite with `beforeDoors` (`kehikot-module-protocol/serve`), so the two servers cannot drift.
   * Not asked for a socket handshake on one of `sockets.paths`, nor for a request whose `Host` is
   * refused (`hostFence`).
   */
  before?: Before
  /**
   * Let a page on another origin load the files of `dist/` (2.18.0). For a module framed WITHOUT
   * `allow-same-origin` — its manifest declares `storage: false` — whose page is on an opaque
   * origin: a module script is always fetched in CORS mode, and from an opaque origin it carries
   * `Origin: null`, so without a header saying otherwise not one script of the page runs. What Vite's
   * `server.cors` does in development.
   *
   * `true` answers `Origin: null` and the origins that may frame the page (`frameOrigins`: the
   * environment's `KEHIKOT_ORIGINS`, and `ancestors`); `origins` adds more. The answer echoes the
   * origin, with `Vary: Origin`, on the files of `dist/` and a preflight for one. The page and the
   * doors are not opened by it: their gate still refuses another origin (`openHealth` is the
   * health check's own opening).
   */
  cors?: boolean | { origins?: readonly string[] }
  /**
   * Names this server answers to besides the loopback ones (`hostFence`). Default none: as Vite's
   * `server.allowedHosts`, a request whose `Host` is another name is a 403, whatever it asks.
   */
  hosts?: readonly string[]
}

export interface Running {
  port: number
  origin: string
  /** Whether the build was servable when the server started, and why not. */
  ready: Readiness
  /** End what the module started (`onStop`, awaited for at most `stopTimeoutMs`) and stop serving. Once. */
  stop(): Promise<void>
}

/**
 * Is this WebSocket handshake from this module's own page? A browser always sends `Origin` on one
 * and a page cannot forge it, so none at all is not a page; `Host` is held to the same two names so
 * that a name resolving to 127.0.0.1 (DNS rebinding) is not here. But a program on this machine can
 * write any `Origin`, so with a launch secret in force (2.148.0) the handshake also carries the
 * session cookie the person's page was given, or the secret itself. Pure.
 */
export function socketFence(
  headers: { get(name: string): string | null },
  port: number,
  secret: string | null = launchSecret(),
): { ok: true } | { ok: false; why: string } {
  const allowed = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`])
  const origin = headers.get('origin')
  if (!origin) return { ok: false, why: 'That handshake carried no Origin. Every browser sends one, so this did not come from a page.' }
  if (!allowed.has(origin)) return { ok: false, why: `${origin} is not this module's own page, and only its own page may open a socket here.` }
  const host = headers.get('host')
  if (!host || !allowed.has(`http://${host}`)) {
    return { ok: false, why: `That handshake asked for host ${host ?? '(none)'}, which is not this module's address. A name that resolves here is still not here.` }
  }
  if (!launched(headers, secret, true)) return { ok: false, why: 'That handshake carried neither the session the person’s Kehikot page holds nor its launch key, so it did not come from their page.' }
  return { ok: true }
}

/**
 * How long a signal waits for a module's `onStop` before the process exits anyway (2.18.1). Under a
 * host's grace: a host SIGKILLs a module's process group 5 s after SIGTERM on a normal stop, and 3 s
 * after when the app quits, so a stop has to be over well inside 3 s.
 */
export const STOP_TIMEOUT_MS = 2500

const TEXT = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }

/** What a request sent under a name that is not this machine's is told, with status 403. */
export const NOT_HERE = 'This address is not one this module answers at.'

/**
 * Whether a `Host` header names this machine — `127.0.0.1`, `[::1]`, `localhost` or a name under
 * it, with or without a port — or one of `also` (2.18.0). Pure.
 *
 * The doors' gate reads `Origin` against `Host`, so it trusts `Host` to be this server. A page on a
 * name somebody pointed at 127.0.0.1 (DNS rebinding) sends an `Origin` and a `Host` that agree, and
 * would be "its own page". Vite refuses such a `Host` before its middleware runs
 * (`server.allowedHosts`); `run` refuses it first, the same way, whatever the path.
 */
export function hostFence(host: string | null, also: readonly string[] = []): boolean {
  if (!host) return false
  let name: string
  try {
    name = new URL(`http://${host}`).hostname.toLowerCase()
  } catch {
    return false
  }
  if (name === '127.0.0.1' || name === '[::1]' || name === 'localhost' || name.endsWith('.localhost')) return true
  return also.some((one) => one.toLowerCase() === name)
}

/**
 * The origin a cross-origin load of a file of `dist/` is answered for, or null (2.18.0): `null`, an
 * opaque page's, and the frame origins, when `cors` is on. Pure.
 */
export function corsOrigin(origin: string | null, allowed: ReadonlySet<string> | null): string | null {
  if (!origin || !allowed) return null
  return allowed.has(origin) ? origin : null
}

/** The doors' own paths when a module names none (`ours` in doors.ts). */
const oursByDefault = (path: string) => path === '/healthz' || path === '/mcp' || path.startsWith('/api/')

/** Hashed by Vite: a file under `/assets/` never changes meaning, so a browser may keep it for good. */
const IMMUTABLE = 'public, max-age=31536000, immutable'

/**
 * One file out of `dist`, or null. Never a directory (no listing), never a dot file (the stamp),
 * never a path that leaves `dist` once normalised.
 */
export function fileIn(dist: string, pathname: string): string | null {
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return null
  }
  if (decoded.includes('\0')) return null
  const wanted = normalize(join(dist, decoded))
  if (!wanted.startsWith(dist + sep)) return null
  if (wanted.slice(dist.length + 1).split(sep).some((part) => part.startsWith('.'))) return null
  try {
    return statSync(wanted).isFile() ? wanted : null
  } catch {
    return null
  }
}

/** Serve a module's built page and its doors. Resolves once the server is listening and registered. */
export async function run<T = unknown>(options: RunOptions<T>): Promise<Running> {
  const bun = (globalThis as { Bun?: typeof Bun }).Bun
  if (!bun) throw new Error('kehikot-module-protocol/run serves with Bun.serve: start it with `bun`, not node.')

  const { id, dir } = options
  const dist = normalize(options.dist ?? join(dir, 'dist'))
  const index = join(dist, 'index.html')
  /* The commit this process started at. A rebuild for another commit while it runs is refused too. */
  const commit = options.build?.commit ?? commitOf(dir)
  const ready = readiness(dir, dist, commit)
  if (!ready.ok) console.error(`${id}: NOT serving the built page. ${ready.why}`)

  /* Re-read per page: a stamp is a few bytes, and a build replaced under a running server is seen. */
  const servable = (): Readiness => {
    if (!ready.ok) return ready
    if (readStamp(dist) === commit) return ready
    return readiness(dir, dist, commit)
  }
  const unservable = (why: string, extra: Record<string, string> = {}) => new Response(`${why}\n`, { status: 503, headers: { ...TEXT, ...extra } })

  /* Read per request, like `frame-ancestors`: who may frame the page is the environment's to say. */
  const cors = options.cors
  const corsAllowed = (): ReadonlySet<string> | null =>
    cors ? new Set(['null', ...frameOrigins(process.env, options.ancestors), ...(typeof cors === 'object' ? (cors.origins ?? []) : [])]) : null
  /* `Vary` on every file while `cors` is on, crossed or not: a copy cached for one origin is not another's. */
  const corsHeaders = (origin: string | null): Record<string, string> =>
    !cors ? {} : origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : { vary: 'Origin' }
  const before = options.before
  const hosts = options.hosts ?? []

  const pages = new Set([...PAGE_PATHS, ...(options.pages ?? [])])
  const through = doorsFetch({
    ...options,
    page: () =>
      fillPage(readFileSync(index, 'utf8'), {
        ticket: options.ticket ?? null,
        build: options.build ?? null,
        origins: frameOrigins(process.env, options.ancestors),
      }),
  })

  /* `PORT=0` (2.65.0): any free port — one of `MODULE_PORTS`, free on every address (2.97.0) —
     bound below and registered as bound; otherwise the port rules. */
  const claimed = anyPort() ? { port: await anyPortOrLeave(id) } : await claimOrLeave({ id, prefer: preferred(options.prefer), span: options.span, timeoutMs: options.timeoutMs })
  const sockets = options.sockets
  const socketPaths = new Set(sockets?.paths ?? [])
  let port = claimed.port

  /* The start token the host handed this process (2.60.0), said on every answer, a file of `dist/`
     and a refusal included: a host proxying to this port tells this process from a stranger by it. */
  const start = options.build?.start ?? null
  const said = (response: Response | undefined): Response | undefined => {
    if (!response || !start) return response
    try {
      response.headers.set(START_HEADER, start)
      return response
    } catch {
      /* A response with immutable headers (a module's own door relaying a `fetch`): copied. */
      const headers = new Headers(response.headers)
      headers.set(START_HEADER, start)
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
    }
  }

  const answerOne = async (request: Request, server: { upgrade(request: Request, options: { data: unknown }): boolean }): Promise<Response | undefined> => {
    const url = new URL(request.url)
    const path = url.pathname
    const method = request.method.toUpperCase()

    /* Asked under a name that is not this machine's: not answered, whatever the path. */
    if (!hostFence(request.headers.get('host') ?? url.host, hosts)) {
      return new Response(`${NOT_HERE}\n`, { status: 403, headers: TEXT })
    }

    /* Who may load a file of `dist/` from another origin, when the module said so. */
    const crossed = corsOrigin(request.headers.get('origin'), corsAllowed())

    /* A preflight for a file of `dist/`, from an origin `cors` answers. Every other OPTIONS goes on. */
    if (crossed && method === 'OPTIONS' && request.headers.get('access-control-request-method')) {
      const door = pages.has(path) || path === WELL_KNOWN || (options.ours ?? oursByDefault)(path)
      if (!door && (fileIn(dist, path) ?? (path.startsWith('/app/') ? fileIn(dist, path.slice('/app'.length)) : null))) {
        return new Response(null, {
          status: 204,
          headers: {
            ...corsHeaders(crossed),
            'access-control-allow-methods': 'GET, HEAD',
            'access-control-allow-headers': request.headers.get('access-control-request-headers') ?? '',
            'access-control-max-age': '600',
            'cache-control': 'no-store',
          },
        })
      }
    }

    if (sockets && socketPaths.has(path) && request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      const gate = socketFence(request.headers, port)
      if (!gate.ok) {
        sockets.refused?.(gate.why)
        return new Response(null, { status: 403, headers: { connection: 'close' } })
      }
      const data = (sockets.data ? sockets.data(request) : undefined) as T
      if (server.upgrade(request, { data })) return undefined
      return new Response('That was not a WebSocket handshake.\n', { status: 400, headers: TEXT })
    }

    /* A socket the module fences itself (2.150.0): asked only after the Host fence above. */
    if (sockets?.own && !socketPaths.has(path) && request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      const judged = sockets.own(request, port)
      if (judged && 'refused' in judged) {
        sockets.refused?.(judged.refused)
        return new Response(null, { status: 403, headers: { connection: 'close' } })
      }
      if (judged) {
        if (server.upgrade(request, { data: judged.data })) return undefined
        return new Response('That was not a WebSocket handshake.\n', { status: 400, headers: TEXT })
      }
    }

    if (before) {
      try {
        const mine = await before(request, beforeInfo(request))
        if (mine) return mine
      } catch (error) {
        console.error(`${id}: a door of its own failed on ${method} ${path}:`, error)
        return new Response('That door failed. The module says why in its log.\n', { status: 500, headers: TEXT })
      }
    }

    const document = pages.has(path) && (method === 'GET' || method === 'HEAD')
    if (document) {
      const now = servable()
      if (!now.ok) return unservable(now.why)
    }

    const answered = await through(request)
    if (answered) return answered

    if (method === 'GET' || method === 'HEAD') {
      const now = servable()
      /* A page built with a relative base (`base: './'`) and opened at `/app/` asks for
         `/app/assets/…`: the same file as `/assets/…`. */
      const file = fileIn(dist, path) ?? (path.startsWith('/app/') ? fileIn(dist, path.slice('/app'.length)) : null)
      if (file) {
        if (!now.ok) return unservable(now.why, corsHeaders(crossed))
        return new Response(bun.file(file), {
          headers: {
            'cache-control': path.startsWith('/assets/') || path.startsWith('/app/assets/') ? IMMUTABLE : 'no-cache',
            'x-content-type-options': 'nosniff',
            ...corsHeaders(crossed),
          },
        })
      }
      const html = (request.headers.get('accept') ?? '').includes('text/html')
      if (options.spa && html && !path.startsWith('/assets/')) {
        if (!now.ok) return unservable(now.why)
        return (await through(new Request(new URL('/app', url), request))) ?? unservable('The page could not be served.')
      }
    }

    return new Response('Not found\n', { status: 404, headers: TEXT })
  }

  /* Bound where claimed, or, when that port was taken in between (Workers starting together), the next free one. */
  const { server, port: bound } = await bindRetrying(id, claimed.port, (at) => bun.serve<T>({
    hostname: '127.0.0.1',
    port: at,
    idleTimeout: options.idleTimeout ?? 0,

    async fetch(request, server) {
      return said(await answerOne(request, server as unknown as { upgrade(request: Request, options: { data: unknown }): boolean }))
    },

    websocket: {
      maxPayloadLength: sockets?.maxPayloadLength ?? 1024 * 1024,
      ...(sockets?.backpressureLimit !== undefined ? { backpressureLimit: sockets.backpressureLimit } : {}),
      open: (socket) => sockets?.open?.(socket),
      message: (socket, message) => sockets?.message(socket, typeof message === 'string' ? message : new Uint8Array(message)),
      close: (socket, code, reason) => sockets?.close?.(socket, code, reason),
      drain: (socket) => sockets?.drain?.(socket),
    },
  }))

  port = server.port ?? bound
  const origin = `http://127.0.0.1:${port}`
  registerBound(id, origin, dir)
  tellParent({ type: WORKER_LISTENING, id, port })
  console.log(`${id} serves its built page on ${origin}/app${ready.ok ? ` (${ready.commit.slice(0, 7)})` : ' — refused, see above'}`)

  /*
   * Stopping happens once, whoever asks first. `onStop` may be asynchronous, and a signal waits for
   * it, for at most `stopTimeoutMs`, before the process exits (2.18.1): until then a module's
   * `onStop` was cut off by the `process.exit` right behind it.
   */
  let stopping: Promise<void> | null = null
  let begun = false
  const stop = (): Promise<void> => {
    if (stopping) return stopping
    /* Asked again from inside `onStop` (it exited, say): the first call is the one that stops. */
    if (begun) return Promise.resolve()
    begun = true
    let ended: unknown
    try {
      ended = options.onStop?.()
    } catch (error) {
      console.error(`${id}: onStop failed:`, error)
    }
    /* No request is answered once stopping began: one could start again what `onStop` is ending. */
    try {
      void server.stop(true)
    } catch {
      /* Already stopped. */
    }
    const cap = options.stopTimeoutMs ?? STOP_TIMEOUT_MS
    stopping = (async () => {
      if (ended && typeof (ended as Promise<void>).then === 'function') {
        let timer: ReturnType<typeof setTimeout> | undefined
        const late = new Promise<'late'>((resolve) => {
          timer = setTimeout(() => resolve('late'), cap)
        })
        const said = await Promise.race([(ended as Promise<void>).then(() => 'done' as const, (error: unknown) => error), late])
        clearTimeout(timer)
        if (said === 'late') console.error(`${id}: onStop did not finish within ${cap} ms; stopping anyway.`)
        else if (said !== 'done') console.error(`${id}: onStop failed:`, said)
      }
    })()
    return stopping
  }
  /* In a Worker (2.177.0) signals and the exit are the supervisor's process's, not this module's:
     it is stopped by `kehikot.stop` and answers `kehikot.stopped` (docs/workers.md). */
  if (inWorker()) {
    stopOnMessage(id, stop)
    return { port, origin, ready, stop }
  }
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      void stop().finally(() => process.exit(0))
    })
  }
  /* An exit nobody asked for by signal: nothing can be awaited here, so `onStop` is only begun. */
  process.once('exit', () => void stop())

  return { port, origin, ready, stop }
}
