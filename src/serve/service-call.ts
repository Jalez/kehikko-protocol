import { launchHeaders } from './secret.js'
import { LIMITS } from '../limits.js'
import {
  SERVICE_CALL_SAYS,
  callDeclined,
  callUnavailable,
  plainWords,
  serviceAnswer,
  serviceCalled,
  type ServiceOp,
  type ServicesCallResult,
} from '../service-calls.js'
import { HOST_CALLER, SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, servicePath } from '../services.js'
import { askHost } from './ask.js'

/**
 * 2.116.0. `services.call` from a module's SERVER, and the host's relaying of one. Node-only, like the rest
 * of `/serve`. The shapes are `service-calls.ts`; design notes: docs/services.md, "A call through the host".
 */

export interface CallThroughHostOptions {
  /** This module's id: who asks. It declares `services:call`. */
  module: string
  /** The place token that came with the request this call is for: the conversation that asks. */
  token: string
  env?: Record<string, string | undefined>
  timeoutMs?: number
  fetch?: typeof fetch
}

/**
 * Call another module's service through the host, for the conversation a token names. Answers what became
 * of it, always in words when it is a no (a Kehikot before 2.116.0, too); never throws. Ask once: a call that
 * was `unavailable` because nothing answered in time may have been done.
 */
export async function callService(service: string, op: string, body: Record<string, unknown>, options: CallThroughHostOptions): Promise<ServicesCallResult> {
  const asked = await askHost(
    'services.call',
    { service, op, body, token: options.token },
    { module: options.module, timeoutMs: options.timeoutMs ?? LIMITS.SERVICE_CALL_MS, ...(options.env ? { env: options.env } : {}), ...(options.fetch ? { fetch: options.fetch } : {}) },
  )
  if (asked.ok) return serviceCalled(service, op, asked.data)
  return asked.refused === 'grant' ? callDeclined(asked.why) : callUnavailable(asked.why)
}

export interface RelayOptions {
  /** The provider in use: its registered origin, and the route its descriptor gives the operation. */
  origin: string
  path: string
  spec: ServiceOp
  /** What it is sent (`serviceRequest`), and the pass the host minted for this one call. */
  request: Record<string, unknown>
  pass: string
  timeoutMs?: number
  fetch?: typeof fetch
}

/** What a relayed call came to: what the caller is told, and the provider's whole answer for the host's own records. */
export interface Relayed {
  result: ServicesCallResult
  whole: unknown
}

/**
 * The HOST's relaying of one call: posted to the provider as the host's own (`vouchHost`), and read within
 * `LIMITS.SERVICE_CALL_PROVIDER_MS` and `LIMITS.SERVICE_CALL_BYTES`. One answer: what comes later, or more of
 * it, changes nothing. Its words never say where the provider is, who it is, or what failed in a program's
 * terms; a provider's own refusal is said in the provider's words. Follows no redirect. Never throws.
 */
export async function relayServiceCall(options: RelayOptions): Promise<Relayed> {
  const out = (result: ServicesCallResult, whole: unknown = null): Relayed => ({ result, whole })
  let url: string
  try {
    if (!servicePath.safeParse(options.path).success) return out(callUnavailable(SERVICE_CALL_SAYS.silent))
    url = `${new URL(options.origin).origin}${options.path}`
  } catch {
    return out(callUnavailable(SERVICE_CALL_SAYS.silent))
  }
  const control = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<Relayed>((done) => {
    timer = setTimeout(() => {
      done(out(callUnavailable(SERVICE_CALL_SAYS.late)))
      control.abort()
    }, options.timeoutMs ?? LIMITS.SERVICE_CALL_PROVIDER_MS)
  })
  const asked = (async (): Promise<Relayed> => {
    try {
      const response = await (options.fetch ?? fetch)(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: options.pass, ...launchHeaders() },
        body: JSON.stringify(options.request),
        redirect: 'error',
        signal: control.signal,
      })
      const text = await bounded(response, LIMITS.SERVICE_CALL_BYTES, control)
      if (text === null) return out(callUnavailable(SERVICE_CALL_SAYS.oversized))
      let body: unknown
      try {
        body = JSON.parse(text)
      } catch {
        return out(callUnavailable(SERVICE_CALL_SAYS.unreadable))
      }
      if (!response.ok) return out(callDeclined(refusalIn(body)))
      const answer = serviceAnswer(options.spec, body)
      return answer ? out({ outcome: 'answered', why: '', answer }, body) : out(callUnavailable(SERVICE_CALL_SAYS.unreadable))
    } catch {
      return out(callUnavailable(SERVICE_CALL_SAYS.silent))
    }
  })()
  try {
    return await Promise.race([asked, late])
  } finally {
    clearTimeout(timer)
  }
}

/** A provider's refusal in its own words, or that it gave none. */
function refusalIn(body: unknown): string {
  const said = body && typeof body === 'object' ? (body as { why?: unknown; error?: unknown }) : {}
  for (const one of [said.why, said.error]) if (typeof one === 'string' && plainWords(one).trim()) return one
  return 'It would not, and gave no reason.'
}

/** A response's text, or null when it is more than `most` bytes: read no further than that. */
async function bounded(response: Response, most: number, control: AbortController): Promise<string | null> {
  if (!response.body) return ''
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > most) {
      control.abort()
      void reader.cancel().catch(() => undefined)
      return null
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}
