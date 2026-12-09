import { describe, expect, test } from 'bun:test'
import { EventEmitter } from 'node:events'

import { TICKET_HEADER, manifestSchema, type Manifest } from '../src/index.js'
import {
  bearerOf,
  beforeInfo,
  carriesSecret,
  doorsFetch,
  doorsHandler,
  fillPage,
  hasSession,
  launchCode,
  launched,
  launchHeaders,
  launchSecret,
  mintLaunchSecret,
  mintTicket,
  pageDocument,
  requireSecret,
  sameLaunchCode,
  sessionCookie,
  sessionCookieName,
  ticketIn,
  withholdTicket,
  LAUNCH_SECRET_ENV,
  SECRET_REFUSED,
  type Answer,
} from '../src/serve/index.js'
import { socketFence } from '../src/ready/run.js'

/* 2.148.0: the launch secret. A forged `Origin` is not the person's page; the secret, the session
   cookie or the page's own ticket is. */

const MANIFEST: Manifest = manifestSchema.parse({
  kind: 'kehikot.module',
  protocol: 2,
  id: 'kehikot.example',
  name: 'Example',
  version: '1.0.0',
  entry: '/app',
  modes: [{ id: 'main', label: 'Main' }],
  partless: 'An example with nothing in it that belongs to a part.',
  mcp: { url: '/mcp' },
})

const SECRET = mintLaunchSecret()
const TICKET = mintTicket()
const ORIGIN = 'http://127.0.0.1:9999'

const answer: Answer = (method, path) => {
  if (path === '/mcp') return { status: 200, body: { jsonrpc: '2.0', id: 1, result: { reached: true } } }
  if (path === '/api/read' && method === 'GET') return { status: 200, body: { ok: true } }
  if (path === '/api/write') return { status: 200, body: { ok: true, wrote: true } }
  return null
}

/* Node's form of the doors: a fetch `Request` drops `cookie` and `origin`, which are what is tested. */
const doors = (secret: string | null, page: 'options' | 'built' = 'options') =>
  doorsHandler({
    manifest: MANIFEST,
    answer,
    secret,
    page: page === 'options' ? { title: 'Example', ticket: TICKET } : () => fillPage(pageDocument({ title: 'Example' }), { ticket: TICKET }),
  })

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

const ask = (door: ReturnType<typeof doors>, path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) =>
  new Promise<{ status: number; text: string }>((resolve) => {
    const request = new FakeRequest(init.method ?? 'GET', path, { host: '127.0.0.1:9999', ...init.headers })
    const chunks: string[] = []
    const response = {
      statusCode: 0,
      setHeader: () => {},
      write: (chunk: string) => void chunks.push(chunk),
      end(chunk?: string | Uint8Array) {
        if (chunk) chunks.push(String(chunk))
        resolve({ status: this.statusCode, text: chunks.join('') })
      },
      flushHeaders() {
        resolve({ status: this.statusCode, text: '' })
      },
    }
    door(request as never, response, () => resolve({ status: 0, text: '' }))
    queueMicrotask(() => {
      if (init.body !== undefined) request.emit('data', Buffer.from(init.body))
      request.emit('end')
    })
  })

const json = { 'content-type': 'application/json' }
const cookieOf = (secret: string) => sessionCookie(secret).split(';')[0]!

