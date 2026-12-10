import { afterEach, describe, expect, test } from 'bun:test'

import { LIMITS, REFUSAL_HEADER } from '../src/index.js'
import { ask, resetServerStanding } from '../src/client/index.js'

/**
 * 2.160.1: a refusal the HOST gave in a module's place (`REFUSAL_HEADER`, a plain-text sentence) is
 * said in its own words. A page whose module was busy for a moment used to show "This app's own
 * server answered 503." with the host's "It is busy, not stopped" thrown away.
 */

const fetchOf = (response: () => Response) => (async () => response()) as unknown as typeof fetch
const BUSY = 'Claude is running at http://127.0.0.1:20452 but did not answer within 1.5 s. It is busy, not stopped.'

afterEach(() => resetServerStanding())

describe('a refusal the host gave in the module’s place (2.160.1)', () => {
  test('is said in the host’s words', async () => {
    const asked = await ask('/api/place', { fetch: fetchOf(() => new Response(`${BUSY}\n`, { status: 503, headers: { [REFUSAL_HEADER]: '1', 'content-type': 'text/plain' } })) })
    expect(asked.ok === false && asked.kind === 'refused' && asked.status === 503).toBe(true)
    expect(asked.ok === false && asked.error).toBe(BUSY)
  })

  test('a module’s own JSON sentence still wins, and plain text without the mark is still not trusted as a sentence', async () => {
    const own = await ask('/api/place', { fetch: fetchOf(() => Response.json({ ok: false, error: 'No such place.' }, { status: 404, headers: { [REFUSAL_HEADER]: '1' } })) })
    expect(own.ok === false && own.error).toBe('No such place.')
    const page = await ask('/api/place', { fetch: fetchOf(() => new Response('<html>vite error</html>', { status: 500 })) })
    expect(page.ok === false && page.error).toBe('This app’s own server answered 500.')
  })

  test('is bounded like any reason', async () => {
    const long = await ask('/api/place', { fetch: fetchOf(() => new Response('x'.repeat(LIMITS.REASON * 3), { status: 503, headers: { [REFUSAL_HEADER]: '1' } })) })
    expect(long.ok === false && long.error.length).toBe(LIMITS.REASON)
  })
})
