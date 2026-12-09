/**
 * A server-sent-event stream read with `fetch`, shaped like the browser's `EventSource` (2.153.0).
 *
 * `EventSource` cannot carry a header, and a module's frame on its own name is cross-site to the
 * host page, so the session cookie its frame code set is not sent where a browser blocks third-party
 * cookies (WKWebView does). The page's own ticket is what its reads carry instead, as a header, and
 * this is the stream that can carry it. It keeps `EventSource`'s rules (the WHATWG HTML standard,
 * "Server-sent events"):
 *
 * - `readyState` is `CONNECTING`, `OPEN` or `CLOSED`; `onopen`, `onmessage`, `onerror` and named
 *   events through `addEventListener`.
 * - An answer that is not `200` with `text/event-stream` fails the stream: `CLOSED`, then `error`,
 *   and it is not tried again (the caller decides, as `follow` does).
 * - A stream that ends or a request that fails is opened again by itself after the reconnection
 *   time (the server's `retry:`, else `retryMs`), still `CONNECTING`, with `Last-Event-ID` set to
 *   the last `id:` it was sent.
 * - `close()` stops it for good.
 */
export interface StreamSourceInit {
    /** Headers for each connection, asked afresh every time it (re)connects. */
    headers?: () => Record<string, string>;
    /** The reconnection time until the server sends `retry:`. Default 3000, as browsers use. */
    retryMs?: number;
    /** For tests. Default: the page's own `fetch`. */
    fetch?: typeof fetch;
}
/** What a listener is handed: the fields of a `MessageEvent` that a stream sets. */
export interface StreamMessage {
    type: string;
    data: string;
    lastEventId: string;
}
type Listener = (message: StreamMessage) => void;
export declare class StreamSource {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 2;
    readonly url: string;
    readyState: number;
    onopen: ((event: {
        type: 'open';
    }) => void) | null;
    onmessage: Listener | null;
    onerror: ((event: {
        type: 'error';
    }) => void) | null;
    private readonly init;
    private readonly listeners;
    private lastEventId;
    private retry;
    private abort;
    private timer;
    constructor(url: string, init?: StreamSourceInit);
    addEventListener(type: string, listener: Listener): void;
    removeEventListener(type: string, listener: Listener): void;
    close(): void;
    private connect;
    private read;
    /** The stream ended or the request failed: tell, then try again after the reconnection time. */
    private again;
    /** The answer was not a stream: give up for good, as `EventSource` does. */
    private fail;
    /** The event-stream format, fed in chunks that may split a line anywhere, `\r\n` included. */
    private parser;
}
export {};
