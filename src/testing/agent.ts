import { randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type Server } from 'node:http'

import { RECORDED_PLACE_PATH, placeIssueSchema } from '../door.js'
import { PROTOCOL } from '../constants.js'
import type { Landed, Opened } from '../messages.js'
import { MESSAGE } from '../constants.js'
import { SERVER_ASK_PATH } from '../server-ask.js'
import {
  AGENT_TASKS,
  HOST_CALLER,
  HOST_PASS_PATH,
  SERVICE_CALLER_HEADER,
  SERVICE_PASS_HEADER,
  agentTaskStartResult,
  agentTaskStopResult,
  agentTaskView,
  serviceDescriptor,
  tasksStop,
  tasksReportParams,
} from '../services.js'
import { HOST_ENV } from '../serve/host-door.js'
import { forgetMessageHosts } from '../serve/messages.js'

/**
 * 2.96.0. What the agent-module conformance needs of a module (`AgentConformanceOptions`), the stand-in host every
 * scenario of it stands up (`fakeHost`), and the agent-tasks view and stop contracts.
 *
 * What an agent module promises is `testing/agent-conformance.feature` (2.200.0), driven scenario by scenario by
 * `agentConformanceSteps` (2.201.0, `agent-conformance-steps.ts`) on a bench of its own (`agent-bench.ts`), each Then
 * one check of `agent-checks.ts`. A module runs the feature from its `behaviour/features.test.ts`. The stand-in host
 * is the only host the module can reach while a scenario lasts: `KEHIKOT_HOST`, `KEHIKOT_ORIGINS` and
 * `KEHIKOT_ORIGIN` all name it, and are put back after. Node-only.
 */

/** One call on the module's doors, as the modules' `answer(method, path, query, body, ticket)` takes it. */
export type AgentDoor = (
  method: string,
  path: string,
  query: URLSearchParams,
  body: Record<string, unknown> | null,
) => Promise<{ status: number; body: unknown; raw?: { bytes: string | Uint8Array } } | null>

/** What the stand-in host saw and holds. */
export interface FakeHost {
  origin: string
  /** Every token issued to it (`POST /host/place`), with the module and project it was issued in. */
  issued: Map<string, { module: string; project: string }>
  /** Every server question it was asked, in order. */
  asked: { module: string; method: string; params: Record<string, unknown> }[]
  /** 2.99.0. A pass this host vouches for once (`HOST_PASS_PATH`), as a real host mints one for a service call. */
  mintPass(): string
  close(): Promise<void>
}

/** 2.99.0. How the stand-in for the module's program behaves on the next `start`. */
export interface StandInProgram {
  /** How long it takes from being run to having started the conversation, in ms. */
  bootMs: number
  /** It fails after `bootMs` instead (says something and exits non-zero, as a program that cannot start does). */
  fails?: boolean
}

/** 2.99.0. What the conformance needs of a module that provides `agent.tasks`. */
export interface AgentTasksConformance {
  /**
   * Call the module's `agent.tasks` start route as a request from the host reaches it: `body` as JSON
   * and these headers. The module's own route (its `Before`, its door) answers.
   */
  start(body: unknown, headers: Record<string, string>): Promise<{ status: number; body: unknown }>
  /**
   * Put a stand-in for the module's program (its CLI) in place for the next start, behaving as said; the
   * returned function puts things back and ends whatever the stand-in left running.
   */
  program(behaviour: StandInProgram): Promise<() => Promise<void> | void>
  /** 2.117.0. Held a module to a start that names a step. 2.201.0: every module providing `agent.tasks` is; ignored. */
  step?: true
  /** 2.117.0. For a module whose `takes` says `folder`: hold it to that. */
  folder?: AgentFolderConformance
  /** 2.126.0. For a module whose `takes` says `prepare`: hold it to that. */
  prepare?: AgentPrepareConformance
}

/**
 * 2.126.0. What the conformance needs of a module that holds a conversation to reading (`takes: ['prepare']`). The
 * stand-in program records how it was run; `held` reads those runs by the module's OWN measure of its program — the
 * flag, the mode, the sandbox, the allowed tools its program honours — and says, per run, whether it was held to
 * reading. That a program honours its own setting is the program's; that the module never forgets to set it, on a
 * start or a resume, is what is held here.
 */
