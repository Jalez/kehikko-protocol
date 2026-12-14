import { z } from './zod.js';
/**
 * Spaces (2.89.0): one nested concept in place of the two fixed levels "epic → parts".
 *
 * A project holds a tree of spaces. A space can hold spaces, to any depth (`LIMITS.SPACE_DEPTH`). The
 * top-level spaces are what the protocol called epics, and their children what it called parts, with
 * the SAME ids: an epic's slug is its top-level space's id, and a part's id is its child space's id.
 * So everything a module keyed by epic or by part keeps resolving.
 *
 * A host goes on filling `context.epic` and `context.parts` for modules that read them, by the one
 * mapping `epicPartsOf` below. A module that knows spaces reads `context.space` and narrows by the
 * subtree with `inSubtree` (`subtree.ts`, 2.137.0: one rule at every depth, Root a node like any other). See
 * docs/spaces.md and docs/subtree.md.
 */
/** A space's id: the class of characters of an epic's slug and a part's id, which are spaces' ids. */
export declare const SPACE_ID: RegExp;
/** One step of a space's path: its id and what a person calls it. */
export declare const spaceStepSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodCatch<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    id: string;
}, {
    id: string;
    name?: unknown;
}>;
export type SpaceStep = z.infer<typeof spaceStepSchema>;
/** A space's path from its top-level space to it, root first: at least one step, at most `LIMITS.SPACE_DEPTH`. */
export declare const spacePathSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    name: z.ZodCatch<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    id: string;
}, {
    id: string;
    name?: unknown;
}>, "many">;
/**
 * A path by ids alone, root first, at least one step: a space that IS a node of the tree (a row, a link's end, a
 * worktree's space, a door argument resolved against the tree). A PLACE takes `spaceRefSchema`, where `[]` is Root.
 */
export declare const spaceIdsSchema: z.ZodArray<z.ZodString, "many">;
/** A space named by its ids, root first, with `[]` for Root: what a door, a method, a place or a stored record carries. */
export declare const spaceRefSchema: z.ZodArray<z.ZodString, "many">;
export type SpaceRef = z.infer<typeof spaceRefSchema>;
/** 2.142.0. A space's path with names, root first, with `[]` for Root: what an Inbox item's place says. */
export declare const spaceRefPathSchema: z.ZodArray<z.ZodObject<{
    id: z.ZodString;
    name: z.ZodCatch<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    id: string;
}, {
    id: string;
    name?: unknown;
}>, "many">;
/**
 * Where the person stands, as `context.space` and a place carry it: the picked space (`id`, the last
 * step of `path`) and its path from the top. `picked` is the ids of the space's CHILDREN the person
 * picked out together — several siblings at once, which "parts" allowed — `[]` (or absent) for the
 * whole space. One picked child is never sent as `picked`: the host stands in that child instead.
 */
