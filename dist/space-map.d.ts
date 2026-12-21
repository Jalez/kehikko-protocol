import { z } from './zod.js';
import { type SpaceSection } from './space-sections.js';
import { type SpaceNode } from './spaces.js';
/**
 * 2.132.0. The spaces' map, read and edited by a module: the project's tree of spaces at any depth, the links between
 * them (`space-links.ts`) with whose each is, the state each space is in (`spaceStateOf`), and the person's and an
 * agent's edits of the links and the person's switch of whether a parent space runs its sub-spaces. The host keeps
 * the data and its one writers, and enforces the rules (`linkRefusal`, provenance, limits); a module that draws the
 * map, or an agent tool a module serves, reads and asks through these methods only. Design notes: docs/space-map.md.
 *
 * - `spaces.tree`, `spaces.links`, `spaces.states` (`spaces:read`): reads, from a page or a server naming its project.
 * - `spaces.link` (`spaces:links`): one edit of the links. From a PAGE it is the person's, only on their fresh press
 *   in the frame, and the link it adds is theirs (no `by`). From a SERVER it is an AGENT's, only for the conversation
 *   whose place token it passes (`token`): the link is signed with that conversation's module, marked with the
 *   conversation and `why`, held to the host's per-conversation and per-project pace, and it may never remove,
 *   keep or take back a link the person made. The two are told apart by where the call came from, never by a field
 *   the caller sets (`spaceLinkCallRefusal`).
 * - `spaces.parent` (`spaces:links`): the person's switch of one space's running of its sub-spaces (`[]`: the project
 *   itself, the root). From a page only, on the person's fresh press.
 *
 * Opening a space from a node is `view.goto` with `space` (2.89.0): no method here. The host announces a change of
 * anything these answer with `CONTENT_SPACES` in `context.content`.
 */
/**
 * The `source` in `context.content` when what `spaces.tree`, `spaces.links`, `spaces.states` or (2.161.0) `spaces.runs`
 * answer may have changed: a space made, renamed, moved, removed or finished, a link changed, a parent switched or
 * watched, a conversation in a space waiting, working or finishing, a start queued, started, cancelled or refused, a
 * run ending, a limit changed. `epic` null (any epic). Follow it with `contentStamp(content, { sources:
 * [CONTENT_SPACES] })` and re-read on a difference rather than poll.
 */
export declare const CONTENT_SPACES = "spaces";
/** `spaces.tree`: the whole tree; nothing to ask. */
export declare const spacesTreeParams: z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
/**
 * 2.134.0. The one kehikko a space uses (one space, one kehikko): its `key` and `name`, and `id`, the whole number
 * read_canvas prints. `own`: the space has a kehikko of its own (made with it, or the person's swap); false when it uses
 * the one of the nearest space above it that has one — up to the root — or, with none anywhere, the project's first.
 */
export declare const spaceKehikkoSchema: z.ZodObject<{
    key: z.ZodString;
    name: z.ZodCatch<z.ZodString>;
    id: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    own: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    name: string;
    key: string;
    own: boolean;
    id?: number | undefined;
}, {
    key: string;
    own: boolean;
    name?: unknown;
    id?: unknown;
}>;
export type SpaceKehikko = z.infer<typeof spaceKehikkoSchema>;
/** 2.134.0. A space of `spaces.tree`: a space of the tree (`spaceNodeSchema`) with the kehikko it uses. */
export interface SpaceMapNode extends SpaceNode {
    /** Always there once parsed (null when not said); optional (2.135.0) so a tree is easy to write by hand. */
    kehikko?: SpaceKehikko | null;
    /** 2.158.0. Its sections, in order (`space-sections.ts`); always there once parsed (`[]` from an older host). */
    sections?: SpaceSection[];
    /** 2.158.0. The id of the section of its parent it is in; null (always there once parsed) for none. */
    section?: string | null;
    /** 2.159.0. What it provides, in at most `LIMITS.SPACE_SUMMARY_WORDS` words (`space-summary.ts`); null (always there once parsed) for none. */
    summary?: string | null;
    children: SpaceMapNode[];
}
/**
 * A space as `spaces.tree` answers it: `id`, `name` and `children` as in `spaces.json`, and (2.134.0) `kehikko`, the
 * one it uses (`spaceKehikkoSchema`), null from an older host or when the host has none to say. 2.158.0: `sections`
 * and `section` (`space-sections.ts`), read leniently. 2.159.0: `summary` (`space-summary.ts`), read leniently: null
 * for a space that has none (one made before summaries) and from an older host. 2.160.0: `alsoUnder`, the ids of the
 * other parents it is listed under (absent for none, and from an older host); the node stays at its home, and `rooted`
 * shows it under each.
 */
