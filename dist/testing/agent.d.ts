import type { Landed, Opened } from '../messages.js';
/**
 * 2.96.0. The conformance check every agent module runs in its own test suite, with one file:
 *
 *     import { expectAgentConformance } from 'kehikot-module-protocol/testing'
 *     test('meets the agent-module conformance', async () => {
 *       await expectAgentConformance({ manifest: MANIFEST, door: answer, project, adopt, launched })
 *     })
 *
 * It stands up a host of its own on a loopback port (`fakeHost`) and points `KEHIKOT_ORIGINS` at it
 * for the run, then holds the module to what every agent module owes, whatever program it runs:
 *
 * 1. A module that messages (`agents:message` in `declares.uses`) provides `agent.delivery`, and its
 *    descriptor parses; the `deliver` route answers a knock with `agentDeliverResult`.
 * 2. Its door lists `send_message` and `read_messages` to a caller with NO place token, and every tool
 *    its manifest names: never a tool listed only for a launched conversation.
 * 3. A message tool called with no key answers in words why and what to do (`NOT_PLACED_HEAD`).
 * 4. A conversation it did not launch, placed the way a person places one (`adopt`), is given its key
 *    in words (`placeTokenLine`), the key is issued to the host for this module, and messaging works
 *    with it as `placeToken`.
 * 5. A made-up key, and the conversation's own id given as a key, are refused.
 * 6. With `launched`: a conversation it launched messages with the token on its door's URL, as before.
 * 7. (2.99.0) Its `tell_finished` takes `placeToken`, and an adopted conversation can tell with its key.
 * 8. (2.99.0) A module providing `agent.tasks` is given `tasks` (a check:agent failure otherwise):
 *    - `start` refuses a caller the host did not vouch for;
 *    - with a program that takes 20 s to boot, `start` ANSWERS within `AGENT_TASK_ANSWER_MS`, accepting
 *      (`started`, a session, `pending: true`);
 *    - with a program that fails, the failure reaches the host as `tasks.report` `failed`, with why;
 *    - with a program that boots, `tasks.report` `started` names the conversation.
 *    - (2.117.0) with `tasks.step`: a start that names a step is taken, one whose step cannot be read is taken
 *      as one that names none, and a report says no other step than the start did;
 *    - (2.117.0) with `tasks.folder`, which a module whose `takes` says `folder` is given and no other: the
 *      program runs in the folder, with git kept in it, and again when the conversation is resumed, for a
 *      worktree inside the project and for one beside it; a folder that is none
 *      (`taskFolder`) declines the start in words and one that is gone refuses the resume in words, and in
 *      neither does the program run anywhere at all.
 *    - (2.126.0) with `tasks.prepare`, which a module whose `takes` says `prepare` (and says `reads`) is given and no
 *      other: `prepare` that is not exactly `true` declines and runs nothing; an ordinary start's run is not held to
 *      reading and a start with `prepare: true` is, and so is its resume.
 * 9. (2.99.0) Every question its server asked the host is under a capability its manifest declares
 *    (`declares.uses`): a module calling a method it did not declare is not answered by a real host.
 * 10. (2.103.0) With `idle`: an idle module makes no `messages.read` ask on a clock. The module is brought
 *    to its normal running state with one own, idle session and no message, and the stand-in host is
 *    watched for `IDLE_WINDOW_MS` (longer than two of its looks), once the first looks have passed (an ask
 *    for each session when it is first listed is steady state, 2.103.1): the host is asked nothing more. The host knocks when a message arrives
 *    (`agent.delivery`), so nothing else needs asking. It was 12 asks a minute per session.
 *    (2.181.2) Only an ask about a session it had already asked about counts (`clockAsks`): a first look that
 *    lands in the window, as on a loaded machine, is steady state.
 *
 * The stand-in host is the only host the module can reach for the run: `KEHIKOT_HOST`,
 * `KEHIKOT_ORIGINS` and `KEHIKOT_ORIGIN` all name it, and are put back after. Node-only. It writes
 * nothing but what the module's own `adopt` and `start` write.
 */
