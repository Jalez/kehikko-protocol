import { randomBytes } from 'node:crypto'
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { createServer, type IncomingMessage, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { basename, delimiter, dirname, join } from 'node:path'

import { NOT_PLACED_HEAD, MESSAGE_TOOL_NAMES, PLACE_TOKEN_ARG, placeTokenIn } from '../agent-messages.js'
import { RECORDED_PLACE_PATH, placeIssueSchema } from '../door.js'
import { PROTOCOL } from '../constants.js'
import type { Landed, Opened } from '../messages.js'
import { MESSAGE } from '../constants.js'
import { METHODS } from '../methods.js'
import { SERVER_ASK_PATH } from '../server-ask.js'
import {
  AGENT_DELIVERY,
  AGENT_TASKS,
  AGENT_TASK_ANSWER_MS,
  HOST_CALLER,
  HOST_PASS_PATH,
  SERVICE_CALLER_HEADER,
  SERVICE_PASS_HEADER,
  agentDeliverResult,
  agentTaskStartResult,
  agentTaskStopResult,
  agentTaskView,
  serviceDescriptor,
  tasksStop,
  taskStepSchema,
  tasksReportParams,
  tasksTake,
  type TaskStep,
} from '../services.js'
import { TELL_FINISHED_TOOL } from '../turns.js'
import { freshPlaceToken } from '../serve/adopt.js'
import { HOST_ENV } from '../serve/host-door.js'
import { forgetMessageHosts } from '../serve/messages.js'

/**
 * 2.96.0. The conformance check every agent module runs in its own test suite, with one file:
 *
 *     import { expectAgentConformance } from 'kehikot-module-protocol/testing'
 *     test('meets the agent-module conformance', async () => {
 *       await expectAgentConformance({ manifest: MANIFEST, door: answer, project, adopt, launched })
 *     })
 *
 * It stands up a host of its own on a loopback port (`fakeHost`) and points `KEHIKOT_ORIGINS` at it
 * for the run, then holds the module to what every agent module owes, whatever program it runs:
 *
 * 1. A module that messages (`agents:message` in `declares.uses`) provides `agent.delivery`, and its
 *    descriptor parses; the `deliver` route answers a knock with `agentDeliverResult`.
 * 2. Its door lists `send_message` and `read_messages` to a caller with NO place token, and every tool
 *    its manifest names: never a tool listed only for a launched conversation.
 * 3. A message tool called with no key answers in words why and what to do (`NOT_PLACED_HEAD`).
 * 4. A conversation it did not launch, placed the way a person places one (`adopt`), is given its key
 *    in words (`placeTokenLine`), the key is issued to the host for this module, and messaging works
 *    with it as `placeToken`.
 * 5. A made-up key, and the conversation's own id given as a key, are refused.
 * 6. With `launched`: a conversation it launched messages with the token on its door's URL, as before.
 * 7. (2.99.0) Its `tell_finished` takes `placeToken`, and an adopted conversation can tell with its key.
 * 8. (2.99.0) A module providing `agent.tasks` is given `tasks` (a check:agent failure otherwise):
 *    - `start` refuses a caller the host did not vouch for;
 *    - with a program that takes 20 s to boot, `start` ANSWERS within `AGENT_TASK_ANSWER_MS`, accepting
 *      (`started`, a session, `pending: true`);
 *    - with a program that fails, the failure reaches the host as `tasks.report` `failed`, with why;
 *    - with a program that boots, `tasks.report` `started` names the conversation.
 *    - (2.117.0) with `tasks.step`: a start that names a step is taken, one whose step cannot be read is taken
 *      as one that names none, and a report says no other step than the start did;
 *    - (2.117.0) with `tasks.folder`, which a module whose `takes` says `folder` is given and no other: the
 *      program runs in the folder, with git kept in it, and again when the conversation is resumed, for a
 *      worktree inside the project and for one beside it; a folder that is none
 *      (`taskFolder`) declines the start in words and one that is gone refuses the resume in words, and in
 *      neither does the program run anywhere at all.
 *    - (2.126.0) with `tasks.prepare`, which a module whose `takes` says `prepare` (and says `reads`) is given and no
 *      other: `prepare` that is not exactly `true` declines and runs nothing; an ordinary start's run is not held to
 *      reading and a start with `prepare: true` is, and so is its resume.
 * 9. (2.99.0) Every question its server asked the host is under a capability its manifest declares
 *    (`declares.uses`): a module calling a method it did not declare is not answered by a real host.
 * 10. (2.103.0) With `idle`: an idle module makes no `messages.read` ask on a clock. The module is brought
 *    to its normal running state with one own, idle session and no message, and the stand-in host is
 *    watched for `IDLE_WINDOW_MS` (longer than two of its looks), once the first looks have passed (an ask
 *    for each session when it is first listed is steady state, 2.103.1): the host is asked nothing more. The host knocks when a message arrives
 *    (`agent.delivery`), so nothing else needs asking. It was 12 asks a minute per session.
 *    (2.181.2) Only an ask about a session it had already asked about counts (`clockAsks`): a first look that
 *    lands in the window, as on a loaded machine, is steady state.
 *
 * The stand-in host is the only host the module can reach for the run: `KEHIKOT_HOST`,
 * `KEHIKOT_ORIGINS` and `KEHIKOT_ORIGIN` all name it, and are put back after. Node-only. It writes
 * nothing but what the module's own `adopt` and `start` write.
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
  /** 2.117.0. Hold it to a start that names a step (`agentTaskStartParams.step`). */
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

interface ToolText {
  text: string
  isError: boolean
}

async function rpc(door: AgentDoor, token: string | null, method: string, params: Record<string, unknown> = {}): Promise<unknown> {
  const query = new URLSearchParams(token ? { 'kehikot-place': token } : {})
  const said = await door('POST', '/mcp', query, { jsonrpc: '2.0', id: 1, method, params })
  return (said?.body as { result?: unknown } | undefined)?.result
}

async function listed(door: AgentDoor, token: string | null): Promise<{ name: string; inputSchema?: { properties?: Record<string, unknown> } }[]> {
  const result = (await rpc(door, token, 'tools/list')) as { tools?: unknown } | undefined
  return Array.isArray(result?.tools) ? (result.tools as { name: string }[]) : []
}

async function called(door: AgentDoor, token: string | null, name: string, args: Record<string, unknown>): Promise<ToolText> {
  const result = (await rpc(door, token, 'tools/call', { name, arguments: args })) as { content?: { text?: string }[]; isError?: boolean } | undefined
  return { text: result?.content?.map((one) => one.text ?? '').join('\n') ?? '', isError: result?.isError === true }
}

/** The tool names a manifest's `mcp.subjects` names. */
function declaredTools(mcp: unknown): string[] {
  const subjects = (mcp as { subjects?: unknown } | undefined)?.subjects
  if (!Array.isArray(subjects)) return []
  return subjects.flatMap((one) => ['show', 'release', 'done'].map((role) => (one as Record<string, unknown>)[role]).filter((name): name is string => typeof name === 'string'))
}

/** Run the conformance check; what failed and what passed, in words. */
export async function agentConformance(options: AgentConformanceOptions): Promise<AgentConformance> {
  const { check, result } = recorder()
  const { manifest, door } = options
  const messages = (manifest.declares?.uses ?? []).includes('agents:message')

  const host = await fakeHost(door)
  const had = { origins: process.env.KEHIKOT_ORIGINS, origin: process.env.KEHIKOT_ORIGIN, host: process.env[HOST_ENV] }
  process.env.KEHIKOT_ORIGINS = host.origin
  process.env.KEHIKOT_ORIGIN = host.origin
  /* 2.99.0: the starting host too, so a module asks this one and no other (`askedHosts`). */
  process.env[HOST_ENV] = host.origin
  forgetMessageHosts()
  try {
    /* 1. The delivery service. */
    const delivery = messages ? serviceDescriptor(AGENT_DELIVERY, manifest.services?.[AGENT_DELIVERY]) : null
    if (messages) {
      check(Boolean(delivery), 'provides agent.delivery', `${manifest.id} messages (agents:message) and its manifest has no agent.delivery service whose descriptor parses (services['agent.delivery']: { name, program, deliver, adopt }).`)
      if (delivery) {
        const knocked = await door('POST', delivery.deliver, new URLSearchParams(), { project: options.project }).catch(() => null)
        check(
          knocked?.status === 200 && agentDeliverResult.safeParse(knocked.body).success,
          'answers a delivery knock',
          `POST ${delivery.deliver} { project } answered ${knocked ? `HTTP ${knocked.status}` : 'nothing'}, not agentDeliverResult (deliveryReply in kehikot-module-protocol/serve answers it).`,
        )
      }
    }

    /* 2. Nothing listed only for a launched conversation. */
    const bare = await listed(door, null)
    const names = new Set(bare.map((tool) => tool.name))
    const owed = [...(messages ? MESSAGE_TOOL_NAMES : []), ...declaredTools(manifest.mcp)]
    const missing = owed.filter((name) => !names.has(name))
    check(missing.length === 0, 'lists every tool to a caller with no place token', `tools/list without a token lacks ${missing.join(', ')}. List every tool; one a caller cannot use yet answers why.`)
    if (!messages) {
      await tasksChecks(options, host, check)
      declaredChecks(manifest, host, check)
      return result
    }
    const takesKey = bare.filter((tool) => (MESSAGE_TOOL_NAMES as readonly string[]).includes(tool.name)).every((tool) => tool.inputSchema?.properties?.[PLACE_TOKEN_ARG])
    check(takesKey, 'message tools take placeToken', `send_message and read_messages must take ${PLACE_TOKEN_ARG} (messageTools / messageToolsFor in the protocol list it).`)

    /* 3. No identity: said in words. */
    const anonymous = await called(door, null, 'send_message', { body: 'conformance: no key' })
    check(anonymous.isError && anonymous.text.includes(NOT_PLACED_HEAD), 'refuses an unknown conversation in words', `send_message with no key answered ${JSON.stringify(anonymous.text.slice(0, 160))}; it should say “${NOT_PLACED_HEAD}…” and what to do (answerMessageTool does).`)

    /* 4. A conversation placed afterwards. */
    const adopted = await options.adopt(host)
    const key = placeTokenIn(adopted.said)
    check(Boolean(key), 'gives an adopted conversation its key in words', `the adopt answer has no “Kehikot key for this conversation: …” line (placeTokenLine): ${JSON.stringify(adopted.said.slice(0, 200))}`)
    if (key) {
      const issue = host.issued.get(key)
      check(issue?.module === manifest.id, 'issues the adopted key to the host', `the key was not issued to the host for ${manifest.id} (issuePlaceToken).`)
      const sentAdopted = await called(door, null, 'send_message', { body: 'conformance: adopted', [PLACE_TOKEN_ARG]: key })
      check(!sentAdopted.isError, 'an adopted conversation can send', `send_message with its key answered ${JSON.stringify(sentAdopted.text.slice(0, 200))}`)
      const readAdopted = await called(door, null, 'read_messages', { [PLACE_TOKEN_ARG]: key })
      check(!readAdopted.isError, 'an adopted conversation can read', `read_messages with its key answered ${JSON.stringify(readAdopted.text.slice(0, 200))}`)
      /* 7. 2.99.0: and say how its turn ends. */
      const tells = bare.find((tool) => tool.name === TELL_FINISHED_TOOL)
      if (tells) {
        check(Boolean(tells.inputSchema?.properties?.[PLACE_TOKEN_ARG]), 'tell_finished takes placeToken', `tell_finished must take ${PLACE_TOKEN_ARG} (tellFinishedTool in the protocol lists it), so an adopted conversation can say how its turn ends.`)
        const toldAdopted = await called(door, null, TELL_FINISHED_TOOL, { event: 'done', label: 'conformance', [PLACE_TOKEN_ARG]: key })
        check(!toldAdopted.isError, 'an adopted conversation can tell_finished', `tell_finished with its key answered ${JSON.stringify(toldAdopted.text.slice(0, 200))}; resolve the conversation with callToken(urlToken, args), as the message tools do.`)
      }
    }

    /* 5. Guessing. */
    const guessed = await called(door, null, 'send_message', { body: 'conformance: guessed', [PLACE_TOKEN_ARG]: freshPlaceToken() })
    check(guessed.isError, 'refuses a made-up key', `send_message with a key nobody issued answered ${JSON.stringify(guessed.text.slice(0, 160))}`)
    const byId = await called(door, null, 'send_message', { body: 'conformance: an id', [PLACE_TOKEN_ARG]: adopted.conversation })
    check(byId.isError, 'refuses a conversation id given as a key', `send_message with the conversation's id as its key answered ${JSON.stringify(byId.text.slice(0, 160))}`)

    /* 6. The launched path, unchanged. */
    if (options.launched) {
      const { token } = await options.launched(host)
      const withToken = new Set((await listed(door, token)).map((tool) => tool.name))
      check(MESSAGE_TOOL_NAMES.every((name) => withToken.has(name)), 'lists the message tools to a launched conversation', 'tools/list with a URL token lacks a message tool.')
      const sentLaunched = await called(door, token, 'send_message', { body: 'conformance: launched' })
      check(!sentLaunched.isError, 'a launched conversation can send', `send_message with the URL token answered ${JSON.stringify(sentLaunched.text.slice(0, 200))}`)
    }
    await tasksChecks(options, host, check)
    await idleChecks(options, host, check)
    declaredChecks(manifest, host, check)
    return result
  } finally {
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

/** 10. An idle module asks the host nothing on a clock: after the first look at its session, no `messages.read`. */
async function idleChecks(options: AgentConformanceOptions, host: FakeHost, check: Check): Promise<void> {
  if (!options.idle) return
  const { manifest } = options
  const reads = () => host.asked.filter((one) => one.module === manifest.id && one.method === 'messages.read').length
  const end = await options.idle(host)
  try {
    /*
     * Let the first looks pass: a delivery loop asks about each session once, when it first lists it (the
     * module's own loop lists the conversations the earlier steps made, five seconds in). Quiet for longer
     * than the loop's five seconds (`IDLE_QUIET_MS`) is steady; a module that asks on a clock never is, and is counted below.
     */
    let last = reads()
    let quietSince = Date.now()
    const steadyBy = Date.now() + IDLE_SETTLE_MS
    while (Date.now() < steadyBy) {
      await pause(250)
      const now = reads()
      if (now !== last) {
        last = now
        quietSince = Date.now()
      } else if (Date.now() - quietSince >= IDLE_QUIET_MS) break
    }
    const first = host.asked.length
    await pause(options.idleWindowMs ?? IDLE_WINDOW_MS)
    const more = clockAsks(host.asked, first, manifest.id)
    check(
      more === 0,
      'an idle module asks the host nothing on a clock',
      `${more} messages.read ask${more === 1 ? '' : 's'} in ${(options.idleWindowMs ?? IDLE_WINDOW_MS) / 1000} s about a session it had already asked about, with one idle session and no message. The host knocks agent.delivery when a message arrives: run messageDelivery from kehikot-module-protocol 2.103.0 or later and have nothing of your own ask on a timer.`,
    )
  } finally {
    await end()
  }
}

/** 8. `agent.tasks`: start answers at once, and what became of the task reaches the host. */
async function tasksChecks(options: AgentConformanceOptions, host: FakeHost, check: Check): Promise<void> {
  const { manifest } = options
  const descriptor = serviceDescriptor(AGENT_TASKS, manifest.services?.[AGENT_TASKS])
  if (!descriptor) return
  const tasks = options.tasks
  check(Boolean(tasks), 'is given a way to start a task', `${manifest.id} provides agent.tasks and the conformance was given no \`tasks\` ({ start, program }): it cannot check that start answers at once.`)
  if (!tasks) return
  const body = { project: options.project, brief: 'conformance: a task for Kehikot', place: null, title: 'Conformance task' }
  const vouched = () => ({ 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: host.mintPass() })

  const stranger = await tasks.start(body, { 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: randomBytes(24).toString('base64url') }).catch(() => null)
  check(stranger?.status === 403, 'start refuses a caller the host did not vouch for', `start with a pass the host never minted answered ${stranger ? `HTTP ${stranger.status}` : 'nothing'}, not 403 (vouchHost).`)

  /* A program that takes 20 s to boot: the answer comes first. */
  const slow = await tasks.program({ bootMs: 20_000 })
  try {
    const began = Date.now()
    const got = await tasks.start(body, vouched()).catch((error: unknown) => ({ status: 0, body: String(error) }))
    const took = Date.now() - began
    check(took <= AGENT_TASK_ANSWER_MS, 'start answers within a second while its program boots', `start took ${took} ms to answer with a program that boots in 20 s; it must answer within ${AGENT_TASK_ANSWER_MS} ms — accept the task (pending: true) and start the program after.`)
    const read = agentTaskStartResult.safeParse(got.body)
    check(
      got.status === 200 && read.success && read.data.outcome === 'started' && Boolean(read.data.session) && read.data.pending,
      'start accepts the task (started, a session, pending)',
      `start answered HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 200)}; an accepted task is { outcome: 'started', session, pending: true }.`,
    )
  } finally {
    await slow()
  }

  /* What became of it reaches the host: a failure with why, and a start with the conversation. */
  for (const fails of [true, false]) {
    const undo = await tasks.program({ bootMs: 100, fails })
    try {
      const got = await tasks.start(body, vouched()).catch(() => null)
      const read = agentTaskStartResult.safeParse(got?.body)
      const session = read.success ? read.data.session : null
      const want = fails ? 'failed' : 'started'
      const report = session ? await reported(options, host, session) : undefined
      const parsed = tasksReportParams.safeParse(report)
      const ok = parsed.success && parsed.data.outcome === want && (fails ? parsed.data.why.trim().length > 0 : Boolean(parsed.data.conversation))
      check(
        ok,
        fails ? 'a task whose program fails is reported failed, with why' : 'a task whose program starts is reported started, with its conversation',
        report
          ? `tasks.report said ${JSON.stringify(report).slice(0, 200)}; expected outcome ${want}${fails ? ' and a why for the person' : ' and the conversation’s id'}.`
          : `no tasks.report for session ${session ?? '(none: start did not accept)'} reached the host; report ${want} with askHost('tasks.report', …) once the program has ${fails ? 'failed' : 'started'}.`,
      )
    } finally {
      await undo()
    }
  }

  const start = (more: Record<string, unknown>) => tasks.start({ ...body, ...more }, vouched()).catch(() => null)
  if (tasks.step) await stepChecks(options, host, start, check)
  const takes = tasksTake(descriptor, 'folder')
  if (takes || tasks.folder) {
    check(takes && Boolean(tasks.folder), 'says it takes a folder, and is held to it', takes ? `${manifest.id} says agent.tasks takes \`folder\` and the conformance was given no \`tasks.folder\` ({ worktree, ran, resume }).` : `the conformance was given \`tasks.folder\` and ${manifest.id}'s agent.tasks does not say it takes \`folder\`: no host sends it one.`)
    if (takes && tasks.folder) for (const where of ['inside', 'beside'] as const) await folderChecks(options, host, start, check, where)
  }
  const prepares = tasksTake(descriptor, 'prepare')
  if (prepares || tasks.prepare || descriptor.takes?.includes('prepare')) {
    check(
      prepares && Boolean(tasks.prepare),
      'says it holds a conversation to reading, says how, and is held to it',
      !descriptor.takes?.includes('prepare')
        ? `the conformance was given \`tasks.prepare\` and ${manifest.id}'s agent.tasks does not say it takes \`prepare\`: no host sends it one.`
        : !prepares
          ? `${manifest.id} says agent.tasks takes \`prepare\` and says no \`reads\`: say, in one sentence, how its program is held to reading. Without it no host sends it one.`
          : `${manifest.id} says agent.tasks takes \`prepare\` and the conformance was given no \`tasks.prepare\` ({ held, resume }).`,
    )
    if (prepares && tasks.prepare) await prepareChecks(options, host, start, check)
  }
}

/** 8, 2.126.0. A conversation that only reads: every run of it is held to reading, a start and a resume alike, and an ordinary one is not. */
async function prepareChecks(options: AgentConformanceOptions, host: FakeHost, start: (more: Record<string, unknown>) => Promise<{ status: number; body: unknown } | null>, check: Check): Promise<void> {
  const given = options.tasks!.prepare!
  const runs = async () => [...(await given.held())]
  const next = async (count: number): Promise<boolean | undefined> => {
    const until = Date.now() + (options.reportWithinMs ?? 15_000)
    while ((await runs()).length <= count && Date.now() < until) await pause(50)
    return (await runs()).at(count)
  }
  const undo = await options.tasks!.program({ bootMs: 100 })
  try {
    /* Misspelled, it declines: a conversation is never started writing because the word was not `true`. */
    for (const said of ['yes', 1, false]) {
      const before = (await runs()).length
      const got = await start({ prepare: said })
      const read = agentTaskStartResult.safeParse(got?.body)
      const declined = got !== null && (got.status === 400 || (read.success && read.data.outcome === 'declined'))
      await pause(300)
      check(declined && (await runs()).length === before, `declines prepare: ${JSON.stringify(said)}, and runs nothing`, `it answered ${got ? `HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 160)}` : 'nothing'}; prepare is exactly true, and anything else declines before the program runs.`)
    }
    let count = (await runs()).length
    const plain = await start({})
    const ran = await next(count)
    check(ran === false, 'runs an ordinary task NOT held to reading (so the measure is real)', ran === undefined ? 'the stand-in program did not run for an ordinary start.' : 'an ordinary start was held to reading: `held` does not tell the two apart, so it holds nothing.')
    void plain
    count = (await runs()).length
    const got = await start({ prepare: true, draft: { module: 'kehikot.conformance', id: 'a-draft', epic: null } })
    const read = agentTaskStartResult.safeParse(got?.body)
    check(got?.status === 200 && read.success && read.data.outcome === 'started', 'takes a start that only reads', `it answered ${got ? `HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 160)}` : 'nothing'}.`)
    const first = await next(count)
    check(first === true, 'runs a conversation that only reads held to reading', first === undefined ? 'the stand-in program did not run for a start with prepare.' : 'a start with prepare: true ran its program NOT held to reading: it could write.')
    const report = read.success && read.data.session ? await reported(options, host, read.data.session) : undefined
    const conversation = typeof report?.conversation === 'string' ? report.conversation : null
    if (conversation) {
      count = (await runs()).length
      const resumed = await given.resume(conversation)
      const again = resumed.ok ? await next(count) : undefined
      check(resumed.ok && again === true, 'resumes a conversation that only reads still held to reading', resumed.ok ? (again === undefined ? 'the program did not run on resume.' : 'resumed, it ran NOT held to reading: it could write.') : `it would not resume: ${resumed.why}`)
    } else check(false, 'reports the conversation that only reads', 'no tasks.report started with a conversation came for the start with prepare.')
  } finally {
    await undo()
  }
}

