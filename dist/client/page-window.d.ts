import { type PageWindowResult } from '../page-window.js';
/** What of the host this needs: a connection's `request`, and what the greeting said it answers. `useHost` and the store have both. */
export interface PageWindowHost {
    answers: readonly string[] | null;
    request(method: 'page.window', params: {
        title: string;
        html: string;
    }, options?: {
        within?: number;
    }): Promise<unknown>;
}
/**
 * 2.117.0. Ask the host to show a page in a window of its own, and say what became of it: always one of the
 * four outcomes, whatever the host is. Call it IN the handler of the person's press, before anything is
 * awaited. A host that does not answer it (`pageWindowOffered`) is not asked and is `unavailable`, so a module
 * runs on every host and offers what it does without one (Save a copy). It waits for a person, as long as
 * `PERSON_ANSWERS_WITHIN_MS`. Never throws.
 */
export declare function openPageWindow(host: PageWindowHost, page: {
    title: string;
    html: string;
}, options?: {
    within?: number;
}): Promise<PageWindowResult>;
