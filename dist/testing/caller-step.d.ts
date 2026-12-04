import type { TaskStep } from '../services.js';
import { type RecordRow } from '../step-record.js';
/**
 * 2.124.0. What a door that lists tools acting on the caller's own step is held to (`expectCallerStepConformance`),
 * and what a host's record is held to (`expectStepRecordConformance`). The first stands up a host of its own on a
 * loopback port (`fakeCallerStepHost`) that knows three callers — one started for a step, one started for none,
 * and one it does not know — and keeps a step's record in memory as a host does.
 */
/** The step the stand-in host's caller was started for, and another one of the same plan. */
export declare const CONFORMANCE_STEP: TaskStep;
export declare const CONFORMANCE_OTHER_STEP: TaskStep;
export interface FakeCallerStepHost {
    origin: string;
    /** The tokens it knows: `step`, a conversation started for `CONFORMANCE_STEP`; `none`, one started for no step. */
    tokens: {
        step: string;
        none: string;
        unknown: string;
    };
    /** The project its places are in. */
    project: string;
    /** Every row it added, per step (`recordKey`), oldest first. */
    records: Map<string, RecordRow[]>;
    /** Every server question it was asked, in order. */
    asked: {
        module: string;
        method: string;
        params: Record<string, unknown>;
    }[];
    close(): Promise<void>;
}
/**
 * A host of the test's own on 127.0.0.1: answers `GET /host/place` for its three tokens (the place of `step`
 * carries `CONFORMANCE_STEP`), and `record.add` / `record.read` as a host does — a row with a token only for that
 * token's own step — keeping the record in memory.
 */
export declare function fakeCallerStepHost(options?: {
    project?: string;
    now?: () => Date;
}): Promise<FakeCallerStepHost>;
/** One call on the module's doors, as the modules' `answer(method, path, query, body)` takes it. */
export type CallerStepDoor = (method: string, path: string, query: URLSearchParams, body: Record<string, unknown> | null) => Promise<{
    status: number;
    body: unknown;
} | null>;
export interface CallerStepConformanceOptions {
    /** The module's doors (its `answer`), called in-process. */
    door: CallerStepDoor;
    /** The names of its tools marked `acts: 'caller-step'`. At least one. */
    tools: readonly string[];
    /** For each tool, arguments it does its work with (the step aside). Without them the tool is only held to its refusals. */
    args?: Record<string, Record<string, unknown>>;
    /** The door's MCP path. Default `/mcp`. */
    path?: string;
}
export interface CallerStepConformance {
    failures: string[];
    passed: string[];
}
/**
 * What a door is held to for its caller-step tools, in words:
 *
 * 1. Listed to a caller whose token names a step, each marked `acts: 'caller-step'` and taking no `step` or `epic`
 *    argument; never listed to a caller with no token, nor to one started for no step.
 * 2. Called with no token, or one the host does not know, it refuses in words (`CALLER_STEP_SAYS.noPlace`).
 * 3. Called by a conversation started for no step, it refuses in words (`noStep`).
 * 4. Called by a conversation started for a step, naming ANOTHER step — as `step: { module, epic, id }`, as a
 *    bare `step` id, or as another `epic` — it refuses in words (`notYours`), and adds no row anywhere.
 * 5. With `args`: called by the conversation started for the step, it does its work, every row it adds is on the
 *    token's step (with the token), and its `structuredContent`, when it has one, parses as `callerStepAnswerSchema`
 *    naming that step.
 *
 * The stand-in host is the only host the module can reach for the run (`KEHIKOT_HOST`, `KEHIKOT_ORIGINS`,
 * `KEHIKOT_ORIGIN`), put back after.
 */
export declare function callerStepConformance(options: CallerStepConformanceOptions): Promise<CallerStepConformance>;
/** `callerStepConformance`, throwing what failed as one error. */
export declare function expectCallerStepConformance(options: CallerStepConformanceOptions): Promise<void>;
export interface StepRecordConformanceOptions {
    /** Ask the host under test `record.add` as a module's server would; resolves with its answer, or rejects with its refusal. */
    add(params: Record<string, unknown>): Promise<unknown>;
    /** Ask it `record.read`. */
    read(params: Record<string, unknown>): Promise<unknown>;
    /** A step a plan publishes in the project asked about. */
    step: TaskStep;
    /** A token the host knows for a conversation started for ANOTHER step (or for none): a row with it is declined. */
    otherToken?: string;
}
/**
 * What a host's record is held to, as problems in words; `[]` when it holds. Rows it adds read back oldest first,
 * as written, stamped with an id and a strictly growing `at`; `since` answers only the later ones; a row of two
 * lines is not added; a row with a token for another step is declined.
 */
export declare function stepRecordConformance(options: StepRecordConformanceOptions): Promise<string[]>;
/** `stepRecordConformance`, throwing the problems as one error. */
export declare function expectStepRecordConformance(options: StepRecordConformanceOptions): Promise<void>;