export declare const spaceMapNodeSchema: z.ZodType<SpaceMapNode, z.ZodTypeDef, unknown>;
/**
 * The project's tree of spaces, top-level first, in order, at every depth (`spaceMapNodeSchema`; the root is the
 * project itself and no entry), and the spaces the person finished, by path (a space under a finished one is finished
 * with it). `root` (2.134.0): the root space's own kehikko, as each node says its own; (2.158.0) and Root's sections,
 * which its top-level spaces' `section` names.
 */
export declare const spacesTreeResult: z.ZodObject<{
    tree: z.ZodArray<z.ZodType<SpaceMapNode, z.ZodTypeDef, unknown>, "many">;
    finished: z.ZodDefault<z.ZodArray<z.ZodArray<z.ZodString, "many">, "many">>;
    root: z.ZodDefault<z.ZodObject<{
        kehikko: z.ZodEffects<z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodObject<{
            key: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
            id: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            own: z.ZodBoolean;
        }, "strip", z.ZodTypeAny, {
            name: string;
            key: string;
            own: boolean;
            id?: number | undefined;
        }, {
            key: string;
            own: boolean;
            name?: unknown;
            id?: unknown;
        }>>>>, {
            name: string;
            key: string;
            own: boolean;
            id?: number | undefined;
        } | null, unknown>;
        sections: z.ZodEffects<z.ZodUnknown, {
            name: string;
            id: string;
        }[], unknown>;
    }, "strip", z.ZodTypeAny, {
        kehikko: {
            name: string;
            key: string;
            own: boolean;
            id?: number | undefined;
        } | null;
        sections: {
            name: string;
            id: string;
        }[];
    }, {
        kehikko?: unknown;
        sections?: unknown;
    }>>;
    /**
     * 2.136.0. Where each epic and part is held now, for every space moved across the top two levels (and may list
     * the rest): what a module moving its epic-keyed data into the tree reads with `spaceOfHeld`. `[]` from an older host.
     */
    holds: z.ZodDefault<z.ZodArray<z.ZodObject<{
        path: z.ZodArray<z.ZodString, "many">;
        epic: z.ZodString;
        part: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        path: string[];
        epic: string;
        part?: string | undefined;
    }, {
        path: string[];
        epic: string;
        part?: string | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    holds: {
        path: string[];
        epic: string;
        part?: string | undefined;
    }[];
    tree: SpaceMapNode[];
    root: {
        kehikko: {
            name: string;
            key: string;
            own: boolean;
            id?: number | undefined;
        } | null;
        sections: {
            name: string;
            id: string;
        }[];
    };
    finished: string[][];
}, {
    tree: unknown[];
    holds?: {
        path: string[];
        epic: string;
        part?: string | undefined;
    }[] | undefined;
    root?: {
        kehikko?: unknown;
        sections?: unknown;
    } | undefined;
    finished?: string[][] | undefined;
}>;
export type SpacesTreeResult = z.infer<typeof spacesTreeResult>;
/** `spaces.links`: every link of the project, and the plans' order between spaces; nothing to ask. */
export declare const spacesLinksParams: z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
/**
 * One edge between two spaces. `source: 'link'`: a link of the project's file (`key` is `linkKey`), with `at`, `by`
 * (the agent's module; absent: the person's), and for an agent's link made on this computer the conversation
 * (`session`) and its `why`; `stacked` for a blocks link marked "start on an unmerged branch". `source: 'plan'`: a
 * plan's own order (`after`) between the spaces two of its steps were started in, drawn and never copied (`plan`: the
 * plan's module as the person reads it); changed in the plan, never with `spaces.link`.
 */
export declare const spaceEdgeSchema: z.ZodObject<{
    key: z.ZodString;
    from: z.ZodArray<z.ZodString, "many">;
    to: z.ZodArray<z.ZodString, "many">;
    kind: z.ZodEnum<["blocks", "shares"]>;
    source: z.ZodEnum<["link", "plan"]>;
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    by: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
    }, {
        module: string;
        name?: unknown;
    }>>>;
    session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    stacked: z.ZodDefault<z.ZodBoolean>;
    plan: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    at: string | null;
    why: string | null;
    key: string;
    by: {
        name: string;
        module: string;
    } | null;
    kind: "blocks" | "shares";
    plan: string | null;
    to: string[];
    session: string | null;
    from: string[];
    source: "plan" | "link";
    stacked: boolean;
}, {
    key: string;
    kind: "blocks" | "shares";
    to: string[];
    from: string[];
    source: "plan" | "link";
    at?: string | null | undefined;
    why?: string | null | undefined;
    by?: {
        module: string;
        name?: unknown;
    } | null | undefined;
    plan?: string | null | undefined;
    session?: string | null | undefined;
    stacked?: boolean | undefined;
}>;
export type SpaceEdge = z.infer<typeof spaceEdgeSchema>;
/**
 * The project's edges. `off`: the links file does not read, so there are no links and the host says why (plan edges
 * may still come); null when the links are on.
 */
