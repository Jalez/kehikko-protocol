import { z } from './zod.js';
import { LIMITS } from './limits.js';
/**
 * 2.205.0. A native view: a web page drawn by the app itself (on macOS, Chromium off-screen, its frames composited
 * under the window's webview), shown in a part of the asking module's own frame, and driven by the module over the
 * DevTools protocol. The module's page leaves that part transparent; the app draws the page there and the host keeps
 * it in place while the canvas scrolls, and while a container moves, resizes or folds it shows a still picture of
 * the page instead. Anything drawn over that part, by the host or by the module, is drawn over the page as usual.
 *
 * A host that cannot (no desktop app, a platform without it, the app's runtime not there yet) answers `declined`
 * and the module goes on as it would without one. Design notes: docs/native-view.md.
 */
/** The most a side of a native view may be, in CSS pixels. */
export const NATIVE_SIDE_MOST = 16384;
/**
 * Where in the asking module's OWN frame the page goes, in that frame's CSS pixels from its top left. The host adds
 * where the frame is; a module never says, or learns, where it is on the canvas.
 */
export const nativeRect = /*#__PURE__*/ z.object({
    x: /*#__PURE__*/ z.number().finite().min(-NATIVE_SIDE_MOST).max(NATIVE_SIDE_MOST),
    y: /*#__PURE__*/ z.number().finite().min(-NATIVE_SIDE_MOST).max(NATIVE_SIDE_MOST),
    width: /*#__PURE__*/ z.number().finite().min(0).max(NATIVE_SIDE_MOST),
    height: /*#__PURE__*/ z.number().finite().min(0).max(NATIVE_SIDE_MOST),
});
/** A native view's name, given by the host in `view.native.open`'s answer. */
export const NATIVE_SURFACE_ID = /^[A-Za-z0-9_-]{8,64}$/;
const surfaceId = /*#__PURE__*/ z.string().regex(NATIVE_SURFACE_ID);
/** What a native view may first show: an http(s) address, or nothing (`about:blank`). */
export const nativeUrl = /*#__PURE__*/ z
    .string()
    .min(1)
    .max(LIMITS.URL)
    .refine((u) => u === 'about:blank' || /^https?:\/\/[^\s]+$/.test(u), {
    message: 'a native view opens an http: or https: address, or about:blank',
});
/** Open a native view in the asking module's frame; answered with `nativeOpenResult`. */
export const nativeOpenParams = /*#__PURE__*/ z.object({
    url: /*#__PURE__*/ nativeUrl.default('about:blank'),
    rect: nativeRect,
});
/**
 * `opened`: the page is there. `surface` names it in later calls, and `devtools` is the address of a DevTools
 * protocol WebSocket that drives that page and nothing else (on this machine only, with a token in it that stops
 * working when the view closes): navigate, read, type, click, as any DevTools client does. `declined`: there is no
 * native view here, now or for this module (`why` says which, in words a person reads); go on without one.
 */
export const NATIVE_OPEN_OUTCOMES = ['opened', 'declined'];
export const nativeOpenResult = /*#__PURE__*/ z
    .object({
    outcome: /*#__PURE__*/ z.enum(NATIVE_OPEN_OUTCOMES),
    surface: /*#__PURE__*/ surfaceId.optional(),
    devtools: /*#__PURE__*/ z
        .string()
        .max(LIMITS.URL)
        .regex(/^wss?:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d+\//)
        .optional(),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
})
    .refine((r) => r.outcome !== 'opened' || (r.surface !== undefined && r.devtools !== undefined), {
    message: 'an opened native view comes with its surface and its devtools address',
});
/**
 * Move or resize a native view within the module's frame, or hide it while the module's own page covers that part
 * (`shown: false`); answered with `nativePlaceResult`. Where the frame itself goes is the host's business.
 */
export const nativePlaceParams = /*#__PURE__*/ z.object({
    surface: surfaceId,
    rect: nativeRect,
    shown: /*#__PURE__*/ z.boolean().default(true),
});
/** `no-such-surface`: closed, by the module or by the host (the frame went away). Open another. */
export const NATIVE_PLACE_OUTCOMES = ['placed', 'no-such-surface'];
export const nativePlaceResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(NATIVE_PLACE_OUTCOMES),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/** Close a native view; answered with `nativeCloseResult`. The host also closes a module's views when its frame goes. */
export const nativeCloseParams = /*#__PURE__*/ z.object({ surface: surfaceId });
export const NATIVE_CLOSE_OUTCOMES = ['closed', 'no-such-surface'];
export const nativeCloseResult = /*#__PURE__*/ z.object({ outcome: /*#__PURE__*/ z.enum(NATIVE_CLOSE_OUTCOMES) });