export declare const spaceSchema: z.ZodEffects<z.ZodObject<{
    id: z.ZodString;
    path: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodCatch<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
    }, {
        id: string;
        name?: unknown;
    }>, "many">;
    picked: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.166.0. The branch this space works on: its worktree's branch in the project's repository, as the host made it
     * (for its conversation's `my_worktree`, or at a start before that). Absent while the space has no worktree, at
     * Root, in a project with no repository, and from an older host. Dropped, not fatal, when it does not read.
     */
    branch: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    path: {
        name: string;
        id: string;
    }[];
    id: string;
    picked: string[];
    branch?: string | undefined;
}, {
    path: {
        id: string;
        name?: unknown;
    }[];
    id: string;
    picked?: string[] | undefined;
    branch?: unknown;
}>, {
    path: {
        name: string;
        id: string;
    }[];
    id: string;
    picked: string[];
    branch?: string | undefined;
}, {
    path: {
        id: string;
        name?: unknown;
    }[];
    id: string;
    picked?: string[] | undefined;
    branch?: unknown;
}>;
export type Space = z.infer<typeof spaceSchema>;
/** One space of a tree, with the spaces it holds, in their order. */
export interface SpaceNode {
    id: string;
    name: string;
    /**
     * 2.160.0. The ids of the other parents this space is ALSO listed under, besides the one it is a child of here (its
     * home). The same space in each, never a copy: its folder, worktree, ids and path stay the home's. Absent or `[]`:
     * none, as every space was before. Read with `alsoUnderOf`; placed under each parent by `rooted` (`subtree.ts`).
     */
    alsoUnder?: string[];
    children: SpaceNode[];
}
/** 2.160.0. The `alsoUnder` field a node schema spreads in (`spaceMapNodeSchema` too); drop it when empty with `withoutEmptyAlsoUnder`. */
export declare const ALSO_UNDER_FIELD: {
    readonly alsoUnder: z.ZodEffects<z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodUnknown, "many">>>, string[] | undefined, unknown>;
};
/** 2.160.0. A parsed node without an `alsoUnder` key when it lists none, so a tree with no other parents reads as before. */
export declare function withoutEmptyAlsoUnder<T extends {
    alsoUnder?: string[] | undefined;
}>(node: T): T;
/** A space of a tree, recursively. Depth and size are held by `spaceTreeSchema`, not here. */
export declare const spaceNodeSchema: z.ZodType<SpaceNode, z.ZodTypeDef, unknown>;
/** 2.160.0. The ids of the other parents a space is listed under (`SpaceNode.alsoUnder`); `[]` when it says none. Pure. */
export declare function alsoUnderOf(node: {
    alsoUnder?: readonly unknown[] | null;
} | null | undefined): string[];
/** One space listed under a parent other than its home: its node, and its home path of ids. */
export interface AlsoListed<N> {
    node: N;
    ids: string[];
}
/**
 * 2.160.0. Every space listed under another parent (`alsoUnder`), by that parent's home path of ids joined with `/`,
 * in tree order. A parent id counts only when it names exactly one space of the tree (ids a host makes are unique; two
 * older parts may share one, and such an id names no parent), is not the space itself and is not its home parent.
 * Root is no such parent: it holds every space already. Pure.
 */
export declare function alsoListed<N extends {
    id: string;
    alsoUnder?: readonly unknown[];
    children: readonly N[];
}>(tree: readonly N[]): Map<string, AlsoListed<N>[]>;
/**
 * 2.160.0. The home path of ids of the one space a parent id names, or null when it names none or several. What a
 * host resolves an `alsoUnder` entry, or an `addParent`'s parent named by id, with. Pure.
 */
export declare function spaceIdsById(tree: readonly SpaceNode[], id: string): string[] | null;
/**
 * A project's whole tree of spaces, top-level first, in order: at most `LIMITS.SPACES` spaces and
 * `LIMITS.SPACE_DEPTH` levels, and no two siblings sharing an id.
 */
export declare const spaceTreeSchema: z.ZodEffects<z.ZodArray<z.ZodType<SpaceNode, z.ZodTypeDef, unknown>, "many">, SpaceNode[], unknown[]>;
/** Anything a space can be named by: a space, a path of steps, or a path of ids. */
export type SpaceLike = {
    path: readonly {
        id: string;
    }[];
    picked?: readonly string[];
} | readonly {
    id: string;
}[] | readonly string[];
/** The ids of a space's path, root first. Pure. */
export declare function spaceIdsOf(space: SpaceLike | null | undefined): string[];
/** The children picked in a space (`Space.picked`); `[]` for a path. Pure. */
export declare const pickedOf: (space: SpaceLike | null | undefined) => readonly string[];
/** A space's path in words, root first: `Auth › Sign-in › Errors`. A step without a name is said by its id. */
export declare function spaceSaid(path: readonly {
    id: string;
    name?: string;
}[]): string;
/**
 * The id a new space is given from its name: `slugFrom(name)` (or `space`), told apart from every id
 * already in the tree — at every depth, not only among its siblings — so a space a host makes is named
 * by its id alone anywhere in the project. Ids that came from parts of two epics may still repeat;
 * those are told apart by their path. Made once; a rename or a move keeps it.
 */
