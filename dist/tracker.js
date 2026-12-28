import { z } from './zod.js';
import { LIMITS } from './limits.js';
import { ref } from './fragments.js';
/**
 * The shared tracker reading: what the issues, merge requests and pull requests a project names last said about
 * themselves, read once by the host and handed to every module that asks. A row is assignable to `Sighting`
 * from `/facets`. A field the tracker does not record is absent, never guessed; `null` is a fact.
 * Design notes: docs/tracker.md.
 */
/** The trackers a host may read. Open to more — Jira, Gitea — by an entry here. */
export const TRACKERS = ['github', 'gitlab'];
/**
 * A piece of work, or a change to code. The same two words `facets.ts` uses,
 * and spelled again here rather than imported, because the main entry does not
 * reach into a subpath; the test file holds the two in step.
 */
export const TRACKER_KINDS = ['issue', 'change'];
/** Where it is. `merged` only ever applies to a change. */
export const TRACKER_STATES = ['open', 'closed', 'merged'];
/**
 * How much of a ref to read. `summary` is the row: enough to draw it, filter it and decide whether
 * it is done. `detail` adds its description, the files a change touched and who approved; it costs
 * a call per ref, so it is asked for by name, a few refs at a time.
 */
export const TRACKER_DETAILS = ['summary', 'detail'];
/** A change's head pipeline, in GitLab's words; GitHub's check rollup is mapped onto them. */
export const PIPELINE_STATES = ['success', 'failed', 'running', 'pending', 'canceled', 'skipped', 'manual'];
/**
 * Where a change's review stands. `approved`: enough approvals, or GitHub's `APPROVED`.
 * `changes-requested`: GitHub only; GitLab has no such verdict. `required`: it still needs one.
 */
export const REVIEW_STATES = ['approved', 'changes-requested', 'required'];
/**
 * How two refs are tied together, from the side of the row carrying the link. `closes`: this change
 * says it delivers that issue. `closed-by`: the reverse, on the issue. A link is only the change's
 * own closing claim, never a mere cross-reference. A change that says it delivers PART of an issue
 * ("Part of #12") is not a link: it is in `contributes` and `contributedBy` (2.26.0), which are
 * separate fields so that a module built before them, whose schema knows only these two words, reads
 * a row from a newer host whole.
 */
export const LINK_RELATIONS = ['closes', 'closed-by'];
/**
 * What kind of GitLab work item an issue is, when it is not a plain issue (2.11.0): GitLab's
 * `Issue.type` (GraphQL enum `IssueType`) in lower case, `ISSUE` left out. `task` is a task (a
 * child of an issue), `incident` an incident, `test_case` a test case, `requirement` a requirement,
 * `objective` and `key_result` the OKR types, `epic` a work-item epic, `ticket` a Service Desk
 * ticket. GitHub has no such types.
 */
export const WORK_ITEM_TYPES = ['task', 'incident', 'test_case', 'requirement', 'objective', 'key_result', 'epic', 'ticket'];
const instant = /*#__PURE__*/ z.string().datetime({ offset: true });
const word = /*#__PURE__*/ z.string().max(LIMITS.TRACKER_WORD);
const person = /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_PERSON);
export const trackerLinkSchema = /*#__PURE__*/ z.object({
    /** The other ref, spelled the way `spellTrackerRef` spells it. */
    ref,
    relation: /*#__PURE__*/ z.enum(LINK_RELATIONS),
    /**
     * On a `closed-by` link (2.100.0): where the closing change stands — `open`, `merged` or `closed`
     * without merging. It is what lets an issue say "closing in !56" while that change is still open,
     * even when the change's own row is not in the reading. Absent when the host did not know (an
     * older host; a change it never read); dropped, not fatal, when it does not parse.
     */
    state: /*#__PURE__*/ z.enum(TRACKER_STATES).optional().catch(undefined),
    /** On a `closed-by` link to an open change (2.100.0): whether that change is a draft. Absent when unknown. */
    draft: /*#__PURE__*/ z.boolean().optional().catch(undefined),
});
/** One file a change touched. Counts are absent where the tracker did not say. */
export const trackerFileSchema = /*#__PURE__*/ z.object({
    path: /*#__PURE__*/ z.string().min(1).max(LIMITS.PATH),
    additions: /*#__PURE__*/ z.number().int().min(0).optional(),
    deletions: /*#__PURE__*/ z.number().int().min(0).optional(),
});
/**
 * What a comment in a ref's `detail` is (2.98.0). `comment`: a comment on the item's conversation.
 * `review`: a review submitted with words (GitHub's review body; GitLab has none apart from notes).
 * `line`: a comment on a line of a change's diff, with `path` saying which file.
 */
export const COMMENT_KINDS = ['comment', 'review', 'line'];
/**
 * One comment on an item, as its tracker last said (2.98.0). The text is Markdown as written,
 * clipped at `LIMITS.TRACKER_COMMENT` (`bodyClipped` says so); a module renders it as text or as
 * Markdown without raw HTML, never as markup the tracker sent. A tracker's own notes about the
 * item (GitLab's system notes: "changed the description", "added 1 commit") are not comments.
 */
export const trackerCommentSchema = /*#__PURE__*/ z.object({
    /** The tracker's id for it, as a string; unique within the item. */
    id: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_WORD),
    kind: /*#__PURE__*/ z.enum(COMMENT_KINDS).default('comment'),
    /** Who wrote it, by login. Absent when the tracker named nobody (a deleted account). */
    login: /*#__PURE__*/ person.optional(),
    /** Their display name, when the tracker gave one. */
    name: /*#__PURE__*/ person.optional(),
    at: instant,
    /** When it was last edited, when the tracker says it was. */
    editedAt: /*#__PURE__*/ instant.optional(),
    body: /*#__PURE__*/ z.string().max(LIMITS.TRACKER_COMMENT).default(''),
    bodyClipped: /*#__PURE__*/ z.boolean().default(false),
    /** Where a person reads it on its tracker, `https:`, when the host could spell one. */
    url: /*#__PURE__*/ z.string().max(LIMITS.URL).optional().catch(undefined),
    /** On a `line` comment: the file of the change it is on. */
    path: /*#__PURE__*/ z.string().max(LIMITS.PATH).optional(),
    /** On a `review`: what the review said, in `REVIEWER_STATES`' words (`approved`, `changes`, `commented`). */
    verdict: /*#__PURE__*/ z.enum(['approved', 'changes', 'commented']).optional(),
    /**
     * 2.109.0. True when the tracker says an automated account wrote it (GitHub's `Bot` author, GitLab's
     * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so a module can show it apart from
     * what people said. Absent when the tracker said nothing either way; never guessed from a name.
     */
    bot: /*#__PURE__*/ z.boolean().optional().catch(undefined),
});
/**
 * One check of a change's head commit (2.98.0): a GitHub check run or commit status, or a job of
 * a GitLab merge request's head pipeline. `state` in the same words as the row's `pipeline`.
 */