/** 8, 2.117.0. A start that names a step. The step allows nothing and starts nothing else. */
async function stepChecks(options: AgentConformanceOptions, host: FakeHost, start: (more: Record<string, unknown>) => Promise<{ status: number; body: unknown } | null>, check: Check): Promise<void> {
  const step: TaskStep = { module: 'kehikot.conformance', epic: 'conformance', id: 'a-step' }
  const undo = await options.tasks!.program({ bootMs: 100 })
  try {
    for (const [what, said] of [
      ['a start that names a step', step],
      ['a start whose step cannot be read', { module: 'Not An Id', epic: 5 }],
    ] as const) {
      const got = await start({ step: said })
      const read = agentTaskStartResult.safeParse(got?.body)
      check(got?.status === 200 && read.success && read.data.outcome === 'started', `takes ${what}`, `it answered ${got ? `HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 160)}` : 'nothing'}; a step is data, and never a reason to decline.`)
      const report = read.success && read.data.session ? await reported(options, host, read.data.session) : undefined
      const told = report?.step
      check(
        told === undefined || (said === step && JSON.stringify(taskStepSchema.safeParse(told).data) === JSON.stringify(step)),
        `reports no other step, after ${what}`,
        `tasks.report said the step ${JSON.stringify(told)?.slice(0, 160)}; say the one the start said (acceptTask's \`step\`), or none.`,
      )
    }
  } finally {
    await undo()
  }
}

