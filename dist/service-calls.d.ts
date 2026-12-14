import { z } from './zod.js';
import { plainWords, whySaid } from './plain.js';
import type { Plan } from './plan.js';
import { type AgentTaskStopResult, type Service, type ServiceAsker, type TaskStep } from './services.js';
/** An operation's name: the key the service's descriptor gives it under. */
export declare const SERVICE_OP: RegExp;
/** How many bytes a value is as JSON (UTF-8); `Infinity` for one that is not JSON. */
export declare function jsonBytes(value: unknown): number;
export { plainWords, whySaid };
/** The longest brief a MODULE may have a task started with: what a person can read in a dialog. */
export declare const AGENT_TASK_CALL_BRIEF_MAX = 8000;
/**
 * `agent.tasks.start` as a module calls it: these, and nothing else of it. `step` (2.117.0): the step of the
 * caller's OWN plan the task is for, its epic and its id and nothing more — the host writes whose plan it is
 * (`serviceRequest`) and declines one the caller's published plan does not have (`stepOfCall`).
 */
export declare const agentTaskCallBody: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
    brief: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
    title: z.ZodEffects<z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, string, string>;
    step: z.ZodOptional<z.ZodObject<Omit<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "module">, "strict", z.ZodTypeAny, {
        id: string;
        epic: string;
    }, {
        id: string;
        epic: string;
    }>>;
    /**
     * 2.138.0. The space the work is in, at any depth (`[]` is Root): the caller's own place or a space under it. The
     * host starts it in that space's worktree, held to the same guard every start is held to. `step` is its older
     * spelling; a body names one of the two.
     */
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /** 2.126.0. A conversation that only reads (`PREPARE_SAYS`). Exactly `true`: anything else declines the call. */
    prepare: z.ZodOptional<z.ZodLiteral<true>>;
    /** 2.126.0. The caller's OWN draft it prepares: its id, and the epic when it is of an existing one's next steps. The host writes the module. Only with `prepare`, and not with `step`. */
    draft: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, "strict", z.ZodTypeAny, {
        id: string;
        epic: string | null;
    }, {
        id: string;
        epic?: string | null | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
    } | undefined;
}, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic?: string | null | undefined;
    } | undefined;
}>, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
    } | undefined;
}, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic?: string | null | undefined;
    } | undefined;
}>, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
    } | undefined;
}, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic?: string | null | undefined;
    } | undefined;
}>, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
    } | undefined;
}, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic?: string | null | undefined;
    } | undefined;
}>, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic: string | null;
    } | undefined;
}, {
    title: string;
    brief: string;
    space?: string[] | undefined;
    step?: {
        id: string;
        epic: string;
    } | undefined;
    prepare?: true | undefined;
    draft?: {
        id: string;
        epic?: string | null | undefined;
    } | undefined;
}>;
export type AgentTaskCallBody = z.infer<typeof agentTaskCallBody>;
/** What a module is told of `agent.tasks.start`'s answer: not the conversation's id, which grants nothing it needs. */
export declare const agentTaskCallAnswer: z.ZodObject<Pick<{
    outcome: z.ZodEnum<["started", "declined"]>;
    session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
    pending: z.ZodDefault<z.ZodBoolean>;
}, "why" | "outcome" | "pending">, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "started";
    pending: boolean;
}, {
    outcome: "declined" | "started";
    why?: string | undefined;
    pending?: boolean | undefined;
}>;
export type AgentTaskCallAnswer = z.infer<typeof agentTaskCallAnswer>;
/**
 * 2.125.0. `agent.tasks.stop` as a module calls it: the conversation THIS module started, named by the `session`
 * it knows it by, or by the step (`forStep`: an epic and a step's id, which a plan need not have any more: a
 * dropped step is the usual case) the host started it for. Exactly one. The host judges the ownership against its
 * own record of starts (`stopTarget`), and writes the project and the reason.
 */
