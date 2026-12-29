import { DELIVER_MOST, RESUME_EVERY_MS, deliveryFor, isMessageTool, MESSAGE_KEY, typedMessages, messageTools, notPlacedText, PLACE_TOKEN_ARG, readMessagesText, sentText, wakeLine, wakeMessages, } from '../agent-messages.js';
import { createHash, randomBytes } from 'node:crypto';
import { hostTooOld } from '../fit.js';
import { LIMITS } from '../limits.js';
import { NO_HOST_TO_ASK, askHost } from './ask.js';
/** 2.174.0. How long a forwarder waits before asking the host once more after no host answered a `messages.send`. */
export const SEND_AGAIN_MS = 1_000;
/** How long a host's answer about whether it keeps messages is reused, per token, in ms. */
const KNOWN_FOR_MS = { yes: 5 * 60_000, no: 15_000 };
const known = /*#__PURE__*/ new Map();
/** Forget what was learned about hosts keeping messages (tests). */
export function forgetMessageHosts() {
    known.clear();
}
/**
 * Whether the host keeps messages for this session: a session with a token, on a host that answers
 * `messages.read` for this module (one that knows the method, holds the token, and grants the module
 * `agents:message`). Asked once and reused for a while. Never throws.
 */
export async function hostKeepsMessages(options, now = Date.now()) {
    return (await hostOnMessages(options, now)) === 'yes';
}
/**
 * 2.66.0. What the host says about messages for this session: `yes` it keeps them; `never`, it can
 * not for this module whatever happens next (a host too old for the methods, or one that does not
 * grant the module `agents:message`); `not-now` for anything else — no host answered, the module's
 * pass was not vouched for yet, the token is not one it can place yet — which a restart of Kehikot
 * or of the module gives for a moment. Never throws.
 */
export async function hostOnMessages(options, now = Date.now()) {
    const { token, act: _act, ...rest } = options;
    if (!token)
        return 'never';
    const key = `${options.module}\u0000${token}`;
    const had = known.get(key);
    if (had && now - had.at < (had.said === 'yes' ? KNOWN_FOR_MS.yes : KNOWN_FOR_MS.no))
        return had.said;
    const read = await askHost('messages.read', { token, limit: 1 }, rest);
    const said = read.ok ? 'yes' : read.declined === 'host-too-old' || read.refused === 'grant' ? 'never' : 'not-now';
    known.set(key, { at: now, said });
    if (known.size > 500)
        known.delete(known.keys().next().value);
    return said;
}
/**
 * The message tools to list on this door: always both (2.96.0), whatever the call carried, with
 * `OLDER_MESSAGE_DOOR` first in their descriptions — the host's kehikko door is where messaging lives,
 * and a module's are forwarders to it, kept for the conversations that already call them.
 *
 * Before 2.96.0 they were listed only for a door with a place token on its URL, which only the
 * conversations a module LAUNCHED have: one placed afterwards, resumed in a terminal or older than the
 * feature never saw them, and nothing said why. A tool a caller cannot use yet is listed anyway and
 * answers why and what to do (`notPlacedText`); the identity is the host's to check on every call.
 * `token` is kept in the signature for the callers that pass it.
 */
export async function messageToolsFor(_token, options) {
    return messageTools(Boolean(options.act), { older: true });
}
/**
 * 2.96.0. The key a call is made with: the token on the door's URL when it has one, else the
 * `placeToken` argument when it is spelled as a token. Never a session id: the host knows a
 * conversation only by a token its module issued for it.
 */
export function callToken(urlToken, args) {
    /* The URL's token as it came, as before 2.96.0: the host judges it. */
    if (typeof urlToken === 'string' && urlToken)
        return urlToken;
    const given = args && typeof args === 'object' && !Array.isArray(args) ? args[PLACE_TOKEN_ARG] : undefined;
    return typeof given === 'string' && PLACE_TOKEN_SHAPE.test(given) ? given : null;
}
const PLACE_TOKEN_SHAPE = /^[A-Za-z0-9_-]{22,64}$/;
/** The arguments a module's forwarder passes on, each tool's; any other is refused (2.139.0). */
const FORWARDED = {
    send_message: ['body', 'to', 'thread', 'kind', 'choices', 'replyTo', 'key', PLACE_TOKEN_ARG],
    read_messages: ['unread', 'since', 'thread', 'limit', PLACE_TOKEN_ARG],
};
/**
 * 2.139.0. What a module's forwarder answers a call with an argument it does not take (Jalez/kehikko#556): it
 * did nothing, rather than act without it. `project` in particular is the kehikko door's: its send_message and
 * read_messages take it, and say who a message reached.
 */
