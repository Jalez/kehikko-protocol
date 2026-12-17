import { describe, expect, test } from 'bun:test'

import { laterToolReport, METHODS, PLACE_TOKEN, SERVER_METHODS, SERVER_METHOD_SINCE, sessionsToolsParams, type SessionsToolsParams } from '../src/index.js'
import { toolReporter, type askHost } from '../src/serve/index.js'

/** 2.192.0: `sessions.tools` tells a host when each session last made a tool call, so it can tell a quiet turn from a stalled one (#276). */

const A = 'a'.repeat(32)
const B = 'b'.repeat(32)
const EVERY = 30
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

function rig(answer: (n: number) => unknown = () => ({ ok: true, data: { unknown: [] } })) {
  const asked: SessionsToolsParams['reports'][] = []
  const asker = (async (method: string, params: Record<string, unknown>) => {
    expect(method).toBe('sessions.tools')
    asked.push(sessionsToolsParams.parse(params).reports)
    return answer(asked.length)
  }) as unknown as typeof askHost
  return { asked, tools: toolReporter({ module: 'kehikot.claude', everyMs: EVERY, asker }) }
}

describe('sessions.tools', () => {
  test('is asked by a server, under the capability every agent module declares', () => {
    expect(METHODS['sessions.tools']).toBe('activity:report')
    expect(SERVER_METHODS).toContain('sessions.tools')
    expect(SERVER_METHOD_SINCE['sessions.tools']).toBe('2.192.0')
  })

  test('carries when, never what; and each session once', () => {
    const one = { token: A, at: 5, phase: 'pre' as const }
    expect(sessionsToolsParams.parse({ reports: [{ ...one, tool: 'Bash', input: { command: 'ls' } }] })).toEqual({ reports: [one] })
    expect(sessionsToolsParams.safeParse({ reports: [one, { ...one, at: 6 }] }).success).toBe(false)
    expect(sessionsToolsParams.safeParse({ reports: [] }).success).toBe(false)
    for (const token of ['x'.repeat(21), 'x'.repeat(22), 'x'.repeat(64), 'x'.repeat(65), '-_'.repeat(16), 'a b'.repeat(10)])
      expect(sessionsToolsParams.safeParse({ reports: [{ ...one, token }] }).success).toBe(PLACE_TOKEN.test(token))
  })

  test('a host keeps the later report, and never a time ahead of its own clock', () => {
    const at = (n: number) => ({ at: n, phase: 'post' as const })
    expect(laterToolReport(null, at(5), 10)).toEqual(at(5))
    expect(laterToolReport(at(7), at(5), 10)).toEqual(at(7))
    expect(laterToolReport(at(5), at(5000), 10)).toEqual(at(10))
  })
})

describe('toolReporter', () => {
  test('the first call is sent at once, and a burst after it as one question with each session’s latest', async () => {
    const { asked, tools } = rig()
    tools.note(A, 'post')
    await wait(5)
    expect(asked).toHaveLength(1)
    for (let n = 0; n < 50; n += 1) tools.note(A, 'post')
    tools.note(B, 'pre')
    await wait(5)
    expect(asked).toHaveLength(1)
    await wait(EVERY + 15)
    expect(asked).toHaveLength(2)
    expect(asked[1]!.map((one) => [one.token, one.phase])).toEqual([[A, 'post'], [B, 'pre']])
    await wait(EVERY + 15)
    expect(asked).toHaveLength(2)
    tools.stop()
  })

  test('of two calls that overlap, one that ended leaves the session in the other', async () => {
    const { asked, tools } = rig()
    tools.note(A, 'pre', 'one')
    tools.note(A, 'pre', 'two')
    tools.note(A, 'post', 'one')
    await wait(5)
    expect(asked[0]![0]!.phase).toBe('pre')
    tools.note(A, 'post', 'two')
    await wait(EVERY + 15)
    expect(asked[1]![0]!.phase).toBe('post')
    tools.stop()
  })

  test('a turn that ended is not reported, and a call of it nothing closed is forgotten', async () => {
    const { asked, tools } = rig()
    tools.note(A, 'pre', 'lost')
    tools.ended(A)
    await wait(5)
    expect(asked).toEqual([])
    tools.note(A, 'post', 'next')
    await wait(5)
    expect(asked.flat().map((one) => one.phase)).toEqual(['post'])
    tools.stop()
  })

  test('a question that failed is asked again, later', async () => {
    const { asked, tools } = rig((n) => (n === 1 ? { ok: false, why: 'no host' } : { ok: true, data: { unknown: [] } }))
    tools.note(A, 'pre')
    await wait(EVERY + 10)
    expect(asked).toHaveLength(1)
    await wait(EVERY + 20)
    expect(asked).toHaveLength(2)
    expect(asked[1]).toEqual(asked[0]!)
    tools.stop()
  })

  test('a session that ended while a question about it was failing is not asked about again', async () => {
    const { asked, tools } = rig(() => wait(10).then(() => ({ ok: false, why: 'no host' })))
    tools.note(A, 'pre', 'one')
    await wait(5)
    expect(asked).toHaveLength(1)
    tools.ended(A)
    await wait(EVERY * 4)
    expect(asked).toHaveLength(1)
    tools.stop()
  })

  test('an older host is asked once', async () => {
    const { asked, tools } = rig(() => ({ ok: false, why: 'old', reason: 'unknown-method', declined: 'host-too-old', since: '2.192.0' }))
    tools.note(A, 'post')
    await wait(5)
    tools.note(A, 'post')
    await wait(EVERY * 3)
    expect(asked).toHaveLength(1)
    tools.stop()
  })
})