export const trackerCheckSchema = /*#__PURE__*/ z.object({
    name: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_LABEL),
    state: /*#__PURE__*/ z.enum(PIPELINE_STATES),
    /** Where a person sees it on its tracker, `https:`, when the host could spell one. */
    url: /*#__PURE__*/ z.string().max(LIMITS.URL).optional().catch(undefined),
    /** When its state last moved: finished, else started, else made. */
    at: /*#__PURE__*/ instant.optional().catch(undefined),
    /** GitLab: the stage the job is in. */
    stage: /*#__PURE__*/ z.string().max(LIMITS.TRACKER_LABEL).optional(),
});
/**
 * One commit of a change (2.187.0): its sha and the first line of its message, as the tracker gave
 * them. `title` is text, never markup; it may be empty, since git allows an empty message. `author` is
 * the tracker's login for who wrote it, else the name git recorded; `at` when it was authored. Either
 * is absent when the tracker did not say, and dropped, not fatal, when it does not parse.
 */
export const trackerCommitSchema = /*#__PURE__*/ z.object({
    sha: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_WORD),
    title: /*#__PURE__*/ z.string().max(LIMITS.TITLE),
    author: /*#__PURE__*/ person.optional().catch(undefined),
    at: /*#__PURE__*/ instant.optional().catch(undefined),
});
/** The milestone an item is in (2.98.0). `dueOn` is a calendar date, `YYYY-MM-DD`, when it has one. */
export const trackerMilestoneSchema = /*#__PURE__*/ z.object({
    title: /*#__PURE__*/ z.string().min(1).max(LIMITS.TITLE),
    url: /*#__PURE__*/ z.string().max(LIMITS.URL).optional().catch(undefined),
    dueOn: /*#__PURE__*/ z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional()
        .catch(undefined),
});
/**
 * Where a change from a fork comes from (2.98.0): the fork's repository and its branch. The row's
 * `headBranch` is left out for such a change, since no change here can target it; this says it.
 */
export const trackerForkSchema = /*#__PURE__*/ z.object({
    repo: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_REPO),
    branch: /*#__PURE__*/ z.string().min(1).max(LIMITS.BRANCH),
});
/**
 * What `detail: 'detail'` adds. Present on a row only when it was asked for
 * and has been read; a summary row has no `detail` at all, which is not the
 * same as a detail with an empty body.
 */
export const trackerDetailSchema = /*#__PURE__*/ z.object({
    /** The description, as written. Clipped at `TRACKER_BODY`, and `bodyClipped` says so. */
    body: /*#__PURE__*/ z.string().max(LIMITS.TRACKER_BODY).default(''),
    bodyClipped: /*#__PURE__*/ z.boolean().default(false),
    /** For a change: the files it touches. Empty for an issue. */
    files: /*#__PURE__*/ z.array(trackerFileSchema).max(LIMITS.TRACKER_FILES).default([]),
    /** More files than `TRACKER_FILES` were touched, and the list stops there. */
    filesClipped: /*#__PURE__*/ z.boolean().default(false),
    /** For a change: the commit the pipeline and the review are about. */
    headSha: /*#__PURE__*/ z.string().max(LIMITS.TRACKER_WORD).nullable().optional(),
    /** For a change: who approved it, by name. */
    approvedBy: /*#__PURE__*/ z.array(person).max(LIMITS.TRACKER_PEOPLE).optional(),
    /**
     * The item's milestone (2.98.0). Absent when it has none or the host did not read it; an older
     * host never sends it. Dropped, not fatal, when it does not parse.
     */
    milestone: /*#__PURE__*/ trackerMilestoneSchema.optional().catch(undefined),
    /**
     * The newest comments on the item, oldest first, at most `LIMITS.TRACKER_COMMENTS` (2.98.0):
     * its conversation, reviews with words, and on a change the comments on its lines. Absent when
     * the host did not read them; empty when there are none. Dropped, not fatal, when it does not parse.
     */
    comments: /*#__PURE__*/ z.array(trackerCommentSchema).max(LIMITS.TRACKER_COMMENTS).optional().catch(undefined),
    /**
     * How many comments the item has in all, by the tracker's count (2.98.0). More than
     * `comments.length` when the thread is longer than what is carried; the rest is on the tracker.
     */
    commentCount: /*#__PURE__*/ z.number().int().min(0).optional().catch(undefined),
    /**
     * For a change: the checks of its head commit, or the jobs of its head pipeline (2.98.0), in the
     * tracker's order. Absent when none ran or the host did not read them. Dropped, not fatal, when it
     * does not parse.
     */
    checks: /*#__PURE__*/ z.array(trackerCheckSchema).max(LIMITS.TRACKER_CHECKS).optional().catch(undefined),
    /**
     * For a change: how many approvals its tracker's rule asks for and how many it has (2.101.0), so
     * "1 of 2" is a fact the host read. Absent when the change has no approval rule, from an older
     * host and where the host did not read it; dropped, not fatal, when it does not parse.
     */
    approvals: /*#__PURE__*/ z
        .object({ given: /*#__PURE__*/ z.number().int().min(0).max(999), required: /*#__PURE__*/ z.number().int().min(1).max(999) })
        .optional()
        .catch(undefined),
    /** More checks than `TRACKER_CHECKS` ran, and the list stops there. (2.98.0) */
    checksClipped: /*#__PURE__*/ z.boolean().optional().catch(undefined),
    /**
     * For a change: its commits (2.187.0), the newest `LIMITS.TRACKER_COMMITS`, oldest first, so the
     * last is the newest. A commit's title is the quickest read of what a change was about. Absent for
     * an issue, from an older host and where the host did not read them; dropped, not fatal, when it
     * does not parse. How many there are in all is `commitCount`.
     */
    commits: /*#__PURE__*/ z.array(trackerCommitSchema).max(LIMITS.TRACKER_COMMITS).optional().catch(undefined),
    /** More commits than `TRACKER_COMMITS` were made, and the list holds the newest. (2.187.0) */
    commitsClipped: /*#__PURE__*/ z.boolean().optional().catch(undefined),
    /**
     * How many commits the change has in all, by the tracker's count (2.187.0): more than
     * `commits.length` when the list was clipped, so "and 12 more" is a fact the host read. Absent
     * when the tracker did not say; dropped, not fatal, when it does not parse.
     */
    commitCount: /*#__PURE__*/ z.number().int().min(0).optional().catch(undefined),
    /** For a change from a fork: the fork and its branch (2.98.0). Absent for a change from the row's own repository. */
    fork: /*#__PURE__*/ trackerForkSchema.optional().catch(undefined),
    /** When this detail was read, which may be earlier than the row's `readAt`. */
    readAt: instant,
});
/**
 * Where an item stands on one of the project's own boards: a GitHub Project (v2) and its Status
 * option, or a GitLab issue board and the list whose label the item carries. `board` is the
 * board's title, `name` the column. A closed item on a GitLab board is in its Closed list. (2.6.0)
 */
