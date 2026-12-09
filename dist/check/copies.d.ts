/**
 * `bun run check:copies [--kit <copies.json>] [--clone] [<module dir> …]` (2.152.0): how much code the agent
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
 *
 * Tests count too: a test of a copy is a copy. Node-only; it reads files and writes nothing.
 */
/** What the kit records: the modules, the count they may hold at most, and what may stay copied and why. */
export interface CopiesRecord {
    modules: string[];
    count: number;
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
    redundant: number;
}
export interface CopiesFound {
    groups: CopyGroup[];
    exact: number;
    near: number;
    count: number;
    /** Groups the allowance kept out of the count. */
    allowed: number;
}
export declare const EXACT_LINES = 8;
export declare const NEAR_LINES = 30;
export declare const NEAR_SIMILARITY = 0.85;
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
export declare function checkCopies(record: CopiesRecord, dirs: readonly {
    repo: string;
    dir: string;
}[]): CopiesFound & {
    recorded: number;
};
/** The record at a path, read and checked. */
export declare function readCopiesFile(file: string): CopiesRecord;
/** Whether the count is within the record. */
export declare const copiesFail: (found: {
    count: number;
    recorded: number;
}) => boolean;
/** What a person is told: the count against the record, then the largest copies. */
export declare function saidCopies(found: CopiesFound & {
    recorded: number;
}, most?: number): string;
