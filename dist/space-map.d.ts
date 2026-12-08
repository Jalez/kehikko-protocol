import { z } from 'zod';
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
 * The `source` in `context.content` when what `spaces.tree`, `spaces.links` or `spaces.states` answer may have changed:
 * a space made, renamed, moved, removed or finished, a link changed, a parent switched or watched, a conversation in a
 * space waiting, working or finishing. `epic` null (any epic). Follow it with `contentStamp(content, { sources:
 * [CONTENT_SPACES] })` and re-read on a difference rather than poll.
 */
export declare const CONTENT_SPACES = "spaces";
/** `spaces.tree`: the whole tree; nothing to ask. */
export declare const spacesTreeParams: z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
/**
 * The project's tree of spaces, top-level first, in order, at every depth (`spaceNodeSchema`; the root is the project
 * itself and no entry), and the spaces the person finished, by path (a space under a finished one is finished with it).
 */
export declare const spacesTreeResult: z.ZodObject<{
    tree: z.ZodArray<z.ZodType<import("./spaces.js").SpaceNode, z.ZodTypeDef, unknown>, "many">;
    finished: z.ZodDefault<z.ZodArray<z.ZodArray<z.ZodString, "many">, "many">>;
}, "strip", z.ZodTypeAny, {
    finished: string[][];
    tree: import("./spaces.js").SpaceNode[];
}, {
    tree: unknown[];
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
 */
export declare const spaceStateRowSchema: z.ZodObject<{
    space: z.ZodArray<z.ZodString, "many">;
    state: z.ZodEnum<[string, ...string[]]>;
    why: z.ZodDefault<z.ZodString>;
    watched: z.ZodDefault<z.ZodNumber>;
    parent: z.ZodDefault<z.ZodNullable<z.ZodEnum<["on", "off", "stopped"]>>>;
    finished: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    space: string[];
    why: string;
    state: string;
    finished: boolean;
    watched: number;
    parent: "off" | "stopped" | "on" | null;
}, {
    space: string[];
    state: string;
    why?: string | undefined;
    finished?: boolean | undefined;
    watched?: number | undefined;
    parent?: "off" | "stopped" | "on" | null | undefined;
}>;
export type SpaceStateRow = z.infer<typeof spaceStateRowSchema>;
/** Every space's state, in tree order; `root`: the project itself as a parent of the top-level spaces, null when not said. */
export declare const spacesStatesResult: z.ZodObject<{
    states: z.ZodArray<z.ZodObject<{
        space: z.ZodArray<z.ZodString, "many">;
        state: z.ZodEnum<[string, ...string[]]>;
        why: z.ZodDefault<z.ZodString>;
        watched: z.ZodDefault<z.ZodNumber>;
        parent: z.ZodDefault<z.ZodNullable<z.ZodEnum<["on", "off", "stopped"]>>>;
        finished: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        space: string[];
        why: string;
        state: string;
        finished: boolean;
        watched: number;
        parent: "off" | "stopped" | "on" | null;
    }, {
        space: string[];
        state: string;
        why?: string | undefined;
        finished?: boolean | undefined;
        watched?: number | undefined;
        parent?: "off" | "stopped" | "on" | null | undefined;
    }>, "many">;
    root: z.ZodDefault<z.ZodObject<{
        parent: z.ZodDefault<z.ZodNullable<z.ZodEnum<["on", "off", "stopped"]>>>;
    }, "strip", z.ZodTypeAny, {
        parent: "off" | "stopped" | "on" | null;
    }, {
        parent?: "off" | "stopped" | "on" | null | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    root: {
        parent: "off" | "stopped" | "on" | null;
    };
    states: {
        space: string[];
        why: string;
        state: string;
        finished: boolean;
        watched: number;
        parent: "off" | "stopped" | "on" | null;
    }[];
}, {
    states: {
        space: string[];
        state: string;
        why?: string | undefined;
        finished?: boolean | undefined;
        watched?: number | undefined;
        parent?: "off" | "stopped" | "on" | null | undefined;
    }[];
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
/** The methods of the spaces' map that only a page asks, and only on the person's fresh press. */
export declare const SPACE_PRESSED_METHODS: readonly ["spaces.parent"];
