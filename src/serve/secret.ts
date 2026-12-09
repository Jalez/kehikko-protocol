import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

import { FRAME_PARAM } from '../page.js'
import { headerOf, type HeaderSource } from './gate.js'

/**
 * The launch secret (2.148.0): what tells a program the person's own Kehikot started from another
 * process on this machine. Loopback fences the machine, not the people and programs on it: another
 * account on the same Mac, a sandboxed app with network access, a container forwarding to the
 * host's loopback can all reach 127.0.0.1 and write any header they like — an `Origin` included.
 * What they cannot do is read a file only this account may read, or the environment of a process
 * this account started. So a host mints 32 random bytes each time it starts, keeps them in a 0600
 * file under its machine directory, and hands them to every module it starts in
 * `KEHIKOT_LAUNCH_SECRET`; whoever writes to a door carries them as `Authorization: Bearer …`.
 *
 * A browser cannot be handed a header, so the person's page is let in another way: the host sets
 * an HttpOnly, SameSite=Strict cookie on its own page (`sessionCookie`) once that page has shown it
 * holds the launch (`launchCode`), and every port of 127.0.0.1 — every module's frame — is sent the
 * same cookie. Its value is derived from the secret, never the secret itself, so a page never holds
 * what an agent's door is opened with. Pure, apart from `mintLaunchSecret`'s random bytes.
 *
 * ## The compatibility window
 *
 * A module started by a host older than 2.148.0 has no `KEHIKOT_LAUNCH_SECRET`: `launchSecret()` is
 * null, and every check here then passes, so the module behaves exactly as it did. A host that
 * mints the secret and a module on an older protocol ignore each other's new parts: the module
 * reads no header, and an extra `Authorization` header is ignored. So either side can move first;
 * a module is fenced once it is on 2.148.0 AND started by a host that mints the secret.
 *
 * Design notes: docs/serving.md (the launch secret).
 */

/** The environment variable a host hands the secret to a module in. */
export const LAUNCH_SECRET_ENV = 'KEHIKOT_LAUNCH_SECRET'

/** How many random bytes a secret is: 32, base64url (43 characters). */
export const LAUNCH_SECRET_BYTES = 32

/** The query parameter a page is opened with once, to be given the session cookie (`launchCode`). */
export const LAUNCH_PARAM = 'kehikot-launch'

/** The `refused` mark on a refusal for want of the secret, so a caller can tell it from any other 403. */
export const SECRET_REFUSED = 'secret'

/**
 * What a request without the secret is told, with status 401. Never a bare 401: an agent whose Kehikot doors
 * came from a saved MCP config is told how to get a door that carries the key.
 */
export const SECRET_REFUSAL =
  'This door answers only what the person’s own Kehikot started, and this request did not carry its launch key (Authorization: Bearer …). Nothing was done. An agent whose Kehikot doors come from a saved MCP config is not connected through Kehikot: start the conversation from Kehikot, or place it with the agent module’s /kehikot-here command, and use the doors that hands over — they carry the key.'

/** What a page without the person's session is told: it was opened outside their Kehikot. */
export const SESSION_REFUSAL =
  'This page was opened without the session the person’s Kehikot gives its own window, so its server does not answer it. Open it from Kehikot.'

/** A secret is 32 bytes as base64url; anything shorter or of other characters is not one. */
const SECRET = /^[A-Za-z0-9_-]{43,128}$/

/** A new secret: 32 random bytes, base64url. A host calls it once per start. */
export function mintLaunchSecret(): string {
  return randomBytes(LAUNCH_SECRET_BYTES).toString('base64url')
}

/**
 * The secret this process was started with, or null — started by hand, or by a host that mints
 * none (the compatibility window). A value that is not a secret is null too, never a weak key.
 */
export function launchSecret(env: Record<string, string | undefined> = process.env): string | null {
  const said = env[LAUNCH_SECRET_ENV]?.trim()
  return said && SECRET.test(said) ? said : null
}

/** The headers a program sends to carry `secret`: `{ authorization: 'Bearer …' }`, or none without one. */
export function launchHeaders(secret: string | null = launchSecret()): Record<string, string> {
  return secret ? { authorization: `Bearer ${secret}` } : {}
}