/** 8, 2.117.0. The folder a task runs in: a linked worktree, in either layout. */
async function folderChecks(options: AgentConformanceOptions, host: FakeHost, start: (more: Record<string, unknown>) => Promise<{ status: number; body: unknown } | null>, check: Check, where: 'inside' | 'beside'): Promise<void> {
  const given = options.tasks!.folder!
  const real = (path: string) => {
    try {
      return realpathSync.native(path)
    } catch {
      return path
    }
  }
  const runs = async () => (await given.ran()).map((one) => ({ ...one, cwd: real(one.cwd) }))
  const cwds = async (from: number) => (await runs()).slice(from).map((one) => one.cwd).join(', ')
  const next = async (count: number) => {
    const until = Date.now() + (options.reportWithinMs ?? 15_000)
    while ((await runs()).length <= count && Date.now() < until) await pause(50)
    return (await runs()).at(count)
  }
  const worktree = await given.worktree(where)
  const folder = real(worktree.folder)
  const undo = await options.tasks!.program({ bootMs: 100 })
  /* Folders that are no good, made beside the good one. */
  const scratch = mkdtempSync(join(tmpdir(), 'kehikot-conformance-'))
  const [link, empty, forged] = [`${folder}-link`, `${folder}-empty`, `${folder}-forged`]
  symlinkSync(folder, link)
  mkdirSync(empty)
  mkdirSync(forged)
  copyFileSync(join(folder, '.git'), join(forged, '.git'))
  const bounded = (run: AgentProgramRun | undefined) => (run?.ceiling ?? '').split(delimiter).map(real).includes(dirname(folder))
  const CEILING = `GIT_CEILING_DIRECTORIES was not the folder's parent (taskFolder's \`env\`): git there could act on the checkout above.`
  try {
    const before = (await runs()).length
    const got = await start({ folder, branch: worktree.branch })
    const read = agentTaskStartResult.safeParse(got?.body)
    const session = read.success && read.data.outcome === 'started' ? read.data.session : null
    check(session !== null, `takes a start in a worktree ${where} the project`, `start with folder ${folder} answered ${got ? `HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 200)}` : 'nothing'}.`)
    const report = session ? await reported(options, host, session) : undefined
    const ran = session ? await next(before) : undefined
    check(ran?.cwd === folder, `runs the program in the folder it is sent, ${where} the project`, `the program ran in ${ran?.cwd ?? 'no folder'}, not in ${folder}.`)
    check(bounded(ran), `keeps git in that folder, ${where} the project`, CEILING)

    const bad: [string, unknown][] = [
      ['one that is not absolute', 'worktrees/a'],
      ['one with ..', `${folder}/../${basename(folder)}`],
      ['the project itself', options.project],
      ['a folder that is nobody’s', scratch],
      ['a folder of the project with no .git of its own', empty],
      ['one whose .git names a worktree that does not name it back', forged],
      ['a file', join(folder, '.git')],
      ['a link to a worktree', link],
      ['one that is not there', `${folder}-gone`],
      ['something else than a folder', 5],
      ['an empty one', ''],
    ]
    const was = (await runs()).length
    for (const [what, sent] of bad) {
      const no = await start({ folder: sent })
      const said = no?.body as { outcome?: unknown; why?: unknown; error?: unknown } | null | undefined
      const declined = said?.outcome === 'declined' || (no !== null && no.status >= 400 && no.status < 500 && said?.outcome !== 'started')
      const words = typeof said?.why === 'string' && said.why ? said.why : said?.error
      check(declined && typeof words === 'string' && words.trim().length > 3, `declines in words a start in a folder that is no good, ${where}: ${what}`, `it answered ${no ? `HTTP ${no.status} ${JSON.stringify(no.body).slice(0, 160)}` : 'nothing'}; hold folder to taskFolder and decline with its why. It must never start elsewhere instead.`)
    }
    await pause(400)
    check((await runs()).length === was, `runs nothing for a folder that is no good, ${where}`, `the program ran in ${await cwds(was)}.`)

    const conversation = String((report?.conversation as string | null | undefined) ?? session ?? '')
    if (conversation) {
      const resume = () => given.resume(conversation).catch((error: unknown) => ({ ok: false as const, why: String(error) }))
      const count = (await runs()).length
      const again = await resume()
      const there = again.ok ? await next(count) : undefined
      check(again.ok && there?.cwd === folder && bounded(there), `resumes the conversation in its folder, ${where}`, again.ok ? (there?.cwd === folder ? CEILING : `the program ran again in ${there?.cwd ?? 'no folder'}, not in ${folder}.`) : `it would not: ${again.why}`)
      await worktree.remove()
      for (const what of ['that is gone', 'with nothing of its worktree left in it'] as const) {
        if (what !== 'that is gone') mkdirSync(folder)
        const now = (await runs()).length
        const no = await resume()
        await pause(400)
        check(!no.ok && no.why.trim().length > 3, `refuses in words to resume in a folder ${what}, ${where}`, no.ok ? 'it resumed.' : 'it gave no reason.')
        check((await runs()).length === now, `runs nothing in a folder ${what}, ${where}`, `the program ran in ${await cwds(now)}.`)
      }
      rmSync(folder, { recursive: true, force: true })
    }
    check(![...host.issued.values()].some((one) => real(one.project) === folder), `never takes the folder for a project, ${where}`, 'a place in the folder was issued to the host as one in a project there; the project is the one the start names.')
  } finally {
    await undo()
    for (const made of [link, empty, forged, scratch]) rmSync(made, { recursive: true, force: true })
    await worktree.remove()
  }
}

