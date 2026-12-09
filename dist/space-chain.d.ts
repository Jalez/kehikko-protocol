import type { LinkAsk, PlanSpaceEdge, SpacePlans } from './space-links.js';
import { type SpaceNode } from './spaces.js';
import { type SubtreeNode } from './subtree.js';
/**
 * 2.145.0. A space's sub-spaces as an ordered chain to "done" (Jalez/kehikko#579): sub-space-driven work favours a
 * linear path, each sub-space after the one before it, ending in the one whose completion means the parent is done;
 * parallel branches are the exception. THE ONE reading of that chain, the same at Root (`[]`) and at every depth, for
 * every host and module (the host's my_place, Inbox and running of sub-spaces; the Map's drawing).
 *
 * There is ONE relation between spaces — "after" — held in two places the protocol already reads as one: blocks links
 * (`space-links.ts`, from → to: `to` comes after `from`) and the order of one plan's steps (`PlanSpaceEdge`, a step being
 * a child space since 2.138.0). `chainEdges` is their union, as `linkRefusal` takes it; nothing here keeps a second set.
 *
 * An edge between two spaces deeper in the subtree counts between the two children of the space it runs across
 * (`auth/login/a` blocks `auth/signup` puts Sign-up after Login in Auth's chain), so a chain reads the same at every
 * level. Pure; ids compared, never names.
 */
/** The "after" edges of a project: its blocks links and its plans' order, one list. */
export declare function chainEdges(links: readonly LinkAsk[], plans: Pick<SpacePlans, 'edges'> | null | undefined): PlanSpaceEdge[];
/** One sub-space with no "after" edge to or from any sibling, and where it would go: after `after` (null: it would start the chain). */
export interface Unconnected {
    space: string[];
    after: string[] | null;
}
/** A space's chain, as `chainOf` reads it. Every path is a whole path of ids, root first. */
export interface SpaceChain {
    /** The space read. */
    space: string[];
    /** Its sub-spaces in chain order: each after everything it comes after; ties (and a loop, which a host refuses to make) in tree order. */
    order: string[][];
    /** For each sub-space (by `order`'s index), the siblings it comes directly after. */
    after: string[][][];
    /** Sub-spaces linked to no sibling, each with where it would fit; empty when the space has fewer than two sub-spaces. */
    unconnected: Unconnected[];
    /** The first sub-space in `order` that is not done and all of whose predecessors are done: what runs next. Null when none is. */
    next: string[] | null;
    /** The space's own "done" by its chain: every last link (a sub-space nothing comes after) done. Null with no sub-spaces. */
    done: boolean | null;
}
/**
 * THE RULE for a space's chain: its sub-spaces ordered by the "after" edges (`chainEdges`) that run between them (an edge
 * deeper in the subtree lifted to the two children it runs across), which are unconnected and where each would go (after
 * the chain's last link, then after one another, in tree order), what is next (the first not done whose predecessors are
 * all done) and whether the space is done by it (every last link done). `isDone` says whether a space is done (its state,
 * `spaceStateOf`, is `done`); a space it does not know is not done. Null when the tree has no such space. Pure.
 * 2.156.0: takes the tree rooted (`rooted`) as `nodeOf` does, so a caller asking about many spaces roots it once.
 */
export declare function chainOf(tree: readonly SpaceNode[] | SubtreeNode, edges: readonly PlanSpaceEdge[], space: readonly string[], isDone: (ids: readonly string[]) => boolean): SpaceChain | null;
/**
 * What a space's conversation (my_place, the Inbox) is told of its chain's next step: "Next up: Auth › Login
 * (auth/login), …" or that its chain is done. Null with no sub-spaces, or when nothing can start (every one left waits
 * on one not done, or is under way already).
 */
export declare function nextUpLine(tree: readonly SpaceNode[], chain: SpaceChain | null): string | null;
/**
 * The sub-spaces linked to no sibling, each with the one-line suggestion of where it belongs in the chain. A
 * suggestion, never forced: a piece that truly does not depend on the others may run beside them, said why. Null when
 * every sub-space is linked (or there are fewer than two).
 */
export declare function unconnectedLine(tree: readonly SpaceNode[], chain: SpaceChain | null): string | null;
