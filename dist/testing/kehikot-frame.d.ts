import type { MessageSource } from '../client/mailbox.js';
import { contextSchema, type ModuleContext } from '../context.js';
import { type ModuleMessage } from '../messages.js';
import type { SpaceMapNode } from '../space-map.js';
import type { z } from '../zod.js';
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
export declare const FAKE_FRAME_ORIGIN = "http://127.0.0.1";
/** What the frame is answered with for one request: data, a refusal, or silence (the page's client then times out). */
export type FrameAnswer = {
    ok: true;
    data: unknown;
} | {
    ok: false;
    reason: string;
    error: string;
};
/** What a frame reads of its host: the project, the tree of spaces, and how to answer a request. */
export interface FrameHost {
    project: string;
    projectId: string;
    projectName: string;
    node(path: readonly string[]): SpaceMapNode | null;
    ask(method: string, params: Record<string, unknown>): FrameAnswer;
}
type ContextInput = z.input<typeof contextSchema>;
export declare class FakeFrame {
    private readonly host;
    /** Every message the page posted, read by this package's schema, in order. */
    readonly sent: ModuleMessage[];
    /** What the page posted that is not a message of the protocol: its words, for a scenario to fail on. */
    readonly unread: string[];
    /** Every context the page was told, the greeting's first. */
    readonly told: ModuleContext[];
    /** Whether the page was greeted. */
    greeted: boolean;
    private patch;
    private standing;
    private readonly listeners;
    private readonly backlog;
    /** The host's window as the page's client sees it: what it posts to. */
    readonly window: {
        postMessage: (message: unknown) => undefined;
    };
    /** What the page listens to: hand it to `connect` as `source`. Replays what came before, as the page's mailbox does. */
    readonly source: MessageSource;
    constructor(host: FrameHost);
    /**
     * The person stands in `space` (`[]`: no space open), with `picked` of its children ticked. One picked child is never
     * sent as picked: the host stands in that child instead, as Kehikot does. Throws for a space the tree does not hold.
     */
    stand(space: readonly string[], picked?: readonly string[]): void;
    /** Set fields of the context the page is told (`contextSchema`): containers, filters, selection, theme… Told at once when greeted. */
    setContext(patch: Partial<ContextInput>): void;
    /** The context the page is told now, as the host composes it. */
    context(): ModuleContext;
    /** Greet the page (`kehikot.hello`) with the context, and `state` when the host keeps one for it. */
    greet(state?: string | null): void;
    /** Whether the page answered the greeting (`kehikot.ready`). */
    get ready(): boolean;
    /** The page's messages of one type, in order (`kehikot.filters`, `kehikot.header`, …). */
    sentOf<T extends ModuleMessage['type']>(type: T): Extract<ModuleMessage, {
        type: T;
    }>[];
    private changed;
    /** Posted as a window posts: delivered after this turn, from the host's window, at `FAKE_FRAME_ORIGIN`. */
    private post;
    private heard;
}
export {};
