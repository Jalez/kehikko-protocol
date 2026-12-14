import { z } from './zod.js';
import { LIMITS } from './limits.js';
import { EPIC_SLUG, slugFrom } from './ids.js';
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
export const SPACE_ID = /*#__PURE__*/ new RegExp(EPIC_SLUG.source);
const spaceId = /*#__PURE__*/ z.string().regex(SPACE_ID, 'a space id is lowercase letters, digits and dashes');
/** One step of a space's path: its id and what a person calls it. */
export const spaceStepSchema = /*#__PURE__*/ z.object({
    id: spaceId,
    name: /*#__PURE__*/ z.string().max(LIMITS.TITLE).catch(''),
});
/** A space's path from its top-level space to it, root first: at least one step, at most `LIMITS.SPACE_DEPTH`. */
export const spacePathSchema = /*#__PURE__*/ z.array(spaceStepSchema).min(1).max(LIMITS.SPACE_DEPTH);
/**
 * A path by ids alone, root first, at least one step: a space that IS a node of the tree (a row, a link's end, a
 * worktree's space, a door argument resolved against the tree). A PLACE takes `spaceRefSchema`, where `[]` is Root.
 */
export const spaceIdsSchema = /*#__PURE__*/ z.array(spaceId).min(1).max(LIMITS.SPACE_DEPTH);
/** A space named by its ids, root first, with `[]` for Root: what a door, a method, a place or a stored record carries. */
export const spaceRefSchema = /*#__PURE__*/ z.array(spaceId).max(LIMITS.SPACE_DEPTH);
/** 2.142.0. A space's path with names, root first, with `[]` for Root: what an Inbox item's place says. */
export const spaceRefPathSchema = /*#__PURE__*/ z.array(spaceStepSchema).max(LIMITS.SPACE_DEPTH);
/**
 * Where the person stands, as `context.space` and a place carry it: the picked space (`id`, the last
 * step of `path`) and its path from the top. `picked` is the ids of the space's CHILDREN the person
 * picked out together — several siblings at once, which "parts" allowed — `[]` (or absent) for the
 * whole space. One picked child is never sent as `picked`: the host stands in that child instead.
 */
export const spaceSchema = /*#__PURE__*/ z
    .object({
    id: spaceId,
    path: spacePathSchema,
    picked: /*#__PURE__*/ z.array(spaceId).max(LIMITS.PARTS).default([]),
    /**
     * 2.166.0. The branch this space works on: its worktree's branch in the project's repository, as the host made it
     * (for its conversation's `my_worktree`, or at a start before that). Absent while the space has no worktree, at
     * Root, in a project with no repository, and from an older host. Dropped, not fatal, when it does not read.
     */
    branch: /*#__PURE__*/ z.string().min(1).max(LIMITS.BRANCH).regex(/^[A-Za-z0-9._/-]+$/).optional().catch(undefined),
})
    .refine((space) => space.path[space.path.length - 1]?.id === space.id, {
    message: "a space's id is the last step of its path",
    path: ['id'],
});
/**
 * 2.160.0. A space's `alsoUnder` as a node carries it: ids only, at most `LIMITS.SPACE_ALSO_UNDER`, read leniently, so
 * a node from an older host (which has none) or with a list that does not read is a space with no other parents.
 * Absent from what a parse returns when there are none.
 */
const alsoUnderField = /*#__PURE__*/ z
    .array(/*#__PURE__*/ z.unknown())
    .optional()
    .catch(undefined)
    .transform((list) => {
    const ids = [...new Set((list ?? []).filter((one) => typeof one === 'string' && SPACE_ID.test(one)))].slice(0, LIMITS.SPACE_ALSO_UNDER);
    return ids.length ? ids : undefined;
});
/** 2.160.0. The `alsoUnder` field a node schema spreads in (`spaceMapNodeSchema` too); drop it when empty with `withoutEmptyAlsoUnder`. */
export const ALSO_UNDER_FIELD = { alsoUnder: alsoUnderField };
/** 2.160.0. A parsed node without an `alsoUnder` key when it lists none, so a tree with no other parents reads as before. */
export function withoutEmptyAlsoUnder(node) {
    if (node.alsoUnder !== undefined)
        return node;
    const { alsoUnder: _none, ...rest } = node;
    return rest;
}
/** A space of a tree, recursively. Depth and size are held by `spaceTreeSchema`, not here. */
export const spaceNodeSchema = /*#__PURE__*/ z.lazy(() => z
    .object({
    id: spaceId,
    name: z.string().max(LIMITS.TITLE).catch(''),
    ...ALSO_UNDER_FIELD,
    children: z.array(spaceNodeSchema).default([]),
})
    .transform(withoutEmptyAlsoUnder));