export declare const spacesLinksResult: z.ZodObject<{
    edges: z.ZodArray<z.ZodObject<{
        key: z.ZodString;
        from: z.ZodArray<z.ZodString, "many">;
        to: z.ZodArray<z.ZodString, "many">;
        kind: z.ZodEnum<["blocks", "shares"]>;
        source: z.ZodEnum<["link", "plan"]>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        by: z.ZodDefault<z.ZodNullable<z.ZodObject<{
            module: z.ZodString;
            name: z.ZodCatch<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            module: string;
        }, {
            module: string;
            name?: unknown;
        }>>>;
        session: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        why: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        stacked: z.ZodDefault<z.ZodBoolean>;
        plan: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        at: string | null;
        why: string | null;
        key: string;
        by: {
            name: string;
            module: string;
        } | null;
        kind: "blocks" | "shares";
        plan: string | null;
        to: string[];
        session: string | null;
        from: string[];
        source: "plan" | "link";
        stacked: boolean;
    }, {
        key: string;
        kind: "blocks" | "shares";
        to: string[];
        from: string[];
        source: "plan" | "link";
        at?: string | null | undefined;
        why?: string | null | undefined;
        by?: {
            module: string;
            name?: unknown;
        } | null | undefined;
        plan?: string | null | undefined;
        session?: string | null | undefined;
        stacked?: boolean | undefined;
    }>, "many">;
    off: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    off: string | null;
    edges: {
        at: string | null;
        why: string | null;
        key: string;
        by: {
            name: string;
            module: string;
        } | null;
        kind: "blocks" | "shares";
        plan: string | null;
        to: string[];
        session: string | null;
        from: string[];
        source: "plan" | "link";
        stacked: boolean;
    }[];
}, {
    edges: {
        key: string;
        kind: "blocks" | "shares";
        to: string[];
        from: string[];
        source: "plan" | "link";
        at?: string | null | undefined;
        why?: string | null | undefined;
        by?: {
            module: string;
            name?: unknown;
        } | null | undefined;
        plan?: string | null | undefined;
        session?: string | null | undefined;
        stacked?: boolean | undefined;
    }[];
    off?: string | null | undefined;
}>;
export type SpacesLinksResult = z.infer<typeof spacesLinksResult>;
/**
 * `spaces.states`: the state of every space of the project. `space`: the space being looked at; the host works out the
 * steps' turns of the top-level space it is in (the turns are the costly part), and every other space's state from its
 * conversations and links alone. Absent: the root, where no step's turn is needed.
 *
 * 2.138.0: at any depth, `[]` being Root. The host works out the `turn` of each CHILD of the space asked about (a
 * step is a child space) from the child's own facts (`spaceOwnSchema`, kept by its planners) and what is live
 * (`spaceTurnOf`), and lists the loose steps of that space's own plans (`steps`, with `parent`). Absent: Root.
 */
