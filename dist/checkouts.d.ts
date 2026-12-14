import { z } from './zod.js';
/**
 * 2.127.0. The worktrees KEHIKOT made, and the one module that removes them.
 *
 * A space has at most one worktree per repository, and the HOST makes it (`taskFolder`, 2.117.0). Removing
 * one is never the host's own act and never an agent's: it is the act of the one module that provides
 * `checkouts.keeper` (`services.ts`), which holds every guard — merged, nothing uncommitted or untracked,
 * nothing unpushed, no program inside, not locked.
 *
 * - **The host says what it made** (`checkouts.list`, under `checkouts:read`, from a module's server naming
 *   its project): each worktree it made for a space of that project, with its space, folder, branch, the
 *   head commit of its change as the tracker last read it, and whether the tracker says that change is
 *   merged. A worktree the host does not list is not Kehikot's, and a keeper never removes it.
 * - **The host asks the keeper to remove** (`checkouts.keeper`'s `remove`, posted as the host's own and
 *   checked with `vouchHost`): only on the person's press — Finish on a space, Remove on an Inbox line, or
 *   clearing a folder Kehikot stopped using. The keeper reads everything again and keeps what is not safe,
 *   saying why. The host never deletes a folder itself.
 * - **The keeper removes by itself** only what the host lists, and only when `mergedCheckout` holds and
 *   nothing is left in it. A squash or rebase merge counts when the tracker says merged AND the head it
 *   recorded is the local HEAD; a merge commit counts when the local HEAD is in the target branch.
 * - **Sizes** (`checkouts.keeper`'s `sizes`, from another module's server, `vouchCaller`): what each worktree
 *   of a project takes, for a module that shows them. Read-only.
 */
