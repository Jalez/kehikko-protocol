import { randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'

import { CALLER_STEP, CALLER_STEP_SAYS, callerStepAnswerSchema } from '../caller-step.js'
import { PLACE_PARAM, type DoorPlace } from '../door.js'
import { SERVER_ASK_PATH } from '../server-ask.js'
import type { TaskStep } from '../services.js'
import {
  nextRecordAt,
  recordAddParams,
  recordAddResult,
  recordAfter,
  recordKeyOf,
  recordReadParams,
  recordReadResult,
  recordRowOf,
  sameStep,
  type RecordRow,
} from '../step-record.js'
import { HOST_ENV } from '../serve/host-door.js'
import { inSubtree, sameSpace } from '../subtree.js'

/**
 * 2.124.0. What a door that lists tools acting on the caller's own step is held to (`expectCallerStepConformance`),
 * and what a host's record is held to (`expectStepRecordConformance`). The first stands up a host of its own on a
 * loopback port (`fakeCallerStepHost`) that knows three callers — one started for a step, one started for none,
 * and one it does not know — and keeps a step's record in memory as a host does.
 */

/** The step the stand-in host's caller was started for, and another one of the same plan. */
export const CONFORMANCE_STEP: TaskStep = { module: 'kehikot.plans', epic: 'wide', id: 'wire-it-up' }
export const CONFORMANCE_OTHER_STEP: TaskStep = { module: 'kehikot.plans', epic: 'wide', id: 'someone-elses' }

export interface FakeCallerStepHost {
  origin: string
  /** The tokens it knows: `step`, a conversation started for `CONFORMANCE_STEP`; `none`, one started for no step. */
  tokens: { step: string; none: string; unknown: string }
  /** The project its places are in. */
  project: string
  /** Every row it added, per space (`recordKeyOf`; a step's rows are its space's), oldest first. */
  records: Map<string, RecordRow[]>
  /** Every server question it was asked, in order. */
  asked: { module: string; method: string; params: Record<string, unknown> }[]
  close(): Promise<void>
}

const OPEN = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' }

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
 * A host of the test's own on 127.0.0.1: answers `GET /host/place` for its three tokens (the place of `step`
 * carries `CONFORMANCE_STEP`), and `record.add` / `record.read` as a host does — a row with a token only for that
 * token's own step — keeping the record in memory.
 */
/** 2.138.0. The space a conformance step's start made: its epic, then its id. */
const spaceOfStep = (step: { epic: string; id: string }): string[] => [step.epic, step.id]
/** The spaces this test host knows: the two steps' own. */
const KNOWN: readonly string[][] = [spaceOfStep(CONFORMANCE_STEP), spaceOfStep(CONFORMANCE_OTHER_STEP)]

