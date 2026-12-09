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
const CONNECTING = 0;
const OPEN = 1;
const CLOSED = 2;
export class StreamSource {
    static CONNECTING = CONNECTING;
    static OPEN = OPEN;
    static CLOSED = CLOSED;
    url;
    readyState = CONNECTING;
    onopen = null;
    onmessage = null;
    onerror = null;
    init;
    listeners = new Map();
    lastEventId = '';
    retry;
    abort = null;
    timer = null;
    constructor(url, init = {}) {
        this.url = url;
        this.init = init;
        this.retry = init.retryMs ?? 3000;
        this.connect();
    }
    addEventListener(type, listener) {
        let set = this.listeners.get(type);
        if (!set)
            this.listeners.set(type, (set = new Set()));
        set.add(listener);
    }
    removeEventListener(type, listener) {
        this.listeners.get(type)?.delete(listener);
    }
    close() {
        this.readyState = CLOSED;
        if (this.timer !== null)
            clearTimeout(this.timer);
        this.timer = null;
        this.abort?.abort();
        this.abort = null;
    }
    connect() {
        if (this.readyState === CLOSED)
            return;
        const abort = new AbortController();
        this.abort = abort;
        const headers = { accept: 'text/event-stream', ...(this.init.headers?.() ?? {}) };
        if (this.lastEventId)
            headers['last-event-id'] = this.lastEventId;
        void (this.init.fetch ?? fetch)(this.url, { headers, cache: 'no-store', signal: abort.signal })
            .then((response) => this.read(response, abort))
            .catch(() => this.again(abort));
    }
    async read(response, abort) {
        if (abort.signal.aborted || this.readyState === CLOSED)
            return;
        const type = response.headers.get('content-type') ?? '';
        if (response.status !== 200 || !/^text\/event-stream\b/i.test(type) || !response.body) {
            void response.body?.cancel().catch(() => { });
            this.fail();
            return;
        }
        this.readyState = OPEN;
        this.onopen?.({ type: 'open' });
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        const parse = this.parser();
        try {
            for (;;) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                if (abort.signal.aborted)
                    return;
                parse(value);
            }
        }
        catch {
            /* The connection dropped mid-stream: reconnect, as an end does. */
        }
        this.again(abort);
    }
    /** The stream ended or the request failed: tell, then try again after the reconnection time. */
    again(abort) {
        if (abort.signal.aborted || this.readyState === CLOSED || this.abort !== abort)
            return;
        this.readyState = CONNECTING;
        this.onerror?.({ type: 'error' });
        if (this.readyState === CLOSED)
            return;
        this.timer = setTimeout(() => {
            this.timer = null;
            this.connect();
        }, this.retry);
    }
    /** The answer was not a stream: give up for good, as `EventSource` does. */
    fail() {
        this.readyState = CLOSED;
        this.abort = null;
        this.onerror?.({ type: 'error' });
    }
    /** The event-stream format, fed in chunks that may split a line anywhere, `\r\n` included. */
    parser() {
        let carried = '';
        let first = true;
        let data = [];
        let event = '';
        let id = null;
        const dispatch = () => {
            if (id !== null)
                this.lastEventId = id;
            id = null;
            const name = event || 'message';
            event = '';
            if (data.length === 0)
                return;
            const message = { type: name, data: data.join('\n'), lastEventId: this.lastEventId };
            data = [];
            if (this.readyState === CLOSED)
                return;
            if (name === 'message')
                this.onmessage?.(message);
            for (const listener of [...(this.listeners.get(name) ?? [])])
                listener(message);
        };
        const line = (text) => {
            if (text === '')
                return dispatch();
            if (text.startsWith(':'))
                return;
            const colon = text.indexOf(':');
            const field = colon === -1 ? text : text.slice(0, colon);
            let value = colon === -1 ? '' : text.slice(colon + 1);
            if (value.startsWith(' '))
                value = value.slice(1);
            if (field === 'data')
                data.push(value);
            else if (field === 'event')
                event = value;
            else if (field === 'id') {
                if (!value.includes('\0'))
                    id = value;
            }
            else if (field === 'retry' && /^\d+$/.test(value))
                this.retry = Number(value);
        };
        return (chunk) => {
            let text = carried + chunk;
            if (first && text.length > 0) {
                if (text.charCodeAt(0) === 0xfeff)
                    text = text.slice(1);
                first = false;
            }
            let start = 0;
            for (let i = 0; i < text.length; i++) {
                const c = text[i];
                if (c !== '\n' && c !== '\r')
                    continue;
                /* A `\r` that ends the chunk may be the first half of `\r\n`: wait for the next one. */
                if (c === '\r' && i === text.length - 1)
                    break;
                line(text.slice(start, i));
                if (c === '\r' && text[i + 1] === '\n')
                    i++;
                start = i + 1;
            }
            carried = text.slice(start);
        };
    }
}