export declare const spacesStatesParams: z.ZodObject<{
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    space?: string[] | undefined;
}, {
    space?: string[] | undefined;
}>;
/** Whether a parent space runs its sub-spaces: it does (`on`), the person switched that off (`off`), or stopped it (`stopped`). */
export declare const PARENT_MARKS: readonly ["on", "off", "stopped"];
export type ParentMark = (typeof PARENT_MARKS)[number];
/**
 * One space's state as `spaceStateOf` says it, with why in words; `watched`: how many open watches of its parent's
 * conversation name it; `parent`: for a space that is a parent of sub-spaces, whether it runs them, null when it is no
 * parent (or the host does not say); `finished`: the person finished it.
 * 2.138.0: `turn` and `turnWhy`, whose turn the space is (`STEP_TURNS`, `spaceTurnOf`): said for each child of the space
 * `spaces.states` was asked about, null for every other space and from an older host.
 * 2.188.0: `left`, how the conversations here left it when nobody works on it (`spaceLeftOf`): `paused` (a turn ended,
 * the work still open) or `stalled`; null otherwise and from an older host. Never `done`.
 */
export declare const spaceStateRowSchema: z.ZodObject<{
    space: z.ZodArray<z.ZodString, "many">;
    state: z.ZodEnum<[string, ...string[]]>;
    why: z.ZodDefault<z.ZodString>;
    watched: z.ZodDefault<z.ZodNumber>;
    parent: z.ZodDefault<z.ZodNullable<z.ZodEnum<["on", "off", "stopped"]>>>;
    finished: z.ZodDefault<z.ZodBoolean>;
    turn: z.ZodDefault<z.ZodCatch<z.ZodNullable<z.ZodEnum<["done" | "aside" | "you" | "idle" | "agent" | "blocked", ...("done" | "aside" | "you" | "idle" | "agent" | "blocked")[]]>>>>;
    turnWhy: z.ZodDefault<z.ZodCatch<z.ZodString>>;
    left: z.ZodDefault<z.ZodCatch<z.ZodNullable<z.ZodEnum<["paused" | "stalled", ...("paused" | "stalled")[]]>>>>;
}, "strip", z.ZodTypeAny, {
    space: string[];
    why: string;
    turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked" | null;
    state: string;
    left: "paused" | "stalled" | null;
    parent: "off" | "stopped" | "on" | null;
    finished: boolean;
    watched: number;
    turnWhy: string;
}, {
    space: string[];
    state: string;
    why?: string | undefined;
    turn?: unknown;
    left?: unknown;
    parent?: "off" | "stopped" | "on" | null | undefined;
    finished?: boolean | undefined;
    watched?: number | undefined;
    turnWhy?: unknown;
}>;
export type SpaceStateRow = z.infer<typeof spaceStateRowSchema>;
/**
 * 2.134.0. One step of the plans of the top-level space `spaces.states` was asked about (`space`), whether or not it
 * was started: `module` and `id` name it, `title` is the plan's, `after` the ids of the steps of the same plan it
 * waits for. `space`: the space a start made for it, still in the tree; null when it has none yet — a step the map
 * draws as a ghost, not started. `top`: the top-level space whose plan it is. `plan`: the plan's module, as the person
 * reads it. `state` and `why` as `spaceStateOf` says them for the step (a ghost's too), with its turn and the plan's order.
 */
