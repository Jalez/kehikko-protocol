import { PAGE_WINDOW_SAYS, pageWindowFits, pageWindowOffered, pageWindowSaid, pageWindowUnavailable, type PageWindowResult } from '../page-window.js'
import { hostTooOld } from '../fit.js'
import { PERSON_ANSWERS_WITHIN_MS } from './connect.js'

/** What of the host this needs: a connection's `request`, and what the greeting said it answers. `useHost` and the store have both. */
export interface PageWindowHost {
  answers: readonly string[] | null
  request(method: 'page.window', params: { title: string; html: string }, options?: { within?: number }): Promise<unknown>
}

/**
 * 2.117.0. Ask the host to show a page in a window of its own, and say what became of it: always one of the
 * four outcomes, whatever the host is. Call it IN the handler of the person's press, before anything is
 * awaited. A host that does not answer it (`pageWindowOffered`) is not asked and is `unavailable`, so a module
 * runs on every host and offers what it does without one (Save a copy). It waits for a person, as long as
 * `PERSON_ANSWERS_WITHIN_MS`. Never throws.
 */
export async function openPageWindow(host: PageWindowHost, page: { title: string; html: string }, options: { within?: number } = {}): Promise<PageWindowResult> {
  if (!pageWindowOffered(host.answers)) return pageWindowUnavailable(PAGE_WINDOW_SAYS.tooOld)
  if (!pageWindowFits(page.html)) return { outcome: 'too-big', why: PAGE_WINDOW_SAYS.tooBig }
  try {
    return pageWindowSaid(await host.request('page.window', page, { within: options.within ?? PERSON_ANSWERS_WITHIN_MS }))
  } catch (error) {
    const refusal = (error as { refusal?: { reason?: unknown; error?: unknown } } | null)?.refusal
    if (hostTooOld(error)) return pageWindowUnavailable(PAGE_WINDOW_SAYS.tooOld)
    if (refusal && refusal.reason !== 'silent' && typeof refusal.error === 'string' && refusal.error.trim()) return pageWindowUnavailable(refusal.error)
    return pageWindowUnavailable(PAGE_WINDOW_SAYS.unanswered)
  }
}
