import { z } from './zod.js';
import { type FolderDocument } from './holdings.js';
/**
 * An epic's plan (2.21.0): its steps, the phases they fall in, what each waits for and the gates that
 * hold it, as ANY module publishes them. `steps.json` in the module's own folder,
 * `{ version, module, epics: { <epic>: Plan } }`, the way `parts.json` publishes what a module holds
 * for parts. A host takes the union of every publisher and answers `steps.list` from it, each step
 * saying which module provides it. No module is named here. Shapes and pure readers only; the file
 * is opened behind `/serve` (`writePlan`, `readPlans`). Design notes: docs/plans.md.
 */
/** The file, in a module's own folder: `moduleFile(projectPath, moduleId, PLAN_FILE)` is `.kehikot/<module>/steps.json`. */
export declare const PLAN_FILE = "steps";
/** The format's number, written as `version`. A reader opens a later one and reads what it knows. */
export declare const PLAN_VERSION = 1;
/**
 * The id of a step, a phase or a gate within one plan: `PART_ID`'s class (lowercase letters, digits
 * and dashes, at most 80), so a step that is one part's step can use the part's id. Unique within its
 * own list of one plan; two modules' plans may use the same id, and a reader keys by `(module, id)`.
 */
export declare const PLAN_ID: RegExp;
/**
 * What kind of thing holds a step that is not another step, each with what it means.
 * `ref` is a tracker ref that is not one of this epic's steps — an issue here that is no step's, or a
 * ref another epic owns (`epic` says which); it is done when its row closes, or when marked done.
 */
export declare const PLAN_GATE_KINDS: {
    readonly decision: "Somebody has to decide.";
    readonly access: "Somebody outside the team has to grant something.";
    readonly work: "Work nobody has filed an issue for yet.";
    readonly ref: "An issue or change that is not one of these steps — here, or in another epic.";
};
export type PlanGateKind = keyof typeof PLAN_GATE_KINDS;
export declare const PLAN_GATE_KIND_NAMES: PlanGateKind[];
/** One phase: a labelled section of the plan, in order, left to right. */
export declare const planPhaseSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    title: string;
}, {
    id: string;
    title: string;
}>;
export type PlanPhase = z.infer<typeof planPhaseSchema>;
/**
 * One gate: what stands in a step's way that is not another step. Listed on every step it holds,
 * under the same `id` each time — the same gate — so a reader drawing gates once keys them by id.
 * A gate on a step that others are `under` holds those too.
 */
export declare const planGateSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    /** 2.212.0. Short context for the gate title. Invalid context never removes a gate. */
    note: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    kind: z.ZodEnum<["ref" | "decision" | "access" | "work", ...("ref" | "decision" | "access" | "work")[]]>;
    /** The tracker ref it is, for `ref`; for another kind, the ref that tracks it, when one does. */
    ref: z.ZodOptional<z.ZodString>;
    /** For a `ref` another epic owns: that epic's slug. */
    epic: z.ZodOptional<z.ZodString>;
    /** Who acts on it: a person or a role, in their words. */
    owner: z.ZodOptional<z.ZodString>;
    /** Refs that must land before it can be done ("the legal decision waits on !44"). */
    waitsOn: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** Marked done by somebody. A `ref` gate is also done when its row closes, whatever this says. */
    done: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    id: string;
    title: string;
    kind: "ref" | "decision" | "access" | "work";
    waitsOn: string[];
    done: boolean;
    epic?: string | undefined;
    ref?: string | undefined;
    note?: string | undefined;
    owner?: string | undefined;
}, {
    id: string;
    title: string;
    kind: "ref" | "decision" | "access" | "work";
    epic?: string | undefined;
    ref?: string | undefined;
    note?: unknown;
    owner?: string | undefined;
    waitsOn?: string[] | undefined;
    done?: boolean | undefined;
}>;
export type PlanGate = z.infer<typeof planGateSchema>;
/**
 * 2.116.0. One outcome a step is done by: one sentence, and whether somebody ticked it. Ticking is the
 * person's, or an agent's for them. It completes nothing: a step with every outcome ticked is a step with
 * every outcome ticked, and what that means for the step is worked out where it is read.
 */
export declare const planDoneSchema: z.ZodObject<{
    id: z.ZodString;
    text: z.ZodEffects<z.ZodString, string, string>;
    done: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    id: string;
    done: boolean;
    text: string;
}, {
    id: string;
    text: string;
    done?: boolean | undefined;
}>;
export type PlanDone = z.infer<typeof planDoneSchema>;
/** 2.119.0. The person's done mark on a step: when, and the line they said with it, if any. */
export declare const planMarkSchema: z.ZodObject<{
    at: z.ZodString;
    says: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    says?: string | undefined;
}, {
    at: string;
    says?: string | undefined;
}>;
export type PlanMark = z.infer<typeof planMarkSchema>;
/** 2.119.0. A step set aside by the person: since when. */
export declare const planAsideSchema: z.ZodObject<{
    at: z.ZodString;
}, "strip", z.ZodTypeAny, {
    at: string;
}, {
    at: string;
}>;
export type PlanAside = z.infer<typeof planAsideSchema>;
/**
 * One step: something that has to become true. `refs` deliver it (its issue and the changes that do
 * it); `related` are named beside it without delivering it (prior art, context). `under` is the step
 * it is a prerequisite of, absent for the plan's goal; `after` the steps that must be done before it
 * can start. Both name ids of this plan's steps; neither may make a step wait on itself.
 */