/** 2.160.0. The ids of the other parents a space is listed under (`SpaceNode.alsoUnder`); `[]` when it says none. Pure. */
export function alsoUnderOf(node) {
    const list = node?.alsoUnder;
    if (!Array.isArray(list))
        return [];
    return [...new Set(list.filter((one) => typeof one === 'string' && SPACE_ID.test(one)))];
}
/**
 * 2.160.0. Every space listed under another parent (`alsoUnder`), by that parent's home path of ids joined with `/`,
 * in tree order. A parent id counts only when it names exactly one space of the tree (ids a host makes are unique; two
 * older parts may share one, and such an id names no parent), is not the space itself and is not its home parent.
 * Root is no such parent: it holds every space already. Pure.
 */
export function alsoListed(tree) {
    const all = eachSpace(tree);
    const out = new Map();
    if (!all.some(({ node }) => alsoUnderOf(node).length))
        return out;
    const found = new Map();
    for (const { node, path } of all)
        found.set(node.id, found.has(node.id) ? null : path);
    for (const { node, path } of all) {
        const home = path.slice(0, -1).join('/');
        for (const parent of alsoUnderOf(node)) {
            const at = found.get(parent);
            if (!at || parent === node.id || at.join('/') === home)
                continue;
            const key = at.join('/');
            const list = out.get(key);
            if (list)
                list.push({ node, ids: path });
            else
                out.set(key, [{ node, ids: path }]);
        }
    }
    return out;
}
/**
 * 2.160.0. The home path of ids of the one space a parent id names, or null when it names none or several. What a
 * host resolves an `alsoUnder` entry, or an `addParent`'s parent named by id, with. Pure.
 */
export function spaceIdsById(tree, id) {
    let found = null;
    for (const { node, path } of eachSpace(tree)) {
        if (node.id !== id)
            continue;
        if (found)
            return null;
        found = path;
    }
    return found;
}
/**
 * A project's whole tree of spaces, top-level first, in order: at most `LIMITS.SPACES` spaces and
 * `LIMITS.SPACE_DEPTH` levels, and no two siblings sharing an id.
 */
export const spaceTreeSchema = /*#__PURE__*/ z
    .array(spaceNodeSchema)
    .superRefine((tree, ctx) => {
    let count = 0;
    const walk = (nodes, depth) => {
        if (depth > LIMITS.SPACE_DEPTH)
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: `spaces nest at most ${LIMITS.SPACE_DEPTH} deep` });
        const seen = new Set();
        for (const node of nodes) {
            count += 1;
            if (seen.has(node.id))
                ctx.addIssue({ code: z.ZodIssueCode.custom, message: `two sibling spaces share the id ${node.id}` });
            seen.add(node.id);
            walk(node.children, depth + 1);
        }
    };
    walk(tree, 1);
    if (count > LIMITS.SPACES)
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `a tree holds at most ${LIMITS.SPACES} spaces` });
});
/** The ids of a space's path, root first. Pure. */
export function spaceIdsOf(space) {
    if (!space)
        return [];
    const steps = Array.isArray(space) ? space : space.path;
    return steps.map((step) => (typeof step === 'string' ? step : step.id));
}
/** The children picked in a space (`Space.picked`); `[]` for a path. Pure. */
export const pickedOf = (space) => space && !Array.isArray(space) ? (space.picked ?? []) : [];
/** A space's path in words, root first: `Auth › Sign-in › Errors`. A step without a name is said by its id. */
export function spaceSaid(path) {
    return path.map((step) => (step.name && step.name.trim() ? step.name : step.id)).join(' › ');
}
/**
 * The id a new space is given from its name: `slugFrom(name)` (or `space`), told apart from every id
 * already in the tree — at every depth, not only among its siblings — so a space a host makes is named
 * by its id alone anywhere in the project. Ids that came from parts of two epics may still repeat;
 * those are told apart by their path. Made once; a rename or a move keeps it.
 */
