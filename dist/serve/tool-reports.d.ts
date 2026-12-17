import { type ToolPhase } from '../tool-reports.js';
import { askHost } from './ask.js';
/**
 * 2.192.0. What an agent module calls from its program's tool hooks, so that the host knows when each session last made
 * a tool call (`sessions.tools`, `tool-reports.ts`). Node-only, like the rest of `/serve`.
 *
 *     const tools = toolReporter({ module: ID })
 *     tools.note(token, 'pre', toolUseId)    // a call is about to run, where the program says so
 *     tools.note(token, 'post', toolUseId)   // it ran, failed, or was refused
 *     tools.ended(token)                     // the turn ended or was interrupted, or the session is gone
 *
 * `note` returns at once: a hook never waits for the host. What it takes is a token and a phase, so nothing of the tool
 * can be sent.
 */
export interface ToolReporter {
    /** A tool call is about to run (`pre`) or is over (`post`). `call` is the program's own id for it, kept here only, to pair the two. */
    note(token: string, phase: ToolPhase, call?: string): void;
    /** The session's turn is over: no call of it runs, and nothing more of it is reported (the module's activity says how it ended). */
    ended(token: string): void;
    /** Nothing more is sent. */
    stop(): void;
}
export interface ToolReporterOptions {
    /** This module's id. Its manifest declares `activity:report`, as every agent module's does. */
    module: string;
    /** Default `TOOL_REPORT_EVERY_MS`. */
    everyMs?: number;
    /** Injected by the tests. */
    now?: () => number;
    /** Injected by the tests: `askHost`'s shape. Default `askHost`. */
    asker?: typeof askHost;
}
/**
 * The first call is reported at once and everything after it once in `everyMs`, all sessions in one question, each with
 * its latest only; the last call before a silence is always sent. A question that fails is asked again with what is
 * latest then, after a wait that doubles up to `DELIVERY_SAFETY_MS`. A host older than the method is asked once: it
 * keeps the rule it had. Never throws.
 */
export declare function toolReporter(options: ToolReporterOptions): ToolReporter;