/** A commit's full name, as git writes it: 40 (SHA-1) or 64 (SHA-256) hex digits. */
export declare const FULL_COMMIT_SHA: RegExp;
/** The most worktrees `checkouts.list` answers for one project. */
export declare const CHECKOUTS_MAX = 1000;
/** `checkouts.list`'s params: none — the server's question names its project. */
export declare const checkoutsListParams: z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
export type CheckoutsListParams = z.infer<typeof checkoutsListParams>;
/** One worktree the host made for a space of the project. */
export declare const madeCheckoutSchema: z.ZodObject<{
    /** The space's path of ids, root first. */
    space: z.ZodArray<z.ZodString, "many">;
    /** What the person calls it. */
    spaceName: z.ZodCatch<z.ZodString>;
    /** `.` for the repository the project's folder is, else the name of its folder in the project. */
    repository: z.ZodString;
    /** The worktree's folder, beside the repository. */
    folder: z.ZodEffects<z.ZodString, string, string>;
    /** The branch the host made for it. */
    branch: z.ZodString;
    /** The repository's main checkout, which is never removed. */
    main: z.ZodEffects<z.ZodString, string, string>;
    /** The head commit of the change on its branch, as the tracker last read it; null when not known. */
    head: z.ZodCatch<z.ZodNullable<z.ZodString>>;
    /** Whether the tracker says that change is merged: null when no change is known for its branch. */
    merged: z.ZodCatch<z.ZodNullable<z.ZodBoolean>>;
    /** The branch the change was merged into, when the tracker said (`main`). */
    base: z.ZodCatch<z.ZodNullable<z.ZodString>>;
    /** The change, as the tracker spells it (`owner/repo#12`), when one is known. */
    change: z.ZodCatch<z.ZodNullable<z.ZodString>>;
    /** When the host made it, ms. */
    madeAt: z.ZodNumber;
    /** The person finished its space: the folder is to go, the space is folded away. */
    finished: z.ZodCatch<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    branch: string;
    space: string[];
    folder: string;
    merged: boolean | null;
    main: string;
    change: string | null;
    finished: boolean;
    spaceName: string;
    repository: string;
    head: string | null;
    base: string | null;
    madeAt: number;
}, {
    branch: string;
    space: string[];
    folder: string;
    main: string;
    repository: string;
    madeAt: number;
    merged?: unknown;
    change?: unknown;
    finished?: unknown;
    spaceName?: unknown;
    head?: unknown;
    base?: unknown;
}>;
export type MadeCheckout = z.infer<typeof madeCheckoutSchema>;
/** `checkouts.list`'s answer: every worktree the host made for a space of the project, and still knows. */
export declare const checkoutsListResult: z.ZodObject<{
    checkouts: z.ZodArray<z.ZodObject<{
        /** The space's path of ids, root first. */
        space: z.ZodArray<z.ZodString, "many">;
        /** What the person calls it. */
        spaceName: z.ZodCatch<z.ZodString>;
        /** `.` for the repository the project's folder is, else the name of its folder in the project. */
        repository: z.ZodString;
        /** The worktree's folder, beside the repository. */
        folder: z.ZodEffects<z.ZodString, string, string>;
        /** The branch the host made for it. */
        branch: z.ZodString;
        /** The repository's main checkout, which is never removed. */
        main: z.ZodEffects<z.ZodString, string, string>;
        /** The head commit of the change on its branch, as the tracker last read it; null when not known. */
        head: z.ZodCatch<z.ZodNullable<z.ZodString>>;
        /** Whether the tracker says that change is merged: null when no change is known for its branch. */
        merged: z.ZodCatch<z.ZodNullable<z.ZodBoolean>>;
        /** The branch the change was merged into, when the tracker said (`main`). */
        base: z.ZodCatch<z.ZodNullable<z.ZodString>>;
        /** The change, as the tracker spells it (`owner/repo#12`), when one is known. */
        change: z.ZodCatch<z.ZodNullable<z.ZodString>>;
        /** When the host made it, ms. */
        madeAt: z.ZodNumber;
        /** The person finished its space: the folder is to go, the space is folded away. */
        finished: z.ZodCatch<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        branch: string;
        space: string[];
        folder: string;
        merged: boolean | null;
        main: string;
        change: string | null;
        finished: boolean;
        spaceName: string;
        repository: string;
        head: string | null;
        base: string | null;
        madeAt: number;
    }, {
        branch: string;
        space: string[];
        folder: string;
        main: string;
        repository: string;
        madeAt: number;
        merged?: unknown;
        change?: unknown;
        finished?: unknown;
        spaceName?: unknown;
        head?: unknown;
        base?: unknown;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    checkouts: {
        branch: string;
        space: string[];
        folder: string;
        merged: boolean | null;
        main: string;
        change: string | null;
        finished: boolean;
        spaceName: string;
        repository: string;
        head: string | null;
        base: string | null;
        madeAt: number;
    }[];
}, {
    checkouts: {
        branch: string;
        space: string[];
        folder: string;
        main: string;
        repository: string;
        madeAt: number;
        merged?: unknown;
        change?: unknown;
        finished?: unknown;
        spaceName?: unknown;
        head?: unknown;
        base?: unknown;
    }[];
}>;
export type CheckoutsListResult = z.infer<typeof checkoutsListResult>;
/**
 * Why the host asks a keeper to remove a folder, every one on the person's press:
 *
 * - `finish`: Finish on a space. The worktree and its local branch go when safe.
 * - `remove`: Remove on the Inbox line of quiet work. The worktree goes when safe; its branch stays, so the
 *   space can make it again.
 * - `unused`: clearing a folder Kehikot stopped using (a module's own checkout after it moved to its
 *   release, and the worktrees beside it). Moved to the Trash when safe, never deleted.
 */
export declare const CHECKOUT_REMOVE_WHYS: readonly ["finish", "remove", "unused"];
export type CheckoutRemoveWhy = (typeof CHECKOUT_REMOVE_WHYS)[number];
/**
 * What the host posts to a keeper's `remove`, as the host's own (`vouchHost`). `folder` is one the host made
 * (`finish`, `remove`: a worktree it lists, with its `branch` and `main`) or one it stopped using (`unused`).
 */
export declare const checkoutRemoveParams: z.ZodEffects<z.ZodObject<{
    why: z.ZodEnum<["finish", "remove", "unused"]>;
    folder: z.ZodEffects<z.ZodString, string, string>;
    /** The project the worktree is for; absent for `unused`. */
    project: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    /** The branch the host made for it; absent for `unused`. */
    branch: z.ZodOptional<z.ZodString>;
    /** The repository's main checkout; absent for `unused`. */
    main: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
}, "strip", z.ZodTypeAny, {
    why: "remove" | "finish" | "unused";
    folder: string;
    branch?: string | undefined;
    project?: string | undefined;
    main?: string | undefined;
}, {
    why: "remove" | "finish" | "unused";
    folder: string;
    branch?: string | undefined;
    project?: string | undefined;
    main?: string | undefined;
}>, {
    why: "remove" | "finish" | "unused";
    folder: string;
    branch?: string | undefined;
    project?: string | undefined;
    main?: string | undefined;
}, {
    why: "remove" | "finish" | "unused";
    folder: string;
    branch?: string | undefined;
    project?: string | undefined;
    main?: string | undefined;
}>;
export type CheckoutRemoveParams = z.infer<typeof checkoutRemoveParams>;
/**
 * A keeper's answer: `removed` (the folder is gone; `branchDeleted` when its local branch went too),
 * `kept` (it stays, `why` in words: what is in it, or what is running there), `gone` (there was nothing
 * there).
 */
export declare const CHECKOUT_REMOVE_OUTCOMES: readonly ["removed", "kept", "gone"];
export declare const checkoutRemoveResult: z.ZodObject<{
    outcome: z.ZodEnum<["removed", "kept", "gone"]>;
    why: z.ZodDefault<z.ZodString>;
    branchDeleted: z.ZodDefault<z.ZodBoolean>;
    /** What the folder took, when the keeper had measured it. */
    bytes: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "gone" | "kept" | "removed";
    branchDeleted: boolean;
    bytes: number | null;
}, {
    outcome: "gone" | "kept" | "removed";
    why?: string | undefined;
    branchDeleted?: boolean | undefined;
    bytes?: number | null | undefined;
}>;
export type CheckoutRemoveResult = z.infer<typeof checkoutRemoveResult>;
/** What another module's server posts to a keeper's `sizes` (`vouchCaller`): one project's folder. */
export declare const checkoutSizesParams: z.ZodObject<{
    project: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    project: string;
}, {
    project: string;
}>;
export type CheckoutSizesParams = z.infer<typeof checkoutSizesParams>;
/** One worktree of a project and what it takes. `space` only for one Kehikot made; null for another's. */
export declare const checkoutSizeSchema: z.ZodObject<{
    folder: z.ZodEffects<z.ZodString, string, string>;
    branch: z.ZodNullable<z.ZodString>;
    space: z.ZodNullable<z.ZodArray<z.ZodString, "many">>;
    spaceName: z.ZodCatch<z.ZodString>;
    /** Bytes on the disk; null while not measured. */
    bytes: z.ZodNullable<z.ZodNumber>;
    measuredAt: z.ZodNullable<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    branch: string | null;
    space: string[] | null;
    folder: string;
    spaceName: string;
    bytes: number | null;
    measuredAt: number | null;
}, {
    branch: string | null;
    space: string[] | null;
    folder: string;
    bytes: number | null;
    measuredAt: number | null;
    spaceName?: unknown;
}>;
export type CheckoutSize = z.infer<typeof checkoutSizeSchema>;
export declare const checkoutSizesResult: z.ZodObject<{
    checkouts: z.ZodArray<z.ZodObject<{
        folder: z.ZodEffects<z.ZodString, string, string>;
        branch: z.ZodNullable<z.ZodString>;
        space: z.ZodNullable<z.ZodArray<z.ZodString, "many">>;
        spaceName: z.ZodCatch<z.ZodString>;
        /** Bytes on the disk; null while not measured. */
        bytes: z.ZodNullable<z.ZodNumber>;
        measuredAt: z.ZodNullable<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        branch: string | null;
        space: string[] | null;
        folder: string;
        spaceName: string;
        bytes: number | null;
        measuredAt: number | null;
    }, {
        branch: string | null;
        space: string[] | null;
        folder: string;
        bytes: number | null;
        measuredAt: number | null;
        spaceName?: unknown;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    checkouts: {
        branch: string | null;
        space: string[] | null;
        folder: string;
        spaceName: string;
        bytes: number | null;
        measuredAt: number | null;
    }[];
}, {
    checkouts: {
        branch: string | null;
        space: string[] | null;
        folder: string;
        bytes: number | null;
        measuredAt: number | null;
        spaceName?: unknown;
    }[];
}>;
export type CheckoutSizesResult = z.infer<typeof checkoutSizesResult>;
/** What `mergedCheckout` reads of one worktree. */
export interface MergedFacts {
    /** The host's `merged`. */
    merged: boolean | null;
    /** The host's `head`: the change's head commit as the tracker recorded it. */
    head: string | null;
    /** The worktree's HEAD, as git says it now. */
    localHead: string;
    /** The local HEAD is in the branch the change was merged into, as last fetched (`merge-base --is-ancestor`). */
    contained: boolean;
}
/**
 * THE RULE for "its work is merged", whatever way it was merged. The tracker has to say merged; then either
 * the local HEAD is in the target branch (a merge commit, a fast-forward), or the head the tracker recorded
 * is exactly the local HEAD (a squash or a rebase, which leave no ancestry). A commit made after the change
 * merged keeps it. Pure.
 */
export declare function mergedCheckout(facts: MergedFacts): boolean;
/** The settings a host and a keeper start with: all the person's to change. */
export declare const CHECKOUT_DEFAULTS: {
    /** Past this many folders of a project, the person is asked before another is made. */
    readonly folders: 15;
    /** After this many quiet days, one Inbox line asks: keep, finish or remove. */
    readonly quietDays: 30;
    /** A keeper removes merged worktrees by itself. */
    readonly auto: true;
    /** …once nothing happened in one for this many hours. */
    readonly waitHours: 1;
};
