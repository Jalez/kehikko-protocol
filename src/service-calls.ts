import { z } from './zod.js'

import { LIMITS } from './limits.js'
import { plainWords, whySaid } from './plain.js'
import type { Plan } from './plan.js'
import { DRAFT_ID, agentTaskStartParams, agentTaskStartResult, agentTaskStopParams, agentTaskStopResult, serviceAskerSchema, serviceName, taskStepSchema, taskTaken, type AgentTaskStopResult, type Service, type ServiceAsker, type TaskStep } from './services.js'
import { EPIC_SLUG } from './ids.js'
import { sameSpace, spaceRefSchema } from './subtree.js'

/**
 * 2.116.0. A module calls another module's SERVICE through the host (`services.call`), by the service's
 * name and the operation's, and never learns which module answered. Only the host answers it: it relays
 * the call to the provider the person has in use, vouched as its own (`vouchHost`), with who asked as data
 * (`asker`). Shapes, the table of what is open, and the pure reading of a call; the relaying itself is
 * `relayServiceCall` in `/serve`. Design notes: docs/services.md, "A call through the host".
 */

/** A place token's spelling (`PLACE_TOKEN` in door.ts, which this file cannot import without a cycle). */
const TOKEN = /^[A-Za-z0-9_-]{22,64}$/

/** An operation's name: the key the service's descriptor gives it under. */
export const SERVICE_OP = /^[a-z][A-Za-z0-9]{0,31}$/

/** How many bytes a value is as JSON (UTF-8); `Infinity` for one that is not JSON. */
export function jsonBytes(value: unknown): number {
  try {
    const text = JSON.stringify(value)
    return text === undefined ? Infinity : new TextEncoder().encode(text).length
  } catch {
    return Infinity
  }
}

export { plainWords, whySaid }

const words = (most: number) =>
  z
    .string()
    .transform((text) => plainWords(text).trim())
    .pipe(z.string().min(1).max(most))

/* ---------------------------------------------------------------- what is open */

/** The longest brief a MODULE may have a task started with: what a person can read in a dialog. */
export const AGENT_TASK_CALL_BRIEF_MAX = 8000

/**
 * `agent.tasks.start` as a module calls it: these, and nothing else of it. `step` (2.117.0): the step of the
 * caller's OWN plan the task is for, its epic and its id and nothing more — the host writes whose plan it is
 * (`serviceRequest`) and declines one the caller's published plan does not have (`stepOfCall`).
 */
export const agentTaskCallBody = z
  .object({
    brief: words(AGENT_TASK_CALL_BRIEF_MAX),
    title: words(LIMITS.TITLE).refine((line) => !line.includes('\n') && !line.includes('\t'), { message: 'one line of text' }),
    step: taskStepSchema.omit({ module: true }).strict().optional(),
    /**
     * 2.138.0. The space the work is in, at any depth (`[]` is Root): the caller's own place or a space under it. The
     * host starts it in that space's worktree, held to the same guard every start is held to. `step` is its older
     * spelling; a body names one of the two.
     */
    space: spaceRefSchema.optional(),
    /** 2.126.0. A conversation that only reads (`PREPARE_SAYS`). Exactly `true`: anything else declines the call. */
    prepare: z.literal(true).optional(),
    /** 2.126.0. The caller's OWN draft it prepares: its id, and the epic when it is of an existing one's next steps. The host writes the module. Only with `prepare`, and not with `step`. */
    draft: z.object({ id: z.string().regex(DRAFT_ID), epic: z.string().regex(EPIC_SLUG).nullable().default(null) }).strict().optional(),
  })
  .refine((body) => body.draft === undefined || body.prepare === true, { message: 'a draft is prepared by a conversation that only reads', path: ['draft'] })
  .refine((body) => body.prepare === undefined || body.step === undefined, { message: 'a conversation that only reads is not started for a step: it prepares a draft', path: ['prepare'] })
  .refine((body) => body.space === undefined || body.step === undefined, { message: 'name the space, or (older) the step: not both', path: ['space'] })
  .refine((body) => body.prepare === undefined || body.space === undefined, { message: 'a conversation that only reads is not started in a space: it prepares a draft', path: ['prepare'] })