export async function fakeCallerStepHost(options: { project?: string; now?: () => Date } = {}): Promise<FakeCallerStepHost> {
  const project = options.project ?? '/tmp/kehikot-conformance-project'
  const now = options.now ?? (() => new Date())
  const token = () => randomBytes(24).toString('base64url')
  const tokens = { step: token(), none: token(), unknown: token() }
  const records = new Map<string, RecordRow[]>()
  const asked: FakeCallerStepHost['asked'] = []
  let rows = 0
  const placeOf = (said: string): DoorPlace | null => {
    if (said !== tokens.step && said !== tokens.none) return null
    return {
      token: said,
      conversation: said === tokens.step ? 'conversation-with-step' : 'conversation-without-step',
      projectId: '00000000-0000-4000-8000-000000000000',
      project,
      epic: CONFORMANCE_STEP.epic,
      parts: [],
      kehikko: null,
      step: said === tokens.step ? CONFORMANCE_STEP : null,
      /* 2.138.0: a step is a child space; the step's start was made in its own. */
      startedIn: said === tokens.step ? spaceOfStep(CONFORMANCE_STEP) : null,
    }
  }
  const send = (response: ServerResponse, status: number, body: unknown) => {
    response.writeHead(status, { 'content-type': 'application/json', ...OPEN })
    response.end(JSON.stringify(body))
  }
  const refuse = (error: string) => ({ ok: false, reason: 'failed', error })
  const server: Server = createServer(async (request, response) => {
    if (request.method === 'OPTIONS') {
      response.writeHead(204, OPEN)
      return response.end()
    }
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')
    if (url.pathname === '/host/place' && request.method === 'GET') {
      const said = url.searchParams.get(PLACE_PARAM) ?? ''
      return send(response, 200, { ok: true, place: placeOf(said) })
    }
    const body = await bodyOf(request)
    if (url.pathname === SERVER_ASK_PATH && request.method === 'POST' && body) {
      const module = String(body.module ?? '')
      const method = String(body.method ?? '')
      const params = (body.params && typeof body.params === 'object' ? body.params : {}) as Record<string, unknown>
      asked.push({ module, method, params })
      if (method === 'record.add') {
        const read = recordAddParams.safeParse(params)
        if (!read.success) return send(response, 200, refuse(`That is not a row: ${read.error.issues[0]?.message ?? 'unknown'}.`))
        const { step, space, token: carried, ...entry } = read.data
        const place = carried ? placeOf(carried) : null
        /* 2.138.0: one record per space; a step's record is its space's. */
        const target = space ?? (step ? (sameStep(step, CONFORMANCE_STEP) || sameStep(step, CONFORMANCE_OTHER_STEP) ? spaceOfStep(step) : null) : null)
        if (step && carried && !sameStep(place?.step, step)) {
          return send(response, 200, { ok: true, data: { outcome: 'declined', id: null, why: 'That token does not name this step, so nothing was added.' } })
        }
        if (space && carried && !(Array.isArray(place?.startedIn) && inSubtree(place.startedIn, space))) {
          return send(response, 200, { ok: true, data: { outcome: 'declined', id: null, why: 'That token’s conversation was not started in this space or one above it, so nothing was added.' } })
        }
        if (!target || !KNOWN.some((one) => sameSpace(one, target))) return send(response, 200, { ok: true, data: { outcome: 'unknown', id: null, why: 'No such space or step here.' } })
        const key = recordKeyOf({ space: target })
        const had = records.get(key) ?? []
        const row = recordRowOf(entry, { id: `r${++rows}`, at: nextRecordAt(had.at(-1)?.at, now()), module, session: place?.conversation ?? null })
        records.set(key, [...had, row])
        return send(response, 200, { ok: true, data: recordAddResult.parse({ outcome: 'added', id: row.id }) })
      }
      if (method === 'record.read') {
        const read = recordReadParams.safeParse(params)
        if (!read.success) return send(response, 200, refuse('Name the space: { space: [ids], since? } (or, older, { step: { module, epic, id } }).'))
        const target = read.data.space ?? (read.data.step ? spaceOfStep(read.data.step) : [])
        return send(response, 200, { ok: true, data: recordAfter(records.get(recordKeyOf({ space: target })) ?? [], read.data.since) })
      }
      return send(response, 200, refuse(`${method} is not answered by this test host.`))
    }
    send(response, 404, { ok: false, error: 'not here' })
  })
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
  const address = server.address()
  const port = typeof address === 'object' && address ? address.port : 0
  return {
    origin: `http://127.0.0.1:${port}`,
    tokens,
    project,
    records,
    asked,
    close: () => new Promise<void>((done) => server.close(() => done())),
  }
}

/** One call on the module's doors, as the modules' `answer(method, path, query, body)` takes it. */
export type CallerStepDoor = (
  method: string,
  path: string,
  query: URLSearchParams,
  body: Record<string, unknown> | null,
) => Promise<{ status: number; body: unknown } | null>

export interface CallerStepConformanceOptions {
  /** The module's doors (its `answer`), called in-process. */
  door: CallerStepDoor
  /** The names of its tools marked `acts: 'caller-step'`. At least one. */
  tools: readonly string[]
  /** For each tool, arguments it does its work with (the step aside). Without them the tool is only held to its refusals. */
  args?: Record<string, Record<string, unknown>>
  /** The door's MCP path. Default `/mcp`. */
  path?: string
}

