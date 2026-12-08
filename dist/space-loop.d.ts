import { z } from 'zod';
import { type SpaceLike } from './spaces.js';
import { type SpaceRef } from './subtree.js';
import { type StepTurn, type TurnInput } from './step-status.js';
/**
 * 2.138.0. ONE LOOP AT EVERY DEPTH. A step is a child space: a parent space starts work in its children, each in its
 * own worktree, and whose turn a child has is read from that child's own facts. There is no step key apart from
 * space ids (`[]` is Root), and no rule here has a branch for Root, the top level or any depth.
 *
 * - **A space's own facts** (`spaceOwnSchema`): its Done when, the person's done mark, set aside, and its kind. A
 *   planner keeps them for the space they are about, in that space's own folder, beside its plan:
 *   `<space>/modules/<m>/steps.json` holds `{ version, module, plan?, own? }` (`writeSpaceOwn`, `readSpacePlans` in
 *   `/serve`). A plan's steps that no start made a space of yet are the planner's loose steps.
 * - **Which space a method asks about** (`stepsSpaceParams`, `spaceOfAsk`): `steps.list` and `steps.status` take
 *   `space`; `epic` is its older spelling, read as `[epic]`.
 * - **Whose turn a child has** (`spaceTurnOf`): `turnOf`, the one rule, over the child's own facts and what is live.
 * - **Starting work in a space** (`agent.tasks.start { space }`): `step` is its older spelling, which a host turns
 *   into the step's space. `startSpaceOf` reads which one a body says.
 * - **The record is one per space** (`record.add` / `record.read` take `space`; `step` is the older spelling).
 *
 * Design notes: docs/space-loop.md.
 */
/** A space's kind, as a planner says it: one short word ("feature", "fix", "research"). Words only; it allows nothing. */
export declare const SPACE_KIND: RegExp;
/**
 * What a space holds of its own in a planner's file: the outcomes that say what it is for (`doneWhen`), the person's
 * done mark (`marked`), set aside (`aside`) and its kind. The same at every depth. Read leniently (`spaceOwnIn`): a
 * field that does not parse is dropped, never the rest.
 */