export type AgentTaskCallBody = z.infer<typeof agentTaskCallBody>

/** What a module is told of `agent.tasks.start`'s answer: not the conversation's id, which grants nothing it needs. */
export const agentTaskCallAnswer = agentTaskStartResult.pick({ outcome: true, pending: true, why: true })
export type AgentTaskCallAnswer = z.infer<typeof agentTaskCallAnswer>

/**
 * 2.125.0. `agent.tasks.stop` as a module calls it: the conversation THIS module started, named by the `session`
 * it knows it by, or by the step (`forStep`: an epic and a step's id, which a plan need not have any more: a
 * dropped step is the usual case) the host started it for. Exactly one. The host judges the ownership against its
 * own record of starts (`stopTarget`), and writes the project and the reason.
 */
export const agentTaskStopCallBody = z
  .object({
    session: z.string().trim().min(1).max(128).optional(),
    forStep: taskStepSchema.omit({ module: true }).strict().optional(),
    /** 2.126.0. Or by the id of the caller's own draft it was started for: the draft was closed. */
    forDraft: z.string().regex(DRAFT_ID).optional(),
    /** 2.138.0. Or by the space it was started in (the latest start there this module made). `forStep` is its older spelling. */
    forSpace: spaceRefSchema.optional(),
  })
  .refine((body) => [body.session, body.forStep, body.forDraft, body.forSpace].filter((one) => one !== undefined).length === 1, { message: 'name the conversation by its session, its space, its step or its draft: exactly one' })
export type AgentTaskStopCallBody = z.infer<typeof agentTaskStopCallBody>