export function forwarderRefuses(name, strange) {
    const named = strange.slice(0, 5).map((key) => JSON.stringify(key.length > 40 ? `${key.slice(0, 40)}…` : key)).join(', ');
    return `${name} here does not take ${named}, so nothing was done. Use the kehikko door's ${name}: it takes project, and says who a message reached and whether they have seen it.`;
}
/**
 * 2.92.0. A `to` whose place names a `space` and no `epic` gets the space's first id as its epic, which
 * every host reads (`spaceGoesWithEpic`): an agent names a place by its space alone. Anything else as given.
 */
function withEpicFromSpace(to) {
    if (!to || typeof to !== 'object' || Array.isArray(to))
        return to;
    const place = to.place;
    if (!place || typeof place !== 'object' || Array.isArray(place))
        return to;
    const { space, epic } = place;
    if (epic !== undefined || !Array.isArray(space) || typeof space[0] !== 'string')
        return to;
    return { ...to, place: { ...place, epic: space[0] } };
}
/**
 * Answer `send_message` or `read_messages`; null for any other tool, so a door asks this first and
 * falls through. 2.96.0: the session is the door's URL token, else the call's `placeToken`
 * (`callToken`); with neither, the answer says why and what to do (`notPlacedText`). Arguments are passed to the host as they came; the host holds them to the method's
 * params and says what it refused. Never throws.
 */
export async function answerMessageTool(name, args, options) {
    if (!isMessageTool(name))
        return null;
    const { token: urlToken, act, adopt, onRead, ...rest } = options;
    const token = callToken(urlToken, args);
    if (!token)
        return { text: notPlacedText(adopt ? [adopt] : []), isError: true };
    const given = args && typeof args === 'object' && !Array.isArray(args) ? args : {};
    /* 2.139.0: an argument this forwarder does not take is refused, never dropped (Jalez/kehikko#556). */
    const strange = Object.keys(given).filter((key) => !FORWARDED[name].includes(key));
    if (strange.length)
        return { text: forwarderRefuses(name, strange), isError: true };
    if (name === 'send_message') {
        const params = { token, body: given.body };
        if (given.to !== undefined)
            params.to = withEpicFromSpace(given.to);
        if (given.thread !== undefined)
            params.thread = given.thread;
        /* 2.50.0: what it is, a question's choices, and what it answers. A host before 2.50.0 drops them. */
        for (const key of ['kind', 'choices', 'replyTo'])
            if (given[key] !== undefined)
                params[key] = given[key];
        /* 2.174.0: the message's own key, the agent's or one made here, so this forwarder may ask again after a failed ask
           without the message going twice (#795). */
        params.key = typeof given.key === 'string' && MESSAGE_KEY.test(given.key) ? given.key : randomBytes(16).toString('base64url');
        let sent = await askHost('messages.send', params, rest);
        if (!sent.ok && sent.why === NO_HOST_TO_ASK) {
            await new Promise((done) => setTimeout(done, SEND_AGAIN_MS));
            sent = await askHost('messages.send', params, rest);
        }
        if (!sent.ok)
            return { text: `Not sent: ${sent.why}`, isError: true };
        return { text: sentText(sent.data), isError: sent.data.outcome !== 'sent' };
    }
    const params = { token };
    for (const key of ['unread', 'since', 'thread', 'limit'])
        if (given[key] !== undefined)
            params[key] = given[key];
    const read = await askHost('messages.read', params, rest);
    if (!read.ok)
        return { text: `Could not read messages: ${read.why}`, isError: true };
    onRead?.(token, read.data);
    return { text: readMessagesText(read.data, Boolean(act)), isError: false };
}
/** How often the waker looks at idle sessions, in ms. */
export const WAKE_EVERY_MS = 5_000;
/** How long a session must have been idle, and the newest message must have waited, before a wake: a burst is one wake. */
export const WAKE_SETTLE_MS = 2_000;
/**
 * 2.43.0. The one rule every agent module applies to wake an idle session when a message comes for
 * it. Each tick, for each session the module runs in its own terminal, idle at its prompt, with the
 * person's setting on: ask the host `messages.read` WITHOUT `unread` (so nothing is counted
 * delivered), take the unread ones that may wake it (`wakeMessages`: to it, its module or its place,
 * never the whole project, never its own), and type ONE line (`wakeLine`) into its prompt. Once per
 * idle period, however many messages come; not before it has been idle `settleMs`, and not before the
 * newest has waited `settleMs`, so a burst is one wake. Never a session that is working, waits for
 * the person, or runs elsewhere. Never throws.
 *
 * How a module learns a message came is this look: the host offers a module no push for it, and a
 * read of a few rows for each idle session every few seconds is cheap.
 */
