import { z } from './zod.js';
import { type TaskStep } from './services.js';
import { type RecordEntry } from './step-record.js';
import type { DoorPlace } from './door.js';
/**
 * 2.124.0. Door tools that act on the CALLING conversation's own step. A conversation started for a step
 * (`agent.tasks.start { step }`) says things about its step with no ids to name: link this merge request, note
 * this, tick this Done when, I'm done, make a follow-up step. Such a tool is marked `acts: 'caller-step'` where
 * its door lists it, and:
 *
 * - **The caller's place token is the authority.** The token names the conversation, and the host's record of
 *   the start names its step (`DoorPlace.step`). The tool acts on that step only, never on a step the call
 *   names: a call that names another is refused, in words (`CALLER_STEP_SAYS.notYours`), and nothing is done.
 *   Without a step on the token, it refuses in words too (`noPlace`, `noStep`).
 * - **It is listed only to callers it can serve**: a door lists it only when the token on its URL names a place
 *   with a step (`toolsForCaller`). A conversation is given a step when it is started, never later, so a caller
 *   without one has nothing such a tool could do.
 * - **Each tool that changes something answers a change with a Take back** (`stepChangeSchema`, the shape of
 *   Jalez/kehikko-protocol#181) and adds a row to the step's record (`changeEntry`, then `record.add` with the
 *   caller's token, which the host holds to the same step).
 *
 * Shapes and pure functions; resolving the token is `resolveCallerStep` in `/serve`, and the check every door
 * that lists such a tool runs is `expectCallerStepConformance` in `/testing`. Design notes: docs/step-record.md.
 */
/** What a door tool may say it acts on, beside what its arguments name, each with what it means. */
export declare const TOOL_ACTS: {
    readonly 'caller-step': "The step the calling conversation was started for, named by its place token alone, never by the call.";
    /** 2.126.0 (`caller-draft.ts`). */
    readonly 'caller-draft': "The draft the calling conversation was started to prepare, named by its place token alone, never by the call.";
    /** 2.138.0. A step is a child space: the same rule, keyed by the space (`callerSpaceOf`). */
    readonly 'caller-space': "The space the calling conversation was started in, named by its place token alone, never by the call.";
};
export type ToolAct = keyof typeof TOOL_ACTS;
export declare const TOOL_ACT_NAMES: ToolAct[];
/** The mark, as a tool carries it: `{ name, …, acts: CALLER_STEP }`. */
export declare const CALLER_STEP = "caller-step";
/** Whether a tool, as its door lists it, acts on its caller's own step. */
export declare const actsOnCallerStep: (tool: {
    acts?: unknown;
} | null | undefined) => boolean;
/**
 * The tools a door lists to one caller: every tool, but a caller-step tool only when the caller's place (from
 * the token on the door's URL) has a step. Order kept. Pure.
 *
 * 2.126.0: a caller-draft tool only when the place has a draft of THIS module's (`module`, the door's own id; without
 * it, any draft); and to a caller that only reads (`place.prepare`), only the tools that say `readOnlyHint: true`.
 */
export declare function toolsForCaller<T extends {
    acts?: unknown;
    annotations?: unknown;
}>(tools: readonly T[], place: Pick<DoorPlace, 'step' | 'draft' | 'prepare' | 'startedIn'> | null | undefined, module?: string): T[];
/** 2.126.0. Whether a tool, as its door lists it, says it only reads: `annotations: { readOnlyHint: true }`, and nothing less. */
export declare function onlyReads(tool: {
    annotations?: unknown;
} | null | undefined): boolean;
/** The arguments that would name a step. A caller-step tool takes none of them; a call that names another step than the token's is refused. */
export declare const CALLER_STEP_NAMING: readonly ["step", "epic"];
/** Why a caller-step tool refused: no place for the call, a place with no step, or a call naming another step. */
export declare const CALLER_STEP_REFUSALS: readonly ["no-place", "no-step", "not-yours"];
export type CallerStepRefusal = (typeof CALLER_STEP_REFUSALS)[number];
/**
 * What a caller-step tool says when it does nothing, in one wording for every module. Each says that nothing
 * was done, and what to do instead.
 */
export declare const CALLER_STEP_SAYS: {
    readonly noPlace: "This tool acts on the step this conversation was started for, and Kehikot does not know this conversation, so it has no step to act on. Nothing was done.";
    readonly noStep: "This conversation was not started for a step, so there is no step of its own for this tool to act on. Nothing was done. Ask the person to start a conversation for the step from its page.";
    readonly notYours: (step: TaskStep) => string;
};
/** The step a caller-step call acts on, or why it does nothing. */
export type CallerStep = {
    ok: true;
    step: TaskStep;
    project: string;
    conversation: string | null;
    token: string | null;
} | {
    ok: false;
    refused: CallerStepRefusal;
    why: string;
};
/**
 * THE RULE: what a caller-step call acts on. `place` is what the host answered for the caller's token (`hostPlace`),
 * null when the call carried none or the host does not know it. The step is the place's — the host's record of
 * the start — and nothing else: a `step` argument that is not that step, or an `epic` argument that is not its
 * epic, refuses the call. Pure.
 */
