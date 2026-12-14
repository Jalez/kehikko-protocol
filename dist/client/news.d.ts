/**
 * 2.146.0. Re-read on news (`NewsReader`, `src/news.ts`): hand it the print of the topics the page shows
 * (`newsStamp(context, { topics })`) and whether the page is on screen, and it calls `read` once per burst
 * when that print moved. The first print is taken as read: the page does its own first read.
 *
 *     useNews(newsStamp(host.context, { topics: [CONTENT_MESSAGES] }), host.visible, read)
 *
 * 2.179.0: push is never the only way. It also reads every `safetyMs` while the page is on screen (`NEWS_SAFETY_MS`
 * by default, 3 min), and once when it is shown again if that time ran out while it was hidden. `{ safetyMs: 0 }`
 * turns that off, for a reader whose `read` is itself pushed.
 */
export declare function useNews(stamp: string, visible: boolean, read: () => void, options?: {
    safetyMs?: number;
}): void;