export function messageWaker(options) {
    const { sessions, type, everyMs = WAKE_EVERY_MS, settleMs = WAKE_SETTLE_MS, now = Date.now, read: readFor, log = () => { }, ...ask } = options;
    const read = readFor ?? ((token) => askHost('messages.read', { token, limit: LIMITS.MESSAGES_READ }, ask));
    /* Per session: since when it is idle, whether it was woken in this idle period, and the newest message it was woken for. */
    const memory = new Map();
    let busy = false;
    let timer = null;
    async function tick() {
        if (busy)
            return 0;
        busy = true;
        let woken = 0;
        try {
            const listed = await Promise.resolve(sessions()).catch(() => []);
            const keys = new Set(listed.map((one) => one.key));
            for (const key of memory.keys())
                if (!keys.has(key))
                    memory.delete(key);
            for (const one of listed) {
                const at = now();
                let mem = memory.get(one.key);
                if (!mem)
                    memory.set(one.key, (mem = { idleSince: null, woke: false, after: 0 }));
                if (!one.idle) {
                    mem.idleSince = null;
                    mem.woke = false;
                    continue;
                }
                if (mem.idleSince === null)
                    mem.idleSince = at;
                if (!one.own || !one.wake || !one.token || mem.woke || at - mem.idleSince < settleMs)
                    continue;
                let asked;
                try {
                    asked = await read(one.token);
                }
                catch {
                    continue;
                }
                if (!asked.ok)
                    continue;
                const found = wakeMessages(asked.data, mem.after);
                const newest = found.at(-1);
                if (!newest)
                    continue;
                const sent = Date.parse(newest.at);
                if (Number.isFinite(sent) && now() - sent < settleMs)
                    continue;
                let typed = false;
                try {
                    typed = await type(one.key, wakeLine(found, one.act, asked.data.you));
                }
                catch {
                    typed = false;
                }
                if (!typed)
                    continue;
                mem.woke = true;
                mem.after = Math.max(mem.after, ...found.map((m) => m.id));
                woken += 1;
                log(`woke ${one.key}: ${found.length} message${found.length === 1 ? '' : 's'} for it (newest #${newest.id})`);
            }
        }
        finally {
            busy = false;
        }
        return woken;
    }
    return {
        tick,
        start() {
            if (timer)
                return;
            timer = setInterval(() => void tick(), everyMs);
            timer.unref?.();
        },
        stop() {
            if (timer)
                clearInterval(timer);
            timer = null;
        },
    };
}
/** 2.48.0. How often an asleep session is asked about, at most, in ms, when nobody knocked. */
export const ASLEEP_EVERY_MS = 30_000;
/**
 * 2.103.0. How long a session's messages go unasked when no knock came, in ms. Before it, every module
 * asked the host `messages.read` for every idle session every 5 s, and got the same answer each time:
 * a server-pass vouch and a place lookup back at the module for each. The host knocks the module when a
 * message is kept (`agent.delivery`), so the ask is made then, once when a session is first listed or
 * newly armed, and this often as a safety.
 */