export declare function callerStepOf(place: DoorPlace | null | undefined, args?: Record<string, unknown> | null | undefined): CallerStep;
/** 2.138.0. The mark of a tool that acts on the space its caller was started in: `{ name, …, acts: CALLER_SPACE }`. */
export declare const CALLER_SPACE = "caller-space";
/** 2.138.0. The arguments that would name a space. A caller-space tool takes none of them; a call naming another space is refused. */
export declare const CALLER_SPACE_NAMING: readonly ["space", "step", "epic"];
/** 2.138.0. What a caller-space tool says when it does nothing: the same words for every module, at every depth. */
export declare const CALLER_SPACE_SAYS: {
    readonly noPlace: "This tool acts on the space this conversation was started in, and Kehikot does not know this conversation, so it has no space to act on. Nothing was done.";
    readonly noSpace: "Kehikot did not start this conversation in a space, so there is no space of its own for this tool to act on. Nothing was done. Ask the person to start work in the space from its page, or its parent space’s conversation to start it there.";
    readonly notYours: (space: readonly string[]) => string;
};
/** 2.138.0. The space a caller-space call acts on, or why it does nothing. */
export type CallerSpace = {
    ok: true;
    space: string[];
    project: string;
    conversation: string | null;
    token: string | null;
    changes: 'land' | 'ask';
} | {
    ok: false;
    refused: CallerStepRefusal;
    why: string;
};
/**
 * 2.138.0. THE RULE for a caller-space call: the space is the one the host's record of the start names
 * (`DoorPlace.startedIn`), and nothing else — a `space` argument naming another space, or a `step`/`epic` argument,
 * refuses the call in words. The same at every depth, Root included. Pure.
 */
export declare function callerSpaceOf(place: DoorPlace | null | undefined, args?: Record<string, unknown> | null | undefined): CallerSpace;
/**
 * One change an agent made through a door (the shape of Jalez/kehikko-protocol#181): its `id`, the `module`
 * whose door made it, `what` it was in one line in the module's words ("Linked !81"), when, by which
 * conversation, and how it is taken back when it can be. A caller-step tool that changes something answers it
 * in `structuredContent.change`, and adds it to the step's record (`changeEntry`). Text, never markup.
 */
export declare const stepChangeSchema: z.ZodObject<{
    id: z.ZodString;
    module: z.ZodString;
    what: z.ZodEffects<z.ZodString, string, string>;
    at: z.ZodString;
    by: z.ZodObject<{
        module: z.ZodString;
        session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        session?: string | undefined;
    }, {
        module: string;
        session?: unknown;
    }>;
    takeBack: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        op: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        op: string;
    }, {
        op: string;
    }>>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    id: string;
    by: {
        module: string;
        session?: string | undefined;
    };
    module: string;
    what: string;
    takeBack?: {
        op: string;
    } | undefined;
}, {
    at: string;
    id: string;
    by: {
        module: string;
        session?: unknown;
    };
    module: string;
    what: string;
    takeBack?: unknown;
}>;
export type StepChange = z.infer<typeof stepChangeSchema>;
/**
 * A caller-step tool's `structuredContent`: the step it acted on, the change it made (absent for one that only
 * read or said something), and the id of the row it added to the step's record (null when the host did not take
 * it, say an older host). Other fields pass through.
 */
export declare const callerStepAnswerSchema: z.ZodObject<{
    step: z.ZodObject<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        module: string;
    }, {
        id: string;
        epic: string;
        module: string;
    }>;
    change: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        module: z.ZodString;
        what: z.ZodEffects<z.ZodString, string, string>;
        at: z.ZodString;
        by: z.ZodObject<{
            module: z.ZodString;
            session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            module: string;
            session?: string | undefined;
        }, {
            module: string;
            session?: unknown;
        }>;
        takeBack: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            op: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            op: string;
        }, {
            op: string;
        }>>>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        id: string;
        by: {
            module: string;
            session?: string | undefined;
        };
        module: string;
        what: string;
        takeBack?: {
            op: string;
        } | undefined;
    }, {
        at: string;
        id: string;
        by: {
            module: string;
            session?: unknown;
        };
        module: string;
        what: string;
        takeBack?: unknown;
    }>>>;
    row: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    step: z.ZodObject<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        module: string;
    }, {
        id: string;
        epic: string;
        module: string;
    }>;
    change: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        module: z.ZodString;
        what: z.ZodEffects<z.ZodString, string, string>;
        at: z.ZodString;
        by: z.ZodObject<{
            module: z.ZodString;
            session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            module: string;
            session?: string | undefined;
        }, {
            module: string;
            session?: unknown;
        }>;
        takeBack: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            op: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            op: string;
        }, {
            op: string;
        }>>>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        id: string;
        by: {
            module: string;
            session?: string | undefined;
        };
        module: string;
        what: string;
        takeBack?: {
            op: string;
        } | undefined;
    }, {
        at: string;
        id: string;
        by: {
            module: string;
            session?: unknown;
        };
        module: string;
        what: string;
        takeBack?: unknown;
    }>>>;
    row: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    step: z.ZodObject<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        module: string;
    }, {
        id: string;
        epic: string;
        module: string;
    }>;
    change: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        module: z.ZodString;
        what: z.ZodEffects<z.ZodString, string, string>;
        at: z.ZodString;
        by: z.ZodObject<{
            module: z.ZodString;
            session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            module: string;
            session?: string | undefined;
        }, {
            module: string;
            session?: unknown;
        }>;
        takeBack: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            op: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            op: string;
        }, {
            op: string;
        }>>>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        id: string;
        by: {
            module: string;
            session?: string | undefined;
        };
        module: string;
        what: string;
        takeBack?: {
            op: string;
        } | undefined;
    }, {
        at: string;
        id: string;
        by: {
            module: string;
            session?: unknown;
        };
        module: string;
        what: string;
        takeBack?: unknown;
    }>>>;
    row: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.ZodTypeAny, "passthrough">>;
export type CallerStepAnswer = z.infer<typeof callerStepAnswerSchema>;
/** The record row a change is: a `changed` row saying `what`, with its Take back, in the conversation that made it. Pure. */
export declare function changeEntry(change: Pick<StepChange, 'what' | 'takeBack' | 'by'>): RecordEntry;
