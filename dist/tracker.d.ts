import { z } from './zod.js';
/**
 * The shared tracker reading: what the issues, merge requests and pull requests a project names last said about
 * themselves, read once by the host and handed to every module that asks. A row is assignable to `Sighting`
 * from `/facets`. A field the tracker does not record is absent, never guessed; `null` is a fact.
 * Design notes: docs/tracker.md.
 */
/** The trackers a host may read. Open to more — Jira, Gitea — by an entry here. */
export declare const TRACKERS: readonly ["github", "gitlab"];
export type Tracker = (typeof TRACKERS)[number];
/**
 * A piece of work, or a change to code. The same two words `facets.ts` uses,
 * and spelled again here rather than imported, because the main entry does not
 * reach into a subpath; the test file holds the two in step.
 */
export declare const TRACKER_KINDS: readonly ["issue", "change"];
/** Where it is. `merged` only ever applies to a change. */
export declare const TRACKER_STATES: readonly ["open", "closed", "merged"];
/**
 * How much of a ref to read. `summary` is the row: enough to draw it, filter it and decide whether
 * it is done. `detail` adds its description, the files a change touched and who approved; it costs
 * a call per ref, so it is asked for by name, a few refs at a time.
 */
export declare const TRACKER_DETAILS: readonly ["summary", "detail"];
export type TrackerDetail = (typeof TRACKER_DETAILS)[number];
/** A change's head pipeline, in GitLab's words; GitHub's check rollup is mapped onto them. */
export declare const PIPELINE_STATES: readonly ["success", "failed", "running", "pending", "canceled", "skipped", "manual"];
export type PipelineState = (typeof PIPELINE_STATES)[number];
/**
 * Where a change's review stands. `approved`: enough approvals, or GitHub's `APPROVED`.
 * `changes-requested`: GitHub only; GitLab has no such verdict. `required`: it still needs one.
 */
export declare const REVIEW_STATES: readonly ["approved", "changes-requested", "required"];
export type ReviewState = (typeof REVIEW_STATES)[number];
/**
 * How two refs are tied together, from the side of the row carrying the link. `closes`: this change
 * says it delivers that issue. `closed-by`: the reverse, on the issue. A link is only the change's
 * own closing claim, never a mere cross-reference. A change that says it delivers PART of an issue
 * ("Part of #12") is not a link: it is in `contributes` and `contributedBy` (2.26.0), which are
 * separate fields so that a module built before them, whose schema knows only these two words, reads
 * a row from a newer host whole.
 */
export declare const LINK_RELATIONS: readonly ["closes", "closed-by"];
export type LinkRelation = (typeof LINK_RELATIONS)[number];
/**
 * What kind of GitLab work item an issue is, when it is not a plain issue (2.11.0): GitLab's
 * `Issue.type` (GraphQL enum `IssueType`) in lower case, `ISSUE` left out. `task` is a task (a
 * child of an issue), `incident` an incident, `test_case` a test case, `requirement` a requirement,
 * `objective` and `key_result` the OKR types, `epic` a work-item epic, `ticket` a Service Desk
 * ticket. GitHub has no such types.
 */
export declare const WORK_ITEM_TYPES: readonly ["task", "incident", "test_case", "requirement", "objective", "key_result", "epic", "ticket"];
export type WorkItemType = (typeof WORK_ITEM_TYPES)[number];
export declare const trackerLinkSchema: z.ZodObject<{
    /** The other ref, spelled the way `spellTrackerRef` spells it. */
    ref: z.ZodString;
    relation: z.ZodEnum<["closes", "closed-by"]>;
    /**
     * On a `closed-by` link (2.100.0): where the closing change stands — `open`, `merged` or `closed`
     * without merging. It is what lets an issue say "closing in !56" while that change is still open,
     * even when the change's own row is not in the reading. Absent when the host did not know (an
     * older host; a change it never read); dropped, not fatal, when it does not parse.
     */
    state: z.ZodCatch<z.ZodOptional<z.ZodEnum<["open", "closed", "merged"]>>>;
    /** On a `closed-by` link to an open change (2.100.0): whether that change is a draft. Absent when unknown. */
    draft: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    ref: string;
    relation: "closes" | "closed-by";
    state?: "merged" | "closed" | "open" | undefined;
    draft?: boolean | undefined;
}, {
    ref: string;
    relation: "closes" | "closed-by";
    state?: unknown;
    draft?: unknown;
}>;
export type TrackerLink = z.infer<typeof trackerLinkSchema>;
/** One file a change touched. Counts are absent where the tracker did not say. */
export declare const trackerFileSchema: z.ZodObject<{
    path: z.ZodString;
    additions: z.ZodOptional<z.ZodNumber>;
    deletions: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    path: string;
    additions?: number | undefined;
    deletions?: number | undefined;
}, {
    path: string;
    additions?: number | undefined;
    deletions?: number | undefined;
}>;
export type TrackerFile = z.infer<typeof trackerFileSchema>;
/**
 * What a comment in a ref's `detail` is (2.98.0). `comment`: a comment on the item's conversation.
 * `review`: a review submitted with words (GitHub's review body; GitLab has none apart from notes).
 * `line`: a comment on a line of a change's diff, with `path` saying which file.
 */
export declare const COMMENT_KINDS: readonly ["comment", "review", "line"];
export type CommentKind = (typeof COMMENT_KINDS)[number];
/**
 * One comment on an item, as its tracker last said (2.98.0). The text is Markdown as written,
 * clipped at `LIMITS.TRACKER_COMMENT` (`bodyClipped` says so); a module renders it as text or as
 * Markdown without raw HTML, never as markup the tracker sent. A tracker's own notes about the
 * item (GitLab's system notes: "changed the description", "added 1 commit") are not comments.
 */
export declare const trackerCommentSchema: z.ZodObject<{
    /** The tracker's id for it, as a string; unique within the item. */
    id: z.ZodString;
    kind: z.ZodDefault<z.ZodEnum<["comment", "review", "line"]>>;
    /** Who wrote it, by login. Absent when the tracker named nobody (a deleted account). */
    login: z.ZodOptional<z.ZodString>;
    /** Their display name, when the tracker gave one. */
    name: z.ZodOptional<z.ZodString>;
    at: z.ZodString;
    /** When it was last edited, when the tracker says it was. */
    editedAt: z.ZodOptional<z.ZodString>;
    body: z.ZodDefault<z.ZodString>;
    bodyClipped: z.ZodDefault<z.ZodBoolean>;
    /** Where a person reads it on its tracker, `https:`, when the host could spell one. */
    url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** On a `line` comment: the file of the change it is on. */
    path: z.ZodOptional<z.ZodString>;
    /** On a `review`: what the review said, in `REVIEWER_STATES`' words (`approved`, `changes`, `commented`). */
    verdict: z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>;
    /**
     * 2.109.0. True when the tracker says an automated account wrote it (GitHub's `Bot` author, GitLab's
     * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so a module can show it apart from
     * what people said. Absent when the tracker said nothing either way; never guessed from a name.
     */
    bot: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    id: string;
    kind: "review" | "comment" | "line";
    body: string;
    bodyClipped: boolean;
    path?: string | undefined;
    name?: string | undefined;
    url?: string | undefined;
    login?: string | undefined;
    editedAt?: string | undefined;
    verdict?: "changes" | "approved" | "commented" | undefined;
    bot?: boolean | undefined;
}, {
    at: string;
    id: string;
    path?: string | undefined;
    name?: string | undefined;
    kind?: "review" | "comment" | "line" | undefined;
    body?: string | undefined;
    url?: unknown;
    login?: string | undefined;
    editedAt?: string | undefined;
    bodyClipped?: boolean | undefined;
    verdict?: "changes" | "approved" | "commented" | undefined;
    bot?: unknown;
}>;
export type TrackerComment = z.infer<typeof trackerCommentSchema>;
/**
 * One check of a change's head commit (2.98.0): a GitHub check run or commit status, or a job of
 * a GitLab merge request's head pipeline. `state` in the same words as the row's `pipeline`.
 */
export declare const trackerCheckSchema: z.ZodObject<{
    name: z.ZodString;
    state: z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>;
    /** Where a person sees it on its tracker, `https:`, when the host could spell one. */
    url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** When its state last moved: finished, else started, else made. */
    at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** GitLab: the stage the job is in. */
    stage: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
    at?: string | undefined;
    url?: string | undefined;
    stage?: string | undefined;
}, {
    name: string;
    state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
    at?: unknown;
    url?: unknown;
    stage?: string | undefined;
}>;
export type TrackerCheck = z.infer<typeof trackerCheckSchema>;
/**
 * One commit of a change (2.187.0): its sha and the first line of its message, as the tracker gave
 * them. `title` is text, never markup; it may be empty, since git allows an empty message. `author` is
 * the tracker's login for who wrote it, else the name git recorded; `at` when it was authored. Either
 * is absent when the tracker did not say, and dropped, not fatal, when it does not parse.
 */
export declare const trackerCommitSchema: z.ZodObject<{
    sha: z.ZodString;
    title: z.ZodString;
    author: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    title: string;
    sha: string;
    at?: string | undefined;
    author?: string | undefined;
}, {
    title: string;
    sha: string;
    at?: unknown;
    author?: unknown;
}>;
export type TrackerCommit = z.infer<typeof trackerCommitSchema>;
/** The milestone an item is in (2.98.0). `dueOn` is a calendar date, `YYYY-MM-DD`, when it has one. */
export declare const trackerMilestoneSchema: z.ZodObject<{
    title: z.ZodString;
    url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    dueOn: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    title: string;
    url?: string | undefined;
    dueOn?: string | undefined;
}, {
    title: string;
    url?: unknown;
    dueOn?: unknown;
}>;
export type TrackerMilestone = z.infer<typeof trackerMilestoneSchema>;
/**
 * Where a change from a fork comes from (2.98.0): the fork's repository and its branch. The row's
 * `headBranch` is left out for such a change, since no change here can target it; this says it.
 */
export declare const trackerForkSchema: z.ZodObject<{
    repo: z.ZodString;
    branch: z.ZodString;
}, "strip", z.ZodTypeAny, {
    branch: string;
    repo: string;
}, {
    branch: string;
    repo: string;
}>;
export type TrackerFork = z.infer<typeof trackerForkSchema>;
/**
 * What `detail: 'detail'` adds. Present on a row only when it was asked for
 * and has been read; a summary row has no `detail` at all, which is not the
 * same as a detail with an empty body.
 */
export declare const trackerDetailSchema: z.ZodObject<{
    /** The description, as written. Clipped at `TRACKER_BODY`, and `bodyClipped` says so. */
    body: z.ZodDefault<z.ZodString>;
    bodyClipped: z.ZodDefault<z.ZodBoolean>;
    /** For a change: the files it touches. Empty for an issue. */
    files: z.ZodDefault<z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        additions: z.ZodOptional<z.ZodNumber>;
        deletions: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        additions?: number | undefined;
        deletions?: number | undefined;
    }, {
        path: string;
        additions?: number | undefined;
        deletions?: number | undefined;
    }>, "many">>;
    /** More files than `TRACKER_FILES` were touched, and the list stops there. */
    filesClipped: z.ZodDefault<z.ZodBoolean>;
    /** For a change: the commit the pipeline and the review are about. */
    headSha: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    /** For a change: who approved it, by name. */
    approvedBy: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * The item's milestone (2.98.0). Absent when it has none or the host did not read it; an older
     * host never sends it. Dropped, not fatal, when it does not parse.
     */
    milestone: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        title: z.ZodString;
        url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        dueOn: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        title: string;
        url?: string | undefined;
        dueOn?: string | undefined;
    }, {
        title: string;
        url?: unknown;
        dueOn?: unknown;
    }>>>;
    /**
     * The newest comments on the item, oldest first, at most `LIMITS.TRACKER_COMMENTS` (2.98.0):
     * its conversation, reviews with words, and on a change the comments on its lines. Absent when
     * the host did not read them; empty when there are none. Dropped, not fatal, when it does not parse.
     */
    comments: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        /** The tracker's id for it, as a string; unique within the item. */
        id: z.ZodString;
        kind: z.ZodDefault<z.ZodEnum<["comment", "review", "line"]>>;
        /** Who wrote it, by login. Absent when the tracker named nobody (a deleted account). */
        login: z.ZodOptional<z.ZodString>;
        /** Their display name, when the tracker gave one. */
        name: z.ZodOptional<z.ZodString>;
        at: z.ZodString;
        /** When it was last edited, when the tracker says it was. */
        editedAt: z.ZodOptional<z.ZodString>;
        body: z.ZodDefault<z.ZodString>;
        bodyClipped: z.ZodDefault<z.ZodBoolean>;
        /** Where a person reads it on its tracker, `https:`, when the host could spell one. */
        url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** On a `line` comment: the file of the change it is on. */
        path: z.ZodOptional<z.ZodString>;
        /** On a `review`: what the review said, in `REVIEWER_STATES`' words (`approved`, `changes`, `commented`). */
        verdict: z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>;
        /**
         * 2.109.0. True when the tracker says an automated account wrote it (GitHub's `Bot` author, GitLab's
         * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so a module can show it apart from
         * what people said. Absent when the tracker said nothing either way; never guessed from a name.
         */
        bot: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        id: string;
        kind: "review" | "comment" | "line";
        body: string;
        bodyClipped: boolean;
        path?: string | undefined;
        name?: string | undefined;
        url?: string | undefined;
        login?: string | undefined;
        editedAt?: string | undefined;
        verdict?: "changes" | "approved" | "commented" | undefined;
        bot?: boolean | undefined;
    }, {
        at: string;
        id: string;
        path?: string | undefined;
        name?: string | undefined;
        kind?: "review" | "comment" | "line" | undefined;
        body?: string | undefined;
        url?: unknown;
        login?: string | undefined;
        editedAt?: string | undefined;
        bodyClipped?: boolean | undefined;
        verdict?: "changes" | "approved" | "commented" | undefined;
        bot?: unknown;
    }>, "many">>>;
    /**
     * How many comments the item has in all, by the tracker's count (2.98.0). More than
     * `comments.length` when the thread is longer than what is carried; the rest is on the tracker.
     */
    commentCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    /**
     * For a change: the checks of its head commit, or the jobs of its head pipeline (2.98.0), in the
     * tracker's order. Absent when none ran or the host did not read them. Dropped, not fatal, when it
     * does not parse.
     */
    checks: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        state: z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>;
        /** Where a person sees it on its tracker, `https:`, when the host could spell one. */
        url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** When its state last moved: finished, else started, else made. */
        at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** GitLab: the stage the job is in. */
        stage: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
        at?: string | undefined;
        url?: string | undefined;
        stage?: string | undefined;
    }, {
        name: string;
        state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
        at?: unknown;
        url?: unknown;
        stage?: string | undefined;
    }>, "many">>>;
    /**
     * For a change: how many approvals its tracker's rule asks for and how many it has (2.101.0), so
     * "1 of 2" is a fact the host read. Absent when the change has no approval rule, from an older
     * host and where the host did not read it; dropped, not fatal, when it does not parse.
     */
    approvals: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        given: z.ZodNumber;
        required: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        required: number;
        given: number;
    }, {
        required: number;
        given: number;
    }>>>;
    /** More checks than `TRACKER_CHECKS` ran, and the list stops there. (2.98.0) */
    checksClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    /**
     * For a change: its commits (2.187.0), the newest `LIMITS.TRACKER_COMMITS`, oldest first, so the
     * last is the newest. A commit's title is the quickest read of what a change was about. Absent for
     * an issue, from an older host and where the host did not read them; dropped, not fatal, when it
     * does not parse. How many there are in all is `commitCount`.
     */
    commits: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
        sha: z.ZodString;
        title: z.ZodString;
        author: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        title: string;
        sha: string;
        at?: string | undefined;
        author?: string | undefined;
    }, {
        title: string;
        sha: string;
        at?: unknown;
        author?: unknown;
    }>, "many">>>;
    /** More commits than `TRACKER_COMMITS` were made, and the list holds the newest. (2.187.0) */
    commitsClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    /**
     * How many commits the change has in all, by the tracker's count (2.187.0): more than
     * `commits.length` when the list was clipped, so "and 12 more" is a fact the host read. Absent
     * when the tracker did not say; dropped, not fatal, when it does not parse.
     */
    commitCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    /** For a change from a fork: the fork and its branch (2.98.0). Absent for a change from the row's own repository. */
    fork: z.ZodCatch<z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        branch: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        branch: string;
        repo: string;
    }, {
        branch: string;
        repo: string;
    }>>>;
    /** When this detail was read, which may be earlier than the row's `readAt`. */
    readAt: z.ZodString;
}, "strip", z.ZodTypeAny, {
    files: {
        path: string;
        additions?: number | undefined;
        deletions?: number | undefined;
    }[];
    body: string;
    bodyClipped: boolean;
    filesClipped: boolean;
    readAt: string;
    headSha?: string | null | undefined;
    approvedBy?: string[] | undefined;
    milestone?: {
        title: string;
        url?: string | undefined;
        dueOn?: string | undefined;
    } | undefined;
    comments?: {
        at: string;
        id: string;
        kind: "review" | "comment" | "line";
        body: string;
        bodyClipped: boolean;
        path?: string | undefined;
        name?: string | undefined;
        url?: string | undefined;
        login?: string | undefined;
        editedAt?: string | undefined;
        verdict?: "changes" | "approved" | "commented" | undefined;
        bot?: boolean | undefined;
    }[] | undefined;
    commentCount?: number | undefined;
    checks?: {
        name: string;
        state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
        at?: string | undefined;
        url?: string | undefined;
        stage?: string | undefined;
    }[] | undefined;
    approvals?: {
        required: number;
        given: number;
    } | undefined;
    checksClipped?: boolean | undefined;
    commits?: {
        title: string;
        sha: string;
        at?: string | undefined;
        author?: string | undefined;
    }[] | undefined;
    commitsClipped?: boolean | undefined;
    commitCount?: number | undefined;
    fork?: {
        branch: string;
        repo: string;
    } | undefined;
}, {
    readAt: string;
    files?: {
        path: string;
        additions?: number | undefined;
        deletions?: number | undefined;
    }[] | undefined;
    body?: string | undefined;
    bodyClipped?: boolean | undefined;
    filesClipped?: boolean | undefined;
    headSha?: string | null | undefined;
    approvedBy?: string[] | undefined;
    milestone?: unknown;
    comments?: unknown;
    commentCount?: unknown;
    checks?: unknown;
    approvals?: unknown;
    checksClipped?: unknown;
    commits?: unknown;
    commitsClipped?: unknown;
    commitCount?: unknown;
    fork?: unknown;
}>;
export type TrackerDetailFacts = z.infer<typeof trackerDetailSchema>;
/**
 * Where an item stands on one of the project's own boards: a GitHub Project (v2) and its Status
 * option, or a GitLab issue board and the list whose label the item carries. `board` is the
 * board's title, `name` the column. A closed item on a GitLab board is in its Closed list. (2.6.0)
 */