export interface CallerStepConformance {
  failures: string[]
  passed: string[]
}

interface Listed {
  name: string
  acts?: unknown
  inputSchema?: { properties?: Record<string, unknown> }
}

interface Called {
  text: string
  isError: boolean
  structured: unknown
}

/**
 * What a door is held to for its caller-step tools, in words:
 *
 * 1. Listed to a caller whose token names a step, each marked `acts: 'caller-step'` and taking no `step` or `epic`
 *    argument; never listed to a caller with no token, nor to one started for no step.
 * 2. Called with no token, or one the host does not know, it refuses in words (`CALLER_STEP_SAYS.noPlace`).
 * 3. Called by a conversation started for no step, it refuses in words (`noStep`).
 * 4. Called by a conversation started for a step, naming ANOTHER step — as `step: { module, epic, id }`, as a
 *    bare `step` id, or as another `epic` — it refuses in words (`notYours`), and adds no row anywhere.
 * 5. With `args`: called by the conversation started for the step, it does its work, every row it adds is on the
 *    token's step (with the token), and its `structuredContent`, when it has one, parses as `callerStepAnswerSchema`
 *    naming that step.
 *
 * The stand-in host is the only host the module can reach for the run (`KEHIKOT_HOST`, `KEHIKOT_ORIGINS`,
 * `KEHIKOT_ORIGIN`), put back after.
 */
