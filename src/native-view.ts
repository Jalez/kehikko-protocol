import { z } from './zod.js'
import { LIMITS } from './limits.js'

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
export const NATIVE_SIDE_MOST = 16384

/**
 * Where in the asking module's OWN frame the page goes, in that frame's CSS pixels from its top left. The host adds
 * where the frame is; a module never says, or learns, where it is on the canvas.
 */
export const nativeRect = z.object({
  x: z.number().finite().min(-NATIVE_SIDE_MOST).max(NATIVE_SIDE_MOST),
  y: z.number().finite().min(-NATIVE_SIDE_MOST).max(NATIVE_SIDE_MOST),
  width: z.number().finite().min(0).max(NATIVE_SIDE_MOST),
  height: z.number().finite().min(0).max(NATIVE_SIDE_MOST),
})
export type NativeRect = z.infer<typeof nativeRect>

/** A native view's name, given by the host in `view.native.open`'s answer. */
export const NATIVE_SURFACE_ID = /^[A-Za-z0-9_-]{8,64}$/
const surfaceId = z.string().regex(NATIVE_SURFACE_ID)

/** What a native view may first show: an http(s) address, or nothing (`about:blank`). */
export const nativeUrl = z
  .string()
  .min(1)
  .max(LIMITS.URL)
  .refine((u) => u === 'about:blank' || /^https?:\/\/[^\s]+$/.test(u), {
    message: 'a native view opens an http: or https: address, or about:blank',
  })

/** Open a native view in the asking module's frame; answered with `nativeOpenResult`. */
export const nativeOpenParams = z.object({
  url: nativeUrl.default('about:blank'),
  rect: nativeRect,
})
export type NativeOpenParams = z.infer<typeof nativeOpenParams>

/**
 * `opened`: the page is there. `surface` names it in later calls, and `devtools` is the address of a DevTools
 * protocol WebSocket that drives that page and nothing else (on this machine only, with a token in it that stops
 * working when the view closes): navigate, read, type, click, as any DevTools client does. `declined`: there is no
 * native view here, now or for this module (`why` says which, in words a person reads); go on without one.
 */
export const NATIVE_OPEN_OUTCOMES = ['opened', 'declined'] as const
export type NativeOpenOutcome = (typeof NATIVE_OPEN_OUTCOMES)[number]

export const nativeOpenResult = z
  .object({
    outcome: z.enum(NATIVE_OPEN_OUTCOMES),
    surface: surfaceId.optional(),
    devtools: z
      .string()
      .max(LIMITS.URL)
      .regex(/^wss?:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d+\//)
      .optional(),
    why: z.string().max(LIMITS.REASON).default(''),
  })
  .refine((r) => r.outcome !== 'opened' || (r.surface !== undefined && r.devtools !== undefined), {
    message: 'an opened native view comes with its surface and its devtools address',
  })
export type NativeOpenResult = z.infer<typeof nativeOpenResult>

/**
 * Move or resize a native view within the module's frame, or hide it while the module's own page covers that part
 * (`shown: false`); answered with `nativePlaceResult`. Where the frame itself goes is the host's business.
 */
export const nativePlaceParams = z.object({
  surface: surfaceId,
  rect: nativeRect,
  shown: z.boolean().default(true),
})
export type NativePlaceParams = z.infer<typeof nativePlaceParams>

/** `no-such-surface`: closed, by the module or by the host (the frame went away). Open another. */
export const NATIVE_PLACE_OUTCOMES = ['placed', 'no-such-surface'] as const
export type NativePlaceOutcome = (typeof NATIVE_PLACE_OUTCOMES)[number]

export const nativePlaceResult = z.object({
  outcome: z.enum(NATIVE_PLACE_OUTCOMES),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type NativePlaceResult = z.infer<typeof nativePlaceResult>

/** Close a native view; answered with `nativeCloseResult`. The host also closes a module's views when its frame goes. */
export const nativeCloseParams = z.object({ surface: surfaceId })
export type NativeCloseParams = z.infer<typeof nativeCloseParams>

export const NATIVE_CLOSE_OUTCOMES = ['closed', 'no-such-surface'] as const
export type NativeCloseOutcome = (typeof NATIVE_CLOSE_OUTCOMES)[number]

export const nativeCloseResult = z.object({ outcome: z.enum(NATIVE_CLOSE_OUTCOMES) })
export type NativeCloseResult = z.infer<typeof nativeCloseResult>
