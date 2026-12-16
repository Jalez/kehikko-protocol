import { type ContentChange } from './content.js';
import { z } from './zod.js';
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
/** A project's Inbox record: a module's list taken, a line kept, a person's seen, dismiss or forget. */
export declare const NEWS_INBOX = "inbox";
/** A project's notice board: a notice posted, kept, declined or ended. */
export declare const NEWS_NOTICES = "notices";
/** The person's list of projects (not one project's): a project added, found again where it moved, or removed. */
export declare const NEWS_PROJECTS = "projects";
/** What is registered on this host (not one project's): a module registered, installed, updated, uninstalled, or one that answered and no longer does. */
export declare const NEWS_REGISTRY = "registry";
/** A project's parent spaces: runs started or ended, the queue, the budget, a space switched on or off. */
export declare const NEWS_ORCHESTRATION = "orchestration";
/**
 * The other way round: a module tells the HOST that the place or facts of one of its agent sessions moved
 * (`content.changed` with `topic: NEWS_FACTS` and the session's `token`), so the host re-reads that session's
 * place and facts once instead of asking every session on a clock. Not a topic a module follows.
 */
export declare const NEWS_FACTS = "facts";
/** Topics that hold for every project of the host at once: `followNews` and `/host/news` follow them with no project. */
export declare const NEWS_GLOBAL_TOPICS: readonly string[];
/**
 * The topic that moves whenever what a method answers may have changed. A module that asks one of these again on a
 * timer polls for news it is already pushed; `check:polling` fails it.
 */
export declare const NEWS_FOR_METHOD: Readonly<Record<string, string>>;
/**
 * 2.179.0. Topics with no method of their own above, and the methods whose grant holds them: a module may follow a
 * topic on `/host/news` when it may ask one of the methods of that topic (`NEWS_FOR_METHOD`, or these). An empty list
 * is a topic any registered module may follow: `registry` says only that what is registered moved.
 */
export declare const NEWS_ALSO_HELD_BY: Readonly<Record<string, readonly string[]>>;
/** Every topic a module's server may follow on `/host/news`. */
export declare const NEWS_TOPICS: readonly string[];
/**
 * The methods whose grant lets a module follow `topic`: `[]` for one any registered module may follow, null for a topic
 * that is not followed on `/host/news`. Pure; the host judges each with `hold` against what the module declares.
 */
export declare function newsTopicMethods(topic: string): readonly string[] | null;
/** The host's route: `GET /host/news?module=&pass=&topics=a,b&project=<folder>`, a `text/event-stream`. */
export declare const NEWS_PATH = "/host/news";
/** The first host version that serves `NEWS_PATH`; `followNews` reads an older one on its fallback clock. */
export declare const NEWS_SINCE = "2.179.0";
/** How often the host writes a `: beat` comment on a quiet feed; a follower that hears nothing for twice this reconnects. */
export declare const NEWS_BEAT_MS = 25000;
/** At most this many topics on one feed. */
export declare const NEWS_MOST_TOPICS = 16;
/**
 * One topic's revision: `<boot>.<n>`. `boot` is new each time the host starts, `n` counts the topic's moves since. Two
 * revisions are only ever compared for equality; a different one (a new boot included) means "read it again".
 */
export declare const newsRevision: z.ZodString;
/** A host-wide count of moves since `boot`: each `moved` carries its own, and the one before it on the same feed. */
export declare const newsSeq: z.ZodNumber;
/**
 * `event: hello`: sent once on connect. `seq` is the host's count now. `topics` is the current revision of every topic
 * asked for. `replayed: true` when the feed was opened with `since` and `boot` of this boot and every move after `since`
 * was still kept (`NEWS_KEPT`): those follow as `moved` events right after, and nothing else needs reading. `false`:
 * read every topic once (a new boot, or the gap was longer than the host keeps).
 */
export declare const newsHelloSchema: z.ZodObject<{
    boot: z.ZodString;
    seq: z.ZodNumber;
    topics: z.ZodRecord<z.ZodString, z.ZodString>;
    replayed: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    seq: number;
    boot: string;
    topics: Record<string, string>;
    replayed?: boolean | undefined;
}, {
    seq: number;
    boot: string;
    topics: Record<string, string>;
    replayed?: boolean | undefined;
}>;
export type NewsHello = z.infer<typeof newsHelloSchema>;
/**
 * `event: moved`: one topic moved (bursts gathered over `NEWS_COALESCE_MS`), with the epic when the host can tell which.
 * `seq` is this move's; `after` is the `seq` of the event this feed was sent before it (the hello's for the first), so a
 * follower that sees an `after` other than the last `seq` it heard knows it missed one, and reconnects with `since`.
 */
export declare const newsMovedSchema: z.ZodObject<{
    topic: z.ZodString;
    rev: z.ZodString;
    epic: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    seq: z.ZodNumber;
    after: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    after: number;
    rev: string;
    seq: number;
    topic: string;
    epic?: string | null | undefined;
}, {
    after: number;
    rev: string;
    seq: number;
    topic: string;
    epic?: string | null | undefined;
}>;
export type NewsMoved = z.infer<typeof newsMovedSchema>;
/**
 * How many moves the host keeps, in memory only, to replay to a feed that reconnects with `since`. Past it, the
 * follower reads every topic once. Nothing is written: a host restart starts a new `boot` with nothing kept.
 */
export declare const NEWS_KEPT = 512;
/** One SSE message as written: `event: <kind>\ndata: <json>\n\n`. The host's writer and tests share it. */
export declare function newsEvent(kind: 'hello' | 'moved', data: NewsHello | NewsMoved): string;
/** The topics of a `topics=` parameter: split on commas, trimmed, deduplicated, empties dropped. Pure. */
export declare function newsTopicsOf(said: string | null | undefined): string[];
/** How long a burst of news is gathered into one re-read. */
export declare const NEWS_COALESCE_MS = 50;
/**
 * A string that moves when, and only when, one of `topics` moved: `contentStamp` over the content sources, and the
 * tracker reading's last change (`trackerChangedAt`, 2.184.0: `changedAt`, else `at`) when `NEWS_TRACKER` is among
 * them. `epic` as `contentStamp` takes it.
 */
export declare function newsStamp(context: {
    content?: readonly ContentChange[];
    tracker?: {
        at?: string | null;
        changedAt?: string | null;
    };
} | null | undefined, about: {
    topics: readonly string[];
    epic?: string | null;
}): string;
/**
 * 2.179.0. How often a reader of news reads again anyway, news or not: push is never the only way something is learned.
 * A move that fell between a dropped stream and its reconnect, or a writer that forgot to say so, is read within this.
 */
export declare const NEWS_SAFETY_MS: number;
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
    private readonly safetyMs;
    /**
     * `safetyMs` (2.179.0): read again this often while visible even with no news, `NEWS_SAFETY_MS` by default; a hidden
     * page reads once when shown if the safety clock ran out meanwhile. `0` turns it off (a reader whose news is
     * already its own safety net, or a test).
     */
    constructor(read: () => void, wait?: number, safetyMs?: number);
    saw(stamp: string, visible?: boolean): void;
    /** Forget what was read: the next stamp is taken as read again (a module that re-read everything, say on a project switch). */
    reset(): void;
    stop(): void;
}