describe('the secret itself', () => {
  test('32 random bytes, base64url; read from the environment only when it is one', () => {
    expect(SECRET).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(mintLaunchSecret()).not.toBe(SECRET)
    expect(launchSecret({ [LAUNCH_SECRET_ENV]: SECRET })).toBe(SECRET)
    expect(launchSecret({})).toBeNull()
    expect(launchSecret({ [LAUNCH_SECRET_ENV]: 'short' })).toBeNull()
    expect(launchHeaders(SECRET)).toEqual({ authorization: `Bearer ${SECRET}` })
    expect(launchHeaders(null)).toEqual({})
  })

  test('the bearer token, compared against the secret; nothing else passes', () => {
    expect(bearerOf(new Headers({ authorization: `Bearer ${SECRET}` }))).toBe(SECRET)
    expect(bearerOf({ authorization: `bearer ${SECRET}` })).toBe(SECRET)
    expect(carriesSecret({ authorization: `Bearer ${SECRET}` }, SECRET)).toBe(true)
    expect(carriesSecret({ authorization: `Bearer ${mintLaunchSecret()}` }, SECRET)).toBe(false)
    expect(carriesSecret({ authorization: SECRET }, SECRET)).toBe(false)
    expect(carriesSecret({}, SECRET)).toBe(false)
  })

  test('the session cookie is derived, named per secret, HttpOnly and SameSite=Strict', () => {
    const set = sessionCookie(SECRET)
    expect(set).toContain('HttpOnly')
    expect(set).toContain('SameSite=Strict')
    expect(set).not.toContain(SECRET)
    expect(sessionCookieName(SECRET)).not.toBe(sessionCookieName(mintLaunchSecret()))
    expect(hasSession({ cookie: `other=1; ${cookieOf(SECRET)}` }, SECRET)).toBe(true)
    expect(hasSession({ cookie: cookieOf(mintLaunchSecret()) }, SECRET)).toBe(false)
    expect(hasSession({ cookie: `${sessionCookieName(SECRET)}=forged` }, SECRET)).toBe(false)
  })

  test('the launch code is derived and checked', () => {
    expect(launchCode(SECRET)).not.toContain(SECRET)
    expect(sameLaunchCode(launchCode(SECRET), SECRET)).toBe(true)
    expect(sameLaunchCode(launchCode(mintLaunchSecret()), SECRET)).toBe(false)
    expect(sameLaunchCode(null, SECRET)).toBe(false)
  })

  test('no secret in force lets everything through: the compatibility window', () => {
    expect(launched({}, null)).toBe(true)
    expect(requireSecret({}, null)).toBeNull()
    const refused = requireSecret({ origin: ORIGIN }, SECRET)
    expect(refused?.status).toBe(401)
    expect(refused?.body.refused).toBe(SECRET_REFUSED)
    expect(refused?.headers['www-authenticate']).toContain('Bearer')
  })
})

describe('the doors with a secret in force', () => {
  for (const form of ['options', 'built'] as const) {
    test(`GET /app without the secret or the cookie carries no ticket (${form})`, async () => {
      const door = doors(SECRET, form)
      for (const headers of [{}, { origin: ORIGIN }, { 'sec-fetch-site': 'same-origin' }, { cookie: `${sessionCookieName(SECRET)}=forged` }]) {
        const page = await ask(door, '/app', { headers })
        expect(page.status).toBe(200)
        expect(page.text).not.toContain(TICKET)
        expect(ticketIn(page.text)).toBeNull()
      }
      expect(ticketIn((await ask(door, '/app', { headers: { cookie: cookieOf(SECRET) } })).text)).toBe(TICKET)
      expect(ticketIn((await ask(door, '/app', { headers: { authorization: `Bearer ${SECRET}` } })).text)).toBe(TICKET)
    })
  }

  test('/mcp refuses a forged Origin, and no headers at all, without the secret', async () => {
    const door = doors(SECRET)
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
    for (const headers of [json, { ...json, origin: ORIGIN }, { ...json, origin: ORIGIN, cookie: cookieOf(SECRET) }]) {
      const refused = await ask(door, '/mcp', { method: 'POST', headers, body })
      expect(refused.status).toBe(401)
      expect(refused.text).not.toContain('reached')
    }
    expect((await ask(door, '/mcp', { method: 'POST', headers: { ...json, authorization: `Bearer ${SECRET}` }, body })).status).toBe(200)
    /* The listening stream is the door too. */
    expect((await ask(door, '/mcp', { headers: { accept: 'text/event-stream' } })).status).toBe(401)
  })

  test('a write needs the secret or the page’s own ticket', async () => {
    const door = doors(SECRET)
    const forged = await ask(door, '/api/write', { method: 'POST', headers: { ...json, origin: ORIGIN }, body: '{}' })
    expect(forged.status).toBe(401)
    expect(JSON.parse(forged.text).error).toContain('Open it from Kehikot')
    expect((await ask(door, '/api/write', { method: 'POST', headers: json, body: '{}' })).status).toBe(401)
    expect((await ask(door, '/api/write', { method: 'POST', headers: { ...json, origin: ORIGIN, [TICKET_HEADER]: mintTicket() }, body: '{}' })).status).toBe(401)
    expect((await ask(door, '/api/write', { method: 'POST', headers: { ...json, origin: ORIGIN, [TICKET_HEADER]: TICKET }, body: '{}' })).status).toBe(200)
    expect((await ask(door, '/api/write', { method: 'POST', headers: { ...json, authorization: `Bearer ${SECRET}` }, body: '{}' })).status).toBe(200)
  })

  test('a read needs the secret or the session cookie; the manifest and /healthz do not', async () => {
    const door = doors(SECRET)
    expect((await ask(door, '/api/read')).status).toBe(401)
    expect((await ask(door, '/api/read', { headers: { origin: ORIGIN } })).status).toBe(401)
    expect(JSON.parse((await ask(door, '/api/read')).text).error).toContain('/kehikot-here')
    expect((await ask(door, '/api/read', { headers: { cookie: cookieOf(SECRET) } })).status).toBe(200)
    expect((await ask(door, '/api/read', { headers: { authorization: `Bearer ${SECRET}` } })).status).toBe(200)
    expect((await ask(door, '/.well-known/kehikot-module.json')).status).toBe(200)
    expect((await ask(door, '/healthz')).status).not.toBe(401)
  })

  /* 2.152.0: a frame on its own name is cross-site to the host page; where third-party cookies are
     blocked (WKWebView) the cookie its frame code set is never sent, so its reads carry its ticket. */
  test('a read with this process’s ticket is answered; another ticket is not, and the MCP door still wants the secret on a GET', async () => {
    const door = doors(SECRET)
    expect((await ask(door, '/api/read', { headers: { origin: ORIGIN, [TICKET_HEADER]: TICKET } })).status).toBe(200)
    expect((await ask(door, '/api/read', { headers: { [TICKET_HEADER]: TICKET } })).status).toBe(200)
    expect((await ask(door, '/api/read', { headers: { origin: ORIGIN, [TICKET_HEADER]: mintTicket() } })).status).toBe(401)
    expect((await ask(door, '/api/read', { headers: { origin: ORIGIN, [TICKET_HEADER]: '' } })).status).toBe(401)
    expect((await ask(door, '/mcp', { headers: { cookie: cookieOf(SECRET) } })).status).toBe(401)
  })

  test('without a secret (a host that mints none) the doors are as they were', async () => {
    const door = doors(null)
    expect(ticketIn((await ask(door, '/app')).text)).toBe(TICKET)
    expect((await ask(door, '/mcp', { method: 'POST', headers: json, body: '{}' })).status).toBe(200)
    expect((await ask(door, '/api/write', { method: 'POST', headers: json, body: '{}' })).status).toBe(200)
  })
})