export declare const planStepSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    /** The prose under the title. */
    body: z.ZodDefault<z.ZodString>;
    /** The refs that deliver this step. The first tracked one is its issue unless `issue` says. */
    refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** The ref that IS this step's issue, when the publisher says which. Also in `refs`. */
    issue: z.ZodOptional<z.ZodString>;
    /** Refs named beside the step that do not deliver it: prior art, related work. */
    related: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** The part of the epic this step belongs to (`context.parts` id). Absent: the epic as a whole. */
    part: z.ZodOptional<z.ZodString>;
    /** The step this one is a prerequisite of. Absent: directly under the plan's goal. */
    under: z.ZodOptional<z.ZodString>;
    /** The steps that must be done before this one can start. An `after` on a step holds those under it too. */
    after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** The phase this step is in. Absent: the phase of the nearest step above it that names one (`phaseOf`). */
    phase: z.ZodOptional<z.ZodString>;
    /** What holds it that is not a step. */
    gates: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        /** 2.212.0. Short context for the gate title. Invalid context never removes a gate. */
        note: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        kind: z.ZodEnum<["ref" | "decision" | "access" | "work", ...("ref" | "decision" | "access" | "work")[]]>;
        /** The tracker ref it is, for `ref`; for another kind, the ref that tracks it, when one does. */
        ref: z.ZodOptional<z.ZodString>;
        /** For a `ref` another epic owns: that epic's slug. */
        epic: z.ZodOptional<z.ZodString>;
        /** Who acts on it: a person or a role, in their words. */
        owner: z.ZodOptional<z.ZodString>;
        /** Refs that must land before it can be done ("the legal decision waits on !44"). */
        waitsOn: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** Marked done by somebody. A `ref` gate is also done when its row closes, whatever this says. */
        done: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        waitsOn: string[];
        done: boolean;
        epic?: string | undefined;
        ref?: string | undefined;
        note?: string | undefined;
        owner?: string | undefined;
    }, {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        epic?: string | undefined;
        ref?: string | undefined;
        note?: unknown;
        owner?: string | undefined;
        waitsOn?: string[] | undefined;
        done?: boolean | undefined;
    }>, "many">>;
    /** 2.116.0. The outcomes that say what it is for. Absent: the publisher keeps no such list. */
    doneWhen: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodEffects<z.ZodString, string, string>;
        done: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        done: boolean;
        text: string;
    }, {
        id: string;
        text: string;
        done?: boolean | undefined;
    }>, "many">, {
        id: string;
        done: boolean;
        text: string;
    }[], {
        id: string;
        text: string;
        done?: boolean | undefined;
    }[]>>;
    /**
     * 2.119.0. The person's done mark: they said the step is done, when, and in a line why ("merged in !81", "not needed
     * after all"). It wins over everything `steps.status` reads: the tracker informs, never gates. Absent: not marked. It is
     * stored because it is the person's act, not a copy of anything; a publisher writes it on their press and takes it off on
     * their Reopen.
     */
    marked: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
        says: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        says?: string | undefined;
    }, {
        at: string;
        says?: string | undefined;
    }>>;
    /**
     * 2.119.0. Set aside: nobody's turn, for now ("Set aside" / "Resume"). Stored, because it is a statement about the person's
     * attention, not a copy of anything. `steps.status` reads it: a conversation working beats it, and it beats blocked.
     */
    aside: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        at: string;
    }, {
        at: string;
    }>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    refs: string[];
    title: string;
    body: string;
    related: string[];
    after: string[];
    gates: {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        waitsOn: string[];
        done: boolean;
        epic?: string | undefined;
        ref?: string | undefined;
        note?: string | undefined;
        owner?: string | undefined;
    }[];
    part?: string | undefined;
    issue?: string | undefined;
    under?: string | undefined;
    phase?: string | undefined;
    doneWhen?: {
        id: string;
        done: boolean;
        text: string;
    }[] | undefined;
    marked?: {
        at: string;
        says?: string | undefined;
    } | undefined;
    aside?: {
        at: string;
    } | undefined;
}, {
    id: string;
    title: string;
    refs?: string[] | undefined;
    part?: string | undefined;
    body?: string | undefined;
    issue?: string | undefined;
    related?: string[] | undefined;
    under?: string | undefined;
    after?: string[] | undefined;
    phase?: string | undefined;
    gates?: {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        epic?: string | undefined;
        ref?: string | undefined;
        note?: unknown;
        owner?: string | undefined;
        waitsOn?: string[] | undefined;
        done?: boolean | undefined;
    }[] | undefined;
    doneWhen?: {
        id: string;
        text: string;
        done?: boolean | undefined;
    }[] | undefined;
    marked?: {
        at: string;
        says?: string | undefined;
    } | undefined;
    aside?: {
        at: string;
    } | undefined;
}>;
export type PlanStep = z.infer<typeof planStepSchema>;
export type PlanStepInput = z.input<typeof planStepSchema>;
/**
 * One module's plan for one epic: the phases in order and the steps in order. `goal` is what the
 * whole of it makes true, `measure` how anybody will know; both optional. A writer is held to this
 * (`writePlan`); a reader uses `planIn`, which drops what it cannot read instead of the whole plan.
 */