export declare const spaceOwnSchema: z.ZodObject<{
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
    aside: z.ZodOptional<z.ZodObject<{
        at: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        at: string;
    }, {
        at: string;
    }>>;
    kind: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    kind?: string | undefined;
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
    kind?: string | undefined;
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
export type SpaceOwn = z.infer<typeof spaceOwnSchema>;
export type SpaceOwnInput = z.input<typeof spaceOwnSchema>;
/** A space's own facts out of anything: each field that parses, the rest left out; null for a non-object. Never throws. */
export declare function spaceOwnIn(raw: unknown): SpaceOwn | null;
/**
 * The params of `steps.list` and `steps.status` (2.138.0): the space asked about, at any depth (`[]` is Root), or
 * the older `epic`, read as `[epic]`. Exactly one.
 */
export declare const stepsSpaceParams: z.ZodEffects<z.ZodObject<{
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /** The older spelling of `space: [epic]`. */
    epic: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    space?: string[] | undefined;
    epic?: string | undefined;
}, {
    space?: string[] | undefined;
    epic?: string | undefined;
}>, {
    space?: string[] | undefined;
    epic?: string | undefined;
}, {
    space?: string[] | undefined;
    epic?: string | undefined;
}>;
export type StepsSpaceParams = z.infer<typeof stepsSpaceParams>;
/** The space a `{ space }` or older `{ epic }` names, as ids (`[]` is Root); null when it names neither. Pure. */
export declare function spaceOfAsk(params: {
    space?: readonly string[] | null;
    epic?: string | null;
} | null | undefined): SpaceRef | null;
/** The key a host files something of one space under, within a project: its ids joined by `/`, `''` for Root. Pure. */
export declare const spaceKeyOf: (space: SpaceLike | null | undefined) => string;
/** The space a key names: the inverse of `spaceKeyOf`. Pure. */
export declare const spaceOfKey: (key: string) => SpaceRef;
/** What `spaceTurnOf` reads for one space: its own facts (`own`), and what is live, as for `turnOf`. */
export interface SpaceTurnInput extends Omit<TurnInput, 'marked' | 'aside'> {
    own?: Pick<SpaceOwn, 'marked' | 'aside'> | null;
}
/** Whose turn a space is, from its own facts and what is live: THE rule (`turnOf`), the same at every depth. Pure. */
export declare function spaceTurnOf(input: SpaceTurnInput): {
    turn: StepTurn;
    why: string;
};
/** What a start, a stop or a record names: a space (`[]` is Root), or, older, a step of a plan. */
export type SpaceOrStep = {
    space: SpaceRef;
} | {
    step: {
        module?: string;
        epic: string;
        id: string;
    };
};
/**
 * Which a body names (`agent.tasks.start`, `record.add`, `record.read`): its `space`, else its older `step`; null
 * when it names neither. A host turns a step into the step's space; nothing else reads the step. Pure.
 */
export declare function startSpaceOf(body: Record<string, unknown> | null | undefined): SpaceOrStep | null;
/**
 * 2.138.0. How an agent's change lands, the person's one setting per project: at once, each with a Take back
 * (`land`, the default), or proposed first, for the person to accept (`ask`). The words are said here once; a
 * host tells a door which holds for a conversation (`DoorPlace.changes`) and a door that changes something
 * proposes instead under `ask`.
 */
export declare const AGENT_CHANGES: {
    readonly land: "Agents’ changes land at once, each with a Take back.";
    readonly ask: "Ask before agents change things.";
};
export type AgentChanges = keyof typeof AGENT_CHANGES;
export declare const AGENT_CHANGES_NAMES: AgentChanges[];
/** The setting's name, as a host keeps it per project, and its label as the person reads it. */
export declare const AGENT_CHANGES_SETTING: {
    readonly key: "agentChanges";
    readonly label: "Ask before agents change things";
    readonly default: AgentChanges;
};
/** Whether an agent's change lands now (`land`) rather than being proposed first. Anything but `ask` lands: the default. Pure. */
export declare const changeLands: (setting: unknown) => boolean;
/** What the host posts to `changes.takeBack`: the project's folder, the space the row is on, the row's `takeBack.op`, the row's id. */
export declare const takeBackParams: z.ZodObject<{
    project: z.ZodString;
    space: z.ZodArray<z.ZodString, "many">;
    op: z.ZodString;
    row: z.ZodString;
}, "strip", z.ZodTypeAny, {
    space: string[];
    project: string;
    op: string;
    row: string;
}, {
    space: string[];
    project: string;
    op: string;
    row: string;
}>;
export type TakeBackParams = z.infer<typeof takeBackParams>;
/**
 * What came of a take back: `taken-back`; `refused`, with why in words (something now depends on it); `gone`, it was
 * undone already or the module no longer knows the op. A host adds a `changed` row saying so.
 */
export declare const TAKE_BACK_OUTCOMES: readonly ["taken-back", "refused", "gone"];
export type TakeBackOutcome = (typeof TAKE_BACK_OUTCOMES)[number];
export declare const takeBackResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["taken-back", "refused", "gone"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "taken-back" | "gone" | "refused";
}, {
    outcome: "taken-back" | "gone" | "refused";
    why?: string | undefined;
}>, {
    why: string;
    outcome: "taken-back" | "gone" | "refused";
}, {
    outcome: "taken-back" | "gone" | "refused";
    why?: string | undefined;
}>;
export type TakeBackResult = z.infer<typeof takeBackResult>;
/** The words a host says of a take back it answers itself, before any module is asked. */
export declare const TAKE_BACK_SAYS: {
    readonly noRow: "Nothing was taken back: that row is not on this space’s record.";
    readonly notChange: "Nothing was taken back: only a change an agent made, with a Take back, is taken back.";
    readonly noModule: "Nothing was taken back: the module that made the change does not take changes back, or is not running.";
    readonly done: (what: string) => string;
    readonly refused: (why: string) => string;
};
