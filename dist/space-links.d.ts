import { z } from './zod.js';
import { type SpaceNode } from './spaces.js';
import type { StepTurn } from './step-status.js';
/**
 * 2.121.0. Links between spaces: what a project's plan cannot say about how its spaces relate. A host keeps
 * them in ONE committed file per project (`.kehikot/host/space-links.json`), written only by the host, and
 * draws them on its Spaces Map. Shapes and rules only — the file, the tools and the drawing are the host's.
 * Design notes: docs/space-links.md.
 *
 * Each relation has exactly one source of truth. The order of the steps of one plan belongs to the plan
 * (`planStepSchema.after`): a host draws it and never copies it, and refuses a link between two spaces that are
 * both steps of the same plan. A link holds everything else: blocks across epics, to a space that has no
 * step, between a step's space and a space that is none, and every shares link. A loop is looked for over
 * the union of both (`linkRefusal`).
 */
/** The two kinds of link. `blocks` runs from → to: `to` waits until `from` is done. `shares` has no direction. */
export declare const SPACE_LINK_KINDS: readonly ["blocks", "shares"];
export type SpaceLinkKind = (typeof SPACE_LINK_KINDS)[number];
/**
 * What `shares` MEANS, said once, here. Every host, door and note that says what a shares link does says
 * these words; a change of meaning is a change of this sentence and nothing else.
 */
export declare const SHARES_MEANS = "Two spaces that share are kept informed of each other, may read each other\u2019s work, and are drawn as related; sharing never makes anything wait.";
/** What `blocks` means, in the same place. */
export declare const BLOCKS_MEANS = "A space that blocks another is done before the other starts: the other waits for it.";
/** Both meanings, by kind. */
export declare const SPACE_LINK_MEANS: Record<SpaceLinkKind, string>;
/**
 * Sibling sub-spaces share by RULE, without a link: two spaces with the same parent are kept informed of each
 * other (`sharesOf`). Not stored and not drawn — a line between every two siblings would be n² lines. Top-level
 * spaces are not siblings in this sense: they share only by a link.
 */
export declare const SIBLINGS_SHARE = true;
/** Who made a link, when an agent did: the module it came through and that module's name. Absent: the person's. */
export declare const spaceLinkBySchema: z.ZodObject<{
    module: z.ZodString;
    name: z.ZodCatch<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    module: string;
}, {
    module: string;
    name?: unknown;
}>;
export type SpaceLinkBy = z.infer<typeof spaceLinkBySchema>;
/**
 * One link. `from` and `to` are paths of space ids, root first. `at`: when it was made. `by`: the agent's
 * module that made it; absent for the person's (and for one the person kept). A shares link is stored once,
 * its ends in order (`normalLink`).
 */
export declare const spaceLinkSchema: z.ZodObject<{
    from: z.ZodArray<z.ZodString, "many">;
    to: z.ZodArray<z.ZodString, "many">;
    kind: z.ZodEnum<["blocks", "shares"]>;
    at: z.ZodString;
    by: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        module: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        module: string;
    }, {
        module: string;
        name?: unknown;
    }>>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    kind: "blocks" | "shares";
    to: string[];
    from: string[];
    by?: {
        name: string;
        module: string;
    } | undefined;
}, {
    at: string;
    kind: "blocks" | "shares";
    to: string[];
    from: string[];
    by?: unknown;
}>;
export type SpaceLink = z.infer<typeof spaceLinkSchema>;
/** The file's version. A file of another version does not parse: a host leaves it alone and says so. */
export declare const SPACE_LINKS_VERSION = 1;
/**
 * `.kehikot/host/space-links.json`. Read one link at a time: a link a reader cannot read (a kind a later
 * version added, a path that is no path) is left out, never the file. A file that is not this shape at all
 * does not parse, and a host then shows no links, says why, and never writes over it.
 */