export declare const trackerColumnSchema: z.ZodObject<{
    /** The column: a GitHub Project's Status option, or a GitLab board list's label (`Closed` for a closed item). */
    name: z.ZodString;
    /** The board's title: a GitHub Project v2 title, or a GitLab board name. */
    board: z.ZodString;
    /** Where the board is, when the tracker said. */
    boardUrl: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    board: string;
    boardUrl?: string | undefined;
}, {
    name: string;
    board: string;
    boardUrl?: string | undefined;
}>;
export type TrackerColumn = z.infer<typeof trackerColumnSchema>;
/**
 * Where one reviewer of a change stands (2.7.0). `requested`: asked and not yet reviewed (a GitHub
 * review request, a GitLab reviewer who has not approved). `approved`, `changes` (GitHub's
 * `CHANGES_REQUESTED`) and `commented` are their latest review.
 */
export declare const REVIEWER_STATES: readonly ["requested", "approved", "changes", "commented"];
export type ReviewerState = (typeof REVIEWER_STATES)[number];
/**
 * The person's roles on a row, worked out by the host from who the person is on that row's tracker
 * (2.7.0). `reviewer-asked`: asked to review and not done; `reviewer-done`: has reviewed. Being
 * mentioned in a comment is not a role.
 */
export declare const MY_ROLES: readonly ["reviewer-asked", "reviewer-done", "author", "assignee"];
export type MyRole = (typeof MY_ROLES)[number];
/** One reviewer of a change, by login. `name` is the display name when the tracker gave one. (2.7.0) */
export declare const trackerReviewerSchema: z.ZodObject<{
    login: z.ZodString;
    name: z.ZodOptional<z.ZodString>;
    state: z.ZodEnum<["requested", "approved", "changes", "commented"]>;
    /**
     * When their latest review was submitted: the approval, the changes requested or the review that
     * made `state` (2.67.0). Absent for `requested` with no review, and where the tracker did not say.
     * Dropped, not fatal, when it does not parse.
     */
    reviewedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** Commit the latest review was given on (2.216.0). Absent when unknown, even on a renewed request. */
    reviewedSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /**
     * The latest thing they did on the item among what the host read (2.67.0): a comment, a note in a
     * thread, a review or an approval. A reviewer still `requested` who has commented has started.
     * Absent when the host read nothing of theirs, which is not "has done nothing": a host reads a
     * bounded number of the newest notes. Dropped, not fatal, when it does not parse.
     */
    activeAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** Latest reply by somebody else on the change (2.213.0). */
    lastReplyAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** Only true when the host can distinguish no activity from an incomplete history (2.213.0). */
    historyComplete: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    /**
     * The unresolved review threads they started (2.67.0). Only when the host read every thread on the
     * change; absent otherwise. Dropped, not fatal, when it does not parse.
     */
    openThreads: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    state: "changes" | "approved" | "commented" | "requested";
    login: string;
    name?: string | undefined;
    reviewedAt?: string | undefined;
    reviewedSha?: string | undefined;
    activeAt?: string | undefined;
    lastReplyAt?: string | undefined;
    historyComplete?: boolean | undefined;
    openThreads?: number | undefined;
}, {
    state: "changes" | "approved" | "commented" | "requested";
    login: string;
    name?: string | undefined;
    reviewedAt?: unknown;
    reviewedSha?: unknown;
    activeAt?: unknown;
    lastReplyAt?: unknown;
    historyComplete?: unknown;
    openThreads?: unknown;
}>;
export type TrackerReviewer = z.infer<typeof trackerReviewerSchema>;
/** A change's review discussions: those that can be resolved, counted by whether they are. (2.7.0) */
export declare const trackerDiscussionsSchema: z.ZodObject<{
    resolved: z.ZodNumber;
    unresolved: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    resolved: number;
    unresolved: number;
}, {
    resolved: number;
    unresolved: number;
}>;
export type TrackerDiscussions = z.infer<typeof trackerDiscussionsSchema>;
/**
 * What the latest activity on an item was (2.8.0). `comment`: a comment or a review note; `review`: a
 * review submitted or an approval; `commit`: a commit pushed to a change; `state`: opened, closed,
 * reopened or merged.
 */
export declare const LAST_ACTIVITY_KINDS: readonly ["comment", "review", "commit", "state"];
export type LastActivityKind = (typeof LAST_ACTIVITY_KINDS)[number];
/**
 * The latest thing somebody did on an item, among what the host read: its opening, comments, reviews,
 * commits and state changes (2.8.0). Absent when the host did not read them or could not tell who
 * did the latest one; the host never falls back to an earlier one.
 */
export declare const trackerActivitySchema: z.ZodObject<{
    /** Who did it, by login on the row's tracker. */
    login: z.ZodString;
    at: z.ZodString;
    kind: z.ZodEnum<["comment", "review", "commit", "state"]>;
    /**
     * Whether it was the person, worked out by the host the way it works out `myRoles`. Absent when the
     * host does not know who the person is there: a module then cannot tell, and does not guess.
     */
    mine: z.ZodOptional<z.ZodBoolean>;
    /**
     * On `commit`: how many commits that push added, when the tracker said (2.67.0). Dropped, not
     * fatal, when it does not parse.
     */
    commits: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    /**
     * On `comment`: the file a comment on a change's diff is on, as the change spells it (2.67.0).
     * Absent for a comment on the item as a whole. Dropped, not fatal, when it does not parse.
     */
    path: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** On `comment` with a `path`: the line of the new file it is on, else of the old (2.67.0). */
    line: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    /**
     * On `review`: what the review said (2.67.0) — `approved`, `changes` requested, or `commented`.
     * The same words as a reviewer's `state`. Dropped, not fatal, when it does not parse.
     */
    verdict: z.ZodCatch<z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>>;
    /**
     * 2.111.0. True when the tracker says an automated account did it (GitHub's `Bot` actor, GitLab's
     * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so
     * a host can tell a bot's activity apart from what people did, as `bot` on a comment does. Absent
     * when the tracker said nothing either way; never guessed from a name. Dropped, not fatal, when it
     * does not parse.
     */
    bot: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    at: string;
    kind: "state" | "review" | "comment" | "commit";
    login: string;
    path?: string | undefined;
    line?: number | undefined;
    verdict?: "changes" | "approved" | "commented" | undefined;
    bot?: boolean | undefined;
    commits?: number | undefined;
    mine?: boolean | undefined;
}, {
    at: string;
    kind: "state" | "review" | "comment" | "commit";
    login: string;
    path?: unknown;
    line?: unknown;
    verdict?: unknown;
    bot?: unknown;
    commits?: unknown;
    mine?: boolean | undefined;
}>;
export type TrackerActivity = z.infer<typeof trackerActivitySchema>;
/**
 * Where a change sits in a stack of changes (2.8.0): changes in one repository, each targeting the
 * branch the one below it comes from. Worked out by the host across its reading, open changes only.
 * `below`: the open change whose head branch is this one's base. `above`: the open changes whose base
 * is this one's head branch, more than one where the stack forks. At least one of the two is there.
 * The whole stack is found by following `below` down and `above` up through the reading's rows.
 */
export declare const trackerStackSchema: z.ZodEffects<z.ZodObject<{
    below: z.ZodOptional<z.ZodString>;
    above: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    above: string[];
    below?: string | undefined;
}, {
    below?: string | undefined;
    above?: string[] | undefined;
}>, {
    above: string[];
    below?: string | undefined;
}, {
    below?: string | undefined;
    above?: string[] | undefined;
}>;
export type TrackerStack = z.infer<typeof trackerStackSchema>;
/**
 * Whether a string is an `https:` URL. An avatar is drawn by a module's page from wherever the
 * tracker keeps it, so nothing but `https:` is carried: no `http:`, no `data:`, no `javascript:`. (2.10.0)
 */
export declare function isHttpsUrl(value: string): boolean;
/** A person's picture: an absolute `https:` URL, at most `LIMITS.URL` long. (2.10.0) */
export declare const avatarUrlSchema: z.ZodEffects<z.ZodString, string, string>;
/**
 * What the tracker says about one person a row names by login (2.10.0). `name`: their display name,
 * when the tracker gave one. `avatarUrl`: their picture, absolute `https:`, as the tracker serves it
 * (a host makes a relative one absolute against the tracker's host, and drops one it cannot). An
 * entry says at least one of the two.
 */
export declare const trackerPersonSchema: z.ZodEffects<z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    avatarUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    avatarUrl?: string | undefined;
}, {
    name?: string | undefined;
    avatarUrl?: string | undefined;
}>, {
    name?: string | undefined;
    avatarUrl?: string | undefined;
}, {
    name?: string | undefined;
    avatarUrl?: string | undefined;
}>;
export type TrackerPerson = z.infer<typeof trackerPersonSchema>;
/**
 * A branch linked to an issue (2.19.0): GitHub's Development branches (`linkedBranches`), GitLab's
 * related branches (named `<iid>-…`, as GitLab's "Create branch" names them). `url` is the branch on
 * its tracker, `https:`, when the host could spell one.
 */
