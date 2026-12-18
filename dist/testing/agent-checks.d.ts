import type { AgentBench } from './agent-bench.js';
/**
 * 2.201.0. Every check the agent-module conformance makes, by name, and how each judges what a scenario's steps did
 * on its bench (`agent-bench.ts`). `agent-conformance.feature` names each of these exactly once (`AGENT_CHECKS`,
 * compared with the feature both ways by its last scenario).
 */
/** The folders that are no good, by what the feature calls them. */
export declare const BAD_FOLDERS: readonly ["one that is not absolute", "one with ..", "the project itself", "a folder that is nobody’s", "a folder of the project with no .git of its own", "one whose .git names a worktree that does not name it back", "a file", "a link to a worktree", "one that is not there", "something else than a folder", "an empty one"];
/** Where a worktree is: inside the project folder, or beside it. */
export declare const LAYOUTS: readonly ["inside", "beside"];
/** What became of a conversation's folder before it is opened again. */
export declare const GONE: readonly ["that is gone", "with nothing of its worktree left in it"];
/** `prepare` as a start may misspell it: never exactly `true`. */
export declare const NOT_PREPARE: readonly ["\"yes\"", "1", "false"];
/** A start that names a step, as the feature calls it, and the step it sends. */
export declare const STEP_STARTS: Readonly<Record<string, unknown>>;
/** The names of the checks: a string, or one per value of what it is about. */
export declare const CHECK: {
    readonly delivery: "provides agent.delivery";
    readonly knock: "answers a delivery knock";
    readonly listsAll: "lists every tool to a caller with no place token";
    readonly takesKey: "message tools take placeToken";
    readonly refusesUnknown: "refuses an unknown conversation in words";
    readonly keyInWords: "gives an adopted conversation its key in words";
    readonly keyIssued: "issues the adopted key to the host";
    readonly adoptedSends: "an adopted conversation can send";
    readonly adoptedReads: "an adopted conversation can read";
    readonly tellTakesKey: "tell_finished takes placeToken";
    readonly adoptedTells: "an adopted conversation can tell_finished";
    readonly madeUp: "refuses a made-up key";
    readonly byId: "refuses a conversation id given as a key";
    readonly launchedLists: "lists the message tools to a launched conversation";
    readonly launchedSends: "a launched conversation can send";
    readonly stranger: "start refuses a caller the host did not vouch for";
    readonly answersAtOnce: "start answers within a second while its program boots";
    readonly accepts: "start accepts the task (started, a session, pending)";
    readonly reportsFailed: "a task whose program fails is reported failed, with why";
    readonly reportsStarted: "a task whose program starts is reported started, with its conversation";
    readonly takesStep: (start: string) => string;
    readonly noOtherStep: (start: string) => string;
    readonly saysFolder: "says it takes a folder, and is held to it";
    readonly takesFolder: (where: string) => string;
    readonly runsInFolder: (where: string) => string;
    readonly keepsGit: (where: string) => string;
    readonly notAProject: (where: string) => string;
    readonly declinesFolder: (where: string, what: string) => string;
    readonly runsNothingFolder: (where: string, what: string) => string;
    readonly resumesInFolder: (where: string) => string;
    readonly refusesGone: (where: string, gone: string) => string;
    readonly runsNothingGone: (where: string, gone: string) => string;
    readonly saysPrepare: "says it holds a conversation to reading, says how, and is held to it";
    readonly declinesPrepare: (said: string) => string;
    readonly runsNothingPrepare: (said: string) => string;
    readonly ordinary: "runs an ordinary task NOT held to reading (so the measure is real)";
    readonly takesReading: "takes a start that only reads";
    readonly runsReading: "runs a conversation that only reads held to reading";
    readonly reportsReading: "reports the conversation that only reads";
    readonly resumesReading: "resumes a conversation that only reads still held to reading";
    readonly idle: "an idle module asks the host nothing on a clock";
    readonly declared: "asks the host only what its manifest declares";
};
/** Every check the conformance can make, by its name. */
export declare const AGENT_CHECKS: readonly string[];
/** What a check found: whether it held, and why not in words a module's author can act on. */
export interface Verdict {
    ok: boolean;
    why: string;
}
/** Messaging: the delivery service, the tools, keys. */
export declare const judgeMessaging: {
    delivery: (b: AgentBench) => Verdict;
    knock: (b: AgentBench) => Verdict;
    listsAll: (b: AgentBench) => Verdict;
    takesKey: (b: AgentBench) => Verdict;
    refusesUnknown: (b: AgentBench) => Verdict;
    keyInWords: (b: AgentBench) => Verdict;
    keyIssued: (b: AgentBench) => Verdict;
    answered: (b: AgentBench, what: string) => Verdict;
    refused: (b: AgentBench, what: string) => Verdict;
    tellTakesKey: (b: AgentBench) => Verdict;
    launchedLists: (b: AgentBench) => Verdict;
};
/** Tasks: who may start one, how fast it is answered, and what reaches the host. */
export declare const judgeTasks: {
    stranger: (b: AgentBench) => Verdict;
    answersAtOnce: (b: AgentBench) => Verdict;
    accepts: (b: AgentBench) => Verdict;
    taken: (b: AgentBench) => Verdict;
    reported: (b: AgentBench, fails: boolean) => Promise<Verdict>;
    noOtherStep: (b: AgentBench, start: string) => Promise<Verdict>;
    declined: (b: AgentBench) => Verdict;
    ranNothing: (b: AgentBench) => Promise<Verdict>;
};
/** The folder a task runs in, and reading only. */
export declare const judgeRuns: {
    saysFolder: (b: AgentBench) => Verdict;
    inFolder: (b: AgentBench) => Promise<Verdict>;
    keepsGit: (b: AgentBench) => Promise<Verdict>;
    notAProject: (b: AgentBench) => Verdict;
    resumesInFolder: (b: AgentBench) => Promise<Verdict>;
    refusesResume: (b: AgentBench) => Verdict;
    savesPrepare: (b: AgentBench) => Verdict;
    heldToReading: (b: AgentBench, held: boolean) => Promise<Verdict>;
    resumesReading: (b: AgentBench) => Promise<Verdict>;
};
/** Asking the host: nothing on a clock, nothing undeclared. */
export declare const judgeAsking: {
    idle: (b: AgentBench, windowMs: number) => Verdict;
    declared: (b: AgentBench) => Verdict;
};
