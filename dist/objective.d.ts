import { z } from './zod.js';
/** 2.213.0. Only a fresh press in the holder's page. The host supplies the place and authority. */
export declare const objectiveControlParams: z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
    action: z.ZodLiteral<"start">;
    overrides: z.ZodOptional<z.ZodObject<{
        mr: z.ZodOptional<z.ZodString>;
        pr: z.ZodOptional<z.ZodString>;
    }, "strict", z.ZodTypeAny, {
        mr?: string | undefined;
        pr?: string | undefined;
    }, {
        mr?: string | undefined;
        pr?: string | undefined;
    }>>;
}, "strict", z.ZodTypeAny, {
    action: "start";
    overrides?: {
        mr?: string | undefined;
        pr?: string | undefined;
    } | undefined;
}, {
    action: "start";
    overrides?: {
        mr?: string | undefined;
        pr?: string | undefined;
    } | undefined;
}>, z.ZodObject<{
    action: z.ZodEnum<["pause", "resume", "stop"]>;
}, "strict", z.ZodTypeAny, {
    action: "resume" | "stop" | "pause";
}, {
    action: "resume" | "stop" | "pause";
}>]>;
export type ObjectiveControlParams = z.infer<typeof objectiveControlParams>;
/** The host's last check of the person's open changes in this space and its descendants. */
export declare const objectiveStatus: z.ZodObject<{
    state: z.ZodEnum<["off", "active", "paused"]>;
    checkedAt: z.ZodOptional<z.ZodString>;
    items: z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        state: z.ZodEnum<["met", "unmet", "unknown", "human", "blocked", "working"]>;
        reason: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        state: "unknown" | "working" | "blocked" | "met" | "unmet" | "human";
        reason: string;
    }, {
        ref: string;
        state: "unknown" | "working" | "blocked" | "met" | "unmet" | "human";
        reason: string;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    state: "off" | "active" | "paused";
    items: {
        ref: string;
        state: "unknown" | "working" | "blocked" | "met" | "unmet" | "human";
        reason: string;
    }[];
    checkedAt?: string | undefined;
}, {
    state: "off" | "active" | "paused";
    items: {
        ref: string;
        state: "unknown" | "working" | "blocked" | "met" | "unmet" | "human";
        reason: string;
    }[];
    checkedAt?: string | undefined;
}>;
export type ObjectiveStatus = z.infer<typeof objectiveStatus>;
/** Read-only POST to checklist.holder forRef.evaluate. Absent override uses the project choice. */
export declare const checklistEvaluateParams: z.ZodObject<{
    project: z.ZodString;
    kehikko: z.ZodString;
    row: z.ZodObject<{
        ref: z.ZodString;
        tracker: z.ZodEnum<["github", "gitlab"]>;
        host: z.ZodString;
        repo: z.ZodString;
        number: z.ZodNumber;
        kind: z.ZodEnum<["issue", "change"]>;
        state: z.ZodEnum<["open", "closed", "merged"]>;
        title: z.ZodString;
        url: z.ZodString;
        stateReason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        closedByMerge: z.ZodOptional<z.ZodBoolean>;
        draft: z.ZodOptional<z.ZodBoolean>;
        labels: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        assignees: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        author: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        createdAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        updatedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        closedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        mergedAt: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        links: z.ZodDefault<z.ZodArray<z.ZodObject<{
            ref: z.ZodString;
            relation: z.ZodEnum<["closes", "closed-by"]>;
            state: z.ZodCatch<z.ZodOptional<z.ZodEnum<["open", "closed", "merged"]>>>;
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
        contributes: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
        contributedBy: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodString, "many">>>;
        headSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        baseSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        conflicts: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        needsRebase: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
        pipelineId: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        pipelineSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        pipeline: z.ZodOptional<z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>>;
        pipelineUrl: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        pipelineAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        review: z.ZodOptional<z.ZodEnum<["approved", "changes-requested", "required"]>>;
        column: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            board: z.ZodString;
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
        columns: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            board: z.ZodString;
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
        reviewers: z.ZodOptional<z.ZodArray<z.ZodObject<{
            login: z.ZodString;
            name: z.ZodOptional<z.ZodString>;
            state: z.ZodEnum<["requested", "approved", "changes", "commented"]>;
            reviewedAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            reviewedSha: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            activeAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            lastReplyAt: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            historyComplete: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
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
        authorLogin: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        assigneeLogins: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        myRoles: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEnum<["reviewer-asked", "reviewer-done", "author", "assignee"]>, "many">, ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[], ("author" | "reviewer-asked" | "reviewer-done" | "assignee")[]>>;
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
        lastPushAt: z.ZodOptional<z.ZodString>;
        baseBranch: z.ZodOptional<z.ZodString>;
        headBranch: z.ZodOptional<z.ZodString>;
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
        lastActivity: z.ZodOptional<z.ZodObject<{
            login: z.ZodString;
            at: z.ZodString;
            kind: z.ZodEnum<["comment", "review", "commit", "state"]>;
            mine: z.ZodOptional<z.ZodBoolean>;
            commits: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            path: z.ZodCatch<z.ZodOptional<z.ZodString>>;
            line: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            verdict: z.ZodCatch<z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>>;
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
        workItem: z.ZodOptional<z.ZodEnum<["task", "incident", "test_case", "requirement", "objective", "key_result", "epic", "ticket"]>>;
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
        readAt: z.ZodString;
        detail: z.ZodOptional<z.ZodObject<{
            body: z.ZodDefault<z.ZodString>;
            bodyClipped: z.ZodDefault<z.ZodBoolean>;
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
            filesClipped: z.ZodDefault<z.ZodBoolean>;
            headSha: z.ZodOptional<z.ZodNullable<z.ZodString>>;
            approvedBy: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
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
            comments: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                id: z.ZodString;
                kind: z.ZodDefault<z.ZodEnum<["comment", "review", "line"]>>;
                login: z.ZodOptional<z.ZodString>;
                name: z.ZodOptional<z.ZodString>;
                at: z.ZodString;
                editedAt: z.ZodOptional<z.ZodString>;
                body: z.ZodDefault<z.ZodString>;
                bodyClipped: z.ZodDefault<z.ZodBoolean>;
                url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                path: z.ZodOptional<z.ZodString>;
                verdict: z.ZodOptional<z.ZodEnum<["approved", "changes", "commented"]>>;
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
            commentCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
            checks: z.ZodCatch<z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                state: z.ZodEnum<["success", "failed", "running", "pending", "canceled", "skipped", "manual"]>;
                url: z.ZodCatch<z.ZodOptional<z.ZodString>>;
                at: z.ZodCatch<z.ZodOptional<z.ZodString>>;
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
            checksClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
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
            commitsClipped: z.ZodCatch<z.ZodOptional<z.ZodBoolean>>;
            commitCount: z.ZodCatch<z.ZodOptional<z.ZodNumber>>;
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
    override: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    kehikko: string;
    project: string;
    row: {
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
    };
    override?: string | undefined;
}, {
    kehikko: string;
    project: string;
    row: {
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
    };
    override?: string | undefined;
}>;
export type ChecklistEvaluateParams = z.infer<typeof checklistEvaluateParams>;
/** Null means no selected list. Neither missing evidence nor a human judgment is a repair request. */
export declare const checklistEvaluation: z.ZodObject<{
    checklist: z.ZodNullable<z.ZodString>;
    items: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        state: z.ZodEnum<["met", "unmet", "unknown", "human"]>;
        reason: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        state: "unknown" | "met" | "unmet" | "human";
        reason: string;
    }, {
        id: string;
        state: "unknown" | "met" | "unmet" | "human";
        reason: string;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    items: {
        id: string;
        state: "unknown" | "met" | "unmet" | "human";
        reason: string;
    }[];
    checklist: string | null;
}, {
    items: {
        id: string;
        state: "unknown" | "met" | "unmet" | "human";
        reason: string;
    }[];
    checklist: string | null;
}>;
export type ChecklistEvaluation = z.infer<typeof checklistEvaluation>;