export const trackerColumnSchema = /*#__PURE__*/ z.object({
    /** The column: a GitHub Project's Status option, or a GitLab board list's label (`Closed` for a closed item). */
    name: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_LABEL),
    /** The board's title: a GitHub Project v2 title, or a GitLab board name. */
    board: /*#__PURE__*/ z.string().min(1).max(LIMITS.TITLE),
    /** Where the board is, when the tracker said. */
    boardUrl: /*#__PURE__*/ z.string().max(LIMITS.URL).optional(),
});
/**
 * Where one reviewer of a change stands (2.7.0). `requested`: asked and not yet reviewed (a GitHub
 * review request, a GitLab reviewer who has not approved). `approved`, `changes` (GitHub's
 * `CHANGES_REQUESTED`) and `commented` are their latest review.
 */
export const REVIEWER_STATES = ['requested', 'approved', 'changes', 'commented'];
/**
 * The person's roles on a row, worked out by the host from who the person is on that row's tracker
 * (2.7.0). `reviewer-asked`: asked to review and not done; `reviewer-done`: has reviewed. Being
 * mentioned in a comment is not a role.
 */
export const MY_ROLES = ['reviewer-asked', 'reviewer-done', 'author', 'assignee'];
/** One reviewer of a change, by login. `name` is the display name when the tracker gave one. (2.7.0) */
export const trackerReviewerSchema = /*#__PURE__*/ z.object({
    login: person,
    name: /*#__PURE__*/ person.optional(),
    state: /*#__PURE__*/ z.enum(REVIEWER_STATES),
    /**
     * When their latest review was submitted: the approval, the changes requested or the review that
     * made `state` (2.67.0). Absent for `requested` with no review, and where the tracker did not say.
     * Dropped, not fatal, when it does not parse.
     */
    reviewedAt: /*#__PURE__*/ instant.optional().catch(undefined),
    /** Commit the latest review was given on (2.216.0). Absent when unknown, even on a renewed request. */
    reviewedSha: /*#__PURE__*/ word.min(1).optional().catch(undefined),
    /**
     * The latest thing they did on the item among what the host read (2.67.0): a comment, a note in a
     * thread, a review or an approval. A reviewer still `requested` who has commented has started.
     * Absent when the host read nothing of theirs, which is not "has done nothing": a host reads a
     * bounded number of the newest notes. Dropped, not fatal, when it does not parse.
     */
    activeAt: /*#__PURE__*/ instant.optional().catch(undefined),
    /** Latest reply by somebody else on the change (2.213.0). */
    lastReplyAt: /*#__PURE__*/ instant.optional().catch(undefined),
    /** Only true when the host can distinguish no activity from an incomplete history (2.213.0). */
    historyComplete: /*#__PURE__*/ z.boolean().optional().catch(undefined),
    /**
     * The unresolved review threads they started (2.67.0). Only when the host read every thread on the
     * change; absent otherwise. Dropped, not fatal, when it does not parse.
     */
    openThreads: /*#__PURE__*/ z.number().int().min(0).optional().catch(undefined),
});
/** A change's review discussions: those that can be resolved, counted by whether they are. (2.7.0) */
export const trackerDiscussionsSchema = /*#__PURE__*/ z.object({
    resolved: /*#__PURE__*/ z.number().int().min(0),
    unresolved: /*#__PURE__*/ z.number().int().min(0),
});
/**
 * What the latest activity on an item was (2.8.0). `comment`: a comment or a review note; `review`: a
 * review submitted or an approval; `commit`: a commit pushed to a change; `state`: opened, closed,
 * reopened or merged.
 */
export const LAST_ACTIVITY_KINDS = ['comment', 'review', 'commit', 'state'];
/**
 * The latest thing somebody did on an item, among what the host read: its opening, comments, reviews,
 * commits and state changes (2.8.0). Absent when the host did not read them or could not tell who
 * did the latest one; the host never falls back to an earlier one.
 */
