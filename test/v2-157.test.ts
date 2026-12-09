import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import { messageReadResult, type WakeReader } from '../src/index.js'
import { DELIVERY_RETRY_MS, DELIVERY_SAFETY_MS, WAKE_EVERY_MS, messageDelivery, type DeliverySession } from '../src/serve/index.js'

/**
 * 2.157.0: a session whose ask failed (a token the host no longer holds, a project it refuses, no host answering) is
 * not asked again at every look. It waits `DELIVERY_RETRY_MS`, doubling with each failure in a row, at most
 * `DELIVERY_SAFETY_MS`; a knock asks at once. Before it, one agent module kept this backoff of its own (#548).
 */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')
const TOKEN = 'c'.repeat(32)
const YOU: WakeReader = { module: 'kehikot.claude', session: 'me-1', place: { epic: 'methods', parts: [], kehikko: 'writing' } }
const session: DeliverySession = { key: 'sess-a', token: TOKEN, own: true, state: 'idle', wake: true, act: false }

function rig() {
  let clock = Date.parse('2026-12-10T12:00:00.000Z')
  let refusing = true
  const asked: number[] = []
  const delivery = messageDelivery({
    module: 'kehikot.claude',
    sessions: () => [session],
    type: () => true,
    now: () => clock,
    read: async () => {
      asked.push(clock)
      if (refusing) return { ok: false, why: 'That place token is not one this host holds.' }
      return { ok: true, data: messageReadResult.parse({ messages: [], unread: 0, you: YOU }) }
    },
  })
  return {
    delivery,
    asked,
    answer: () => (refusing = false),
    async looks(ms: number) {
      for (let spent = 0; spent < ms; spent += WAKE_EVERY_MS) {
        clock += WAKE_EVERY_MS
        await delivery.look()
      }
    },
  }
}

describe('2.157.0', () => {
  test('is the package version, and the changelog says it', () => {
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.157.0')
    expect(DELIVERY_RETRY_MS).toBe(10_000)
  })
})

describe('a refused ask backs off', () => {
  test('ten minutes of looks at a refused session: a few asks, doubling, never one every look', async () => {
    const r = rig()
    await r.delivery.look()
    await r.looks(10 * 60_000)
    /* First listed, then 10 s, 20 s, 40 s, 80 s, 160 s, then the safety interval: not 120 asks. */
    expect(r.asked.length).toBeLessThanOrEqual(9)
    const gaps = r.asked.slice(1).map((at, n) => at - r.asked[n]!)
    for (let n = 1; n < gaps.length; n++) expect(gaps[n]!).toBeGreaterThanOrEqual(Math.min(gaps[n - 1]!, DELIVERY_SAFETY_MS))
    expect(Math.max(...gaps)).toBeLessThanOrEqual(DELIVERY_SAFETY_MS + WAKE_EVERY_MS)
  })

  test('a knock asks at once, and an answer ends the backoff', async () => {
    const r = rig()
    await r.delivery.look()
    await r.looks(30_000)
    const before = r.asked.length
    await r.delivery.tick()
    expect(r.asked.length).toBe(before + 1)
    r.answer()
    await r.delivery.tick()
    const answered = r.asked.length
    /* Answered: back to asking only on news and the safety interval. */
    await r.looks(4 * 60_000)
    expect(r.asked.length).toBe(answered)
  })
})