export declare const spaceLinksFileSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    links: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        kind: "blocks" | "shares";
        to: string[];
        from: string[];
        by?: {
            name: string;
            module: string;
        } | undefined;
    }[], unknown>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    version: z.ZodLiteral<1>;
    links: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        kind: "blocks" | "shares";
        to: string[];
        from: string[];
        by?: {
            name: string;
            module: string;
        } | undefined;
    }[], unknown>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    version: z.ZodLiteral<1>;
    links: z.ZodEffects<z.ZodCatch<z.ZodArray<z.ZodUnknown, "many">>, {
        at: string;
        kind: "blocks" | "shares";
        to: string[];
        from: string[];
        by?: {
            name: string;
            module: string;
        } | undefined;
    }[], unknown>;
}, z.ZodTypeAny, "passthrough">>;
export type SpaceLinksFile = z.infer<typeof spaceLinksFileSchema>;
/** The file with no links in it, as a host writes it first. */
export declare const emptySpaceLinks: () => SpaceLinksFile;
/** A link as it is stored: a shares link with its ends in order (the smaller path first), a blocks link as given. */
export declare function normalLink<T extends Pick<SpaceLink, 'from' | 'to' | 'kind'>>(link: T): T;
/** One key per link, the same for both ends of a shares link: `blocks:auth/login>auth/docs`. */
export declare function linkKey(link: Pick<SpaceLink, 'from' | 'to' | 'kind'>): string;
/** Whether one path is the other's ancestor or descendant (or the same). */
export declare const pathsNest: (a: readonly string[], b: readonly string[]) => boolean;
/** A blocks edge from a plan (`after`), read through the spaces its steps were started in: `from` is done before `to`. */
export interface PlanSpaceEdge {
    from: readonly string[];
    to: readonly string[];
}
/** A step of a plan that has a space, for the refusal that sends a plan's order back to the plan. */
export interface PlanStepSpace {
    space: readonly string[];
    /** The plan it is a step of: a key two steps of one plan share. */
    plan: string;
    /** The plan in words: `Auth's plan in Journeys`. */
    said: string;
    /** The module's tool that orders the plan's steps, when it says one: `set_dependency`. */
    tool?: string;
}
/** What the plans say, for `linkRefusal`: their order as space edges, and which spaces are steps of which plan. */
export interface SpacePlans {
    edges: readonly PlanSpaceEdge[];
    steps?: readonly PlanStepSpace[];
}
/** A link asked for: its ends and kind. */
export type LinkAsk = Pick<SpaceLink, 'from' | 'to' | 'kind'>;
/**
 * The loop a new blocks link would close, as the names of the spaces around it, starting and ending at the
 * link's `to`: `[Login, Docs, Login]` for "Docs blocks Login" when Login already blocks Docs. Null when none.
 * Depth-first over the union of `edges` (links and plans' order), bounded by the edges given.
 */
export declare function loopOf(edges: readonly PlanSpaceEdge[], next: Pick<LinkAsk, 'from' | 'to'>): string[][] | null;
/** How the refusals say a space: its name, else its id. */
export type SpaceNamer = (ids: readonly string[]) => string;
/**
 * THE RULE for a new link: why it is refused, in words a person or an agent reads, or null when it may be made.
 * In order: an end that is no space; a link to itself; between a space and one it holds or is held by; the
 * same link again (a shares link either way round); two steps of one plan (their order is the plan's); more
 * than `LIMITS.SPACE_LINKS` links, or `LIMITS.SPACE_BLOCKS_INTO` blocks into one space; and a blocks link
 * that would close a loop over the links and the plans' order together, the loop named. Pure.
 */
export declare function linkRefusal(links: readonly LinkAsk[], plans: SpacePlans, tree: readonly SpaceNode[], next: LinkAsk): string | null;
/** One space another shares with, and how: by a `link`, or as a `sibling` (by rule, undrawn). */
export interface SharedSpace {
    space: string[];
    how: 'link' | 'sibling';
}
/**
 * The spaces `space` shares with: every shares link with it at either end, then its siblings (the other
 * children of its parent; none for a top-level space), each once — a sibling linked as well is said as a
 * link. A link to a space the tree no longer has is left out. Pure.
 */
