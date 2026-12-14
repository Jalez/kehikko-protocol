/**
 * `bun run check:copies [--kit <copies.json>] [--clone] [<module dir> …]` (2.153.0): how much code the agent
 * modules hold in more than one copy, held to a number that may only go down.
 *
 * The agent modules were copied from each other before they had a shared kit (`kehikot-agent-kit`), and
 * a copy drifts: a fix lands in one and not the others. What they share belongs in the kit; this check
 * finds what is still copied, and keeps a new copy from coming in unnoticed.
 *
 * - **A body** is a top-level statement of a source file (a function, a class, a const, a type): a line
 *   at the left margin and the lines under it, up to the next line at the left margin. The modules are
 *   formatted (Prettier), which is what makes that a statement. Comments are dropped, every line is
 *   trimmed and its spaces collapsed, blank lines go, and each module's own name (`claude` for
 *   `kehikko-claude`, any case) is one placeholder, so a copy that only says another program's name is
 *   still a copy. Imports are not bodies.
 * - **An exact copy**: the same normalized body of 8 or more lines in two or more modules. Its redundant
 *   lines are its lines times one less than the copies.
 * - **A near copy**: bodies of 30 or more lines in different modules whose distinct lines overlap by
 *   0.85 or more (Dice: twice the shared lines over both counts). The variants of one cluster are
 *   redundant but the longest.
 * - **The count** is both added up. The kit records it (`copies.json`: `count`), with the modules to
 *   look at (`modules`, `owner/repo`, the one list) and what may stay copied (`allow`, a body's `hash`
 *   or a top-level `name`, each with its `reason`). The check fails when the count is above the
 *   recorded one, and says so when it is below, so the record can come down with the change that
 *   lowered it.
 * - **The copied lines** (2.181.0): a second number beside the count, with no similarity cutoff. A near
 *   group exists only at 0.85 or more, so a body at 0.84 counts nothing and one more matching line can
 *   bring hundreds into the count at once (and take them out again): a change that removes copied lines
 *   can be hidden by another body crossing the line. The copied lines are found by aligning the files of
 *   different modules: every run of 8 (`COPIED_RUN`) or more consecutive normalized lines (a file's
 *   bodies, in order, so comments, blank lines and imports never break a run) that also occurs in another
 *   module is a copy, and every line of a copy is counted once — except at the run's first occurrence. The
 *   first occurrence is the earliest in a fixed order: modules as the record lists them, then each
 *   module's files by path, then by line. So the same input gives the same number, a line counts once
 *   however many copies cover it, and the original of each copy is never counted. Allowed bodies take no
 *   part. The kit records it too (`copies.json`: `copied`), and the check fails when either number is
 *   above its record, naming which.
 *
 * Tests count too: a test of a copy is a copy. Node-only; it reads files and writes nothing.
 */