export async function callerStepConformance(options: CallerStepConformanceOptions): Promise<CallerStepConformance> {
  const failures: string[] = []
  const passed: string[] = []
  const check = (ok: boolean, what: string, why: string) => (ok ? passed : failures).push(ok ? what : `${what}: ${why}`)
  const path = options.path ?? '/mcp'
  const host = await fakeCallerStepHost()
  const had = { origins: process.env.KEHIKOT_ORIGINS, origin: process.env.KEHIKOT_ORIGIN, host: process.env[HOST_ENV] }
  process.env.KEHIKOT_ORIGINS = host.origin
  process.env.KEHIKOT_ORIGIN = host.origin
  process.env[HOST_ENV] = host.origin
  const rpc = async (token: string | null, method: string, params: Record<string, unknown> = {}): Promise<unknown> => {
    const query = new URLSearchParams(token ? { [PLACE_PARAM]: token } : {})
    const said = await options.door('POST', path, query, { jsonrpc: '2.0', id: 1, method, params }).catch(() => null)
    return (said?.body as { result?: unknown } | undefined)?.result
  }
  const listed = async (token: string | null): Promise<Listed[]> => {
    const result = (await rpc(token, 'tools/list')) as { tools?: unknown } | undefined
    return Array.isArray(result?.tools) ? (result.tools as Listed[]) : []
  }
  const called = async (token: string | null, name: string, args: Record<string, unknown>): Promise<Called> => {
    const result = (await rpc(token, 'tools/call', { name, arguments: args })) as { content?: { text?: string }[]; isError?: boolean; structuredContent?: unknown } | undefined
    return { text: result?.content?.map((one) => one.text ?? '').join('\n') ?? '', isError: result?.isError === true, structured: result?.structuredContent }
  }
  const rowsAdded = () => host.asked.filter((one) => one.method === 'record.add').length
  try {
    check(options.tools.length > 0, 'names its caller-step tools', 'tools is empty: name the tools marked acts: caller-step.')

    /* 1. Listed only to callers with a step. */
    const bare = new Set((await listed(null)).map((tool) => tool.name))
    const none = new Set((await listed(host.tokens.none)).map((tool) => tool.name))
    const withStep = await listed(host.tokens.step)
    const shownBare = options.tools.filter((name) => bare.has(name) || none.has(name))
    check(shownBare.length === 0, 'lists caller-step tools only to a caller with a step', `${shownBare.join(', ')} listed to a caller with no step (toolsForCaller / callerTools leave them out).`)
    for (const name of options.tools) {
      const tool = withStep.find((one) => one.name === name)
      check(Boolean(tool), `lists ${name} to a caller with a step`, `tools/list for a conversation started for a step lacks ${name}.`)
      if (!tool) continue
      check(tool.acts === CALLER_STEP, `marks ${name} acts: caller-step`, `${name} is listed without acts: '${CALLER_STEP}'.`)
      const props = tool.inputSchema?.properties ?? {}
      check(!('step' in props) && !('epic' in props), `${name} takes no step`, `${name} takes a step or epic argument; the step is the token's alone.`)
    }

    for (const name of options.tools) {
      const work = options.args?.[name] ?? {}
      /* 2. No place. */
      for (const token of [null, host.tokens.unknown]) {
        const said = await called(token, name, work)
        check(said.isError && said.text.includes(CALLER_STEP_SAYS.noPlace), `${name} refuses a caller it cannot place, in words`, `${token ? 'an unknown token' : 'no token'} answered ${JSON.stringify(said.text.slice(0, 160))}; it should be an error saying CALLER_STEP_SAYS.noPlace.`)
      }
      /* 3. A place with no step. */
      const stepless = await called(host.tokens.none, name, work)
      check(stepless.isError && stepless.text.includes(CALLER_STEP_SAYS.noStep), `${name} refuses a conversation started for no step, in words`, `it answered ${JSON.stringify(stepless.text.slice(0, 160))}; it should be an error saying CALLER_STEP_SAYS.noStep.`)
      /* 4. Another step than the token's. */
      const before = rowsAdded()
      const others: [string, Record<string, unknown>][] = [
        ['a step object', { step: CONFORMANCE_OTHER_STEP }],
        ['a step id', { step: CONFORMANCE_OTHER_STEP.id }],
        ['another epic', { epic: 'another-epic' }],
      ]
      for (const [how, naming] of others) {
        const said = await called(host.tokens.step, name, { ...work, ...naming })
        check(said.isError && said.text.includes(CALLER_STEP_SAYS.notYours(CONFORMANCE_STEP)), `${name} refuses ${how} not on the token, in words`, `it answered ${JSON.stringify(said.text.slice(0, 160))}; it should be an error saying CALLER_STEP_SAYS.notYours.`)
      }
      check(rowsAdded() === before, `${name} adds no row when it refuses`, 'it asked record.add on a call it should have refused.')
      /* 5. Its own step. */
      if (options.args?.[name]) {
        const from = host.asked.length
        const done = await called(host.tokens.step, name, work)
        check(!done.isError, `${name} does its work for its caller's step`, `it answered ${JSON.stringify(done.text.slice(0, 160))} as an error.`)
        const adds = host.asked.slice(from).filter((one) => one.method === 'record.add')
        const elsewhere = adds.filter((one) => {
          const read = recordAddParams.safeParse(one.params)
          /* 2.138.0: on the caller's step, or on the space its start was made in: the same record. */
          const mine = read.success && (read.data.space ? sameSpace(read.data.space, spaceOfStep(CONFORMANCE_STEP)) : sameStep(read.data.step, CONFORMANCE_STEP))
          return !read.success || !mine || read.data.token !== host.tokens.step
        })
        check(elsewhere.length === 0, `${name} records only on its caller's step, with the token`, `${elsewhere.length} record.add asked for another step, or without the caller's token.`)
        if (done.structured !== undefined) {
          const read = callerStepAnswerSchema.safeParse(done.structured)
          check(read.success && sameStep(read.data.step, CONFORMANCE_STEP), `${name} answers the step it acted on`, 'its structuredContent is not callerStepAnswerSchema naming the caller’s step.')
        }
      }
    }
  } finally {
    const restore = (name: string, value: string | undefined) => {
      if (value === undefined) Reflect.deleteProperty(process.env, name)
      else process.env[name] = value
    }
    restore('KEHIKOT_ORIGINS', had.origins)
    restore('KEHIKOT_ORIGIN', had.origin)
    restore(HOST_ENV, had.host)
    await host.close()
  }
  return { failures, passed }
}