/** One call on the module's doors, as the modules' `answer(method, path, query, body, ticket)` takes it. */
export type AgentDoor = (method: string, path: string, query: URLSearchParams, body: Record<string, unknown> | null) => Promise<{
    status: number;
    body: unknown;
    raw?: {
        bytes: string | Uint8Array;
    };
} | null>;
/** What the stand-in host saw and holds. */
export interface FakeHost {
    origin: string;
    /** Every token issued to it (`POST /host/place`), with the module and project it was issued in. */
    issued: Map<string, {
        module: string;
        project: string;
    }>;
    /** Every server question it was asked, in order. */
    asked: {
        module: string;
        method: string;
        params: Record<string, unknown>;
    }[];
    /** 2.99.0. A pass this host vouches for once (`HOST_PASS_PATH`), as a real host mints one for a service call. */
    mintPass(): string;
    close(): Promise<void>;
}
/** 2.99.0. How the stand-in for the module's program behaves on the next `start`. */
export interface StandInProgram {
    /** How long it takes from being run to having started the conversation, in ms. */
    bootMs: number;
    /** It fails after `bootMs` instead (says something and exits non-zero, as a program that cannot start does). */
    fails?: boolean;
}
/** 2.99.0. What the conformance needs of a module that provides `agent.tasks`. */
export interface AgentTasksConformance {
    /**
     * Call the module's `agent.tasks` start route as a request from the host reaches it: `body` as JSON
     * and these headers. The module's own route (its `Before`, its door) answers.
     */
    start(body: unknown, headers: Record<string, string>): Promise<{
        status: number;
        body: unknown;
    }>;
    /**
     * Put a stand-in for the module's program (its CLI) in place for the next start, behaving as said; the
     * returned function puts things back and ends whatever the stand-in left running.
     */
    program(behaviour: StandInProgram): Promise<() => Promise<void> | void>;
    /** 2.117.0. Hold it to a start that names a step (`agentTaskStartParams.step`). */
    step?: true;
    /** 2.117.0. For a module whose `takes` says `folder`: hold it to that. */
    folder?: AgentFolderConformance;
    /** 2.126.0. For a module whose `takes` says `prepare`: hold it to that. */
    prepare?: AgentPrepareConformance;
}
/**
 * 2.126.0. What the conformance needs of a module that holds a conversation to reading (`takes: ['prepare']`). The
 * stand-in program records how it was run; `held` reads those runs by the module's OWN measure of its program — the
 * flag, the mode, the sandbox, the allowed tools its program honours — and says, per run, whether it was held to
 * reading. That a program honours its own setting is the program's; that the module never forgets to set it, on a
 * start or a resume, is what is held here.
 */
