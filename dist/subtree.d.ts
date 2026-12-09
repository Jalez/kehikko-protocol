import { type SpaceLike, type SpaceNode, type SpaceStep } from './spaces.js';
import type { DoorPlace } from './door.js';
/**
 * 2.137.0. A space's subtree: THE one rule every module and the host share for "a space shows what is specific to
 * it, and its whole subtree nested like the tree; Root shows everything" (docs/subtree.md).
 *
 * Root is a node like any other. `rooted(tree)` puts the project's tree under one node, `Root`, whose path is `[]`,
 * so Root, a top-level space and a space nine deep go through the same code: no helper here has a branch for Root,
 * for the top level or for any depth, and nothing here knows an epic or a part. A space is named by its ids, root
 * first, and `[]` (or `null`) is Root everywhere.
 *
 * - `nodeOf(tree, space)`: the space's node, or null when it is gone.
 * - `walk(node, visit)` / `flatten(node)`: the subtree pre-order, in tree order: the order a view shows it.
 * - `rollUp(node, own, combine)`: the ONE roll-up (latest, counts, states, refs), bottom-up.
 * - `nest(node, own)`: what each space holds itself, nested like the tree; a space holding nothing stays a node.
 * - `inSubtree(view, candidate)` / `strictlyBelow(view, candidate)`: the space itself or anything under it.
 * - `spaceArgument` / `doorSpaceOf(args, tree, place)`: the `space` a door tool takes, read once at the edge.
 *
 * Pure. Ids are compared, never names.
 */
/** What a person calls the root space: the project itself. The one spelling; every module and the host say it. */
export declare const ROOT_SPACE_NAME = "Root";
/** A space named by its ids, root first, with `[]` for Root (`spaces.ts`, where a place takes it too). */
export { spaceRefSchema, type SpaceRef } from './spaces.js';
/** One node of a rooted tree: a space with its whole path. Root is `{ id: '', name: 'Root', ids: [], path: [], depth: 0 }`. */
export interface SubtreeNode {
    /** The space's own id; `''` for Root. */
    id: string;
    name: string;
    /** Its ids, root first; `[]` for Root. */
    ids: string[];
    /** Its steps, root first, with names; `[]` for Root. `spaceSaid(path)` says it. */
    path: SpaceStep[];
    /** How deep it is in the project: Root 0, a top-level space 1. `relDepth` gives the depth under a viewed space. */
    depth: number;
    children: SubtreeNode[];
}
/** The project's tree under its Root node: the one node every helper here starts from. Built by the one walk (`mapSpaces`). Pure. */
export declare function rooted(tree: readonly SpaceNode[]): SubtreeNode;
/**
 * The node of the space named by `space` (a space, a path of steps or ids; `null` or `[]` for Root), from a tree
 * (`spaces.tree`) or a rooted one. Null when the tree has no such space: it moved or was removed. Pure.
 */
export declare function nodeOf(tree: readonly SpaceNode[] | SubtreeNode, space: SpaceLike | null | undefined): SubtreeNode | null;
/** How deep `node` is under the viewed space `view`: 0 for the space itself, 1 for its children. Pure. */
export declare function relDepth(node: Pick<SubtreeNode, 'depth'>, view: Pick<SubtreeNode, 'depth'>): number;
/**
 * Every space of `node`'s subtree, the node itself first, pre-order in tree order: the order a view shows them.
 * `visit` is told each node and its depth under `node`; returning `false` skips that node's children. Pure.
 */
export declare function walk(node: SubtreeNode, visit: (node: SubtreeNode, relDepth: number) => void | false): void;
/** `walk` as a list: each space of the subtree with its depth under `node`, for a list rendering. Pure. */
export declare function flatten(node: SubtreeNode): {
    node: SubtreeNode;
    relDepth: number;
}[];
/**
 * THE roll-up: what a space shows for itself and everything under it. `own(node)` is what the space holds itself;
 * `combine(own, children, node)` is applied bottom-up, `children` being each child's rolled-up result in tree order.
 * The same at every depth, Root included: latest (max), counts (sum), state (all done ⇒ done; any failing ⇒
 * failing), refs (union) are each one `combine`. Pure.
 */
export declare function rollUp<Own, Rolled>(node: SubtreeNode, own: (node: SubtreeNode) => Own, combine: (own: Own, children: Rolled[], node: SubtreeNode) => Rolled): Rolled;
/**
 * Everything the spaces of a subtree hold, in tree order, each value once: the union roll-up (a space's refs, the
 * files it holds). `key` tells two values apart (the value itself by default). Pure.
 */
export declare function unionOf<T>(node: SubtreeNode, own: (node: SubtreeNode) => readonly T[], key?: (value: T) => unknown): T[];
/** What one space holds itself (`own`, null for nothing), with its sub-spaces' the same way, nested like the tree. */
export interface Nested<T> {
    node: SubtreeNode;
    own: T | null;
    children: Nested<T>[];
}
/**
 * What every space of `node`'s subtree holds itself, nested like the tree, in tree order. A space that holds nothing
 * is kept as a node with `own: null`, so a view can still say "nothing here yet" under its heading. Pure; `/serve`'s
 * readers call it with a reader of each space's folder.
 */