export declare function sharesOf(tree: readonly SpaceNode[], links: readonly LinkAsk[], space: readonly string[]): SharedSpace[];
/** The spaces whose blocks links hold `space`: every blocks link into it, by its `from`. Plans' order is the host's to add. */
export declare function blockersOf(links: readonly LinkAsk[], space: readonly string[]): string[][];
/** The states a space is drawn in, each with what it means. */
export declare const SPACE_STATES: {
    readonly you: "Needs you: a conversation here waits for you.";
    readonly working: "Working: a conversation here is at work.";
    readonly blocked: "Blocked: it waits for a space that is not done.";
    readonly ready: "Ready: nothing holds it, and nobody is on it yet.";
    readonly idle: "Idle: nobody is on it, and it waits for nothing.";
    readonly done: "Done: its step is done, or its change is merged.";
};
export type SpaceState = keyof typeof SPACE_STATES;
export declare const SPACE_STATE_NAMES: SpaceState[];
/** The word for a state, as a badge's tooltip and spoken name say it. */
export declare const SPACE_STATE_WORDS: Record<SpaceState, string>;
/**
 * The icon each state is drawn with, by its Lucide name. A badge is the icon alone; its word
 * (`SPACE_STATE_WORDS`) is its tooltip and its spoken name. Never colour alone.
 */
export declare const STATE_ICONS: Record<SpaceState, string>;
/**
 * What one live conversation placed in the space says now, as the host's Inbox and facts read it. `finished`: it ended
 * its turn (told done); `stalled` (2.188.0): its turn stopped without finishing (`STALLED_EVENT`), which needs the person
 * as `waits` does.
 */
export type SpaceSessionState = 'waits' | 'stalled' | 'working' | 'finished' | 'asleep' | 'unknown';
/** What `spaceStateOf` reads for one space. */
export interface SpaceStateInput {
    /** The live conversations placed in it: what each says now. */
    sessions: readonly SpaceSessionState[];
    /** Its step's turn (`turnOf`), when it is a step's space or a step not started yet. */
    turn?: StepTurn | null;
    /** The names of the spaces its blocks links wait for that are not done. A space whose state is not known counts as not done. */
    waitsFor: readonly string[];
    /** Its checkout's change is merged, as the tracker reading says. Unknown is false. */
    merged?: boolean;
    /** It had blocks links into it, every one done now: free to start. */
    freed?: boolean;
}
/**
 * THE RULE: what state one space is drawn in, and why in words. The first that holds:
 *
 * 1. a conversation in it waits for the person, or stopped without finishing → `you`;
 * 2. a conversation in it is working → `working`;
 * 3. its step is done, or its change is merged → `done`;
 * 4. its step's turn: `you` → `you`, `agent` → `working`, `blocked` → `blocked`, `aside` → `idle`;
 * 5. a space it waits for by a link is not done → `blocked`;
 * 6. it is a step nobody is on (`idle`), or a space whose blocks are all done → `ready`;
 * 7. otherwise → `idle`.
 *
 * The worst of the sessions first, then the step's turn, then the links. Facts that are missing never make a
 * space done and never free it: a session that is `asleep` or `unknown` counts for nothing. Pure.
 */
export declare function spaceStateOf(input: SpaceStateInput): {
    state: SpaceState;
    why: string;
};
/**
 * 2.188.0. How the conversations here left a space nobody works on: `paused`, one ended its turn and the space is not
 * done (its work is still open, and nobody is on it); `stalled`, one stopped without finishing. Neither is `done`: a
 * turn that ended is not the space's work finished (that is its step done, its change merged, or the person finishing
 * it). A Map draws each in its own word and sign, apart from `ready` and `done` (`SPACE_STATES` says too little: a
 * paused space is `ready` or `idle` there, a stalled one `you`).
 */
export declare const SPACE_LEFT: {
    readonly paused: "Paused: a conversation here ended its turn, and the work is still open. Nobody is on it.";
    readonly stalled: "Stalled: a conversation here stopped without finishing.";
};
export type SpaceLeft = keyof typeof SPACE_LEFT;
export declare const SPACE_LEFT_NAMES: SpaceLeft[];
/**
 * THE RULE for `SpaceLeft`: none while a conversation here waits for the person or works, or once the space is `done`;
 * else `stalled` when one stopped without finishing, `paused` when one finished its turn; else none. Pure.
 */
export declare function spaceLeftOf(sessions: readonly SpaceSessionState[], state: SpaceState): SpaceLeft | null;
/**
 * The state a folded space is said in, from its sub-spaces' states: `you` if one needs the person, else
 * `working`, else `done` when every one is (and there is one), else `blocked`, else `ready`, else `idle`. Pure.
 */
export declare function summaryStateOf(states: readonly SpaceState[]): SpaceState;
