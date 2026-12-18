import { type ServicesCallResult } from '../service-calls.js';
import { FakeFrame } from './kehikot-frame.js';
import { FakeHeld } from './kehikot-held.js';
import { FakeNeighbours } from './kehikot-neighbours.js';
/**
 * 2.202.0. A stand-in Kehikot for a module's end-to-end scenarios (`fakeKehikot`): the host's answers to what a module
 * asks of it — the spaces (`spaces.tree`, `links`, `states`, `link`, `sections`, `describe`, `runs`, `unqueue`,
 * `kehikot-spaces.ts`), `tracker.get`, `view.goto`, `services.call`, a module's notices to a session
 * (`messages.notify`, `messages.withdraw`) and a held app restart (`restart.release`) — and the routes a module's
 * server reads (`/host/place`, `/host/project-named`, `/host/is-project`, `/host/server-pass`).
 *
 * The page asks it in-process (`request`, as `Host['request']` does, throwing `HostRefused`); a module's server asks it
 * over HTTP on 127.0.0.1 (`listen`, then `install` or `env`), with `askHost` as it asks Kehikot. It is held as Kehikot
 * holds a module: an unknown module is refused, a pass the module did not mint is refused, and a method whose
 * capability its manifest's `declares.uses` does not list is not answered (`METHODS`, the host's `hold`). A
 * scenario sets the state (the tree, links, states, runs, places, tracker rows) and reads what was asked
 * (`asked`, `went`, `calls`, `notices`, `released`). Node-only.
 *
 * 2.203.0. Also, from `FakeHeld` (`kehikot-held.ts`): `checkouts.list`, `services.find`, `projects.pick`, `record.add`,
 * `record.read`, `messages.tell`, a place carrying its step, more than one project folder and a moved one
 * (`/host/is-project` says `movedTo`), and `writeTree`. A page's `passage.set` and `selection.set` (`pointed`,
 * `selected`) change the context `frame` tells a page connected through the protocol's client (`kehikot-frame.ts`);
 * `neighbours` serves other modules' servers for a `vouchCaller` (`kehikot-neighbours.ts`).
 */
/** A module the stand-in knows: its id and what its manifest declares; a served manifest is one. `origin`: where it serves, when it does. */
export interface FakeModule {
    id: string;
    name?: string;
    declares?: {
        uses?: readonly string[];
    } | null;
    services?: Record<string, unknown> | null;
    origin?: string | null;
}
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
/** A module's notice to a session (`messages.notify`): `handed` once the session was handed it, `withdrawn` once taken back. */
export interface FakeNotice {
    id: number;
    module: string;
    token: string;
    body: string;
    kind: 'note' | 'report' | null;
    key: string | null;
    handed: boolean;
    withdrawn: boolean;
}
/** The host's rule (`hold`): the capability `METHODS` files a method under, when the module's manifest does not ask for it. */
export declare function fakeHold(method: string, uses: readonly string[]): string | null;
export declare class FakeKehikot extends FakeHeld {
    readonly modules: Map<string, FakeModule>;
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
                kind: "comment" | "review" | "line";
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
                state: "failed" | "running" | "pending" | "success" | "canceled" | "skipped" | "manual";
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
        author?: string | null | undefined;
        column?: {
            name: string;
            board: string;
            boardUrl?: string | undefined;
        } | undefined;
        updatedAt?: string | null | undefined;
        draft?: boolean | undefined;
        review?: "required" | "approved" | "changes-requested" | undefined;
        stateReason?: string | null | undefined;
        closedByMerge?: boolean | undefined;
        closedAt?: string | null | undefined;
        mergedAt?: string | null | undefined;
        contributes?: string[] | undefined;
        contributedBy?: string[] | undefined;
        pipeline?: "failed" | "running" | "pending" | "success" | "canceled" | "skipped" | "manual" | undefined;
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
            activeAt?: string | undefined;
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
            kind: "state" | "comment" | "review" | "commit";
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
    /** Every module's notice to a session, in order. */
    readonly notices: FakeNotice[];
    /** The restart a work queue holds now (`holdRestart`), and every release it was sent. */
    restart: {
        token: string;
        module: string;
        reason: 'app-update' | 'app-restart';
        label: string;
    } | null;
    readonly released: {
        token: string;
        go: boolean;
        outcome: string;
    }[];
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
    private readonly passes;
    private server;
    private origin;
    constructor(options: FakeKehikotOptions);
    /** The session behind `token` is handed what it was sent (it came to its prompt): its notices can no longer be taken back. */
    hand(token: string): FakeNotice[];
    /** The notices the session behind `token` has, or will be handed: those not taken back. */
    toldTo(token: string): FakeNotice[];
    /** A pass this host vouches for once (`HOST_PASS_PATH`), as Kehikot mints one for each call it makes of a module. */
    mintPass(): string;
    /**
     * Kehikot asks the work queue to hold an app restart behind its runs (`work.queue`'s `hold`, as the host's "Restart to
     * update" does): the first module by id whose served manifest says it holds, at its `origin`. Held, it waits for
     * `restart.release`; `restart` says what is held.
     */
    holdRestart(why?: {
        reason?: 'app-update' | 'app-restart';
        label?: string;
    }): Promise<{
        held: boolean;
        ahead: number;
        why: string;
    }>;
    /** What the page's `request` does: the answer, or a refusal thrown as the page's client throws one. */
    readonly request: (method: string, params?: Record<string, unknown>) => Promise<unknown>;
    private pageAnswer;
    /** `passage.set` and `selection.set`, as the canvas holds them: checked by the method's params, relayed into the frame's context. */
    private relay;
    private said;
    private answer;
    /** One question at `SERVER_ASK_PATH`, judged in the host's order: the method, the shape, the module, its pass, its grant, the project. Null: no answer (silent). */
    private serverAnswer;
    private serverMethod;
    /** Whether `module` minted `pass`: asked of it at its origin (`SERVER_PASS_PATH`), or, served in this process, of this process. */
    private vouched;
    /** `messages.notify`: to the one session the token names, once per key. */
    private notify;
    /** `messages.withdraw`: the module's own notices to that session, only while it was not handed them. */
    private withdraw;
    /** `restart.release`: only the module holding the restart, with its token. */
    private release;
    /** The routes a module's server reads, GET: a token's place, a project by name or folder, a pass this host minted. */
    private hostRoute;
    private route;
    /** Listen on 127.0.0.1, on any free port; answers its origin. Once: a second call answers the same. */
    listen(): Promise<string>;
    /** The environment that makes a module's server ask this host and no other (`KEHIKOT_HOST`, `KEHIKOT_ORIGINS`, `KEHIKOT_ORIGIN`). */
    env(): Promise<Record<string, string>>;
    /** Put `env()` in this process's environment; answers what puts back what was there. */
    install(): Promise<() => void>;
    close(): Promise<void>;
}
/** A stand-in Kehikot for one scenario (see `FakeKehikot`). */
export declare function fakeKehikot(options: FakeKehikotOptions): FakeKehikot;
