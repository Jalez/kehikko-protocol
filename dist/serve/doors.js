import { BUILD_HEADER, START_HEADER, WELL_KNOWN, buildStamp } from '../index.js';
import { ORIGINS_ELEMENT, TICKET_HEADER } from '../page.js';
import { readJsonBody, readJsonRequest } from './body.js';
import { ELSEWHERE_REFUSAL, admits, asker, headerOf as headerIn } from './gate.js';
import { frameAncestors, frameOrigins } from './origins.js';
import { fillPage, pageDocument, ticketIn, withholdTicket } from './page.js';
import { FRAME_PARAM, SECRET_REFUSAL, SESSION_REFUSAL, frameCodes, launchSecret, launched, requireSecret, sessionCookie } from './secret.js';
import { sameTicket, ticketOf } from './ticket.js';
import { serverPassReply } from './ask.js';
import { SERVER_PASS_PATH } from '../server-ask.js';
import { eventFrame } from './events.js';
import { TOOLS_WATCH_HEADER, mcpPathOf, sayingListChanged, toolStream, toolsWatch, wantsToolStream, wantsToolsWatch } from './tools-changed.js';
export const PAGE_PATHS = ['/app', '/app/', '/'];
const oursByDefault = (path) => path === '/healthz' || path === '/mcp' || path.startsWith('/api/');
/** The path of a manifest's MCP door, of either transport; `/mcp` when it names none. */
function doorPathOf(manifest) {
    const url = manifest.mcp?.url;
    if (typeof url !== 'string')
        return '/mcp';
    try {
        return new URL(url, 'http://127.0.0.1').pathname;
    }
    catch {
        return '/mcp';
    }
}
/** A method that reads and changes nothing. */
const reads = (method) => method === 'GET' || method === 'HEAD' || method === 'OPTIONS';
/** What both forms of the doors work out once, from the options. */
function standing(options) {
    const build = options.build;
    const pages = new Set([...PAGE_PATHS, ...(options.pages ?? [])]);
    const ours = options.ours ?? oursByDefault;
    const open = options.openHealth === true;
    /* Read per request, like `frame-ancestors`: the page is told the same list its header carries. */
    const origins = () => frameOrigins(process.env, options.ancestors);
    const page = options.page;
    const secret = options.secret === undefined ? launchSecret() : options.secret;
    /* The frame codes this module admits (2.151.0): single-use, held in memory until they expire. */
    const codes = secret === null ? null : frameCodes(secret, options.manifest.id);
    /* This process's ticket, which its own page carries on a write: read once, it is per process. */
    let ticket;
    const minted = () => {
        if (ticket === undefined)
            ticket = typeof page === 'function' ? ticketIn(page()) : typeof page.ticket === 'string' && page.ticket ? page.ticket : null;
        return ticket;
    };
    /* The MCP door, whatever its transport: every call to it carries the launch. */
    const mcp = doorPathOf(options.manifest);
    return {
        pages,
        ours,
        build,
        manifest: build ? { ...options.manifest, build } : options.manifest,
        stamp: build ? buildStamp(build) : null,
        /* What every answer says about the process: its build stamp, and its start token (2.60.0). */
        marks: marksOf(build),
        /* A module's own document is told who may frame it too, unless it already says. */
        document: typeof page === 'function'
            ? () => {
                const built = page();
                return built.includes(`<script id="${ORIGINS_ELEMENT}"`) ? built : fillPage(built, { origins: origins() });
            }
            : () => pageDocument({ build, origins: origins(), ...page }),
        /**
         * The refusal for a request this server's doors do not answer, or `null`. Asked of every path
         * that is the doors' own, before anything is read or routed; what is left to Vite is not asked.
         */
        refusal: (method, path, headers, host) => {
            const document = pages.has(path);
            if (!document && path !== WELL_KNOWN && path !== SERVER_PASS_PATH && !ours(path))
                return null;
            if (open && path === '/healthz' && (method === 'GET' || method === 'HEAD'))
                return null;
            const who = asker(headers, host);
            if (!admits(who, document))
                return { status: 403, body: { ok: false, error: ELSEWHERE_REFUSAL } };
            /* The launch (2.148.0). Not held to it, each for a reason:
               - the page itself: it is served to whoever asks, but without its ticket (`shown`);
               - the manifest: shapes only, what a host and a starting process read to learn a module is there,
                 before any session exists;
               - a GET of `/healthz`: says only that the process is up and which build, which a starting process
                 and a page on an opaque origin (`openHealth`) ask with nothing to carry.
               Every other read carries the secret, the person's session cookie, or this process's ticket (2.152.0:
               a frame on its own name is cross-site to the host page, and a browser that blocks third-party
               cookies never sends the cookie the frame code set, so the page's ticket is what its reads carry);
               an MCP call and any write carry the secret, or are the page's own, with this process's ticket. */
            if (secret === null || document || path === WELL_KNOWN || (path === '/healthz' && reads(method)))
                return null;
            const own = minted();
            if (own !== null && sameTicket(headerIn(headers, TICKET_HEADER), own))
                return null;
            if (path !== mcp && reads(method) && launched(headers, secret, true))
                return null;
            return requireSecret(headers, secret, who === 'page' ? SESSION_REFUSAL : SECRET_REFUSAL);
        },
        /**
         * The page as sent to this request: without its ticket unless the request carried the launch, or
         * was opened with a frame code the host made for this module (2.151.0). A frame code admitted also
         * sets the session cookie on this module's own origin, so what the page asks next carries it.
         */
        shown: (html, headers, query) => {
            if (launched(headers, secret, true))
                return { html, headers: {} };
            if (codes?.admit(query.get(FRAME_PARAM)))
                return { html, headers: { 'set-cookie': sessionCookie(secret) } };
            return { html: withholdTicket(html), headers: {} };
        },
        /* Worked out per request: who may frame the page is read from the environment as it is then. */
        pageHeaders: () => ({
            ...(build?.start ? { [START_HEADER]: build.start } : {}),
            'content-type': 'text/html; charset=utf-8',
            /* Never cached: the ticket is per process. */
            'cache-control': 'no-store',
            'content-security-policy': frameAncestors(process.env, options.ancestors),
        }),
        open,
        /** The MCP door's path, whose listening stream the doors serve (2.62.0, `tools-changed.ts`); null for none. */
        mcpPath: mcpPathOf(options.manifest),
    };
}
/** The headers every answer carries about the process: `BUILD_HEADER`, and `START_HEADER` when it was handed a start token (2.60.0). */
function marksOf(build) {
    if (!build)
        return {};
    return { [BUILD_HEADER]: buildStamp(build), ...(build.start ? { [START_HEADER]: build.start } : {}) };
}
/** The one value of a header, from node's headers. */
const headerOf = (headers, name) => {
    const value = headers[name];
    return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
};
const NO_TOOL_STREAM = { status: 405, body: { ok: false, error: 'This door sends nothing on its own just now; POST to it.' } };
/**
 * A reply as headers and a payload. Nothing the doors send may be cached — an answer is this
 * process's, now — unless the reply names a `cache-control` of its own, or an empty one for none.
 */
