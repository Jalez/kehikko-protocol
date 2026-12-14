import { z } from './zod.js';
/**
 * 2.159.0. A space's summary: what the space provides, in at most `LIMITS.SPACE_SUMMARY_WORDS` words, shown on its node
 * of a map and beside its name in a list. The same at every depth. The HOST keeps it in the space's own record, with
 * the tree, and is its one writer; `spaces.tree` carries it on each node (`summary`, null for a space that has none).
 *
 * A new space is made with one: `spaces.create` and the host's own `edit_space` create are declined without it, and
 * with one longer than the limit, in the words of `summaryRefusal`. A space made before summaries existed has none and
 * is still read; whoever works in it gives it one. Summaries have no owner: the person, any agent and any module may
 * change one through `spaces.describe` (`parts:set`, the capability of edits of the tree) from a page or a server, or
 * through `edit_space`. The host announces a change with `CONTENT_SPACES`, as any change of the tree.
 *
 * Root is the project itself, described by the project; it has no summary. Design notes: docs/space-map.md, "Summaries".
 */
/** The words of a summary: what is between runs of white space. Pure. */
export declare function summaryWords(text: string): string[];
/** A summary as it is kept: trimmed, its runs of white space made one space. Pure. */
export declare function summaryText(text: string): string;
/**
 * Why `raw` cannot be a space's summary, in words saying the limit, or null when it can. Missing or empty: a space
 * needs one. Longer than `LIMITS.SPACE_SUMMARY_WORDS` words (or `LIMITS.SPACE_SUMMARY` characters): how many words it
 * has. The one check, for the host's every way in and for a page's form. Pure.
 */
export declare function summaryRefusal(raw: unknown): string | null;
/**
 * A summary as a reader takes it, from the host or from a stored record: never fatal. Text is kept as `summaryText`
 * makes it, cut at `LIMITS.SPACE_SUMMARY` characters (a hand-edited record longer in words is still read); anything
 * else, and empty text, is null: no summary. Pure.
 */
export declare function summaryRead(raw: unknown): string | null;
/** `summaryRead` as a schema: what `spaces.tree` parses a node's `summary` with. */
export declare const spaceSummarySchema: z.ZodEffects<z.ZodUnknown, string | null, unknown>;
/** A summary as an edit gives it: held to `summaryRefusal`, kept as `summaryText` makes it. */
export declare const spaceSummaryInput: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
/**
 * The sub-spaces that have no summary yet, in one line for the conversation of their parent (`my_place`): each by
 * name and id, and how to give one. Null when every one has a summary (or there are none). Pure.
 */
export declare function missingSummaryLine(children: readonly {
    id: string;
    name: string;
    summary?: string | null;
}[]): string | null;
/** `spaces.describe`: the summary of the space `space` (a path of ids at any depth; Root has none) is `summary`. */
export declare const spacesDescribeParams: z.ZodObject<{
    space: z.ZodArray<z.ZodString, "many">;
    summary: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
}, "strip", z.ZodTypeAny, {
    space: string[];
    summary: string;
}, {
    space: string[];
    summary: string;
}>;
export type SpacesDescribeParams = z.infer<typeof spacesDescribeParams>;
/**
 * What came of a `spaces.describe`. `changed`: done. `unchanged`: it said so already. `declined`: the host will not (no
 * such space, a summary over the limit, not now), and `why` says so. `summary`: the space's summary after (null with a
 * no).
 */
export declare const spacesDescribeResult: z.ZodEffects<z.ZodObject<{
    outcome: z.ZodEnum<["changed", "unchanged", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
    summary: z.ZodEffects<z.ZodUnknown, string | null, unknown>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
    summary: string | null;
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    summary?: unknown;
}>, {
    why: string;
    outcome: "declined" | "changed" | "unchanged";
    summary: string | null;
}, {
    outcome: "declined" | "changed" | "unchanged";
    why?: string | undefined;
    summary?: unknown;
}>;
export type SpacesDescribeResult = z.infer<typeof spacesDescribeResult>;