export declare const planSchema: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    goal: z.ZodOptional<z.ZodString>;
    measure: z.ZodOptional<z.ZodString>;
    phases: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        title: string;
    }, {
        id: string;
        title: string;
    }>, "many">>;
    steps: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        /** The prose under the title. */
        body: z.ZodDefault<z.ZodString>;
        /** The refs that deliver this step. The first tracked one is its issue unless `issue` says. */
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The ref that IS this step's issue, when the publisher says which. Also in `refs`. */
        issue: z.ZodOptional<z.ZodString>;
        /** Refs named beside the step that do not deliver it: prior art, related work. */
        related: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The part of the epic this step belongs to (`context.parts` id). Absent: the epic as a whole. */
        part: z.ZodOptional<z.ZodString>;
        /** The step this one is a prerequisite of. Absent: directly under the plan's goal. */
        under: z.ZodOptional<z.ZodString>;
        /** The steps that must be done before this one can start. An `after` on a step holds those under it too. */
        after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The phase this step is in. Absent: the phase of the nearest step above it that names one (`phaseOf`). */
        phase: z.ZodOptional<z.ZodString>;
        /** What holds it that is not a step. */
        gates: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            /** 2.212.0. Short context for the gate title. Invalid context never removes a gate. */
            note: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            kind: z.ZodEnum<["ref" | "decision" | "access" | "work", ...("ref" | "decision" | "access" | "work")[]]>;
            /** The tracker ref it is, for `ref`; for another kind, the ref that tracks it, when one does. */
            ref: z.ZodOptional<z.ZodString>;
            /** For a `ref` another epic owns: that epic's slug. */
            epic: z.ZodOptional<z.ZodString>;
            /** Who acts on it: a person or a role, in their words. */
            owner: z.ZodOptional<z.ZodString>;
            /** Refs that must land before it can be done ("the legal decision waits on !44"). */
            waitsOn: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            /** Marked done by somebody. A `ref` gate is also done when its row closes, whatever this says. */
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }>, "many">>;
        /** 2.116.0. The outcomes that say what it is for. Absent: the publisher keeps no such list. */
        doneWhen: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodEffects<z.ZodString, string, string>;
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            done: boolean;
            text: string;
        }, {
            id: string;
            text: string;
            done?: boolean | undefined;
        }>, "many">, {
            id: string;
            done: boolean;
            text: string;
        }[], {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[]>>;
        /**
         * 2.119.0. The person's done mark: they said the step is done, when, and in a line why ("merged in !81", "not needed
         * after all"). It wins over everything `steps.status` reads: the tracker informs, never gates. Absent: not marked. It is
         * stored because it is the person's act, not a copy of anything; a publisher writes it on their press and takes it off on
         * their Reopen.
         */
        marked: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            says: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strip", z.ZodTypeAny, {
            at: string;
            says?: string | undefined;
        }, {
            at: string;
            says?: string | undefined;
        }>>;
        /**
         * 2.119.0. Set aside: nobody's turn, for now ("Set aside" / "Resume"). Stored, because it is a statement about the person's
         * attention, not a copy of anything. `steps.status` reads it: a conversation working beats it, and it beats blocked.
         */
        aside: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            at: string;
        }, {
            at: string;
        }>>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        refs: string[];
        title: string;
        body: string;
        related: string[];
        after: string[];
        gates: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }[];
        part?: string | undefined;
        issue?: string | undefined;
        under?: string | undefined;
        phase?: string | undefined;
        doneWhen?: {
            id: string;
            done: boolean;
            text: string;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }, {
        id: string;
        title: string;
        refs?: string[] | undefined;
        part?: string | undefined;
        body?: string | undefined;
        issue?: string | undefined;
        related?: string[] | undefined;
        under?: string | undefined;
        after?: string[] | undefined;
        phase?: string | undefined;
        gates?: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }[] | undefined;
        doneWhen?: {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    steps: {
        id: string;
        refs: string[];
        title: string;
        body: string;
        related: string[];
        after: string[];
        gates: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }[];
        part?: string | undefined;
        issue?: string | undefined;
        under?: string | undefined;
        phase?: string | undefined;
        doneWhen?: {
            id: string;
            done: boolean;
            text: string;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }[];
    phases: {
        id: string;
        title: string;
    }[];
    goal?: string | undefined;
    measure?: string | undefined;
}, {
    steps?: {
        id: string;
        title: string;
        refs?: string[] | undefined;
        part?: string | undefined;
        body?: string | undefined;
        issue?: string | undefined;
        related?: string[] | undefined;
        under?: string | undefined;
        after?: string[] | undefined;
        phase?: string | undefined;
        gates?: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }[] | undefined;
        doneWhen?: {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }[] | undefined;
    goal?: string | undefined;
    measure?: string | undefined;
    phases?: {
        id: string;
        title: string;
    }[] | undefined;
}>, {
    steps: {
        id: string;
        refs: string[];
        title: string;
        body: string;
        related: string[];
        after: string[];
        gates: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }[];
        part?: string | undefined;
        issue?: string | undefined;
        under?: string | undefined;
        phase?: string | undefined;
        doneWhen?: {
            id: string;
            done: boolean;
            text: string;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }[];
    phases: {
        id: string;
        title: string;
    }[];
    goal?: string | undefined;
    measure?: string | undefined;
}, {
    steps?: {
        id: string;
        title: string;
        refs?: string[] | undefined;
        part?: string | undefined;
        body?: string | undefined;
        issue?: string | undefined;
        related?: string[] | undefined;
        under?: string | undefined;
        after?: string[] | undefined;
        phase?: string | undefined;
        gates?: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }[] | undefined;
        doneWhen?: {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }[] | undefined;
    goal?: string | undefined;
    measure?: string | undefined;
    phases?: {
        id: string;
        title: string;
    }[] | undefined;
}>, {
    steps: {
        id: string;
        refs: string[];
        title: string;
        body: string;
        related: string[];
        after: string[];
        gates: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }[];
        part?: string | undefined;
        issue?: string | undefined;
        under?: string | undefined;
        phase?: string | undefined;
        doneWhen?: {
            id: string;
            done: boolean;
            text: string;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }[];
    phases: {
        id: string;
        title: string;
    }[];
    goal?: string | undefined;
    measure?: string | undefined;
}, {
    steps?: {
        id: string;
        title: string;
        refs?: string[] | undefined;
        part?: string | undefined;
        body?: string | undefined;
        issue?: string | undefined;
        related?: string[] | undefined;
        under?: string | undefined;
        after?: string[] | undefined;
        phase?: string | undefined;
        gates?: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }[] | undefined;
        doneWhen?: {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }[] | undefined;
    goal?: string | undefined;
    measure?: string | undefined;
    phases?: {
        id: string;
        title: string;
    }[] | undefined;
}>;
export type Plan = z.infer<typeof planSchema>;
export type PlanInput = z.input<typeof planSchema>;
/**
 * A plan out of anything, or null for a non-object; never throws. Read part by part, so one bad step,
 * phase, gate or outcome costs that entry: a step with no usable id or title is left out, an id met twice is
 * the first, and an `under`, `after` or `phase` that names nothing in this plan — or the step itself —
 * is dropped. Bounded as `planSchema` is.
 */