export declare function nest<T>(node: SubtreeNode, own: (node: SubtreeNode) => T | null): Nested<T>;
/**
 * THE RULE for "in this space or below": whether `candidate` is the space `view` names or any space under it, at any
 * depth. Root (`null`, `[]`) holds everything, including what has no space. With children picked in `view` (a
 * `Space`'s `picked`), only those children and what is under them are in. Pure; ids only.
 */
export declare function inSubtree(view: SpaceLike | null | undefined, candidate: SpaceLike | null | undefined): boolean;
/** Whether two spaces are the same space (ids only; picked children are not read). Root is `[]`. Pure. */
export declare function sameSpace(a: SpaceLike | null | undefined, b: SpaceLike | null | undefined): boolean;
/**
 * Whether `candidate` is strictly under `view`: in its subtree and not the space itself. What a space's conversation
 * reaches as their parent (its sub-spaces at any depth, never itself). Root's subtree is every space. Picked
 * children are not read: a parent's subtree is all of it. Pure; ids only.
 */
export declare function strictlyBelow(view: SpaceLike | null | undefined, candidate: SpaceLike | null | undefined): boolean;
/** 2.128.0. A space's family in its tree: the path of its parent space, and its direct sub-spaces, in order. */
export interface SpaceFamily {
    /** The parent's steps: `[]` when the parent is Root (a top-level space); null only for Root, which has no parent. */
    parent: SpaceStep[] | null;
    children: SpaceStep[];
}
/**
 * 2.128.0. The parent and the direct sub-spaces of the space at `ids`, at any depth, Root (`[]`) included: what every
 * space's conversation is told of its place. 2.137.0: Root is a node like any other, so `familyOf(tree, [])` is
 * Root's family (no parent; the top-level spaces as its children), and a top-level space's parent is Root, `[]`.
 * Null when the tree has no such space. Pure; ids only. 2.156.0: takes the tree rooted (`rooted`) as `nodeOf` does,
 * so a caller asking about many spaces roots it once.
 */
export declare function familyOf(tree: readonly SpaceNode[] | SubtreeNode, ids: readonly string[]): SpaceFamily | null;
/** @deprecated 2.137.0: `familyOf(tree, [])`, Root being a space like any other. */
export declare function rootFamily(tree: readonly SpaceNode[]): SpaceFamily;
/** @deprecated 2.137.0: `inSubtree`, the same rule under its one name. */
export declare const spaceWithin: typeof inSubtree;
/** @deprecated 2.137.0: `strictlyBelow`, which reads Root (`[]`) as every space's parent the same way. */
export declare const spaceUnder: typeof strictlyBelow;
/**
 * 2.137.0. Which space and module a path into `.kehikot/` is a file of: `.kehikot/spaces/<a>/spaces/<b>/modules/<m>/…`
 * is `{ ids: ['a', 'b'], module: '<m>', rest: '…' }`, and `.kehikot/modules/<m>/…` is Root's. The inverse of
 * `moduleDir(p, id, space)`; readers (owner labels, notes, file opens) use it and never parse such a path by hand.
 * Takes a path relative to the project (`.kehikot/…`) or to `.kehikot` itself; null for anything else, a flat
 * `.kehikot/<m>/` path included. Pure.
 */
export declare function spaceOfKehikotPath(path: string): {
    ids: string[];
    module: string;
    rest: string;
} | null;
/**
 * The JSON-schema property every door tool that is about a space spreads into its `inputSchema.properties`:
 * `space`, a path of ids (`"auth/sign-in"` or `["auth", "sign-in"]`), one id when it names exactly one space, or
 * `[]` (or `"/"`) for Root. The older `epic`, `part` and `parts` are still read by `doorSpaceOf`, never advertised.
 */
export declare const spaceArgument: {
    readonly space: {
        readonly description: string;
        readonly oneOf: readonly [{
            readonly type: "string";
        }, {
            readonly type: "array";
            readonly items: {
                readonly type: "string";
            };
            readonly maxItems: 32;
        }];
    };
};
/** The door arguments `doorSpaceOf` reads besides `space`, in the order it tries them; read, never advertised. */
export declare const SPACE_ALIASES: readonly ["epic", "part", "parts"];
/** What `doorSpaceOf` found: the space's ids and steps, what to call it, and which aliases the call used. */
export type DoorSpace = {
    ok: true;
    ids: string[];
    path: SpaceStep[];
    said: string;
    from: 'arguments' | 'session' | 'root';
    deprecated: string[];
} | {
    ok: false;
    why: string;
};
/**
 * THE RULE for which space a door call is about, read once at the edge: the `space` argument; else the older `epic`
 * with `part`/`parts` (`spaceFromEpicParts`: one part is that child, several are the epic); else the conversation's
 * own place (`DoorPlace.space`, or its epic and parts); else Root. A path must exist step by step and one id must name
 * one space (`findSpace`); `[]` or `"/"` is Root. `deprecated` lists the aliases the call used, so a door can say so.
 * Pure.
 */
export declare function doorSpaceOf(args: Record<string, unknown>, tree: readonly SpaceNode[], place?: Pick<DoorPlace, 'epic' | 'parts' | 'space'> | null): DoorSpace;
