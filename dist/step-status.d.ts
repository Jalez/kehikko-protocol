import { z } from './zod.js';
import { type PlanAside, type PlanGate, type PlanMark, type PlanStep } from './plan.js';
/**
 * 2.119.0. Whose turn a step is, READ, never stored (`steps.status`). A host works it out on every ask from
 * what is live — the conversations started for the step and what their agent modules say of them now, the
 * step's refs as the host's tracker reading has them, its gates and `after` — and from the person's own acts,
 * saved the moment they happen (`marked`, `aside` on the plan's step). Nothing derived is kept anywhere, so
 * nothing can stick. The rule is one pure function (`turnOf`), and the plan-wide reading another
 * (`stepsStatusOf`), so two hosts say the same of the same facts. Design notes: docs/plans.md.
 */
/** Whose turn a step is, each with what it means. */
export declare const STEP_TURNS: {
    readonly you: "The person’s move: a conversation waits for them, failed to start, or finished its turn; or a decision holding it is theirs.";
    readonly agent: "A conversation is working on it, or starting to; or a decision holding it is an agent’s, by its owner.";
    readonly blocked: "A gate is open, or a step it comes after is not done.";
    readonly done: "The person marked it done, or every ref that delivers it is merged or closed.";
    readonly idle: "Nobody is on it, and nothing holds it.";
    readonly aside: "The person set it aside: nobody’s turn, for now.";
};
export type StepTurn = keyof typeof STEP_TURNS;
export declare const STEP_TURN_NAMES: StepTurn[];
/**
 * What one conversation started for a step is doing now, as its agent module says when the host asks (the
 * live facts, `sessionFactsSchema`) and as the host's own record of the start says. `unknown` when the module
 * did not say in time, or at all: never read as idle, and never as anything that makes a step done.
 */
export declare const STEP_RUN_STATES: {
    readonly starting: "Its start was accepted, and it has not said it runs yet.";
    readonly working: "A turn runs.";
    readonly waits: "It waits for the person: for leave, an answer or a decision (`waits`).";
    readonly finished: "It runs and its turn ended.";
    readonly asleep: "Its program does not run now.";
    readonly failed: "Its start failed.";
    readonly unknown: "Its agent module did not say in time, or at all.";
};
export type StepRunState = keyof typeof STEP_RUN_STATES;
export declare const STEP_RUN_STATE_NAMES: StepRunState[];
/** What the host's tracker reading says of one of a step's refs. `unknown`: it has not read it, or cannot. */
export declare const STEP_REF_STATES: readonly ["open", "merged", "closed", "unknown"];
export type StepRefState = (typeof STEP_REF_STATES)[number];
/**
 * One conversation started for a step. `agent`: the agent module, and its name as the person reads it.
 * `session`: the conversation's own id, null while it has not said one. `waits`: what it waits for, with
 * `waits`. `at`: when it was started. `folder` and `branch`: where it works, when the host knows.
 */
export declare const stepRunSchema: z.ZodObject<{
    agent: z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
    }, {
        module: string;
        name?: unknown;
    }>;
    session: z.ZodNullable<z.ZodString>;
    state: z.ZodCatch<z.ZodEnum<["unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished", ...("unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished")[]]>>;
    waits: z.ZodCatch<z.ZodOptional<z.ZodEnum<["permission", "answer", "decision"]>>>;
    at: z.ZodString;
    folder: z.ZodCatch<z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>>;
    branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    session: string | null;
    state: "unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished";
    agent: {
        name: string;
        module: string;
    };
    branch?: string | undefined;
    folder?: string | undefined;
    waits?: "decision" | "permission" | "answer" | undefined;
}, {
    at: string;
    session: string | null;
    agent: {
        module: string;
        name?: unknown;
    };
    branch?: unknown;
    folder?: unknown;
    state?: unknown;
    waits?: unknown;
}>;
export type StepRun = z.infer<typeof stepRunSchema>;
/** One ref that delivers a step, and what the host's tracker reading says of it. */
export declare const stepRefSchema: z.ZodObject<{
    ref: z.ZodString;
    state: z.ZodCatch<z.ZodEnum<["open", "merged", "closed", "unknown"]>>;
}, "strip", z.ZodTypeAny, {
    ref: string;
    state: "unknown" | "merged" | "closed" | "open";
}, {
    ref: string;
    state?: unknown;
}>;
export type StepRef = z.infer<typeof stepRefSchema>;
/**
 * 2.140.0. An open decision gate (`kind: 'decision'`) that decides a step's turn: the gate's `id` (the same gate on
 * every step it holds, so a reader draws one decision once), its title, and its owner in the plan's words.
 */