export interface AgentPrepareConformance {
  /** Every run of the stand-in program so far, the oldest first: whether that run was held to reading. */
  held(): Promise<readonly boolean[]> | readonly boolean[]
  /** Run the program again for a conversation that is asleep, as the module does when the person opens it: or why it would not. */
  resume(conversation: string): Promise<{ ok: true } | { ok: false; why: string }>
}

/** 2.117.0. One run of the stand-in program. */
export interface AgentProgramRun {
  cwd: string
  ceiling: string | null
}

/** 2.117.0. What the conformance needs of a module that runs a task in the folder it is sent. */
export interface AgentFolderConformance {
  /**
   * A linked worktree of the test project's repository (`git worktree add`), by its real path, and what removes
   * it, leaving nothing there. Both layouts are held: `inside` the project folder, and `beside` it.
   */
  worktree(where: 'inside' | 'beside'): Promise<{ folder: string; branch: string; remove(): Promise<void> | void }>
  /** Every run of the stand-in program so far, the oldest first: its working folder, and the `GIT_CEILING_DIRECTORIES` it saw. */
  ran(): Promise<readonly AgentProgramRun[]> | readonly AgentProgramRun[]
  /** Run the program again for a conversation that is asleep, as the module does when the person opens it: or why it would not. */
  resume(conversation: string): Promise<{ ok: true } | { ok: false; why: string }>
}

export interface AgentConformanceOptions {
  /** The module's manifest, as it exports it. */
  manifest: { id: string; declares?: { uses?: readonly string[] }; services?: Record<string, unknown> | null; mcp?: unknown }
  /** The module's doors (its `answer`), called in-process. */
  door: AgentDoor
  /** A project folder the module's adopt flow accepts in this test. */
  project: string
  /**
   * Place a conversation this module did NOT launch, the way a person does (its adopt command), with
   * the stand-in host running. Gives back what the conversation is told, word for word, and its id.
   */
  adopt(host: FakeHost): Promise<{ said: string; conversation: string }>
  /** A conversation this module launched: the token on its doors' URLs, issued to `host` already. */
  launched?(host: FakeHost): Promise<{ token: string }>
  /** 2.99.0. Required for a module that provides `agent.tasks`: how to start one, and its program's stand-in. */
  tasks?: AgentTasksConformance
  /** 2.99.0. How long to wait for a `tasks.report` after a quick program, in ms (default 15 000). */
  reportWithinMs?: number
  /**
   * 2.103.0. Bring the module to its normal running state with the stand-in host (`KEHIKOT_ORIGINS` names
   * it): its message delivery running on its own timer, and ONE own session at its prompt, with its place
   * token issued to `host`, wake on, and no message waiting. Gives back what ends it. Without it the idle
   * check is skipped: `messageDelivery`'s own test holds the rule for the shared loop, but only this shows
   * that the module is running that loop and asks nothing of its own.
   */
  idle?(host: FakeHost): Promise<() => void | Promise<void>>
  /** 2.103.0. How long to watch the idle module, in ms. Default `IDLE_WINDOW_MS`. */
  idleWindowMs?: number
}

/** 2.103.0. How long the idle check watches: more than two of the delivery loop's 5 s looks. */
export const IDLE_WINDOW_MS = 12_000

/** 2.103.1. The most the idle check waits for the first looks to pass, in ms (2.104.3: 16 s). */
export const IDLE_SETTLE_MS = 16_000

/**
 * 2.104.3. How long the host must have heard nothing before the idle check counts as steady: longer than the
 * delivery loop's 5 s between looks, so a module's own first look (five seconds after it started, whenever
 * that was) always falls inside the wait and never inside the watch. A module needs no wait of its own.
 */
export const IDLE_QUIET_MS = 6_000

export interface AgentConformance {
  failures: string[]
  passed: string[]
  /** 2.200.0. Every check made, in order, by its name (`what`): what `agentConformanceSteps` holds a scenario to. */
  checks: ConformanceCheck[]
}

/** 2.200.0. One check a conformance made: its name, whether it held, and why not. */
export interface ConformanceCheck {
  what: string
  ok: boolean
  why: string
}

/** A conformance's record, and the `check` that writes it. */
function recorder(): { check: Check; result: AgentConformance } {
  const result: AgentConformance = { failures: [], passed: [], checks: [] }
  const check: Check = (ok, what, why) => {
    if (ok) result.passed.push(what)
    else result.failures.push(`${what}: ${why}`)
    result.checks.push({ what, ok, why: ok ? '' : why })
  }
  return { check, result }
}

