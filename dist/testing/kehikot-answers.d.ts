import { type ServicesCallResult } from '../service-calls.js';
import { FakeFrame } from './kehikot-frame.js';
import { FakeMessages, type FakeModule } from './kehikot-messages.js';
import { FakeNeighbours } from './kehikot-neighbours.js';
/**
 * 2.204.0, split out of `kehikot.ts`. How the stand-in Kehikot (`fakeKehikot`) answers a question, from a module's page
 * (`request`, in-process) or its server (`serverAnswer`, the body posted to `SERVER_ASK_PATH`), and what it refuses:
 * held as Kehikot holds a module, in the host's order. `spaces.create` is a page's only, as in the host: a server's is
 * not a question its server takes. Node-only.
 */
export interface FakeKehikotOptions {
    /** The project's absolute folder. */
    project: string;
    /** Its name as the person reads it; default the folder's last segment. */
    projectName?: string;
    /** Its permanent id (`PROJECT_ID`); default `project-0001`. */
    projectId?: string;
    /** The modules it knows, held to their manifests. The first is the page `request` is from, unless `page` says. */
    modules: readonly FakeModule[];
    page?: string;
}
/** One question the stand-in was asked: from a module's page or its server. */
export interface FakeAsked {
    from: 'page' | 'server';
    module: string;
    method: string;
    params: Record<string, unknown>;
}
/** The host's rule (`hold`): the capability `METHODS` files a method under, when the module's manifest does not ask for it. */
export declare function fakeHold(method: string, uses: readonly string[]): string | null;
export declare class FakeAnswers extends FakeMessages {
    /** The module whose page `request` is. */
    page: string;
    /** Whether the person pressed in the page just before a page's edit: a fresh press. */
    pressed: boolean;
    /** The tracker rows each space holds, by its path joined with `/` (`tracker.get` with `space`). */
    readonly held: Map<string, {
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
    }[]>;
    /** Whether an agent module is on the kehikko to start work with (`agent.tasks`, through `services.call`). */
    agent: boolean;
    /** How a call of another module's service is answered; default: a start is asked, anything else answered stopped. */
    service: (call: {
        op: string;
        body: Record<string, unknown>;
    }) => ServicesCallResult;
    /** Every question, page and server alike, in order. */
    readonly asked: FakeAsked[];
    /** What `services.call` was asked to do, in order. */
    readonly calls: {
        op: string;
        body: Record<string, unknown>;
    }[];
    /** Where the canvas was sent (`view.goto`), in order. */
    readonly went: string[][];
    /** The next questions left unanswered, as a busy host leaves them: a page's is refused `silent`, a server's connection dropped. */
    silent: number;
    /** Every passage a page pointed at (`passage.set`), in order; `null` clears it. */
    readonly pointed: unknown[];
    /** Every selection a page set (`selection.set`), in order. */
    readonly selected: string[][];
    /** The frame a page connects to through the protocol's client (`connect(id, events, { source: frame.source })`). */
    readonly frame: FakeFrame;
    /** Other modules' servers, served and registered for a scenario (`vouchCaller`, `readNeighbour`). */
    readonly neighbours: FakeNeighbours;
    constructor(options: FakeKehikotOptions);
    /** What the page's `request` does: the answer, or a refusal thrown as the page's client throws one. */
    readonly request: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
    private pageAnswer;
    /** `passage.set` and `selection.set`, as the canvas holds them: checked by the method's params, relayed into the frame's context. */
    private relay;
    private said;
    private answer;
    /** One question at `SERVER_ASK_PATH`, judged in the host's order: the method, the shape, the module, its pass, its grant, the project. Null: no answer (silent). */
    protected serverAnswer(raw: unknown): Promise<{
        status: number;
        body: unknown;
    } | null>;
    private serverMethod;
    /** Whether `module` minted `pass`: asked of it at its origin (`SERVER_PASS_PATH`), or, served in this process, of this process. */
    private vouched;
}