/** Whether two strings are equal, in time that tells nothing of either: both are hashed first. */
function same(carried: string | null, expected: string): boolean {
  if (!carried) return false
  const digest = (text: string) => createHash('sha256').update(text).digest()
  return timingSafeEqual(digest(carried), digest(expected))
}

/** The bearer token on a request, or null. */
export function bearerOf(headers: HeaderSource): string | null {
  const said = headerOf(headers, 'authorization')
  const match = said ? /^Bearer[ \t]+(\S+)\s*$/i.exec(said) : null
  return match ? match[1]! : null
}

/** Whether a request carries `secret` as its bearer token. Constant-time. */
export function carriesSecret(headers: HeaderSource, secret: string): boolean {
  return same(bearerOf(headers), secret)
}

/** A value derived from the secret for one use, so no derived value opens what another does. */
function derived(secret: string, use: string): string {
  return createHmac('sha256', secret).update(`kehikot ${use}`).digest('base64url')
}

/**
 * The session cookie's name for `secret`. Cookies are not kept per port, and more than one host may
 * run on one machine (the app's and a development one), so each host's cookie has a name of its own.
 */
export function sessionCookieName(secret: string): string {
  return `kehikot_${createHash('sha256').update(`kehikot cookie name ${secret}`).digest('hex').slice(0, 16)}`
}

/**
 * The `Set-Cookie` value a host's page is given once it has shown the launch code: HttpOnly (no
 * script reads it), SameSite=Strict (no other site's page sends it), no `Max-Age` (it ends with the
 * window), `Path=/`. Every module's frame on 127.0.0.1 is sent it, which is what lets `/app` hand
 * that frame its ticket.
 */
export function sessionCookie(secret: string): string {
  return `${sessionCookieName(secret)}=${derived(secret, 'session')}; Path=/; HttpOnly; SameSite=Strict`
}

/** Whether a request carries the session cookie for `secret`. Constant-time. */
export function hasSession(headers: HeaderSource, secret: string): boolean {
  const cookies = headerOf(headers, 'cookie')
  if (!cookies) return false
  const name = sessionCookieName(secret)
  for (const part of cookies.split(';')) {
    const at = part.indexOf('=')
    if (at > 0 && part.slice(0, at).trim() === name) return same(part.slice(at + 1).trim(), derived(secret, 'session'))
  }
  return false
}

/**
 * The code a host's page is opened with once (`?kehikot-launch=<code>`) by whoever started the
 * host and can read its secret — the desktop shell, or the address the host prints. Derived, so the
 * address bar never shows the secret itself.
 */
export function launchCode(secret: string): string {
  return derived(secret, 'launch')
}

/** Whether `carried` is the launch code for `secret`. Constant-time. */
export function sameLaunchCode(carried: string | null | undefined, secret: string): boolean {
  return same(typeof carried === 'string' ? carried : null, launchCode(secret))
}

/**
 * Whether a request is let in by the launch: no secret is in force (the compatibility window), it
 * carries the secret, or — `cookie`, for what a browser asks — the session cookie.
 */
export function launched(headers: HeaderSource, secret: string | null, cookie = false): boolean {
  if (secret === null) return true
  return carriesSecret(headers, secret) || (cookie && hasSession(headers, secret))
}

/**
 * The per-frame code (2.151.0), sent as `?kehikot-frame=<frameCode>` (`FRAME_PARAM`, in `page.ts`).
 *
 * A frame on its stable address (`<label>.kehikot.localhost`) is another host name from the host's
 * page on `127.0.0.1`, so the host's session cookie never reaches it. The host's page, which holds the
 * session, asks its host for each frame's address; the host appends a code only the holder of the
 * secret can make, for that module, once, for at most a minute. The module checks it with its own
 * copy of the secret (`frameCodes`), sets the session cookie on its own origin and prints the
 * ticket into that one page. No new round trip: the code rides on the address the frame loads.
 */
export { FRAME_PARAM }