/** What the kit records: the modules, the count they may hold at most, and what may stay copied and why. */
export interface CopiesRecord {
    modules: string[];
    count: number;
    /** The copied lines the modules may hold at most (2.181.0); absent in an older record, which holds the count only. */
    copied?: number;
    allow: CopyAllowance[];
}
/** A body that may stay copied: by its hash (exactly that body) or its top-level name (every body of that name). */
export type CopyAllowance = ({
    hash: string;
} | {
    name: string;
}) & {
    reason: string;
};
/** A top-level statement of one file, normalized. */
export interface Body {
    module: string;
    path: string;
    /** Its first line in the file, from 1. */
    line: number;
    /** The name it declares, when it declares one. */
    name: string | null;
    lines: string[];
    hash: string;
}
/** Bodies that are copies of each other, and the lines the copies cost. */
export interface CopyGroup {
    kind: 'exact' | 'near';
    bodies: Body[];
    /** What the group adds to the count: an exact group's lines times one less than its copies, a near group's variants but the longest. */
    redundant: number;
    /** How many of its bodies' lines are copied lines (the cutoff-free count, `copiedLines`); a line copied from outside the group counts here too. */
    copied: number;
}
export interface CopiesFound {
    groups: CopyGroup[];
    exact: number;
    near: number;
    count: number;
    /** The copied lines: lines in a run of `COPIED_RUN` or more that another module also has, beyond the run's first occurrence. */
    copied: number;
    /** Where the copied lines are, by file, most first. */
    copiedFiles: {
        module: string;
        path: string;
        lines: number;
        copied: number;
    }[];
    /** Groups the allowance kept out of the count. */
    allowed: number;
}
export declare const EXACT_LINES = 8;
export declare const NEAR_LINES = 30;
export declare const NEAR_SIMILARITY = 0.85;
/** The shortest run of matching lines that is a copied line's (2.181.0). */
export declare const COPIED_RUN = 8;
/** The program a module's repository is named for: `claude` for `Jalez/kehikko-claude`. */
export declare function programOf(repo: string): string;
/** The top-level bodies of one file, normalized; `programs` are the names that read as one placeholder. Pure. */
export declare function bodiesOf(text: string, programs?: readonly string[]): {
    line: number;
    name: string | null;
    lines: string[];
}[];
/** Every body of every module, with its hash. Pure. */
export declare function moduleBodies(modules: readonly {
    module: string;
    sources: readonly {
        path: string;
        text: string;
    }[];
}[], programs: readonly string[]): Body[];
/**
 * The copied lines of bodies (2.181.0): each file is its bodies' lines in order; every window of `run`
 * consecutive lines that occurs in two or more modules marks its lines copied, at every occurrence but the
 * first (modules, then files, in the order given; lines in order). A line is counted once, however many
 * windows cover it. The result per body is in `perBody` (same order as `bodies`). Pure.
 */
export declare function copiedLines(bodies: readonly Pick<Body, 'module' | 'path' | 'line' | 'lines'>[], run?: number): {
    copied: number;
    perBody: number[];
};
/** The copies among bodies: exact ones, then near ones, less what is allowed. Pure. */
export declare function findCopies(bodies: readonly Body[], allow?: readonly CopyAllowance[]): CopiesFound;
/** The kit's record, checked: every module an `owner/repo`, a whole count, every allowance with a reason. Throws on a bad one. */
export declare function readCopiesRecord(raw: unknown): CopiesRecord;
/** A module's sources, its tests included: every script file but its dependencies and its build. */
export declare function copiesSourcesOf(dir: string): {
    path: string;
    text: string;
}[];
/** The modules in their directories, read and checked against the record. */
/** What was found, with the record it is held to: `recordedCopied` is null when the record has no `copied`. */
export type CopiesChecked = CopiesFound & {
    recorded: number;
    recordedCopied: number | null;
};
export declare function checkCopies(record: CopiesRecord, dirs: readonly {
    repo: string;
    dir: string;
}[]): CopiesChecked;
/** The record at a path, read and checked. */
export declare function readCopiesFile(file: string): CopiesRecord;
/** Which numbers are above their record: `count`, `copied`, both or neither. A record without `copied` holds the count only. */
export declare function copiesAbove(found: {
    count: number;
    recorded: number;
    copied?: number;
    recordedCopied?: number | null;
}): ('count' | 'copied')[];
/** Whether either number is above its record. */
export declare const copiesFail: (found: {
    count: number;
    recorded: number;
    copied?: number;
    recordedCopied?: number | null;
}) => boolean;
/** What a person is told: both numbers against the record, then the largest copies. */
export declare function saidCopies(found: CopiesFound & {
    recorded: number;
    recordedCopied?: number | null;
}, most?: number): string;
/** The same as JSON (`--json`): both numbers, the record, the verdict, and every group. */
export declare function copiesJson(found: CopiesChecked): {
    count: number;
    exact: number;
    near: number;
    copied: number;
    recorded: number;
    recordedCopied: number | null;
    allowed: number;
    above: ("count" | "copied")[];
    copiedFiles: {
        module: string;
        path: string;
        lines: number;
        copied: number;
    }[];
    groups: {
        kind: "exact" | "near";
        name: string | null;
        hash: string;
        redundant: number;
        copied: number;
        bodies: {
            module: string;
            path: string;
            line: number;
            lines: number;
        }[];
    }[];
};
