import { describe, expect, test } from 'bun:test'
import { EventEmitter } from 'node:events'

import { manifestSchema, type Manifest } from '../src/index.js'
import {
  doorsFetch,
  doorsHandler,
  frameCode,
  frameCodes,
  hasSession,
  mintLaunchSecret,
  mintTicket,
  sessionCookie,
  ticketIn,
  withFrameCode,
  FRAME_CODE_MS,
  FRAME_PARAM,
  type Answer,
} from '../src/serve/index.js'

/* 2.151.0: the per-frame code. A frame on its own host name is never sent the host page's cookie, so
   the host hands each frame address a code for that module, once, for at most a minute. */

const manifestFor = (id: string): Manifest =>
  manifestSchema.parse({
    kind: 'kehikot.module',
    protocol: 2,
    id,
    name: 'Example',
    version: '1.0.0',
    entry: '/app',
    modes: [{ id: 'main', label: 'Main' }],
    partless: 'An example with nothing in it that belongs to a part.',
    mcp: { url: '/mcp' },
  })

const ID = 'kehikot.example'
const SECRET = mintLaunchSecret()
const TICKET = mintTicket()
const answer: Answer = () => null

class FakeRequest extends EventEmitter {
  constructor(
    public method: string,
    public url: string,
    public headers: Record<string, string>,
  ) {
    super()
  }
  resume() {}
}

/* Node's form: a fetch `Request` would drop `cookie`, and `set-cookie` is what is read back. */
const page = (door: ReturnType<typeof doorsHandler>, url: string, headers: Record<string, string> = {}) =>
  new Promise<{ ticket: string | null; headers: Record<string, string> }>((resolve) => {
    const set: Record<string, string> = {}
    const response = {
      statusCode: 0,
      setHeader: (name: string, value: string) => void (set[name.toLowerCase()] = value),
      write: () => {},
      end: (chunk?: string | Uint8Array) => resolve({ ticket: ticketIn(String(chunk ?? '')), headers: set }),
    }
    door(new FakeRequest('GET', url, { host: 'example.kehikot.localhost:4170', ...headers }) as never, response, () => resolve({ ticket: null, headers: set }))
  })

const handler = (secret: string | null, id = ID) => doorsHandler({ manifest: manifestFor(id), answer, secret, page: { title: 'Example', ticket: TICKET } })
const opened = (code: string) => `/app?${FRAME_PARAM}=${encodeURIComponent(code)}`

describe('the frame code', () => {
  test('admitted once, for its module, before it expires', () => {
    let now = 1_800_000_000_000
    const codes = frameCodes(SECRET, ID, () => now)
    const code = frameCode(SECRET, ID, { now })
    expect(code).not.toContain(SECRET)
    expect(codes.admit(code)).toBe(true)
    expect(codes.admit(code)).toBe(false)

    expect(codes.admit(frameCode(SECRET, 'kehikot.other', { now }))).toBe(false)
    expect(codes.admit(frameCode(mintLaunchSecret(), ID, { now }))).toBe(false)

    const late = frameCode(SECRET, ID, { now, ms: 1000 })
    now += 1001
    expect(codes.admit(late)).toBe(false)
  })

  test('never lives longer than a minute, and a code claiming to is refused', () => {
    const now = 1_800_000_000_000
    const expiry = (code: string) => Number(code.split('.')[1])
    expect(expiry(frameCode(SECRET, ID, { now, ms: 10 * FRAME_CODE_MS }))).toBe(now + FRAME_CODE_MS)
    const [nonce, , mac] = frameCode(SECRET, ID, { now }).split('.')
    expect(frameCodes(SECRET, ID, () => now).admit(`${nonce}.${now + 2 * FRAME_CODE_MS}.${mac}`)).toBe(false)
  })

  test('a changed nonce, expiry or HMAC is refused; so is anything that is not a code', () => {
    const now = 1_800_000_000_000
    const codes = frameCodes(SECRET, ID, () => now)
    const [nonce, expires, mac] = frameCode(SECRET, ID, { now }).split('.') as [string, string, string]
    const other = frameCode(SECRET, ID, { now }).split('.')[0]!
    expect(codes.admit(`${other}.${expires}.${mac}`)).toBe(false)
    expect(codes.admit(`${nonce}.${Number(expires) - 1}.${mac}`)).toBe(false)
    expect(codes.admit(`${nonce}.${expires}.${mac[0] === 'A' ? 'B' : 'A'}${mac.slice(1)}`)).toBe(false)
    for (const junk of [null, undefined, '', 'x', `${nonce}.${expires}`, SECRET]) expect(codes.admit(junk)).toBe(false)
  })

  test('withFrameCode adds a fresh code to an address, and nothing without a secret', () => {
    const address = 'http://example.kehikot.localhost:4170/app?mode=main'
    const coded = new URL(withFrameCode(address, SECRET, ID))
    expect(coded.searchParams.get('mode')).toBe('main')
    expect(frameCodes(SECRET, ID).admit(coded.searchParams.get(FRAME_PARAM))).toBe(true)
    expect(withFrameCode(address, SECRET, ID)).not.toBe(withFrameCode(address, SECRET, ID))
    expect(withFrameCode(address, null, ID)).toBe(address)
    expect(withFrameCode('not an address', SECRET, ID)).toBe('not an address')
  })
})