describe('the fetch form of the doors', () => {
  test('holds /mcp and writes to the secret the same way', async () => {
    const door = doorsFetch({ manifest: MANIFEST, answer, secret: SECRET, page: { title: 'Example', ticket: TICKET } })
    const post = (headers: Record<string, string>) => door(new Request(`${ORIGIN}/mcp`, { method: 'POST', headers: { ...json, ...headers }, body: '{}' }))
    expect((await post({}))!.status).toBe(401)
    expect((await post({ authorization: `Bearer ${SECRET}` }))!.status).toBe(200)
    expect((await post({ [TICKET_HEADER]: TICKET }))!.status).toBe(200)
    expect(ticketIn(await (await door(new Request(`${ORIGIN}/app`)))!.text())).toBeNull()
    expect(ticketIn(await (await door(new Request(`${ORIGIN}/app`, { headers: { authorization: `Bearer ${SECRET}` } })))!.text())).toBe(TICKET)
  })
})

describe('sockets and a module’s own doors', () => {
  test('a socket with a forged Origin is refused without the session; with it, opened', () => {
    const headers = (extra: Record<string, string> = {}) => new Headers({ origin: ORIGIN, host: '127.0.0.1:9999', ...extra })
    expect(socketFence(headers(), 9999, SECRET).ok).toBe(false)
    expect(socketFence(headers({ cookie: cookieOf(SECRET) }), 9999, SECRET).ok).toBe(true)
    expect(socketFence(headers({ authorization: `Bearer ${SECRET}` }), 9999, SECRET).ok).toBe(true)
    expect(socketFence(headers(), 9999, null).ok).toBe(true)
  })

  test('a `before` door is told what the request carried of the launch', () => {
    const was = process.env[LAUNCH_SECRET_ENV]
    process.env[LAUNCH_SECRET_ENV] = SECRET
    try {
      expect(beforeInfo(new Request(`${ORIGIN}/x`, { headers: { origin: ORIGIN } }))).toMatchObject({ secret: false, session: false })
      expect(beforeInfo(new Request(`${ORIGIN}/x`, { headers: { authorization: `Bearer ${SECRET}` } }))).toMatchObject({ secret: true, session: true })
    } finally {
      if (was === undefined) delete process.env[LAUNCH_SECRET_ENV]
      else process.env[LAUNCH_SECRET_ENV] = was
    }
    expect(beforeInfo(new Request(`${ORIGIN}/x`))).toMatchObject({ secret: true, session: true })
  })

  test('withholdTicket leaves an island holding null, which reads as no ticket', () => {
    const page = pageDocument({ title: 'Example', ticket: TICKET })
    const held = withholdTicket(page)
    expect(held).not.toContain(TICKET)
    expect(held).toContain('<script id="ticket" type="application/json">null</script>')
    expect(ticketIn(held)).toBeNull()
  })
})