export declare const agentTaskStopCallBody: z.ZodEffects<z.ZodObject<{
    session: z.ZodOptional<z.ZodString>;
    forStep: z.ZodOptional<z.ZodObject<Omit<{
        module: z.ZodString;
        epic: z.ZodString;
        id: z.ZodString;
    }, "module">, "strict", z.ZodTypeAny, {
        id: string;
        epic: string;
    }, {
        id: string;
        epic: string;
    }>>;
    /** 2.126.0. Or by the id of the caller's own draft it was started for: the draft was closed. */
    forDraft: z.ZodOptional<z.ZodString>;
    /** 2.138.0. Or by the space it was started in (the latest start there this module made). `forStep` is its older spelling. */
    forSpace: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    session?: string | undefined;
    forStep?: {
        id: string;
        epic: string;
    } | undefined;
    forDraft?: string | undefined;
    forSpace?: string[] | undefined;
}, {
    session?: string | undefined;
    forStep?: {
        id: string;
        epic: string;
    } | undefined;
    forDraft?: string | undefined;
    forSpace?: string[] | undefined;
}>, {
    session?: string | undefined;
    forStep?: {
        id: string;
        epic: string;
    } | undefined;
    forDraft?: string | undefined;
    forSpace?: string[] | undefined;
}, {
    session?: string | undefined;
    forStep?: {
        id: string;
        epic: string;
    } | undefined;
    forDraft?: string | undefined;
    forSpace?: string[] | undefined;
}>;
export type AgentTaskStopCallBody = z.infer<typeof agentTaskStopCallBody>;
/** 2.125.0. What a module is told of a stop, in `answer`: `stopped`, `cannot` (nothing can stop it here), `notYours` (this module did not start it). Always with `why`, in words. */
export declare const AGENT_TASK_STOP_CALL_OUTCOMES: readonly ["stopped", "cannot", "notYours"];
export declare const agentTaskStopCallAnswer: z.ZodObject<{
    outcome: z.ZodEnum<["stopped", "cannot", "notYours"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "stopped" | "cannot" | "notYours";
}, {
    outcome: "stopped" | "cannot" | "notYours";
    why?: string | undefined;
}>;
export type AgentTaskStopCallAnswer = z.infer<typeof agentTaskStopCallAnswer>;
/** What the provider is sent to stop a run: the host's own project, session and reason, and who asked. */
export declare const agentTaskStopRequest: z.ZodObject<{
    project: z.ZodString;
    session: z.ZodString;
    why: z.ZodDefault<z.ZodString>;
} & {
    asker: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        session?: string | undefined;
    }, {
        module: string;
        session?: unknown;
    }>>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    session: string;
    project: string;
    asker?: {
        module: string;
        session?: string | undefined;
    } | undefined;
}, {
    session: string;
    project: string;
    why?: string | undefined;
    asker?: unknown;
}>;
/** The words a stop is answered with when the host, and not the provider, says. */
export declare const STOP_SAYS: {
    readonly stopped: "Its conversation was stopped.";
    readonly gone: "Its conversation was no longer running.";
    readonly notYours: "Nothing was stopped: Kehikot did not start that conversation for this module. A module stops only what it started itself.";
    readonly noStop: "Nothing was stopped: the agent in use cannot stop a conversation yet.";
    readonly cannot: "It could not be stopped from here.";
    readonly reason: "The module that started it asked for it to stop.";
};
/** One operation a module may call. */
export interface ServiceOp {
    /** Which route of the provider's descriptor it is relayed to. 2.125.0; `start` before. */
    route?: 'start' | 'stop';
    /** What it does, for the host's dialog. */
    says: string;
    /**
     * `person`: from a page only on a fresh press, and the host's own dialog shows the body EVERY time before
     * anything is relayed; from a server only for the conversation whose place token it passes, without
     * asking, within limits the host holds.
     */
    confirm: 'person';
    /**
     * The body fields the HOST says. A call whose body has one is declined: a caller can never choose them,
     * and is never left to think it did. They are refused whether or not this version sends them.
     */
    hostSays: readonly string[];
    /** What a caller says: the rest of the body, read with this. A key it does not know is left out. */
    body: z.ZodTypeAny;
    /** What the provider is sent: the body, what the host says, and `asker`. */
    request: z.ZodTypeAny;
    /** What of the provider's answer the caller is given: what this does not know is left out. */
    answer: z.ZodTypeAny;
    /** 2.125.0. What the provider answers, when that is not what the caller is given (`told` turns one into the other). Default: `answer`. */
    provides?: z.ZodTypeAny;
    told?: (provided: any) => unknown;
}
/**
 * What a module may call, per service: a closed table, in code. A manifest opens nothing, an entry here
 * does, and whatever is not here is closed — `conversations.finder.bring`, every other operation of every
 * other service, and one this package has never heard of.
 */
