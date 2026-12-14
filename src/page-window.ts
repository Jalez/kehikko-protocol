import { z } from './zod.js'

import { LIMITS } from './limits.js'
import { plainWords, whySaid } from './plain.js'

/**
 * 2.117.0. A page a module made, shown in a window of its own OUTSIDE the canvas (`page.window`): only from the
 * module's page, only on the person's fresh press there, and the HOST asks the person EVERY time before
 * anything opens. The window is a separate program's, which knows no module and no host. Nothing here is for
 * an agent: it is not a server method, no header press reaches it, and no door of the host's does. Shapes,
 * and the pure reading both sides share. What a host owes, and what the window protects against and what it
 * does not: docs/page-window.md.
 */

/** How many bytes a page is, in UTF-8; `Infinity` past the most without counting on: no character takes less than one. */
export function pageBytes(html: string): number {
  return html.length > LIMITS.PAGE_WINDOW_HTML ? Infinity : new TextEncoder().encode(html).length
}

/** Whether a page is small enough to be asked for. */
export const pageWindowFits = (html: string): boolean => pageBytes(html) <= LIMITS.PAGE_WINDOW_HTML

const title = z
  .string()
  .transform((text) => plainWords(text).trim())
  .pipe(
    z
      .string()
      .min(1)
      .max(LIMITS.PAGE_WINDOW_TITLE)
      .refine((line) => !/[\n\t]/.test(line), { message: 'a title is one line' })
      .refine((line) => /[\p{L}\p{N}\p{P}\p{S}]/u.test(line), { message: 'a title can be seen' }),
  )

/**
 * `page.window`'s params. `title`: what the page is called, one line; what is not seen but is read is taken
 * out when it is read (`plainWords`), so what the person is shown is what is sent on. `html`: the whole page,
 * sent on byte for byte. There is nothing else to say: the module, its frame and the project are what the host
 * knows of who asked, and a key beside these two is left out.
 */
export const pageWindowParams = z.object({
  title,
  html: z
    .string()
    .min(1)
    .refine(pageWindowFits, { message: `the page is at most ${LIMITS.PAGE_WINDOW_HTML} bytes` }),
})
export type PageWindowParams = z.infer<typeof pageWindowParams>

/**
 * - `opened`: the person said Open, and the window is open.
 * - `declined`: the person said no, or the host did not ask them (no press, a question open already).
 * - `unavailable`: there is nothing here that can open one safely.
 * - `too-big`: the page is larger than `LIMITS.PAGE_WINDOW_HTML`.
 */
export const PAGE_WINDOW_OUTCOMES = ['opened', 'declined', 'unavailable', 'too-big'] as const
export type PageWindowOutcome = (typeof PAGE_WINDOW_OUTCOMES)[number]

/** The answer. `why`, in words for the person, whenever it is not `opened`. */
export const pageWindowResult = z
  .object({
    outcome: z.enum(PAGE_WINDOW_OUTCOMES),
    why: z.string().max(LIMITS.REASON).default(''),
  })
  .refine((said) => said.outcome === 'opened' || said.why.trim() !== '', { message: 'a no says why', path: ['why'] })
export type PageWindowResult = z.infer<typeof pageWindowResult>

/** The words of a no. */
export const PAGE_WINDOW_SAYS = {
  malformed: `Nothing was opened: it takes a page, and a title of one line and at most ${LIMITS.PAGE_WINDOW_TITLE} characters.`,
  tooBig: `The page is larger than ${LIMITS.PAGE_WINDOW_HTML / 1024 / 1024} MB, so it was not opened.`,
  noPress: 'Nothing was opened: this takes a press in the module’s page, just before.',
  asking: 'Nothing was opened: you are being asked about another page.',
  no: 'It was not opened: you said no.',
  unavailable: 'Only the Kehikot app can open this in its own window.',
  tooOld: 'This Kehikot cannot open a page in its own window.',
  unreadable: 'Kehikot answered with something of another shape, so it is not known whether it was opened.',
  unanswered: 'There was no answer, so it is not known whether it was opened.',
} as const

const no = (outcome: Exclude<PageWindowOutcome, 'opened'>, why: string): PageWindowResult => ({ outcome, why: whySaid(why, 'It gave no reason.') })
/** A window declined, in words. */
export const pageWindowDeclined = (why: string): PageWindowResult => no('declined', why)
/** A window nothing here can open, in words. */
export const pageWindowUnavailable = (why: string = PAGE_WINDOW_SAYS.unavailable): PageWindowResult => no('unavailable', why)

/**
 * How the call reached the host. `pressed`: the person pressed in that page just now, read when the call
 * arrived. `asking`: a question of this kind is open already, whichever module's. `can`: this host can open
 * one now, with every one of the window's limits in place.
 */
export interface PageWindowFrom {
  pressed: boolean
  asking: boolean
  can: boolean
}

export type PageWindowRead = { ok: true; title: string; html: string; bytes: number } | { ok: false; result: PageWindowResult }

/**
 * A call as a host reads it, before it asks the person anything: the press, the size, the shape, whether one
 * can be opened at all, and that no other question is open. What comes back is what is SHOWN and what is
 * OPENED, both: never the params themselves. Pure; never throws.
 */
export function readPageWindow(raw: unknown, from: PageWindowFrom): PageWindowRead {
  const refused = (result: PageWindowResult): PageWindowRead => ({ ok: false, result })
  if (!from.pressed) return refused(pageWindowDeclined(PAGE_WINDOW_SAYS.noPress))
  const said = raw && typeof raw === 'object' ? (raw as { html?: unknown }) : {}
  if (typeof said.html === 'string' && !pageWindowFits(said.html)) return refused(no('too-big', PAGE_WINDOW_SAYS.tooBig))
  const params = pageWindowParams.safeParse(raw)
  if (!params.success) return refused(pageWindowDeclined(PAGE_WINDOW_SAYS.malformed))
  if (!from.can) return refused(pageWindowUnavailable())
  if (from.asking) return refused(pageWindowDeclined(PAGE_WINDOW_SAYS.asking))
  return { ok: true, ...params.data, bytes: pageBytes(params.data.html) }
}

/**
 * Whether this host answers `page.window` for this module, from the greeting (the client's `answers`, or
 * `readAnswers(hello)`). False for a host before 2.117.0, for one that did not grant it, for none, and before the
 * greeting: offer no press then, or offer what the module can do without it.
 */
export const pageWindowOffered = (answers: readonly string[] | null | undefined): boolean => answers?.includes('page.window') === true

/** The answer read by the module that asked: never throws, and one of another shape is `unavailable`. */
export function pageWindowSaid(data: unknown): PageWindowResult {
  const read = pageWindowResult.safeParse(data)
  return read.success ? read.data : pageWindowUnavailable(PAGE_WINDOW_SAYS.unreadable)
}