export declare function planIn(raw: unknown): Plan | null;
/**
 * Every epic's plan out of one module's parsed `steps.json`, or `{}`: never throws. An epic key that
 * is not an `EPIC_SLUG` is left out; an epic whose plan is present, even with no steps, is kept —
 * the module has said this epic has none. At most `LIMITS.HOLDINGS_EPICS` epics are read.
 */
export declare function plansIn(document: unknown): Record<string, Plan>;
/** One module's `steps.json`, as `readPlans` found it. */
export interface PublishedPlans {
    /** The folder under `.kehikot/` it is in. */
    folder: string;
    /**
     * The module the file says wrote it, when that module's folder IS this folder (`moduleFolder`); null
     * when the file names none or another. A host maps the folder to a registered module when null.
     */
    module: string | null;
    /** Every epic it has a plan for, by slug. An epic present with no steps: the module says it has none. Read with `own()`. */
    epics: Record<string, Plan>;
}
/**
 * 2.156.0. Every module's published plans, from each module folder's parsed `steps.json`, in `flatFolders` order:
 * `readPlans` over documents the caller already has. A document that is not a JSON object is skipped; one that holds
 * no epic is still listed: it has published. Pure; never throws.
 */
export declare function plansOfFolders(found: readonly FolderDocument[]): PublishedPlans[];
/**
 * The phase a step is in: the one it names, else the phase of the nearest step above it (`under`)
 * that names one; undefined when none does. Guards against a loop of `under`.
 */
