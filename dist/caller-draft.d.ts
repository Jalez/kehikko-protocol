import type { DoorPlace } from './door.js';
/**
 * 2.126.0. Preparing: a conversation that only READS fills a draft a module keeps, and nothing exists until the person
 * makes it. Two rules a door keeps, both from the HOST's record of the start (`DoorPlace.prepare`, `DoorPlace.draft`),
 * never from what a call says:
 *
 * - **A caller that only reads is listed only read-only tools, and any other tool it calls refuses** in words
 *   (`preparingRefuses`, `PREPARE_SAYS.door`), whatever its arguments. Its program is held to reading by its own
 *   setting (the agent module's, `agent.tasks`' `reads`); this is the same rule at every door, so a tool that changes
 *   something is not the way round it.
 * - **A door tool marked `acts: 'caller-draft'` acts on the caller's own draft only** (`callerDraftOf`): the draft the
 *   token's start names, of THIS module. A call naming another draft refuses (`CALLER_DRAFT_SAYS.notYours`). Such a
 *   tool says `readOnlyHint: true`: writing into a draft the person has not made is nothing they would have to undo
 *   (docs/asking.md, "Read-only"), so the caller that only reads may call it.
 *
 * Pure. Design notes: docs/services.md, "Preparing: a conversation that only reads".
 */
/** The mark, as a tool carries it: `{ name, …, acts: CALLER_DRAFT, annotations: { readOnlyHint: true } }`. */
export declare const CALLER_DRAFT: "caller-draft";
/** Whether a tool, as its door lists it, acts on its caller's own draft. */
export declare const actsOnCallerDraft: (tool: {
    acts?: unknown;
} | null | undefined) => boolean;
/** The argument that would name a draft. A caller-draft tool takes none; one naming another draft than the token's is refused. */
export declare const CALLER_DRAFT_NAMING: readonly ["draft"];
/** Why a caller-draft tool refused: no place for the call, a place with no draft of this module's, or a call naming another draft. */
export declare const CALLER_DRAFT_REFUSALS: readonly ["no-place", "no-draft", "not-yours"];
export type CallerDraftRefusal = (typeof CALLER_DRAFT_REFUSALS)[number];
/** What a caller-draft tool says when it does nothing, in one wording for every module. */
export declare const CALLER_DRAFT_SAYS: {
    readonly noPlace: "This tool fills the draft this conversation was started to prepare, and Kehikot does not know this conversation, so there is no draft to fill. Nothing was done.";
    readonly noDraft: "This conversation was not started to prepare a draft here, so there is no draft of its own for this tool to fill. Nothing was done.";
    readonly notYours: (id: string) => string;
};
/** The draft a caller-draft call acts on, or why it does nothing. */
export type CallerDraft = {
    ok: true;
    draft: {
        module: string;
        id: string;
        epic: string | null;
    };
    project: string;
    conversation: string | null;
    token: string;
} | {
    ok: false;
    refused: CallerDraftRefusal;
    why: string;
};
/**
 * THE RULE: what a caller-draft call acts on. `place` is what the host answered for the caller's token, null when the
 * call carried none or the host does not know it; `module` is the door's own id. The draft is the place's, of this
 * module, and nothing else: a `draft` argument that is not its id refuses the call. Pure.
 */
export declare function callerDraftOf(place: DoorPlace | null | undefined, module: string, args?: Record<string, unknown> | null | undefined): CallerDraft;
/**
 * Why a door refuses this call because its caller only reads, or null. A tool that does not say `readOnlyHint: true`
 * is refused to a caller whose place says `prepare`, whatever it is called with. Pure.
 */
export declare function preparingRefuses(tool: {
    annotations?: unknown;
} | null | undefined, place: Pick<DoorPlace, 'prepare'> | null | undefined): string | null;