export declare const SERVICE_OPS: {
    readonly 'agent.tasks': {
        readonly start: {
            readonly says: "Starts a new conversation with an agent, fed this brief.";
            readonly confirm: "person";
            readonly hostSays: readonly ["asker", "provider", "project", "place", "folder", "branch", "checkout"];
            readonly body: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                brief: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>;
                title: z.ZodEffects<z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, string, string>;
                step: z.ZodOptional<z.ZodObject<Omit<{
                    module: z.ZodString;
                    epic: z.ZodString;
                    id: z.ZodString;
                }, "module">, "strict", z.ZodTypeAny, {
                    id: string;
                    epic: string;
                }, {
                    id: string;
                    epic: string;
                }>>;
                /**
                 * 2.138.0. The space the work is in, at any depth (`[]` is Root): the caller's own place or a space under it. The
                 * host starts it in that space's worktree, held to the same guard every start is held to. `step` is its older
                 * spelling; a body names one of the two.
                 */
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                /** 2.126.0. A conversation that only reads (`PREPARE_SAYS`). Exactly `true`: anything else declines the call. */
                prepare: z.ZodOptional<z.ZodLiteral<true>>;
                /** 2.126.0. The caller's OWN draft it prepares: its id, and the epic when it is of an existing one's next steps. The host writes the module. Only with `prepare`, and not with `step`. */
                draft: z.ZodOptional<z.ZodObject<{
                    id: z.ZodString;
                    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                }, "strict", z.ZodTypeAny, {
                    id: string;
                    epic: string | null;
                }, {
                    id: string;
                    epic?: string | null | undefined;
                }>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                } | undefined;
            }, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                } | undefined;
            }, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                } | undefined;
            }, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                } | undefined;
            }, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                } | undefined;
            }, {
                title: string;
                brief: string;
                space?: string[] | undefined;
                step?: {
                    id: string;
                    epic: string;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>;
            readonly request: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                project: z.ZodString;
                brief: z.ZodString;
                place: z.ZodNullable<z.ZodObject<{
                    epic: z.ZodNullable<z.ZodString>;
                    parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
                    kehikko: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                }, "strip", z.ZodTypeAny, {
                    epic: string | null;
                    parts: string[];
                    kehikko: string | null;
                    space?: string[] | undefined;
                }, {
                    epic: string | null;
                    space?: string[] | undefined;
                    parts?: string[] | undefined;
                    kehikko?: string | null | undefined;
                }>>;
                title: z.ZodEffects<z.ZodString, string, string>;
                asker: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                    module: z.ZodString;
                    session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                }, "strip", z.ZodTypeAny, {
                    module: string;
                    session?: string | undefined;
                }, {
                    module: string;
                    session?: unknown;
                }>>>;
                step: z.ZodCatch<z.ZodOptional<z.ZodObject<{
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
                }>>>;
                space: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
                folder: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>>;
                branch: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
                prepare: z.ZodOptional<z.ZodLiteral<true>>;
                draft: z.ZodOptional<z.ZodObject<{
                    module: z.ZodString;
                    id: z.ZodString;
                    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                }, "strip", z.ZodTypeAny, {
                    id: string;
                    epic: string | null;
                    module: string;
                }, {
                    id: string;
                    module: string;
                    epic?: string | null | undefined;
                }>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    parts: string[];
                    kehikko: string | null;
                    space?: string[] | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: string[] | undefined;
                folder?: string | undefined;
                step?: {
                    id: string;
                    epic: string;
                    module: string;
                } | undefined;
                asker?: {
                    module: string;
                    session?: string | undefined;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                    module: string;
                } | undefined;
            }, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    space?: string[] | undefined;
                    parts?: string[] | undefined;
                    kehikko?: string | null | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: unknown;
                folder?: string | undefined;
                step?: unknown;
                asker?: unknown;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    module: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    parts: string[];
                    kehikko: string | null;
                    space?: string[] | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: string[] | undefined;
                folder?: string | undefined;
                step?: {
                    id: string;
                    epic: string;
                    module: string;
                } | undefined;
                asker?: {
                    module: string;
                    session?: string | undefined;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                    module: string;
                } | undefined;
            }, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    space?: string[] | undefined;
                    parts?: string[] | undefined;
                    kehikko?: string | null | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: unknown;
                folder?: string | undefined;
                step?: unknown;
                asker?: unknown;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    module: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    parts: string[];
                    kehikko: string | null;
                    space?: string[] | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: string[] | undefined;
                folder?: string | undefined;
                step?: {
                    id: string;
                    epic: string;
                    module: string;
                } | undefined;
                asker?: {
                    module: string;
                    session?: string | undefined;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                    module: string;
                } | undefined;
            }, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    space?: string[] | undefined;
                    parts?: string[] | undefined;
                    kehikko?: string | null | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: unknown;
                folder?: string | undefined;
                step?: unknown;
                asker?: unknown;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    module: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    parts: string[];
                    kehikko: string | null;
                    space?: string[] | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: string[] | undefined;
                folder?: string | undefined;
                step?: {
                    id: string;
                    epic: string;
                    module: string;
                } | undefined;
                asker?: {
                    module: string;
                    session?: string | undefined;
                } | undefined;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    epic: string | null;
                    module: string;
                } | undefined;
            }, {
                title: string;
                project: string;
                place: {
                    epic: string | null;
                    space?: string[] | undefined;
                    parts?: string[] | undefined;
                    kehikko?: string | null | undefined;
                } | null;
                brief: string;
                branch?: string | undefined;
                space?: unknown;
                folder?: string | undefined;
                step?: unknown;
                asker?: unknown;
                prepare?: true | undefined;
                draft?: {
                    id: string;
                    module: string;
                    epic?: string | null | undefined;
                } | undefined;
            }>;
            readonly answer: z.ZodObject<Pick<{
                outcome: z.ZodEnum<["started", "declined"]>;
                session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
                why: z.ZodDefault<z.ZodString>;
                pending: z.ZodDefault<z.ZodBoolean>;
            }, "why" | "outcome" | "pending">, "strip", z.ZodTypeAny, {
                why: string;
                outcome: "declined" | "started";
                pending: boolean;
            }, {
                outcome: "declined" | "started";
                why?: string | undefined;
                pending?: boolean | undefined;
            }>;
        };
        readonly stop: {
            readonly route: "stop";
            readonly says: "Stops a conversation this module started.";
            readonly confirm: "person";
            readonly hostSays: readonly ["asker", "provider", "project", "why"];
            readonly body: z.ZodEffects<z.ZodObject<{
                session: z.ZodOptional<z.ZodString>;
                forStep: z.ZodOptional<z.ZodObject<Omit<{
                    module: z.ZodString;
                    epic: z.ZodString;
                    id: z.ZodString;
                }, "module">, "strict", z.ZodTypeAny, {
                    id: string;
                    epic: string;
                }, {
                    id: string;
                    epic: string;
                }>>;
                /** 2.126.0. Or by the id of the caller's own draft it was started for: the draft was closed. */
                forDraft: z.ZodOptional<z.ZodString>;
                /** 2.138.0. Or by the space it was started in (the latest start there this module made). `forStep` is its older spelling. */
                forSpace: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                session?: string | undefined;
                forStep?: {
                    id: string;
                    epic: string;
                } | undefined;
                forDraft?: string | undefined;
                forSpace?: string[] | undefined;
            }, {
                session?: string | undefined;
                forStep?: {
                    id: string;
                    epic: string;
                } | undefined;
                forDraft?: string | undefined;
                forSpace?: string[] | undefined;
            }>, {
                session?: string | undefined;
                forStep?: {
                    id: string;
                    epic: string;
                } | undefined;
                forDraft?: string | undefined;
                forSpace?: string[] | undefined;
            }, {
                session?: string | undefined;
                forStep?: {
                    id: string;
                    epic: string;
                } | undefined;
                forDraft?: string | undefined;
                forSpace?: string[] | undefined;
            }>;
            readonly request: z.ZodObject<{
                project: z.ZodString;
                session: z.ZodString;
                why: z.ZodDefault<z.ZodString>;
            } & {
                asker: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                    module: z.ZodString;
                    session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                }, "strip", z.ZodTypeAny, {
                    module: string;
                    session?: string | undefined;
                }, {
                    module: string;
                    session?: unknown;
                }>>>;
            }, "strip", z.ZodTypeAny, {
                why: string;
                session: string;
                project: string;
                asker?: {
                    module: string;
                    session?: string | undefined;
                } | undefined;
            }, {
                session: string;
                project: string;
                why?: string | undefined;
                asker?: unknown;
            }>;
            readonly answer: z.ZodObject<{
                outcome: z.ZodEnum<["stopped", "cannot", "notYours"]>;
                why: z.ZodDefault<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                why: string;
                outcome: "stopped" | "cannot" | "notYours";
            }, {
                outcome: "stopped" | "cannot" | "notYours";
                why?: string | undefined;
            }>;
            readonly provides: z.ZodObject<{
                outcome: z.ZodEnum<["stopped", "gone", "cannot"]>;
                why: z.ZodDefault<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                why: string;
                outcome: "stopped" | "gone" | "cannot";
            }, {
                outcome: "stopped" | "gone" | "cannot";
                why?: string | undefined;
            }>;
            readonly told: typeof stopTold;
        };
    };
};
/**
 * 2.126.0. Whether a page's call is put to the person in the host's dialog. Every call is, but one: a stop `forDraft`
 * (the person closed the draft a conversation that only reads was preparing). It read and changed nothing, so stopping
 * it loses nothing the person kept, and a dialog to confirm closing what they just closed is clutter. The fresh press is
 * still required, and the host still holds it to its own record of starts (`stopTarget`). Pure.
 */
