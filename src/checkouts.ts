import { z } from './zod.js'

import { LIMITS } from './limits.js'
import { spaceIdsSchema } from './spaces.js'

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
export const FULL_COMMIT_SHA = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/

/** The most worktrees `checkouts.list` answers for one project. */
export const CHECKOUTS_MAX = 1000

/** An absolute folder. */
const folder = z
  .string()
  .min(2)
  .max(LIMITS.PATH)
  .refine((path) => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path), { message: 'an absolute folder' })

/** `checkouts.list`'s params: none — the server's question names its project. */
export const checkoutsListParams = z.object({})
export type CheckoutsListParams = z.infer<typeof checkoutsListParams>

/** One worktree the host made for a space of the project. */
export const madeCheckoutSchema = z.object({
  /** The space's path of ids, root first. */
  space: spaceIdsSchema,
  /** What the person calls it. */
  spaceName: z.string().max(LIMITS.TITLE).catch(''),
  /** `.` for the repository the project's folder is, else the name of its folder in the project. */
  repository: z.string().min(1).max(255),
  /** The worktree's folder, beside the repository. */
  folder,
  /** The branch the host made for it. */
  branch: z.string().min(1).max(LIMITS.BRANCH),
  /** The repository's main checkout, which is never removed. */
  main: folder,
  /** The head commit of the change on its branch, as the tracker last read it; null when not known. */
  head: z.string().regex(FULL_COMMIT_SHA).nullable().catch(null),
  /** Whether the tracker says that change is merged: null when no change is known for its branch. */
  merged: z.boolean().nullable().catch(null),
  /** The branch the change was merged into, when the tracker said (`main`). */
  base: z.string().max(LIMITS.BRANCH).nullable().catch(null),
  /** The change, as the tracker spells it (`owner/repo#12`), when one is known. */
  change: z.string().max(LIMITS.PATH).nullable().catch(null),
  /** When the host made it, ms. */
  madeAt: z.number().int().min(0),
  /** The person finished its space: the folder is to go, the space is folded away. */
  finished: z.boolean().catch(false),
})
export type MadeCheckout = z.infer<typeof madeCheckoutSchema>

/** `checkouts.list`'s answer: every worktree the host made for a space of the project, and still knows. */
export const checkoutsListResult = z.object({ checkouts: z.array(madeCheckoutSchema).max(CHECKOUTS_MAX) })
export type CheckoutsListResult = z.infer<typeof checkoutsListResult>

/* ---------------------------------------------------------------- checkouts.keeper */

/**
 * Why the host asks a keeper to remove a folder, every one on the person's press:
 *
 * - `finish`: Finish on a space. The worktree and its local branch go when safe.
 * - `remove`: Remove on the Inbox line of quiet work. The worktree goes when safe; its branch stays, so the
 *   space can make it again.
 * - `unused`: clearing a folder Kehikot stopped using (a module's own checkout after it moved to its
 *   release, and the worktrees beside it). Moved to the Trash when safe, never deleted.
 */
export const CHECKOUT_REMOVE_WHYS = ['finish', 'remove', 'unused'] as const
export type CheckoutRemoveWhy = (typeof CHECKOUT_REMOVE_WHYS)[number]

/**
 * What the host posts to a keeper's `remove`, as the host's own (`vouchHost`). `folder` is one the host made
 * (`finish`, `remove`: a worktree it lists, with its `branch` and `main`) or one it stopped using (`unused`).
 */
export const checkoutRemoveParams = z
  .object({
    why: z.enum(CHECKOUT_REMOVE_WHYS),
    folder,
    /** The project the worktree is for; absent for `unused`. */
    project: folder.optional(),
    /** The branch the host made for it; absent for `unused`. */
    branch: z.string().min(1).max(LIMITS.BRANCH).optional(),
    /** The repository's main checkout; absent for `unused`. */
    main: folder.optional(),
  })
  .refine((asked) => asked.why === 'unused' || (asked.project !== undefined && asked.branch !== undefined && asked.main !== undefined), {
    message: 'a worktree is removed with its project, branch and main checkout',
    path: ['branch'],
  })
export type CheckoutRemoveParams = z.infer<typeof checkoutRemoveParams>

/**
 * A keeper's answer: `removed` (the folder is gone; `branchDeleted` when its local branch went too),
 * `kept` (it stays, `why` in words: what is in it, or what is running there), `gone` (there was nothing
 * there).
 */
export const CHECKOUT_REMOVE_OUTCOMES = ['removed', 'kept', 'gone'] as const
export const checkoutRemoveResult = z.object({
  outcome: z.enum(CHECKOUT_REMOVE_OUTCOMES),
  why: z.string().max(LIMITS.REASON).default(''),
  branchDeleted: z.boolean().default(false),
  /** What the folder took, when the keeper had measured it. */
  bytes: z.number().int().min(0).nullable().default(null),
})
export type CheckoutRemoveResult = z.infer<typeof checkoutRemoveResult>

/** What another module's server posts to a keeper's `sizes` (`vouchCaller`): one project's folder. */
export const checkoutSizesParams = z.object({ project: folder })
export type CheckoutSizesParams = z.infer<typeof checkoutSizesParams>

/** One worktree of a project and what it takes. `space` only for one Kehikot made; null for another's. */
export const checkoutSizeSchema = z.object({
  folder,
  branch: z.string().max(LIMITS.BRANCH).nullable(),
  space: spaceIdsSchema.nullable(),
  spaceName: z.string().max(LIMITS.TITLE).catch(''),
  /** Bytes on the disk; null while not measured. */
  bytes: z.number().int().min(0).nullable(),
  measuredAt: z.number().int().min(0).nullable(),
})
export type CheckoutSize = z.infer<typeof checkoutSizeSchema>

export const checkoutSizesResult = z.object({ checkouts: z.array(checkoutSizeSchema).max(CHECKOUTS_MAX) })
export type CheckoutSizesResult = z.infer<typeof checkoutSizesResult>

/* ---------------------------------------------------------------- the rule */

/** What `mergedCheckout` reads of one worktree. */
export interface MergedFacts {
  /** The host's `merged`. */
  merged: boolean | null
  /** The host's `head`: the change's head commit as the tracker recorded it. */
  head: string | null
  /** The worktree's HEAD, as git says it now. */
  localHead: string
  /** The local HEAD is in the branch the change was merged into, as last fetched (`merge-base --is-ancestor`). */
  contained: boolean
}

/**
 * THE RULE for "its work is merged", whatever way it was merged. The tracker has to say merged; then either
 * the local HEAD is in the target branch (a merge commit, a fast-forward), or the head the tracker recorded
 * is exactly the local HEAD (a squash or a rebase, which leave no ancestry). A commit made after the change
 * merged keeps it. Pure.
 */
export function mergedCheckout(facts: MergedFacts): boolean {
  if (facts.merged !== true) return false
  if (facts.contained) return true
  return facts.head !== null && FULL_COMMIT_SHA.test(facts.head) && facts.head === facts.localHead
}

/** The settings a host and a keeper start with: all the person's to change. */
export const CHECKOUT_DEFAULTS = {
  /** Past this many folders of a project, the person is asked before another is made. */
  folders: 15,
  /** After this many quiet days, one Inbox line asks: keep, finish or remove. */
  quietDays: 30,
  /** A keeper removes merged worktrees by itself. */
  auto: true,
  /** …once nothing happened in one for this many hours. */
  waitHours: 1,
} as const
