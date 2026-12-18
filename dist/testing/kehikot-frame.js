import { epicPartsOf } from '../compat.js';
import { MESSAGE, PROTOCOL } from '../constants.js';
import { contextSchema } from '../context.js';
import { moduleMessageSchema } from '../messages.js';
/**
 * 2.203.0. The frame the stand-in Kehikot (`fakeKehikot().frame`) puts a module's page in: the page bridge, without a
 * browser. A page's own `connect(id, events, { source: kehikot.frame.source })` (the protocol's client, `/client`)
 * listens to it as to its window's mailbox; the frame greets it (`kehikot.hello`) with the context the host composes,
 * sends `kehikot.context` whenever a scenario changes that context, and answers each `kehikot.request` the page posts
 * with what the stand-in answers (`kehikot.response`). So a page's logic that reads its context and asks through the
 * client is walked as in Kehikot, with every message held to this package's schemas on the way.
 *
 * What the host composes is its own: the project (`project`, `projectPath`, `projectId`) and, once a scenario stands
 * somewhere (`stand`), the space with its picked children, and `epic` and `parts` filled from it (`epicPartsOf`), a
 * part per child of the open top-level space with `picked` as the person ticked it. Everything else — the containers
 * and which are picked out, this container's filters, the selection, the passage, the theme — a scenario sets
 * (`setContext`), and `passage.set` and `selection.set` from the page change it as the canvas does.
 *
 * Not a browser: nothing is drawn, a page's DOM is not here, and the greeting carries no `answers` (a host before
 * 1.4.0 sent none either: a page asks and is answered or refused).
 */
/** The origin the frame's messages carry: a page's `connect` takes it, being told no origins of its own outside a browser. */
export const FAKE_FRAME_ORIGIN = 'http://127.0.0.1';
export class FakeFrame {
    host;
    /** Every message the page posted, read by this package's schema, in order. */
    sent = [];
    /** What the page posted that is not a message of the protocol: its words, for a scenario to fail on. */
    unread = [];
    /** Every context the page was told, the greeting's first. */
    told = [];
    /** Whether the page was greeted. */
    greeted = false;
    patch = {};
    standing = null;
    listeners = new Set();
    backlog = [];
    /** The host's window as the page's client sees it: what it posts to. */
    window = { postMessage: (message) => void this.heard(message) };
    /** What the page listens to: hand it to `connect` as `source`. Replays what came before, as the page's mailbox does. */
    source = {
        addEventListener: (_type, listener) => {
            for (const event of this.backlog)
                listener(event);
            this.listeners.add(listener);
        },
        removeEventListener: (_type, listener) => void this.listeners.delete(listener),
        forget: () => void (this.backlog.length = 0),
    };
    constructor(host) {
        this.host = host;
    }
    /* ---------------------------------------------------------------- what a scenario sets */
    /**
     * The person stands in `space` (`[]`: no space open), with `picked` of its children ticked. One picked child is never
     * sent as picked: the host stands in that child instead, as Kehikot does. Throws for a space the tree does not hold.
     */
    stand(space, picked = []) {
        if (space.length && !this.host.node(space))
            throw new Error(`there is no space ${space.join('/')} to stand in`);
        const children = space.length ? this.host.node(space).children : [];
        for (const child of picked)
            if (!children.some((one) => one.id === child))
                throw new Error(`${child} is not a child of ${space.join('/') || 'Root'}`);
        this.standing = !space.length ? null : picked.length === 1 ? { space: [...space, picked[0]], picked: [] } : { space: [...space], picked: [...picked] };
        this.changed();
    }
    /** Set fields of the context the page is told (`contextSchema`): containers, filters, selection, theme… Told at once when greeted. */
    setContext(patch) {
        this.patch = { ...this.patch, ...patch };
        this.changed();
    }
    /** The context the page is told now, as the host composes it. */
    context() {
        const ids = this.standing?.space ?? [];
        const space = ids.length ? { id: ids.at(-1), path: ids.map((id, n) => ({ id, name: this.host.node(ids.slice(0, n + 1))?.name ?? id })), picked: this.standing.picked } : null;
        const { epic, parts } = epicPartsOf(space);
        const rows = epic ? (this.host.node([epic])?.children ?? []).map((one) => ({ id: one.id, heading: one.name, picked: parts.includes(one.id) })) : [];
        return contextSchema.parse({ project: this.host.projectName, projectPath: this.host.project, projectId: this.host.projectId, epic, parts: rows, space, ...this.patch });
    }
    /** Greet the page (`kehikot.hello`) with the context, and `state` when the host keeps one for it. */
    greet(state = null) {
        const context = this.context();
        this.greeted = true;
        this.told.push(context);
        this.post({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 'fake-kehikot-session', context, state });
    }
    /** Whether the page answered the greeting (`kehikot.ready`). */
    get ready() {
        return this.sent.some((one) => one.type === MESSAGE.READY);
    }
    /** The page's messages of one type, in order (`kehikot.filters`, `kehikot.header`, …). */
    sentOf(type) {
        return this.sent.filter((one) => one.type === type);
    }
    /* ---------------------------------------------------------------- the bridge */
    changed() {
        if (!this.greeted)
            return;
        const context = this.context();
        this.told.push(context);
        this.post({ type: MESSAGE.CONTEXT, protocol: PROTOCOL, ...context });
    }
    /** Posted as a window posts: delivered after this turn, from the host's window, at `FAKE_FRAME_ORIGIN`. */
    post(data) {
        const event = { data, origin: FAKE_FRAME_ORIGIN, source: this.window };
        queueMicrotask(() => {
            this.backlog.push(event);
            for (const listener of [...this.listeners])
                listener(event);
        });
    }
    heard(raw) {
        const read = moduleMessageSchema.safeParse(raw);
        if (!read.success)
            return void this.unread.push(`${String(raw?.type ?? 'a message')}: ${read.error.issues[0]?.path.join('.') || 'body'} — ${read.error.issues[0]?.message ?? 'malformed'}`);
        const message = read.data;
        this.sent.push(message);
        if (message.type !== MESSAGE.REQUEST)
            return;
        const said = this.host.ask(message.method, message.params);
        if (!said.ok && said.reason === 'silent')
            return;
        this.post(said.ok ? { type: MESSAGE.RESPONSE, id: message.id, ok: true, data: said.data } : { type: MESSAGE.RESPONSE, id: message.id, ok: false, reason: said.reason, error: said.error });
    }
}