export declare function asksPerson(call: {
    service: string;
    op: string;
    body: Record<string, unknown>;
}): boolean;
/** The operation, when a module may call it; null for every other one. */
export declare function openOp(service: string, op: string): ServiceOp | null;
/** What a call of a closed operation is declined with. */
export declare const closedSaid: (service: string, op: string) => string;
/**
 * `services.call`'s params, from a module's page or server under `services:call`: the service, the
 * operation, and the operation's body. `token`: from a server only, the place token that came with the
 * request the call is for (the `kehikot-place` on its door's URL, any issuer's), which is who asks and
 * says the project; a question naming another project is declined.
 */
export declare const servicesCallParams: z.ZodObject<{
    service: z.ZodString;
    op: z.ZodString;
    body: z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodUnknown>, Record<string, unknown>, Record<string, unknown>>;
    token: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    body: Record<string, unknown>;
    service: string;
    op: string;
    token?: string | undefined;
}, {
    body: Record<string, unknown>;
    service: string;
    op: string;
    token?: string | undefined;
}>;
export type ServicesCallParams = z.infer<typeof servicesCallParams>;
/**
 * - `asked`: the host's dialog is open; whether it starts is the person's. This is the call's one answer:
 *   what they choose is not sent to the module.
 * - `answered`: the provider answered, in `answer` (the operation's own shape, whose outcome may be a no).
 * - `declined`: the host, or the provider, would not.
 * - `unavailable`: nothing here provides it, or what does gave no answer that could be used.
 */