export declare const stepDecisionSchema: z.ZodObject<{
    gate: z.ZodString;
    title: z.ZodString;
    owner: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    title: string;
    gate: string;
    owner?: string | undefined;
}, {
    title: string;
    gate: string;
    owner?: unknown;
}>;
export type StepDecision = z.infer<typeof stepDecisionSchema>;
/**
 * One step's status: whose `turn`, `why` in words (one or two sentences a person reads), the `runs` started for
 * it (the newest first, at most `LIMITS.STEP_RUNS`), and its delivering `refs` as the tracker reading has them.
 * Keyed as `steps.list` keys a step: `(module, id)`.
 */
export declare const stepStatusSchema: z.ZodObject<{
    module: z.ZodString;
    id: z.ZodString;
    turn: z.ZodEnum<["done" | "aside" | "you" | "idle" | "agent" | "blocked", ...("done" | "aside" | "you" | "idle" | "agent" | "blocked")[]]>;
    why: z.ZodCatch<z.ZodString>;
    runs: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        session: string | null;
        state: "unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished";
        agent: {
            name: string;
            module: string;
        };
        branch?: string | undefined;
        folder?: string | undefined;
        waits?: "decision" | "permission" | "answer" | undefined;
    }[], unknown>;
    refs: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        ref: string;
        state: "unknown" | "merged" | "closed" | "open";
    }[], unknown>;
    /** 2.140.0. The open decision its turn is, when a decision decided it. Absent from an older host. */
    decision: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        gate: z.ZodString;
        title: z.ZodString;
        owner: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        title: string;
        gate: string;
        owner?: string | undefined;
    }, {
        title: string;
        gate: string;
        owner?: unknown;
    }>>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    why: string;
    refs: {
        ref: string;
        state: "unknown" | "merged" | "closed" | "open";
    }[];
    module: string;
    turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked";
    runs: {
        at: string;
        session: string | null;
        state: "unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished";
        agent: {
            name: string;
            module: string;
        };
        branch?: string | undefined;
        folder?: string | undefined;
        waits?: "decision" | "permission" | "answer" | undefined;
    }[];
    decision?: {
        title: string;
        gate: string;
        owner?: string | undefined;
    } | undefined;
}, {
    id: string;
    module: string;
    turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked";
    why?: unknown;
    refs?: unknown;
    decision?: unknown;
    runs?: unknown;
}>;
export type StepStatus = z.infer<typeof stepStatusSchema>;
/**
 * `steps.status`'s answer: a status for every step `steps.list` answers for the epic, in its order. Read one
 * step at a time: a step a reader cannot read (a turn a later version added) is left out, never the answer.
 * An epic with no published steps is `{ steps: [] }`.
 */
export declare const stepsStatusResult: z.ZodObject<{
    steps: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        id: string;
        why: string;
        refs: {
            ref: string;
            state: "unknown" | "merged" | "closed" | "open";
        }[];
        module: string;
        turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked";
        runs: {
            at: string;
            session: string | null;
            state: "unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished";
            agent: {
                name: string;
                module: string;
            };
            branch?: string | undefined;
            folder?: string | undefined;
            waits?: "decision" | "permission" | "answer" | undefined;
        }[];
        decision?: {
            title: string;
            gate: string;
            owner?: string | undefined;
        } | undefined;
    }[], unknown>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    steps: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        id: string;
        why: string;
        refs: {
            ref: string;
            state: "unknown" | "merged" | "closed" | "open";
        }[];
        module: string;
        turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked";
        runs: {
            at: string;
            session: string | null;
            state: "unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished";
            agent: {
                name: string;
                module: string;
            };
            branch?: string | undefined;
            folder?: string | undefined;
            waits?: "decision" | "permission" | "answer" | undefined;
        }[];
        decision?: {
            title: string;
            gate: string;
            owner?: string | undefined;
        } | undefined;
    }[], unknown>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    steps: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        id: string;
        why: string;
        refs: {
            ref: string;
            state: "unknown" | "merged" | "closed" | "open";
        }[];
        module: string;
        turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked";
        runs: {
            at: string;
            session: string | null;
            state: "unknown" | "asleep" | "working" | "failed" | "waits" | "starting" | "finished";
            agent: {
                name: string;
                module: string;
            };
            branch?: string | undefined;
            folder?: string | undefined;
            waits?: "decision" | "permission" | "answer" | undefined;
        }[];
        decision?: {
            title: string;
            gate: string;
            owner?: string | undefined;
        } | undefined;
    }[], unknown>;
}, z.ZodTypeAny, "passthrough">>;
export type StepsStatusResult = z.infer<typeof stepsStatusResult>;
/** What `turnOf` reads for one step. */
export interface TurnInput {
    /** The person's done mark (`PlanStep.marked`). */
    marked?: PlanMark | null;
    /** Set aside by the person (`PlanStep.aside`). */
    aside?: PlanAside | null;
    /** The refs that deliver it, as the tracker reading has them. */
    refs: readonly Pick<StepRef, 'ref' | 'state'>[];
    /** The conversations started for it. */
    runs: readonly (Pick<StepRun, 'state' | 'at'> & {
        agent?: {
            name?: string;
            module?: string;
        };
        session?: string | null;
        waits?: StepRun['waits'];
    })[];
    /** What holds it, in words: each open gate's title and each step it comes after that is not done. */
    holds: readonly string[];
    /** 2.140.0. The open decision gates among what holds it, in order. A decision is somebody's move, never only a wait. */
    decisions?: readonly StepDecision[];
}
/** A ref the tracker says is through: merged, or closed. */
export declare const refSettled: (state: StepRefState) => boolean;
/**
 * 2.140.0. The agent a decision's owner names, by the name to say, or null: the owner is one of the step's
 * conversations (its session id) or their agent module (its id or its name), or a module id (`a.b`). Anything
 * else — no owner, or a person or a role in words — is the person's. Compared without case. Pure.
 */
