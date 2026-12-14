/**
 * 2.179.0. A module's SERVER follows the host's news (`/host/news`, docs/content.md#news): one stream from the module to
 * the host, by topic, the same news the host's page hears on `/host/watch`. The module re-reads a topic when it moved,
 * never on a clock of its own. Node-only, like the rest of `/serve`.
 *
 *     const news = followNews({
 *       module: ID, project, topics: ['messages', 'spaces'],
 *       onMoved: (topic) => dirty.add(topic),
 *       fallback: { read: () => readEverything(), everyMs: 60_000 },
 *     })
 *
 * What it promises, and how:
 *
 * - **Nothing lost silently.** Each `moved` carries the host's `seq` and the `after` it follows on this feed; an `after`
 *   that is not the last `seq` heard is a gap, and the feed is opened again with `since`. The host replays what it
 *   still keeps (`NEWS_KEPT`, memory only), or says it cannot (`replayed: false`) and every topic is read once.
 * - **A drop is noticed.** The host writes a beat every `NEWS_BEAT_MS`; nothing heard for twice that, or a closed stream,
 *   opens it again, 500 ms doubling to 30 s.
 * - **A new boot** (the host restarted) is a new `boot` in the hello: every topic is read once. No replay log survives
 *   a restart, on purpose.
 * - **Push is never the only way.** Every `safetyMs` (`NEWS_SAFETY_MS`, on by default) the revisions are asked once and
 *   every topic is read again. A revision that moved without its news reaching this feed is a CATCH: logged as a bug
 *   and counted (`state().caught`); a healthy run has none.
 * - **An older host** (one that answers `NEWS_PATH` with 404, or not with a stream) is read the old way:
 *   `fallback.read` every `fallback.everyMs`, the module's interval from before this existed.
 *
 * `onMoved` should be cheap — mark the topic dirty and read on next use — since a reconnect calls it once per topic.
 * Never throws.
 */
export interface FollowNewsOptions {
    /** This module's id: who follows. Its manifest's `declares.uses` is what each topic is held to. */
    module: string;
    /** The topics to follow (`NEWS_TOPICS`). */
    topics: readonly string[];
    /** The project the news is about, as its absolute folder. Left out only when every topic is global (`NEWS_GLOBAL_TOPICS`). */
    project?: string;
    /**
     * A topic moved: read it again. `why`: `moved` (the host said so), `reconnect` (the feed was away longer than the
     * host keeps, or the host restarted), `safety` (the slow safety-net read). `epic` when the host could tell which.
     */
    onMoved(topic: string, about: {
        why: 'moved' | 'reconnect' | 'safety';
        epic?: string | null;
    }): void | Promise<void>;
    /** How to read on a host before `NEWS_SINCE`: `read` every `everyMs`. Without it, an older host means no news at all. */
    fallback?: {
        read(): void | Promise<void>;
        everyMs: number;
    };
    /** The safety-net read's interval, in ms. Default `NEWS_SAFETY_MS`; `0` turns it off (tests only). */
    safetyMs?: number;
    env?: Record<string, string | undefined>;
    /** Injected by the tests. */
    fetch?: typeof fetch;
    log?: (line: string) => void;
    /** Injected by the tests: the reconnect waits, first and most. */
    backoff?: {
        firstMs: number;
        mostMs: number;
    };
    /** Injected by the tests: how long a silent feed is believed. Default twice `NEWS_BEAT_MS`. */
    silentMs?: number;
}
/** How a follower stands, for a module's own diagnostics and for tests. */
export interface NewsFollowState {
    /** `push`: a stream is open. `connecting`: opening one, or waiting to. `fallback`: the host is older; read on the clock. `stopped`. */
    mode: 'push' | 'connecting' | 'fallback' | 'stopped';
    boot: string | null;
    /** The last `seq` heard. */
    seq: number | null;
    /** Feeds opened after the first. */
    reconnects: number;
    /** Gaps seen inside one feed (an `after` that was not the last `seq`). */
    gaps: number;
    /** Reconnects the host replayed (`replayed: true`), rather than every topic being read again. */
    replays: number;
    /** Revisions the safety net found moved with no news of it on this feed: each one is a bug. */
    caught: number;
}
export interface NewsFollower {
    stop(): void;
    state(): NewsFollowState;
    /** Run the safety-net read now (tests, or a module that knows it slept). */
    safety(): Promise<void>;
}
/** The feed's URL on one origin. Pure; exported for tests. */
export declare function newsUrl(origin: string, asked: {
    module: string;
    pass: string;
    topics: readonly string[];
    project?: string;
    since?: {
        boot: string;
        seq: number;
    } | null;
    once?: boolean;
}): string;
/** Splits a stream of SSE text into its messages. Pure; exported for tests. */
export declare function sseMessages(buffer: string): {
    messages: {
        event: string;
        data: string;
    }[];
    rest: string;
    heard: boolean;
};
/** 2.179.0. Follow the host's news for `topics` from a module's server. See the essay above. */
export declare function followNews(options: FollowNewsOptions): NewsFollower;