export const trackerActivitySchema = /*#__PURE__*/ z.object({
    /** Who did it, by login on the row's tracker. */
    login: person,
    at: instant,
    kind: /*#__PURE__*/ z.enum(LAST_ACTIVITY_KINDS),
    /**
     * Whether it was the person, worked out by the host the way it works out `myRoles`. Absent when the
     * host does not know who the person is there: a module then cannot tell, and does not guess.
     */
    mine: /*#__PURE__*/ z.boolean().optional(),
    /**
     * On `commit`: how many commits that push added, when the tracker said (2.67.0). Dropped, not
     * fatal, when it does not parse.
     */
    commits: /*#__PURE__*/ z.number().int().min(1).optional().catch(undefined),
    /**
     * On `comment`: the file a comment on a change's diff is on, as the change spells it (2.67.0).
     * Absent for a comment on the item as a whole. Dropped, not fatal, when it does not parse.
     */
    path: /*#__PURE__*/ z.string().min(1).max(LIMITS.PATH).optional().catch(undefined),
    /** On `comment` with a `path`: the line of the new file it is on, else of the old (2.67.0). */
    line: /*#__PURE__*/ z.number().int().min(1).optional().catch(undefined),
    /**
     * On `review`: what the review said (2.67.0) — `approved`, `changes` requested, or `commented`.
     * The same words as a reviewer's `state`. Dropped, not fatal, when it does not parse.
     */
    verdict: /*#__PURE__*/ z.enum(['approved', 'changes', 'commented']).optional().catch(undefined),
    /**
     * 2.111.0. True when the tracker says an automated account did it (GitHub's `Bot` actor, GitLab's
     * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so
     * a host can tell a bot's activity apart from what people did, as `bot` on a comment does. Absent
     * when the tracker said nothing either way; never guessed from a name. Dropped, not fatal, when it
     * does not parse.
     */
    bot: /*#__PURE__*/ z.boolean().optional().catch(undefined),
});
const branch = /*#__PURE__*/ z.string().min(1).max(LIMITS.BRANCH);
/**
 * Where a change sits in a stack of changes (2.8.0): changes in one repository, each targeting the
 * branch the one below it comes from. Worked out by the host across its reading, open changes only.
 * `below`: the open change whose head branch is this one's base. `above`: the open changes whose base
 * is this one's head branch, more than one where the stack forks. At least one of the two is there.
 * The whole stack is found by following `below` down and `above` up through the reading's rows.
 */
export const trackerStackSchema = /*#__PURE__*/ z
    .object({
    below: /*#__PURE__*/ ref.optional(),
    above: /*#__PURE__*/ z.array(ref).max(LIMITS.TRACKER_LINKS).default([]),
})
    .refine((s) => s.below !== undefined || s.above.length > 0, {
    message: 'A stack link names the change below or one above.',
});
/**
 * Whether a string is an `https:` URL. An avatar is drawn by a module's page from wherever the
 * tracker keeps it, so nothing but `https:` is carried: no `http:`, no `data:`, no `javascript:`. (2.10.0)
 */
export function isHttpsUrl(value) {
    try {
        return new URL(value).protocol === 'https:';
    }
    catch {
        return false;
    }
}
/** A person's picture: an absolute `https:` URL, at most `LIMITS.URL` long. (2.10.0) */
export const avatarUrlSchema = /*#__PURE__*/ z
    .string()
    .max(LIMITS.URL)
    .refine(isHttpsUrl, { message: 'An avatar is an absolute https: URL.' });
/**
 * What the tracker says about one person a row names by login (2.10.0). `name`: their display name,
 * when the tracker gave one. `avatarUrl`: their picture, absolute `https:`, as the tracker serves it
 * (a host makes a relative one absolute against the tracker's host, and drops one it cannot). An
 * entry says at least one of the two.
 */
export const trackerPersonSchema = /*#__PURE__*/ z
    .object({
    name: /*#__PURE__*/ person.optional(),
    avatarUrl: /*#__PURE__*/ avatarUrlSchema.optional(),
})
    .refine((p) => p.name !== undefined || p.avatarUrl !== undefined, {
    message: 'A person entry says a name or an avatar.',
});
/**
 * A branch linked to an issue (2.19.0): GitHub's Development branches (`linkedBranches`), GitLab's
 * related branches (named `<iid>-…`, as GitLab's "Create branch" names them). `url` is the branch on
 * its tracker, `https:`, when the host could spell one.
 */
