import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import { messagePeekParams, messagePeekResult, messageReadResult, SERVER_METHODS, SERVER_METHOD_SINCE, type AgentMessage, type MessageReadResult, type WakeReader } from '../src/index.js'
import { knockNames, messageDelivery, tokenName, type askHost, type DeliverySession } from '../src/serve/index.js'

/**
 * 2.163.0: `messages.peek` reads what several sessions may read in ONE question, so a module that lists its sessions
 * (at start, after a knock naming several, at the safety interval) asks the host once, and the host checks its pass
 * once — not once per session. And `tokenName`: the one name both sides hold for every armed session, so a knock
 * names a session the module can find whatever id each side keeps it by.
 */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')
const YOU: WakeReader = { module: 'kehikot.claude', session: 'me-1', place: { epic: 'methods', parts: [], kehikko: 'writing' } }
const token = (n: number) => String(n).padStart(2, '0').repeat(16)
const sessions: DeliverySession[] = Array.from({ length: 19 }, (_, n) => ({ key: `sess-${n}`, token: token(n), own: true, state: 'busy', wake: true, act: false }))
const empty = (): MessageReadResult => messageReadResult.parse({ messages: [], unread: 0, you: YOU })
const message = (id: number, body: string): AgentMessage =>
  ({ id, at: new Date(1000 + id).toISOString(), from: { module: 'kehikot.codex', session: 'other', place: { epic: 'methods', parts: [], kehikko: 'other' } }, to: { session: { module: 'kehikot.claude', session: 'me-1' } }, body, person: false }) as unknown as AgentMessage

type Asked = { method: string; params: Record<string, unknown> }

function rig(answer: (method: string, params: Record<string, unknown>) => unknown, more: Partial<Parameters<typeof messageDelivery>[0]> = {}) {
  const asked: Asked[] = []
  const asker = (async (method: string, params: Record<string, unknown>) => {
    asked.push({ method, params })
    return answer(method, params)
  }) as unknown as typeof askHost
  const delivery = messageDelivery({ module: 'kehikot.claude', sessions: () => sessions, type: () => true, asker, ...more })
  return { delivery, asked }
}

const peekAnswer = (tokens: string[]) => ({ ok: true, data: messagePeekResult.parse({ reads: tokens.map((one) => ({ token: one, ok: true, data: empty() })) }) })

describe('2.163.0', () => {
  test('the changelog says it', () => {
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.163.0')
  })

  test('messages.peek is a server method, since 2.163.0, taking up to 128 tokens', () => {
    expect(SERVER_METHODS).toContain('messages.peek')
    expect(SERVER_METHOD_SINCE['messages.peek']).toBe('2.163.0')
    expect(messagePeekParams.parse({ tokens: [token(1)] }).limit).toBeGreaterThan(0)
    expect(() => messagePeekParams.parse({ tokens: [] })).toThrow()
    expect(() => messagePeekParams.parse({ tokens: Array.from({ length: 129 }, (_, n) => token(n % 100)) })).toThrow()
  })

  test('a token not read says why, beside the ones that were', () => {
    const parsed = messagePeekResult.parse({ reads: [{ token: token(1), ok: true, data: empty() }, { token: token(2), ok: false, why: 'no session behind this token' }] })
    expect(parsed.reads.map((one) => one.ok)).toEqual([true, false])
  })
})

describe('listing nineteen sessions asks the host once', () => {
  test('the first look: one messages.peek naming all nineteen, no messages.read', async () => {
    const r = rig((method, params) => (method === 'messages.peek' ? peekAnswer(params.tokens as string[]) : { ok: false, why: 'no' }))
    await r.delivery.look()
    expect(r.asked.map((one) => one.method)).toEqual(['messages.peek'])
    expect(r.asked[0]!.params.tokens).toEqual(sessions.map((one) => one.token))
    /* Nothing new: the next look asks nothing. */
    await r.delivery.look()
    expect(r.asked).toHaveLength(1)
  })

  test('a knock for one session reads that session as before; a knock for every session peeks once', async () => {
    const r = rig((method, params) => (method === 'messages.peek' ? peekAnswer(params.tokens as string[]) : { ok: true, data: empty() }))
    await r.delivery.look()
    r.asked.length = 0
    await r.delivery.tick(['sess-3'])
    expect(r.asked).toEqual([{ method: 'messages.read', params: { token: token(3), limit: 50 } }])
    r.asked.length = 0
    await r.delivery.tick()
    expect(r.asked.map((one) => one.method)).toEqual(['messages.peek'])
  })

  test('a host older than 2.163.0: found out once, then each session is read', async () => {
    const r = rig((method) => (method === 'messages.peek' ? { ok: false, why: 'old', reason: 'unknown-method', declined: 'host-too-old', since: '2.163.0' } : { ok: true, data: empty() }))
    await r.delivery.look()
    expect(r.asked.map((one) => one.method)).toEqual(['messages.peek', ...sessions.map(() => 'messages.read')])
    r.asked.length = 0
    await r.delivery.tick()
    expect(r.asked.every((one) => one.method === 'messages.read')).toBe(true)
  })

  test('a token the peek did not read is retried, the others are not', async () => {
    const r = rig((method, params) => {
      if (method !== 'messages.peek') return { ok: true, data: empty() }
      const tokens = params.tokens as string[]
      return { ok: true, data: messagePeekResult.parse({ reads: tokens.map((one) => (one === token(5) ? { token: one, ok: false, why: 'gone' } : { token: one, ok: true, data: empty() })) }) }
    })
    await r.delivery.look()
    r.asked.length = 0
    /* The retry waits DELIVERY_RETRY_MS; a knock for all brings it now, and only the failed one is still dirty after. */
    await r.delivery.tick(['sess-5'])
    expect(r.asked).toEqual([{ method: 'messages.read', params: { token: token(5), limit: 50 } }])
  })

  test('the module’s filter decides what a peek may wake a session for', async () => {
    const typed: string[] = []
    const r = rig(
      (method, params) => {
        if (method === 'messages.peek') {
          const tokens = params.tokens as string[]
          return { ok: true, data: messagePeekResult.parse({ reads: tokens.map((one) => ({ token: one, ok: true, data: { ...empty(), unread: 1, messages: [message(1, 'hello')] } })) }) }
        }
        return { ok: true, data: { ...empty(), unread: 1, messages: [message(1, 'hello')] } }
      },
      { filter: (one, data) => (one === token(2) ? data : { ...data, messages: [] }), type: (key) => (typed.push(key), true), settleMs: 0, queues: true },
    )
    await r.delivery.look()
    expect(typed).toEqual(['sess-2'])
  })
})

describe('a knock names a session by its token', () => {
  test('tokenName is the digest knockNames already matched, so a session the module keys by another id is found', async () => {
    expect(knockNames(sessions[7]!)).toContain(tokenName(token(7)))
    const r = rig((method, params) => (method === 'messages.peek' ? peekAnswer(params.tokens as string[]) : { ok: true, data: empty() }))
    await r.delivery.look()
    r.asked.length = 0
    await r.delivery.tick([tokenName(token(7))])
    expect(r.asked).toEqual([{ method: 'messages.read', params: { token: token(7), limit: 50 } }])
  })
})
