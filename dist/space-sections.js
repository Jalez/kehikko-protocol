import { z } from './zod.js';
import { slugFrom } from './ids.js';
import { LIMITS } from './limits.js';
import { SPACE_ID } from './spaces.js';
/**
 * 2.158.0. A space's sections: an ordered list of named groups its child spaces fall into, the same at every depth
 * (Root's too). The HOST keeps them, with the tree, and is their one writer; `spaces.tree` carries them (`sections` on
 * each node, Root's in `root.sections`) and each child's `section`, the id of the section of its parent it is in.
 * A child that names none, or a section its parent no longer has, is in no section: it is listed before the first.
 *
 * Sections have no owner. The person, any agent and any module may add, rename, reorder or remove them, and put a
 * child in a section, through `spaces.sections` (`parts:set`, the capability of edits of the tree) from a page or a
 * server, or the host's own `edit_space`. Removing a section leaves its children in none. The host announces a change
 * with `CONTENT_SPACES`, as any change of the tree.
 *
 * A section's `id` is made by the host from its first name (`sectionIdFor`) and kept through renames and moves, so a
 * child names its section by something a rename does not touch. Design notes: docs/space-map.md, "Sections".
 */
/** A section's id: the class of characters of a space's id. */
export const SPACE_SECTION_ID = SPACE_ID;
/** One section of a space: its id and the name the person reads. */
export const spaceSectionSchema = /*#__PURE__*/ z.object({
    id: /*#__PURE__*/ z.string().regex(SPACE_SECTION_ID),
    name: /*#__PURE__*/ z.string().max(LIMITS.TITLE),
});
/**
 * A space's sections as a reader takes them, from the host or from a stored record: never fatal. An entry that is not
 * a section is skipped, a second entry with an id already seen is skipped, and the list is cut at
 * `LIMITS.SPACE_SECTIONS`. Anything that is not a list reads as `[]`. Pure.
 */
export function sectionsRead(raw) {
    if (!Array.isArray(raw))
        return [];
    const seen = new Set();
    const out = [];
    for (const one of raw) {
        const parsed = spaceSectionSchema.safeParse(one);
        if (!parsed.success || seen.has(parsed.data.id))
            continue;
        seen.add(parsed.data.id);
        out.push({ id: parsed.data.id, name: parsed.data.name });
        if (out.length >= LIMITS.SPACE_SECTIONS)
            break;
    }
    return out;
}
/** `sectionsRead` as a schema: what `spaces.tree` parses a node's and Root's `sections` with. */
export const spaceSectionsSchema = /*#__PURE__*/ z.unknown().transform(sectionsRead);
/** A child's `section` as a reader takes it: a section's id, or null for none (and for anything else). */
export const childSectionSchema = /*#__PURE__*/ z
    .unknown()
    .transform((raw) => (typeof raw === 'string' && SPACE_SECTION_ID.test(raw) ? raw : null));
/**
 * The id a new section is given from its name: `slugFrom(name)` (or `section`), told apart from every id the space's
 * sections already have. Made once; a rename or a move keeps it. Pure.
 */
export function sectionIdFor(name, sections) {
    const used = new Set(sections.map((one) => one.id));
    const wanted = (typeof name === 'string' ? slugFrom(name.trim().slice(0, LIMITS.TITLE)) : '') || 'section';
    let id = wanted;
    for (let n = 2; used.has(id); n += 1)
        id = `${wanted.slice(0, LIMITS.EPIC_SLUG - 1 - String(n).length)}-${n}`;
    return id;
}
/** The section a child is in: its `section` when its parent has that section, else null (none). Pure. */
export function sectionOf(child, sections) {
    const id = child.section ?? null;
    return id !== null && sections.some((one) => one.id === id) ? id : null;
}
/**
 * THE grouping of a space's children by its sections, for every module and view at every depth: first the children in
 * no section (`section: null`), then each section in its order with its children, every section listed even when it
 * holds none (so it can be dropped into). Children keep the tree's order within a group. Pure.
 */
export function bySection(children, sections) {
    const groups = [{ section: null, children: [] }, ...sections.map((section) => ({ section, children: [] }))];
    const at = new Map(sections.map((section, index) => [section.id, index + 1]));
    for (const child of children)
        groups[at.get(sectionOf(child, sections) ?? '') ?? 0].children.push(child);
    return groups;
}
/* ---------------------------------------------------------------- spaces.sections */
/** A space's path of ids, root first, `[]` for Root: the space whose sections are edited. */
const spaceOrRoot = /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(SPACE_ID)).max(LIMITS.SPACE_DEPTH);
/** A section's name as an edit gives it: trimmed, not empty. */
const sectionName = /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.TITLE);
/** Where a section goes: right after this one, `null` for first; absent (on `add`) for last. */
const sectionAfter = /*#__PURE__*/ z.string().regex(SPACE_SECTION_ID).nullable();
/** The edits of a space's sections, and of which section a child of it is in. */
export const SPACE_SECTION_ACTS = ['add', 'rename', 'move', 'remove', 'place'];
/**
 * `spaces.sections`: one edit of the sections of the space `space` (`[]`: Root), at any depth.
 * - `add`: a new section called `name`, after `after` (null: first; absent: last). The host makes its id.
 * - `rename`: section `section` is called `name`.
 * - `move`: section `section` goes right after `after` (null: first).
 * - `remove`: section `section` is gone; its children are in none.
 * - `place`: the child space `child` of `space` is in section `section` (null: in none).
 */