export const trackerBranchSchema = /*#__PURE__*/ z.object({
    name: branch,
    url: /*#__PURE__*/ z.string().max(LIMITS.URL).optional(),
});
/** One ref, as the host last read it. Assignable to `Sighting` from `/facets`. */
export const trackerRowSchema = /*#__PURE__*/ z.object({
    /**
     * The ref this row answers for, spelled exactly as it was asked for or named in an epic (`gh#41`,
     * `!1848`, `gh:owner/repo#12`). Two spellings of one item are two rows with the same
     * `tracker`/`repo`/`number`.
     */
    ref,
    tracker: /*#__PURE__*/ z.enum(TRACKERS),
    /** The tracker's host: `github.com`, `gitlab.com`, `gitlab.example.org`. */
    host: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_HOST),
    /** `owner/repo` on GitHub, the full project path on GitLab. */
    repo: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_REPO),
    number: /*#__PURE__*/ z.number().int().positive(),
    kind: /*#__PURE__*/ z.enum(TRACKER_KINDS),
    state: /*#__PURE__*/ z.enum(TRACKER_STATES),
    title: /*#__PURE__*/ z.string().max(LIMITS.TITLE),
    url: /*#__PURE__*/ z.string().max(LIMITS.URL),
    /**
     * GitHub's `stateReason` on an issue, as GitHub spells it: `COMPLETED`,
     * `NOT_PLANNED`, `DUPLICATE`, `REOPENED`. Absent where the tracker has none —
     * every GitLab row and every change. `deriveDisposition` reads it.
     */
    stateReason: /*#__PURE__*/ word.nullable().optional(),
    /**
     * On an issue: whether a change that says it closes this one has merged —
     * GitLab's sign that a closed issue was done. Absent when nothing read says
     * either way. A change that only contributes to the issue (`contributedBy`)
     * never sets it.
     */
    closedByMerge: /*#__PURE__*/ z.boolean().optional(),
    /** On a change: whether it is marked draft. */
    draft: /*#__PURE__*/ z.boolean().optional(),
    labels: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_LABEL)).max(LIMITS.TRACKER_LABELS).default([]),
    assignees: /*#__PURE__*/ z.array(person).max(LIMITS.TRACKER_PEOPLE).default([]),
    author: /*#__PURE__*/ person.nullable().optional(),
    createdAt: /*#__PURE__*/ instant.nullable().optional(),
    updatedAt: /*#__PURE__*/ instant.nullable().optional(),
    /** Null on something still open; absent when the tracker did not say. */
    closedAt: /*#__PURE__*/ instant.nullable().optional(),
    mergedAt: /*#__PURE__*/ instant.nullable().optional(),
    links: /*#__PURE__*/ z.array(trackerLinkSchema).max(LIMITS.TRACKER_LINKS).default([]),
    /**
     * On a change: the issues it says it delivers part of without closing them (2.26.0) — "Part of
     * #12" or "Implements #12" in its description, or the forge listing it as related to the issue but
     * not as closing it. A mere mention is neither. Never a `closes` link, and a ref in `links` is not repeated
     * here. Absent from an older host and where nothing was read; dropped, not fatal, when it does
     * not parse.
     */
    contributes: /*#__PURE__*/ z.array(ref).max(LIMITS.TRACKER_LINKS).optional().catch(undefined),
    /**
     * On an issue: the changes that say they deliver part of it (2.26.0), the reverse of
     * `contributes`. Their merging never makes the issue closed or `closedByMerge`: the issue is
     * done when it is closed, or when a change in `links` as `closed-by` merges. Absent from an older
     * host and where nothing was read; dropped, not fatal, when it does not parse.
     */
    contributedBy: /*#__PURE__*/ z.array(ref).max(LIMITS.TRACKER_LINKS).optional().catch(undefined),
    /** 2.213.0. Source and target revisions at this reading, independent of older cached detail. */
    headSha: /*#__PURE__*/ word.min(1).optional().catch(undefined),
    baseSha: /*#__PURE__*/ word.min(1).optional().catch(undefined),
    /** The tracker's verdict for this pair of revisions. Missing means unknown, even on a green run. */
    conflicts: /*#__PURE__*/ z.boolean().optional().catch(undefined),
    needsRebase: /*#__PURE__*/ z.boolean().optional().catch(undefined),
    /** Opaque current run identity and the source revision it tested. Never order runs by this id. */
    pipelineId: /*#__PURE__*/ word.min(1).optional().catch(undefined),
    pipelineSha: /*#__PURE__*/ word.min(1).optional().catch(undefined),
    /** On a change: its head pipeline. Absent on issues and where none ran or none was read. */
    pipeline: /*#__PURE__*/ z.enum(PIPELINE_STATES).optional(),
    /**
     * On a change with a `pipeline`: where a person sees it on its tracker (2.34.0), `https:` — the
     * pipeline's own page where the tracker has one, else the change's checks page. Absent when the
     * host could not spell one; dropped, not fatal, when it does not parse.
     */
    pipelineUrl: /*#__PURE__*/ z.string().max(LIMITS.URL).optional().catch(undefined),
    /**
     * On a change with a `pipeline`: when its state last moved (2.34.0) — when it finished, else when
     * it started, else when it was made. Absent when the tracker did not say; dropped, not fatal,
     * when it does not parse.
     */
    pipelineAt: /*#__PURE__*/ instant.optional().catch(undefined),
    /** On a change: where its review stands. */
    review: /*#__PURE__*/ z.enum(REVIEW_STATES).optional(),
    /**
     * Where the item stands on the project's board (2.6.0). Absent when it is on no board, when the
     * project has none, or when the host could not read boards (a GitHub token without `read:project`)
     * — absent says nothing about which. On several boards: the first of `columns`.
     */
    column: /*#__PURE__*/ trackerColumnSchema.optional(),
    /** Every board the item is on, `column` first. Present only when it is on more than one. (2.6.0) */
    columns: /*#__PURE__*/ z.array(trackerColumnSchema).max(LIMITS.TRACKER_BOARDS).optional(),
    /**
     * On a change: its reviewers by login, asked and done (2.7.0). Absent when the host did not read
     * them; empty when nobody was asked and nobody reviewed.
     */
    reviewers: /*#__PURE__*/ z.array(trackerReviewerSchema).max(LIMITS.REVIEWERS).optional(),
    /** The author's login, beside `author` (which may be a display name). Null: the tracker named none. (2.7.0) */
    authorLogin: /*#__PURE__*/ person.nullable().optional(),
    /** The assignees' logins, beside `assignees`. (2.7.0) */
    assigneeLogins: /*#__PURE__*/ z.array(person).max(LIMITS.TRACKER_PEOPLE).optional(),
    /**
     * The person's roles on this item, worked out by the host from who they are on this row's tracker
     * (2.7.0). Absent when the host does not know who the person is there; empty when they have none.
     */
    myRoles: /*#__PURE__*/ z
        .array(/*#__PURE__*/ z.enum(MY_ROLES))
        .max(MY_ROLES.length)
        .refine((roles) => new Set(roles).size === roles.length, { message: 'A role is named once.' })
        .optional(),
    /** On a change: its resolvable review discussions, resolved and not. (2.7.0) */
    discussions: /*#__PURE__*/ trackerDiscussionsSchema.optional(),
    /** On a change: when its head was last pushed, or its last commit's time where the tracker gives no push. (2.7.0) */
    lastPushAt: /*#__PURE__*/ instant.optional(),
    /** On a change: the branch it would merge into (GitHub's base, GitLab's target). (2.8.0) */
    baseBranch: /*#__PURE__*/ branch.optional(),
    /**
     * On a change: the branch it comes from (GitHub's head, GitLab's source), when it lives in the
     * row's own repository. Absent for a change from a fork, whose branch no change here can target. (2.8.0)
     */
    headBranch: /*#__PURE__*/ branch.optional(),
    /**
     * On an open change: where it sits in a stack of open changes (2.8.0). Absent when it is in none, or
     * when the host did not read branches.
     */
    stack: /*#__PURE__*/ trackerStackSchema.optional(),
    /** The latest activity on the item and who did it (2.8.0). Absent when not read or not attributable. */
    lastActivity: /*#__PURE__*/ trackerActivitySchema.optional(),
    /**
     * The people the row names by login — `reviewers[].login`, `assigneeLogins`, `authorLogin`,
     * `lastActivity.login` — keyed by that login, with their display name and avatar where the
     * tracker gave them (2.10.0). One map for the row rather than a field beside every login. Absent
     * when the host did not read them; a login missing from it has nothing known. At most
     * `LIMITS.ROW_PEOPLE` entries.
     */
    people: /*#__PURE__*/ z
        .record(person, trackerPersonSchema)
        .refine((m) => Object.keys(m).length <= LIMITS.ROW_PEOPLE, {
        message: `A row names at most ${LIMITS.ROW_PEOPLE} people.`,
    })
        .optional(),
    /**
     * On a GitLab issue that is a work item of another type: which (2.11.0). Absent on a plain issue,
     * on a change, on every GitHub row, on a type outside `WORK_ITEM_TYPES` (a namespace's own
     * configured type), and where the host could not read the type (an older GitLab). A module
     * that tells tasks from issues reads `workItem === 'task'`.
     */
    workItem: /*#__PURE__*/ z.enum(WORK_ITEM_TYPES).optional(),
    /**
     * On an issue: the branches linked to it (2.19.0) — GitHub's Development branches, GitLab's
     * related branches. Absent when the host did not read them (an older host, a tracker that would
     * not say); empty when it read them and there are none. At most `LIMITS.TRACKER_BRANCHES`.
     */
    branches: /*#__PURE__*/ z.array(trackerBranchSchema).max(LIMITS.TRACKER_BRANCHES).optional(),
    /** When the host read this row. A scoped refresh moves some rows and not others. */
    readAt: instant,
    detail: /*#__PURE__*/ trackerDetailSchema.optional(),
});
/** One place the host reads (per source, not per tracker), and how that went last time. */
export const trackerSourceSchema = /*#__PURE__*/ z.object({
    tracker: /*#__PURE__*/ z.enum(TRACKERS),
    host: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_HOST),
    repo: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_REPO),
    /**
     * Short spellings — `gh#41`, `gl#12`, `!7` — resolve to the default source of
     * their tracker. A project has at most one default per tracker.
     */
    default: /*#__PURE__*/ z.boolean().default(false),
    /** Whether its recent issues and changes are listed, beyond the refs somebody named. */
    listed: /*#__PURE__*/ z.boolean().default(false),
    /** When this source was last read successfully. Null if it never has been. */
    at: /*#__PURE__*/ instant.nullable().default(null),
    /**
     * Why the last read of this source failed, in a sentence a person can act
     * on, or null. A failure never blanks the rows the source last gave: they
     * stay, with their own `readAt`, and this says why they are not newer.
     */
    error: /*#__PURE__*/ z.string().max(LIMITS.REASON).nullable().default(null),
    refreshing: /*#__PURE__*/ z.boolean().default(false),
});
/**
 * Why a ref asked for has no row. `pending`: not read yet, a read has been started; ask again when
 * `context.tracker.at` moves. `not-found`: the tracker has no such item. `no-tracker`: the spelling names no
 * tracker this project reads, or `readTrackerRef` cannot read it. `failed`: see `sources[].error`.
 */