export declare function phaseOf(plan: Pick<Plan, 'steps'>, stepId: string): string | undefined;
/** A step as `steps.list` hands it over: the plan's step, and the module that provides it. */
export declare const providedStepSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    /** The prose under the title. */
    body: z.ZodDefault<z.ZodString>;
    /** The refs that deliver this step. The first tracked one is its issue unless `issue` says. */
    refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** The ref that IS this step's issue, when the publisher says which. Also in `refs`. */
    issue: z.ZodOptional<z.ZodString>;
    /** Refs named beside the step that do not deliver it: prior art, related work. */
    related: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** The part of the epic this step belongs to (`context.parts` id). Absent: the epic as a whole. */
    part: z.ZodOptional<z.ZodString>;
    /** The step this one is a prerequisite of. Absent: directly under the plan's goal. */
    under: z.ZodOptional<z.ZodString>;
    /** The steps that must be done before this one can start. An `after` on a step holds those under it too. */
    after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /** The phase this step is in. Absent: the phase of the nearest step above it that names one (`phaseOf`). */
    phase: z.ZodOptional<z.ZodString>;
    /** What holds it that is not a step. */
    gates: z.ZodDefault<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        /** 2.212.0. Short context for the gate title. Invalid context never removes a gate. */
        note: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        kind: z.ZodEnum<["ref" | "decision" | "access" | "work", ...("ref" | "decision" | "access" | "work")[]]>;
        /** The tracker ref it is, for `ref`; for another kind, the ref that tracks it, when one does. */
        ref: z.ZodOptional<z.ZodString>;
        /** For a `ref` another epic owns: that epic's slug. */
        epic: z.ZodOptional<z.ZodString>;
        /** Who acts on it: a person or a role, in their words. */
        owner: z.ZodOptional<z.ZodString>;
        /** Refs that must land before it can be done ("the legal decision waits on !44"). */
        waitsOn: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** Marked done by somebody. A `ref` gate is also done when its row closes, whatever this says. */
        done: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        waitsOn: string[];
        done: boolean;
        epic?: string | undefined;
        ref?: string | undefined;
        note?: string | undefined;
        owner?: string | undefined;
    }, {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        epic?: string | undefined;
        ref?: string | undefined;
        note?: unknown;
        owner?: string | undefined;
        waitsOn?: string[] | undefined;
        done?: boolean | undefined;
    }>, "many">>;
    /** 2.116.0. The outcomes that say what it is for. Absent: the publisher keeps no such list. */
    doneWhen: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        text: z.ZodEffects<z.ZodString, string, string>;
        done: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        done: boolean;
        text: string;
    }, {
        id: string;
        text: string;
        done?: boolean | undefined;
    }>, "many">, {
        id: string;
        done: boolean;
        text: string;
    }[], {
        id: string;
        text: string;
        done?: boolean | undefined;
    }[]>>;
    /**
     * 2.119.0. The person's done mark: they said the step is done, when, and in a line why ("merged in !81", "not needed
     * after all"). It wins over everything `steps.status` reads: the tracker informs, never gates. Absent: not marked. It is
     * stored because it is the person's act, not a copy of anything; a publisher writes it on their press and takes it off on
     * their Reopen.
     */
    marked: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
        says: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        says?: string | undefined;
    }, {
        at: string;
        says?: string | undefined;
    }>>;
    /**
     * 2.119.0. Set aside: nobody's turn, for now ("Set aside" / "Resume"). Stored, because it is a statement about the person's
     * attention, not a copy of anything. `steps.status` reads it: a conversation working beats it, and it beats blocked.
     */
    aside: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        at: string;
    }, {
        at: string;
    }>>;
} & {
    module: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    refs: string[];
    title: string;
    body: string;
    related: string[];
    after: string[];
    gates: {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        waitsOn: string[];
        done: boolean;
        epic?: string | undefined;
        ref?: string | undefined;
        note?: string | undefined;
        owner?: string | undefined;
    }[];
    module: string;
    part?: string | undefined;
    issue?: string | undefined;
    under?: string | undefined;
    phase?: string | undefined;
    doneWhen?: {
        id: string;
        done: boolean;
        text: string;
    }[] | undefined;
    marked?: {
        at: string;
        says?: string | undefined;
    } | undefined;
    aside?: {
        at: string;
    } | undefined;
}, {
    id: string;
    title: string;
    module: string;
    refs?: string[] | undefined;
    part?: string | undefined;
    body?: string | undefined;
    issue?: string | undefined;
    related?: string[] | undefined;
    under?: string | undefined;
    after?: string[] | undefined;
    phase?: string | undefined;
    gates?: {
        id: string;
        title: string;
        kind: "ref" | "decision" | "access" | "work";
        epic?: string | undefined;
        ref?: string | undefined;
        note?: unknown;
        owner?: string | undefined;
        waitsOn?: string[] | undefined;
        done?: boolean | undefined;
    }[] | undefined;
    doneWhen?: {
        id: string;
        text: string;
        done?: boolean | undefined;
    }[] | undefined;
    marked?: {
        at: string;
        says?: string | undefined;
    } | undefined;
    aside?: {
        at: string;
    } | undefined;
}>;
export type ProvidedStep = z.infer<typeof providedStepSchema>;
/** A phase as `steps.list` hands it over: the plan's phase, and the module whose plan it is in. */
export declare const providedPhaseSchema: z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
} & {
    module: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    title: string;
    module: string;
}, {
    id: string;
    title: string;
    module: string;
}>;
export type ProvidedPhase = z.infer<typeof providedPhaseSchema>;
/**
 * One module whose plan is in the answer, with its plan's goal and measure. `fallback: true` when the
 * host read it from somewhere other than the module's `steps.json` — a module from before 2.21.0 that
 * has not published yet — so a reader knows the steps are a host's reading of an older file.
 */
