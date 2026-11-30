import { z } from 'zod'

import { LIMITS } from './limits.js'
import { agentTaskStartParams, agentTaskStartResult, serviceAskerSchema, serviceName, type Service, type ServiceAsker } from './services.js'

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

/**
 * Text somebody else wrote as a person is shown it and as it is sent on: the same text. Line breaks and
 * tabs stay; what is not seen but is read (control characters, marks that turn the reading direction
 * round, tag characters, zero-width spaces, halves of characters) is taken out. The joiners that scripts
 * and emoji need stay.
 */
export function plainWords(text: string): string {
  return text
    .replace(/\r\n?|[\x85\u2028\u2029]/g, '\n')
    .replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\xad\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]/g, '')
    .replace(/[\u{e0000}-\u{e0fff}]/gu, '')
    .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
}

const words = (most: number) =>
  z
    .string()
    .transform((text) => plainWords(text).trim())
    .pipe(z.string().min(1).max(most))

/* ---------------------------------------------------------------- what is open */

/** The longest brief a MODULE may have a task started with: what a person can read in a dialog. */
export const AGENT_TASK_CALL_BRIEF_MAX = 8000

/** `agent.tasks.start` as a module calls it: these two, and nothing else of it. */
export const agentTaskCallBody = z.object({ brief: words(AGENT_TASK_CALL_BRIEF_MAX), title: words(LIMITS.TITLE).refine((line) => !line.includes('\n') && !line.includes('\t'), { message: 'one line of text' }) })
export type AgentTaskCallBody = z.infer<typeof agentTaskCallBody>

/** What a module is told of `agent.tasks.start`'s answer: not the conversation's id, which grants nothing it needs. */
export const agentTaskCallAnswer = agentTaskStartResult.pick({ outcome: true, pending: true, why: true })
export type AgentTaskCallAnswer = z.infer<typeof agentTaskCallAnswer>

/** One operation a module may call. */
export interface ServiceOp {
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
  },
} as const satisfies Partial<Record<Service, Record<string, ServiceOp>>>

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

/** A sentence somebody else wrote, as a `why`: one line, seen as it is read, not over `LIMITS.REASON`. */
export function whySaid(text: unknown, otherwise: string): string {
  const said = typeof text === 'string' ? plainWords(text).replace(/\s+/g, ' ').trim() : ''
  const chosen = said || otherwise
  return chosen.length <= LIMITS.REASON ? chosen : `${plainWords(chosen.slice(0, LIMITS.REASON - 1))}…`
}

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
 * What the provider is sent: the caller's body, then what the host says over it, then who asked. Null when
 * that does not fit the operation, which is the host's own mistake.
 */
export function serviceRequest(call: { spec: ServiceOp; body: Record<string, unknown> }, host: Record<string, unknown>, asker: ServiceAsker): Record<string, unknown> | null {
  const read = call.spec.request.safeParse({ ...call.body, ...host, asker })
  return read.success ? (read.data as Record<string, unknown>) : null
}

/** A provider's answer as the caller is given it: the operation's shape and nothing beside it. Null when it is not one. */
export function serviceAnswer(spec: ServiceOp, answer: unknown): Record<string, unknown> | null {
  const read = spec.answer.safeParse(answer)
  return read.success && jsonBytes(read.data) <= LIMITS.SERVICE_CALL_BYTES ? (read.data as Record<string, unknown>) : null
}

/** `services.call`'s answer read by the module that asked: never throws, and an answer that does not fit the operation is `unavailable`. */
export function serviceCalled(service: string, op: string, data: unknown): ServicesCallResult {
  const read = servicesCallResult.safeParse(data)
  if (!read.success) return callUnavailable('Kehikot answered with something of another shape.')
  if (read.data.answer === null) return read.data
  const spec = openOp(service, op)
  const answer = spec ? serviceAnswer(spec, read.data.answer) : read.data.answer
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