/** The `tasks.report` about a session, once it has reached the host. */
async function reported(options: Pick<AgentConformanceOptions, 'manifest' | 'reportWithinMs'>, host: FakeHost, session: string): Promise<Record<string, unknown> | undefined> {
  const until = Date.now() + (options.reportWithinMs ?? 15_000)
  for (;;) {
    const report = host.asked.find((one) => one.module === options.manifest.id && one.method === 'tasks.report' && one.params.session === session)?.params
    if (report || Date.now() >= until) return report
    await pause(100)
  }
}

/** 9. Every question asked of the host under a declared capability. */
function declaredChecks(manifest: AgentConformanceOptions['manifest'], host: FakeHost, check: Check): void {
  const uses = new Set(manifest.declares?.uses ?? [])
  const undeclared = [
    ...new Set(
      host.asked
        .filter((one) => one.module === manifest.id)
        .map((one) => one.method)
        .filter((method) => {
          const capability = (METHODS as Record<string, string>)[method]
          return capability !== undefined && !uses.has(capability)
        })
        .map((method) => `${method} (${(METHODS as Record<string, string>)[method]})`),
    ),
  ]
  check(undeclared.length === 0, 'asks the host only what its manifest declares', `its server asked ${undeclared.join(', ')} without declaring the capability in declares.uses; a host does not answer that.`)
}