export declare const SERVICE_CALL_OUTCOMES: readonly ["asked", "answered", "declined", "unavailable"];
export type ServiceCallOutcome = (typeof SERVICE_CALL_OUTCOMES)[number];
/** A call's answer. `why`, in words, whenever it is a no; `answer` only with `answered`. */
export declare const servicesCallResult: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["asked", "answered", "declined", "unavailable"]>;
    why: z.ZodDefault<z.ZodString>;
    answer: z.ZodDefault<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    answer: Record<string, unknown> | null;
    outcome: "declined" | "answered" | "unavailable" | "asked";
}, {
    outcome: "declined" | "answered" | "unavailable" | "asked";
    why?: string | undefined;
    answer?: Record<string, unknown> | null | undefined;
}>, {
    why: string;
    answer: Record<string, unknown> | null;
    outcome: "declined" | "answered" | "unavailable" | "asked";
}, {
    outcome: "declined" | "answered" | "unavailable" | "asked";
    why?: string | undefined;
    answer?: Record<string, unknown> | null | undefined;
}>, {
    why: string;
    answer: Record<string, unknown> | null;
    outcome: "declined" | "answered" | "unavailable" | "asked";
}, {
    outcome: "declined" | "answered" | "unavailable" | "asked";
    why?: string | undefined;
    answer?: Record<string, unknown> | null | undefined;
}>, {
    why: string;
    answer: Record<string, unknown> | null;
    outcome: "declined" | "answered" | "unavailable" | "asked";
}, {
    outcome: "declined" | "answered" | "unavailable" | "asked";
    why?: string | undefined;
    answer?: Record<string, unknown> | null | undefined;
}>;
export type ServicesCallResult = z.infer<typeof servicesCallResult>;
/** A call declined, in words. */
export declare const callDeclined: (why: string) => ServicesCallResult;
/** A call nothing here could answer, in words. */
export declare const callUnavailable: (why: string) => ServicesCallResult;
/** How the call reached the host. `pressed`: the person pressed in that page just now. `placed`: the host knows the conversation the token names, and its place. */
export type ServiceCallFrom = {
    kind: 'page';
    pressed: boolean;
} | {
    kind: 'server';
    placed: boolean;
};
export type ServiceCallRead = {
    ok: true;
    service: Service;
    op: string;
    spec: ServiceOp;
    body: Record<string, unknown>;
    next: 'ask' | 'relay';
} | {
    ok: false;
    result: ServicesCallResult;
};
/** The words a call is declined with before anything is asked or relayed. */
export declare const SERVICE_CALL_SAYS: {
    readonly malformed: "That is not a call Kehikot can read: it names a service, an operation and a body.";
    readonly tooLarge: `The body is larger than ${number} KB, so it was not sent.`;
    readonly noPress: "Nothing was done: this takes a press in the module’s page, just before.";
    readonly noPlace: "Nothing was done: a module’s server may call this only for a conversation whose place Kehikot knows.";
    readonly pageToken: "Nothing was done: a page calls for the person, and passes no conversation’s token.";
    readonly noStep: "Nothing was done: the plan this module publishes has no such step.";
    readonly none: "Nothing on this computer that is in use provides that.";
    readonly late: "It did not answer in time, so it is not known whether it was done.";
    readonly silent: "It did not answer.";
    readonly unreadable: "It answered with something that cannot be read, so it is not known whether it was done.";
    readonly oversized: "It answered with more than can be taken, so it is not known whether it was done.";
};
/**
 * A call as a host reads it, before anything else is done with it: the shape and the size, that the
 * operation is open, who it came from, that the body says nothing the host says, and that it fits. `next`:
 * put it to the person (`ask`), or relay it once the host's limits allow (`relay`). Pure; never throws.
 */
