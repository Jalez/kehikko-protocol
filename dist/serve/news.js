import { launchHeaders, launchSecret } from './secret.js';
import { mintServerPass } from './ask.js';
import { askedHosts } from './host-door.js';
import { NEWS_BEAT_MS, NEWS_COALESCE_MS, NEWS_GLOBAL_TOPICS, NEWS_PATH, NEWS_SAFETY_MS, newsHelloSchema, newsMovedSchema, } from '../news.js';
/** How long the safety net waits for news already on its way before it calls a move missed. */
const SETTLE_MS = 10 * NEWS_COALESCE_MS;
const FIRST_MS = 500;
const MOST_MS = 30_000;
/** The feed's URL on one origin. Pure; exported for tests. */
export function newsUrl(origin, asked) {
    const query = new URLSearchParams({ module: asked.module, pass: asked.pass, topics: asked.topics.join(',') });
    if (asked.project !== undefined)
        query.set('project', asked.project);
    if (asked.since) {
        query.set('boot', asked.since.boot);
        query.set('since', String(asked.since.seq));
    }
    if (asked.once)
        query.set('once', '1');
    return `${origin}${NEWS_PATH}?${query}`;
}
/** Splits a stream of SSE text into its messages. Pure; exported for tests. */
export function sseMessages(buffer) {
    const messages = [];
    const parts = buffer.split(/\r?\n\r?\n/);
    const rest = parts.pop() ?? '';
    for (const part of parts) {
        let event = 'message';
        const data = [];
        for (const line of part.split(/\r?\n/)) {
            if (line.startsWith('event:'))
                event = line.slice(6).trim();
            else if (line.startsWith('data:'))
                data.push(line.slice(5).trimStart());
        }
        if (data.length)
            messages.push({ event, data: data.join('\n') });
    }
    return { messages, rest, heard: parts.length > 0 };
}
/** 2.179.0. Follow the host's news for `topics` from a module's server. See the essay above. */
export function followNews(options) {
    const { module, project, onMoved, fallback, log = () => { } } = options;
    const topics = [...new Set(options.topics)];
    const env = options.env ?? process.env;
    const fetching = options.fetch ?? fetch;
    const safetyMs = options.safetyMs ?? NEWS_SAFETY_MS;
    const firstMs = options.backoff?.firstMs ?? FIRST_MS;
    const mostMs = options.backoff?.mostMs ?? MOST_MS;
    const silentMs = options.silentMs ?? 2 * NEWS_BEAT_MS;
    const aboutProject = topics.some((topic) => !NEWS_GLOBAL_TOPICS.includes(topic)) ? project : undefined;
    const state = { mode: 'connecting', boot: null, seq: null, reconnects: 0, gaps: 0, replays: 0, caught: 0 };
    /** The revision of each topic as this feed last heard it. */
    const heard = new Map();
    let opened = false;
    let stopped = false;
    let wait = firstMs;
    let control = null;
    let again = null;
    let quiet = null;
    let safetyClock = null;
    let fallbackClock = null;
    /** Topics moved in this burst, with the epic when one epic alone moved. */
    const burst = new Map();
    let burstTimer = null;
    const tell = (topic, about) => {
        try {
            void Promise.resolve(onMoved(topic, about)).catch((error) => log(`reading ${topic} again failed — ${error instanceof Error ? error.message : String(error)}`));
        }
        catch (error) {
            log(`reading ${topic} again failed — ${error instanceof Error ? error.message : String(error)}`);
        }
    };
    const gathered = (topic, epic) => {
        if (burst.has(topic)) {
            if (burst.get(topic) !== epic)
                burst.set(topic, undefined);
        }
        else
            burst.set(topic, epic);
        if (burstTimer)
            return;
        burstTimer = setTimeout(() => {
            burstTimer = null;
            const told = [...burst];
            burst.clear();
            for (const [one, epicOf] of told)
                tell(one, { why: 'moved', ...(epicOf !== undefined ? { epic: epicOf } : {}) });
        }, NEWS_COALESCE_MS);
        burstTimer.unref?.();
    };
    const everyTopic = (why) => {
        for (const topic of topics)
            tell(topic, { why });
    };
    function hello(said) {
        const sameBoot = state.boot === said.boot;
        const first = !opened;
        opened = true;
        state.boot = said.boot;
        state.mode = 'push';
        if (first) {
            for (const [topic, rev] of Object.entries(said.topics))
                heard.set(topic, rev);
            state.seq = said.seq;
            return;
        }
        state.reconnects++;
        if (sameBoot && said.replayed) {
            /* What was missed follows as `moved`, after the seq this feed last heard. */
            state.replays++;
            return;
        }
        log(sameBoot ? 'the news feed was away longer than the host keeps; reading every topic again' : 'the host started again; reading every topic again');
        for (const [topic, rev] of Object.entries(said.topics))
            heard.set(topic, rev);
        state.seq = said.seq;
        everyTopic('reconnect');
    }
    /** Answers false when the feed has to be opened again (a gap). */
    function moved(raw) {
        const said = newsMovedSchema.safeParse(raw);
        if (!said.success)
            return true;
        const { topic, rev, epic, seq, after } = said.data;
        if (state.seq !== null && after !== state.seq) {
            state.gaps++;
            log(`the news feed skipped from ${state.seq} to ${after}; opening it again from ${state.seq}`);
            return false;
        }
        state.seq = seq;
        if (!topics.includes(topic) || heard.get(topic) === rev)
            return true;
        heard.set(topic, rev);
        gathered(topic, epic);
        return true;
    }
    function listenQuiet() {
        if (quiet)
            clearTimeout(quiet);
        quiet = setTimeout(() => {
            quiet = null;
            log(`the news feed said nothing for ${Math.round(silentMs / 1000)} s; opening it again`);
            control?.abort();
        }, silentMs);
        quiet.unref?.();
    }
    function startFallback(why) {
        state.mode = 'fallback';
        if (!fallback) {
            log(`${why}; this module has no fallback read, so it hears no news from it`);
            return;
        }
        log(`${why}; reading every ${Math.round(fallback.everyMs / 1000)} s instead`);
        if (fallbackClock)
            return;
        fallbackClock = setInterval(() => void Promise.resolve(fallback.read()).catch(() => undefined), fallback.everyMs) // kehikot-polling: allow fallback for hosts before 2.179.0, which have no /host/news
        ;
        fallbackClock.unref?.();
    }
    function retry() {
        if (stopped)
            return;
        state.mode = 'connecting';
        again = setTimeout(connect, wait) // kehikot-polling: allow reconnect backoff to the host's news feed
        ;
        again.unref?.();
        wait = Math.min(wait * 2, mostMs);
    }
    async function connect() {
        again = null;
        if (stopped)
            return;
        const origins = askedHosts(env);
        let older = origins.length > 0;
        for (const origin of origins) {
            control = new AbortController();
            const since = opened && state.boot !== null && state.seq !== null ? { boot: state.boot, seq: state.seq } : null;
            let response;
            try {
                response = await fetching(newsUrl(origin, { module, pass: mintServerPass(), topics, project: aboutProject, since }), {
                    headers: { accept: 'text/event-stream', ...launchHeaders(launchSecret(env)) },
                    signal: control.signal,
                });
            }
            catch {
                older = false;
                continue;
            }
            if (response.status === 404 || (response.ok && !(response.headers.get('content-type') ?? '').includes('text/event-stream'))) {
                await response.body?.cancel().catch(() => undefined);
                continue;
            }
            older = false;
            if (!response.ok || !response.body) {
                const text = await response.text().catch(() => '');
                log(`the host would not open the news feed (${response.status}): ${text.slice(0, 200)}`);
                continue;
            }
            await read(response.body);
            if (stopped)
                return;
            break;
        }
        if (stopped)
            return;
        if (older && !opened)
            return startFallback('the host is older than its news feed');
        retry();
    }
    async function read(body) {
        const reader = body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        listenQuiet();
        try {
            for (;;) {
                const { value, done } = await reader.read();
                if (done)
                    return;
                buffer += decoder.decode(value, { stream: true });
                const split = sseMessages(buffer);
                buffer = split.rest;
                if (split.heard)
                    listenQuiet();
                for (const message of split.messages) {
                    let data;
                    try {
                        data = JSON.parse(message.data);
                    }
                    catch {
                        continue;
                    }
                    if (message.event === 'hello') {
                        const said = newsHelloSchema.safeParse(data);
                        if (!said.success)
                            continue;
                        wait = firstMs;
                        hello(said.data);
                    }
                    else if (message.event === 'moved' && !moved(data)) {
                        control?.abort();
                        return;
                    }
                }
            }
        }
        catch {
            /* Aborted (silence, a gap, stop) or dropped: `connect` opens it again. */
        }
        finally {
            if (quiet)
                clearTimeout(quiet);
            quiet = null;
            reader.releaseLock();
        }
    }
    async function safety() {
        if (stopped)
            return;
        /* Ask the revisions once, and count a topic that moved with no news of it here: push missed it. */
        if (state.mode === 'push') {
            for (const origin of askedHosts(env)) {
                try {
                    const response = await fetching(newsUrl(origin, { module, pass: mintServerPass(), topics, project: aboutProject, once: true }), {
                        headers: launchHeaders(launchSecret(env)),
                    });
                    if (!response.ok)
                        continue;
                    const said = newsHelloSchema.safeParse(await response.json());
                    if (!said.success)
                        continue;
                    /* News of a move just made may still be on its way (gathered over NEWS_COALESCE_MS): give it time to land. */
                    await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
                    if (said.data.boot === state.boot && !stopped) {
                        for (const [topic, rev] of Object.entries(said.data.topics)) {
                            const was = heard.get(topic);
                            if (was === undefined || was === rev || burst.has(topic))
                                continue;
                            state.caught++;
                            log(`BUG: the safety net found ${topic} at ${rev}, but its news never reached this feed (last heard ${was})`);
                            heard.set(topic, rev);
                        }
                    }
                    break;
                }
                catch {
                    /* Not this origin. */
                }
            }
        }
        everyTopic('safety');
    }
    void connect();
    if (safetyMs > 0) {
        safetyClock = setInterval(() => void safety(), safetyMs) // kehikot-polling: allow safety net — push is never the only way news arrives
        ;
        safetyClock.unref?.();
    }
    return {
        stop() {
            stopped = true;
            state.mode = 'stopped';
            control?.abort();
            for (const timer of [again, quiet, burstTimer])
                if (timer)
                    clearTimeout(timer);
            for (const clock of [safetyClock, fallbackClock])
                if (clock)
                    clearInterval(clock);
            again = quiet = burstTimer = null;
            safetyClock = fallbackClock = null;
        },
        state: () => ({ ...state }),
        safety,
    };
}
