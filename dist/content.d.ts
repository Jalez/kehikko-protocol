import { z } from './zod.js';
/**
 * Content: the signal that the material a container shows for an epic changed. The context says
 * that something changed, whose it was and for which epic; the module re-reads the material itself.
 * Design notes: docs/content.md.
 */
/**
 * The `source` when the changed material is the host's own: the epics it keeps, which `epics.list`,
 * `epic.get` and `steps.list` answer from. Every other source is a module id.
 */
export declare const CONTENT_HOST = "host";
/**
 * The `source` when the changed material is an epic's steps, whoever provides them (2.21.0): a host
 * announces it beside the module's own id whenever a module that provides steps (`declares.provides`)
 * reports a change or rewrites its `steps.json`. A reader that shows the union `steps.list` answers
 * follows this one source instead of naming every provider: `contentStamp(content, { sources:
 * [CONTENT_STEPS], epic })`. Like `CONTENT_HOST`, a word and not a module id: module ids are reverse-DNS, with a dot.
 */
export declare const CONTENT_STEPS = "steps";
/**
 * 2.119.0. The `source` when what `steps.status` answers for an epic may have changed: a host announces it
 * whenever one of its inputs moves — a plan, a start of a conversation for a step, what an agent module reports
 * of a conversation, the tracker reading — at most once a second for a project. Nothing of the status is stored,
 * so this is all there is to follow: `contentStamp(content, { sources: [CONTENT_STEP_STATUS], epic })`, and
 * re-read on a difference rather than poll.
 */
export declare const CONTENT_STEP_STATUS = "step-status";
/**
 * 2.124.0. The `source` when a step's record has new rows (`record.add`, or the host's own): a host announces it
 * with the step's `epic` whenever it adds a row, at most once a second for a project. A reader of a record
 * re-reads it with `since` its last row's `at`.
 */
export declare const CONTENT_STEP_RECORD = "step-record";
/**
 * 2.146.0. The `source` when a project's messages between agent sessions changed: one was sent, or the person cleared
 * them — whatever `messages.mine` answers may now be different. `epic` null (any epic). A host announces it whenever it
 * tells its own page the same, at most once a second for a project; it says only that there is something to re-read,
 * never what a message says. A reader of `messages.mine` follows it with `contentStamp(content, { sources:
 * [CONTENT_MESSAGES] })` and re-reads on a difference rather than poll.
 */
export declare const CONTENT_MESSAGES = "messages";
/**
 * One source's last change for one epic. `source` is `CONTENT_HOST` or the id of the module that
 * keeps the material. `epic` is null when the host cannot tell which epic; a reader takes null as
 * "any epic of this source".
 */
export declare const contentChangeSchema: z.ZodObject<{
    source: z.ZodString;
    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    at: z.ZodString;
}, "strip", z.ZodTypeAny, {
    at: string;
    epic: string | null;
    source: string;
}, {
    at: string;
    source: string;
    epic?: string | null | undefined;
}>;
export type ContentChange = z.infer<typeof contentChangeSchema>;
/**
 * What travels in the context: the last change per `(source, epic)` for the open project, newest
 * kept when there are more than `LIMITS.CONTENT`. `[]` means nothing has changed since the host
 * began keeping count. A dropped entry costs a module one unneeded re-read, never a change.
 */
export declare const contentSignalSchema: z.ZodArray<z.ZodObject<{
    source: z.ZodString;
    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    at: z.ZodString;
}, "strip", z.ZodTypeAny, {
    at: string;
    epic: string | null;
    source: string;
}, {
    at: string;
    source: string;
    epic?: string | null | undefined;
}>, "many">;
export type ContentSignal = z.infer<typeof contentSignalSchema>;
/**
 * A string that moves when, and only when, material this container shows has changed: compare it
 * with the last one and re-read on a difference. `sources` are whose material it shows; `epic` is
 * the one open, or null for every epic's. An entry with `epic: null` counts for any epic.
 *
 * It is the newest matching change: its instant, with every matching entry at that instant (two
 * sources heard at one instant are two changes). The entry a host drops for the bound is always
 * its oldest, so a drop never moves it (2.154.1: it listed every matching entry, and other
 * modules' news pushing one out of the list re-read material that had not changed). It moves back
 * only once every matching entry has been dropped, which costs one re-read and never a change.
 */
export declare function contentStamp(content: readonly ContentChange[] | undefined, about: {
    sources: readonly string[];
    epic?: string | null;
}): string;