export const MISSING_REASONS = ['pending', 'not-found', 'no-tracker', 'failed'];
export const trackerMissingSchema = /*#__PURE__*/ z.object({
    ref,
    reason: /*#__PURE__*/ z.enum(MISSING_REASONS),
});
/**
 * What `tracker.get` answers: the host's latest reading, at once, never waiting on a tracker. Refs
 * not read yet come back in `missing` as `pending` and a read is started; ask again when
 * `context.tracker.at` moves.
 */
export const trackerReadingResult = /*#__PURE__*/ z.object({
    /** When the reading last changed. Null when nothing has ever been read for this project. */
    at: /*#__PURE__*/ instant.nullable().default(null),
    /** Whether a read is in flight for this project right now. */
    refreshing: /*#__PURE__*/ z.boolean().default(false),
    sources: /*#__PURE__*/ z.array(trackerSourceSchema).max(LIMITS.TRACKER_SOURCES).default([]),
    rows: /*#__PURE__*/ z.array(trackerRowSchema).max(LIMITS.TRACKER_ROWS).default([]),
    missing: /*#__PURE__*/ z.array(trackerMissingSchema).max(LIMITS.TRACKER_ROWS).default([]),
});
/**
 * What became of a `tracker.refresh`; all three are `ok: true`. `read`: every source asked about was read.
 * `failed`: at least one was not; its earlier rows stay. `declined`: the host would not read. Answered when the
 * read lands, so pass `within: TRACKER_REFRESH_WITHIN_MS`; a caller that times out loses nothing.
 */
export const REFRESH_OUTCOMES = ['read', 'failed', 'declined'];
export const trackerRefreshResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(REFRESH_OUTCOMES),
    /** The reading's `at` after this refresh. */
    at: /*#__PURE__*/ instant.nullable().default(null),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