export declare const stepsProviderSchema: z.ZodObject<{
    module: z.ZodString;
    goal: z.ZodOptional<z.ZodString>;
    measure: z.ZodOptional<z.ZodString>;
    fallback: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    module: string;
    goal?: string | undefined;
    measure?: string | undefined;
    fallback?: boolean | undefined;
}, {
    module: string;
    goal?: string | undefined;
    measure?: string | undefined;
    fallback?: boolean | undefined;
}>;
export type StepsProvider = z.infer<typeof stepsProviderSchema>;
/**
 * `steps.list`'s answer from a 2.21.0 host (`methodResults['steps.list']`): every provider's steps
 * and phases, provider by provider and each in its plan's order, and who the providers are. All three
 * lists are optional because an epic whose steps are kept somewhere no module publishes (`stepsFrom`,
 * a paper's sections) is answered with no `steps` at all: an empty list would say there are none.
 * Everything else passes through. Older hosts answered `{ steps }` with steps of their own shape.
 */
export declare const stepsListResult: z.ZodObject<{
    steps: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        /** The prose under the title. */
        body: z.ZodDefault<z.ZodString>;
        /** The refs that deliver this step. The first tracked one is its issue unless `issue` says. */
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The ref that IS this step's issue, when the publisher says which. Also in `refs`. */
        issue: z.ZodOptional<z.ZodString>;
        /** Refs named beside the step that do not deliver it: prior art, related work. */
        related: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The part of the epic this step belongs to (`context.parts` id). Absent: the epic as a whole. */
        part: z.ZodOptional<z.ZodString>;
        /** The step this one is a prerequisite of. Absent: directly under the plan's goal. */
        under: z.ZodOptional<z.ZodString>;
        /** The steps that must be done before this one can start. An `after` on a step holds those under it too. */
        after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The phase this step is in. Absent: the phase of the nearest step above it that names one (`phaseOf`). */
        phase: z.ZodOptional<z.ZodString>;
        /** What holds it that is not a step. */
        gates: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            /** 2.212.0. Short context for the gate title. Invalid context never removes a gate. */
            note: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            kind: z.ZodEnum<["ref" | "decision" | "access" | "work", ...("ref" | "decision" | "access" | "work")[]]>;
            /** The tracker ref it is, for `ref`; for another kind, the ref that tracks it, when one does. */
            ref: z.ZodOptional<z.ZodString>;
            /** For a `ref` another epic owns: that epic's slug. */
            epic: z.ZodOptional<z.ZodString>;
            /** Who acts on it: a person or a role, in their words. */
            owner: z.ZodOptional<z.ZodString>;
            /** Refs that must land before it can be done ("the legal decision waits on !44"). */
            waitsOn: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            /** Marked done by somebody. A `ref` gate is also done when its row closes, whatever this says. */
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }>, "many">>;
        /** 2.116.0. The outcomes that say what it is for. Absent: the publisher keeps no such list. */
        doneWhen: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodEffects<z.ZodString, string, string>;
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            done: boolean;
            text: string;
        }, {
            id: string;
            text: string;
            done?: boolean | undefined;
        }>, "many">, {
            id: string;
            done: boolean;
            text: string;
        }[], {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[]>>;
        /**
         * 2.119.0. The person's done mark: they said the step is done, when, and in a line why ("merged in !81", "not needed
         * after all"). It wins over everything `steps.status` reads: the tracker informs, never gates. Absent: not marked. It is
         * stored because it is the person's act, not a copy of anything; a publisher writes it on their press and takes it off on
         * their Reopen.
         */
        marked: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            says: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strip", z.ZodTypeAny, {
            at: string;
            says?: string | undefined;
        }, {
            at: string;
            says?: string | undefined;
        }>>;
        /**
         * 2.119.0. Set aside: nobody's turn, for now ("Set aside" / "Resume"). Stored, because it is a statement about the person's
         * attention, not a copy of anything. `steps.status` reads it: a conversation working beats it, and it beats blocked.
         */
        aside: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            at: string;
        }, {
            at: string;
        }>>;
    } & {
        module: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        refs: string[];
        title: string;
        body: string;
        related: string[];
        after: string[];
        gates: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }[];
        module: string;
        part?: string | undefined;
        issue?: string | undefined;
        under?: string | undefined;
        phase?: string | undefined;
        doneWhen?: {
            id: string;
            done: boolean;
            text: string;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }, {
        id: string;
        title: string;
        module: string;
        refs?: string[] | undefined;
        part?: string | undefined;
        body?: string | undefined;
        issue?: string | undefined;
        related?: string[] | undefined;
        under?: string | undefined;
        after?: string[] | undefined;
        phase?: string | undefined;
        gates?: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }[] | undefined;
        doneWhen?: {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }>, "many">>;
    phases: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
    } & {
        module: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        title: string;
        module: string;
    }, {
        id: string;
        title: string;
        module: string;
    }>, "many">>;
    providers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        goal: z.ZodOptional<z.ZodString>;
        measure: z.ZodOptional<z.ZodString>;
        fallback: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        goal?: string | undefined;
        measure?: string | undefined;
        fallback?: boolean | undefined;
    }, {
        module: string;
        goal?: string | undefined;
        measure?: string | undefined;
        fallback?: boolean | undefined;
    }>, "many">>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    steps: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        /** The prose under the title. */
        body: z.ZodDefault<z.ZodString>;
        /** The refs that deliver this step. The first tracked one is its issue unless `issue` says. */
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The ref that IS this step's issue, when the publisher says which. Also in `refs`. */
        issue: z.ZodOptional<z.ZodString>;
        /** Refs named beside the step that do not deliver it: prior art, related work. */
        related: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The part of the epic this step belongs to (`context.parts` id). Absent: the epic as a whole. */
        part: z.ZodOptional<z.ZodString>;
        /** The step this one is a prerequisite of. Absent: directly under the plan's goal. */
        under: z.ZodOptional<z.ZodString>;
        /** The steps that must be done before this one can start. An `after` on a step holds those under it too. */
        after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The phase this step is in. Absent: the phase of the nearest step above it that names one (`phaseOf`). */
        phase: z.ZodOptional<z.ZodString>;
        /** What holds it that is not a step. */
        gates: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            /** 2.212.0. Short context for the gate title. Invalid context never removes a gate. */
            note: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            kind: z.ZodEnum<["ref" | "decision" | "access" | "work", ...("ref" | "decision" | "access" | "work")[]]>;
            /** The tracker ref it is, for `ref`; for another kind, the ref that tracks it, when one does. */
            ref: z.ZodOptional<z.ZodString>;
            /** For a `ref` another epic owns: that epic's slug. */
            epic: z.ZodOptional<z.ZodString>;
            /** Who acts on it: a person or a role, in their words. */
            owner: z.ZodOptional<z.ZodString>;
            /** Refs that must land before it can be done ("the legal decision waits on !44"). */
            waitsOn: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            /** Marked done by somebody. A `ref` gate is also done when its row closes, whatever this says. */
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }>, "many">>;
        /** 2.116.0. The outcomes that say what it is for. Absent: the publisher keeps no such list. */
        doneWhen: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodEffects<z.ZodString, string, string>;
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            done: boolean;
            text: string;
        }, {
            id: string;
            text: string;
            done?: boolean | undefined;
        }>, "many">, {
            id: string;
            done: boolean;
            text: string;
        }[], {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[]>>;
        /**
         * 2.119.0. The person's done mark: they said the step is done, when, and in a line why ("merged in !81", "not needed
         * after all"). It wins over everything `steps.status` reads: the tracker informs, never gates. Absent: not marked. It is
         * stored because it is the person's act, not a copy of anything; a publisher writes it on their press and takes it off on
         * their Reopen.
         */
        marked: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            says: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strip", z.ZodTypeAny, {
            at: string;
            says?: string | undefined;
        }, {
            at: string;
            says?: string | undefined;
        }>>;
        /**
         * 2.119.0. Set aside: nobody's turn, for now ("Set aside" / "Resume"). Stored, because it is a statement about the person's
         * attention, not a copy of anything. `steps.status` reads it: a conversation working beats it, and it beats blocked.
         */
        aside: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            at: string;
        }, {
            at: string;
        }>>;
    } & {
        module: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        refs: string[];
        title: string;
        body: string;
        related: string[];
        after: string[];
        gates: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }[];
        module: string;
        part?: string | undefined;
        issue?: string | undefined;
        under?: string | undefined;
        phase?: string | undefined;
        doneWhen?: {
            id: string;
            done: boolean;
            text: string;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }, {
        id: string;
        title: string;
        module: string;
        refs?: string[] | undefined;
        part?: string | undefined;
        body?: string | undefined;
        issue?: string | undefined;
        related?: string[] | undefined;
        under?: string | undefined;
        after?: string[] | undefined;
        phase?: string | undefined;
        gates?: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }[] | undefined;
        doneWhen?: {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }>, "many">>;
    phases: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
    } & {
        module: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        title: string;
        module: string;
    }, {
        id: string;
        title: string;
        module: string;
    }>, "many">>;
    providers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        goal: z.ZodOptional<z.ZodString>;
        measure: z.ZodOptional<z.ZodString>;
        fallback: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        goal?: string | undefined;
        measure?: string | undefined;
        fallback?: boolean | undefined;
    }, {
        module: string;
        goal?: string | undefined;
        measure?: string | undefined;
        fallback?: boolean | undefined;
    }>, "many">>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    steps: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        /** The prose under the title. */
        body: z.ZodDefault<z.ZodString>;
        /** The refs that deliver this step. The first tracked one is its issue unless `issue` says. */
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The ref that IS this step's issue, when the publisher says which. Also in `refs`. */
        issue: z.ZodOptional<z.ZodString>;
        /** Refs named beside the step that do not deliver it: prior art, related work. */
        related: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The part of the epic this step belongs to (`context.parts` id). Absent: the epic as a whole. */
        part: z.ZodOptional<z.ZodString>;
        /** The step this one is a prerequisite of. Absent: directly under the plan's goal. */
        under: z.ZodOptional<z.ZodString>;
        /** The steps that must be done before this one can start. An `after` on a step holds those under it too. */
        after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        /** The phase this step is in. Absent: the phase of the nearest step above it that names one (`phaseOf`). */
        phase: z.ZodOptional<z.ZodString>;
        /** What holds it that is not a step. */
        gates: z.ZodDefault<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
            /** 2.212.0. Short context for the gate title. Invalid context never removes a gate. */
            note: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            kind: z.ZodEnum<["ref" | "decision" | "access" | "work", ...("ref" | "decision" | "access" | "work")[]]>;
            /** The tracker ref it is, for `ref`; for another kind, the ref that tracks it, when one does. */
            ref: z.ZodOptional<z.ZodString>;
            /** For a `ref` another epic owns: that epic's slug. */
            epic: z.ZodOptional<z.ZodString>;
            /** Who acts on it: a person or a role, in their words. */
            owner: z.ZodOptional<z.ZodString>;
            /** Refs that must land before it can be done ("the legal decision waits on !44"). */
            waitsOn: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            /** Marked done by somebody. A `ref` gate is also done when its row closes, whatever this says. */
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }, {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }>, "many">>;
        /** 2.116.0. The outcomes that say what it is for. Absent: the publisher keeps no such list. */
        doneWhen: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            text: z.ZodEffects<z.ZodString, string, string>;
            done: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            done: boolean;
            text: string;
        }, {
            id: string;
            text: string;
            done?: boolean | undefined;
        }>, "many">, {
            id: string;
            done: boolean;
            text: string;
        }[], {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[]>>;
        /**
         * 2.119.0. The person's done mark: they said the step is done, when, and in a line why ("merged in !81", "not needed
         * after all"). It wins over everything `steps.status` reads: the tracker informs, never gates. Absent: not marked. It is
         * stored because it is the person's act, not a copy of anything; a publisher writes it on their press and takes it off on
         * their Reopen.
         */
        marked: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
            says: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strip", z.ZodTypeAny, {
            at: string;
            says?: string | undefined;
        }, {
            at: string;
            says?: string | undefined;
        }>>;
        /**
         * 2.119.0. Set aside: nobody's turn, for now ("Set aside" / "Resume"). Stored, because it is a statement about the person's
         * attention, not a copy of anything. `steps.status` reads it: a conversation working beats it, and it beats blocked.
         */
        aside: z.ZodOptional<z.ZodObject<{
            at: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            at: string;
        }, {
            at: string;
        }>>;
    } & {
        module: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        refs: string[];
        title: string;
        body: string;
        related: string[];
        after: string[];
        gates: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            waitsOn: string[];
            done: boolean;
            epic?: string | undefined;
            ref?: string | undefined;
            note?: string | undefined;
            owner?: string | undefined;
        }[];
        module: string;
        part?: string | undefined;
        issue?: string | undefined;
        under?: string | undefined;
        phase?: string | undefined;
        doneWhen?: {
            id: string;
            done: boolean;
            text: string;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }, {
        id: string;
        title: string;
        module: string;
        refs?: string[] | undefined;
        part?: string | undefined;
        body?: string | undefined;
        issue?: string | undefined;
        related?: string[] | undefined;
        under?: string | undefined;
        after?: string[] | undefined;
        phase?: string | undefined;
        gates?: {
            id: string;
            title: string;
            kind: "ref" | "decision" | "access" | "work";
            epic?: string | undefined;
            ref?: string | undefined;
            note?: unknown;
            owner?: string | undefined;
            waitsOn?: string[] | undefined;
            done?: boolean | undefined;
        }[] | undefined;
        doneWhen?: {
            id: string;
            text: string;
            done?: boolean | undefined;
        }[] | undefined;
        marked?: {
            at: string;
            says?: string | undefined;
        } | undefined;
        aside?: {
            at: string;
        } | undefined;
    }>, "many">>;
    phases: z.ZodOptional<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
    } & {
        module: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        title: string;
        module: string;
    }, {
        id: string;
        title: string;
        module: string;
    }>, "many">>;
    providers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        module: z.ZodString;
        goal: z.ZodOptional<z.ZodString>;
        measure: z.ZodOptional<z.ZodString>;
        fallback: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        module: string;
        goal?: string | undefined;
        measure?: string | undefined;
        fallback?: boolean | undefined;
    }, {
        module: string;
        goal?: string | undefined;
        measure?: string | undefined;
        fallback?: boolean | undefined;
    }>, "many">>;
}, z.ZodTypeAny, "passthrough">>;
export type StepsListResult = z.infer<typeof stepsListResult>;
/** One module's plan, as a host hands it to `plansUnion`. */
export interface ProvidedPlan {
    module: string;
    plan: Plan;
    fallback?: boolean;
}
/**
 * The union of several modules' plans for one epic, in the order given: each step and phase marked
 * with its module, every provider listed once (the first plan given for a module wins). What a host
 * answers `steps.list` with; pure, so two hosts make the same union of the same files.
 */
export declare function plansUnion(plans: readonly ProvidedPlan[]): Required<Pick<StepsListResult, 'steps' | 'phases' | 'providers'>>;