export declare const spaceStepRowSchema: z.ZodObject<{
    /** The top-level space of `parent`; 2.138.0: its older spelling, `''` for a step of Root's plans. */
    top: z.ZodUnion<[z.ZodString, z.ZodLiteral<"">]>;
    /** 2.138.0. The space whose plan the step is in, at any depth (`[]` is Root): the space `spaces.states` was asked about. */
    parent: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    module: z.ZodString;
    id: z.ZodString;
    title: z.ZodCatch<z.ZodString>;
    after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
    plan: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    state: z.ZodEnum<[string, ...string[]]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: string;
    space: string[] | null;
    why: string;
    title: string;
    after: string[];
    module: string;
    plan: string | null;
    state: string;
    top: string;
    parent?: string[] | undefined;
}, {
    id: string;
    module: string;
    state: string;
    top: string;
    space?: string[] | null | undefined;
    why?: string | undefined;
    title?: unknown;
    after?: string[] | undefined;
    plan?: string | null | undefined;
    parent?: unknown;
}>;
export type SpaceStepRow = z.infer<typeof spaceStepRowSchema>;
/**
 * Every space's state, in tree order; `root`: the project itself as a parent of the top-level spaces, null when not
 * said. `steps` (2.134.0): the plans' steps of the top-level space asked about, in plan order, started or not
 * (`spaceStepRowSchema`); `[]` when `space` was left out, the space has no plan, or the host is older.
 * 2.138.0: the loose steps of the plans of the space asked about, at any depth (`parent`).
 */
