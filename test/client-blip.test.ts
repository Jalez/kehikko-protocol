import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import { ask, resetServerStanding, serverStanding, standingRules, DOWN_AFTER_MS, QUIET_RETRY_MS } from '../src/client/index.js'

/* A blip is not an outage (2.183.0): a read that reaches nothing once is asked again quietly; the page turns `down`
   only when nothing has answered for a while, and comes back by itself. */

const ok = () => new Response(JSON.stringify({ ok: true, n: 1 }), { status: 200, headers: { 'content-type': 'application/json' } })
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** A server that drops the first `drops` requests, then answers; counts what it was asked. */
function flaky(drops: number) {
  const asked: string[] = []
  let up = drops === Infinity ? false : true
  const fetch = (async (url: string) => {
    asked.push(url)
    if (!up || asked.length <= drops) throw new TypeError('Load failed')
    return ok()
  }) as unknown as typeof globalThis.fetch
  return { fetch, asked, bringUp: () => { up = true; drops = 0 } }
}

beforeEach(() => {
  resetServerStanding()
  standingRules({ retries: [5, 10], downAfterMs: 60, healMs: 10, healMostMs: 40 })
})
afterEach(() => {
  resetServerStanding()
  standingRules({})
})

describe('a blip is not an outage', () => {
  test('the defaults ride out a reset and a module restart: two quiet asks, down after ten seconds', () => {
    expect(QUIET_RETRY_MS).toEqual([250, 1_000])
    expect(DOWN_AFTER_MS).toBe(10_000)
  })

  test('a read that reaches nothing once is asked again and answers; the page never hears of it', async () => {
    const server = flaky(1)
    const asked = await ask<{ n: number }>('/api/state', { fetch: server.fetch })
    expect(asked).toEqual({ ok: true, status: 200, body: { ok: true, n: 1 } })
    expect(server.asked).toEqual(['/api/state', '/api/state'])
    expect(serverStanding()).toBe('up')
  })

  test('a write is never asked twice: it may have landed', async () => {
    const server = flaky(1)
    const asked = await ask('/api/value', { body: { a: 1 }, fetch: server.fetch })
    expect(asked.ok === false && asked.kind).toBe('down')
    expect(server.asked).toHaveLength(1)
  })

  test('one read that fails through its retries says down to its caller, and the standing stays up for a while', async () => {
    const server = flaky(Infinity)
    const asked = await ask('/api/state', { fetch: server.fetch })
    expect(asked.ok === false && asked.kind).toBe('down')
    expect(server.asked).toHaveLength(3)
    expect(serverStanding()).toBe('up')
  })

  test('an answer before the outage is long enough and the page never goes down', async () => {
    const server = flaky(Infinity)
    await ask('/api/state', { fetch: server.fetch })
    server.bringUp()
    await ask('/api/state', { fetch: server.fetch })
    await wait(90)
    expect(serverStanding()).toBe('up')
  })

  test('a sustained outage turns down, and the page heals by itself when the server is back', async () => {
    const server = flaky(Infinity)
    await ask('/api/state', { fetch: server.fetch })
    await wait(80)
    expect(serverStanding()).toBe('down')
    const before = server.asked.length
    await wait(60)
    expect(server.asked.length).toBeGreaterThan(before)
    expect(server.asked.slice(before).every((url) => url === '/healthz')).toBe(true)
    server.bringUp()
    await wait(80)
    expect(serverStanding()).toBe('up')
  })

  test('the heal backs off: each knock waits longer than the one before, up to the most', async () => {
    const knocks: number[] = []
    const fetch = (async (url: string) => {
      if (url === '/healthz') knocks.push(Date.now())
      throw new TypeError('Load failed')
    }) as unknown as typeof globalThis.fetch
    standingRules({ retries: [], downAfterMs: 0, healMs: 20, healMostMs: 80 })
    await ask('/api/state', { fetch })
    expect(serverStanding()).toBe('down')
    await wait(400)
    const gaps = knocks.slice(1).map((at, i) => at - knocks[i]!)
    expect(gaps.length).toBeGreaterThanOrEqual(3)
    /* 20, 40, 80, 80…: the later gaps are at least the first doubled, whatever the runner's jitter adds. */
    expect(Math.min(...gaps.slice(1))).toBeGreaterThanOrEqual(38)
    expect(gaps.at(-1)!).toBeGreaterThanOrEqual(75)
  })

})