function wire(reply, marks) {
    const headers = { 'cache-control': 'no-store', ...marks };
    for (const [name, value] of Object.entries(reply.headers ?? {})) {
        /* An empty value is "do not send this one": the only way to answer with no `cache-control`. */
        if (value === '')
            delete headers[name.toLowerCase()];
        else
            headers[name.toLowerCase()] = value;
    }
    if (reply.raw)
        return { headers: { ...headers, 'content-type': reply.raw.type }, payload: reply.raw.bytes };
    if (reply.body === null || reply.body === undefined)
        return { headers, payload: null };
    return { headers: { ...headers, 'content-type': 'application/json; charset=utf-8' }, payload: JSON.stringify(reply.body, null, 2) };
}
const STREAM_HEADERS = {
    'content-type': 'text/event-stream; charset=utf-8',
    'cache-control': 'no-store',
    connection: 'keep-alive',
    'x-accel-buffering': 'no',
};
const frame = eventFrame;
/** What lets a page on another origin — an opaque one — read the health check, and the build on it. */
const OPEN_HEALTH = { 'access-control-allow-origin': '*', 'access-control-expose-headers': `${BUILD_HEADER}, ${START_HEADER}` };
/**
 * The health check says which build is answering, without each module spelling it; and, for a
 * module that asked (`openHealth`), that any page may read it. A header the reply names wins.
 */
