import { type SpaceLike, type SpaceNode, type SpaceStep } from './spaces.js';
import { type SubtreeNode } from './subtree.js';
/**
 * 2.159.0. A space with more than one parent (docs/space-parents.md).
 *
 * A space has ONE home: the parent it is a child of in the tree. Its folder and worktree, its `.kehikot` place, its
 * path of ids and the path tools print are the home's. It may also be listed under other parents
 * (`SpaceNode.alsoUnder`, their ids), and in each it is shown as a sub-space: the SAME space, same id, kehikko,
 * sessions and tracker items, never a copy. `rooted` places it under every parent (marked `also`), `findSpace` and
 * `nodeOf` take a path through any of them and answer with the home, and the helpers here answer the questions a
 * second parent raises, the same at every depth. Pure; ids only.
 */
/** A tree, or one already rooted (`rooted`), as every helper here takes it. */
type Tree = readonly SpaceNode[] | SubtreeNode;
/**
 * Every parent of the space at `ids` (a home path, or a path through a parent it is also listed under), each by its
 * home steps: its home parent first (`[]` for Root, whose child a top-level space is), then each other parent in the
 * order it lists them. `[]` for Root, which has no parent, and for a space the tree does not have. Pure.
 */
export declare function parentsOf(tree: Tree, ids: SpaceLike | null | undefined): SpaceStep[][];
/**
 * Every path of ids by which the space at `ids` is reached from the top: its home path first, then each through a
 * parent it is listed under, at any depth (a parent of a parent counts too). `[]` when the tree does not have it;
 * `[[]]` for Root. Pure.
 */
export declare function placesOf(tree: Tree, ids: SpaceLike | null | undefined): string[][];
/**
 * THE RULE for "in this space or below", through every parent: whether `candidate` is the space `view` names or under
 * it by any path (`placesOf`), where `inSubtree` reads the home path alone. A candidate the tree does not have is read
 * by its ids as given. Root holds everything. Pure.
 */
export declare function inAnySubtree(tree: Tree, view: SpaceLike | null | undefined, candidate: SpaceLike | null | undefined): boolean;
/** `inAnySubtree` and not the space itself: what a parent's conversation reaches through every parent. Pure. */
export declare function strictlyBelowAny(tree: Tree, view: SpaceLike | null | undefined, candidate: SpaceLike | null | undefined): boolean;
/**
 * THE cycle rule: whether `to` is the space `from` or anywhere under it, by any parent. A space may be put under a
 * parent (moved there, or also listed there) only when this is false for (space, parent): otherwise it would be its
 * own ancestor. Pure.
 */
export declare function reaches(tree: Tree, from: SpaceLike | null | undefined, to: SpaceLike | null | undefined): boolean;
/**
 * The parents a stored `alsoUnder` names that are spaces of the tree, each by its home path of ids, in its order:
 * an id naming none or several spaces, the space itself or its home parent is left out. What a host shows and edits. Pure.
 */
export declare function alsoParentsOf(tree: readonly SpaceNode[], node: SpaceNode, home: readonly string[]): string[][];
export {};