export declare function decisionAgent(owner: string | undefined, runs: TurnInput['runs']): string | null;
/**
 * THE RULE: whose turn one step is, and why in words. The first that holds:
 *
 * 1. the person marked it done, or every ref that delivers it (one at least) is merged or closed → `done`;
 * 2. it is set aside → `aside`, unless a conversation is working on it;
 * 3. a conversation waits for the person, or the newest start failed → `you`;
 * 4. a conversation is working, or starting → `agent`;
 * 5. a decision gate is open → `agent` when its owner names an agent (`decisionAgent`), else `you`, with `decision`;
 * 6. a gate is open, or a step it comes after is not done → `blocked`;
 * 7. a conversation finished its turn → `you`;
 * 8. otherwise → `idle`.
 *
 * Ticking every *Done when* completes nothing: it is not read here. A conversation that is `asleep` or
 * `unknown` counts for nothing, so facts that are missing never make a step done, nor anybody's turn. Pure.
 */
export declare function turnOf(input: TurnInput): {
    turn: StepTurn;
    why: string;
    decision?: StepDecision;
};
/** What `stepsStatusOf` asks of the host's live facts. Both are answered from what the host already holds. */
export interface StepsStatusFacts {
    /** What the tracker reading says of a ref. A ref it has not read is `unknown`. */
    refState(ref: string): StepRefState;
    /** The conversations started for a step, any order: the newest `LIMITS.STEP_RUNS` are kept. */
    runsOf(module: string, id: string): readonly StepRun[];
}
/** A step as `steps.list` hands it over: enough of one for this reading. */
export type StatusStep = Pick<PlanStep, 'id' | 'title' | 'refs' | 'under' | 'after' | 'gates'> & Partial<Pick<PlanStep, 'marked' | 'aside'>> & {
    module: string;
};
/** A step that is done by rule 1, before any conversation is looked at. What `after` waits for. */
export declare function stepIsDone(step: Pick<StatusStep, 'marked' | 'refs'>, refState: (ref: string) => StepRefState): boolean;
/** A gate that still holds: not marked done, and for a `ref` gate, its row not merged or closed. */
export declare function gateOpen(gate: Pick<PlanGate, 'done' | 'kind' | 'ref'>, refState: (ref: string) => StepRefState): boolean;
/**
 * Every step's status for one epic, in the order given (`steps.list`'s): the rule (`turnOf`) for each, with what
 * holds it worked out across the plan. A gate on a step, and an `after` on it, hold the steps `under` it too;
 * `after` names a step of the same module's plan, and holds while that step is not done by rule 1. Pure and
 * bounded; a loop of `under` is cut.
 */
export declare function stepsStatusOf(steps: readonly StatusStep[], facts: StepsStatusFacts): StepStatus[];
/**
 * A run's state out of what its agent module said of it (`sessionFactsSchema`) and what the host's record of
 * the start says. `outcome`: the record's (`starting`, `failed`, or anything once it started). `facts`: what the
 * module answered, null when it did not answer in time or at all — `unknown`, never `asleep` or `finished`.
 */
export declare function runStateOf(outcome: string, facts: {
    running?: boolean;
    working?: boolean;
    waits?: unknown;
} | null | undefined): StepRunState;