export declare const spacesStatesResult: z.ZodObject<{
    states: z.ZodArray<z.ZodObject<{
        space: z.ZodArray<z.ZodString, "many">;
        state: z.ZodEnum<[string, ...string[]]>;
        why: z.ZodDefault<z.ZodString>;
        watched: z.ZodDefault<z.ZodNumber>;
        parent: z.ZodDefault<z.ZodNullable<z.ZodEnum<["on", "off", "stopped"]>>>;
        finished: z.ZodDefault<z.ZodBoolean>;
        turn: z.ZodDefault<z.ZodCatch<z.ZodNullable<z.ZodEnum<["done" | "aside" | "you" | "idle" | "agent" | "blocked", ...("done" | "aside" | "you" | "idle" | "agent" | "blocked")[]]>>>>;
        turnWhy: z.ZodDefault<z.ZodCatch<z.ZodString>>;
        left: z.ZodDefault<z.ZodCatch<z.ZodNullable<z.ZodEnum<["paused" | "stalled", ...("paused" | "stalled")[]]>>>>;
    }, "strip", z.ZodTypeAny, {
        space: string[];
        why: string;
        turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked" | null;
        state: string;
        left: "paused" | "stalled" | null;
        parent: "off" | "stopped" | "on" | null;
        finished: boolean;
        watched: number;
        turnWhy: string;
    }, {
        space: string[];
        state: string;
        why?: string | undefined;
        turn?: unknown;
        left?: unknown;
        parent?: "off" | "stopped" | "on" | null | undefined;
        finished?: boolean | undefined;
        watched?: number | undefined;
        turnWhy?: unknown;
    }>, "many">;
    root: z.ZodDefault<z.ZodObject<{
        parent: z.ZodDefault<z.ZodNullable<z.ZodEnum<["on", "off", "stopped"]>>>;
    }, "strip", z.ZodTypeAny, {
        parent: "off" | "stopped" | "on" | null;
    }, {
        parent?: "off" | "stopped" | "on" | null | undefined;
    }>>;
    steps: z.ZodDefault<z.ZodArray<z.ZodObject<{
        /** The top-level space of `parent`; 2.138.0: its older spelling, `''` for a step of Root's plans. */
        top: z.ZodUnion<[z.ZodString, z.ZodLiteral<"">]>;
        /** 2.138.0. The space whose plan the step is in, at any depth (`[]` is Root): the space `spaces.states` was asked about. */
        parent: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
        module: z.ZodString;
        id: z.ZodString;
        title: z.ZodCatch<z.ZodString>;
        after: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
        plan: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        state: z.ZodEnum<[string, ...string[]]>;
        why: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        space: string[] | null;
        why: string;
        title: string;
        after: string[];
        module: string;
        plan: string | null;
        state: string;
        top: string;
        parent?: string[] | undefined;
    }, {
        id: string;
        module: string;
        state: string;
        top: string;
        space?: string[] | null | undefined;
        why?: string | undefined;
        title?: unknown;
        after?: string[] | undefined;
        plan?: string | null | undefined;
        parent?: unknown;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    steps: {
        id: string;
        space: string[] | null;
        why: string;
        title: string;
        after: string[];
        module: string;
        plan: string | null;
        state: string;
        top: string;
        parent?: string[] | undefined;
    }[];
    root: {
        parent: "off" | "stopped" | "on" | null;
    };
    states: {
        space: string[];
        why: string;
        turn: "done" | "aside" | "you" | "idle" | "agent" | "blocked" | null;
        state: string;
        left: "paused" | "stalled" | null;
        parent: "off" | "stopped" | "on" | null;
        finished: boolean;
        watched: number;
        turnWhy: string;
    }[];
}, {
    states: {
        space: string[];
        state: string;
        why?: string | undefined;
        turn?: unknown;
        left?: unknown;
        parent?: "off" | "stopped" | "on" | null | undefined;
        finished?: boolean | undefined;
        watched?: number | undefined;
        turnWhy?: unknown;
    }[];
    steps?: {
        id: string;
        module: string;
        state: string;
        top: string;
        space?: string[] | null | undefined;
        why?: string | undefined;
        title?: unknown;
        after?: string[] | undefined;
        plan?: string | null | undefined;
        parent?: unknown;
    }[] | undefined;
    root?: {
        parent?: "off" | "stopped" | "on" | null | undefined;
    } | undefined;
}>;
export type SpacesStatesResult = z.infer<typeof spacesStatesResult>;
/**
 * The edits of one link. `add`: a new link (or, for a blocks link there already with `stacked` given, only its stacked
 * mark). `remove`: away, whoever made it — the person's alone for a link the person made. `take-back`: remove an
 * agent's link (refused for the person's). `keep`: make an agent's link the person's (its `by` cleared). `stack`,
 * `unstack`: a blocks link's "start on an unmerged branch" mark.
 */
export declare const SPACE_LINK_ACTS: readonly ["add", "remove", "take-back", "keep", "stack", "unstack"];
export type SpaceLinkAct = (typeof SPACE_LINK_ACTS)[number];
/** The acts an agent may ask through a module's server: never `keep` or `take-back`, which are the person's verdicts on an agent's link. */
export declare const AGENT_LINK_ACTS: readonly SpaceLinkAct[];
/**
 * `spaces.link`'s params: the act, the link's ends and kind (a shares link either way round). `stacked` with `add` of a
 * blocks link. `why`: one line the person reads beside an agent's link. `token`: from a SERVER only, the place token of
 * the conversation the edit is for (the agent's); a page passes none (the person's).
 */
export declare const spacesLinkParams: z.ZodEffects<z.ZodObject<{
    act: z.ZodEnum<["add", "remove", "take-back", "keep", "stack", "unstack"]>;
    from: z.ZodArray<z.ZodString, "many">;
    to: z.ZodArray<z.ZodString, "many">;
    kind: z.ZodEnum<["blocks", "shares"]>;
    stacked: z.ZodOptional<z.ZodBoolean>;
    why: z.ZodOptional<z.ZodString>;
    token: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    kind: "blocks" | "shares";
    to: string[];
    act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
    from: string[];
    why?: string | undefined;
    token?: string | undefined;
    stacked?: boolean | undefined;
}, {
    kind: "blocks" | "shares";
    to: string[];
    act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
    from: string[];
    why?: string | undefined;
    token?: string | undefined;
    stacked?: boolean | undefined;
}>, {
    kind: "blocks" | "shares";
    to: string[];
    act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
    from: string[];
    why?: string | undefined;
    token?: string | undefined;
    stacked?: boolean | undefined;
}, {
    kind: "blocks" | "shares";
    to: string[];
    act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
    from: string[];
    why?: string | undefined;
    token?: string | undefined;
    stacked?: boolean | undefined;
}>;
/** - `changed`: done. `unchanged`: it was so already. `declined`: the host would not, and `why` says why. */
export declare const SPACE_EDIT_OUTCOMES: readonly ["changed", "unchanged", "declined"];
export type SpaceEditOutcome = (typeof SPACE_EDIT_OUTCOMES)[number];
/** An edit's answer: what came of it, why in words (always for `declined`), and the link's key when there is one. */
export declare const spacesLinkResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["changed", "unchanged", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
    key: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    key: string | null;
    outcome: "declined" | "changed" | "unchanged";
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    key?: string | null | undefined;
}>, {
    why: string;
    key: string | null;
    outcome: "declined" | "changed" | "unchanged";
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    key?: string | null | undefined;
}>;
export type SpacesLinkResult = z.infer<typeof spacesLinkResult>;
/** The words an edit is declined with before the host looks at the links. */
export declare const SPACE_EDIT_SAYS: {
    readonly noPress: "Nothing was changed: this takes your press in the module’s page, just before.";
    readonly pageToken: "Nothing was changed: a page edits for the person, and passes no conversation’s token.";
    readonly noToken: "Nothing was changed: a module’s server edits a link only for an agent’s conversation, whose place token it passes.";
    readonly noPlace: "Nothing was changed: Kehikot does not know the conversation that token names.";
    readonly agentAct: "Nothing was changed: keeping or taking back an agent’s link is the person’s, in the page.";
    readonly personsLink: "That link is the person’s; only they remove it.";
    readonly notAgents: "That link is yours already.";
    readonly serverParent: "Nothing was changed: whether a parent space runs its sub-spaces is the person’s switch, in the page.";
    /** 2.161.0. */
    readonly serverUnqueue: "Nothing was cancelled: cancelling a waiting start is the person’s, by their press in the page.";
};
/** Where a `spaces.link` call came from, as the host knows it: a page (and whether the person pressed just before), or a server (and whether the token names a conversation it knows). */
export type SpaceEditFrom = {
    kind: 'page';
    pressed: boolean;
} | {
    kind: 'server';
    placed: boolean;
};
/**
 * THE RULE for who may ask an edit, before any link is looked at: null when the call may go on (and is then the
 * person's from a page, an agent's from a server), else the words it is declined with. A page: no token, and the
 * person's fresh press. A server: a token naming a conversation the host knows, and only `AGENT_LINK_ACTS`. Pure.
 */
export declare function spaceLinkCallRefusal(from: SpaceEditFrom, params: Pick<z.infer<typeof spacesLinkParams>, 'act' | 'token'>): string | null;
/**
 * Whether an act may touch an existing link, by whose it is: an agent never removes the person's link; `take-back`
 * and `keep` are only for an agent's link. Null when it may; else the words. `byAgent`: the call is an agent's. Pure.
 */
export declare function spaceLinkOwnerRefusal(act: SpaceLinkAct, link: {
    by?: unknown;
} | null, byAgent: boolean): string | null;
/** `spaces.parent`: one space (`[]`: the project itself) runs its sub-spaces, or they work with the person directly. */
export declare const spacesParentParams: z.ZodObject<{
    space: z.ZodArray<z.ZodString, "many">;
    runs: z.ZodBoolean;
}, "strip", z.ZodTypeAny, {
    space: string[];
    runs: boolean;
}, {
    space: string[];
    runs: boolean;
}>;
/** Its answer: what came of it and, for a no, why; `mark` is what is in force after. */
export declare const spacesParentResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["changed", "unchanged", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
    mark: z.ZodDefault<z.ZodNullable<z.ZodEnum<["on", "off", "stopped"]>>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
    mark: "off" | "stopped" | "on" | null;
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    mark?: "off" | "stopped" | "on" | null | undefined;
}>, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
    mark: "off" | "stopped" | "on" | null;
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    mark?: "off" | "stopped" | "on" | null | undefined;
}>;
export type SpacesParentResult = z.infer<typeof spacesParentResult>;
/**
 * The methods of the spaces' map that only a page asks, and only on the person's fresh press: never in
 * `SERVER_METHODS`, so never for an agent. 2.161.0: and `spaces.unqueue`, the person's cancel of a waiting start.
 */