describe('the doors, opened with a frame code', () => {
  test('a frame code prints the ticket and sets the session cookie on the module’s own origin', async () => {
    const door = handler(SECRET)
    const shown = await page(door, opened(frameCode(SECRET, ID)))
    expect(shown.ticket).toBe(TICKET)
    expect(shown.headers['set-cookie']).toBe(sessionCookie(SECRET))
    expect(hasSession({ cookie: shown.headers['set-cookie']!.split(';')[0]! }, SECRET)).toBe(true)
  })

  test('a replayed code is refused: the page comes without its ticket and without a cookie', async () => {
    const door = handler(SECRET)
    const code = frameCode(SECRET, ID)
    expect((await page(door, opened(code))).ticket).toBe(TICKET)
    const again = await page(door, opened(code))
    expect(again.ticket).toBeNull()
    expect(again.headers['set-cookie']).toBeUndefined()
  })

  test('an expired code is refused', async () => {
    const door = handler(SECRET)
    const shown = await page(door, opened(frameCode(SECRET, ID, { now: Date.now() - FRAME_CODE_MS - 1 })))
    expect(shown.ticket).toBeNull()
    expect(shown.headers['set-cookie']).toBeUndefined()
  })

  test('another module’s code is refused', async () => {
    const shown = await page(handler(SECRET), opened(frameCode(SECRET, 'kehikot.other')))
    expect(shown.ticket).toBeNull()
    expect(shown.headers['set-cookie']).toBeUndefined()
  })

  test('the session cookie still prints the ticket, and sets nothing new', async () => {
    const shown = await page(handler(SECRET), '/app', { cookie: sessionCookie(SECRET).split(';')[0]! })
    expect(shown.ticket).toBe(TICKET)
    expect(shown.headers['set-cookie']).toBeUndefined()
  })

  test('without a secret (an older host) nothing changes: the ticket is printed and no cookie is set', async () => {
    const shown = await page(handler(null), opened('anything'))
    expect(shown.ticket).toBe(TICKET)
    expect(shown.headers['set-cookie']).toBeUndefined()
  })

  /* The suite's DOM (`test/setup.ts`) gives `Response` the browser's rule that hides `set-cookie`, so
     only the ticket is read here; the node form above reads the cookie. */
  test('the fetch form admits a frame code the same way, once', async () => {
    const door = doorsFetch({ manifest: manifestFor(ID), answer, secret: SECRET, page: { title: 'Example', ticket: TICKET } })
    const url = `http://example.kehikot.localhost:4170${opened(frameCode(SECRET, ID))}`
    expect(ticketIn(await (await door(new Request(url)))!.text())).toBe(TICKET)
    expect(ticketIn(await (await door(new Request(url)))!.text())).toBeNull()
  })
})
