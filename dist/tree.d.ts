import { z } from './zod.js';
/**
 * 2.136.0. `.kehikot/` mirrors the tree of spaces (see `TREE_MODULES` in `project.ts` and
 * docs/project-data.md, "The tree"). Pure: what a module needs to know whether a project has moved,
 * where its old epic-keyed data belongs now, and where a path it stored has gone. The I/O is in
 * `/serve` (`serve/tree.ts`).
 */
/** What `context.storage` may say: `'tree'` once the project's folder mirrors the tree. */
export declare const STORAGE: readonly ["tree"];
export type Storage = (typeof STORAGE)[number];
/**
 * How a module stores for this context: `'tree'` when the host says the project's `.kehikot/` mirrors
 * the tree (`context.storage`), else `'flat'` — an older host, or a project that has not moved — where
 * the module keeps its one flat folder (`moduleDir(p, id)`) exactly as before. Pure.
 */
export declare function storageOf(context: {
    storage?: unknown;
} | null | undefined): 'tree' | 'flat';
/**
 * Where an epic and a part are HELD now: the space whose folder is theirs. Older data is filed by epic
 * and part (`epicPartsOf`); a space moved across the top two levels keeps the epic and part it held, so
 * position no longer says it. The host lists every such holding in `spaces.tree`'s answer (`holds`).
 * `part` absent: the epic's own space.
 */
export declare const spaceHoldSchema: z.ZodObject<{
    path: z.ZodArray<z.ZodString, "many">;
    epic: z.ZodString;
    part: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    path: string[];
    epic: string;
    part?: string | undefined;
}, {
    path: string[];
    epic: string;
    part?: string | undefined;
}>;
export type SpaceHold = z.infer<typeof spaceHoldSchema>;
/** Every holding in a tree, as `spaces.tree` sends them (`holds`). */
export declare const spaceHoldsSchema: z.ZodArray<z.ZodObject<{
    path: z.ZodArray<z.ZodString, "many">;
    epic: z.ZodString;
    part: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    path: string[];
    epic: string;
    part?: string | undefined;
}, {
    path: string[];
    epic: string;
    part?: string | undefined;
}>, "many">;
/**
 * The path of the space that holds this epic (and part) now, from `spaces.tree`'s `holds`; else the
 * position the protocol's mapping gives (`[epic]`, `[epic, part]`), which is right for every space that
 * was never moved and for a host that sends no `holds`. Null for an epic that is no id. Pure. What a
 * module moving its epic-keyed data into the tree files each epic's and part's data under.
 */
export declare function spaceOfHeld(holds: readonly SpaceHold[] | null | undefined, epic: string, part?: string | null): string[] | null;
/**
 * One move the host made of a space's folder (`MOVES_FILE`, `.kehikot/modules/host/moves.json`): from
 * one path to another, when. `done` false is a move the host began and had not read back yet: a reader
 * follows only done ones.
 */
export declare const kehikotMoveSchema: z.ZodObject<{
    at: z.ZodString;
    from: z.ZodArray<z.ZodString, "many">;
    to: z.ZodArray<z.ZodString, "many">;
    done: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    at: string;
    done: boolean;
    to: string[];
    from: string[];
}, {
    at: string;
    to: string[];
    from: string[];
    done?: boolean | undefined;
}>;
export type KehikotMove = z.infer<typeof kehikotMoveSchema>;
/** The host's whole moves log, oldest first, at most `LIMITS.KEHIKOT_MOVES` entries. */
export declare const kehikotMovesSchema: z.ZodObject<{
    version: z.ZodDefault<z.ZodLiteral<1>>;
    moves: z.ZodDefault<z.ZodArray<z.ZodObject<{
        at: z.ZodString;
        from: z.ZodArray<z.ZodString, "many">;
        to: z.ZodArray<z.ZodString, "many">;
        done: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        done: boolean;
        to: string[];
        from: string[];
    }, {
        at: string;
        to: string[];
        from: string[];
        done?: boolean | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    moves: {
        at: string;
        done: boolean;
        to: string[];
        from: string[];
    }[];
    version: 1;
}, {
    moves?: {
        at: string;
        to: string[];
        from: string[];
        done?: boolean | undefined;
    }[] | undefined;
    version?: 1 | undefined;
}>;
export type KehikotMoves = z.infer<typeof kehikotMovesSchema>;
/** The moves log out of anything; an unreadable one is no moves. Never throws. */
export declare function readKehikotMoves(value: unknown): KehikotMove[];
/** One line of a module's `moved.json` (`MOVED_FILE`): a path under `.kehikot/` it moved, and where to. */
export declare const movedEntrySchema: z.ZodObject<{
    from: z.ZodString;
    to: z.ZodString;
}, "strip", z.ZodTypeAny, {
    to: string;
    from: string;
}, {
    to: string;
    from: string;
}>;
export type MovedEntry = z.infer<typeof movedEntrySchema>;
/** A module's `moved.json`: when it moved its data and what went where. Folders or files; the longest match wins. */
export declare const movedFileSchema: z.ZodObject<{
    version: z.ZodDefault<z.ZodLiteral<1>>;
    at: z.ZodDefault<z.ZodString>;
    moved: z.ZodDefault<z.ZodArray<z.ZodObject<{
        from: z.ZodString;
        to: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        to: string;
        from: string;
    }, {
        to: string;
        from: string;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    at: string;
    moved: {
        to: string;
        from: string;
    }[];
    version: 1;
}, {
    at?: string | undefined;
    moved?: {
        to: string;
        from: string;
    }[] | undefined;
    version?: 1 | undefined;
}>;
export type MovedFile = z.infer<typeof movedFileSchema>;
/** A `moved.json` out of anything; an unreadable one moved nothing. Never throws. */
export declare function readMovedFile(value: unknown): MovedEntry[];
/**
 * Where a path under `.kehikot/` that somebody stored is now (a note's anchor, a citation, a file a
 * checklist opens, a review's evidence): first through a module's own move into the tree (`moved`, the
 * longest `from` that is the path or above it), then through every move of a space folder the host made
 * since (`moves`, oldest first; only done ones). Paths are relative to the project or absolute with the
 * project folder in front: whatever comes before `.kehikot/` is kept. The path back unchanged when
 * nothing moved it. Pure.
 */
export declare function relocateKehikotPath(path: string, moves?: readonly KehikotMove[], moved?: readonly MovedEntry[]): string;
/** The `.kehikot`-relative folder of one module in one space: `.kehikot/spaces/a/modules/<folder>`; Root's for `[]`. Pure. */
export declare function treeModuleFolder(ids: readonly string[], folder: string): string;
