import { randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { basename } from 'node:path'

import { messageNotifyParams, messageSendResult, messageWithdrawParams, messageWithdrawResult, type MessageSendResult } from '../agent-messages.js'
import { HostRefused } from '../client/connect.js'
import { PLACE_PARAM } from '../door.js'
import { METHODS, methodParams, navigationResult } from '../methods.js'
import { SERVER_ASK_PATH, SERVER_METHODS, SERVER_PASS_PATH, needsProject, serverAskSchema, serverPassResult, type ServerAskRefusal } from '../server-ask.js'
import { spendServerPass } from '../serve/ask.js'
import { IS_PROJECT_PATH, PLACE_PATH, PROJECT_NAMED_PATH } from '../serve/host.js'
import { HOST_ENV } from '../serve/host-door.js'
import { SERVICE_CALL_SAYS, servicesCallResult, type ServicesCallResult } from '../service-calls.js'
import {
  HOST_CALLER,
  HOST_PASS_PATH,
  SERVICE_CALLER_HEADER,
  SERVICE_PASS_HEADER,
  WORK_QUEUE,
  restartReleaseParams,
  restartReleaseResult,
  serviceDescriptor,
  workHoldResult,
} from '../services.js'
import { SPACE_PRESSED_METHODS } from '../space-map.js'
import { trackerReadingResult, type TrackerRow } from '../tracker.js'
import { FakeFrame } from './kehikot-frame.js'
import { FakeHeld } from './kehikot-held.js'
import { FakeNeighbours } from './kehikot-neighbours.js'
import { serverPressRefusal, type FakeAsker } from './kehikot-spaces.js'

/**
 * 2.202.0. A stand-in Kehikot for a module's end-to-end scenarios (`fakeKehikot`): the host's answers to what a module
 * asks of it — the spaces (`spaces.tree`, `links`, `states`, `link`, `sections`, `describe`, `runs`, `unqueue`,
 * `kehikot-spaces.ts`), `tracker.get`, `view.goto`, `services.call`, a module's notices to a session
 * (`messages.notify`, `messages.withdraw`) and a held app restart (`restart.release`) — and the routes a module's
 * server reads (`/host/place`, `/host/project-named`, `/host/is-project`, `/host/server-pass`).
 *
 * The page asks it in-process (`request`, as `Host['request']` does, throwing `HostRefused`); a module's server asks it
 * over HTTP on 127.0.0.1 (`listen`, then `install` or `env`), with `askHost` as it asks Kehikot. It is held as Kehikot
 * holds a module: an unknown module is refused, a pass the module did not mint is refused, and a method whose
 * capability its manifest's `declares.uses` does not list is not answered (`METHODS`, the host's `hold`). A
 * scenario sets the state (the tree, links, states, runs, places, tracker rows) and reads what was asked
 * (`asked`, `went`, `calls`, `notices`, `released`). Node-only.
 *
 * 2.203.0. Also, from `FakeHeld` (`kehikot-held.ts`): `checkouts.list`, `services.find`, `projects.pick`, `record.add`,
 * `record.read`, `messages.tell`, a place carrying its step, more than one project folder and a moved one
 * (`/host/is-project` says `movedTo`), and `writeTree`. A page's `passage.set` and `selection.set` (`pointed`,
 * `selected`) change the context `frame` tells a page connected through the protocol's client (`kehikot-frame.ts`);
 * `neighbours` serves other modules' servers for a `vouchCaller` (`kehikot-neighbours.ts`).
 */

/** A module the stand-in knows: its id and what its manifest declares; a served manifest is one. `origin`: where it serves, when it does. */
export interface FakeModule {
  id: string
  name?: string
  declares?: { uses?: readonly string[] } | null
  services?: Record<string, unknown> | null
  origin?: string | null
}

export interface FakeKehikotOptions {
  /** The project's absolute folder. */
  project: string
  /** Its name as the person reads it; default the folder's last segment. */
  projectName?: string
  /** Its permanent id (`PROJECT_ID`); default `project-0001`. */
  projectId?: string
  /** The modules it knows, held to their manifests. The first is the page `request` is from, unless `page` says. */
  modules: readonly FakeModule[]
  page?: string
}

/** One question the stand-in was asked: from a module's page or its server. */
export interface FakeAsked {
  from: 'page' | 'server'
  module: string
  method: string
  params: Record<string, unknown>
}

/** A module's notice to a session (`messages.notify`): `handed` once the session was handed it, `withdrawn` once taken back. */
export interface FakeNotice {
  id: number
  module: string
  token: string
  body: string
  kind: 'note' | 'report' | null
  key: string | null
  handed: boolean
  withdrawn: boolean
}

type Answer = { ok: true; data: unknown } | { ok: false; reason: 'unknown-module' | 'unknown-method' | 'failed' | 'silent'; error: string; refused?: ServerAskRefusal }

const SAYS = {
  module: 'No module is registered under that id.',
  pass: 'The module at its registered address did not vouch for this question’s pass. Nothing was answered.',
  project: 'This host holds no project at that folder, so there is no reading to answer from.',
  noSession: 'Kehikot holds no session behind that token.',
  noticeFromPage: 'A notice goes from a module’s server to the session whose token asked it for something (askHost). A page has no such token.',
  restartFromPage: 'A held restart is let go by the work queue’s server (restart.release), never its page.',
  noRestart: 'Kehikot holds no restart under that token.',
  silent: 'Kehikot did not answer in time.',
} as const

const ok = (data: unknown): Answer => ({ ok: true, data })
const failed = (error: string, refused?: ServerAskRefusal): Answer => ({ ok: false, reason: 'failed', error, ...(refused ? { refused } : {}) })
const OPEN = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' }

/** The host's rule (`hold`): the capability `METHODS` files a method under, when the module's manifest does not ask for it. */
export function fakeHold(method: string, uses: readonly string[]): string | null {
  const capability = Object.hasOwn(METHODS, method) ? METHODS[method as keyof typeof METHODS] : null
  if (capability === null || uses.includes(capability)) return null
  return `This module’s manifest does not ask for ${capability} (declares.uses), so this host does not answer ${method} for it.`
}

export class FakeKehikot extends FakeHeld {
  readonly modules = new Map<string, FakeModule>()
  /** The module whose page `request` is. */
  page: string
  /** Whether the person pressed in the page just before a page's edit: a fresh press. */
  pressed = true
  /** The tracker rows each space holds, by its path joined with `/` (`tracker.get` with `space`). */
  readonly held = new Map<string, TrackerRow[]>()
  /** Whether an agent module is on the kehikko to start work with (`agent.tasks`, through `services.call`). */
  agent = true
  /** How a call of another module's service is answered; default: a start is asked, anything else answered stopped. */
  service: (call: { op: string; body: Record<string, unknown> }) => ServicesCallResult = ({ op }) =>
    !this.agent
      ? { outcome: 'unavailable', why: SERVICE_CALL_SAYS.none, answer: null }
      : op === 'start'
        ? { outcome: 'asked', why: '', answer: null }
        : { outcome: 'answered', why: '', answer: { outcome: 'stopped', why: '' } }
  /** Every question, page and server alike, in order. */
  readonly asked: FakeAsked[] = []
  /** What `services.call` was asked to do, in order. */
  readonly calls: { op: string; body: Record<string, unknown> }[] = []
  /** Where the canvas was sent (`view.goto`), in order. */
  readonly went: string[][] = []
  /** Every module's notice to a session, in order. */
  readonly notices: FakeNotice[] = []
  /** The restart a work queue holds now (`holdRestart`), and every release it was sent. */
  restart: { token: string; module: string; reason: 'app-update' | 'app-restart'; label: string } | null = null
  readonly released: { token: string; go: boolean; outcome: string }[] = []
  /** The next questions left unanswered, as a busy host leaves them: a page's is refused `silent`, a server's connection dropped. */
  silent = 0
  /** Every passage a page pointed at (`passage.set`), in order; `null` clears it. */
  readonly pointed: unknown[] = []
  /** Every selection a page set (`selection.set`), in order. */
  readonly selected: string[][] = []
  /** The frame a page connects to through the protocol's client (`connect(id, events, { source: frame.source })`). */
  readonly frame: FakeFrame
  /** Other modules' servers, served and registered for a scenario (`vouchCaller`, `readNeighbour`). */
  readonly neighbours = new FakeNeighbours()
  private readonly passes = new Set<string>()
  private server: Server | null = null
  private origin: string | null = null

  constructor(options: FakeKehikotOptions) {
    super(options.project, options.projectId ?? 'project-0001', options.projectName ?? basename(options.project))
    for (const one of options.modules) this.modules.set(one.id, { ...one })
    const first = options.page ?? options.modules[0]?.id
    if (!first) throw new Error('fakeKehikot needs at least one module: the one under test')
    this.page = first
    const host = this
    this.frame = new FakeFrame({
      get project() { return host.project },
      get projectId() { return host.projectId },
      get projectName() { return host.projectName },
      node: (path) => this.node(path),
      ask: (method, params) => this.pageAnswer(this.page, method, params),
    })
  }

  /* ---------------------------------------------------------------- what a scenario sets */

  /** The session behind `token` is handed what it was sent (it came to its prompt): its notices can no longer be taken back. */
  hand(token: string): FakeNotice[] {
    const handed = this.notices.filter((one) => one.token === token && !one.withdrawn && !one.handed)
    for (const one of handed) one.handed = true
    return handed
  }

  /** The notices the session behind `token` has, or will be handed: those not taken back. */
  toldTo(token: string): FakeNotice[] {
    return this.notices.filter((one) => one.token === token && !one.withdrawn)
  }

  /** A pass this host vouches for once (`HOST_PASS_PATH`), as Kehikot mints one for each call it makes of a module. */
  mintPass(): string {
    const pass = randomBytes(24).toString('base64url')
    this.passes.add(pass)
    return pass
  }

  /**
   * Kehikot asks the work queue to hold an app restart behind its runs (`work.queue`'s `hold`, as the host's "Restart to
   * update" does): the first module by id whose served manifest says it holds, at its `origin`. Held, it waits for
   * `restart.release`; `restart` says what is held.
   */
  async holdRestart(why: { reason?: 'app-update' | 'app-restart'; label?: string } = {}): Promise<{ held: boolean; ahead: number; why: string }> {
    const provider = [...this.modules.values()]
      .flatMap((one) => {
        const hold = serviceDescriptor(WORK_QUEUE, one.services?.[WORK_QUEUE])?.hold
        return hold && one.origin ? [{ module: one.id, hold, origin: one.origin }] : []
      })
      .sort((a, b) => (a.module < b.module ? -1 : 1))[0]
    if (!provider) return { held: false, ahead: 0, why: 'No module that holds restarts serves here.' }
    const token = randomBytes(18).toString('base64url')
    const reason = why.reason ?? 'app-update'
    const label = why.label ?? 'Restart Kehikot to update'
    const response = await fetch(`${new URL(provider.origin).origin}${provider.hold}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: this.mintPass() },
      body: JSON.stringify({ token, reason, label }),
    })
    const got = workHoldResult.safeParse(await response.json().catch(() => null))
    if (!response.ok || !got.success) return { held: false, ahead: 0, why: `${provider.module} did not hold it (HTTP ${response.status}).` }
    if (got.data.held) this.restart = { token, module: provider.module, reason, label }
    return got.data
  }

  /* ---------------------------------------------------------------- the page */

  /** What the page's `request` does: the answer, or a refusal thrown as the page's client throws one. */
  readonly request = async (method: string, params: Record<string, unknown> = {}): Promise<unknown> => {
    const said = this.pageAnswer(this.page, method, params)
    if (!said.ok) throw new HostRefused({ reason: said.reason, error: said.error })
    return said.data
  }

  private pageAnswer(module: string, method: string, params: Record<string, unknown>): Answer {
    this.asked.push({ from: 'page', module, method, params })
    if (this.silent > 0) {
      this.silent -= 1
      return { ok: false, reason: 'silent', error: SAYS.silent }
    }
    const held = fakeHold(method, this.modules.get(module)?.declares?.uses ?? [])
    if (held) return failed(held)
    if (method === 'messages.notify') return ok(messageSendResult.parse({ outcome: 'declined', why: SAYS.noticeFromPage }))
    if (method === 'messages.withdraw') return ok(messageWithdrawResult.parse({ withdrawn: [] }))
    if (method === 'restart.release') return failed(SAYS.restartFromPage)
    if (method === 'passage.set' || method === 'selection.set') return this.relay(method, params)
    if (method === 'projects.pick') return ok(this.pick)
    if (method === 'record.add') return this.said(this.recordAdd(module, params))
    if (method === 'view.goto') {
      this.went.push(Array.isArray(params.space) ? params.space.map(String) : [])
      return ok(navigationResult.parse({ outcome: 'moved', epic: typeof params.epic === 'string' ? params.epic : null, why: '' }))
    }
    return this.answer(method, params, { kind: 'page', pressed: this.pressed })
  }

  /** `passage.set` and `selection.set`, as the canvas holds them: checked by the method's params, relayed into the frame's context. */
  private relay(method: 'passage.set' | 'selection.set', params: Record<string, unknown>): Answer {
    const read = methodParams[method].safeParse(params)
    if (!read.success) return failed(`${method} was called with something the canvas will not accept: ${read.error.issues[0]?.path.join('.') || 'params'} — ${read.error.issues[0]?.message ?? 'malformed'}.`)
    if ('passage' in read.data) {
      this.pointed.push(read.data.passage)
      this.frame.setContext({ passage: read.data.passage })
      return ok({ passage: read.data.passage })
    }
    this.selected.push(read.data.refs)
    this.frame.setContext({ selection: read.data.refs })
    return ok({ selection: read.data.refs })
  }

  private said(said: { ok: true; data: unknown } | { ok: false; error: string }): Answer {
    return said.ok ? ok(said.data) : failed(said.error)
  }

  /* ---------------------------------------------------------------- answering, page and server alike */

  private answer(method: string, params: Record<string, unknown>, from: FakeAsker): Answer {
    switch (method) {
      case 'spaces.tree':
        return ok(this.treeRead())
      case 'spaces.links':
        return ok(this.linksRead())
      case 'spaces.states':
        return ok(this.statesRead())
      case 'spaces.runs':
        return ok(this.runsRead(params))
      case 'spaces.unqueue':
        return ok(this.unqueue(params, from))
      case 'spaces.link':
        return ok(this.link(params, from))
      case 'spaces.sections':
        return ok(this.sections(params))
      case 'spaces.describe':
        return ok(this.describe(params))
      case 'tracker.get': {
        const rows = Array.isArray(params.space) ? (this.held.get(params.space.join('/')) ?? []) : [...this.held.values()].flat()
        return ok(trackerReadingResult.parse({ at: '2026-12-10T08:00:00.000Z', rows }))
      }
      case 'services.find':
        return this.said(this.servicesFound(params, this.modules.values()))
      case 'record.read':
        return this.said(this.recordRead(params))
      case 'services.call': {
        const call = { op: String(params.op), body: (params.body ?? {}) as Record<string, unknown> }
        this.calls.push(call)
        return ok(servicesCallResult.parse(this.service(call)))
      }
      default:
        return { ok: false, reason: 'unknown-method', error: `${method} is not answered by this stand-in Kehikot (kehikot-module-protocol/testing, fakeKehikot).` }
    }
  }

  /* ---------------------------------------------------------------- a module's server */

  /** One question at `SERVER_ASK_PATH`, judged in the host's order: the method, the shape, the module, its pass, its grant, the project. Null: no answer (silent). */
  private async serverAnswer(raw: unknown): Promise<{ status: number; body: unknown } | null> {
    const named = typeof raw === 'object' && raw !== null ? (raw as { method?: unknown }).method : undefined
    if ((SPACE_PRESSED_METHODS as readonly unknown[]).includes(named)) {
      return { status: 200, body: { ok: true, data: { outcome: 'declined', why: serverPressRefusal(named as 'spaces.unqueue') } } }
    }
    if (typeof named === 'string' && !Object.hasOwn(METHODS, named) && !(SERVER_METHODS as readonly string[]).includes(named)) {
      return { status: 200, body: { ok: false, reason: 'unknown-method', declined: 'host-too-old', error: 'This host’s server does not answer that method. A newer Kehikot may.' } }
    }
    const asked = serverAskSchema.safeParse(raw)
    if (!asked.success) return { status: 400, body: { ok: false, error: `Not a question this host takes: ${asked.error.issues[0]?.path.join('.') || 'body'} — ${asked.error.issues[0]?.message ?? 'malformed'}.` } }
    const { module, pass, project, method, params } = asked.data
    this.asked.push({ from: 'server', module, method, params })
    const known = this.modules.get(module)
    if (!known) return { status: 200, body: { ok: false, reason: 'unknown-module', refused: 'module', error: SAYS.module } }
    if (!(await this.vouched(known, pass))) return { status: 200, body: { ok: false, reason: 'failed', refused: 'pass', error: SAYS.pass } }
    const held = fakeHold(method, known.declares?.uses ?? [])
    if (held) return { status: 200, body: { ok: false, reason: 'failed', refused: 'grant', error: held } }
    if (this.silent > 0) {
      this.silent -= 1
      return null
    }
    if (needsProject(method) && project !== this.project) return { status: 200, body: { ok: false, reason: 'failed', refused: 'project', error: SAYS.project } }
    const said = this.serverMethod(module, method, params, project ?? null)
    return { status: 200, body: said.ok ? { ok: true, data: said.data } : { ok: false, reason: said.reason, error: said.error, ...(said.refused ? { refused: said.refused } : {}) } }
  }

  private serverMethod(module: string, method: string, params: Record<string, unknown>, project: string | null): Answer {
    if (method === 'messages.notify') return this.notify(module, params)
    if (method === 'messages.withdraw') return this.withdraw(module, params)
    if (method === 'restart.release') return this.release(module, params)
    if (method === 'checkouts.list') return ok(this.checkoutsRead())
    if (method === 'record.add') return this.said(this.recordAdd(module, params))
    if (method === 'messages.tell') return this.said(this.tell(module, params))
    const token = typeof params.token === 'string' ? params.token : null
    const placed = token ? this.placed.get(token) : undefined
    const agent = placed ? { by: placed.by, session: placed.place.conversation ?? token!, project: placed.place.project } : null
    return this.answer(method, params, { kind: 'server', agent, named: project })
  }

  /** Whether `module` minted `pass`: asked of it at its origin (`SERVER_PASS_PATH`), or, served in this process, of this process. */
  private async vouched(module: FakeModule, pass: string): Promise<boolean> {
    if (!module.origin) return spendServerPass(pass)
    try {
      const response = await fetch(`${new URL(module.origin).origin}${SERVER_PASS_PATH}?pass=${encodeURIComponent(pass)}`)
      const said = serverPassResult.safeParse(await response.json())
      return response.ok && said.success && said.data.minted
    } catch {
      return false
    }
  }

  /** `messages.notify`: to the one session the token names, once per key. */
  private notify(module: string, raw: Record<string, unknown>): Answer {
    const asked = messageNotifyParams.safeParse(raw)
    if (!asked.success) return failed(`messages.notify: ${asked.error.issues[0]?.path.join('.') || 'params'} — ${asked.error.issues[0]?.message ?? 'malformed'}.`)
    const { token, body, kind, key } = asked.data
    if (!this.placed.has(token)) return failed(SAYS.noSession, 'project')
    const again = key ? this.notices.find((one) => one.module === module && one.token === token && one.key === key) : undefined
    if (again) return ok(messageSendResult.parse({ outcome: 'sent', id: again.id, repeated: true }) satisfies MessageSendResult)
    const id = this.notices.length + 1
    this.notices.push({ id, module, token, body, kind: kind ?? null, key: key ?? null, handed: false, withdrawn: false })
    return ok(messageSendResult.parse({ outcome: 'sent', id }))
  }

  /** `messages.withdraw`: the module's own notices to that session, only while it was not handed them. */
  private withdraw(module: string, raw: Record<string, unknown>): Answer {
    const asked = messageWithdrawParams.safeParse(raw)
    if (!asked.success) return failed(`messages.withdraw: ${asked.error.issues[0]?.path.join('.') || 'params'} — ${asked.error.issues[0]?.message ?? 'malformed'}.`)
    const { token, ids } = asked.data
    if (!this.placed.has(token)) return failed(SAYS.noSession, 'project')
    const withdrawn: number[] = []
    for (const id of new Set(ids)) {
      const one = this.notices.find((notice) => notice.id === id && notice.module === module && notice.token === token)
      if (!one || one.handed) continue
      one.withdrawn = true
      withdrawn.push(id)
    }
    return ok(messageWithdrawResult.parse({ withdrawn }))
  }

  /** `restart.release`: only the module holding the restart, with its token. */
  private release(module: string, raw: Record<string, unknown>): Answer {
    const asked = restartReleaseParams.safeParse(raw)
    if (!asked.success) return failed('restart.release takes { token, go }.')
    const held = this.restart
    const known = held !== null && held.module === module && held.token === asked.data.token
    const outcome = !known ? 'unknown' : asked.data.go ? 'restarting' : 'cancelled'
    if (known) this.restart = null
    this.released.push({ token: asked.data.token, go: asked.data.go, outcome })
    return ok(restartReleaseResult.parse({ outcome, why: known ? '' : SAYS.noRestart }))
  }

  /* ---------------------------------------------------------------- over HTTP */

  /** The routes a module's server reads, GET: a token's place, a project by name or folder, a pass this host minted. */
  private hostRoute(path: string, query: URLSearchParams): unknown {
    if (path === PLACE_PATH) {
      const placed = this.placed.get(query.get(PLACE_PARAM) ?? '')
      return { ok: true, place: placed?.place ?? null }
    }
    if (path === PROJECT_NAMED_PATH) return this.projectNamed(query.get('named') ?? '')
    if (path === IS_PROJECT_PATH) return this.isProject(query.get('path') ?? '')
    if (path === HOST_PASS_PATH) return { ok: true, minted: this.passes.delete(query.get('pass') ?? '') }
    return null
  }

  private async route(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const send = (status: number, body: unknown) => {
      response.writeHead(status, { 'content-type': 'application/json', ...OPEN })
      response.end(JSON.stringify(body))
    }
    if (request.method === 'OPTIONS') {
      response.writeHead(204, OPEN)
      return void response.end()
    }
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')
    if (request.method === 'GET') {
      const said = this.hostRoute(url.pathname, url.searchParams)
      return said === null ? send(404, { ok: false, error: 'not here' }) : send(200, said)
    }
    if (url.pathname !== SERVER_ASK_PATH || request.method !== 'POST') return send(404, { ok: false, error: 'not here' })
    let raw: unknown = null
    try {
      raw = JSON.parse(await textOf(request))
    } catch {
      return send(400, { ok: false, error: 'A question is a JSON object: module, pass, project, method, params.' })
    }
    const said = await this.serverAnswer(raw)
    if (!said) return void response.socket?.destroy()
    send(said.status, said.body)
  }

  /** Listen on 127.0.0.1, on any free port; answers its origin. Once: a second call answers the same. */
  async listen(): Promise<string> {
    if (this.origin) return this.origin
    const server = createServer((request, response) => void this.route(request, response).catch(() => response.socket?.destroy()))
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
    const address = server.address()
    this.server = server
    this.origin = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
    return this.origin
  }

  /** The environment that makes a module's server ask this host and no other (`KEHIKOT_HOST`, `KEHIKOT_ORIGINS`, `KEHIKOT_ORIGIN`). */
  async env(): Promise<Record<string, string>> {
    const origin = await this.listen()
    return { [HOST_ENV]: origin, KEHIKOT_ORIGINS: origin, KEHIKOT_ORIGIN: origin, ...(this.neighbours.registered ? { KEHIKOT_MODULES_DIR: this.neighbours.registry() } : {}) }
  }

  /** Put `env()` in this process's environment; answers what puts back what was there. */
  async install(): Promise<() => void> {
    const env = await this.env()
    const before = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]))
    Object.assign(process.env, env)
    return () => {
      for (const [name, value] of Object.entries(before)) {
        if (value === undefined) delete process.env[name]
        else process.env[name] = value
      }
    }
  }

  async close(): Promise<void> {
    const server = this.server
    this.server = null
    this.origin = null
    await this.neighbours.close()
    if (server) await new Promise<void>((done) => server.close(() => done()))
  }
}

/** A stand-in Kehikot for one scenario (see `FakeKehikot`). */
export function fakeKehikot(options: FakeKehikotOptions): FakeKehikot {
  return new FakeKehikot(options)
}

function textOf(request: IncomingMessage): Promise<string> {
  return new Promise((done, fail) => {
    let text = ''
    request.setEncoding('utf8')
    request.on('data', (chunk: string) => (text += chunk))
    request.on('end', () => done(text))
    request.on('error', fail)
  })
}