/** 2.125.0. What a module is told of a stop, in `answer`: `stopped`, `cannot` (nothing can stop it here), `notYours` (this module did not start it). Always with `why`, in words. */
export const AGENT_TASK_STOP_CALL_OUTCOMES = ['stopped', 'cannot', 'notYours'] as const
export const agentTaskStopCallAnswer = z.object({
  outcome: z.enum(AGENT_TASK_STOP_CALL_OUTCOMES),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type AgentTaskStopCallAnswer = z.infer<typeof agentTaskStopCallAnswer>

/** What the provider is sent to stop a run: the host's own project, session and reason, and who asked. */
export const agentTaskStopRequest = agentTaskStopParams.extend({ asker: serviceAskerSchema.optional().catch(undefined) })

/** The words a stop is answered with when the host, and not the provider, says. */
export const STOP_SAYS = {
  stopped: 'Its conversation was stopped.',
  gone: 'Its conversation was no longer running.',
  notYours: 'Nothing was stopped: Kehikot did not start that conversation for this module. A module stops only what it started itself.',
  noStop: 'Nothing was stopped: the agent in use cannot stop a conversation yet.',
  cannot: 'It could not be stopped from here.',
  reason: 'The module that started it asked for it to stop.',
} as const

/** One operation a module may call. */
export interface ServiceOp {
  /** Which route of the provider's descriptor it is relayed to. 2.125.0; `start` before. */
  route?: 'start' | 'stop'
  /** What it does, for the host's dialog. */
  says: string
  /**
   * `person`: from a page only on a fresh press, and the host's own dialog shows the body EVERY time before
   * anything is relayed; from a server only for the conversation whose place token it passes, without
   * asking, within limits the host holds.
   */
  confirm: 'person'
  /**
   * The body fields the HOST says. A call whose body has one is declined: a caller can never choose them,
   * and is never left to think it did. They are refused whether or not this version sends them.
   */
  hostSays: readonly string[]
  /** What a caller says: the rest of the body, read with this. A key it does not know is left out. */
  body: z.ZodTypeAny
  /** What the provider is sent: the body, what the host says, and `asker`. */
  request: z.ZodTypeAny
  /** What of the provider's answer the caller is given: what this does not know is left out. */
  answer: z.ZodTypeAny
  /** 2.125.0. What the provider answers, when that is not what the caller is given (`told` turns one into the other). Default: `answer`. */
  provides?: z.ZodTypeAny
  told?: (provided: any) => unknown
}

/** Said by the host in every call, whatever the operation. */
const HOST_SAYS = ['asker', 'provider', 'project'] as const

/**
 * What a module may call, per service: a closed table, in code. A manifest opens nothing, an entry here
 * does, and whatever is not here is closed — `conversations.finder.bring`, every other operation of every
 * other service, and one this package has never heard of.
 */
export const SERVICE_OPS = {
  'agent.tasks': {
    start: {
      says: 'Starts a new conversation with an agent, fed this brief.',
      confirm: 'person',
      hostSays: [...HOST_SAYS, 'place', 'folder', 'branch', 'checkout'],
      body: agentTaskCallBody,
      request: agentTaskStartParams,
      answer: agentTaskCallAnswer,
    },
    stop: {
      route: 'stop',
      says: 'Stops a conversation this module started.',
      confirm: 'person',
      hostSays: [...HOST_SAYS, 'why'],
      body: agentTaskStopCallBody,
      request: agentTaskStopRequest,
      answer: agentTaskStopCallAnswer,
      provides: agentTaskStopResult,
      told: stopTold,
    },
  },
} as const satisfies Partial<Record<Service, Record<string, ServiceOp>>>

/**
 * 2.126.0. Whether a page's call is put to the person in the host's dialog. Every call is, but one: a stop `forDraft`
 * (the person closed the draft a conversation that only reads was preparing). It read and changed nothing, so stopping
 * it loses nothing the person kept, and a dialog to confirm closing what they just closed is clutter. The fresh press is
 * still required, and the host still holds it to its own record of starts (`stopTarget`). Pure.
 */
export function asksPerson(call: { service: string; op: string; body: Record<string, unknown> }): boolean {
  return !(call.service === 'agent.tasks' && call.op === 'stop' && typeof call.body.forDraft === 'string')
}

/** The operation, when a module may call it; null for every other one. */
export function openOp(service: string, op: string): ServiceOp | null {
  const ops = Object.hasOwn(SERVICE_OPS, service) ? (SERVICE_OPS as Record<string, Record<string, ServiceOp>>)[service]! : {}
  return Object.hasOwn(ops, op) ? ops[op]! : null
}

/** What a call of a closed operation is declined with. */
export const closedSaid = (service: string, op: string): string => `Kehikot does not relay ${service}.${op} for a module.`

/* ---------------------------------------------------------------- services.call */

/**
 * `services.call`'s params, from a module's page or server under `services:call`: the service, the
 * operation, and the operation's body. `token`: from a server only, the place token that came with the
 * request the call is for (the `kehikot-place` on its door's URL, any issuer's), which is who asks and
 * says the project; a question naming another project is declined.
 */
export const servicesCallParams = z.object({
  service: serviceName,
  op: z.string().regex(SERVICE_OP, 'an operation is one word'),
  body: z.record(z.string(), z.unknown()).refine((body) => jsonBytes(body) <= LIMITS.SERVICE_CALL_BYTES, { message: `the body is at most ${LIMITS.SERVICE_CALL_BYTES} bytes as JSON` }),
  token: z.string().regex(TOKEN).optional(),
})
export type ServicesCallParams = z.infer<typeof servicesCallParams>

/**
 * - `asked`: the host's dialog is open; whether it starts is the person's. This is the call's one answer:
 *   what they choose is not sent to the module.
 * - `answered`: the provider answered, in `answer` (the operation's own shape, whose outcome may be a no).
 * - `declined`: the host, or the provider, would not.
 * - `unavailable`: nothing here provides it, or what does gave no answer that could be used.
 */
export const SERVICE_CALL_OUTCOMES = ['asked', 'answered', 'declined', 'unavailable'] as const
export type ServiceCallOutcome = (typeof SERVICE_CALL_OUTCOMES)[number]

/** A call's answer. `why`, in words, whenever it is a no; `answer` only with `answered`. */
export const servicesCallResult = z
  .object({
    outcome: z.enum(SERVICE_CALL_OUTCOMES),
    why: z.string().max(LIMITS.REASON).default(''),
    answer: z.record(z.string(), z.unknown()).nullable().default(null),
  })
  .refine((said) => (said.outcome === 'answered') === (said.answer !== null), { message: 'an answer comes with `answered`, and only with it', path: ['answer'] })
  .refine((said) => (said.outcome !== 'declined' && said.outcome !== 'unavailable') || said.why.trim() !== '', { message: 'a no says why', path: ['why'] })
  .refine((said) => said.answer === null || jsonBytes(said.answer) <= LIMITS.SERVICE_CALL_BYTES, { message: `the answer is at most ${LIMITS.SERVICE_CALL_BYTES} bytes as JSON`, path: ['answer'] })
export type ServicesCallResult = z.infer<typeof servicesCallResult>

const no = (outcome: 'declined' | 'unavailable', why: string): ServicesCallResult => ({ outcome, why: whySaid(why, 'It gave no reason.'), answer: null })
/** A call declined, in words. */
export const callDeclined = (why: string): ServicesCallResult => no('declined', why)
/** A call nothing here could answer, in words. */
export const callUnavailable = (why: string): ServicesCallResult => no('unavailable', why)

/** How the call reached the host. `pressed`: the person pressed in that page just now. `placed`: the host knows the conversation the token names, and its place. */
export type ServiceCallFrom = { kind: 'page'; pressed: boolean } | { kind: 'server'; placed: boolean }

export type ServiceCallRead =
  | { ok: true; service: Service; op: string; spec: ServiceOp; body: Record<string, unknown>; next: 'ask' | 'relay' }
  | { ok: false; result: ServicesCallResult }

/** The words a call is declined with before anything is asked or relayed. */
export const SERVICE_CALL_SAYS = {
  malformed: 'That is not a call Kehikot can read: it names a service, an operation and a body.',
  tooLarge: `The body is larger than ${LIMITS.SERVICE_CALL_BYTES / 1024} KB, so it was not sent.`,
  noPress: 'Nothing was done: this takes a press in the module’s page, just before.',
  noPlace: 'Nothing was done: a module’s server may call this only for a conversation whose place Kehikot knows.',
  pageToken: 'Nothing was done: a page calls for the person, and passes no conversation’s token.',
  noStep: 'Nothing was done: the plan this module publishes has no such step.',
  none: 'Nothing on this computer that is in use provides that.',
  late: 'It did not answer in time, so it is not known whether it was done.',
  silent: 'It did not answer.',
  unreadable: 'It answered with something that cannot be read, so it is not known whether it was done.',
  oversized: 'It answered with more than can be taken, so it is not known whether it was done.',
} as const

/**
 * A call as a host reads it, before anything else is done with it: the shape and the size, that the
 * operation is open, who it came from, that the body says nothing the host says, and that it fits. `next`:
 * put it to the person (`ask`), or relay it once the host's limits allow (`relay`). Pure; never throws.
 */
export function readServiceCall(raw: unknown, from: ServiceCallFrom): ServiceCallRead {
  const declined = (why: string): ServiceCallRead => ({ ok: false, result: callDeclined(why) })
  const said = (raw && typeof raw === 'object' ? raw : {}) as { body?: unknown }
  if (said.body !== undefined && jsonBytes(said.body) > LIMITS.SERVICE_CALL_BYTES) return declined(SERVICE_CALL_SAYS.tooLarge)
  const params = servicesCallParams.safeParse(raw)
  if (!params.success) return declined(SERVICE_CALL_SAYS.malformed)
  const { service, op, body, token } = params.data
  const spec = openOp(service, op)
  if (!spec) return declined(closedSaid(service, op))
  if (from.kind === 'page') {
    if (token !== undefined) return declined(SERVICE_CALL_SAYS.pageToken)
    if (!from.pressed) return declined(SERVICE_CALL_SAYS.noPress)
  } else if (token === undefined || !from.placed) return declined(SERVICE_CALL_SAYS.noPlace)
  const forged = spec.hostSays.filter((key) => Object.hasOwn(body, key))
  if (forged.length) return declined(`The body says ${forged.join(', ')}, which is Kehikot’s to say. Leave ${forged.length === 1 ? 'it' : 'them'} out.`)
  const read = spec.body.safeParse(body)
  if (!read.success) return declined(`The body does not fit ${service}.${op}: ${String(read.error.issues[0]?.path[0] ?? 'body')}.`)
  return { ok: true, service: service as Service, op, spec, body: read.data as Record<string, unknown>, next: from.kind === 'page' ? 'ask' : 'relay' }
}

/**
 * 2.117.0. The step a call's body names, as the host takes it: one of the CALLING module's own plan, as it
 * publishes it now for the project the call is about (`plans`: that module's `epics` of `readPlans`; null when
 * it publishes none). `step` null: the body names none. Declined in words when the plan has no such step. Pure.
 */
export function stepOfCall(body: Record<string, unknown>, module: string, plans: Readonly<Record<string, Pick<Plan, 'steps'>>> | null | undefined): { ok: true; step: TaskStep | null } | { ok: false; result: ServicesCallResult } {
  if (body.step === undefined) return { ok: true, step: null }
  const step = taskStepSchema.safeParse({ ...(body.step as object | null), module })
  const plan = step.success && plans && Object.hasOwn(plans, step.data.epic) ? plans[step.data.epic] : undefined
  if (!step.success || !plan?.steps.some((one) => one.id === step.data.id)) return { ok: false, result: callDeclined(SERVICE_CALL_SAYS.noStep) }
  return { ok: true, step: step.data }
}

/**
 * What the provider is sent: the caller's body, then what the host says over it, then who asked. A `step` in
 * the body (2.117.0) is sent as the asker's own, whatever it says. `takes`: what the provider's descriptor
 * says it takes; what it does not (`folder`, `branch`) is not sent to it (`taskTaken`), and with no `takes`
 * given nothing of the kind is. Null when the rest does not fit the operation, which is the host's own mistake.
 */
export function serviceRequest(call: { spec: ServiceOp; body: Record<string, unknown> }, host: Record<string, unknown>, asker: ServiceAsker, takes: readonly string[] = []): Record<string, unknown> | null {
  const { step, draft } = call.body
  const own = {
    ...(step && typeof step === 'object' ? { step: { ...step, module: asker.module } } : {}),
    ...(draft && typeof draft === 'object' ? { draft: { ...draft, module: asker.module } } : {}),
  }
  /* 2.126.0: a start that only reads is never sent as one that writes. A provider that does not take `prepare` gets nothing (`prepareRefused` says why). */
  if (call.body.prepare !== undefined && !takes.includes('prepare')) return null
  /* 2.138.0: the space a provider is told is the one the HOST decided (`host.space`), never the caller's word for it. */
  const { space: _asked, ...body } = call.body
  const read = call.spec.request.safeParse(taskTaken({ ...body, ...own, ...host, asker }, takes))
  return read.success ? (read.data as Record<string, unknown>) : null
}

/**
 * A PROVIDER's answer as the caller is given it: read with what the provider answers (`provides`, else the
 * operation's own shape), turned by `told` where the two differ, and nothing beside it. Null when it is not one.
 */
export function serviceAnswer(spec: ServiceOp, answer: unknown): Record<string, unknown> | null {
  const read = (spec.provides ?? spec.answer).safeParse(answer)
  if (!read.success) return null
  return serviceGiven(spec, spec.told ? spec.told(read.data) : read.data)
}

/** An answer already in the shape the caller is given: the operation's, and nothing beside it. Null when it is not one. */
export function serviceGiven(spec: ServiceOp, answer: unknown): Record<string, unknown> | null {
  const read = spec.answer.safeParse(answer)
  return read.success && jsonBytes(read.data) <= LIMITS.SERVICE_CALL_BYTES ? (read.data as Record<string, unknown>) : null
}

/** 2.125.0. A provider's `stop` answer as the module is told it: `gone` (it forgot the run) is stopped, and a `cannot` always says why. */
export function stopTold(provided: AgentTaskStopResult): AgentTaskStopCallAnswer {
  if (provided.outcome === 'stopped') return { outcome: 'stopped', why: STOP_SAYS.stopped }
  if (provided.outcome === 'gone') return { outcome: 'stopped', why: STOP_SAYS.gone }
  return { outcome: 'cannot', why: whySaid(provided.why, STOP_SAYS.cannot) }
}

const stopAnswer = (answer: AgentTaskStopCallAnswer): ServicesCallResult => ({ outcome: 'answered', why: '', answer })
/** 2.125.0. A stop the host answers itself: the conversation is not one this module started. */
export const stopNotYours = (): ServicesCallResult => stopAnswer({ outcome: 'notYours', why: STOP_SAYS.notYours })
/** 2.125.0. A stop the host answers itself: the provider in use says no `stop` route. */
export const stopCannotNoRoute = (): ServicesCallResult => stopAnswer({ outcome: 'cannot', why: STOP_SAYS.noStop })

/** A conversation the host started for a module: its own record of starts (the host's `agent_starts`), as far as a stop reads it. */
export interface StartedRecord {
  /** The module that asked for it. A conversation a person started has no row at all. */
  module: string
  session: string
  /** The step it was started for, when it was. */
  step?: { epic: string; id: string } | null
  /** 2.126.0. The id of the draft it was started for, when it was. */
  draft?: string | null
  /** 2.138.0. The space it was started in, when the host knows (`[]` is Root). */
  space?: readonly string[] | null
}

/**
 * 2.125.0. WHICH conversation a module's `agent.tasks.stop` is for, and whether it may: only one this module
 * started, as the HOST's record of starts says (`starts`), never another module's and never one a person
 * started (it has no row). By `session`, by `forStep` (the latest start for that step) or (2.126.0) by `forDraft` (the
 * latest start for that draft of this module's). Anything else is
 * `notYours`, said in words; nothing is relayed. `module` is the one that asks as the host knows it. Pure.
 */
export function stopTarget(body: Record<string, unknown>, module: string, starts: readonly StartedRecord[]): { ok: true; session: string } | { ok: false; result: ServicesCallResult } {
  const own = starts.filter((one) => one.module === module)
  const found =
    typeof body.session === 'string'
      ? own.find((one) => one.session === body.session)
      : body.forStep
        ? own.findLast((one) => one.step?.epic === (body.forStep as TaskStep).epic && one.step?.id === (body.forStep as TaskStep).id)
        : typeof body.forDraft === 'string'
          ? own.findLast((one) => one.draft === body.forDraft)
          : Array.isArray(body.forSpace)
            ? own.findLast((one) => Array.isArray(one.space) && sameSpace(one.space, body.forSpace as string[]))
            : undefined
  return found ? { ok: true, session: found.session } : { ok: false, result: stopNotYours() }
}

/** `services.call`'s answer read by the module that asked: never throws, and an answer that does not fit the operation is `unavailable`. */
export function serviceCalled(service: string, op: string, data: unknown): ServicesCallResult {
  const read = servicesCallResult.safeParse(data)
  if (!read.success) return callUnavailable('Kehikot answered with something of another shape.')
  if (read.data.answer === null) return read.data
  const spec = openOp(service, op)
  const answer = spec ? serviceGiven(spec, read.data.answer) : read.data.answer
  return answer ? { ...read.data, answer } : callUnavailable('Kehikot answered with something of another shape.')
}

/* ---------------------------------------------------------------- the provider's side */

/** Who a relayed request says asked, or null: the host itself did. Data to record, never a reason to allow anything: the host's pass (`vouchHost`) is that. */
export function askerIn(body: unknown): ServiceAsker | null {
  const asker = body && typeof body === 'object' ? (body as { asker?: unknown }).asker : undefined
  const read = serviceAskerSchema.safeParse(asker)
  return read.success ? read.data : null
}

/**
 * Why a provider refuses a request it got for this operation, or null: the operation is not open to modules
 * and the request says a module asked (an `asker` of any kind). A host that keeps the table never sends one.
 */
export function refuseRelayed(service: string, op: string, body: unknown): string | null {
  if (openOp(service, op)) return null
  const said = body && typeof body === 'object' ? (body as { asker?: unknown }).asker : undefined
  return said === undefined || said === null ? null : 'Only Kehikot itself may ask this, and not for a module.'
}
