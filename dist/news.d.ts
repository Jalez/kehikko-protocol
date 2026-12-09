import { type ContentChange } from './content.js';
/**
 * 2.146.0. News: re-read on a push, never on a timer (Jalez/kehikko#548). Design notes: docs/content.md#news.
 *
 * The host already pushes every module one stream of news, over the connection that carries its context: a topic
 * and when it last moved, never the data. A topic is a `context.content` source — the host's own (`CONTENT_HOST`,
 * `CONTENT_MESSAGES`, `CONTENT_SPACES`, `CONTENT_STEPS`, `CONTENT_STEP_STATUS`, `CONTENT_STEP_RECORD`) or a module's
 * id for what that module said changed (`content.changed`) — or `NEWS_TRACKER`, the tracker reading
 * (`context.tracker.at`). A module subscribes with `reacts: ['content']` (and `'tracker'`), keeps the print of the
 * topics it shows (`newsStamp`), and re-reads only when that print moved: `NewsReader` (or `useNews` from
 * `kehikot-module-protocol/client/react`) does it at most once per burst, and not while the page is hidden.
 */
/** The topic of the tracker reading: `context.tracker.at`, not a `context.content` source. */
export declare const NEWS_TRACKER = "tracker";
/**
 * The topic that moves whenever what a method answers may have changed. A module that asks one of these again on a
 * timer polls for news it is already pushed; `check:polling` fails it.
 */
export declare const NEWS_FOR_METHOD: Readonly<Record<string, string>>;
/** How long a burst of news is gathered into one re-read. */
export declare const NEWS_COALESCE_MS = 50;
/**
 * A string that moves when, and only when, one of `topics` moved: `contentStamp` over the content sources, and the
 * tracker reading's `at` when `NEWS_TRACKER` is among them. `epic` as `contentStamp` takes it.
 */
export declare function newsStamp(context: {
    content?: readonly ContentChange[];
    tracker?: {
        at?: string | null;
    };
} | null | undefined, about: {
    topics: readonly string[];
    epic?: string | null;
}): string;
/**
 * Re-reads on news, and only on news. `saw(stamp, visible)` with every context: a stamp other than the one last read
 * starts one read `NEWS_COALESCE_MS` later, whatever else arrives meanwhile; a hidden page reads when it is shown
 * again, once, and only if the stamp moved while it was hidden. The first stamp it sees is taken as read: the module
 * does its own first read. Framework-free; `useNews` is the React form.
 */
export declare class NewsReader {
    #private;
    private readonly read;
    private readonly wait;
    constructor(read: () => void, wait?: number);
    saw(stamp: string, visible?: boolean): void;
    /** Forget what was read: the next stamp is taken as read again (a module that re-read everything, say on a project switch). */
    reset(): void;
    stop(): void;
}