export declare const trackerBranchSchema: z.ZodObject<{
    name: z.ZodString;
    url: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    url?: string | undefined;
}, {
    name: string;
    url?: string | undefined;
}>;
export type TrackerBranch = z.infer<typeof trackerBranchSchema>;
/** One ref, as the host last read it. Assignable to `Sighting` from `/facets`. */
export declare const trackerRowSchema: z.ZodObject<{
    /**
     * The ref this row answers for, spelled exactly as it was asked for or named in an epic (`gh#41`,
     * `!1848`, `gh:owner/repo#12`). Two spellings of one item are two rows with the same
     * `tracker`/`repo`/`number`.
     */
    ref: z.ZodString;
    tracker: z.ZodEnum<["github", "gitlab"]>;
    /** The tracker's host: `github.com`, `gitlab.com`, `gitlab.example.org`. */
    host: z.ZodString;
    /** `owner/repo` on GitHub, the full project path on GitLab. */
    repo: z.ZodString;
    number: z.ZodNumber;
    kind: z.ZodEnum<["issue", "change"]>;
    state: z.ZodEnum<["open", "closed", "merged"]>;
    title: z.ZodString;
    url: z.ZodString;
    /**
     * GitHub's `stateReason` on an issue, as GitHub spells it: `COMPLETED`,
     * `NOT_PLANNED`, `DUPLICATE`, `REOPENED`. Absent where the tracker has none —
     * every GitLab row and every change. `deriveDisposition` reads it.
     */
    stateReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    /**
     * On an issue: whether a change that says it closes this one has merged —
     * GitLab's sign that a closed issue was done. Absent when nothing read says
     * either way. A change that only contributes to the issue (`contributedBy`)
     * never sets it.
     */
    closedByMerge: z.ZodOptional<z.ZodBoolean>;
    /** On a change: whether it is marked draft. */
    draft: z.ZodOptional<z.ZodBoolean>;
    labels: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    assignees: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    author: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    createdAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    updatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    /** Null on something still open; absent when the tracker did not say. */
    closedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    mergedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    links: z.ZodDefault<z.ZodArray<z.ZodObject<{
        /** The other ref, spelled the way `spellTrackerRef` spells it. */
        ref: z.ZodString;
        relation: z.ZodEnum<["closes", "closed-by"]>;
        /**
         * On a `closed-by` link (2.100.0): where the closing change stands — `open`, `merged` or `closed`
         * without merging. It is what lets an issue say "closing in !56" while that change is still open,
         * even when the change's own row is not in the reading. Absent when the host did not know (an
         * older host; a change it never read); dropped, not fatal, when it does not parse.
         */
        state: z.ZodCatch<z.ZodOptional<z.ZodEnum<["open", "closed", "merged"]>>>;
        /** On a `closed-by` link to an open change (2.100.0): whether that change is a draft. Absent when unknown. */
        draft: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        relation: "closes" | "closed-by";
        state?: "merged" | "closed" | "open" | undefined;
        draft?: boolean | undefined;
    }, {
        ref: string;
        relation: "closes" | "closed-by";
        state?: unknown;
        draft?: unknown;
    }>, "many">>;
    /**
     * On a change: the issues it says it delivers part of without closing them (2.26.0) — "Part of
     * #12" or "Implements #12" in its description, or the forge listing it as related to the issue but
     * not as closing it. A mere mention is neither. Never a `closes` link, and a ref in `links` is not repeated
     * here. Absent from an older host and where nothing was read; dropped, not fatal, when it does
     * not parse.
     */
    contributes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    /**
     * On an issue: the changes that say they deliver part of it (2.26.0), the reverse of
     * `contributes`. Their merging never makes the issue closed or `closedByMerge`: the issue is
     * done when it is closed, or when a change in `links` as `closed-by` merges. Absent from an older
     * host and where nothing was read; dropped, not fatal, when it does not parse.
     */
    contributedBy: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
    /** 2.213.0. Source and target revisions at this reading, independent of older cached detail. */
    headSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    baseSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** The tracker's verdict for this pair of revisions. Missing means unknown, even on a green run. */
    conflicts: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    needsRebase: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    /** Opaque current run identity and the source revision it tested. Never order runs by this id. */
    pipelineId: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    pipelineSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** On a change: its head pipeline. Absent on issues and where none ran or none was read. */
    pipeline: z.ZodOptional<z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>>;
    /**
     * On a change with a `pipeline`: where a person sees it on its tracker (2.34.0), `https:` — the
     * pipeline's own page where the tracker has one, else the change's checks page. Absent when the
     * host could not spell one; dropped, not fatal, when it does not parse.
     */
    pipelineUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /**
     * On a change with a `pipeline`: when its state last moved (2.34.0) — when it finished, else when
     * it started, else when it was made. Absent when the tracker did not say; dropped, not fatal,
     * when it does not parse.
     */
    pipelineAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    /** On a change: where its review stands. */
    review: z.ZodOptional<z.ZodEnum<["approved", "changes-requested", "required"]>>;
    /**
     * Where the item stands on the project's board (2.6.0). Absent when it is on no board, when the
     * project has none, or when the host could not read boards (a GitHub token without `read:project`)
     * — absent says nothing about which. On several boards: the first of `columns`.
     */
    column: z.ZodOptional<z.ZodObject<{
        /** The column: a GitHub Project's Status option, or a GitLab board list's label (`Closed` for a closed item). */
        name: z.ZodString;
        /** The board's title: a GitHub Project v2 title, or a GitLab board name. */
        board: z.ZodString;
        /** Where the board is, when the tracker said. */
        boardUrl: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    }, {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    }>>;
    /** Every board the item is on, `column` first. Present only when it is on more than one. (2.6.0) */
    columns: z.ZodOptional<z.ZodArray<z.ZodObject<{
        /** The column: a GitHub Project's Status option, or a GitLab board list's label (`Closed` for a closed item). */
        name: z.ZodString;
        /** The board's title: a GitHub Project v2 title, or a GitLab board name. */
        board: z.ZodString;
        /** Where the board is, when the tracker said. */
        boardUrl: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    }, {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    }>, "many">>;
    /**
     * On a change: its reviewers by login, asked and done (2.7.0). Absent when the host did not read
     * them; empty when nobody was asked and nobody reviewed.
     */
    reviewers: z.ZodOptional<z.ZodArray<z.ZodObject<{
        login: z.ZodString;
        name: z.ZodOptional<z.ZodString>;
        state: z.ZodEnum<["requested", "approved", "changes", "commented"]>;
        /**
         * When their latest review was submitted: the approval, the changes requested or the review that
         * made `state` (2.67.0). Absent for `requested` with no review, and where the tracker did not say.
         * Dropped, not fatal, when it does not parse.
         */
        reviewedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** Commit the latest review was given on (2.216.0). Absent when unknown, even on a renewed request. */
        reviewedSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /**
         * The latest thing they did on the item among what the host read (2.67.0): a comment, a note in a
         * thread, a review or an approval. A reviewer still `requested` who has commented has started.
         * Absent when the host read nothing of theirs, which is not "has done nothing": a host reads a
         * bounded number of the newest notes. Dropped, not fatal, when it does not parse.
         */
        activeAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** Latest reply by somebody else on the change (2.213.0). */
        lastReplyAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** Only true when the host can distinguish no activity from an incomplete history (2.213.0). */
        historyComplete: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        /**
         * The unresolved review threads they started (2.67.0). Only when the host read every thread on the
         * change; absent otherwise. Dropped, not fatal, when it does not parse.
         */
        openThreads: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
    }, "strip", z.ZodTypeAny, {
        state: "changes" | "approved" | "commented" | "requested";
        login: string;
        name?: string | undefined;
        reviewedAt?: string | undefined;
        reviewedSha?: string | undefined;
        activeAt?: string | undefined;
        lastReplyAt?: string | undefined;
        historyComplete?: boolean | undefined;
        openThreads?: number | undefined;
    }, {
        state: "changes" | "approved" | "commented" | "requested";
        login: string;
        name?: string | undefined;
        reviewedAt?: unknown;
        reviewedSha?: unknown;
        activeAt?: unknown;
        lastReplyAt?: unknown;
        historyComplete?: unknown;
        openThreads?: unknown;
    }>, "many">>;
    /** The author's login, beside `author` (which may be a display name). Null: the tracker named none. (2.7.0) */
    authorLogin: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    /** The assignees' logins, beside `assignees`. (2.7.0) */
    assigneeLogins: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    /**
     * The person's roles on this item, worked out by the host from who they are on this row's tracker
     * (2.7.0). Absent when the host does not know who the person is there; empty when they have none.
     */
    myRoles: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEnum<["reviewer-asked", "reviewer-done", "author", "assignee"]>, "many">, ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[], ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[]>>;
    /** On a change: its resolvable review discussions, resolved and not. (2.7.0) */
    discussions: z.ZodOptional<z.ZodObject<{
        resolved: z.ZodNumber;
        unresolved: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        resolved: number;
        unresolved: number;
    }, {
        resolved: number;
        unresolved: number;
    }>>;
    /** On a change: when its head was last pushed, or its last commit's time where the tracker gives no push. (2.7.0) */
    lastPushAt: z.ZodOptional<z.ZodString>;
    /** On a change: the branch it would merge into (GitHub's base, GitLab's target). (2.8.0) */
    baseBranch: z.ZodOptional<z.ZodString>;
    /**
     * On a change: the branch it comes from (GitHub's head, GitLab's source), when it lives in the
     * row's own repository. Absent for a change from a fork, whose branch no change here can target. (2.8.0)
     */
    headBranch: z.ZodOptional<z.ZodString>;
    /**
     * On an open change: where it sits in a stack of open changes (2.8.0). Absent when it is in none, or
     * when the host did not read branches.
     */
    stack: z.ZodOptional<z.ZodEffects<z.ZodObject<{
        below: z.ZodOptional<z.ZodString>;
        above: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        above: string[];
        below?: string | undefined;
    }, {
        below?: string | undefined;
        above?: string[] | undefined;
    }>, {
        above: string[];
        below?: string | undefined;
    }, {
        below?: string | undefined;
        above?: string[] | undefined;
    }>>;
    /** The latest activity on the item and who did it (2.8.0). Absent when not read or not attributable. */
    lastActivity: z.ZodOptional<z.ZodObject<{
        /** Who did it, by login on the row's tracker. */
        login: z.ZodString;
        at: z.ZodString;
        kind: z.ZodEnum<["comment", "review", "commit", "state"]>;
        /**
         * Whether it was the person, worked out by the host the way it works out `myRoles`. Absent when the
         * host does not know who the person is there: a module then cannot tell, and does not guess.
         */
        mine: z.ZodOptional<z.ZodBoolean>;
        /**
         * On `commit`: how many commits that push added, when the tracker said (2.67.0). Dropped, not
         * fatal, when it does not parse.
         */
        commits: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        /**
         * On `comment`: the file a comment on a change's diff is on, as the change spells it (2.67.0).
         * Absent for a comment on the item as a whole. Dropped, not fatal, when it does not parse.
         */
        path: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** On `comment` with a `path`: the line of the new file it is on, else of the old (2.67.0). */
        line: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        /**
         * On `review`: what the review said (2.67.0) — `approved`, `changes` requested, or `commented`.
         * The same words as a reviewer's `state`. Dropped, not fatal, when it does not parse.
         */
        verdict: z.ZodCatch<z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>>;
        /**
         * 2.111.0. True when the tracker says an automated account did it (GitHub's `Bot` actor, GitLab's
         * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so
         * a host can tell a bot's activity apart from what people did, as `bot` on a comment does. Absent
         * when the tracker said nothing either way; never guessed from a name. Dropped, not fatal, when it
         * does not parse.
         */
        bot: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
    }, "strip", z.ZodTypeAny, {
        at: string;
        kind: "state" | "review" | "comment" | "commit";
        login: string;
        path?: string | undefined;
        line?: number | undefined;
        verdict?: "changes" | "approved" | "commented" | undefined;
        bot?: boolean | undefined;
        commits?: number | undefined;
        mine?: boolean | undefined;
    }, {
        at: string;
        kind: "state" | "review" | "comment" | "commit";
        login: string;
        path?: unknown;
        line?: unknown;
        verdict?: unknown;
        bot?: unknown;
        commits?: unknown;
        mine?: boolean | undefined;
    }>>;
    /**
     * The people the row names by login — `reviewers[].login`, `assigneeLogins`, `authorLogin`,
     * `lastActivity.login` — keyed by that login, with their display name and avatar where the
     * tracker gave them (2.10.0). One map for the row rather than a field beside every login. Absent
     * when the host did not read them; a login missing from it has nothing known. At most
     * `LIMITS.ROW_PEOPLE` entries.
     */
    people: z.ZodOptional<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodEffects<z.ZodObject<{
        name: z.ZodOptional<z.ZodString>;
        avatarUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strip", z.ZodTypeAny, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }>, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }>>, Record<string, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }>, Record<string, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }>>>;
    /**
     * On a GitLab issue that is a work item of another type: which (2.11.0). Absent on a plain issue,
     * on a change, on every GitHub row, on a type outside `WORK_ITEM_TYPES` (a namespace's own
     * configured type), and where the host could not read the type (an older GitLab). A module
     * that tells tasks from issues reads `workItem === 'task'`.
     */
    workItem: z.ZodOptional<z.ZodEnum<["task", "incident", "test_case", "requirement", "objective", "key_result", "epic", "ticket"]>>;
    /**
     * On an issue: the branches linked to it (2.19.0) — GitHub's Development branches, GitLab's
     * related branches. Absent when the host did not read them (an older host, a tracker that would
     * not say); empty when it read them and there are none. At most `LIMITS.TRACKER_BRANCHES`.
     */
    branches: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        url?: string | undefined;
    }, {
        name: string;
        url?: string | undefined;
    }>, "many">>;
    /** When the host read this row. A scoped refresh moves some rows and not others. */
    readAt: z.ZodString;
    detail: z.ZodOptional<z.ZodObject<{
        /** The description, as written. Clipped at `TRACKER_BODY`, and `bodyClipped` says so. */
        body: z.ZodDefault<z.ZodString>;
        bodyClipped: z.ZodDefault<z.ZodBoolean>;
        /** For a change: the files it touches. Empty for an issue. */
        files: z.ZodDefault<z.ZodArray<z.ZodObject<{
            path: z.ZodString;
            additions: z.ZodOptional<z.ZodNumber>;
            deletions: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            additions?: number | undefined;
            deletions?: number | undefined;
        }, {
            path: string;
            additions?: number | undefined;
            deletions?: number | undefined;
        }>, "many">>;
        /** More files than `TRACKER_FILES` were touched, and the list stops there. */
        filesClipped: z.ZodDefault<z.ZodBoolean>;
        /** For a change: the commit the pipeline and the review are about. */
        headSha: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        /** For a change: who approved it, by name. */
        approvedBy: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        /**
         * The item's milestone (2.98.0). Absent when it has none or the host did not read it; an older
         * host never sends it. Dropped, not fatal, when it does not parse.
         */
        milestone: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            title: z.ZodString;
            url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            dueOn: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            title: string;
            url?: string | undefined;
            dueOn?: string | undefined;
        }, {
            title: string;
            url?: unknown;
            dueOn?: unknown;
        }>>>;
        /**
         * The newest comments on the item, oldest first, at most `LIMITS.TRACKER_COMMENTS` (2.98.0):
         * its conversation, reviews with words, and on a change the comments on its lines. Absent when
         * the host did not read them; empty when there are none. Dropped, not fatal, when it does not parse.
         */
        comments: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            /** The tracker's id for it, as a string; unique within the item. */
            id: z.ZodString;
            kind: z.ZodDefault<z.ZodEnum<["comment", "review", "line"]>>;
            /** Who wrote it, by login. Absent when the tracker named nobody (a deleted account). */
            login: z.ZodOptional<z.ZodString>;
            /** Their display name, when the tracker gave one. */
            name: z.ZodOptional<z.ZodString>;
            at: z.ZodString;
            /** When it was last edited, when the tracker says it was. */
            editedAt: z.ZodOptional<z.ZodString>;
            body: z.ZodDefault<z.ZodString>;
            bodyClipped: z.ZodDefault<z.ZodBoolean>;
            /** Where a person reads it on its tracker, `https:`, when the host could spell one. */
            url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /** On a `line` comment: the file of the change it is on. */
            path: z.ZodOptional<z.ZodString>;
            /** On a `review`: what the review said, in `REVIEWER_STATES`' words (`approved`, `changes`, `commented`). */
            verdict: z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>;
            /**
             * 2.109.0. True when the tracker says an automated account wrote it (GitHub's `Bot` author, GitLab's
             * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so a module can show it apart from
             * what people said. Absent when the tracker said nothing either way; never guessed from a name.
             */
            bot: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        }, "strip", z.ZodTypeAny, {
            at: string;
            id: string;
            kind: "review" | "comment" | "line";
            body: string;
            bodyClipped: boolean;
            path?: string | undefined;
            name?: string | undefined;
            url?: string | undefined;
            login?: string | undefined;
            editedAt?: string | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
        }, {
            at: string;
            id: string;
            path?: string | undefined;
            name?: string | undefined;
            kind?: "review" | "comment" | "line" | undefined;
            body?: string | undefined;
            url?: unknown;
            login?: string | undefined;
            editedAt?: string | undefined;
            bodyClipped?: boolean | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: unknown;
        }>, "many">>>;
        /**
         * How many comments the item has in all, by the tracker's count (2.98.0). More than
         * `comments.length` when the thread is longer than what is carried; the rest is on the tracker.
         */
        commentCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        /**
         * For a change: the checks of its head commit, or the jobs of its head pipeline (2.98.0), in the
         * tracker's order. Absent when none ran or the host did not read them. Dropped, not fatal, when it
         * does not parse.
         */
        checks: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            state: z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>;
            /** Where a person sees it on its tracker, `https:`, when the host could spell one. */
            url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /** When its state last moved: finished, else started, else made. */
            at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /** GitLab: the stage the job is in. */
            stage: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
            at?: string | undefined;
            url?: string | undefined;
            stage?: string | undefined;
        }, {
            name: string;
            state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
            at?: unknown;
            url?: unknown;
            stage?: string | undefined;
        }>, "many">>>;
        /**
         * For a change: how many approvals its tracker's rule asks for and how many it has (2.101.0), so
         * "1 of 2" is a fact the host read. Absent when the change has no approval rule, from an older
         * host and where the host did not read it; dropped, not fatal, when it does not parse.
         */
        approvals: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            given: z.ZodNumber;
            required: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            required: number;
            given: number;
        }, {
            required: number;
            given: number;
        }>>>;
        /** More checks than `TRACKER_CHECKS` ran, and the list stops there. (2.98.0) */
        checksClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        /**
         * For a change: its commits (2.187.0), the newest `LIMITS.TRACKER_COMMITS`, oldest first, so the
         * last is the newest. A commit's title is the quickest read of what a change was about. Absent for
         * an issue, from an older host and where the host did not read them; dropped, not fatal, when it
         * does not parse. How many there are in all is `commitCount`.
         */
        commits: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
            sha: z.ZodString;
            title: z.ZodString;
            author: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            title: string;
            sha: string;
            at?: string | undefined;
            author?: string | undefined;
        }, {
            title: string;
            sha: string;
            at?: unknown;
            author?: unknown;
        }>, "many">>>;
        /** More commits than `TRACKER_COMMITS` were made, and the list holds the newest. (2.187.0) */
        commitsClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        /**
         * How many commits the change has in all, by the tracker's count (2.187.0): more than
         * `commits.length` when the list was clipped, so "and 12 more" is a fact the host read. Absent
         * when the tracker did not say; dropped, not fatal, when it does not parse.
         */
        commitCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        /** For a change from a fork: the fork and its branch (2.98.0). Absent for a change from the row's own repository. */
        fork: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            repo: z.ZodString;
            branch: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            branch: string;
            repo: string;
        }, {
            branch: string;
            repo: string;
        }>>>;
        /** When this detail was read, which may be earlier than the row's `readAt`. */
        readAt: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        files: {
            path: string;
            additions?: number | undefined;
            deletions?: number | undefined;
        }[];
        body: string;
        bodyClipped: boolean;
        filesClipped: boolean;
        readAt: string;
        headSha?: string | null | undefined;
        approvedBy?: string[] | undefined;
        milestone?: {
            title: string;
            url?: string | undefined;
            dueOn?: string | undefined;
        } | undefined;
        comments?: {
            at: string;
            id: string;
            kind: "review" | "comment" | "line";
            body: string;
            bodyClipped: boolean;
            path?: string | undefined;
            name?: string | undefined;
            url?: string | undefined;
            login?: string | undefined;
            editedAt?: string | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
        }[] | undefined;
        commentCount?: number | undefined;
        checks?: {
            name: string;
            state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
            at?: string | undefined;
            url?: string | undefined;
            stage?: string | undefined;
        }[] | undefined;
        approvals?: {
            required: number;
            given: number;
        } | undefined;
        checksClipped?: boolean | undefined;
        commits?: {
            title: string;
            sha: string;
            at?: string | undefined;
            author?: string | undefined;
        }[] | undefined;
        commitsClipped?: boolean | undefined;
        commitCount?: number | undefined;
        fork?: {
            branch: string;
            repo: string;
        } | undefined;
    }, {
        readAt: string;
        files?: {
            path: string;
            additions?: number | undefined;
            deletions?: number | undefined;
        }[] | undefined;
        body?: string | undefined;
        bodyClipped?: boolean | undefined;
        filesClipped?: boolean | undefined;
        headSha?: string | null | undefined;
        approvedBy?: string[] | undefined;
        milestone?: unknown;
        comments?: unknown;
        commentCount?: unknown;
        checks?: unknown;
        approvals?: unknown;
        checksClipped?: unknown;
        commits?: unknown;
        commitsClipped?: unknown;
        commitCount?: unknown;
        fork?: unknown;
    }>>;
}, "strip", z.ZodTypeAny, {
    number: number;
    host: string;
    ref: string;
    title: string;
    kind: "issue" | "change";
    url: string;
    state: "merged" | "closed" | "open";
    repo: string;
    readAt: string;
    tracker: "github" | "gitlab";
    labels: string[];
    assignees: string[];
    links: {
        ref: string;
        relation: "closes" | "closed-by";
        state?: "merged" | "closed" | "open" | undefined;
        draft?: boolean | undefined;
    }[];
    createdAt?: string | null | undefined;
    detail?: {
        files: {
            path: string;
            additions?: number | undefined;
            deletions?: number | undefined;
        }[];
        body: string;
        bodyClipped: boolean;
        filesClipped: boolean;
        readAt: string;
        headSha?: string | null | undefined;
        approvedBy?: string[] | undefined;
        milestone?: {
            title: string;
            url?: string | undefined;
            dueOn?: string | undefined;
        } | undefined;
        comments?: {
            at: string;
            id: string;
            kind: "review" | "comment" | "line";
            body: string;
            bodyClipped: boolean;
            path?: string | undefined;
            name?: string | undefined;
            url?: string | undefined;
            login?: string | undefined;
            editedAt?: string | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
        }[] | undefined;
        commentCount?: number | undefined;
        checks?: {
            name: string;
            state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
            at?: string | undefined;
            url?: string | undefined;
            stage?: string | undefined;
        }[] | undefined;
        approvals?: {
            required: number;
            given: number;
        } | undefined;
        checksClipped?: boolean | undefined;
        commits?: {
            title: string;
            sha: string;
            at?: string | undefined;
            author?: string | undefined;
        }[] | undefined;
        commitsClipped?: boolean | undefined;
        commitCount?: number | undefined;
        fork?: {
            branch: string;
            repo: string;
        } | undefined;
    } | undefined;
    review?: "required" | "approved" | "changes-requested" | undefined;
    author?: string | null | undefined;
    column?: {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    } | undefined;
    updatedAt?: string | null | undefined;
    draft?: boolean | undefined;
    headSha?: string | undefined;
    stateReason?: string | null | undefined;
    closedByMerge?: boolean | undefined;
    closedAt?: string | null | undefined;
    mergedAt?: string | null | undefined;
    contributes?: string[] | undefined;
    contributedBy?: string[] | undefined;
    baseSha?: string | undefined;
    conflicts?: boolean | undefined;
    needsRebase?: boolean | undefined;
    pipelineId?: string | undefined;
    pipelineSha?: string | undefined;
    pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
    pipelineUrl?: string | undefined;
    pipelineAt?: string | undefined;
    columns?: {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    }[] | undefined;
    reviewers?: {
        state: "changes" | "approved" | "commented" | "requested";
        login: string;
        name?: string | undefined;
        reviewedAt?: string | undefined;
        reviewedSha?: string | undefined;
        activeAt?: string | undefined;
        lastReplyAt?: string | undefined;
        historyComplete?: boolean | undefined;
        openThreads?: number | undefined;
    }[] | undefined;
    authorLogin?: string | null | undefined;
    assigneeLogins?: string[] | undefined;
    myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
    discussions?: {
        resolved: number;
        unresolved: number;
    } | undefined;
    lastPushAt?: string | undefined;
    baseBranch?: string | undefined;
    headBranch?: string | undefined;
    stack?: {
        above: string[];
        below?: string | undefined;
    } | undefined;
    lastActivity?: {
        at: string;
        kind: "state" | "review" | "comment" | "commit";
        login: string;
        path?: string | undefined;
        line?: number | undefined;
        verdict?: "changes" | "approved" | "commented" | undefined;
        bot?: boolean | undefined;
        commits?: number | undefined;
        mine?: boolean | undefined;
    } | undefined;
    people?: Record<string, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }> | undefined;
    workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
    branches?: {
        name: string;
        url?: string | undefined;
    }[] | undefined;
}, {
    number: number;
    host: string;
    ref: string;
    title: string;
    kind: "issue" | "change";
    url: string;
    state: "merged" | "closed" | "open";
    repo: string;
    readAt: string;
    tracker: "github" | "gitlab";
    createdAt?: string | null | undefined;
    detail?: {
        readAt: string;
        files?: {
            path: string;
            additions?: number | undefined;
            deletions?: number | undefined;
        }[] | undefined;
        body?: string | undefined;
        bodyClipped?: boolean | undefined;
        filesClipped?: boolean | undefined;
        headSha?: string | null | undefined;
        approvedBy?: string[] | undefined;
        milestone?: unknown;
        comments?: unknown;
        commentCount?: unknown;
        checks?: unknown;
        approvals?: unknown;
        checksClipped?: unknown;
        commits?: unknown;
        commitsClipped?: unknown;
        commitCount?: unknown;
        fork?: unknown;
    } | undefined;
    review?: "required" | "approved" | "changes-requested" | undefined;
    author?: string | null | undefined;
    column?: {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    } | undefined;
    updatedAt?: string | null | undefined;
    draft?: boolean | undefined;
    headSha?: unknown;
    stateReason?: string | null | undefined;
    closedByMerge?: boolean | undefined;
    labels?: string[] | undefined;
    assignees?: string[] | undefined;
    closedAt?: string | null | undefined;
    mergedAt?: string | null | undefined;
    links?: {
        ref: string;
        relation: "closes" | "closed-by";
        state?: unknown;
        draft?: unknown;
    }[] | undefined;
    contributes?: unknown;
    contributedBy?: unknown;
    baseSha?: unknown;
    conflicts?: unknown;
    needsRebase?: unknown;
    pipelineId?: unknown;
    pipelineSha?: unknown;
    pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
    pipelineUrl?: unknown;
    pipelineAt?: unknown;
    columns?: {
        name: string;
        board: string;
        boardUrl?: string | undefined;
    }[] | undefined;
    reviewers?: {
        state: "changes" | "approved" | "commented" | "requested";
        login: string;
        name?: string | undefined;
        reviewedAt?: unknown;
        reviewedSha?: unknown;
        activeAt?: unknown;
        lastReplyAt?: unknown;
        historyComplete?: unknown;
        openThreads?: unknown;
    }[] | undefined;
    authorLogin?: string | null | undefined;
    assigneeLogins?: string[] | undefined;
    myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
    discussions?: {
        resolved: number;
        unresolved: number;
    } | undefined;
    lastPushAt?: string | undefined;
    baseBranch?: string | undefined;
    headBranch?: string | undefined;
    stack?: {
        below?: string | undefined;
        above?: string[] | undefined;
    } | undefined;
    lastActivity?: {
        at: string;
        kind: "state" | "review" | "comment" | "commit";
        login: string;
        path?: unknown;
        line?: unknown;
        verdict?: unknown;
        bot?: unknown;
        commits?: unknown;
        mine?: boolean | undefined;
    } | undefined;
    people?: Record<string, {
        name?: string | undefined;
        avatarUrl?: string | undefined;
    }> | undefined;
    workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
    branches?: {
        name: string;
        url?: string | undefined;
    }[] | undefined;
}>;
export type TrackerRow = z.infer<typeof trackerRowSchema>;
/** One place the host reads (per source, not per tracker), and how that went last time. */
export declare const trackerSourceSchema: z.ZodObject<{
    tracker: z.ZodEnum<["github", "gitlab"]>;
    host: z.ZodString;
    repo: z.ZodString;
    /**
     * Short spellings — `gh#41`, `gl#12`, `!7` — resolve to the default source of
     * their tracker. A project has at most one default per tracker.
     */
    default: z.ZodDefault<z.ZodBoolean>;
    /** Whether its recent issues and changes are listed, beyond the refs somebody named. */
    listed: z.ZodDefault<z.ZodBoolean>;
    /** When this source was last read successfully. Null if it never has been. */
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /**
     * Why the last read of this source failed, in a sentence a person can act
     * on, or null. A failure never blanks the rows the source last gave: they
     * stay, with their own `readAt`, and this says why they are not newer.
     */
    error: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    refreshing: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    default: boolean;
    at: string | null;
    host: string;
    repo: string;
    tracker: "github" | "gitlab";
    listed: boolean;
    error: string | null;
    refreshing: boolean;
}, {
    host: string;
    repo: string;
    tracker: "github" | "gitlab";
    default?: boolean | undefined;
    at?: string | null | undefined;
    listed?: boolean | undefined;
    error?: string | null | undefined;
    refreshing?: boolean | undefined;
}>;
export type TrackerSource = z.infer<typeof trackerSourceSchema>;
/**
 * Why a ref asked for has no row. `pending`: not read yet, a read has been started; ask again when
 * `context.tracker.at` moves. `not-found`: the tracker has no such item. `no-tracker`: the spelling names no
 * tracker this project reads, or `readTrackerRef` cannot read it. `failed`: see `sources[].error`.
 */
