/**
 * 2.146.0. Re-read on news (`NewsReader`, `src/news.ts`): hand it the print of the topics the page shows
 * (`newsStamp(context, { topics })`) and whether the page is on screen, and it calls `read` once per burst
 * when that print moved, never on a timer. The first print is taken as read: the page does its own first read.
 *
 *     useNews(newsStamp(host.context, { topics: [CONTENT_MESSAGES] }), host.visible, read)
 */
export declare function useNews(stamp: string, visible: boolean, read: () => void): void;