export declare const SPACE_PRESSED_METHODS: readonly ["spaces.parent", "spaces.unqueue"];
export type SpacePressedMethod = (typeof SPACE_PRESSED_METHODS)[number];
/**
 * 2.161.0. THE RULE for a method of `SPACE_PRESSED_METHODS`, the same for each: null when the call may go on (a page,
 * on the person's fresh press), else the words it is declined with — `noPress` for a page without the press, the
 * method's own words for a server (an agent's, which never may). Pure.
 */
export declare function spacePressRefusal(from: SpaceEditFrom, method: SpacePressedMethod): string | null;
/**
 * 2.144.0. `spaces.create`: a new space, called `name`, made IN the space `space` — `[]` is Root, so a top-level space
 * — at any depth, by the one rule `edit_space`'s create follows. `after`: the sibling it goes right after, `null` for
 * first, absent for last. The HOST makes the new space's id (`spaceIdFor`) and its folder, and is the tree's only
 * writer; a module asks, from its page, on the person's press. Under `parts:set`, the capability for edits of the tree
 * (`parts.set` is the same edit one level down, kept for older modules).
 *
 * 2.159.0: `summary`, what the new space provides in at most `LIMITS.SPACE_SUMMARY_WORDS` words (`space-summary.ts`).
 * Optional on the wire, so a module built before it still parses, but a host from 2.159.0 declines a create without
 * one, saying `summaryRefusal`'s words: every new space has a summary.
 */