// Sixty local calendar days may include a fall-back transition.
const mergeWindow = /*#__PURE__*/ z.object({ from: /*#__PURE__*/ z.string().datetime(), until: /*#__PURE__*/ z.string().datetime() });
function validMergeWindow({ from, until }) {
    const span = Date.parse(until) - Date.parse(from);
    return span > 0 && span <= 61 * 86_400_000;
}
/** On demand only. The caller caps until at now. The host checks both read and refresh (2.211.0). */
export const trackerMergesParams = /*#__PURE__*/ mergeWindow.refine(validMergeWindow, 'Expected a positive window of at most 61 days');
const mergeSource = /*#__PURE__*/ trackerSourceSchema.pick({ tracker: true, host: true, repo: true }).extend({
    complete: /*#__PURE__*/ z.boolean(),
    error: /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.REASON).nullable(),
    rows: /*#__PURE__*/ z.array(trackerRowSchema).max(LIMITS.TRACKER_ROWS),
}).refine(source => source.complete === (source.error === null), 'Explain any incomplete read');
/** One entry per configured source, including verified rows from partial reads (2.211.0). */
export const trackerMergesResult = /*#__PURE__*/ mergeWindow.extend({
    sources: /*#__PURE__*/ z.array(mergeSource).max(LIMITS.TRACKER_SOURCES),
}).refine(validMergeWindow, 'Expected a positive window of at most 61 days').refine(({ from, until, sources }) => {
    const start = Date.parse(from);
    const end = Date.parse(until);
    return sources.every(source => source.rows.every(row => {
        if (row.tracker !== source.tracker || row.host !== source.host || row.repo !== source.repo)
            return false;
        if (row.kind !== 'change' || row.state !== 'merged' || !row.mergedAt)
            return false;
        const merged = Date.parse(row.mergedAt);
        return merged >= start && merged < end;
    }));
}, 'Expected merged changes from this source in [from, until)');
/** One board of the project, with its columns in board order. See `tracker.columns`. (2.6.0) */
export const trackerBoardSchema = /*#__PURE__*/ z.object({
    board: /*#__PURE__*/ z.string().min(1).max(LIMITS.TITLE),
    boardUrl: /*#__PURE__*/ z.string().max(LIMITS.URL).optional(),
    /** The columns, left to right as the board shows them. */
    columns: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_LABEL)).max(LIMITS.TRACKER_COLUMNS).default([]),
});
/**
 * What `tracker.columns` answers: the boards of the project's sources and their columns, from the
 * host's reading. Empty when the project has no board or the host could not read them. (2.6.0)
 */
export const trackerColumnsResult = /*#__PURE__*/ z.object({
    boards: /*#__PURE__*/ z.array(trackerBoardSchema).max(LIMITS.TRACKER_BOARDS).default([]),
});
/** The image types `tracker.image` passes on; anything else is declined as `type`. SVG is never one: it can carry script. */
export const TRACKER_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'];
/**
 * Why `tracker.image` did not return an image (2.101.0). `host`: the address is not on the item's
 * tracker or one of its known upload hosts, so the host never fetched it. `type`: it is not an
 * image of a type in `TRACKER_IMAGE_TYPES`. `size`: more than `LIMITS.TRACKER_IMAGE_BYTES`.
 * `unreadable`: the tracker would not give it (no sign-in, gone, offline).
 */
export const TRACKER_IMAGE_REFUSALS = ['host', 'type', 'size', 'unreadable'];
/**
 * What `tracker.image` answers (2.101.0): the image's bytes as `base64` with its `mime`, fetched by
 * the host with the person's own sign-in, or `declined` with the reason. The page never sees a
 * credential and never loads an address itself; it turns `base64` into a `blob:` or `data:` address.
 */
export const trackerImageResult = /*#__PURE__*/ z.discriminatedUnion('outcome', [
    /*#__PURE__*/ z.object({
        outcome: /*#__PURE__*/ z.literal('image'),
        mime: /*#__PURE__*/ z.enum(TRACKER_IMAGE_TYPES),
        base64: /*#__PURE__*/ z.string().max(LIMITS.TRACKER_IMAGE_BASE64),
    }),
    /*#__PURE__*/ z.object({ outcome: /*#__PURE__*/ z.literal('declined'), why: /*#__PURE__*/ z.enum(TRACKER_IMAGE_REFUSALS) }),
]);
/**
 * 2.191.0. The pictures a change's CI took, which a run keeps in archives (a GitHub Actions artifact): listed with
 * `tracker.shots`, one archive downloaded with `tracker.shotsOpen`, one picture handed over with `tracker.shot`. Each is
 * asked on the person's press and the host does nothing for them before it: no listing with a detail, no timer.
 * Design notes: docs/methods.md.
 */
/** The image types a host takes out of an archive, judged by their first bytes and never by a name. Never SVG. */
export const TRACKER_SHOT_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
/**
 * Why there are no pictures. `host`: the run is not one of that change's own checks, so nothing was asked of the
 * tracker. `size`: the archive is over what was agreed (`most`) or a limit. `unreadable`: the tracker would not give
 * it (no sign-in, gone, offline), or it is no archive. `expired`: the tracker no longer keeps it. `none`: it holds no
 * picture. `unsupported`: the host does not read this tracker's archives. A word from a newer host reads `unreadable`.
 */
export const TRACKER_SHOTS_REFUSALS = ['host', 'size', 'unreadable', 'expired', 'none', 'unsupported'];
const shotsDeclined = /*#__PURE__*/ z.object({ outcome: /*#__PURE__*/ z.literal('declined'), why: /*#__PURE__*/ z.enum(TRACKER_SHOTS_REFUSALS).catch('unreadable') });
/** An archive as the tracker names it: the host's to spell, opaque to a module, and safe in an address. */
export const trackerArchiveId = /*#__PURE__*/ z.string().regex(/^[A-Za-z0-9_-]{1,64}$/);
/** One archive of a run: its name is text; `bytes` is its size as it would be sent, to say before anything is downloaded. */
export const trackerShotArchiveSchema = /*#__PURE__*/ z.object({
    id: trackerArchiveId,
    name: /*#__PURE__*/ z.string().min(1).max(LIMITS.TRACKER_LABEL),
    bytes: /*#__PURE__*/ z.number().int().min(0),
    /** The host has it already: opening it downloads nothing. */
    held: /*#__PURE__*/ z.boolean().default(false),
    /** When the tracker drops it, when it said. */
    expiresAt: /*#__PURE__*/ instant.optional().catch(undefined),
});
/** What `tracker.shots` answers (2.191.0): a run's archives, pictures or not, for the tracker does not say which hold any. */
export const trackerShotsResult = /*#__PURE__*/ z.discriminatedUnion('outcome', [
    /*#__PURE__*/ z.object({
        outcome: /*#__PURE__*/ z.literal('listed'),
        archives: /*#__PURE__*/ z.array(trackerShotArchiveSchema).max(LIMITS.TRACKER_SHOT_ARCHIVES),
        /** The run has more archives than these. */
        clipped: /*#__PURE__*/ z.boolean().default(false),
    }),
    shotsDeclined,
]);
/**
 * One picture of an opened archive: `n` is what `tracker.shot` is asked with. `label` is the last part of the name it
 * had in the archive, as text for a person (`idle-dark-280.png`): never a path, and nothing is found by it.
 */
