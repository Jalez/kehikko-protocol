import { type AgentConformanceOptions, type AgentProgramRun, type ConformanceCheck, type FakeHost, type StandInProgram } from './agent.js';
/**
 * 2.201.0. One scenario's bench for `agent-conformance.feature`: a stand-in host of its own, the only host the module
 * can reach while it stands, and what the scenario's Given and When steps did on it. The steps act through its
 * methods; a Then judges what they left (`agent-checks.ts`). Nothing here is shared between scenarios but the
 * module's own options (its door, its project, its stand-in program).
 */
export interface ToolDef {
    name: string;
    inputSchema?: {
        properties?: Record<string, unknown>;
    };
}
export interface ToolText {
    text: string;
    isError: boolean;
}
export interface Reply {
    status: number;
    body: unknown;
}
export declare class AgentBench {
    readonly options: AgentConformanceOptions;
    readonly host: FakeHost;
    readonly checks: ConformanceCheck[];
    private readonly undo;
    tools: ToolDef[] | null;
    answer: ToolText | null;
    knocked: Reply | null | undefined;
    adopted: {
        said: string;
        conversation: string;
    } | null;
    key: string | null;
    token: string | null;
    started: (Reply & {
        took: number;
    }) | null;
    session: string | null;
    report: Record<string, unknown> | undefined;
    worktree: {
        folder: string;
        branch: string;
        where: 'inside' | 'beside';
        remove(): Promise<void> | void;
    } | null;
    conversation: string | null;
    runsBefore: number;
    resumed: {
        ok: true;
    } | {
        ok: false;
        why: string;
    } | null;
    clockAsks: number | null;
    /** Which runs of the stand-in program a scenario reads: where they ran (`tasks.folder`) or whether they only read (`tasks.prepare`). */
    measure: 'folder' | 'reading';
    private constructor();
    /** A stand-in host for one scenario; `KEHIKOT_HOST`, `KEHIKOT_ORIGINS` and `KEHIKOT_ORIGIN` name it until `close`. */
    static open(options: AgentConformanceOptions): Promise<AgentBench>;
    /** Put back everything the scenario made, the newest first. */
    close(): Promise<void>;
    get manifest(): AgentConformanceOptions['manifest'];
    get delivery(): {
        name: string;
        program: string;
        deliver: string;
        adopt: string;
    } | null;
    get tasksService(): {
        name: string;
        start: string;
        program: string;
        view: string;
        reads?: string | undefined;
        stop?: string | undefined;
        takes?: string[] | undefined;
    } | null;
    get messages(): boolean;
    private rpc;
    /** `tools/list`, as a caller with `token` on the door's URL (or none). */
    list(token: string | null): Promise<ToolDef[]>;
    /** `tools/call`; what it answered is `answer`. */
    call(token: string | null, name: string, args: Record<string, unknown>): Promise<ToolText>;
    knock(): Promise<void>;
    /** A person places a conversation the module did not launch: what it was told, and the key in it. */
    adopt(): Promise<void>;
    /** A conversation placed, with a key: a Given for what a placed conversation does. */
    placed(): Promise<void>;
    launch(): Promise<void>;
    get tasks(): NonNullable<AgentConformanceOptions['tasks']>;
    /** The stand-in for the module's program, behaving as said, until the scenario ends. */
    program(behaviour: StandInProgram): Promise<void>;
    vouched(): Record<string, string>;
    /** A start, as a request from the host reaches the module, with what it took to answer. */
    start(more?: Record<string, unknown>, vouched?: boolean): Promise<void>;
    /** The `tasks.report` about the session the last start named, once it reached the host. */
    reported(): Promise<Record<string, unknown> | undefined>;
    /** A conversation a task started: its id from the report, or a Given that cannot hold. */
    startedConversation(more?: Record<string, unknown>): Promise<void>;
    /** Every run of the stand-in program so far: by the folder test, or by the reading test. */
    runs(): Promise<(AgentProgramRun | boolean)[]>;
    /** The run after the first `count`, once there is one, or undefined after a while. */
    next(count: number): Promise<AgentProgramRun | boolean | undefined>;
    /** Whether a run came since the last start, after a moment for one to come. */
    ranSince(): Promise<(AgentProgramRun | boolean)[]>;
    addWorktree(where: 'inside' | 'beside'): Promise<void>;
    /** A start in a folder that is no good, by what the feature calls it. */
    startInBadFolder(what: string): Promise<void>;
    removeWorktree(): Promise<void>;
    emptyWorktree(): void;
    /** The person opens the conversation again: the module runs its program for it, or says why not. */
    resume(): Promise<void>;
    /** Whether `run` saw git bounded at the worktree's parent. */
    bounded(run: AgentProgramRun | boolean | undefined): boolean;
    /** Bring the module to its normal running state with one idle session (`idle`), until the scenario ends. */
    idle(): Promise<void>;
    /**
     * Watch the host once the module's first looks have passed: quiet for longer than the delivery loop's five seconds
     * (`IDLE_QUIET_MS`, at most `IDLE_SETTLE_MS`), then `windowMs` more, counting the asks about a session it had
     * already asked about (`clockAsks`).
     */
    watchIdle(windowMs: number): Promise<void>;
    send(token: string | null, key: unknown): Promise<void>;
    messageToolsListed(): boolean;
}