export const spacesSectionsParams = /*#__PURE__*/ z.discriminatedUnion('act', [
    /*#__PURE__*/ z.object({ act: /*#__PURE__*/ z.literal('add'), space: spaceOrRoot, name: sectionName, after: /*#__PURE__*/ sectionAfter.optional() }),
    /*#__PURE__*/ z.object({ act: /*#__PURE__*/ z.literal('rename'), space: spaceOrRoot, section: /*#__PURE__*/ z.string().regex(SPACE_SECTION_ID), name: sectionName }),
    /*#__PURE__*/ z.object({ act: /*#__PURE__*/ z.literal('move'), space: spaceOrRoot, section: /*#__PURE__*/ z.string().regex(SPACE_SECTION_ID), after: sectionAfter }),
    /*#__PURE__*/ z.object({ act: /*#__PURE__*/ z.literal('remove'), space: spaceOrRoot, section: /*#__PURE__*/ z.string().regex(SPACE_SECTION_ID) }),
    /*#__PURE__*/ z.object({ act: /*#__PURE__*/ z.literal('place'), space: spaceOrRoot, child: /*#__PURE__*/ z.string().regex(SPACE_ID), section: /*#__PURE__*/ z.string().regex(SPACE_SECTION_ID).nullable() }),
]);
/**
 * What came of a `spaces.sections` edit. `changed`: done. `unchanged`: it was so already. `declined`: the host will
 * not (no such space, section or child, too many sections, an `after` the space does not have, not now), and `why`
 * says so. `section`: the section the edit was about (for `add`, the id the host made), null for `place` into none and
 * a no. `sections`: the space's sections after, in order (`[]` with a no).
 */
export const spacesSectionsResult = /*#__PURE__*/ z
    .object({
    outcome: /*#__PURE__*/ z.enum(['changed', 'unchanged', 'declined']),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
    section: /*#__PURE__*/ z.string().regex(SPACE_SECTION_ID).nullable().default(null),
    sections: /*#__PURE__*/ spaceSectionsSchema.default([]),
})
    .refine((r) => r.outcome !== 'declined' || r.why.trim() !== '', { message: 'a no says why', path: ['why'] });
/**
 * THE edit of a list of sections, for the host (and anyone checking one): what `spaces.sections` does to a space's
 * `sections`, and to the `section` of each of its `children`, before anything is written. Answers the lists after and
 * the outcome; `declined` with the words when the edit cannot be made. `place` names a child by id. Pure.
 */
export function editSections(sections, children, edit) {
    const list = sections.map((one) => ({ ...one }));
    const placed = new Map();
    const index = (id) => list.findIndex((one) => one.id === id);
    const missing = (id) => ({ outcome: 'declined', why: `This space has no section ${id}.` });
    const insertAt = (after) => {
        if (after === undefined)
            return list.length;
        if (after === null)
            return 0;
        const at = index(after);
        return at < 0 ? null : at + 1;
    };
    switch (edit.act) {
        case 'add': {
            if (list.length >= LIMITS.SPACE_SECTIONS)
                return { outcome: 'declined', why: `A space has at most ${LIMITS.SPACE_SECTIONS} sections.` };
            const at = insertAt(edit.after);
            if (at === null)
                return missing(edit.after);
            const id = sectionIdFor(edit.name, list);
            list.splice(at, 0, { id, name: edit.name });
            return { outcome: 'changed', section: id, sections: list, placed };
        }
        case 'rename': {
            const at = index(edit.section);
            if (at < 0)
                return missing(edit.section);
            if (list[at].name === edit.name)
                return { outcome: 'unchanged', section: edit.section, sections: list, placed };
            list[at] = { id: edit.section, name: edit.name };
            return { outcome: 'changed', section: edit.section, sections: list, placed };
        }
        case 'move': {
            const from = index(edit.section);
            if (from < 0)
                return missing(edit.section);
            if (edit.after === edit.section)
                return { outcome: 'declined', why: 'A section cannot go after itself.' };
            const [moving] = list.splice(from, 1);
            const at = insertAt(edit.after);
            if (at === null)
                return missing(edit.after);
            list.splice(at, 0, moving);
            const same = list.every((one, i) => one.id === sections[i]?.id);
            return { outcome: same ? 'unchanged' : 'changed', section: edit.section, sections: list, placed };
        }
        case 'remove': {
            const at = index(edit.section);
            if (at < 0)
                return missing(edit.section);
            list.splice(at, 1);
            for (const child of children)
                if (child.section === edit.section)
                    placed.set(child.id, null);
            return { outcome: 'changed', section: edit.section, sections: list, placed };
        }
        case 'place': {
            const child = children.find((one) => one.id === edit.child);
            if (!child)
                return { outcome: 'declined', why: `This space has no sub-space ${edit.child}.` };
            if (edit.section !== null && index(edit.section) < 0)
                return missing(edit.section);
            if (sectionOf(child, list) === edit.section)
                return { outcome: 'unchanged', section: edit.section, sections: list, placed };
            placed.set(child.id, edit.section);
            return { outcome: 'changed', section: edit.section, sections: list, placed };
        }
    }
}
