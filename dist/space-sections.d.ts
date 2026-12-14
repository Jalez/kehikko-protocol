import { z } from './zod.js';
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
export declare const SPACE_SECTION_ID: RegExp;
/** One section of a space: its id and the name the person reads. */
export declare const spaceSectionSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    id: string;
}, {
    name: string;
    id: string;
}>;
export type SpaceSection = z.infer<typeof spaceSectionSchema>;
/**
 * A space's sections as a reader takes them, from the host or from a stored record: never fatal. An entry that is not
 * a section is skipped, a second entry with an id already seen is skipped, and the list is cut at
 * `LIMITS.SPACE_SECTIONS`. Anything that is not a list reads as `[]`. Pure.
 */
export declare function sectionsRead(raw: unknown): SpaceSection[];
/** `sectionsRead` as a schema: what `spaces.tree` parses a node's and Root's `sections` with. */
export declare const spaceSectionsSchema: z.ZodEffects<z.ZodUnknown, {
    name: string;
    id: string;
}[], unknown>;
/** A child's `section` as a reader takes it: a section's id, or null for none (and for anything else). */
export declare const childSectionSchema: z.ZodEffects<z.ZodUnknown, string | null, unknown>;
/**
 * The id a new section is given from its name: `slugFrom(name)` (or `section`), told apart from every id the space's
 * sections already have. Made once; a rename or a move keeps it. Pure.
 */
export declare function sectionIdFor(name: unknown, sections: readonly {
    id: string;
}[]): string;
/** The section a child is in: its `section` when its parent has that section, else null (none). Pure. */
export declare function sectionOf(child: {
    section?: string | null;
}, sections: readonly {
    id: string;
}[]): string | null;
/** One group of `bySection`: a section (null: the children in none) and its children, in the tree's order. */
export interface SectionGroup<T> {
    section: SpaceSection | null;
    children: T[];
}
/**
 * THE grouping of a space's children by its sections, for every module and view at every depth: first the children in
 * no section (`section: null`), then each section in its order with its children, every section listed even when it
 * holds none (so it can be dropped into). Children keep the tree's order within a group. Pure.
 */
export declare function bySection<T extends {
    section?: string | null;
}>(children: readonly T[], sections: readonly SpaceSection[]): SectionGroup<T>[];
/** The edits of a space's sections, and of which section a child of it is in. */
export declare const SPACE_SECTION_ACTS: readonly ["add", "rename", "move", "remove", "place"];
export type SpaceSectionAct = (typeof SPACE_SECTION_ACTS)[number];
/**
 * `spaces.sections`: one edit of the sections of the space `space` (`[]`: Root), at any depth.
 * - `add`: a new section called `name`, after `after` (null: first; absent: last). The host makes its id.
 * - `rename`: section `section` is called `name`.
 * - `move`: section `section` goes right after `after` (null: first).
 * - `remove`: section `section` is gone; its children are in none.
 * - `place`: the child space `child` of `space` is in section `section` (null: in none).
 */
export declare const spacesSectionsParams: z.ZodDiscriminatedUnion<"act", [z.ZodObject<{
    act: z.ZodLiteral<"add">;
    space: z.ZodArray<z.ZodString, "many">;
    name: z.ZodString;
    after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    space: string[];
    act: "add";
    after?: string | null | undefined;
}, {
    name: string;
    space: string[];
    act: "add";
    after?: string | null | undefined;
}>, z.ZodObject<{
    act: z.ZodLiteral<"rename">;
    space: z.ZodArray<z.ZodString, "many">;
    section: z.ZodString;
    name: z.ZodString;
}, "strip", z.ZodTypeAny, {
    name: string;
    space: string[];
    act: "rename";
    section: string;
}, {
    name: string;
    space: string[];
    act: "rename";
    section: string;
}>, z.ZodObject<{
    act: z.ZodLiteral<"move">;
    space: z.ZodArray<z.ZodString, "many">;
    section: z.ZodString;
    after: z.ZodNullable<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    space: string[];
    after: string | null;
    act: "move";
    section: string;
}, {
    space: string[];
    after: string | null;
    act: "move";
    section: string;
}>, z.ZodObject<{
    act: z.ZodLiteral<"remove">;
    space: z.ZodArray<z.ZodString, "many">;
    section: z.ZodString;
}, "strip", z.ZodTypeAny, {
    space: string[];
    act: "remove";
    section: string;
}, {
    space: string[];
    act: "remove";
    section: string;
}>, z.ZodObject<{
    act: z.ZodLiteral<"place">;
    space: z.ZodArray<z.ZodString, "many">;
    child: z.ZodString;
    section: z.ZodNullable<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    space: string[];
    act: "place";
    section: string | null;
    child: string;
}, {
    space: string[];
    act: "place";
    section: string | null;
    child: string;
}>]>;
export type SpacesSectionsParams = z.infer<typeof spacesSectionsParams>;
/**
 * What came of a `spaces.sections` edit. `changed`: done. `unchanged`: it was so already. `declined`: the host will
 * not (no such space, section or child, too many sections, an `after` the space does not have, not now), and `why`
 * says so. `section`: the section the edit was about (for `add`, the id the host made), null for `place` into none and
 * a no. `sections`: the space's sections after, in order (`[]` with a no).
 */
export declare const spacesSectionsResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["changed", "unchanged", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
    section: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    sections: z.ZodDefault<z.ZodEffects<z.ZodUnknown, {
        name: string;
        id: string;
    }[], unknown>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
    sections: {
        name: string;
        id: string;
    }[];
    section: string | null;
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    sections?: unknown;
    section?: string | null | undefined;
}>, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
    sections: {
        name: string;
        id: string;
    }[];
    section: string | null;
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    sections?: unknown;
    section?: string | null | undefined;
}>;
export type SpacesSectionsResult = z.infer<typeof spacesSectionsResult>;
/**
 * THE edit of a list of sections, for the host (and anyone checking one): what `spaces.sections` does to a space's
 * `sections`, and to the `section` of each of its `children`, before anything is written. Answers the lists after and
 * the outcome; `declined` with the words when the edit cannot be made. `place` names a child by id. Pure.
 */
export declare function editSections(sections: readonly SpaceSection[], children: readonly {
    id: string;
    section?: string | null;
}[], edit: SpacesSectionsParams): {
    outcome: 'changed' | 'unchanged';
    section: string | null;
    sections: SpaceSection[];
    placed: Map<string, string | null>;
} | {
    outcome: 'declined';
    why: string;
};
