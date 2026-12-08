import { type CallerSpace, type CallerStep, type StepChange } from '../caller-step.js';
import type { RecordEntry } from '../step-record.js';
import { type AskedHost, type AskHostOptions } from './ask.js';
import { type HostHasProjectOptions } from './host.js';
/**
 * The tools to list for this request, by the whole rule of `toolsForCaller`: a caller-step tool only when the token on
 * the URL names a place with a step; 2.126.1: a caller-draft tool only with a draft of THIS module's (`options.module`,
 * the door's own id; without it, any draft), and to a caller that only reads (`DoorPlace.prepare`), only the tools that
 * say `readOnlyHint: true`. A request with no token or an unknown one is an ordinary caller.
 */
export declare function callerTools<T extends {
    acts?: unknown;
    annotations?: unknown;
}>(tools: readonly T[], query: URLSearchParams | string | {
    url?: string;
} | null | undefined, options?: HostHasProjectOptions & {
    module?: string;
}): Promise<T[]>;
/**
 * What a caller-step call acts on (`callerStepOf`): the step the host's record of the caller's start names, or a
 * refusal in words when the call carried no token the host knows, its place has no step, or it names another
 * step. Asks the host for the token's place every time: never cached, so a call never acts on a place that was.
 */
export declare function resolveCallerStep(query: URLSearchParams | string | {
    url?: string;
} | null | undefined, args: Record<string, unknown> | null | undefined, options?: HostHasProjectOptions): Promise<CallerStep>;
/**
 * Add a row to the caller's step's record (`record.add`), with the caller's token, so the host stamps the
 * conversation and adds it only to that step. Never throws.
 */
export declare function recordOnStep(mine: Extract<CallerStep, {
    ok: true;
}>, entry: RecordEntry, options: Omit<AskHostOptions, 'project'>): Promise<AskedHost<'record.add'>>;
/** `recordOnStep` for a change: its `changed` row with the Take back (`changeEntry`). The row's id, or null when the host did not add it. */
export declare function recordChange(mine: Extract<CallerStep, {
    ok: true;
}>, change: Pick<StepChange, 'what' | 'takeBack' | 'by'>, options: Omit<AskHostOptions, 'project'>): Promise<string | null>;
/**
 * 2.138.0. What a caller-space call acts on (`callerSpaceOf`): the space the host started the caller in, or a refusal in
 * words. Asks the host for the token's place every time, as `resolveCallerStep` does.
 */
export declare function resolveCallerSpace(query: URLSearchParams | string | {
    url?: string;
} | null | undefined, args: Record<string, unknown> | null | undefined, options?: HostHasProjectOptions): Promise<CallerSpace>;
/** 2.138.0. Add a row to the caller's space's record (`record.add { space }`), with the caller's token. Never throws. */
export declare function recordOnSpace(mine: Extract<CallerSpace, {
    ok: true;
}>, entry: RecordEntry, options: Omit<AskHostOptions, 'project'>): Promise<AskedHost<'record.add'>>;
/** 2.138.0. `recordOnSpace` for a change: its `changed` row with the Take back. The row's id, or null when the host did not add it. */
export declare function recordSpaceChange(mine: Extract<CallerSpace, {
    ok: true;
}>, change: Pick<StepChange, 'what' | 'takeBack' | 'by'>, options: Omit<AskHostOptions, 'project'>): Promise<string | null>;