export function spaceIdFor(name, tree) {
    const taken = [];
    const walk = (nodes) => {
        for (const node of nodes) {
            taken.push(node.id);
            walk(node.children);
        }
    };
    walk(tree);
    const used = new Set(taken);
    const wanted = (typeof name === 'string' ? slugFrom(name.trim().slice(0, LIMITS.TITLE)) : '') || 'space';
    let id = wanted;
    for (let n = 2; used.has(id); n += 1)
        id = `${wanted.slice(0, LIMITS.EPIC_SLUG - 1 - String(n).length)}-${n}`;
    return id;
}
/** The argument a door takes a space under, beside `project` and `epic`. */
export const DOOR_SPACE_ARGUMENT = 'space';
/**
 * A `space` door argument, read: a path of ids (`["auth", "sign-in"]`, or `"auth/sign-in"`) or one id
 * (`"sign-in"`), which `findSpace` resolves against the tree. Null when absent or not one of those.
 */
export function doorSpace(args) {
    const raw = Object.hasOwn(args, DOOR_SPACE_ARGUMENT) ? args[DOOR_SPACE_ARGUMENT] : undefined;
    if (Array.isArray(raw)) {
        const parsed = spaceIdsSchema.safeParse(raw);
        return parsed.success ? { ids: parsed.data } : null;
    }
    if (typeof raw !== 'string' || !raw.trim())
        return null;
    const parts = raw.trim().split('/').map((one) => one.trim()).filter(Boolean);
    if (parts.length > 1) {
        const parsed = spaceIdsSchema.safeParse(parts);
        return parsed.success ? { ids: parsed.data } : null;
    }
    return SPACE_ID.test(parts[0] ?? '') ? { id: parts[0] } : null;
}
/** The steps, with names, of the home path of ids `ids` (every one there). */
function stepsOf(tree, ids) {
    const path = [];
    let level = tree;
    for (const id of ids) {
        const node = level.find((one) => one.id === id);
        path.push({ id: node.id, name: node.name });
        level = node.children;
    }
    return path;
}
/**
 * Which space of a tree a door argument names: its path, steps with names. A path must exist step by
 * step; one id must name exactly one space anywhere in the tree, else the answer says where it is
 * ambiguous and asks for the path. Pure. 2.160.0: a path may go through a parent a space is also listed
 * under (`alsoUnder`): either path names the one space, and the answer is always its HOME path.
 */
export function findSpace(tree, asked) {
    if ('ids' in asked) {
        let path = [];
        let level = tree;
        let listed = null;
        for (const id of asked.ids) {
            let node = level.find((one) => one.id === id);
            if (node)
                path.push({ id: node.id, name: node.name });
            else if (path.length) {
                /* Not a child here: one listed here from its home elsewhere, then the path goes on from its home. */
                listed ??= alsoListed(tree);
                const there = listed.get(spaceIdsOf(path).join('/'))?.find((one) => one.node.id === id);
                if (there) {
                    node = there.node;
                    path = stepsOf(tree, there.ids);
                }
            }
            if (!node) {
                return { ok: false, why: `There is no space ${id} ${path.length ? `in ${spaceSaid(path)}` : 'at the top of this project'}.` };
            }
            level = node.children;
        }
        return { ok: true, path };
    }
    const found = [];
    const walk = (nodes, above) => {
        for (const node of nodes) {
            const here = [...above, { id: node.id, name: node.name }];
            if (node.id === asked.id)
                found.push(here);
            walk(node.children, here);
        }
    };
    walk(tree, []);
    if (found.length === 1)
        return { ok: true, path: found[0] };
    if (found.length === 0)
        return { ok: false, why: `There is no space ${asked.id} in this project.` };
    return {
        ok: false,
        why: `${asked.id} names ${found.length} spaces (${found.map((path) => spaceIdsOf(path).join('/')).join(', ')}). Name it by its path.`,
    };
}
/** The steps of a tree's space at a path of ids, or null when the tree has no such space. Pure. */
export function spaceAt(tree, ids) {
    if (ids.length === 0)
        return null;
    const found = findSpace(tree, { ids });
    return found.ok ? found.path : null;
}
/** A `Space` built from a tree and a path of ids (and children picked), or null when it is not there. Pure. */
export function spaceOf(tree, ids, picked = []) {
    const path = spaceAt(tree, ids);
    if (!path)
        return null;
    /* Its home path (2.160.0: `ids` may go through a parent it is also listed under). */
    const node = nodeAt(tree, spaceIdsOf(path));
    const children = new Set((node?.children ?? []).map((child) => child.id));
    const kept = picked.filter((id) => children.has(id));
    if (kept.length === 1) {
        const child = node.children.find((one) => one.id === kept[0]);
        return { id: child.id, path: [...path, { id: child.id, name: child.name }], picked: [] };
    }
    return { id: path[path.length - 1].id, path, picked: kept };
}
/**
 * 2.135.0. Every space of a tree, depth first, each with its path of ids from the top: the one walk of a tree of spaces,
 * the same at every depth, so a host and a module walk it alike rather than each with a copy. Works on any tree whose
 * nodes have an `id` and `children` of their own kind (`SpaceNode`, `SpaceMapNode`, a map's nodes). Pure.
 * 2.160.0: each space once, at its home; `rooted` is the walk that shows a space under its other parents too.
 */