export interface AgentPrepareConformance {
    /** Every run of the stand-in program so far, the oldest first: whether that run was held to reading. */
    held(): Promise<readonly boolean[]> | readonly boolean[];
    /** Run the program again for a conversation that is asleep, as the module does when the person opens it: or why it would not. */
    resume(conversation: string): Promise<{
        ok: true;
    } | {
        ok: false;
        why: string;
    }>;
}
/** 2.117.0. One run of the stand-in program. */
export interface AgentProgramRun {
    cwd: string;
    ceiling: string | null;
}
/** 2.117.0. What the conformance needs of a module that runs a task in the folder it is sent. */
export interface AgentFolderConformance {
    /**
     * A linked worktree of the test project's repository (`git worktree add`), by its real path, and what removes
     * it, leaving nothing there. Both layouts are held: `inside` the project folder, and `beside` it.
     */
    worktree(where: 'inside' | 'beside'): Promise<{
        folder: string;
        branch: string;
        remove(): Promise<void> | void;
    }>;
    /** Every run of the stand-in program so far, the oldest first: its working folder, and the `GIT_CEILING_DIRECTORIES` it saw. */
    ran(): Promise<readonly AgentProgramRun[]> | readonly AgentProgramRun[];
    /** Run the program again for a conversation that is asleep, as the module does when the person opens it: or why it would not. */
    resume(conversation: string): Promise<{
        ok: true;
    } | {
        ok: false;
        why: string;
    }>;
}
export interface AgentConformanceOptions {
    /** The module's manifest, as it exports it. */
    manifest: {
        id: string;
        declares?: {
            uses?: readonly string[];
        };
        services?: Record<string, unknown> | null;
        mcp?: unknown;
    };
    /** The module's doors (its `answer`), called in-process. */
    door: AgentDoor;
    /** A project folder the module's adopt flow accepts in this test. */
    project: string;
    /**
     * Place a conversation this module did NOT launch, the way a person does (its adopt command), with
     * the stand-in host running. Gives back what the conversation is told, word for word, and its id.
     */
    adopt(host: FakeHost): Promise<{
        said: string;
        conversation: string;
    }>;
    /** A conversation this module launched: the token on its doors' URLs, issued to `host` already. */
    launched?(host: FakeHost): Promise<{
        token: string;
    }>;
    /** 2.99.0. Required for a module that provides `agent.tasks`: how to start one, and its program's stand-in. */
    tasks?: AgentTasksConformance;
    /** 2.99.0. How long to wait for a `tasks.report` after a quick program, in ms (default 15 000). */
    reportWithinMs?: number;
    /**
     * 2.103.0. Bring the module to its normal running state with the stand-in host (`KEHIKOT_ORIGINS` names
     * it): its message delivery running on its own timer, and ONE own session at its prompt, with its place
     * token issued to `host`, wake on, and no message waiting. Gives back what ends it. Without it the idle
     * check is skipped: `messageDelivery`'s own test holds the rule for the shared loop, but only this shows
     * that the module is running that loop and asks nothing of its own.
     */
    idle?(host: FakeHost): Promise<() => void | Promise<void>>;
    /** 2.103.0. How long to watch the idle module, in ms. Default `IDLE_WINDOW_MS`. */
    idleWindowMs?: number;
}
/** 2.103.0. How long the idle check watches: more than two of the delivery loop's 5 s looks. */
export declare const IDLE_WINDOW_MS = 12000;
/** 2.103.1. The most the idle check waits for the first looks to pass, in ms (2.104.3: 16 s). */
export declare const IDLE_SETTLE_MS = 16000;
/**
 * 2.104.3. How long the host must have heard nothing before the idle check counts as steady: longer than the
 * delivery loop's 5 s between looks, so a module's own first look (five seconds after it started, whenever
 * that was) always falls inside the wait and never inside the watch. A module needs no wait of its own.
 */
export declare const IDLE_QUIET_MS = 6000;
export interface AgentConformance {
    failures: string[];
    passed: string[];
    /** 2.200.0. Every check made, in order, by its name (`what`): what `agentConformanceSteps` holds a scenario to. */
    checks: ConformanceCheck[];
}
/** 2.200.0. One check a conformance made: its name, whether it held, and why not. */
export interface ConformanceCheck {
    what: string;
    ok: boolean;
    why: string;
}
/**
 * A host of the test's own on 127.0.0.1: takes token issues (`POST /host/place`) and answers
 * `messages.send` / `messages.read` the way a host does — only for a token THIS module issued, and only
 * while the module's record (`RECORDED_PLACE_PATH`, asked through `door`) still places it.
 */
export declare function fakeHost(door: AgentDoor): Promise<FakeHost>;
/** Run the conformance check; what failed and what passed, in words. */
export declare function agentConformance(options: AgentConformanceOptions): Promise<AgentConformance>;
/**
 * 2.181.2. The `messages.read` asks from `from` on that are a clock: each one about a session (its `token`) the
 * module had already asked about, before the window or in it. A module's first look at a session is steady state
 * whenever it comes; on a loaded machine it can come after the settle counted the host as quiet, so it is judged by
 * what it asks about and not by when. An ask that names no token cannot be told apart and counts.
 */
export declare function clockAsks(asked: FakeHost['asked'], from: number, module: string): number;
/** `agentConformance`, throwing one error that lists every failure. For a test. */
export declare function expectAgentConformance(options: AgentConformanceOptions): Promise<AgentConformance>;
export declare namespace expectAgentConformance {
    var view: typeof expectAgentViewConformance;
    var stop: typeof expectAgentStopConformance;
}
/**
 * 2.121.0. What the view check needs: the module's manifest, a conversation it keeps that no task started, and
 * a way to show its `agent.tasks` view as a host frames it. Separate from `expectAgentConformance` (it is
 * `expectAgentConformance.view`), so a module that runs the shared check does not start failing before it
 * takes this one on.
 */
