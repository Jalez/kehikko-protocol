import { FRAME_PARAM } from '../page.js';
import { type HeaderSource } from './gate.js';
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
export declare const LAUNCH_SECRET_ENV = "KEHIKOT_LAUNCH_SECRET";
/** How many random bytes a secret is: 32, base64url (43 characters). */
export declare const LAUNCH_SECRET_BYTES = 32;
/** The query parameter a page is opened with once, to be given the session cookie (`launchCode`). */
export declare const LAUNCH_PARAM = "kehikot-launch";
/** The `refused` mark on a refusal for want of the secret, so a caller can tell it from any other 403. */
export declare const SECRET_REFUSED = "secret";
/**
 * What a request without the secret is told, with status 401. Never a bare 401: an agent whose Kehikot doors
 * came from a saved MCP config is told how to get a door that carries the key.
 */
export declare const SECRET_REFUSAL = "This door answers only what the person\u2019s own Kehikot started, and this request did not carry its launch key (Authorization: Bearer \u2026). Nothing was done. An agent whose Kehikot doors come from a saved MCP config is not connected through Kehikot: start the conversation from Kehikot, or place it with the agent module\u2019s /kehikot-here command, and use the doors that hands over \u2014 they carry the key.";
/** What a page without the person's session is told: it was opened outside their Kehikot. */
export declare const SESSION_REFUSAL = "This page was opened without the session the person\u2019s Kehikot gives its own window, so its server does not answer it. Open it from Kehikot.";
/** A new secret: 32 random bytes, base64url. A host calls it once per start. */
export declare function mintLaunchSecret(): string;
/**
 * The secret this process was started with, or null — started by hand, or by a host that mints
 * none (the compatibility window). A value that is not a secret is null too, never a weak key.
 */
export declare function launchSecret(env?: Record<string, string | undefined>): string | null;
/** The headers a program sends to carry `secret`: `{ authorization: 'Bearer …' }`, or none without one. */
export declare function launchHeaders(secret?: string | null): Record<string, string>;
/** The bearer token on a request, or null. */
export declare function bearerOf(headers: HeaderSource): string | null;
/** Whether a request carries `secret` as its bearer token. Constant-time. */
export declare function carriesSecret(headers: HeaderSource, secret: string): boolean;
/**
 * The session cookie's name for `secret`. Cookies are not kept per port, and more than one host may
 * run on one machine (the app's and a development one), so each host's cookie has a name of its own.
 */
export declare function sessionCookieName(secret: string): string;
/**
 * The `Set-Cookie` value a host's page is given once it has shown the launch code: HttpOnly (no
 * script reads it), SameSite=Strict (no other site's page sends it), no `Max-Age` (it ends with the
 * window), `Path=/`. Every module's frame on 127.0.0.1 is sent it, which is what lets `/app` hand
 * that frame its ticket.
 */
export declare function sessionCookie(secret: string): string;
/** Whether a request carries the session cookie for `secret`. Constant-time. */
export declare function hasSession(headers: HeaderSource, secret: string): boolean;
/**
 * The code a host's page is opened with once (`?kehikot-launch=<code>`) by whoever started the
 * host and can read its secret — the desktop shell, or the address the host prints. Derived, so the
 * address bar never shows the secret itself.
 */
export declare function launchCode(secret: string): string;
/** Whether `carried` is the launch code for `secret`. Constant-time. */
export declare function sameLaunchCode(carried: string | null | undefined, secret: string): boolean;
/**
 * Whether a request is let in by the launch: no secret is in force (the compatibility window), it
 * carries the secret, or — `cookie`, for what a browser asks — the session cookie.
 */
export declare function launched(headers: HeaderSource, secret: string | null, cookie?: boolean): boolean;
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
export { FRAME_PARAM };
/** The longest a frame code lives: 60 seconds. A code saying it lives longer was not made by this rule. */
export declare const FRAME_CODE_MS = 60000;
/**
 * A new frame code for `moduleId`'s frame, good once and for `ms` (at most `FRAME_CODE_MS`). The host
 * makes one for every frame address it hands its page; the code names the module, so it opens no
 * other module's frame. Never logged: it opens one page's ticket until it is used or expires.
 */
export declare function frameCode(secret: string, moduleId: string, options?: {
    now?: number;
    ms?: number;
}): string;
/**
 * `address` with a fresh frame code for `moduleId`, or as it is when no secret is in force (the
 * compatibility window) or it is not an absolute address. The one way a host spells a frame's address.
 */
export declare function withFrameCode(address: string, secret: string | null, moduleId: string, options?: {
    now?: number;
    ms?: number;
}): string;
/** A module's check of the frame codes it is opened with. */
export interface FrameCodes {
    /**
     * Whether `code` is a frame code for this module, unexpired, and not used before; a code admitted
     * once is never admitted again. Constant-time in the HMAC.
     */
    admit(code: string | null | undefined): boolean;
}
/**
 * The frame codes `moduleId` admits under `secret`. Each nonce admitted is kept, in memory only, until
 * its code expires, so a code read off a frame's address (a history entry, someone's screen) opens
 * nothing a second time. What is kept is bounded by what the host made in the last minute: a nonce is
 * remembered only after its HMAC checks.
 */
export declare function frameCodes(secret: string, moduleId: string, now?: () => number): FrameCodes;
/** The refusal for a request without the secret, with status 401. */
export interface SecretRefusal {
    status: 401;
    body: {
        ok: false;
        error: string;
        refused: typeof SECRET_REFUSED;
    };
    headers: Record<string, string>;
}
/**
 * The refusal for a request that does not carry the secret, or `null` when it does or when no
 * secret is in force:
 *
 *     const no = requireSecret(request.headers, launchSecret())
 *     if (no) return no
 */
export declare function requireSecret(headers: HeaderSource, secret: string | null, error?: string): SecretRefusal | null;
