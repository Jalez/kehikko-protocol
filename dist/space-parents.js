import { alsoUnderOf, spaceIdsById, spaceIdsOf } from './spaces.js';
import { inSubtree, nodeOf, rooted, sameSpace } from './subtree.js';
const rootedOf = (tree) => (Array.isArray(tree) ? rooted(tree) : tree);
/**
 * Every parent of the space at `ids` (a home path, or a path through a parent it is also listed under), each by its
 * home steps: its home parent first (`[]` for Root, whose child a top-level space is), then each other parent in the
 * order it lists them. `[]` for Root, which has no parent, and for a space the tree does not have. Pure.
 */
export function parentsOf(tree, ids) {
    const node = nodeOf(rootedOf(tree), ids);
    if (!node || node.ids.length === 0)
        return [];
    return [node.path.slice(0, -1), ...(node.alsoUnder ?? [])].map((steps) => steps.map((step) => ({ ...step })));
}
/**
 * Every path of ids by which the space at `ids` is reached from the top: its home path first, then each through a
 * parent it is listed under, at any depth (a parent of a parent counts too). `[]` when the tree does not have it;
 * `[[]]` for Root. Pure.
 */
export function placesOf(tree, ids) {
    const root = rootedOf(tree);
    const home = nodeOf(root, ids)?.ids;
    if (!home)
        return [];
    if (home.length === 0)
        return [[]];
    const key = home.join('/');
    const out = [];
    const go = (at, path) => {
        for (const child of at.children) {
            const here = [...path, child.id];
            if (child.ids.join('/') === key)
                out.push(here);
            go(child, here);
        }
    };
    go(root, []);
    /* Home first: it is the one place made without `also` on the way. */
    return out.sort((a, b) => Number(a.join('/') !== key) - Number(b.join('/') !== key));
}
/**
 * THE RULE for "in this space or below", through every parent: whether `candidate` is the space `view` names or under
 * it by any path (`placesOf`), where `inSubtree` reads the home path alone. A candidate the tree does not have is read
 * by its ids as given. Root holds everything. Pure.
 */
export function inAnySubtree(tree, view, candidate) {
    if (inSubtree(view, candidate))
        return true;
    const root = rootedOf(tree);
    const home = nodeOf(root, view)?.ids;
    return placesOf(root, candidate).some((path) => inSubtree(view, path) || (home !== undefined && inSubtree(home, path)));
}
/** `inAnySubtree` and not the space itself: what a parent's conversation reaches through every parent. Pure. */
export function strictlyBelowAny(tree, view, candidate) {
    const root = rootedOf(tree);
    const one = nodeOf(root, view)?.ids ?? spaceIdsOf(view);
    const two = nodeOf(root, candidate)?.ids ?? spaceIdsOf(candidate);
    return !sameSpace(one, two) && inAnySubtree(root, view, candidate);
}
/**
 * THE cycle rule: whether `to` is the space `from` or anywhere under it, by any parent. A space may be put under a
 * parent (moved there, or also listed there) only when this is false for (space, parent): otherwise it would be its
 * own ancestor. Pure.
 */
export function reaches(tree, from, to) {
    const root = rootedOf(tree);
    const start = nodeOf(root, from);
    const goal = nodeOf(root, to)?.ids.join('/') ?? spaceIdsOf(to).join('/');
    if (!start)
        return false;
    if (start.ids.join('/') === goal)
        return true;
    let found = false;
    const go = (at) => {
        for (const child of at.children) {
            if (found)
                return;
            if (child.ids.join('/') === goal)
                found = true;
            else
                go(child);
        }
    };
    go(start);
    return found;
}
/**
 * The parents a stored `alsoUnder` names that are spaces of the tree, each by its home path of ids, in its order:
 * an id naming none or several spaces, the space itself or its home parent is left out. What a host shows and edits. Pure.
 */
export function alsoParentsOf(tree, node, home) {
    const out = [];
    for (const id of alsoUnderOf(node)) {
        const at = spaceIdsById(tree, id);
        if (!at || id === node.id || at.join('/') === home.slice(0, -1).join('/'))
            continue;
        out.push(at);
    }
    return out;
}