export declare function readServiceCall(raw: unknown, from: ServiceCallFrom): ServiceCallRead;
/**
 * 2.117.0. The step a call's body names, as the host takes it: one of the CALLING module's own plan, as it
 * publishes it now for the project the call is about (`plans`: that module's `epics` of `readPlans`; null when
 * it publishes none). `step` null: the body names none. Declined in words when the plan has no such step. Pure.
 */
export declare function stepOfCall(body: Record<string, unknown>, module: string, plans: Readonly<Record<string, Pick<Plan, 'steps'>>> | null | undefined): {
    ok: true;
    step: TaskStep | null;
} | {
    ok: false;
    result: ServicesCallResult;
};
/**
 * What the provider is sent: the caller's body, then what the host says over it, then who asked. A `step` in
 * the body (2.117.0) is sent as the asker's own, whatever it says. `takes`: what the provider's descriptor
 * says it takes; what it does not (`folder`, `branch`) is not sent to it (`taskTaken`), and with no `takes`
 * given nothing of the kind is. Null when the rest does not fit the operation, which is the host's own mistake.
 */
export declare function serviceRequest(call: {
    spec: ServiceOp;
    body: Record<string, unknown>;
}, host: Record<string, unknown>, asker: ServiceAsker, takes?: readonly string[]): Record<string, unknown> | null;
/**
 * A PROVIDER's answer as the caller is given it: read with what the provider answers (`provides`, else the
 * operation's own shape), turned by `told` where the two differ, and nothing beside it. Null when it is not one.
 */