export interface AgentViewConformanceOptions {
    /** The module's manifest, as it exports it. */
    manifest: AgentConformanceOptions['manifest'];
    /**
     * A conversation this module keeps that NO task started — one the person started in the module's own page,
     * or one placed afterwards — by its own id. Its id may hold characters a URL must encode.
     */
    conversation(): Promise<string>;
    /** Show the view at `path` (the `view` with the conversation in it, encoded) as a host frames it, in the test's DOM. */
    show(path: string): Promise<ShownAgentView>;
}
/** 2.121.0. The view, shown. Each answer is read from the page itself, as a person would see it. */
export interface ShownAgentView {
    /** Which conversation the page shows, by its own id; null when it shows none. */
    showing(): Promise<string | null> | string | null;
    /** Hand the page `message` as the host posts it after its greeting; the `kehikot.landed` the page sent back, or null when none came. */
    opened(message: Opened): Promise<Landed | null>;
    /** Type `text` in the view's input and send it as the person would; what the conversation received, or null when nothing reached it. */
    type(text: string): Promise<string | null>;
    close(): Promise<void> | void;
}
/**
 * 2.121.0. THE CONTRACT of an `agent.tasks` view (docs/services.md, "The view"):
 *
 * 1. the module provides `agent.tasks`, and its descriptor parses;
 * 2. the view shows ANY conversation the module keeps, by its own id — not only one a task started;
 * 3. when the host greets the framed view and sends `kehikot.opened` with `go`, the view lands with `land()`:
 *    `kehikot.landed` carrying that `go`, on the `question` or in the `conversation` (then saying why);
 * 4. typing in the view reaches the conversation.
 */
export declare function agentViewConformance(options: AgentViewConformanceOptions): Promise<AgentConformance>;
/** 2.121.0. `agentViewConformance`, throwing one error that lists every failure. */
export declare function expectAgentViewConformance(options: AgentViewConformanceOptions): Promise<AgentConformance>;
/**
 * 2.122.0. What the stop check needs: the module's manifest, its `start` and `stop` routes as a request from the
 * host reaches them, its program's stand-in, and whether the stand-in still runs a task's turn. Separate from
 * `expectAgentConformance` (it is `expectAgentConformance.stop`), so a module that runs the shared check does not
 * start failing before it takes `stop` on.
 */
export interface AgentStopConformanceOptions {
    manifest: AgentConformanceOptions['manifest'];
    /** A project folder the module's start accepts in this test. */
    project: string;
    /** Its doors, for the stand-in host's messages; optional here. */
    door?: AgentDoor;
    start: AgentTasksConformance['start'];
    /** Call the module's `agent.tasks` stop route as a request from the host reaches it: `body` as JSON and these headers. */
    stop(body: unknown, headers: Record<string, string>): Promise<{
        status: number;
        body: unknown;
    }>;
    program: AgentTasksConformance['program'];
    /** Whether the stand-in program still runs the turn of the task `start` answered `session` for. */
    running(session: string): Promise<boolean> | boolean;
    /** How long to wait for a `tasks.report`, and for a stopped run to end, in ms (default 15 000). */
    reportWithinMs?: number;
}
/**
 * 2.122.0. THE CONTRACT of `agent.tasks`' `stop` (docs/services.md, "Stopping a run"):
 *
 * 1. the module's `agent.tasks` descriptor says `stop`;
 * 2. `stop` refuses a caller the host did not vouch for (403);
 * 3. a session it never started is `gone`;
 * 4. a run it started is `stopped`, and its program no longer runs it — or `cannot`, saying why in words;
 * 5. stopping it again is `stopped` or `gone`, never an error.
 */
export declare function agentStopConformance(options: AgentStopConformanceOptions): Promise<AgentConformance>;
/** 2.122.0. `agentStopConformance`, throwing one error that lists every failure. */
export declare function expectAgentStopConformance(options: AgentStopConformanceOptions): Promise<AgentConformance>;