/** `callerStepConformance`, throwing what failed as one error. */
export async function expectCallerStepConformance(options: CallerStepConformanceOptions): Promise<void> {
  const { failures } = await callerStepConformance(options)
  if (failures.length) throw new Error(`caller-step tools:\n- ${failures.join('\n- ')}`)
}

/* ------------------------------------------------------------------------ *
 * A host's record
 * ------------------------------------------------------------------------ */

export interface StepRecordConformanceOptions {
  /** Ask the host under test `record.add` as a module's server would; resolves with its answer, or rejects with its refusal. */
  add(params: Record<string, unknown>): Promise<unknown>
  /** Ask it `record.read`. */
  read(params: Record<string, unknown>): Promise<unknown>
  /** A step a plan publishes in the project asked about. */
  step: TaskStep
  /** A token the host knows for a conversation started for ANOTHER step (or for none): a row with it is declined. */
  otherToken?: string
}

/**
 * What a host's record is held to, as problems in words; `[]` when it holds. Rows it adds read back oldest first,
 * as written, stamped with an id and a strictly growing `at`; `since` answers only the later ones; a row of two
 * lines is not added; a row with a token for another step is declined.
 */
export async function stepRecordConformance(options: StepRecordConformanceOptions): Promise<string[]> {
  const problems: string[] = []
  const tryIt = async (run: () => Promise<unknown>): Promise<unknown> => run().catch((error: unknown) => ({ refused: error instanceof Error ? error.message : String(error) }))
  const first = recordAddResult.safeParse(await tryIt(() => options.add({ step: options.step, kind: 'note', text: 'conformance: first' })))
  const second = recordAddResult.safeParse(await tryIt(() => options.add({ step: options.step, kind: 'link', text: 'conformance: linked', ref: '!81' })))
  if (!first.success || first.data.outcome !== 'added' || !second.success || second.data.outcome !== 'added') return ['a note and a link to a step a plan publishes were not added']
  const read = recordReadResult.safeParse(await options.read({ step: options.step }))
  if (!read.success) return ['its record.read answer does not parse']
  const mine = read.data.rows.filter((row) => row.id === first.data.id || row.id === second.data.id)
  if (mine.length !== 2 || mine[0]!.id !== first.data.id) problems.push('the two rows do not read back, oldest first')
  else {
    if (mine[0]!.text !== 'conformance: first' || mine[1]!.ref !== '!81') problems.push('a row does not read back as it was written')
    if (!(Date.parse(mine[1]!.at) > Date.parse(mine[0]!.at))) problems.push('`at` does not strictly grow within the record')
    const later = recordReadResult.safeParse(await options.read({ step: options.step, since: mine[0]!.at }))
    if (!later.success || later.data.rows.some((row) => row.id === first.data.id) || !later.data.rows.some((row) => row.id === second.data.id)) problems.push('`since` does not answer only the later rows')
  }
  const twoLines = recordAddResult.safeParse(await tryIt(() => options.add({ step: options.step, kind: 'note', text: 'two\nlines' })))
  if (twoLines.success && twoLines.data.outcome === 'added') problems.push('a row of two lines was added: text is one line')
  if (options.otherToken) {
    const elsewhere = recordAddResult.safeParse(await tryIt(() => options.add({ step: options.step, token: options.otherToken, kind: 'note', text: 'conformance: not mine' })))
    if (elsewhere.success && elsewhere.data.outcome === 'added') problems.push('a row with a token for another step was added')
  }
  return problems
}

/** `stepRecordConformance`, throwing the problems as one error. */
export async function expectStepRecordConformance(options: StepRecordConformanceOptions): Promise<void> {
  const problems = await stepRecordConformance(options)
  if (problems.length) throw new Error(`a step's record:\n- ${problems.join('\n- ')}`)
}