export const DELIVERY_SAFETY_MS = 5 * 60_000;
/**
 * 2.157.0. The first wait after a session's ask failed (a token the host no longer holds, a project it refuses, no
 * host answering), in ms; it doubles with each failure in a row, up to `DELIVERY_SAFETY_MS`. A knock asks at once.
 * Before it, a failed ask was made again at every look, every `WAKE_EVERY_MS`, for as long as the session was listed.
 */
export const DELIVERY_RETRY_MS = 10_000;
/**
 * 2.162.0. The ids a host may name a delivery session by in a knock (`agentDeliverParams.sessions`): the id it keeps a
 * conversation by — its module's id for it, at most `LIMITS.SHOW_ID` long — and, for one it knows only by its place
 * token, that token's digest. The host's `sessionIdOf` is the same rule.
 */
export function knockNames(session) {
    const names = [session.key.slice(0, LIMITS.SHOW_ID)];
    if (session.token)
        names.push(tokenName(session.token));
    return names;
}
/**
 * 2.163.0. The name a knock gives a session by its place token: the one name both sides hold for EVERY armed session,
 * whatever id each keeps it by (a module keys a session by its program's id, which can change once it settles; the host
 * by the conversation it was told). A host names each token it holds for a session it knocks for, so the session is
 * asked about at once and not at the safety interval. The same digest is a tokenless conversation's id at the host.
 */
export const tokenName = (token) => `t-${createHash('sha256').update(token).digest('base64url').slice(0, 16)}`;
/** 2.48.0. Messages read for a session (so counted delivered) and not yet typed are kept this long while it is not listed, in ms. */
export const DELIVERY_KEEP_MS = 10 * 60_000;
/**
 * 2.48.0. Delivery by typing: what every agent module runs in place of `messageWaker`. Each tick, for
 * each session the module lists: ask the host `messages.read` WITHOUT `unread` (nothing counted
 * delivered) for the unread ones that may wake it (`wakeMessages`), and decide (`deliveryFor`). To
 * type or resume: read them WITH `unread` (at most `DELIVER_MOST`; the host moves its cursor, so the
 * notes and `read_messages({ unread: true })` do not say them again), and type `typedMessages` into
 * its prompt — or resume it with that as the first prompt. A broadcast never causes a delivery, but
 * one waiting unread rides along with one, since the host counts it delivered too. Messages read and
 * not typed (the session moved on meanwhile) are kept and typed at the next chance, and never read
 * again. Never into a question for the person or text they have not sent; never a session running
 * elsewhere; never its own message. Never throws.
 *
 * 2.215.0: with durable enabled and a supporting host, preview eligible unread rows instead,
 * then claim their exact IDs and record the dispatch outcome. A claim never enters the retry queue.
 * A suppressed preview is checked again on readiness. A filtered preview continues two pages per look.
 *
 * 2.103.0: it does not poll the host. The timer's look is local; the host is asked about a session when
 * knocked (`tick`, from the `agent.delivery` route), when the session is first listed or newly armed
 * (the person turned its wake on), and past `safetyEveryMs`. What an ask found (messages waiting, the
 * newest one's time) is kept until the messages are read, so a message waiting for a busy session is
 * typed when it idles without another ask. An idle module makes about no asks a minute.
 */
