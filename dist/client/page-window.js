import { PAGE_WINDOW_SAYS, pageWindowFits, pageWindowOffered, pageWindowSaid, pageWindowUnavailable } from '../page-window.js';
import { hostTooOld } from '../fit.js';
import { PERSON_ANSWERS_WITHIN_MS } from './connect.js';
/**
 * 2.117.0. Ask the host to show a page in a window of its own, and say what became of it: always one of the
 * four outcomes, whatever the host is. Call it IN the handler of the person's press, before anything is
 * awaited. A host that does not answer it (`pageWindowOffered`) is not asked and is `unavailable`, so a module
 * runs on every host and offers what it does without one (Save a copy). It waits for a person, as long as
 * `PERSON_ANSWERS_WITHIN_MS`. Never throws.
 */
export async function openPageWindow(host, page, options = {}) {
    if (!pageWindowOffered(host.answers))
        return pageWindowUnavailable(PAGE_WINDOW_SAYS.tooOld);
    if (!pageWindowFits(page.html))
        return { outcome: 'too-big', why: PAGE_WINDOW_SAYS.tooBig };
    try {
        return pageWindowSaid(await host.request('page.window', page, { within: options.within ?? PERSON_ANSWERS_WITHIN_MS }));
    }
    catch (error) {
        const refusal = error?.refusal;
        if (hostTooOld(error))
            return pageWindowUnavailable(PAGE_WINDOW_SAYS.tooOld);
        if (refusal && refusal.reason !== 'silent' && typeof refusal.error === 'string' && refusal.error.trim())
            return pageWindowUnavailable(refusal.error);
        return pageWindowUnavailable(PAGE_WINDOW_SAYS.unanswered);
    }
}