function healthy(reply, path, build, open) {
    if (path !== '/healthz')
        return reply;
    const body = reply.body;
    const said = build && body && typeof body === 'object' && !Array.isArray(body) ? { ...reply, body: { ...body, build } } : reply;
    return open ? { ...said, headers: { ...OPEN_HEALTH, ...said.headers } } : said;
}
/**
 * The doors as a plain node handler — `(request, response, next)` — for a
 * module that is not served by Vite, and for tests. `transform` is where Vite's
 * `transformIndexHtml` goes; without one the document is sent as built.
 */
export function doorsHandler(options, transform) {
    const { pages, ours, build, manifest, marks, document, pageHeaders, refusal, shown, open, mcpPath } = standing(options);
    return (request, response, next) => {
        const url = new URL(request.url ?? '/', 'http://127.0.0.1');
        const path = url.pathname;
        const method = (request.method ?? 'GET').toUpperCase();
        const send = (reply) => {
            const { headers, payload } = wire(reply, marks);
            response.statusCode = reply.status;
            for (const [name, value] of Object.entries(headers))
                response.setHeader(name, value);
            if (payload === null)
                response.end();
            else
                response.end(payload);
        };
        const refused = refusal(method, path, request.headers, null);
        if (refused)
            return send(refused);
        if (path === WELL_KNOWN)
            return send({ status: 200, body: manifest });
        /* The host asking whether this process minted a pass for a question its server asked (2.19.0). */
        const passed = serverPassReply(method, path, url.searchParams);
        if (passed)
            return send(passed);
        if (pages.has(path)) {
            const built = shown(document(), request.headers, url.searchParams);
            void (transform ? transform(built.html, request.url ?? '/app', request.originalUrl) : Promise.resolve(built.html))
                .then((html) => {
                response.statusCode = 200;
                for (const [name, value] of Object.entries({ ...pageHeaders(), ...built.headers }))
                    response.setHeader(name, value);
                response.end(html);
            })
                .catch(next);
            return;
        }
        if (!ours(path))
            return next();
        const ticket = ticketOf(request.headers);
        if (options.stream) {
            const early = [];
            let opened = false;
            const event = (data, name) => response.write(frame(data, name));
            /* An event emitted while the door is still deciding is held until the stream is open. */
            const live = options.stream(method, path, url.searchParams, (data, name) => (opened ? event(data, name) : early.push([data, name])), ticket);
            if (live && 'reply' in live)
                return send(live.reply);
            if (live) {
                response.statusCode = 200;
                for (const [name, value] of Object.entries(STREAM_HEADERS))
                    response.setHeader(name, value);
                for (const [name, value] of Object.entries(marks))
                    response.setHeader(name, value);
                /* An event is a few bytes; held back for more, a live line arrives a beat late. */
                try {
                    request.socket?.setNoDelay?.(true);
                }
                catch {
                    /* A socket that is already gone. The close below says so. */
                }
                response.flushHeaders?.();
                response.write(': open\n\n');
                opened = true;
                for (const [data, name] of early.splice(0))
                    event(data, name);
                const beat = setInterval(() => response.write(': beat\n\n'), options.beatMs ?? 25_000);
                /* Once, whichever of the two a reader that went away is reported as: node fires both on some failures. */
                let gone = false;
                const leave = () => {
                    if (gone)
                        return;
                    gone = true;
                    clearInterval(beat);
                    live.close();
                };
                request.on('close', leave);
                request.on('error', leave);
                return;
            }
        }
        /* The MCP door's listening stream: where an agent hears that the door's tools changed (2.62.0). */
        if (wantsToolStream(method, path, mcpPath, headerOf(request.headers, 'accept'))) {
            void (wantsToolsWatch(headerOf(request.headers, TOOLS_WATCH_HEADER))
                ? Promise.resolve(toolsWatch())
                : toolStream({ answer: options.answer, path, query: url.searchParams, ticket, lastEventId: headerOf(request.headers, 'last-event-id') }))
                .then((stream) => {
                if (!stream)
                    return send(NO_TOOL_STREAM);
                response.statusCode = 200;
                for (const [name, value] of Object.entries(STREAM_HEADERS))
                    response.setHeader(name, value);
                for (const [name, value] of Object.entries(marks))
                    response.setHeader(name, value);
                try {
                    request.socket?.setNoDelay?.(true);
                }
                catch {
                    /* A socket that is already gone. The close below says so. */
                }
                response.flushHeaders?.();
                response.write(stream.first);
                const stop = stream.keep((text) => response.write(text));
                const beat = setInterval(() => response.write(': beat\n\n'), options.beatMs ?? 25_000);
                let gone = false;
                const leave = () => {
                    if (gone)
                        return;
                    gone = true;
                    clearInterval(beat);
                    stop();
                };
                request.on('close', leave);
                request.on('error', leave);
            })
                .catch(next);
            return;
        }
        /* Only these paths read a body. Vite has to keep seeing an unconsumed request for everything else. */
        void readJsonBody(request, { maxBytes: options.maxBodyBytes })
            .then(async (read) => {
            if (!read.ok) {
                return send({ status: read.status, body: { ok: false, error: read.error }, headers: { connection: 'close' } });
            }
            const reply = await options.answer(method, path, url.searchParams, read.body, ticket);
            if (!reply)
                return next();
            send(healthy(path === mcpPath ? sayingListChanged(read.body, reply) : reply, path, build, open));
        })
            .catch(next);
    };
}
/**
 * The same doors as one function from a `Request` to a `Response`, for a server that is not node's
 * (`Bun.serve`, a test): `fetch: async (request) => (await doors(request)) ?? notFound()`. `null`
 * is what `next()` is in the other form — the module's own assets, or its 404. `transform` is as
 * in `doorsHandler`; a page built ahead of time is `page: () => fillPage(built, { ticket, build })`.
 */