async function bodyOf(request: IncomingMessage): Promise<Record<string, unknown> | null> {
  const chunks: Buffer[] = []
  for await (const chunk of request) chunks.push(chunk as Buffer)
  try {
    const read = JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown
    return read && typeof read === 'object' && !Array.isArray(read) ? (read as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/**
 * A host of the test's own on 127.0.0.1: takes token issues (`POST /host/place`) and answers
 * `messages.send` / `messages.read` the way a host does — only for a token THIS module issued, and only
 * while the module's record (`RECORDED_PLACE_PATH`, asked through `door`) still places it.
 */
export async function fakeHost(door: AgentDoor): Promise<FakeHost> {
  const issued = new Map<string, { module: string; project: string }>()
  const asked: FakeHost['asked'] = []
  const passes = new Set<string>()
  let sent = 0
  const send = (response: import('node:http').ServerResponse, status: number, body: unknown) => {
    response.writeHead(status, { 'content-type': 'application/json', ...OPEN })
    response.end(JSON.stringify(body))
  }
  const refuse = (error: string) => ({ ok: false, reason: 'failed', error })
  const server: Server = createServer(async (request, response) => {
    /* A test run with a DOM preloaded fetches like a browser: preflights are let through. */
    if (request.method === 'OPTIONS') {
      response.writeHead(204, OPEN)
      return response.end()
    }
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')
    const body = await bodyOf(request)
    if (url.pathname === '/host/place' && request.method === 'POST') {
      const read = placeIssueSchema.safeParse(body)
      if (!read.success) return send(response, 400, { ok: false, error: 'not an issue' })
      issued.set(read.data.token, { module: read.data.module, project: read.data.project })
      return send(response, 200, { ok: true, token: read.data.token, doors: [] })
    }
    if (url.pathname === HOST_PASS_PATH && request.method === 'GET') {
      const pass = url.searchParams.get('pass') ?? ''
      const minted = passes.delete(pass)
      return send(response, 200, { ok: true, minted })
    }
    if (url.pathname === SERVER_ASK_PATH && request.method === 'POST' && body) {
      const module = String(body.module ?? '')
      const method = String(body.method ?? '')
      const params = (body.params && typeof body.params === 'object' ? body.params : {}) as Record<string, unknown>
      asked.push({ module, method, params })
      if (method === 'tasks.report') {
        const read = tasksReportParams.safeParse(params)
        return send(response, 200, read.success ? { ok: true, data: { outcome: 'told', why: '' } } : refuse('That is not a task report: { session, outcome, conversation?, why? }.'))
      }
      if (method !== 'messages.send' && method !== 'messages.read') return send(response, 200, refuse(`${method} is not answered by this test host.`))
      const token = typeof params.token === 'string' ? params.token : ''
      const issue = issued.get(token)
      if (!issue) return send(response, 200, refuse('This host holds no session behind that token, so it keeps no messages for it.'))
      if (issue.module !== module) return send(response, 200, refuse('That token was issued by another module.'))
      const said = await door('GET', RECORDED_PLACE_PATH, new URLSearchParams({ 'kehikot-place': token, project: issue.project }), null).catch(() => null)
      const place = (said?.body as { place?: { conversation?: string | null; epic?: string | null; parts?: string[]; kehikko?: string | null } | null } | undefined)?.place
      if (!place) return send(response, 200, refuse('The module that issued that token has no record of its session just now. Nothing was done.'))
      if (method === 'messages.send') return send(response, 200, { ok: true, data: { outcome: 'sent', id: ++sent, why: '' } })
      return send(response, 200, {
        ok: true,
        data: { messages: [], unread: 0, you: { module, session: place.conversation ?? null, place: { epic: place.epic ?? null, parts: place.parts ?? [], kehikko: place.kehikko ?? null } } },
      })
    }
    send(response, 404, { ok: false, error: 'not here' })
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address()
  const port = typeof address === 'object' && address ? address.port : 0
  return {
    origin: `http://127.0.0.1:${port}`,
    issued,
    asked,
    mintPass: () => {
      const pass = randomBytes(24).toString('base64url')
      passes.add(pass)
      return pass
    },
    close: () => new Promise<void>((done) => server.close(() => done())),
  }
}

const OPEN = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' }

type Check = (ok: boolean, what: string, why: string) => void

/**
 * 2.181.2. The `messages.read` asks from `from` on that are a clock: each one about a session (its `token`) the
 * module had already asked about, before the window or in it. A module's first look at a session is steady state
 * whenever it comes; on a loaded machine it can come after the settle counted the host as quiet, so it is judged by
 * what it asks about and not by when. An ask that names no token cannot be told apart and counts.
 */
export function clockAsks(asked: FakeHost['asked'], from: number, module: string): number {
  const reads = (one: FakeHost['asked'][number]) => one.module === module && one.method === 'messages.read'
  const tokenOf = (one: FakeHost['asked'][number]) => (typeof one.params.token === 'string' ? one.params.token : null)
  const seen = new Set(asked.slice(0, from).filter(reads).map(tokenOf).filter((token): token is string => token !== null))
  let clock = 0
  for (const one of asked.slice(from).filter(reads)) {
    const token = tokenOf(one)
    if (token === null || seen.has(token)) clock += 1
    else seen.add(token)
  }
  return clock
}

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms))

/** The `tasks.report` about a session, once it has reached the host. */
async function reported(options: Pick<AgentConformanceOptions, 'manifest' | 'reportWithinMs'>, host: FakeHost, session: string): Promise<Record<string, unknown> | undefined> {
  const until = Date.now() + (options.reportWithinMs ?? 15_000)
  for (;;) {
    const report = host.asked.find((one) => one.module === options.manifest.id && one.method === 'tasks.report' && one.params.session === session)?.params
    if (report || Date.now() >= until) return report
    await pause(100)
  }
}

/* ------------------------------------------------------------------------ *
 * 2.121.0. The agent-tasks view
 * ------------------------------------------------------------------------ */

/**
 * 2.121.0. What the view check needs: the module's manifest, a conversation it keeps that no task started, and
 * a way to show its `agent.tasks` view as a host frames it. Separate from the shared feature (it is
 * `expectAgentConformance.view`), so a module that runs the shared feature does not start failing before it
 * takes this one on.
 */
export interface AgentViewConformanceOptions {
  /** The module's manifest, as it exports it. */
  manifest: AgentConformanceOptions['manifest']
  /**
   * A conversation this module keeps that NO task started — one the person started in the module's own page,
   * or one placed afterwards — by its own id. Its id may hold characters a URL must encode.
   */
  conversation(): Promise<string>
  /** Show the view at `path` (the `view` with the conversation in it, encoded) as a host frames it, in the test's DOM. */
  show(path: string): Promise<ShownAgentView>
}

/** 2.121.0. The view, shown. Each answer is read from the page itself, as a person would see it. */
export interface ShownAgentView {
  /** Which conversation the page shows, by its own id; null when it shows none. */
  showing(): Promise<string | null> | string | null
  /** Hand the page `message` as the host posts it after its greeting; the `kehikot.landed` the page sent back, or null when none came. */
  opened(message: Opened): Promise<Landed | null>
  /** Type `text` in the view's input and send it as the person would; what the conversation received, or null when nothing reached it. */
  type(text: string): Promise<string | null>
  close(): Promise<void> | void
}

/**
 * 2.121.0. THE CONTRACT of an `agent.tasks` view (docs/services.md, "The view"):
 *
 * 1. the module provides `agent.tasks`, and its descriptor parses;
 * 2. the view shows ANY conversation the module keeps, by its own id — not only one a task started;
 * 3. when the host greets the framed view and sends `kehikot.opened` with `go`, the view lands with `land()`:
 *    `kehikot.landed` carrying that `go`, on the `question` or in the `conversation` (then saying why);
 * 4. typing in the view reaches the conversation.
 */
export async function agentViewConformance(options: AgentViewConformanceOptions): Promise<AgentConformance> {
  const { check, result } = recorder()
  const tasks = serviceDescriptor(AGENT_TASKS, options.manifest.services?.[AGENT_TASKS])
  check(Boolean(tasks), 'provides agent.tasks with a view', `${options.manifest.id} has no agent.tasks service whose descriptor parses (services['agent.tasks']: { name, program, start, view }).`)
  if (!tasks) return result
  const conversation = await options.conversation()
  const path = agentTaskView(tasks, conversation)
  check(path.includes(encodeURIComponent(conversation)), 'puts the conversation in its view encoded', `the view ${tasks.view} does not carry the conversation where {session} is.`)
  const shown = await options.show(path)
  try {
    const showing = await shown.showing()
    check(showing === conversation, 'shows a conversation no task started', `the view at ${path} shows ${showing === null ? 'no conversation' : JSON.stringify(showing)}; it must show any conversation the module keeps, by its own id.`)
    const go = randomBytes(12).toString('base64url')
    const item = `conformance-${randomBytes(4).toString('hex')}`
    const landed = await shown.opened({ type: MESSAGE.OPENED, protocol: PROTOCOL, item, go })
    const where = landed?.landed
    check(
      landed !== null && landed.go === go && landed.item === item && (where === 'question' || where === 'conversation'),
      'lands when greeted with go',
      landed === null ? 'kehikot.opened with go got no kehikot.landed; call land() from onOpened.' : `it answered ${JSON.stringify({ go: landed.go === go, item: landed.item === item, landed: where })}; land on the question, or in the conversation saying why.`,
    )
    if (where === 'conversation') check(Boolean(landed?.why?.trim()), 'says why it landed in the conversation', 'landed: conversation without why; say in words why the question could not be brought into view.')
    const typed = 'conformance: typed in the view'
    const received = await shown.type(typed)
    check(received !== null && received.includes(typed), 'takes what is typed in the view', `typing in the view ${received === null ? 'reached nothing' : `reached ${JSON.stringify(received.slice(0, 120))}`}.`)
  } finally {
    await shown.close()
  }
  return result
}

/** 2.121.0. `agentViewConformance`, throwing one error that lists every failure. */
export async function expectAgentViewConformance(options: AgentViewConformanceOptions): Promise<AgentConformance> {
  const said = await agentViewConformance(options)
  if (said.failures.length) throw new Error(`${options.manifest.id} fails the agent-tasks view contract:\n- ${said.failures.join('\n- ')}`)
  return said
}

/** 2.121.0. The view contract, beside the shared check and apart from it. */

/* ------------------------------------------------------------------------ *
 * 2.122.0. Stopping a task's run
 * ------------------------------------------------------------------------ */

/**
 * 2.122.0. What the stop check needs: the module's manifest, its `start` and `stop` routes as a request from the
 * host reaches them, its program's stand-in, and whether the stand-in still runs a task's turn. Separate from
 * the shared feature (it is `expectAgentConformance.stop`), so a module that runs the shared feature does not
 * start failing before it takes `stop` on.
 */
export interface AgentStopConformanceOptions {
  manifest: AgentConformanceOptions['manifest']
  /** A project folder the module's start accepts in this test. */
  project: string
  /** Its doors, for the stand-in host's messages; optional here. */
  door?: AgentDoor
  start: AgentTasksConformance['start']
  /** Call the module's `agent.tasks` stop route as a request from the host reaches it: `body` as JSON and these headers. */
  stop(body: unknown, headers: Record<string, string>): Promise<{ status: number; body: unknown }>
  program: AgentTasksConformance['program']
  /** Whether the stand-in program still runs the turn of the task `start` answered `session` for. */
  running(session: string): Promise<boolean> | boolean
  /** How long to wait for a `tasks.report`, and for a stopped run to end, in ms (default 15 000). */
  reportWithinMs?: number
}

/**
 * 2.122.0. THE CONTRACT of `agent.tasks`' `stop` (docs/services.md, "Stopping a run"):
 *
 * 1. the module's `agent.tasks` descriptor says `stop`;
 * 2. `stop` refuses a caller the host did not vouch for (403);
 * 3. a session it never started is `gone`;
 * 4. a run it started is `stopped`, and its program no longer runs it — or `cannot`, saying why in words;
 * 5. stopping it again is `stopped` or `gone`, never an error.
 */
export async function agentStopConformance(options: AgentStopConformanceOptions): Promise<AgentConformance> {
  const { check, result } = recorder()
  const { manifest } = options
  const tasks = serviceDescriptor(AGENT_TASKS, manifest.services?.[AGENT_TASKS])
  const route = tasksStop(tasks)
  check(Boolean(route), 'says how a task’s run is stopped', `${manifest.id} has no agent.tasks service whose descriptor parses with a stop route (services['agent.tasks'].stop: '/api/…').`)
  if (!route) return result

  const host = await fakeHost(options.door ?? (async () => null))
  const had = { origins: process.env.KEHIKOT_ORIGINS, origin: process.env.KEHIKOT_ORIGIN, host: process.env[HOST_ENV] }
  process.env.KEHIKOT_ORIGINS = host.origin
  process.env.KEHIKOT_ORIGIN = host.origin
  process.env[HOST_ENV] = host.origin
  forgetMessageHosts()
  const vouched = () => ({ 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: host.mintPass() })
  const asked = (session: string) => ({ project: options.project, session, why: 'conformance: the person pressed Stop' })
  const within = options.reportWithinMs ?? 15_000
  const undo = await options.program({ bootMs: 100 })
  try {
    const stranger = await options.stop(asked('conformance-none'), { 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: randomBytes(24).toString('base64url') }).catch(() => null)
    check(stranger?.status === 403, 'stop refuses a caller the host did not vouch for', `stop with a pass the host never minted answered ${stranger ? `HTTP ${stranger.status}` : 'nothing'}, not 403 (vouchHost).`)

    const none = await options.stop(asked(`conformance-${randomBytes(6).toString('hex')}`), vouched()).catch(() => null)
    const noneRead = agentTaskStopResult.safeParse(none?.body)
    check(none?.status === 200 && noneRead.success && noneRead.data.outcome === 'gone', 'says gone for a run it never started', `it answered ${none ? `HTTP ${none.status} ${JSON.stringify(none.body).slice(0, 160)}` : 'nothing'}; a session it did not start is { outcome: 'gone' }.`)

    const body = { project: options.project, brief: 'conformance: a task to stop', place: null, title: 'Conformance stop' }
    const got = await options.start(body, vouched()).catch(() => null)
    const started = agentTaskStartResult.safeParse(got?.body)
    const session = started.success && started.data.outcome === 'started' ? started.data.session : null
    check(Boolean(session), 'starts a task to stop', `start answered ${got ? `HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 160)}` : 'nothing'}.`)
    if (!session) return result
    await reported({ manifest, reportWithinMs: within }, host, session)

    const first = await options.stop(asked(session), vouched()).catch(() => null)
    const read = agentTaskStopResult.safeParse(first?.body)
    const outcome = read.success ? read.data.outcome : null
    if (outcome === 'cannot') {
      check(read.success && read.data.why.trim().length > 3, 'says in words why it cannot stop a run', 'outcome cannot with no why; say why in a sentence for the person.')
    } else {
      check(first?.status === 200 && outcome === 'stopped', 'stops a run it started', `it answered ${first ? `HTTP ${first.status} ${JSON.stringify(first.body).slice(0, 160)}` : 'nothing'}; a run it stopped is { outcome: 'stopped' }, one it cannot stop { outcome: 'cannot', why }.`)
      const until = Date.now() + within
      let still = await options.running(session)
      while (still && Date.now() < until) {
        await pause(100)
        still = await options.running(session)
      }
      check(!still, 'its program no longer runs a stopped run', `the program still ran ${session} ${within / 1000} s after stop answered stopped.`)
      const again = await options.stop(asked(session), vouched()).catch(() => null)
      const second = agentTaskStopResult.safeParse(again?.body)
      check(again?.status === 200 && second.success && (second.data.outcome === 'stopped' || second.data.outcome === 'gone'), 'takes a second stop of the same run', `it answered ${again ? `HTTP ${again.status} ${JSON.stringify(again.body).slice(0, 160)}` : 'nothing'}; stopping a stopped run is stopped or gone.`)
    }
    return result
  } finally {
    await undo()
    if (had.origins === undefined) delete process.env.KEHIKOT_ORIGINS
    else process.env.KEHIKOT_ORIGINS = had.origins
    if (had.origin === undefined) delete process.env.KEHIKOT_ORIGIN
    else process.env.KEHIKOT_ORIGIN = had.origin
    if (had.host === undefined) delete process.env[HOST_ENV]
    else process.env[HOST_ENV] = had.host
    forgetMessageHosts()
    await host.close()
  }
}

/** 2.122.0. `agentStopConformance`, throwing one error that lists every failure. */
export async function expectAgentStopConformance(options: AgentStopConformanceOptions): Promise<AgentConformance> {
  const said = await agentStopConformance(options)
  if (said.failures.length) throw new Error(`${options.manifest.id} fails the agent-tasks stop contract:\n- ${said.failures.join('\n- ')}`)
  return said
}

/** 2.122.0. The stop contract, beside the shared check and apart from it. */