export function eachSpace(tree, above = []) {
    const out = [];
    const walk = (nodes, at) => {
        for (const node of nodes) {
            const path = [...at, node.id];
            out.push({ node, path });
            walk(node.children, path);
        }
    };
    walk(tree, above);
    return out;
}
/**
 * 2.135.0. A tree of spaces made into another tree of the same shape: `make` is called for each space with its path of
 * ids and its children already made, top-level first, at every depth alike. Pure.
 */
export function mapSpaces(tree, make, above = []) {
    return tree.map((node) => {
        const path = [...above, node.id];
        return make(node, path, mapSpaces(node.children, make, path));
    });
}
/** The node of a tree at a path of ids, or null. Pure. */
export function nodeAt(tree, ids) {
    let level = tree;
    let node = null;
    for (const id of ids) {
        node = level.find((one) => one.id === id) ?? null;
        if (!node)
            return null;
        level = node.children;
    }
    return node;
}
/**
 * A place's space, as a place, a jump or a message carries it beside `epic` (2.89.0): a path of ids.
 * It goes with the epic it is in — its first id is the `epic` — so a host before 2.89.0, which strips
 * it, still goes to (or reaches) that epic. 2.150.1: `[]` is Root, a place like any other (`spaceRefSchema`),
 * said with `epic` null.
 */
export const placeSpace = spaceRefSchema;
const stepSaid = (step) => (typeof step === 'string' ? step : step.name && step.name.trim() ? step.name.trim() : step.id);
const stepId = (step) => (typeof step === 'string' ? step : step.id);
/**
 * 2.92.0. A place's space in the words agents read (notes, markers, a door's sentences): `space Auth ›
 * Login`, `space Auth (sub-spaces Login + Errors)` for several children picked together, `no space`.
 * Read from `space` (a path of steps or ids) when the place carries one, else from the older `epic` and
 * `parts` by the compatibility mapping read backwards (`spaceFromEpicParts`), so a place from a host or
 * a record before 2.89.0 is said the same way. With `ids`, the path of ids follows in parentheses
 * (`space Auth › Login (auth/login)`), for an agent to pass as a `space` argument. Pure.
 */
export function spaceWords(place, options = {}) {
    const parts = place.parts ?? [];
    let path;
    let picked = [];
    if (place.space && place.space.length) {
        path = place.space;
        if (place.space.length === 1 && parts.length > 1)
            picked = parts;
    }
    else if (place.epic) {
        path = parts.length === 1 ? [place.epic, parts[0]] : [place.epic];
        if (parts.length > 1)
            picked = parts;
    }
    else {
        return 'no space';
    }
    const said = path.map(stepSaid).join(' › ');
    const ids = options.ids && path.some((step) => stepSaid(step) !== stepId(step)) ? ` (${path.map(stepId).join('/')})` : '';
    const children = picked.length ? ` (sub-spaces ${picked.map(stepSaid).join(' + ')})` : '';
    return `space ${said}${ids}${children}`;
}