export declare const MISSING_REASONS: readonly ["pending", "not-found", "no-tracker", "failed"];
export type MissingReason = (typeof MISSING_REASONS)[number];
export declare const trackerMissingSchema: z.ZodObject<{
    ref: z.ZodString;
    reason: z.ZodEnum<["pending", "not-found", "no-tracker", "failed"]>;
}, "strip", z.ZodTypeAny, {
    ref: string;
    reason: "pending" | "failed" | "not-found" | "no-tracker";
}, {
    ref: string;
    reason: "pending" | "failed" | "not-found" | "no-tracker";
}>;
export type TrackerMissing = z.infer<typeof trackerMissingSchema>;
/**
 * What `tracker.get` answers: the host's latest reading, at once, never waiting on a tracker. Refs
 * not read yet come back in `missing` as `pending` and a read is started; ask again when
 * `context.tracker.at` moves.
 */
export declare const trackerReadingResult: z.ZodObject<{
    /** When the reading last changed. Null when nothing has ever been read for this project. */
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /** Whether a read is in flight for this project right now. */
    refreshing: z.ZodDefault<z.ZodBoolean>;
    sources: z.ZodDefault<z.ZodArray<z.ZodObject<{
        tracker: z.ZodEnum<["github", "gitlab"]>;
        host: z.ZodString;
        repo: z.ZodString;
        /**
         * Short spellings — `gh#41`, `gl#12`, `!7` — resolve to the default source of
         * their tracker. A project has at most one default per tracker.
         */
        default: z.ZodDefault<z.ZodBoolean>;
        /** Whether its recent issues and changes are listed, beyond the refs somebody named. */
        listed: z.ZodDefault<z.ZodBoolean>;
        /** When this source was last read successfully. Null if it never has been. */
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        /**
         * Why the last read of this source failed, in a sentence a person can act
         * on, or null. A failure never blanks the rows the source last gave: they
         * stay, with their own `readAt`, and this says why they are not newer.
         */
        error: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        refreshing: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        default: boolean;
        at: string | null;
        host: string;
        repo: string;
        tracker: "github" | "gitlab";
        listed: boolean;
        error: string | null;
        refreshing: boolean;
    }, {
        host: string;
        repo: string;
        tracker: "github" | "gitlab";
        default?: boolean | undefined;
        at?: string | null | undefined;
        listed?: boolean | undefined;
        error?: string | null | undefined;
        refreshing?: boolean | undefined;
    }>, "many">>;
    rows: z.ZodDefault<z.ZodArray<z.ZodObject<{
        /**
         * The ref this row answers for, spelled exactly as it was asked for or named in an epic (`gh#41`,
         * `!1848`, `gh:owner/repo#12`). Two spellings of one item are two rows with the same
         * `tracker`/`repo`/`number`.
         */
        ref: z.ZodString;
        tracker: z.ZodEnum<["github", "gitlab"]>;
        /** The tracker's host: `github.com`, `gitlab.com`, `gitlab.example.org`. */
        host: z.ZodString;
        /** `owner/repo` on GitHub, the full project path on GitLab. */
        repo: z.ZodString;
        number: z.ZodNumber;
        kind: z.ZodEnum<["issue", "change"]>;
        state: z.ZodEnum<["open", "closed", "merged"]>;
        title: z.ZodString;
        url: z.ZodString;
        /**
         * GitHub's `stateReason` on an issue, as GitHub spells it: `COMPLETED`,
         * `NOT_PLANNED`, `DUPLICATE`, `REOPENED`. Absent where the tracker has none —
         * every GitLab row and every change. `deriveDisposition` reads it.
         */
        stateReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        /**
         * On an issue: whether a change that says it closes this one has merged —
         * GitLab's sign that a closed issue was done. Absent when nothing read says
         * either way. A change that only contributes to the issue (`contributedBy`)
         * never sets it.
         */
        closedByMerge: z.ZodOptional<z.ZodBoolean>;
        /** On a change: whether it is marked draft. */
        draft: z.ZodOptional<z.ZodBoolean>;
        labels: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        assignees: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        author: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        createdAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        updatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        /** Null on something still open; absent when the tracker did not say. */
        closedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        mergedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        links: z.ZodDefault<z.ZodArray<z.ZodObject<{
            /** The other ref, spelled the way `spellTrackerRef` spells it. */
            ref: z.ZodString;
            relation: z.ZodEnum<["closes", "closed-by"]>;
            /**
             * On a `closed-by` link (2.100.0): where the closing change stands — `open`, `merged` or `closed`
             * without merging. It is what lets an issue say "closing in !56" while that change is still open,
             * even when the change's own row is not in the reading. Absent when the host did not know (an
             * older host; a change it never read); dropped, not fatal, when it does not parse.
             */
            state: z.ZodCatch<z.ZodOptional<z.ZodEnum<["open", "closed", "merged"]>>>;
            /** On a `closed-by` link to an open change (2.100.0): whether that change is a draft. Absent when unknown. */
            draft: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        }, "strip", z.ZodTypeAny, {
            ref: string;
            relation: "closes" | "closed-by";
            state?: "merged" | "closed" | "open" | undefined;
            draft?: boolean | undefined;
        }, {
            ref: string;
            relation: "closes" | "closed-by";
            state?: unknown;
            draft?: unknown;
        }>, "many">>;
        /**
         * On a change: the issues it says it delivers part of without closing them (2.26.0) — "Part of
         * #12" or "Implements #12" in its description, or the forge listing it as related to the issue but
         * not as closing it. A mere mention is neither. Never a `closes` link, and a ref in `links` is not repeated
         * here. Absent from an older host and where nothing was read; dropped, not fatal, when it does
         * not parse.
         */
        contributes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
        /**
         * On an issue: the changes that say they deliver part of it (2.26.0), the reverse of
         * `contributes`. Their merging never makes the issue closed or `closedByMerge`: the issue is
         * done when it is closed, or when a change in `links` as `closed-by` merges. Absent from an older
         * host and where nothing was read; dropped, not fatal, when it does not parse.
         */
        contributedBy: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
        /** 2.213.0. Source and target revisions at this reading, independent of older cached detail. */
        headSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        baseSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** The tracker's verdict for this pair of revisions. Missing means unknown, even on a green run. */
        conflicts: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        needsRebase: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        /** Opaque current run identity and the source revision it tested. Never order runs by this id. */
        pipelineId: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        pipelineSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** On a change: its head pipeline. Absent on issues and where none ran or none was read. */
        pipeline: z.ZodOptional<z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>>;
        /**
         * On a change with a `pipeline`: where a person sees it on its tracker (2.34.0), `https:` — the
         * pipeline's own page where the tracker has one, else the change's checks page. Absent when the
         * host could not spell one; dropped, not fatal, when it does not parse.
         */
        pipelineUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /**
         * On a change with a `pipeline`: when its state last moved (2.34.0) — when it finished, else when
         * it started, else when it was made. Absent when the tracker did not say; dropped, not fatal,
         * when it does not parse.
         */
        pipelineAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        /** On a change: where its review stands. */
        review: z.ZodOptional<z.ZodEnum<["approved", "changes-requested", "required"]>>;
        /**
         * Where the item stands on the project's board (2.6.0). Absent when it is on no board, when the
         * project has none, or when the host could not read boards (a GitHub token without `read:project`)
         * — absent says nothing about which. On several boards: the first of `columns`.
         */
        column: z.ZodOptional<z.ZodObject<{
            /** The column: a GitHub Project's Status option, or a GitLab board list's label (`Closed` for a closed item). */
            name: z.ZodString;
            /** The board's title: a GitHub Project v2 title, or a GitLab board name. */
            board: z.ZodString;
            /** Where the board is, when the tracker said. */
            boardUrl: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }, {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }>>;
        /** Every board the item is on, `column` first. Present only when it is on more than one. (2.6.0) */
        columns: z.ZodOptional<z.ZodArray<z.ZodObject<{
            /** The column: a GitHub Project's Status option, or a GitLab board list's label (`Closed` for a closed item). */
            name: z.ZodString;
            /** The board's title: a GitHub Project v2 title, or a GitLab board name. */
            board: z.ZodString;
            /** Where the board is, when the tracker said. */
            boardUrl: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }, {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }>, "many">>;
        /**
         * On a change: its reviewers by login, asked and done (2.7.0). Absent when the host did not read
         * them; empty when nobody was asked and nobody reviewed.
         */
        reviewers: z.ZodOptional<z.ZodArray<z.ZodObject<{
            login: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            state: z.ZodEnum<["requested", "approved", "changes", "commented"]>;
            /**
             * When their latest review was submitted: the approval, the changes requested or the review that
             * made `state` (2.67.0). Absent for `requested` with no review, and where the tracker did not say.
             * Dropped, not fatal, when it does not parse.
             */
            reviewedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /** Commit the latest review was given on (2.216.0). Absent when unknown, even on a renewed request. */
            reviewedSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /**
             * The latest thing they did on the item among what the host read (2.67.0): a comment, a note in a
             * thread, a review or an approval. A reviewer still `requested` who has commented has started.
             * Absent when the host read nothing of theirs, which is not "has done nothing": a host reads a
             * bounded number of the newest notes. Dropped, not fatal, when it does not parse.
             */
            activeAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /** Latest reply by somebody else on the change (2.213.0). */
            lastReplyAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /** Only true when the host can distinguish no activity from an incomplete history (2.213.0). */
            historyComplete: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
            /**
             * The unresolved review threads they started (2.67.0). Only when the host read every thread on the
             * change; absent otherwise. Dropped, not fatal, when it does not parse.
             */
            openThreads: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
        }, "strip", z.ZodTypeAny, {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: string | undefined;
            reviewedSha?: string | undefined;
            activeAt?: string | undefined;
            lastReplyAt?: string | undefined;
            historyComplete?: boolean | undefined;
            openThreads?: number | undefined;
        }, {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: unknown;
            reviewedSha?: unknown;
            activeAt?: unknown;
            lastReplyAt?: unknown;
            historyComplete?: unknown;
            openThreads?: unknown;
        }>, "many">>;
        /** The author's login, beside `author` (which may be a display name). Null: the tracker named none. (2.7.0) */
        authorLogin: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        /** The assignees' logins, beside `assignees`. (2.7.0) */
        assigneeLogins: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        /**
         * The person's roles on this item, worked out by the host from who they are on this row's tracker
         * (2.7.0). Absent when the host does not know who the person is there; empty when they have none.
         */
        myRoles: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEnum<["reviewer-asked", "reviewer-done", "author", "assignee"]>, "many">, ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[], ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[]>>;
        /** On a change: its resolvable review discussions, resolved and not. (2.7.0) */
        discussions: z.ZodOptional<z.ZodObject<{
            resolved: z.ZodNumber;
            unresolved: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            resolved: number;
            unresolved: number;
        }, {
            resolved: number;
            unresolved: number;
        }>>;
        /** On a change: when its head was last pushed, or its last commit's time where the tracker gives no push. (2.7.0) */
        lastPushAt: z.ZodOptional<z.ZodString>;
        /** On a change: the branch it would merge into (GitHub's base, GitLab's target). (2.8.0) */
        baseBranch: z.ZodOptional<z.ZodString>;
        /**
         * On a change: the branch it comes from (GitHub's head, GitLab's source), when it lives in the
         * row's own repository. Absent for a change from a fork, whose branch no change here can target. (2.8.0)
         */
        headBranch: z.ZodOptional<z.ZodString>;
        /**
         * On an open change: where it sits in a stack of open changes (2.8.0). Absent when it is in none, or
         * when the host did not read branches.
         */
        stack: z.ZodOptional<z.ZodEffects<z.ZodObject<{
            below: z.ZodOptional<z.ZodString>;
            above: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            above: string[];
            below?: string | undefined;
        }, {
            below?: string | undefined;
            above?: string[] | undefined;
        }>, {
            above: string[];
            below?: string | undefined;
        }, {
            below?: string | undefined;
            above?: string[] | undefined;
        }>>;
        /** The latest activity on the item and who did it (2.8.0). Absent when not read or not attributable. */
        lastActivity: z.ZodOptional<z.ZodObject<{
            /** Who did it, by login on the row's tracker. */
            login: z.ZodString;
            at: z.ZodString;
            kind: z.ZodEnum<["comment", "review", "commit", "state"]>;
            /**
             * Whether it was the person, worked out by the host the way it works out `myRoles`. Absent when the
             * host does not know who the person is there: a module then cannot tell, and does not guess.
             */
            mine: z.ZodOptional<z.ZodBoolean>;
            /**
             * On `commit`: how many commits that push added, when the tracker said (2.67.0). Dropped, not
             * fatal, when it does not parse.
             */
            commits: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            /**
             * On `comment`: the file a comment on a change's diff is on, as the change spells it (2.67.0).
             * Absent for a comment on the item as a whole. Dropped, not fatal, when it does not parse.
             */
            path: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            /** On `comment` with a `path`: the line of the new file it is on, else of the old (2.67.0). */
            line: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            /**
             * On `review`: what the review said (2.67.0) — `approved`, `changes` requested, or `commented`.
             * The same words as a reviewer's `state`. Dropped, not fatal, when it does not parse.
             */
            verdict: z.ZodCatch<z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>>;
            /**
             * 2.111.0. True when the tracker says an automated account did it (GitHub's `Bot` actor, GitLab's
             * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so
             * a host can tell a bot's activity apart from what people did, as `bot` on a comment does. Absent
             * when the tracker said nothing either way; never guessed from a name. Dropped, not fatal, when it
             * does not parse.
             */
            bot: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        }, "strip", z.ZodTypeAny, {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: string | undefined;
            line?: number | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
            commits?: number | undefined;
            mine?: boolean | undefined;
        }, {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: unknown;
            line?: unknown;
            verdict?: unknown;
            bot?: unknown;
            commits?: unknown;
            mine?: boolean | undefined;
        }>>;
        /**
         * The people the row names by login — `reviewers[].login`, `assigneeLogins`, `authorLogin`,
         * `lastActivity.login` — keyed by that login, with their display name and avatar where the
         * tracker gave them (2.10.0). One map for the row rather than a field beside every login. Absent
         * when the host did not read them; a login missing from it has nothing known. At most
         * `LIMITS.ROW_PEOPLE` entries.
         */
        people: z.ZodOptional<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodEffects<z.ZodObject<{
            name: z.ZodOptional<z.ZodString>;
            avatarUrl: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        }, "strip", z.ZodTypeAny, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }>, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }>>, Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }>, Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }>>>;
        /**
         * On a GitLab issue that is a work item of another type: which (2.11.0). Absent on a plain issue,
         * on a change, on every GitHub row, on a type outside `WORK_ITEM_TYPES` (a namespace's own
         * configured type), and where the host could not read the type (an older GitLab). A module
         * that tells tasks from issues reads `workItem === 'task'`.
         */
        workItem: z.ZodOptional<z.ZodEnum<["task", "incident", "test_case", "requirement", "objective", "key_result", "epic", "ticket"]>>;
        /**
         * On an issue: the branches linked to it (2.19.0) — GitHub's Development branches, GitLab's
         * related branches. Absent when the host did not read them (an older host, a tracker that would
         * not say); empty when it read them and there are none. At most `LIMITS.TRACKER_BRANCHES`.
         */
        branches: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            url: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            url?: string | undefined;
        }, {
            name: string;
            url?: string | undefined;
        }>, "many">>;
        /** When the host read this row. A scoped refresh moves some rows and not others. */
        readAt: z.ZodString;
        detail: z.ZodOptional<z.ZodObject<{
            /** The description, as written. Clipped at `TRACKER_BODY`, and `bodyClipped` says so. */
            body: z.ZodDefault<z.ZodString>;
            bodyClipped: z.ZodDefault<z.ZodBoolean>;
            /** For a change: the files it touches. Empty for an issue. */
            files: z.ZodDefault<z.ZodArray<z.ZodObject<{
                path: z.ZodString;
                additions: z.ZodOptional<z.ZodNumber>;
                deletions: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }, {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }>, "many">>;
            /** More files than `TRACKER_FILES` were touched, and the list stops there. */
            filesClipped: z.ZodDefault<z.ZodBoolean>;
            /** For a change: the commit the pipeline and the review are about. */
            headSha: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            /** For a change: who approved it, by name. */
            approvedBy: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            /**
             * The item's milestone (2.98.0). Absent when it has none or the host did not read it; an older
             * host never sends it. Dropped, not fatal, when it does not parse.
             */
            milestone: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                title: z.ZodString;
                url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                dueOn: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                url?: string | undefined;
                dueOn?: string | undefined;
            }, {
                title: string;
                url?: unknown;
                dueOn?: unknown;
            }>>>;
            /**
             * The newest comments on the item, oldest first, at most `LIMITS.TRACKER_COMMENTS` (2.98.0):
             * its conversation, reviews with words, and on a change the comments on its lines. Absent when
             * the host did not read them; empty when there are none. Dropped, not fatal, when it does not parse.
             */
            comments: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                /** The tracker's id for it, as a string; unique within the item. */
                id: z.ZodString;
                kind: z.ZodDefault<z.ZodEnum<["comment", "review", "line"]>>;
                /** Who wrote it, by login. Absent when the tracker named nobody (a deleted account). */
                login: z.ZodOptional<z.ZodString>;
                /** Their display name, when the tracker gave one. */
                name: z.ZodOptional<z.ZodString>;
                at: z.ZodString;
                /** When it was last edited, when the tracker says it was. */
                editedAt: z.ZodOptional<z.ZodString>;
                body: z.ZodDefault<z.ZodString>;
                bodyClipped: z.ZodDefault<z.ZodBoolean>;
                /** Where a person reads it on its tracker, `https:`, when the host could spell one. */
                url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                /** On a `line` comment: the file of the change it is on. */
                path: z.ZodOptional<z.ZodString>;
                /** On a `review`: what the review said, in `REVIEWER_STATES`' words (`approved`, `changes`, `commented`). */
                verdict: z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>;
                /**
                 * 2.109.0. True when the tracker says an automated account wrote it (GitHub's `Bot` author, GitLab's
                 * `bot` user or its access-token bot accounts: a CI report, a code scanner, a dependency updater), so a module can show it apart from
                 * what people said. Absent when the tracker said nothing either way; never guessed from a name.
                 */
                bot: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
            }, "strip", z.ZodTypeAny, {
                at: string;
                id: string;
                kind: "review" | "comment" | "line";
                body: string;
                bodyClipped: boolean;
                path?: string | undefined;
                name?: string | undefined;
                url?: string | undefined;
                login?: string | undefined;
                editedAt?: string | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
            }, {
                at: string;
                id: string;
                path?: string | undefined;
                name?: string | undefined;
                kind?: "review" | "comment" | "line" | undefined;
                body?: string | undefined;
                url?: unknown;
                login?: string | undefined;
                editedAt?: string | undefined;
                bodyClipped?: boolean | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: unknown;
            }>, "many">>>;
            /**
             * How many comments the item has in all, by the tracker's count (2.98.0). More than
             * `comments.length` when the thread is longer than what is carried; the rest is on the tracker.
             */
            commentCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            /**
             * For a change: the checks of its head commit, or the jobs of its head pipeline (2.98.0), in the
             * tracker's order. Absent when none ran or the host did not read them. Dropped, not fatal, when it
             * does not parse.
             */
            checks: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                state: z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>;
                /** Where a person sees it on its tracker, `https:`, when the host could spell one. */
                url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                /** When its state last moved: finished, else started, else made. */
                at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                /** GitLab: the stage the job is in. */
                stage: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                at?: string | undefined;
                url?: string | undefined;
                stage?: string | undefined;
            }, {
                name: string;
                state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                at?: unknown;
                url?: unknown;
                stage?: string | undefined;
            }>, "many">>>;
            /**
             * For a change: how many approvals its tracker's rule asks for and how many it has (2.101.0), so
             * "1 of 2" is a fact the host read. Absent when the change has no approval rule, from an older
             * host and where the host did not read it; dropped, not fatal, when it does not parse.
             */
            approvals: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                given: z.ZodNumber;
                required: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                required: number;
                given: number;
            }, {
                required: number;
                given: number;
            }>>>;
            /** More checks than `TRACKER_CHECKS` ran, and the list stops there. (2.98.0) */
            checksClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
            /**
             * For a change: its commits (2.187.0), the newest `LIMITS.TRACKER_COMMITS`, oldest first, so the
             * last is the newest. A commit's title is the quickest read of what a change was about. Absent for
             * an issue, from an older host and where the host did not read them; dropped, not fatal, when it
             * does not parse. How many there are in all is `commitCount`.
             */
            commits: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                sha: z.ZodString;
                title: z.ZodString;
                author: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                sha: string;
                at?: string | undefined;
                author?: string | undefined;
            }, {
                title: string;
                sha: string;
                at?: unknown;
                author?: unknown;
            }>, "many">>>;
            /** More commits than `TRACKER_COMMITS` were made, and the list holds the newest. (2.187.0) */
            commitsClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
            /**
             * How many commits the change has in all, by the tracker's count (2.187.0): more than
             * `commits.length` when the list was clipped, so "and 12 more" is a fact the host read. Absent
             * when the tracker did not say; dropped, not fatal, when it does not parse.
             */
            commitCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            /** For a change from a fork: the fork and its branch (2.98.0). Absent for a change from the row's own repository. */
            fork: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                repo: z.ZodString;
                branch: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                branch: string;
                repo: string;
            }, {
                branch: string;
                repo: string;
            }>>>;
            /** When this detail was read, which may be earlier than the row's `readAt`. */
            readAt: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            files: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[];
            body: string;
            bodyClipped: boolean;
            filesClipped: boolean;
            readAt: string;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: {
                title: string;
                url?: string | undefined;
                dueOn?: string | undefined;
            } | undefined;
            comments?: {
                at: string;
                id: string;
                kind: "review" | "comment" | "line";
                body: string;
                bodyClipped: boolean;
                path?: string | undefined;
                name?: string | undefined;
                url?: string | undefined;
                login?: string | undefined;
                editedAt?: string | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
            }[] | undefined;
            commentCount?: number | undefined;
            checks?: {
                name: string;
                state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                at?: string | undefined;
                url?: string | undefined;
                stage?: string | undefined;
            }[] | undefined;
            approvals?: {
                required: number;
                given: number;
            } | undefined;
            checksClipped?: boolean | undefined;
            commits?: {
                title: string;
                sha: string;
                at?: string | undefined;
                author?: string | undefined;
            }[] | undefined;
            commitsClipped?: boolean | undefined;
            commitCount?: number | undefined;
            fork?: {
                branch: string;
                repo: string;
            } | undefined;
        }, {
            readAt: string;
            files?: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[] | undefined;
            body?: string | undefined;
            bodyClipped?: boolean | undefined;
            filesClipped?: boolean | undefined;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: unknown;
            comments?: unknown;
            commentCount?: unknown;
            checks?: unknown;
            approvals?: unknown;
            checksClipped?: unknown;
            commits?: unknown;
            commitsClipped?: unknown;
            commitCount?: unknown;
            fork?: unknown;
        }>>;
    }, "strip", z.ZodTypeAny, {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        labels: string[];
        assignees: string[];
        links: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: "merged" | "closed" | "open" | undefined;
            draft?: boolean | undefined;
        }[];
        createdAt?: string | null | undefined;
        detail?: {
            files: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[];
            body: string;
            bodyClipped: boolean;
            filesClipped: boolean;
            readAt: string;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: {
                title: string;
                url?: string | undefined;
                dueOn?: string | undefined;
            } | undefined;
            comments?: {
                at: string;
                id: string;
                kind: "review" | "comment" | "line";
                body: string;
                bodyClipped: boolean;
                path?: string | undefined;
                name?: string | undefined;
                url?: string | undefined;
                login?: string | undefined;
                editedAt?: string | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
            }[] | undefined;
            commentCount?: number | undefined;
            checks?: {
                name: string;
                state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                at?: string | undefined;
                url?: string | undefined;
                stage?: string | undefined;
            }[] | undefined;
            approvals?: {
                required: number;
                given: number;
            } | undefined;
            checksClipped?: boolean | undefined;
            commits?: {
                title: string;
                sha: string;
                at?: string | undefined;
                author?: string | undefined;
            }[] | undefined;
            commitsClipped?: boolean | undefined;
            commitCount?: number | undefined;
            fork?: {
                branch: string;
                repo: string;
            } | undefined;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: string | undefined;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        contributes?: string[] | undefined;
        contributedBy?: string[] | undefined;
        baseSha?: string | undefined;
        conflicts?: boolean | undefined;
        needsRebase?: boolean | undefined;
        pipelineId?: string | undefined;
        pipelineSha?: string | undefined;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: string | undefined;
        pipelineAt?: string | undefined;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: string | undefined;
            reviewedSha?: string | undefined;
            activeAt?: string | undefined;
            lastReplyAt?: string | undefined;
            historyComplete?: boolean | undefined;
            openThreads?: number | undefined;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            above: string[];
            below?: string | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: string | undefined;
            line?: number | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
            commits?: number | undefined;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }, {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        createdAt?: string | null | undefined;
        detail?: {
            readAt: string;
            files?: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[] | undefined;
            body?: string | undefined;
            bodyClipped?: boolean | undefined;
            filesClipped?: boolean | undefined;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: unknown;
            comments?: unknown;
            commentCount?: unknown;
            checks?: unknown;
            approvals?: unknown;
            checksClipped?: unknown;
            commits?: unknown;
            commitsClipped?: unknown;
            commitCount?: unknown;
            fork?: unknown;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: unknown;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        labels?: string[] | undefined;
        assignees?: string[] | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        links?: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: unknown;
            draft?: unknown;
        }[] | undefined;
        contributes?: unknown;
        contributedBy?: unknown;
        baseSha?: unknown;
        conflicts?: unknown;
        needsRebase?: unknown;
        pipelineId?: unknown;
        pipelineSha?: unknown;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: unknown;
        pipelineAt?: unknown;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: unknown;
            reviewedSha?: unknown;
            activeAt?: unknown;
            lastReplyAt?: unknown;
            historyComplete?: unknown;
            openThreads?: unknown;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            below?: string | undefined;
            above?: string[] | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: unknown;
            line?: unknown;
            verdict?: unknown;
            bot?: unknown;
            commits?: unknown;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }>, "many">>;
    missing: z.ZodDefault<z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        reason: z.ZodEnum<["pending", "not-found", "no-tracker", "failed"]>;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        reason: "pending" | "failed" | "not-found" | "no-tracker";
    }, {
        ref: string;
        reason: "pending" | "failed" | "not-found" | "no-tracker";
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    at: string | null;
    rows: {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        labels: string[];
        assignees: string[];
        links: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: "merged" | "closed" | "open" | undefined;
            draft?: boolean | undefined;
        }[];
        createdAt?: string | null | undefined;
        detail?: {
            files: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[];
            body: string;
            bodyClipped: boolean;
            filesClipped: boolean;
            readAt: string;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: {
                title: string;
                url?: string | undefined;
                dueOn?: string | undefined;
            } | undefined;
            comments?: {
                at: string;
                id: string;
                kind: "review" | "comment" | "line";
                body: string;
                bodyClipped: boolean;
                path?: string | undefined;
                name?: string | undefined;
                url?: string | undefined;
                login?: string | undefined;
                editedAt?: string | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
            }[] | undefined;
            commentCount?: number | undefined;
            checks?: {
                name: string;
                state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                at?: string | undefined;
                url?: string | undefined;
                stage?: string | undefined;
            }[] | undefined;
            approvals?: {
                required: number;
                given: number;
            } | undefined;
            checksClipped?: boolean | undefined;
            commits?: {
                title: string;
                sha: string;
                at?: string | undefined;
                author?: string | undefined;
            }[] | undefined;
            commitsClipped?: boolean | undefined;
            commitCount?: number | undefined;
            fork?: {
                branch: string;
                repo: string;
            } | undefined;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: string | undefined;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        contributes?: string[] | undefined;
        contributedBy?: string[] | undefined;
        baseSha?: string | undefined;
        conflicts?: boolean | undefined;
        needsRebase?: boolean | undefined;
        pipelineId?: string | undefined;
        pipelineSha?: string | undefined;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: string | undefined;
        pipelineAt?: string | undefined;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: string | undefined;
            reviewedSha?: string | undefined;
            activeAt?: string | undefined;
            lastReplyAt?: string | undefined;
            historyComplete?: boolean | undefined;
            openThreads?: number | undefined;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            above: string[];
            below?: string | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: string | undefined;
            line?: number | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
            commits?: number | undefined;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }[];
    refreshing: boolean;
    sources: {
        default: boolean;
        at: string | null;
        host: string;
        repo: string;
        tracker: "github" | "gitlab";
        listed: boolean;
        error: string | null;
        refreshing: boolean;
    }[];
    missing: {
        ref: string;
        reason: "pending" | "failed" | "not-found" | "no-tracker";
    }[];
}, {
    at?: string | null | undefined;
    rows?: {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        createdAt?: string | null | undefined;
        detail?: {
            readAt: string;
            files?: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[] | undefined;
            body?: string | undefined;
            bodyClipped?: boolean | undefined;
            filesClipped?: boolean | undefined;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: unknown;
            comments?: unknown;
            commentCount?: unknown;
            checks?: unknown;
            approvals?: unknown;
            checksClipped?: unknown;
            commits?: unknown;
            commitsClipped?: unknown;
            commitCount?: unknown;
            fork?: unknown;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: unknown;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        labels?: string[] | undefined;
        assignees?: string[] | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        links?: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: unknown;
            draft?: unknown;
        }[] | undefined;
        contributes?: unknown;
        contributedBy?: unknown;
        baseSha?: unknown;
        conflicts?: unknown;
        needsRebase?: unknown;
        pipelineId?: unknown;
        pipelineSha?: unknown;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: unknown;
        pipelineAt?: unknown;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: unknown;
            reviewedSha?: unknown;
            activeAt?: unknown;
            lastReplyAt?: unknown;
            historyComplete?: unknown;
            openThreads?: unknown;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            below?: string | undefined;
            above?: string[] | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: unknown;
            line?: unknown;
            verdict?: unknown;
            bot?: unknown;
            commits?: unknown;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }[] | undefined;
    refreshing?: boolean | undefined;
    sources?: {
        host: string;
        repo: string;
        tracker: "github" | "gitlab";
        default?: boolean | undefined;
        at?: string | null | undefined;
        listed?: boolean | undefined;
        error?: string | null | undefined;
        refreshing?: boolean | undefined;
    }[] | undefined;
    missing?: {
        ref: string;
        reason: "pending" | "failed" | "not-found" | "no-tracker";
    }[] | undefined;
}>;
export type TrackerReading = z.infer<typeof trackerReadingResult>;
/**
 * What became of a `tracker.refresh`; all three are `ok: true`. `read`: every source asked about was read.
 * `failed`: at least one was not; its earlier rows stay. `declined`: the host would not read. Answered when the
 * read lands, so pass `within: TRACKER_REFRESH_WITHIN_MS`; a caller that times out loses nothing.
 */
