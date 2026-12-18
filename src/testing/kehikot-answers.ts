import { basename } from 'node:path'

import { messageSendResult, messageWithdrawResult } from '../agent-messages.js'
import { HostRefused } from '../client/connect.js'
import { METHODS, methodParams, navigationResult } from '../methods.js'
import { SERVER_METHODS, SERVER_PASS_PATH, needsProject, serverAskSchema, serverPassResult } from '../server-ask.js'
import { spendServerPass } from '../serve/ask.js'
import { SERVICE_CALL_SAYS, servicesCallResult, type ServicesCallResult } from '../service-calls.js'
import { SPACE_PRESSED_METHODS } from '../space-map.js'
import { trackerReadingResult, type TrackerRow } from '../tracker.js'
import { FakeFrame } from './kehikot-frame.js'
import { FakeMessages, failed, ok, type Answer, type FakeModule } from './kehikot-messages.js'
import { FakeNeighbours } from './kehikot-neighbours.js'
import { serverPressRefusal, type FakeAsker, type FakeCreate } from './kehikot-spaces.js'

/**
 * 2.204.0, split out of `kehikot.ts`. How the stand-in Kehikot (`fakeKehikot`) answers a question, from a module's page
 * (`request`, in-process) or its server (`serverAnswer`, the body posted to `SERVER_ASK_PATH`), and what it refuses:
 * held as Kehikot holds a module, in the host's order. `spaces.create` is a page's only, as in the host: a server's is
 * not a question its server takes. Node-only.
 */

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

const SAYS = {
  module: 'No module is registered under that id.',
  pass: 'The module at its registered address did not vouch for this question’s pass. Nothing was answered.',
  project: 'This host holds no project at that folder, so there is no reading to answer from.',
  noticeFromPage: 'A notice goes from a module’s server to the session whose token asked it for something (askHost). A page has no such token.',
  restartFromPage: 'A held restart is let go by the work queue’s server (restart.release), never its page.',
  silent: 'Kehikot did not answer in time.',
} as const

/** The host's rule (`hold`): the capability `METHODS` files a method under, when the module's manifest does not ask for it. */
export function fakeHold(method: string, uses: readonly string[]): string | null {
  const capability = Object.hasOwn(METHODS, method) ? METHODS[method as keyof typeof METHODS] : null
  if (capability === null || uses.includes(capability)) return null
  return `This module’s manifest does not ask for ${capability} (declares.uses), so this host does not answer ${method} for it.`
}

/** A method's params read by its schema, or the host's refusal of them: the zod message, never the value. */
function paramsOf<M extends keyof typeof methodParams>(method: M, params: Record<string, unknown>): { ok: true; data: unknown } | { ok: false; answer: Answer } {
  const read = methodParams[method].safeParse(params)
  if (read.success) return { ok: true, data: read.data }
  const issue = read.error.issues[0]
  return { ok: false, answer: failed(`${method} was called with something this host will not accept: ${issue?.path.length ? issue.path.join('.') : 'params'} — ${issue?.message ?? 'malformed'}.`) }
}

export class FakeAnswers extends FakeMessages {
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

  constructor(options: FakeKehikotOptions) {
    super(options.project, options.projectId ?? 'project-0001', options.projectName ?? basename(options.project), options.modules)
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
    if (method === 'spaces.create') {
      const read = paramsOf('spaces.create', params)
      return read.ok ? ok(this.create(read.data as FakeCreate)) : read.answer
    }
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
  protected async serverAnswer(raw: unknown): Promise<{ status: number; body: unknown } | null> {
    const named = typeof raw === 'object' && raw !== null ? (raw as { method?: unknown }).method : undefined
    if ((SPACE_PRESSED_METHODS as readonly unknown[]).includes(named)) {
      return { status: 200, body: { ok: true, data: { outcome: 'declined', why: serverPressRefusal(named as 'spaces.unqueue') } } }
    }
    if (typeof named === 'string' && !Object.hasOwn(METHODS, named) && !(SERVER_METHODS as readonly string[]).includes(named)) {
      return { status: 200, body: { ok: false, reason: 'unknown-method', declined: 'host-too-old', error: 'This host’s server does not answer that method. A newer Kehikot may.' } }
    }
    /* A method the host knows and answers only to a page (`spaces.create`, `parts.set`) is not a server's question: a 400. */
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
}