export const trackerShotSchema = /*#__PURE__*/ z.object({
    n: /*#__PURE__*/ z.number().int().min(0).max(LIMITS.TRACKER_SHOTS - 1),
    label: /*#__PURE__*/ z.string().max(LIMITS.TRACKER_LABEL),
    mime: /*#__PURE__*/ z.enum(TRACKER_SHOT_TYPES),
    bytes: /*#__PURE__*/ z.number().int().min(0).max(LIMITS.TRACKER_IMAGE_BYTES),
});
/** What `tracker.shotsOpen` answers (2.191.0): the archive's pictures, in the archive's order, without their bytes. */
export const trackerShotsOpenResult = /*#__PURE__*/ z.discriminatedUnion('outcome', [
    /*#__PURE__*/ z.object({
        outcome: /*#__PURE__*/ z.literal('opened'),
        pictures: /*#__PURE__*/ z.array(trackerShotSchema).min(1).max(LIMITS.TRACKER_SHOTS),
        /** The archive holds more than was taken out of it: past a limit, or a picture too large to show. */
        clipped: /*#__PURE__*/ z.boolean().default(false),
    }),
    shotsDeclined,
]);
/** How long to wait for a `tracker.shotsOpen` to answer: it downloads an archive. Pass it as `within`. (2.191.0) */
export const TRACKER_SHOTS_WITHIN_MS = 120_000;
/** How long to wait for a `tracker.refresh` to answer. A read of a few hundred refs over two trackers. */
export const TRACKER_REFRESH_WITHIN_MS = 90_000;
/**
 * The half that travels in the context: when the reading was last read (`at`), whether one is in flight, and
 * (2.185.0) when its content last changed (`changedAt`). The reading itself is not in the context; a module that
 * declared `reacts: ['tracker']` re-asks `tracker.get` when `trackerChangedAt` moves. `{ at: null, refreshing: false }`:
 * nothing read, nothing being read.
 */
export const trackerSignalSchema = /*#__PURE__*/ z.object({
    at: /*#__PURE__*/ instant.nullable().default(null),
    refreshing: /*#__PURE__*/ z.boolean().default(false),
    /**
     * 2.185.0. When what the reading holds last changed: its rows, sources and the rest, apart from the times a read
     * moves. A scheduled read that found everything as it was moves `at` and leaves this where it was, so a module
     * asks again only for a real change. Absent from an older host: `trackerChangedAt` falls back to `at`.
     */
    changedAt: /*#__PURE__*/ instant.nullable().optional().catch(undefined),
});
/**
 * 2.185.0. When to ask `tracker.get` again: the signal's `changedAt` where the host says it, else `at` (an older host,
 * which moved `at` on every read). Null when nothing was ever read.
 */
export function trackerChangedAt(signal) {
    if (!signal)
        return null;
    if (signal.changedAt !== undefined)
        return signal.changedAt;
    return signal.at ?? null;
}
const NUMBER = '([1-9][0-9]{0,9})';
const REPO = '([A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)+)';
const SPELLINGS = [
    { re: /*#__PURE__*/ new RegExp(`^gh#${NUMBER}$`), read: (m) => ({ tracker: 'github', repo: null, kind: null, number: +m[1] }) },
    { re: /*#__PURE__*/ new RegExp(`^gh:${REPO}#${NUMBER}$`), read: (m) => ({ tracker: 'github', repo: m[1], kind: null, number: +m[2] }) },
    { re: /*#__PURE__*/ new RegExp(`^(?:gl)?#${NUMBER}$`), read: (m) => ({ tracker: 'gitlab', repo: null, kind: 'issue', number: +m[1] }) },
    { re: /*#__PURE__*/ new RegExp(`^(?:gl)?!${NUMBER}$`), read: (m) => ({ tracker: 'gitlab', repo: null, kind: 'change', number: +m[1] }) },
    { re: /*#__PURE__*/ new RegExp(`^gl:${REPO}#${NUMBER}$`), read: (m) => ({ tracker: 'gitlab', repo: m[1], kind: 'issue', number: +m[2] }) },
    { re: /*#__PURE__*/ new RegExp(`^gl:${REPO}!${NUMBER}$`), read: (m) => ({ tracker: 'gitlab', repo: m[1], kind: 'change', number: +m[2] }) },
];
/**
 * Read a ref spelling, or null for one this protocol does not know (a host answers it `no-tracker`). `gh#41`,
 * `gh:owner/repo#41`: GitHub issue or pull request, kind null. `gl#12`/`#12`: GitLab issue; `gl!7`/`!7`: merge
 * request; `gl:group/project#12`, `gl:group/project!7`. Short forms mean the default repository.
 */
export function readTrackerRef(spelling) {
    if (spelling.length > LIMITS.REF)
        return null;
    for (const { re, read } of SPELLINGS) {
        const m = re.exec(spelling);
        if (m)
            return read(m);
    }
    return null;
}
/**
 * The one spelling a host uses for a ref it found rather than was asked about. Short when the repository is its
 * tracker's default (`gh#41`, `#12`, `!7`), qualified otherwise (`gh:owner/repo#41`, `gl:group/project#12`). A
 * qualified spelling longer than `LIMITS.REF` is left out by the host, never clipped.
 */
export function spellTrackerRef(name) {
    if (name.tracker === 'github')
        return name.isDefault ? `gh#${name.number}` : `gh:${name.repo}#${name.number}`;
    const mark = name.kind === 'change' ? '!' : '#';
    return name.isDefault ? `${mark}${name.number}` : `gl:${name.repo}${mark}${name.number}`;
}