export function doorsFetch(options, transform) {
    const { pages, ours, build, manifest, marks, document, pageHeaders, refusal, shown, open, mcpPath } = standing(options);
    const send = (reply) => {
        const { headers, payload } = wire(reply, marks);
        return new Response(payload, { status: reply.status, headers });
    };
    return async (request) => {
        const url = new URL(request.url);
        const path = url.pathname;
        const method = request.method.toUpperCase();
        const refused = refusal(method, path, request.headers, url.host);
        if (refused)
            return send(refused);
        if (path === WELL_KNOWN)
            return send({ status: 200, body: manifest });
        /* The host asking whether this process minted a pass for a question its server asked (2.19.0). */
        const passed = serverPassReply(method, path, url.searchParams);
        if (passed)
            return send(passed);
        if (pages.has(path)) {
            const built = shown(document(), request.headers, url.searchParams);
            return new Response(transform ? await transform(built.html, `${path}${url.search}`) : built.html, {
                status: 200,
                headers: { ...pageHeaders(), ...built.headers },
            });
        }
        if (!ours(path))
            return null;
        const ticket = request.headers.get(TICKET_HEADER) || null;
        if (options.stream) {
            const bytes = new TextEncoder();
            const early = [];
            let pipe = null;
            const write = (text) => {
                try {
                    pipe?.enqueue(bytes.encode(text));
                }
                catch {
                    /* The reader has gone; `leave` is on its way. */
                }
            };
            const live = options.stream(method, path, url.searchParams, (data, name) => (pipe ? write(frame(data, name)) : early.push(frame(data, name))), ticket);
            if (live && 'reply' in live)
                return send(live.reply);
            if (live) {
                let beat = null;
                let gone = false;
                const leave = () => {
                    if (gone)
                        return;
                    gone = true;
                    if (beat !== null)
                        clearInterval(beat);
                    live.close();
                    try {
                        pipe?.close();
                    }
                    catch {
                        /* Already closed by the reader. */
                    }
                };
                const body = new ReadableStream({
                    start(controller) {
                        pipe = controller;
                        write(': open\n\n');
                        for (const text of early.splice(0))
                            write(text);
                        beat = setInterval(() => write(': beat\n\n'), options.beatMs ?? 25_000);
                        if (request.signal.aborted)
                            leave();
                        else
                            request.signal.addEventListener('abort', leave);
                    },
                    cancel: leave,
                });
                return new Response(body, { status: 200, headers: { ...STREAM_HEADERS, ...marks } });
            }
        }
        /* The MCP door's listening stream: where an agent hears that the door's tools changed (2.62.0). */
        if (wantsToolStream(method, path, mcpPath, request.headers.get('accept'))) {
            const stream = wantsToolsWatch(request.headers.get(TOOLS_WATCH_HEADER))
                ? toolsWatch()
                : await toolStream({ answer: options.answer, path, query: url.searchParams, ticket, lastEventId: request.headers.get('last-event-id') });
            if (!stream)
                return send(NO_TOOL_STREAM);
            const bytes = new TextEncoder();
            let stop = null;
            let beat = null;
            let pipe = null;
            let gone = false;
            const write = (text) => {
                try {
                    pipe?.enqueue(bytes.encode(text));
                }
                catch {
                    /* The reader has gone; `leave` is on its way. */
                }
            };
            const leave = () => {
                if (gone)
                    return;
                gone = true;
                if (beat !== null)
                    clearInterval(beat);
                stop?.();
                try {
                    pipe?.close();
                }
                catch {
                    /* Already closed by the reader. */
                }
            };
            const body = new ReadableStream({
                start(controller) {
                    pipe = controller;
                    write(stream.first);
                    stop = stream.keep(write);
                    beat = setInterval(() => write(': beat\n\n'), options.beatMs ?? 25_000);
                    if (request.signal.aborted)
                        leave();
                    else
                        request.signal.addEventListener('abort', leave);
                },
                cancel: leave,
            });
            return new Response(body, { status: 200, headers: { ...STREAM_HEADERS, ...marks } });
        }
        const read = await readJsonRequest(request, { maxBytes: options.maxBodyBytes });
        if (!read.ok)
            return send({ status: read.status, body: { ok: false, error: read.error }, headers: { connection: 'close' } });
        const reply = await options.answer(method, path, url.searchParams, read.body, ticket);
        return reply ? send(healthy(path === mcpPath ? sayingListChanged(read.body, reply) : reply, path, build, open)) : null;
    };
}
/**
 * The Vite plugin. It goes after `serves()`, which claims the port, and before
 * the framework's own plugins:
 *
 *     plugins: [serves({ id: ID, prefer: PREFERRED_PORT }), doors({ … }), react(), tailwindcss()]
 */
export function doors(options) {
    return {
        name: 'kehikot-module-doors',
        apply: 'serve',
        configureServer(server) {
            server.middlewares.use(doorsHandler(options, (html, url, originalUrl) => server.transformIndexHtml(url, html, originalUrl)));
        },
    };
}