export declare function serviceAnswer(spec: ServiceOp, answer: unknown): Record<string, unknown> | null;
/** An answer already in the shape the caller is given: the operation's, and nothing beside it. Null when it is not one. */
export declare function serviceGiven(spec: ServiceOp, answer: unknown): Record<string, unknown> | null;
/** 2.125.0. A provider's `stop` answer as the module is told it: `gone` (it forgot the run) is stopped, and a `cannot` always says why. */
export declare function stopTold(provided: AgentTaskStopResult): AgentTaskStopCallAnswer;
/** 2.125.0. A stop the host answers itself: the conversation is not one this module started. */
export declare const stopNotYours: () => ServicesCallResult;
/** 2.125.0. A stop the host answers itself: the provider in use says no `stop` route. */
export declare const stopCannotNoRoute: () => ServicesCallResult;
/** A conversation the host started for a module: its own record of starts (the host's `agent_starts`), as far as a stop reads it. */
export interface StartedRecord {
    /** The module that asked for it. A conversation a person started has no row at all. */
    module: string;
    session: string;
    /** The step it was started for, when it was. */
    step?: {
        epic: string;
        id: string;
    } | null;
    /** 2.126.0. The id of the draft it was started for, when it was. */
    draft?: string | null;
    /** 2.138.0. The space it was started in, when the host knows (`[]` is Root). */
    space?: readonly string[] | null;
}
/**
 * 2.125.0. WHICH conversation a module's `agent.tasks.stop` is for, and whether it may: only one this module
 * started, as the HOST's record of starts says (`starts`), never another module's and never one a person
 * started (it has no row). By `session`, by `forStep` (the latest start for that step) or (2.126.0) by `forDraft` (the
 * latest start for that draft of this module's). Anything else is
 * `notYours`, said in words; nothing is relayed. `module` is the one that asks as the host knows it. Pure.
 */
export declare function stopTarget(body: Record<string, unknown>, module: string, starts: readonly StartedRecord[]): {
    ok: true;
    session: string;
} | {
    ok: false;
    result: ServicesCallResult;
};
/** `services.call`'s answer read by the module that asked: never throws, and an answer that does not fit the operation is `unavailable`. */
export declare function serviceCalled(service: string, op: string, data: unknown): ServicesCallResult;
/** Who a relayed request says asked, or null: the host itself did. Data to record, never a reason to allow anything: the host's pass (`vouchHost`) is that. */
export declare function askerIn(body: unknown): ServiceAsker | null;
/**
 * Why a provider refuses a request it got for this operation, or null: the operation is not open to modules
 * and the request says a module asked (an `asker` of any kind). A host that keeps the table never sends one.
 */
export declare function refuseRelayed(service: string, op: string, body: unknown): string | null;