/** The longest a frame code lives: 60 seconds. A code saying it lives longer was not made by this rule. */
export const FRAME_CODE_MS = 60_000

/** `<nonce>.<expiry, ms since the epoch>.<HMAC>`: 16 random bytes, a whole number, 32 bytes, each base64url. */
const FRAME_CODE = /^([A-Za-z0-9_-]{22})\.(\d{13,15})\.([A-Za-z0-9_-]{43})$/

/** The HMAC a frame code carries: of the module, the nonce and the expiry, under the secret. */
function frameMac(secret: string, moduleId: string, nonce: string, expires: number): string {
  return createHmac('sha256', secret).update(`kehikot frame|${moduleId}|${nonce}|${expires}`).digest('base64url')
}

/**
 * A new frame code for `moduleId`'s frame, good once and for `ms` (at most `FRAME_CODE_MS`). The host
 * makes one for every frame address it hands its page; the code names the module, so it opens no
 * other module's frame. Never logged: it opens one page's ticket until it is used or expires.
 */
export function frameCode(secret: string, moduleId: string, options: { now?: number; ms?: number } = {}): string {
  const now = options.now ?? Date.now()
  const ms = Math.min(Math.max(1, Math.floor(options.ms ?? FRAME_CODE_MS)), FRAME_CODE_MS)
  const nonce = randomBytes(16).toString('base64url')
  const expires = now + ms
  return `${nonce}.${expires}.${frameMac(secret, moduleId, nonce, expires)}`
}

/**
 * `address` with a fresh frame code for `moduleId`, or as it is when no secret is in force (the
 * compatibility window) or it is not an absolute address. The one way a host spells a frame's address.
 */
export function withFrameCode(address: string, secret: string | null, moduleId: string, options: { now?: number; ms?: number } = {}): string {
  if (secret === null) return address
  let url: URL
  try {
    url = new URL(address)
  } catch {
    return address
  }
  url.searchParams.set(FRAME_PARAM, frameCode(secret, moduleId, options))
  return url.toString()
}

/** A module's check of the frame codes it is opened with. */
export interface FrameCodes {
  /**
   * Whether `code` is a frame code for this module, unexpired, and not used before; a code admitted
   * once is never admitted again. Constant-time in the HMAC.
   */
  admit(code: string | null | undefined): boolean
}

/**
 * The frame codes `moduleId` admits under `secret`. Each nonce admitted is kept, in memory only, until
 * its code expires, so a code read off a frame's address (a history entry, someone's screen) opens
 * nothing a second time. What is kept is bounded by what the host made in the last minute: a nonce is
 * remembered only after its HMAC checks.
 */
export function frameCodes(secret: string, moduleId: string, now: () => number = Date.now): FrameCodes {
  const used = new Map<string, number>()
  return {
    admit(code) {
      if (typeof code !== 'string') return false
      const match = FRAME_CODE.exec(code)
      if (!match) return false
      const nonce = match[1]!
      const expires = Number(match[2])
      const at = now()
      for (const [kept, until] of used) if (until < at) used.delete(kept)
      if (!Number.isSafeInteger(expires) || expires < at || expires - at > FRAME_CODE_MS) return false
      if (!same(match[3]!, frameMac(secret, moduleId, nonce, expires)) || used.has(nonce)) return false
      used.set(nonce, expires)
      return true
    },
  }
}

/** The refusal for a request without the secret, with status 401. */
export interface SecretRefusal {
  status: 401
  body: { ok: false; error: string; refused: typeof SECRET_REFUSED }
  headers: Record<string, string>
}

/**
 * The refusal for a request that does not carry the secret, or `null` when it does or when no
 * secret is in force:
 *
 *     const no = requireSecret(request.headers, launchSecret())
 *     if (no) return no
 */
export function requireSecret(headers: HeaderSource, secret: string | null, error: string = SECRET_REFUSAL): SecretRefusal | null {
  if (launched(headers, secret)) return null
  return { status: 401, body: { ok: false, error, refused: SECRET_REFUSED }, headers: { 'www-authenticate': 'Bearer realm="kehikot"' } }
}