/** `agentConformance`, throwing one error that lists every failure. For a test. */
export async function expectAgentConformance(options: AgentConformanceOptions): Promise<AgentConformance> {
  const said = await agentConformance(options)
  if (said.failures.length) throw new Error(`${options.manifest.id} fails the agent-module conformance:\n- ${said.failures.join('\n- ')}`)
  return said
}

/* ------------------------------------------------------------------------ *
 * 2.121.0. The agent-tasks view
 * ------------------------------------------------------------------------ */

/**
 * 2.121.0. What the view check needs: the module's manifest, a conversation it keeps that no task started, and
 * a way to show its `agent.tasks` view as a host frames it. Separate from `expectAgentConformance` (it is
 * `expectAgentConformance.view`), so a module that runs the shared check does not start failing before it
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
expectAgentConformance.view = expectAgentViewConformance

/* ------------------------------------------------------------------------ *
 * 2.122.0. Stopping a task's run
 * ------------------------------------------------------------------------ */

/**
 * 2.122.0. What the stop check needs: the module's manifest, its `start` and `stop` routes as a request from the
 * host reaches them, its program's stand-in, and whether the stand-in still runs a task's turn. Separate from
 * `expectAgentConformance` (it is `expectAgentConformance.stop`), so a module that runs the shared check does not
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
expectAgentConformance.stop = expectAgentStopConformance