export declare const REFRESH_OUTCOMES: readonly ["read", "failed", "declined"];
export type RefreshOutcome = (typeof REFRESH_OUTCOMES)[number];
export declare const trackerRefreshResult: z.ZodObject<{
    outcome: z.ZodEnum<["read", "failed", "declined"]>;
    /** The reading's `at` after this refresh. */
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    at: string | null;
    why: string;
    outcome: "declined" | "failed" | "read";
}, {
    outcome: "declined" | "failed" | "read";
    at?: string | null | undefined;
    why?: string | undefined;
}>;
export type TrackerRefreshResult = z.infer<typeof trackerRefreshResult>;
/** On demand only. The caller caps until at now. The host checks both read and refresh (2.211.0). */
export declare const trackerMergesParams: z.ZodEffects<z.ZodObject<{
    from: z.ZodString;
    until: z.ZodString;
}, "strip", z.ZodTypeAny, {
    until: string;
    from: string;
}, {
    until: string;
    from: string;
}>, {
    until: string;
    from: string;
}, {
    until: string;
    from: string;
}>;
export type TrackerMergesParams = z.infer<typeof trackerMergesParams>;
type MergeRowSchema = z.ZodType<TrackerRow, z.ZodTypeDef, z.input<typeof trackerRowSchema>>;
declare const mergeSource: z.ZodEffects<z.ZodObject<Pick<{
    tracker: z.ZodEnum<["github", "gitlab"]>;
    host: z.ZodString;
    repo: z.ZodString;
    /**
     * Short spellings — `gh#41`, `gl#12`, `!7` — resolve to the default source of
     * their tracker. A project has at most one default per tracker.
     */
    default: z.ZodDefault<z.ZodBoolean>;
    /** Whether its recent issues and changes are listed, beyond the refs somebody named. */
    listed: z.ZodDefault<z.ZodBoolean>;
    /** When this source was last read successfully. Null if it never has been. */
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    /**
     * Why the last read of this source failed, in a sentence a person can act
     * on, or null. A failure never blanks the rows the source last gave: they
     * stay, with their own `readAt`, and this says why they are not newer.
     */
    error: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    refreshing: z.ZodDefault<z.ZodBoolean>;
}, "host" | "repo" | "tracker"> & {
    complete: z.ZodBoolean;
    error: z.ZodNullable<z.ZodString>;
    rows: z.ZodArray<MergeRowSchema, "many">;
}, "strip", z.ZodTypeAny, {
    host: string;
    rows: {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        labels: string[];
        assignees: string[];
        links: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: "merged" | "closed" | "open" | undefined;
            draft?: boolean | undefined;
        }[];
        createdAt?: string | null | undefined;
        detail?: {
            files: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[];
            body: string;
            bodyClipped: boolean;
            filesClipped: boolean;
            readAt: string;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: {
                title: string;
                url?: string | undefined;
                dueOn?: string | undefined;
            } | undefined;
            comments?: {
                at: string;
                id: string;
                kind: "review" | "comment" | "line";
                body: string;
                bodyClipped: boolean;
                path?: string | undefined;
                name?: string | undefined;
                url?: string | undefined;
                login?: string | undefined;
                editedAt?: string | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
            }[] | undefined;
            commentCount?: number | undefined;
            checks?: {
                name: string;
                state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                at?: string | undefined;
                url?: string | undefined;
                stage?: string | undefined;
            }[] | undefined;
            approvals?: {
                required: number;
                given: number;
            } | undefined;
            checksClipped?: boolean | undefined;
            commits?: {
                title: string;
                sha: string;
                at?: string | undefined;
                author?: string | undefined;
            }[] | undefined;
            commitsClipped?: boolean | undefined;
            commitCount?: number | undefined;
            fork?: {
                branch: string;
                repo: string;
            } | undefined;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: string | undefined;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        contributes?: string[] | undefined;
        contributedBy?: string[] | undefined;
        baseSha?: string | undefined;
        conflicts?: boolean | undefined;
        needsRebase?: boolean | undefined;
        pipelineId?: string | undefined;
        pipelineSha?: string | undefined;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: string | undefined;
        pipelineAt?: string | undefined;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: string | undefined;
            reviewedSha?: string | undefined;
            activeAt?: string | undefined;
            lastReplyAt?: string | undefined;
            historyComplete?: boolean | undefined;
            openThreads?: number | undefined;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            above: string[];
            below?: string | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: string | undefined;
            line?: number | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
            commits?: number | undefined;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }[];
    repo: string;
    tracker: "github" | "gitlab";
    error: string | null;
    complete: boolean;
}, {
    host: string;
    rows: {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        createdAt?: string | null | undefined;
        detail?: {
            readAt: string;
            files?: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[] | undefined;
            body?: string | undefined;
            bodyClipped?: boolean | undefined;
            filesClipped?: boolean | undefined;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: unknown;
            comments?: unknown;
            commentCount?: unknown;
            checks?: unknown;
            approvals?: unknown;
            checksClipped?: unknown;
            commits?: unknown;
            commitsClipped?: unknown;
            commitCount?: unknown;
            fork?: unknown;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: unknown;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        labels?: string[] | undefined;
        assignees?: string[] | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        links?: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: unknown;
            draft?: unknown;
        }[] | undefined;
        contributes?: unknown;
        contributedBy?: unknown;
        baseSha?: unknown;
        conflicts?: unknown;
        needsRebase?: unknown;
        pipelineId?: unknown;
        pipelineSha?: unknown;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: unknown;
        pipelineAt?: unknown;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: unknown;
            reviewedSha?: unknown;
            activeAt?: unknown;
            lastReplyAt?: unknown;
            historyComplete?: unknown;
            openThreads?: unknown;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            below?: string | undefined;
            above?: string[] | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: unknown;
            line?: unknown;
            verdict?: unknown;
            bot?: unknown;
            commits?: unknown;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }[];
    repo: string;
    tracker: "github" | "gitlab";
    error: string | null;
    complete: boolean;
}>, {
    host: string;
    rows: {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        labels: string[];
        assignees: string[];
        links: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: "merged" | "closed" | "open" | undefined;
            draft?: boolean | undefined;
        }[];
        createdAt?: string | null | undefined;
        detail?: {
            files: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[];
            body: string;
            bodyClipped: boolean;
            filesClipped: boolean;
            readAt: string;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: {
                title: string;
                url?: string | undefined;
                dueOn?: string | undefined;
            } | undefined;
            comments?: {
                at: string;
                id: string;
                kind: "review" | "comment" | "line";
                body: string;
                bodyClipped: boolean;
                path?: string | undefined;
                name?: string | undefined;
                url?: string | undefined;
                login?: string | undefined;
                editedAt?: string | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
            }[] | undefined;
            commentCount?: number | undefined;
            checks?: {
                name: string;
                state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                at?: string | undefined;
                url?: string | undefined;
                stage?: string | undefined;
            }[] | undefined;
            approvals?: {
                required: number;
                given: number;
            } | undefined;
            checksClipped?: boolean | undefined;
            commits?: {
                title: string;
                sha: string;
                at?: string | undefined;
                author?: string | undefined;
            }[] | undefined;
            commitsClipped?: boolean | undefined;
            commitCount?: number | undefined;
            fork?: {
                branch: string;
                repo: string;
            } | undefined;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: string | undefined;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        contributes?: string[] | undefined;
        contributedBy?: string[] | undefined;
        baseSha?: string | undefined;
        conflicts?: boolean | undefined;
        needsRebase?: boolean | undefined;
        pipelineId?: string | undefined;
        pipelineSha?: string | undefined;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: string | undefined;
        pipelineAt?: string | undefined;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: string | undefined;
            reviewedSha?: string | undefined;
            activeAt?: string | undefined;
            lastReplyAt?: string | undefined;
            historyComplete?: boolean | undefined;
            openThreads?: number | undefined;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            above: string[];
            below?: string | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: string | undefined;
            line?: number | undefined;
            verdict?: "changes" | "approved" | "commented" | undefined;
            bot?: boolean | undefined;
            commits?: number | undefined;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }[];
    repo: string;
    tracker: "github" | "gitlab";
    error: string | null;
    complete: boolean;
}, {
    host: string;
    rows: {
        number: number;
        host: string;
        ref: string;
        title: string;
        kind: "issue" | "change";
        url: string;
        state: "merged" | "closed" | "open";
        repo: string;
        readAt: string;
        tracker: "github" | "gitlab";
        createdAt?: string | null | undefined;
        detail?: {
            readAt: string;
            files?: {
                path: string;
                additions?: number | undefined;
                deletions?: number | undefined;
            }[] | undefined;
            body?: string | undefined;
            bodyClipped?: boolean | undefined;
            filesClipped?: boolean | undefined;
            headSha?: string | null | undefined;
            approvedBy?: string[] | undefined;
            milestone?: unknown;
            comments?: unknown;
            commentCount?: unknown;
            checks?: unknown;
            approvals?: unknown;
            checksClipped?: unknown;
            commits?: unknown;
            commitsClipped?: unknown;
            commitCount?: unknown;
            fork?: unknown;
        } | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        headSha?: unknown;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        labels?: string[] | undefined;
        assignees?: string[] | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        links?: {
            ref: string;
            relation: "closes" | "closed-by";
            state?: unknown;
            draft?: unknown;
        }[] | undefined;
        contributes?: unknown;
        contributedBy?: unknown;
        baseSha?: unknown;
        conflicts?: unknown;
        needsRebase?: unknown;
        pipelineId?: unknown;
        pipelineSha?: unknown;
        pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
        pipelineUrl?: unknown;
        pipelineAt?: unknown;
        columns?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        }[] | undefined;
        reviewers?: {
            state: "changes" | "approved" | "commented" | "requested";
            login: string;
            name?: string | undefined;
            reviewedAt?: unknown;
            reviewedSha?: unknown;
            activeAt?: unknown;
            lastReplyAt?: unknown;
            historyComplete?: unknown;
            openThreads?: unknown;
        }[] | undefined;
        authorLogin?: string | null | undefined;
        assigneeLogins?: string[] | undefined;
        myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
        discussions?: {
            resolved: number;
            unresolved: number;
        } | undefined;
        lastPushAt?: string | undefined;
        baseBranch?: string | undefined;
        headBranch?: string | undefined;
        stack?: {
            below?: string | undefined;
            above?: string[] | undefined;
        } | undefined;
        lastActivity?: {
            at: string;
            kind: "state" | "review" | "comment" | "commit";
            login: string;
            path?: unknown;
            line?: unknown;
            verdict?: unknown;
            bot?: unknown;
            commits?: unknown;
            mine?: boolean | undefined;
        } | undefined;
        people?: Record<string, {
            name?: string | undefined;
            avatarUrl?: string | undefined;
        }> | undefined;
        workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
        branches?: {
            name: string;
            url?: string | undefined;
        }[] | undefined;
    }[];
    repo: string;
    tracker: "github" | "gitlab";
    error: string | null;
    complete: boolean;
}>;
export type TrackerMergeSource = z.infer<typeof mergeSource>;
/** One entry per configured source, including verified rows from partial reads (2.211.0). */
export declare const trackerMergesResult: z.ZodEffects<z.ZodEffects<z.ZodObject<{
    from: z.ZodString;
    until: z.ZodString;
} & {
    sources: z.ZodArray<z.ZodEffects<z.ZodObject<Pick<{
        tracker: z.ZodEnum<["github", "gitlab"]>;
        host: z.ZodString;
        repo: z.ZodString;
        /**
         * Short spellings — `gh#41`, `gl#12`, `!7` — resolve to the default source of
         * their tracker. A project has at most one default per tracker.
         */
        default: z.ZodDefault<z.ZodBoolean>;
        /** Whether its recent issues and changes are listed, beyond the refs somebody named. */
        listed: z.ZodDefault<z.ZodBoolean>;
        /** When this source was last read successfully. Null if it never has been. */
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        /**
         * Why the last read of this source failed, in a sentence a person can act
         * on, or null. A failure never blanks the rows the source last gave: they
         * stay, with their own `readAt`, and this says why they are not newer.
         */
        error: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        refreshing: z.ZodDefault<z.ZodBoolean>;
    }, "host" | "repo" | "tracker"> & {
        complete: z.ZodBoolean;
        error: z.ZodNullable<z.ZodString>;
        rows: z.ZodArray<MergeRowSchema, "many">;
    }, "strip", z.ZodTypeAny, {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            labels: string[];
            assignees: string[];
            links: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: "merged" | "closed" | "open" | undefined;
                draft?: boolean | undefined;
            }[];
            createdAt?: string | null | undefined;
            detail?: {
                files: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[];
                body: string;
                bodyClipped: boolean;
                filesClipped: boolean;
                readAt: string;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: {
                    title: string;
                    url?: string | undefined;
                    dueOn?: string | undefined;
                } | undefined;
                comments?: {
                    at: string;
                    id: string;
                    kind: "review" | "comment" | "line";
                    body: string;
                    bodyClipped: boolean;
                    path?: string | undefined;
                    name?: string | undefined;
                    url?: string | undefined;
                    login?: string | undefined;
                    editedAt?: string | undefined;
                    verdict?: "changes" | "approved" | "commented" | undefined;
                    bot?: boolean | undefined;
                }[] | undefined;
                commentCount?: number | undefined;
                checks?: {
                    name: string;
                    state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                    at?: string | undefined;
                    url?: string | undefined;
                    stage?: string | undefined;
                }[] | undefined;
                approvals?: {
                    required: number;
                    given: number;
                } | undefined;
                checksClipped?: boolean | undefined;
                commits?: {
                    title: string;
                    sha: string;
                    at?: string | undefined;
                    author?: string | undefined;
                }[] | undefined;
                commitsClipped?: boolean | undefined;
                commitCount?: number | undefined;
                fork?: {
                    branch: string;
                    repo: string;
                } | undefined;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: string | undefined;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            contributes?: string[] | undefined;
            contributedBy?: string[] | undefined;
            baseSha?: string | undefined;
            conflicts?: boolean | undefined;
            needsRebase?: boolean | undefined;
            pipelineId?: string | undefined;
            pipelineSha?: string | undefined;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: string | undefined;
            pipelineAt?: string | undefined;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: string | undefined;
                reviewedSha?: string | undefined;
                activeAt?: string | undefined;
                lastReplyAt?: string | undefined;
                historyComplete?: boolean | undefined;
                openThreads?: number | undefined;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                above: string[];
                below?: string | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: string | undefined;
                line?: number | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
                commits?: number | undefined;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }, {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            createdAt?: string | null | undefined;
            detail?: {
                readAt: string;
                files?: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[] | undefined;
                body?: string | undefined;
                bodyClipped?: boolean | undefined;
                filesClipped?: boolean | undefined;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: unknown;
                comments?: unknown;
                commentCount?: unknown;
                checks?: unknown;
                approvals?: unknown;
                checksClipped?: unknown;
                commits?: unknown;
                commitsClipped?: unknown;
                commitCount?: unknown;
                fork?: unknown;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: unknown;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            labels?: string[] | undefined;
            assignees?: string[] | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            links?: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: unknown;
                draft?: unknown;
            }[] | undefined;
            contributes?: unknown;
            contributedBy?: unknown;
            baseSha?: unknown;
            conflicts?: unknown;
            needsRebase?: unknown;
            pipelineId?: unknown;
            pipelineSha?: unknown;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: unknown;
            pipelineAt?: unknown;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: unknown;
                reviewedSha?: unknown;
                activeAt?: unknown;
                lastReplyAt?: unknown;
                historyComplete?: unknown;
                openThreads?: unknown;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                below?: string | undefined;
                above?: string[] | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: unknown;
                line?: unknown;
                verdict?: unknown;
                bot?: unknown;
                commits?: unknown;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }>, {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            labels: string[];
            assignees: string[];
            links: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: "merged" | "closed" | "open" | undefined;
                draft?: boolean | undefined;
            }[];
            createdAt?: string | null | undefined;
            detail?: {
                files: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[];
                body: string;
                bodyClipped: boolean;
                filesClipped: boolean;
                readAt: string;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: {
                    title: string;
                    url?: string | undefined;
                    dueOn?: string | undefined;
                } | undefined;
                comments?: {
                    at: string;
                    id: string;
                    kind: "review" | "comment" | "line";
                    body: string;
                    bodyClipped: boolean;
                    path?: string | undefined;
                    name?: string | undefined;
                    url?: string | undefined;
                    login?: string | undefined;
                    editedAt?: string | undefined;
                    verdict?: "changes" | "approved" | "commented" | undefined;
                    bot?: boolean | undefined;
                }[] | undefined;
                commentCount?: number | undefined;
                checks?: {
                    name: string;
                    state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                    at?: string | undefined;
                    url?: string | undefined;
                    stage?: string | undefined;
                }[] | undefined;
                approvals?: {
                    required: number;
                    given: number;
                } | undefined;
                checksClipped?: boolean | undefined;
                commits?: {
                    title: string;
                    sha: string;
                    at?: string | undefined;
                    author?: string | undefined;
                }[] | undefined;
                commitsClipped?: boolean | undefined;
                commitCount?: number | undefined;
                fork?: {
                    branch: string;
                    repo: string;
                } | undefined;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: string | undefined;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            contributes?: string[] | undefined;
            contributedBy?: string[] | undefined;
            baseSha?: string | undefined;
            conflicts?: boolean | undefined;
            needsRebase?: boolean | undefined;
            pipelineId?: string | undefined;
            pipelineSha?: string | undefined;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: string | undefined;
            pipelineAt?: string | undefined;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: string | undefined;
                reviewedSha?: string | undefined;
                activeAt?: string | undefined;
                lastReplyAt?: string | undefined;
                historyComplete?: boolean | undefined;
                openThreads?: number | undefined;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                above: string[];
                below?: string | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: string | undefined;
                line?: number | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
                commits?: number | undefined;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }, {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            createdAt?: string | null | undefined;
            detail?: {
                readAt: string;
                files?: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[] | undefined;
                body?: string | undefined;
                bodyClipped?: boolean | undefined;
                filesClipped?: boolean | undefined;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: unknown;
                comments?: unknown;
                commentCount?: unknown;
                checks?: unknown;
                approvals?: unknown;
                checksClipped?: unknown;
                commits?: unknown;
                commitsClipped?: unknown;
                commitCount?: unknown;
                fork?: unknown;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: unknown;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            labels?: string[] | undefined;
            assignees?: string[] | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            links?: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: unknown;
                draft?: unknown;
            }[] | undefined;
            contributes?: unknown;
            contributedBy?: unknown;
            baseSha?: unknown;
            conflicts?: unknown;
            needsRebase?: unknown;
            pipelineId?: unknown;
            pipelineSha?: unknown;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: unknown;
            pipelineAt?: unknown;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: unknown;
                reviewedSha?: unknown;
                activeAt?: unknown;
                lastReplyAt?: unknown;
                historyComplete?: unknown;
                openThreads?: unknown;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                below?: string | undefined;
                above?: string[] | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: unknown;
                line?: unknown;
                verdict?: unknown;
                bot?: unknown;
                commits?: unknown;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    until: string;
    from: string;
    sources: {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            labels: string[];
            assignees: string[];
            links: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: "merged" | "closed" | "open" | undefined;
                draft?: boolean | undefined;
            }[];
            createdAt?: string | null | undefined;
            detail?: {
                files: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[];
                body: string;
                bodyClipped: boolean;
                filesClipped: boolean;
                readAt: string;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: {
                    title: string;
                    url?: string | undefined;
                    dueOn?: string | undefined;
                } | undefined;
                comments?: {
                    at: string;
                    id: string;
                    kind: "review" | "comment" | "line";
                    body: string;
                    bodyClipped: boolean;
                    path?: string | undefined;
                    name?: string | undefined;
                    url?: string | undefined;
                    login?: string | undefined;
                    editedAt?: string | undefined;
                    verdict?: "changes" | "approved" | "commented" | undefined;
                    bot?: boolean | undefined;
                }[] | undefined;
                commentCount?: number | undefined;
                checks?: {
                    name: string;
                    state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                    at?: string | undefined;
                    url?: string | undefined;
                    stage?: string | undefined;
                }[] | undefined;
                approvals?: {
                    required: number;
                    given: number;
                } | undefined;
                checksClipped?: boolean | undefined;
                commits?: {
                    title: string;
                    sha: string;
                    at?: string | undefined;
                    author?: string | undefined;
                }[] | undefined;
                commitsClipped?: boolean | undefined;
                commitCount?: number | undefined;
                fork?: {
                    branch: string;
                    repo: string;
                } | undefined;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: string | undefined;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            contributes?: string[] | undefined;
            contributedBy?: string[] | undefined;
            baseSha?: string | undefined;
            conflicts?: boolean | undefined;
            needsRebase?: boolean | undefined;
            pipelineId?: string | undefined;
            pipelineSha?: string | undefined;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: string | undefined;
            pipelineAt?: string | undefined;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: string | undefined;
                reviewedSha?: string | undefined;
                activeAt?: string | undefined;
                lastReplyAt?: string | undefined;
                historyComplete?: boolean | undefined;
                openThreads?: number | undefined;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                above: string[];
                below?: string | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: string | undefined;
                line?: number | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
                commits?: number | undefined;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }[];
}, {
    until: string;
    from: string;
    sources: {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            createdAt?: string | null | undefined;
            detail?: {
                readAt: string;
                files?: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[] | undefined;
                body?: string | undefined;
                bodyClipped?: boolean | undefined;
                filesClipped?: boolean | undefined;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: unknown;
                comments?: unknown;
                commentCount?: unknown;
                checks?: unknown;
                approvals?: unknown;
                checksClipped?: unknown;
                commits?: unknown;
                commitsClipped?: unknown;
                commitCount?: unknown;
                fork?: unknown;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: unknown;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            labels?: string[] | undefined;
            assignees?: string[] | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            links?: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: unknown;
                draft?: unknown;
            }[] | undefined;
            contributes?: unknown;
            contributedBy?: unknown;
            baseSha?: unknown;
            conflicts?: unknown;
            needsRebase?: unknown;
            pipelineId?: unknown;
            pipelineSha?: unknown;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: unknown;
            pipelineAt?: unknown;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: unknown;
                reviewedSha?: unknown;
                activeAt?: unknown;
                lastReplyAt?: unknown;
                historyComplete?: unknown;
                openThreads?: unknown;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                below?: string | undefined;
                above?: string[] | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: unknown;
                line?: unknown;
                verdict?: unknown;
                bot?: unknown;
                commits?: unknown;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }[];
}>, {
    until: string;
    from: string;
    sources: {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            labels: string[];
            assignees: string[];
            links: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: "merged" | "closed" | "open" | undefined;
                draft?: boolean | undefined;
            }[];
            createdAt?: string | null | undefined;
            detail?: {
                files: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[];
                body: string;
                bodyClipped: boolean;
                filesClipped: boolean;
                readAt: string;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: {
                    title: string;
                    url?: string | undefined;
                    dueOn?: string | undefined;
                } | undefined;
                comments?: {
                    at: string;
                    id: string;
                    kind: "review" | "comment" | "line";
                    body: string;
                    bodyClipped: boolean;
                    path?: string | undefined;
                    name?: string | undefined;
                    url?: string | undefined;
                    login?: string | undefined;
                    editedAt?: string | undefined;
                    verdict?: "changes" | "approved" | "commented" | undefined;
                    bot?: boolean | undefined;
                }[] | undefined;
                commentCount?: number | undefined;
                checks?: {
                    name: string;
                    state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                    at?: string | undefined;
                    url?: string | undefined;
                    stage?: string | undefined;
                }[] | undefined;
                approvals?: {
                    required: number;
                    given: number;
                } | undefined;
                checksClipped?: boolean | undefined;
                commits?: {
                    title: string;
                    sha: string;
                    at?: string | undefined;
                    author?: string | undefined;
                }[] | undefined;
                commitsClipped?: boolean | undefined;
                commitCount?: number | undefined;
                fork?: {
                    branch: string;
                    repo: string;
                } | undefined;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: string | undefined;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            contributes?: string[] | undefined;
            contributedBy?: string[] | undefined;
            baseSha?: string | undefined;
            conflicts?: boolean | undefined;
            needsRebase?: boolean | undefined;
            pipelineId?: string | undefined;
            pipelineSha?: string | undefined;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: string | undefined;
            pipelineAt?: string | undefined;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: string | undefined;
                reviewedSha?: string | undefined;
                activeAt?: string | undefined;
                lastReplyAt?: string | undefined;
                historyComplete?: boolean | undefined;
                openThreads?: number | undefined;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                above: string[];
                below?: string | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: string | undefined;
                line?: number | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
                commits?: number | undefined;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }[];
}, {
    until: string;
    from: string;
    sources: {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            createdAt?: string | null | undefined;
            detail?: {
                readAt: string;
                files?: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[] | undefined;
                body?: string | undefined;
                bodyClipped?: boolean | undefined;
                filesClipped?: boolean | undefined;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: unknown;
                comments?: unknown;
                commentCount?: unknown;
                checks?: unknown;
                approvals?: unknown;
                checksClipped?: unknown;
                commits?: unknown;
                commitsClipped?: unknown;
                commitCount?: unknown;
                fork?: unknown;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: unknown;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            labels?: string[] | undefined;
            assignees?: string[] | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            links?: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: unknown;
                draft?: unknown;
            }[] | undefined;
            contributes?: unknown;
            contributedBy?: unknown;
            baseSha?: unknown;
            conflicts?: unknown;
            needsRebase?: unknown;
            pipelineId?: unknown;
            pipelineSha?: unknown;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: unknown;
            pipelineAt?: unknown;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: unknown;
                reviewedSha?: unknown;
                activeAt?: unknown;
                lastReplyAt?: unknown;
                historyComplete?: unknown;
                openThreads?: unknown;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                below?: string | undefined;
                above?: string[] | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: unknown;
                line?: unknown;
                verdict?: unknown;
                bot?: unknown;
                commits?: unknown;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }[];
}>, {
    until: string;
    from: string;
    sources: {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            labels: string[];
            assignees: string[];
            links: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: "merged" | "closed" | "open" | undefined;
                draft?: boolean | undefined;
            }[];
            createdAt?: string | null | undefined;
            detail?: {
                files: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[];
                body: string;
                bodyClipped: boolean;
                filesClipped: boolean;
                readAt: string;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: {
                    title: string;
                    url?: string | undefined;
                    dueOn?: string | undefined;
                } | undefined;
                comments?: {
                    at: string;
                    id: string;
                    kind: "review" | "comment" | "line";
                    body: string;
                    bodyClipped: boolean;
                    path?: string | undefined;
                    name?: string | undefined;
                    url?: string | undefined;
                    login?: string | undefined;
                    editedAt?: string | undefined;
                    verdict?: "changes" | "approved" | "commented" | undefined;
                    bot?: boolean | undefined;
                }[] | undefined;
                commentCount?: number | undefined;
                checks?: {
                    name: string;
                    state: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual";
                    at?: string | undefined;
                    url?: string | undefined;
                    stage?: string | undefined;
                }[] | undefined;
                approvals?: {
                    required: number;
                    given: number;
                } | undefined;
                checksClipped?: boolean | undefined;
                commits?: {
                    title: string;
                    sha: string;
                    at?: string | undefined;
                    author?: string | undefined;
                }[] | undefined;
                commitsClipped?: boolean | undefined;
                commitCount?: number | undefined;
                fork?: {
                    branch: string;
                    repo: string;
                } | undefined;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: string | undefined;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            contributes?: string[] | undefined;
            contributedBy?: string[] | undefined;
            baseSha?: string | undefined;
            conflicts?: boolean | undefined;
            needsRebase?: boolean | undefined;
            pipelineId?: string | undefined;
            pipelineSha?: string | undefined;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: string | undefined;
            pipelineAt?: string | undefined;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: string | undefined;
                reviewedSha?: string | undefined;
                activeAt?: string | undefined;
                lastReplyAt?: string | undefined;
                historyComplete?: boolean | undefined;
                openThreads?: number | undefined;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                above: string[];
                below?: string | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: string | undefined;
                line?: number | undefined;
                verdict?: "changes" | "approved" | "commented" | undefined;
                bot?: boolean | undefined;
                commits?: number | undefined;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }[];
}, {
    until: string;
    from: string;
    sources: {
        host: string;
        rows: {
            number: number;
            host: string;
            ref: string;
            title: string;
            kind: "issue" | "change";
            url: string;
            state: "merged" | "closed" | "open";
            repo: string;
            readAt: string;
            tracker: "github" | "gitlab";
            createdAt?: string | null | undefined;
            detail?: {
                readAt: string;
                files?: {
                    path: string;
                    additions?: number | undefined;
                    deletions?: number | undefined;
                }[] | undefined;
                body?: string | undefined;
                bodyClipped?: boolean | undefined;
                filesClipped?: boolean | undefined;
                headSha?: string | null | undefined;
                approvedBy?: string[] | undefined;
                milestone?: unknown;
                comments?: unknown;
                commentCount?: unknown;
                checks?: unknown;
                approvals?: unknown;
                checksClipped?: unknown;
                commits?: unknown;
                commitsClipped?: unknown;
                commitCount?: unknown;
                fork?: unknown;
            } | undefined;
            review?: "required" | "approved" | "changes-requested" | undefined;
            author?: string | null | undefined;
            column?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            } | undefined;
            updatedAt?: string | null | undefined;
            draft?: boolean | undefined;
            headSha?: unknown;
            stateReason?: string | null | undefined;
            closedByMerge?: boolean | undefined;
            labels?: string[] | undefined;
            assignees?: string[] | undefined;
            closedAt?: string | null | undefined;
            mergedAt?: string | null | undefined;
            links?: {
                ref: string;
                relation: "closes" | "closed-by";
                state?: unknown;
                draft?: unknown;
            }[] | undefined;
            contributes?: unknown;
            contributedBy?: unknown;
            baseSha?: unknown;
            conflicts?: unknown;
            needsRebase?: unknown;
            pipelineId?: unknown;
            pipelineSha?: unknown;
            pipeline?: "pending" | "failed" | "running" | "success" | "canceled" | "skipped" | "manual" | undefined;
            pipelineUrl?: unknown;
            pipelineAt?: unknown;
            columns?: {
                name: string;
                board: string;
                boardUrl?: string | undefined;
            }[] | undefined;
            reviewers?: {
                state: "changes" | "approved" | "commented" | "requested";
                login: string;
                name?: string | undefined;
                reviewedAt?: unknown;
                reviewedSha?: unknown;
                activeAt?: unknown;
                lastReplyAt?: unknown;
                historyComplete?: unknown;
                openThreads?: unknown;
            }[] | undefined;
            authorLogin?: string | null | undefined;
            assigneeLogins?: string[] | undefined;
            myRoles?: ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[] | undefined;
            discussions?: {
                resolved: number;
                unresolved: number;
            } | undefined;
            lastPushAt?: string | undefined;
            baseBranch?: string | undefined;
            headBranch?: string | undefined;
            stack?: {
                below?: string | undefined;
                above?: string[] | undefined;
            } | undefined;
            lastActivity?: {
                at: string;
                kind: "state" | "review" | "comment" | "commit";
                login: string;
                path?: unknown;
                line?: unknown;
                verdict?: unknown;
                bot?: unknown;
                commits?: unknown;
                mine?: boolean | undefined;
            } | undefined;
            people?: Record<string, {
                name?: string | undefined;
                avatarUrl?: string | undefined;
            }> | undefined;
            workItem?: "epic" | "task" | "incident" | "test_case" | "requirement" | "objective" | "key_result" | "ticket" | undefined;
            branches?: {
                name: string;
                url?: string | undefined;
            }[] | undefined;
        }[];
        repo: string;
        tracker: "github" | "gitlab";
        error: string | null;
        complete: boolean;
    }[];
}>;
export type TrackerMergesResult = z.infer<typeof trackerMergesResult>;
/** One board of the project, with its columns in board order. See `tracker.columns`. (2.6.0) */
export declare const trackerBoardSchema: z.ZodObject<{
    board: z.ZodString;
    boardUrl: z.ZodOptional<z.ZodString>;
    /** The columns, left to right as the board shows them. */
    columns: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    board: string;
    columns: string[];
    boardUrl?: string | undefined;
}, {
    board: string;
    boardUrl?: string | undefined;
    columns?: string[] | undefined;
}>;
export type TrackerBoard = z.infer<typeof trackerBoardSchema>;
/**
 * What `tracker.columns` answers: the boards of the project's sources and their columns, from the
 * host's reading. Empty when the project has no board or the host could not read them. (2.6.0)
 */
