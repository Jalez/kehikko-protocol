import { LIMITS } from './limits.js';
const sideKey = (side) => (side ? `${side.module}\u0000${side.session ?? ''}` : '');
const sideOf = (from) => ({ module: from.module, session: from.session });
const toSide = (to) => (to.session ? { module: to.session.module, session: to.session.session } : null);
/**
 * The threads among `messages`, the newest first (by the last message), at most `LIMITS.THREADS`. Messages may
 * come in any order; they are read by id. A reply whose question is not among them joins nothing. Pure.
 */
export function threadsOf(messages) {
    const byId = new Map();
    for (const one of messages)
        byId.set(one.id, one);
    const ordered = [...byId.values()].sort((x, y) => x.id - y.id);
    const threads = new Map();
    const rootOf = new Map();
    for (const message of ordered) {
        const from = sideOf(message.from);
        if (message.kind === 'question' && message.replyTo === null) {
            threads.set(message.id, { root: message.id, a: from, b: toSide(message.to), replies: [], open: true, at: message.at, name: message.thread, last: message });
            rootOf.set(message.id, message.id);
            continue;
        }
        let root;
        if (message.replyTo !== null)
            root = rootOf.get(message.replyTo);
        else if (message.thread) {
            const to = toSide(message.to);
            const pair = new Set([sideKey(from), sideKey(to)]);
            for (const one of [...threads.values()].reverse()) {
                if (one.name !== message.thread)
                    continue;
                /* Between the same two: both sides when the thread knows them, else one of them is the side that asked. */
                const same = one.b ? to !== null && pair.size === 2 && pair.has(sideKey(one.a)) && pair.has(sideKey(one.b)) : pair.has(sideKey(one.a));
                if (same) {
                    root = one.root;
                    break;
                }
            }
        }
        if (root === undefined)
            continue;
        const thread = threads.get(root);
        rootOf.set(message.id, root);
        if (!thread.b)
            thread.b = sideKey(from) !== sideKey(thread.a) ? from : toSide(message.to);
        thread.replies.push(message.id);
        thread.last = message;
        thread.at = message.at;
    }
    for (const thread of threads.values())
        thread.open = thread.last.kind === 'question';
    return [...threads.values()]
        .sort((x, y) => (x.last.id === y.last.id ? 0 : y.last.id - x.last.id))
        .slice(0, LIMITS.THREADS)
        .map(({ root, a, b, replies, open, at }) => ({ root, a, b, replies, open, at }));
}