export function messageDelivery(options) {
    const { durable = false, sessions, type, resume, queues = false, everyMs = WAKE_EVERY_MS, asleepEveryMs = ASLEEP_EVERY_MS, safetyEveryMs = DELIVERY_SAFETY_MS, settleMs = WAKE_SETTLE_MS, now = Date.now, read: readFor, peek: peekFor, filter = (_token, data) => data, asker = askHost, log = () => { }, ...ask } = options;
    /* 2.163.0: what the module keeps of a read that counts nothing delivered (`filter`), by the session's token. */
    const filtered = (token, asked) => asked.ok && !durable ? { ...asked, data: filter(token, asked.data) } : asked;
    const read = readFor ??
        (async (token, unread) => {
            const asked = await asker('messages.read', unread ? { token, unread: true, limit: DELIVER_MOST } : { token, limit: LIMITS.MESSAGES_READ }, ask);
            return unread ? asked : filtered(token, asked);
        });
    /** Each token read the old way, one question each: a failure is that token's alone. */
    const readEach = async (tokens) => {
        const out = new Map();
        for (const token of tokens)
            out.set(token, await read(token, false).catch(() => null));
        return out;
    };
    /* A host older than 2.163.0 does not know `messages.peek`: found out once, then each token is read as before. */
    let peeks = true;
    /**
     * 2.163.0. What each due session may read, in ONE question (`messages.peek`) however many are due, behind ONE check
     * of this server's pass. A module that reads its own way (`read`) is read token by token.
     */
    const peekAll = peekFor ??
        (async (tokens) => {
            if (readFor || !peeks || tokens.length === 1)
                return readEach(tokens);
            const out = new Map();
            for (let at = 0; at < tokens.length; at += LIMITS.SESSION_MODULES) {
                const some = tokens.slice(at, at + LIMITS.SESSION_MODULES);
                const asked = await asker('messages.peek', { tokens: [...some], limit: LIMITS.MESSAGES_READ }, ask).catch(() => null);
                if (asked && !asked.ok && (hostTooOld(asked) || asked.reason === 'unknown-method')) {
                    peeks = false;
                    for (const [token, one] of await readEach(tokens.slice(at)))
                        out.set(token, one);
                    return out;
                }
                const reads = asked?.ok ? asked.data.reads : [];
                for (const token of some) {
                    const entry = reads.find((one) => one.token === token);
                    out.set(token, entry?.ok ? filtered(token, { ok: true, data: entry.data }) : null);
                }
            }
            return out;
        });
    // Ordinary history is only a hint. Released rows can lie behind the cursor, and
    // a session waiting solely for an answer can omit whole pages of notices.
    async function preview(token, hint, next) {
        let after = next?.token === token ? next.after : undefined;
        for (let page = 0; page < 2; page++) {
            const result = await asker('messages.read', { token, unread: false, limit: LIMITS.MESSAGES_READ,
                delivery: { action: 'preview', after } }, ask).catch(() => null);
            if (!result?.ok)
                return null;
            const data = result.data;
            if (!data.delivery?.supported)
                return after ? null : { data: filter(token, hint) };
            const selected = filter(token, data);
            const found = wakeMessages(selected);
            const ids = found.slice(0, DELIVER_MOST).map(m => m.id);
            if (ids.length || data.messages.length >= data.unread) {
                const narrower = after !== undefined || ids.some((id, i) => data.messages[i]?.id !== id);
                return { data: selected, request: { token, ids, ...(narrower ? { filtered: true } : {}) } };
            }
            const last = data.messages.at(-1)?.id;
            if (!last || last <= (after ?? 0))
                return null;
            after = last;
        }
        // Yield to the other sessions before looking further.
        return { data: { ...hint, messages: [], unread: 0 }, next: { token, after: after } };
    }
    const memory = new Map();
    let resumes = [];
    let busy = false;
    /* A knock came while a look was running: the sessions it named (`true`: every one) are asked about in the next look. */
    let knocked = false;
    let timer = null;
    async function look() {
        if (busy)
            return 0;
        busy = true;
        let done = 0;
        /* Taken at the start: a knock arriving during this look is for the next. */
        const knock = knocked;
        knocked = false;
        try {
            const listed = await Promise.resolve(sessions()).catch(() => []);
            const keys = new Set(listed.map((one) => one.key));
            for (const [key, mem] of memory) {
                if (keys.has(key) || (mem.held.length && now() - mem.seenAt < DELIVERY_KEEP_MS))
                    continue;
                if (mem.held.length)
                    log(`${mem.held.length} message${mem.held.length === 1 ? '' : 's'} read for ${key} could not be typed before it went; read_messages lists them`);
                memory.delete(key);
            }
            resumes = resumes.filter((at) => now() - at < RESUME_EVERY_MS);
            const armedNow = [];
            const dueNow = [];
            for (const one of listed) {
                const at = now();
                let mem = memory.get(one.key);
                if (!mem)
                    memory.set(one.key, (mem = { idleSince: null, held: [], you: null, resumedAt: null, seenAt: at, peekedAt: Number.NEGATIVE_INFINITY, peek: null, dirty: true, armed: false, failures: 0 }));
                mem.seenAt = at;
                // A sleeping session can be filtered to answers alone. Never carry that
                // preview (or a live session's broader selection) across the transition.
                if (mem.peek && options.filter && (mem.peek.state === 'asleep') !== (one.state === 'asleep')) {
                    mem.peek = null;
                    mem.dirty = true;
                }
                // A targeted knock can arrive while even the ordinary read is empty.
                // Look once more at the prompt, without polling during work or a permission request.
                if (mem.peek?.recheckOnReady && (one.state === 'idle' || one.state === 'asleep')) {
                    mem.peek.recheckOnReady = false;
                    mem.dirty = true;
                }
                const targeted = knock instanceof Set && knockNames(one).some(name => knock.has(name));
                if (knock === true || targeted)
                    mem.dirty = true;
                if (one.state === 'idle')
                    mem.idleSince ??= at;
                else
                    mem.idleSince = null;
                const armed = one.own && Boolean(one.token) && one.wake && !(one.state === 'asleep' && !resume);
                /* Newly armed (the person turned its wake on): messages may be waiting that no knock said. */
                if (armed && !mem.armed)
                    mem.dirty = true;
                mem.armed = armed;
                if (!armed)
                    continue;
                /* What was read for it and not typed waits already: nothing to ask. */
                if (mem.held.length) {
                    armedNow.push({ one, mem });
                    continue;
                }
                /* Ask the host only when something says there may be news: a knock, a new or newly armed session, the safety
                   interval, or the wait after a failed ask (`DELIVERY_RETRY_MS`, doubling). */
                const retry = mem.failures > 0 && at - mem.peekedAt >= Math.min(safetyEveryMs, DELIVERY_RETRY_MS * 2 ** (mem.failures - 1));
                const due = mem.dirty || retry || at - mem.peekedAt >= safetyEveryMs;
                if (due && !mem.dirty && one.state === 'asleep' && at - mem.peekedAt < asleepEveryMs)
                    continue;
                armedNow.push({ one, mem });
                if (!due)
                    continue;
                mem.peekedAt = at;
                mem.dirty = false;
                dueNow.push({ one, mem, targeted });
            }
            const answers = dueNow.length ? await peekAll(dueNow.map(({ one }) => one.token)).catch(() => new Map()) : new Map();
            /* A session whose ask failed is decided nothing this look, as before 2.163.0. */
            const failed = new Set();
            for (const { one, mem, targeted } of dueNow) {
                const peeked = answers.get(one.token) ?? null;
                if (!peeked?.ok) {
                    mem.failures += 1;
                    failed.add(mem);
                    continue;
                }
                const hint = peeked.data;
                const seen = durable && hint.unread > 0 ? await preview(one.token, hint, mem.peek?.next) : { data: hint };
                if (!seen) {
                    mem.failures++;
                    mem.peek = null;
                    failed.add(mem);
                    continue;
                }
                const { data, request, next } = seen;
                if (next)
                    mem.dirty = true;
                mem.failures = 0;
                /* 2.122.0: who it is, its role with it, from the ask that found them. */
                mem.you = data.you ?? mem.you;
                const found = wakeMessages(data);
                const sent = Date.parse(found.at(-1)?.at ?? '');
                mem.peek = {
                    request, next,
                    state: one.state,
                    recheckOnReady: !found.length && one.state !== 'idle' && one.state !== 'asleep' &&
                        (targeted || (durable && hint.unread > 0)),
                    waiting: found.length,
                    newestAt: Number.isFinite(sent) ? sent : Number.NEGATIVE_INFINITY,
                };
            }
            for (const { one, mem } of armedNow) {
                if (failed.has(mem))
                    continue;
                /* What waits: what was read for it and not typed, or else what the last ask found, until the messages are read. */
                const waiting = mem.held.length || (mem.peek?.waiting ?? 0);
                const newestAt = mem.held.length ? Number.NEGATIVE_INFINITY : (mem.peek?.newestAt ?? Number.NEGATIVE_INFINITY);
                const decided = deliveryFor({
                    own: one.own,
                    token: true,
                    wake: one.wake,
                    state: one.state,
                    queues,
                    waiting,
                    newestWaitedMs: now() - newestAt,
                    idleForMs: mem.idleSince === null ? 0 : now() - mem.idleSince,
                    settleMs,
                    resumedAt: mem.resumedAt,
                    resumedRecently: resumes.length,
                    now: now(),
                    role: mem.you?.role ?? null,
                });
                if (decided.act !== 'type' && decided.act !== 'resume')
                    continue;
                let batch = mem.held;
                let claim;
                const token = one.token;
                const request = mem.peek?.request;
                if (request) {
                    // A lost claim response may mean a committed claim. Only a fresh preview can authorize another attempt.
                    mem.peek = null;
                    if (request.token !== token) {
                        mem.dirty = true;
                        continue;
                    }
                    const { ids } = request;
                    const taken = await asker('messages.read', { token, unread: false, limit: DELIVER_MOST,
                        delivery: { action: 'claim', ids, ...(request.filtered ? { filtered: true } : {}) } }, ask).catch(() => null);
                    if (!taken?.ok) {
                        mem.failures++;
                        log(`Claim unconfirmed for ${one.key} (newest #${ids.at(-1)})`);
                        continue;
                    }
                    const { delivery, messages, you } = taken.data;
                    if (!delivery?.supported || !delivery.claim || messages.length !== ids.length ||
                        messages.some((m, i) => m.id !== ids[i])) {
                        mem.failures++;
                        continue;
                    }
                    claim = delivery.claim;
                    batch = messages;
                    mem.you = you;
                }
                else if (!batch.length) {
                    const taken = await read(token, true).catch(() => null);
                    if (!taken?.ok)
                        continue;
                    mem.peek = null;
                    const { messages, you } = taken.data;
                    mem.you = you;
                    // Only legacy reads have an in-memory retry queue.
                    mem.held = batch = messages.filter(m => !you || !(m.from.module === you.module && m.from.session !== null && m.from.session === you.session));
                    if (!batch.length)
                        continue;
                }
                const text = typedMessages(batch, one.act, { you: mem.you });
                const count = batch.length;
                const newest = batch.at(-1).id;
                let outcome = durable ? 'unknown' : 'rejected';
                if (decided.act === 'resume') {
                    mem.resumedAt = now();
                    /* 2.122.0: the orchestrator's resumes are not counted in RESUME_MOST. */
                    if (mem.you?.role !== 'orchestrator')
                        resumes.push(mem.resumedAt);
                }
                try {
                    const result = await (decided.act === 'resume' ? resume : type)(one.key, text, batch);
                    if (durable)
                        outcome = result === 'submitted' || result === 'rejected' ? result : 'unknown';
                    else
                        outcome = result ? 'submitted' : 'rejected';
                }
                catch {
                    // Only legacy callbacks promise that a throw is retryable.
                }
                if (claim) {
                    const receipt = await asker('messages.read', { token, unread: false, delivery: { action: outcome, claim } }, ask).catch(() => null);
                    if (!receipt?.ok || receipt.data.delivery?.claim !== claim)
                        log(`Delivery outcome unconfirmed for ${one.key} (newest #${newest})`);
                    mem.dirty = true;
                }
                if (outcome === 'unknown') {
                    mem.held = [];
                    log(`Delivery uncertain for ${one.key} (newest #${newest}), no automatic retry`);
                    continue;
                }
                if (outcome === 'rejected') {
                    const reason = claim ? 'rejected before dispatch' : 'held for retry';
                    log(`${count} message${count === 1 ? '' : 's'} for ${one.key} ${reason} (newest #${newest})`);
                    continue;
                }
                mem.held = [];
                done += 1;
                log(`${decided.act === 'resume' ? 'resumed' : 'typed into'} ${one.key}: ${count} message${count === 1 ? '' : 's'} (newest #${newest}) — ${decided.why}`);
            }
        }
        finally {
            busy = false;
        }
        return done;
    }
    /** A knock: the sessions it names (none named: every one) are asked about in this look (or the next, when one is running). */
    async function knock(sessions) {
        if (sessions === undefined || knocked === true)
            knocked = true;
        else
            knocked = new Set([...(knocked || []), ...sessions]);
        return look();
    }
    return {
        tick: knock,
        look,
        start() {
            if (timer)
                return;
            timer = setInterval(() => void look(), everyMs);
            timer.unref?.();
        },
        stop() {
            if (timer)
                clearInterval(timer);
            timer = null;
        },
    };
}
/* ------------------------------------------------------------------------ *
 * News to the agent sessions at a place (2.75.0)
 * ------------------------------------------------------------------------ */