export declare const trackerColumnsResult: z.ZodObject<{
    boards: z.ZodDefault<z.ZodArray<z.ZodObject<{
        board: z.ZodString;
        boardUrl: z.ZodOptional<z.ZodString>;
        /** The columns, left to right as the board shows them. */
        columns: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        board: string;
        columns: string[];
        boardUrl?: string | undefined;
    }, {
        board: string;
        boardUrl?: string | undefined;
        columns?: string[] | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    boards: {
        board: string;
        columns: string[];
        boardUrl?: string | undefined;
    }[];
}, {
    boards?: {
        board: string;
        boardUrl?: string | undefined;
        columns?: string[] | undefined;
    }[] | undefined;
}>;
export type TrackerColumns = z.infer<typeof trackerColumnsResult>;
/** The image types `tracker.image` passes on; anything else is declined as `type`. SVG is never one: it can carry script. */
export declare const TRACKER_IMAGE_TYPES: readonly ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"];
export type TrackerImageType = (typeof TRACKER_IMAGE_TYPES)[number];
/**
 * Why `tracker.image` did not return an image (2.101.0). `host`: the address is not on the item's
 * tracker or one of its known upload hosts, so the host never fetched it. `type`: it is not an
 * image of a type in `TRACKER_IMAGE_TYPES`. `size`: more than `LIMITS.TRACKER_IMAGE_BYTES`.
 * `unreadable`: the tracker would not give it (no sign-in, gone, offline).
 */
export declare const TRACKER_IMAGE_REFUSALS: readonly ["host", "type", "size", "unreadable"];
export type TrackerImageRefusal = (typeof TRACKER_IMAGE_REFUSALS)[number];
/**
 * What `tracker.image` answers (2.101.0): the image's bytes as `base64` with its `mime`, fetched by
 * the host with the person's own sign-in, or `declined` with the reason. The page never sees a
 * credential and never loads an address itself; it turns `base64` into a `blob:` or `data:` address.
 */
export declare const trackerImageResult: z.ZodDiscriminatedUnion<"outcome", [z.ZodObject<{
    outcome: z.ZodLiteral<"image">;
    mime: z.ZodEnum<["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"]>;
    base64: z.ZodString;
}, "strip", z.ZodTypeAny, {
    outcome: "image";
    base64: string;
    mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp" | "image/avif";
}, {
    outcome: "image";
    base64: string;
    mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp" | "image/avif";
}>, z.ZodObject<{
    outcome: z.ZodLiteral<"declined">;
    why: z.ZodEnum<["host", "type", "size", "unreadable"]>;
}, "strip", z.ZodTypeAny, {
    why: "type" | "host" | "size" | "unreadable";
    outcome: "declined";
}, {
    why: "type" | "host" | "size" | "unreadable";
    outcome: "declined";
}>]>;
export type TrackerImage = z.infer<typeof trackerImageResult>;
/**
 * 2.191.0. The pictures a change's CI took, which a run keeps in archives (a GitHub Actions artifact): listed with
 * `tracker.shots`, one archive downloaded with `tracker.shotsOpen`, one picture handed over with `tracker.shot`. Each is
 * asked on the person's press and the host does nothing for them before it: no listing with a detail, no timer.
 * Design notes: docs/methods.md.
 */
/** The image types a host takes out of an archive, judged by their first bytes and never by a name. Never SVG. */
export declare const TRACKER_SHOT_TYPES: readonly ["image/png", "image/jpeg", "image/gif", "image/webp"];
export type TrackerShotType = (typeof TRACKER_SHOT_TYPES)[number];
/**
 * Why there are no pictures. `host`: the run is not one of that change's own checks, so nothing was asked of the
 * tracker. `size`: the archive is over what was agreed (`most`) or a limit. `unreadable`: the tracker would not give
 * it (no sign-in, gone, offline), or it is no archive. `expired`: the tracker no longer keeps it. `none`: it holds no
 * picture. `unsupported`: the host does not read this tracker's archives. A word from a newer host reads `unreadable`.
 */
export declare const TRACKER_SHOTS_REFUSALS: readonly ["host", "size", "unreadable", "expired", "none", "unsupported"];
export type TrackerShotsRefusal = (typeof TRACKER_SHOTS_REFUSALS)[number];
/** An archive as the tracker names it: the host's to spell, opaque to a module, and safe in an address. */
export declare const trackerArchiveId: z.ZodString;
/** One archive of a run: its name is text; `bytes` is its size as it would be sent, to say before anything is downloaded. */
export declare const trackerShotArchiveSchema: z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    bytes: z.ZodNumber;
    /** The host has it already: opening it downloads nothing. */
    held: z.ZodDefault<z.ZodBoolean>;
    /** When the tracker drops it, when it said. */
    expiresAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    id: string;
    held: boolean;
    bytes: number;
    expiresAt?: string | undefined;
}, {
    name: string;
    id: string;
    bytes: number;
    held?: boolean | undefined;
    expiresAt?: unknown;
}>;
export type TrackerShotArchive = z.infer<typeof trackerShotArchiveSchema>;
/** What `tracker.shots` answers (2.191.0): a run's archives, pictures or not, for the tracker does not say which hold any. */
export declare const trackerShotsResult: z.ZodDiscriminatedUnion<"outcome", [z.ZodObject<{
    outcome: z.ZodLiteral<"listed">;
    archives: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
        bytes: z.ZodNumber;
        /** The host has it already: opening it downloads nothing. */
        held: z.ZodDefault<z.ZodBoolean>;
        /** When the tracker drops it, when it said. */
        expiresAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
        held: boolean;
        bytes: number;
        expiresAt?: string | undefined;
    }, {
        name: string;
        id: string;
        bytes: number;
        held?: boolean | undefined;
        expiresAt?: unknown;
    }>, "many">;
    /** The run has more archives than these. */
    clipped: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    outcome: "listed";
    archives: {
        name: string;
        id: string;
        held: boolean;
        bytes: number;
        expiresAt?: string | undefined;
    }[];
    clipped: boolean;
}, {
    outcome: "listed";
    archives: {
        name: string;
        id: string;
        bytes: number;
        held?: boolean | undefined;
        expiresAt?: unknown;
    }[];
    clipped?: boolean | undefined;
}>, z.ZodObject<{
    outcome: z.ZodLiteral<"declined">;
    why: z.ZodCatch<z.ZodEnum<["host", "size", "unreadable", "expired", "none", "unsupported"]>>;
}, "strip", z.ZodTypeAny, {
    why: "host" | "none" | "expired" | "size" | "unreadable" | "unsupported";
    outcome: "declined";
}, {
    outcome: "declined";
    why?: unknown;
}>]>;
export type TrackerShots = z.infer<typeof trackerShotsResult>;
/**
 * One picture of an opened archive: `n` is what `tracker.shot` is asked with. `label` is the last part of the name it
 * had in the archive, as text for a person (`idle-dark-280.png`): never a path, and nothing is found by it.
 */
