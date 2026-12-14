import { z } from './zod.js';
/**
 * Schema fragments that more than one file spells, written once: a reference, a step number, the
 * kehikko something happened on. Nothing here is exported from the package.
 * Design notes: docs/wire.md.
 */
/** A reference like `gh#41`, `gl#340`, `gh:owner/repo#12`. The same bound wherever one appears. */
export declare const ref: z.ZodString;
/**
 * A reference a walk is aimed at. Bounded at `GOTO_REF` rather than `REF`, and
 * refused rather than clipped: a clipped ref is a different ref.
 */
export declare const gotoRef: z.ZodString;
/** A step of an epic, counted from one. */
export declare const stepNumber: z.ZodNumber;
/**
 * A kehikko — one canvas — as the wire names it: the host's number for it, what it is called, and
 * the key it keeps.
 *
 * `id` is a row number in the host's database: good for comparing while that database lives, and
 * different after the project is removed and added again, and on another machine. `key` is the one
 * to STORE: it stays through a rename, a reorder and a re-add, and is unique within the project,
 * so it is stored beside (or inside) the project. Optional, not defaulted: a host that
 * does not know the field does not send it, and a reader then has only `id`.
 */
export declare const kehikkoSchema: z.ZodObject<{
    id: z.ZodNumber;
    name: z.ZodString;
    key: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    id: number;
    key?: string | undefined;
}, {
    name: string;
    id: number;
    key?: string | undefined;
}>;
/**
 * A place to be taken to, beyond an epic (1.4.0): which parts to pick out, and which kehikko to be
 * on. `parts` are ids from `context.parts`, never names; `kehikko` is a kehikko's `key`, the identity
 * that is stored, never its row number. Both are only meaningful beside an epic.
 */
export declare const placeParts: z.ZodArray<z.ZodString, "many">;
export declare const placeKehikko: z.ZodString;
/**
 * A place, as a notification line and an activity item both carry it (1.4.0, 1.5.0): the epic, the
 * parts to pick out, the kehikko to be on. A press answers with `view.goto` carrying the same three.
 *
 * 2.142.0. `space: []` is Root, the project itself, as everywhere else a space is named (`spaceRefSchema`): a
 * place of Root names no epic and no parts. A place naming no space at all says nothing of where it is, and a
 * host does not guess one. A host before 2.142.0 refuses `space: []`; the protocol's client sends it only to a
 * host that said it takes it (`activitySetResult.roots`), and leaves the space out for any other.
 */
export declare const placeSchema: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    epic: z.ZodOptional<z.ZodString>;
    parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    kehikko: z.ZodOptional<z.ZodString>;
    /** 2.89.0. The space, as a path of ids, with the `epic` it is in (its first id); see `spaces.ts`. 2.142.0: `[]` is Root. */
    space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    space?: string[] | undefined;
    epic?: string | undefined;
    parts?: string[] | undefined;
    kehikko?: string | undefined;
}, {
    space?: string[] | undefined;
    epic?: string | undefined;
    parts?: string[] | undefined;
    kehikko?: string | undefined;
}>, {
    space?: string[] | undefined;
    epic?: string | undefined;
    parts?: string[] | undefined;
    kehikko?: string | undefined;
}, {
    space?: string[] | undefined;
    epic?: string | undefined;
    parts?: string[] | undefined;
    kehikko?: string | undefined;
}>, {
    space?: string[] | undefined;
    epic?: string | undefined;
    parts?: string[] | undefined;
    kehikko?: string | undefined;
}, {
    space?: string[] | undefined;
    epic?: string | undefined;
    parts?: string[] | undefined;
    kehikko?: string | undefined;
}>;
/** 2.142.0. Whether a place names Root (`space: []`), the project itself. */
export declare const placeIsRoot: (place: {
    space?: readonly string[];
} | null | undefined) => boolean;
/** A span of bytes whose ends are each known or not. */
interface Span {
    from: number | null;
    to: number | null;
}
/** Both ends of a span are named, or neither is: a half-range is malformed. */
export declare const bothEndsOrNeither: (span: Span) => boolean;
/** A span that names its ends ends after it starts. */
export declare const endsAfterStart: (span: Span) => boolean;
export {};