/** 2.75.0. How long `placeTeller` holds a place after a message to it, in ms: one a minute (`LIMITS.TELLS_PER_MINUTE`). */
export const TELL_EVERY_MS = 60_000;
/** 2.75.0. Held news as one message: each on its own line, at most `LIMITS.MESSAGE_BODY` characters. One item is itself. */
export function tellDigest(bodies) {
    if (bodies.length <= 1)
        return bodies[0] ?? '';
    const head = `${bodies.length} updates:`;
    let text = head;
    let said = 0;
    for (const one of bodies) {
        const line = `\n- ${one.replace(/\s*\n\s*/g, ' ').trim()}`;
        if (text.length + line.length > LIMITS.MESSAGE_BODY - 40)
            break;
        text += line;
        said += 1;
    }
    return said < bodies.length ? `${text}\n- and ${bodies.length - said} more` : text;
}
/** A place's key: the same epic, parts (in any order) and kehikko are one place. */
const placeKey = (place) => JSON.stringify([place.epic ?? null, [...(place.parts ?? [])].sort(), place.kehikko ?? null]);
/**
 * 2.75.0. A module's way to push news to the agent sessions working at a place — an epic, some of its
 * parts, a kehikko — rather than only the session that asked (`messages.notify`): `messages.tell`
 * through `askHost`, kept to one message per place a minute from this module, what comes faster merged
 * into one digest (`tellDigest`). The host bounds it per receiving session too (`LIMITS.TELLS_PER_MINUTE`).
 *
 *     const teller = placeTeller({ module: ID, project })
 *     await teller.tell({ epic: 'auth' }, 'The review of auth.ts finished: 3 comments.')
 */