export declare const trackerShotSchema: z.ZodObject<{
    n: z.ZodNumber;
    label: z.ZodString;
    mime: z.ZodEnum<["image/png", "image/jpeg", "image/gif", "image/webp"]>;
    bytes: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    label: string;
    mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
    bytes: number;
    n: number;
}, {
    label: string;
    mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
    bytes: number;
    n: number;
}>;
export type TrackerShot = z.infer<typeof trackerShotSchema>;
/** What `tracker.shotsOpen` answers (2.191.0): the archive's pictures, in the archive's order, without their bytes. */
export declare const trackerShotsOpenResult: z.ZodDiscriminatedUnion<"outcome", [z.ZodObject<{
    outcome: z.ZodLiteral<"opened">;
    pictures: z.ZodArray<z.ZodObject<{
        n: z.ZodNumber;
        label: z.ZodString;
        mime: z.ZodEnum<["image/png", "image/jpeg", "image/gif", "image/webp"]>;
        bytes: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        label: string;
        mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
        bytes: number;
        n: number;
    }, {
        label: string;
        mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
        bytes: number;
        n: number;
    }>, "many">;
    /** The archive holds more than was taken out of it: past a limit, or a picture too large to show. */
    clipped: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    outcome: "opened";
    clipped: boolean;
    pictures: {
        label: string;
        mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
        bytes: number;
        n: number;
    }[];
}, {
    outcome: "opened";
    pictures: {
        label: string;
        mime: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
        bytes: number;
        n: number;
    }[];
    clipped?: boolean | undefined;
}>, z.ZodObject<{
    outcome: z.ZodLiteral<"declined">;
    why: z.ZodCatch<z.ZodEnum<["host", "size", "unreadable", "expired", "none", "unsupported"]>>;
}, "strip", z.ZodTypeAny, {
    why: "host" | "none" | "expired" | "size" | "unreadable" | "unsupported";
    outcome: "declined";
}, {
    outcome: "declined";
    why?: unknown;
}>]>;
export type TrackerShotsOpen = z.infer<typeof trackerShotsOpenResult>;
/** How long to wait for a `tracker.shotsOpen` to answer: it downloads an archive. Pass it as `within`. (2.191.0) */
export declare const TRACKER_SHOTS_WITHIN_MS = 120000;
/** How long to wait for a `tracker.refresh` to answer. A read of a few hundred refs over two trackers. */
export declare const TRACKER_REFRESH_WITHIN_MS = 90000;
/**
 * The half that travels in the context: when the reading was last read (`at`), whether one is in flight, and
 * (2.185.0) when its content last changed (`changedAt`). The reading itself is not in the context; a module that
 * declared `reacts: ['tracker']` re-asks `tracker.get` when `trackerChangedAt` moves. `{ at: null, refreshing: false }`:
 * nothing read, nothing being read.
 */