export declare const spacesCreateParams: z.ZodObject<{
    space: z.ZodArray<z.ZodString, "many">;
    name: z.ZodString;
    after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    summary: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    space: string[];
    after?: string | null | undefined;
    summary?: string | undefined;
}, {
    name: string;
    space: string[];
    after?: string | null | undefined;
    summary?: string | undefined;
}>;
/**
 * What came of a `spaces.create`. `changed`: the space is made and `space` is its whole path of ids (the parent's,
 * then the new id). `declined`: the host will not (no such space to make it in, the tree is full or too deep, an
 * `after` that is no sibling, not now), and `why` says so; `space` is null.
 */
export declare const spacesCreateResult: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["changed", "declined"]>;
    space: z.ZodDefault<z.ZodNullable<z.ZodArray<z.ZodString, "many">>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    space: string[] | null;
    why: string;
    outcome: "declined" | "changed";
}, {
    outcome: "declined" | "changed";
    space?: string[] | null | undefined;
    why?: string | undefined;
}>, {
    space: string[] | null;
    why: string;
    outcome: "declined" | "changed";
}, {
    outcome: "declined" | "changed";
    space?: string[] | null | undefined;
    why?: string | undefined;
}>, {
    space: string[] | null;
    why: string;
    outcome: "declined" | "changed";
}, {
    outcome: "declined" | "changed";
    space?: string[] | null | undefined;
    why?: string | undefined;
}>;
export type SpacesCreateResult = z.infer<typeof spacesCreateResult>;