export declare function spaceIdFor(name: unknown, tree: readonly SpaceNode[]): string;
/** The argument a door takes a space under, beside `project` and `epic`. */
export declare const DOOR_SPACE_ARGUMENT = "space";
/**
 * A `space` door argument, read: a path of ids (`["auth", "sign-in"]`, or `"auth/sign-in"`) or one id
 * (`"sign-in"`), which `findSpace` resolves against the tree. Null when absent or not one of those.
 */
export declare function doorSpace(args: Record<string, unknown>): {
    ids: string[];
} | {
    id: string;
} | null;
/**
 * Which space of a tree a door argument names: its path, steps with names. A path must exist step by
 * step; one id must name exactly one space anywhere in the tree, else the answer says where it is
 * ambiguous and asks for the path. Pure. 2.160.0: a path may go through a parent a space is also listed
 * under (`alsoUnder`): either path names the one space, and the answer is always its HOME path.
 */
export declare function findSpace(tree: readonly SpaceNode[], asked: {
    ids: readonly string[];
} | {
    id: string;
}): {
    ok: true;
    path: SpaceStep[];
} | {
    ok: false;
    why: string;
};
/** The steps of a tree's space at a path of ids, or null when the tree has no such space. Pure. */
export declare function spaceAt(tree: readonly SpaceNode[], ids: readonly string[]): SpaceStep[] | null;
/** A `Space` built from a tree and a path of ids (and children picked), or null when it is not there. Pure. */
export declare function spaceOf(tree: readonly SpaceNode[], ids: readonly string[], picked?: readonly string[]): Space | null;
/**
 * 2.135.0. Every space of a tree, depth first, each with its path of ids from the top: the one walk of a tree of spaces,
 * the same at every depth, so a host and a module walk it alike rather than each with a copy. Works on any tree whose
 * nodes have an `id` and `children` of their own kind (`SpaceNode`, `SpaceMapNode`, a map's nodes). Pure.
 * 2.160.0: each space once, at its home; `rooted` is the walk that shows a space under its other parents too.
 */
export declare function eachSpace<N extends {
    id: string;
    children: readonly N[];
}>(tree: readonly N[], above?: readonly string[]): {
    node: N;
    path: string[];
}[];
/**
 * 2.135.0. A tree of spaces made into another tree of the same shape: `make` is called for each space with its path of
 * ids and its children already made, top-level first, at every depth alike. Pure.
 */
export declare function mapSpaces<N extends {
    id: string;
    children: readonly N[];
}, T>(tree: readonly N[], make: (node: N, path: string[], children: T[]) => T, above?: readonly string[]): T[];
/** The node of a tree at a path of ids, or null. Pure. */
export declare function nodeAt(tree: readonly SpaceNode[], ids: readonly string[]): SpaceNode | null;
/**
 * A place's space, as a place, a jump or a message carries it beside `epic` (2.89.0): a path of ids.
 * It goes with the epic it is in — its first id is the `epic` — so a host before 2.89.0, which strips
 * it, still goes to (or reaches) that epic. 2.150.1: `[]` is Root, a place like any other (`spaceRefSchema`),
 * said with `epic` null.
 */
export declare const placeSpace: z.ZodArray<z.ZodString, "many">;
/** A place's step as the words about it take it: an id, or an id with a name. */
type StepLike = string | {
    id: string;
    name?: string;
};
/**
 * 2.92.0. A place's space in the words agents read (notes, markers, a door's sentences): `space Auth ›
 * Login`, `space Auth (sub-spaces Login + Errors)` for several children picked together, `no space`.
 * Read from `space` (a path of steps or ids) when the place carries one, else from the older `epic` and
 * `parts` by the compatibility mapping read backwards (`spaceFromEpicParts`), so a place from a host or
 * a record before 2.89.0 is said the same way. With `ids`, the path of ids follows in parentheses
 * (`space Auth › Login (auth/login)`), for an agent to pass as a `space` argument. Pure.
 */
export declare function spaceWords(place: {
    epic?: string | null;
    parts?: readonly StepLike[];
    space?: readonly StepLike[] | null;
}, options?: {
    ids?: boolean;
}): string;
export {};