export declare const trackerSignalSchema: z.ZodObject<{
    at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    refreshing: z.ZodDefault<z.ZodBoolean>;
    /**
     * 2.185.0. When what the reading holds last changed: its rows, sources and the rest, apart from the times a read
     * moves. A scheduled read that found everything as it was moves `at` and leaves this where it was, so a module
     * asks again only for a real change. Absent from an older host: `trackerChangedAt` falls back to `at`.
     */
    changedAt: z.ZodCatch<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
}, "strip", z.ZodTypeAny, {
    at: string | null;
    refreshing: boolean;
    changedAt?: string | null | undefined;
}, {
    at?: string | null | undefined;
    refreshing?: boolean | undefined;
    changedAt?: unknown;
}>;
export type TrackerSignal = z.infer<typeof trackerSignalSchema>;
/**
 * 2.185.0. When to ask `tracker.get` again: the signal's `changedAt` where the host says it, else `at` (an older host,
 * which moved `at` on every read). Null when nothing was ever read.
 */
export declare function trackerChangedAt(signal: {
    at?: string | null;
    changedAt?: string | null;
} | null | undefined): string | null;
/** What a ref spelling names, before anything is read. */
export interface TrackerRefName {
    tracker: Tracker;
    /** The repository it names, or null for a short spelling that means the project's default. */
    repo: string | null;
    /** `change` for `!12`, `issue` for GitLab's `#12`, null where the spelling does not say (`gh#12` is either). */
    kind: 'issue' | 'change' | null;
    number: number;
}
/**
 * Read a ref spelling, or null for one this protocol does not know (a host answers it `no-tracker`). `gh#41`,
 * `gh:owner/repo#41`: GitHub issue or pull request, kind null. `gl#12`/`#12`: GitLab issue; `gl!7`/`!7`: merge
 * request; `gl:group/project#12`, `gl:group/project!7`. Short forms mean the default repository.
 */
export declare function readTrackerRef(spelling: string): TrackerRefName | null;
/**
 * The one spelling a host uses for a ref it found rather than was asked about. Short when the repository is its
 * tracker's default (`gh#41`, `#12`, `!7`), qualified otherwise (`gh:owner/repo#41`, `gl:group/project#12`). A
 * qualified spelling longer than `LIMITS.REF` is left out by the host, never clipped.
 */
export declare function spellTrackerRef(name: {
    tracker: Tracker;
    repo: string;
    kind: 'issue' | 'change';
    number: number;
    isDefault: boolean;
}): string;
export {};