export function placeTeller(options) {
    const { project, everyMs = TELL_EVERY_MS, now = Date.now, setTimer = setTimeout, clearTimer = (t) => clearTimeout(t), log = () => { }, send: sendFor, ...ask } = options;
    const send = sendFor ?? ((params) => askHost('messages.tell', params, { ...ask, project }));
    const places = new Map();
    async function post(place, body, kind, thread) {
        try {
            const asked = await send({ to: { place }, body, ...(kind ? { kind } : {}), ...(thread ? { thread } : {}) });
            if (asked.ok && asked.data.outcome === 'sent')
                return 'sent';
            log(`news to ${placeKey(place)} not sent: ${asked.ok ? asked.data.why : asked.why}`);
        }
        catch (error) {
            log(`news to ${placeKey(place)} not sent: ${error instanceof Error ? error.message : String(error)}`);
        }
        return 'declined';
    }
    async function release(key) {
        const one = places.get(key);
        if (!one)
            return;
        one.timer = null;
        if (!one.held.length)
            return;
        const bodies = one.held.splice(0);
        one.lastAt = now();
        one.timer = setTimer(() => void release(key), everyMs);
        await post(one.place, tellDigest(bodies), one.kind, one.thread);
    }
    return {
        async tell(place, body, extra = {}) {
            const text = body.trim();
            if (!text)
                return 'declined';
            const key = placeKey(place);
            const one = places.get(key);
            if (one && now() - one.lastAt < everyMs) {
                one.held.push(text);
                one.kind = extra.kind ?? one.kind;
                one.thread = extra.thread ?? one.thread;
                one.timer ??= setTimer(() => void release(key), Math.max(0, everyMs - (now() - one.lastAt)));
                return 'held';
            }
            places.set(key, { place, lastAt: now(), held: [], kind: extra.kind, thread: extra.thread, timer: null });
            return post(place, text, extra.kind, extra.thread);
        },
        async flush() {
            for (const one of places.values()) {
                if (one.timer)
                    clearTimer(one.timer);
                one.timer = null;
                if (one.held.length) {
                    const bodies = one.held.splice(0);
                    one.lastAt = now();
                    await post(one.place, tellDigest(bodies), one.kind, one.thread);
                }
            }
        },
        stop() {
            for (const one of places.values())
                if (one.timer)
                    clearTimer(one.timer);
            places.clear();
        },
    };
}
