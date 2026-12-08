import { callerSpaceOf, callerStepOf, changeEntry, toolsForCaller } from '../caller-step.js';
import { askHost } from './ask.js';
import { hostPlace, placeTokenOf } from './host.js';
import { callToken } from './messages.js';
/**
 * 2.124.0. The door side of a tool that acts on its caller's own step (`caller-step.ts`), Node-only like the rest
 * of `/serve`. A door lists its tools through `callerTools`, resolves a call through `resolveCallerStep` before
 * it does anything, and adds what it did to the step's record with `recordOnStep` (or `recordChange`):
 *
 *     // tools/list
 *     tools: await callerTools(allTools, query)
 *     // tools/call, for a tool marked acts: 'caller-step'
 *     const mine = await resolveCallerStep(query, args)
 *     if (!mine.ok) return text(mine.why, true)        // refused in words; nothing done
 *     const change = linkRef(mine.step, args.ref)       // the module's own work, on mine.step only
 *     const row = await recordChange(mine, change, { module: ID })
 */
/** The place behind a call, as the host has it: from the token on the door's URL, else a `placeToken` argument. Null when neither names one the host knows. */
async function placeOfCall(query, args, options) {
    const token = callToken(placeTokenOf(query), args);
    return token ? hostPlace(token, options) : null;
}
/**
 * The tools to list for this request, by the whole rule of `toolsForCaller`: a caller-step tool only when the token on
 * the URL names a place with a step; 2.126.1: a caller-draft tool only with a draft of THIS module's (`options.module`,
 * the door's own id; without it, any draft), and to a caller that only reads (`DoorPlace.prepare`), only the tools that
 * say `readOnlyHint: true`. A request with no token or an unknown one is an ordinary caller.
 */
export async function callerTools(tools, query, options = {}) {
    const token = placeTokenOf(query);
    return toolsForCaller(tools, token ? await hostPlace(token, options) : null, options.module);
}
/**
 * What a caller-step call acts on (`callerStepOf`): the step the host's record of the caller's start names, or a
 * refusal in words when the call carried no token the host knows, its place has no step, or it names another
 * step. Asks the host for the token's place every time: never cached, so a call never acts on a place that was.
 */
export async function resolveCallerStep(query, args, options = {}) {
    return callerStepOf(await placeOfCall(query, args, options), args);
}
/**
 * Add a row to the caller's step's record (`record.add`), with the caller's token, so the host stamps the
 * conversation and adds it only to that step. Never throws.
 */
export async function recordOnStep(mine, entry, options) {
    return askHost('record.add', { step: mine.step, ...(mine.token ? { token: mine.token } : {}), ...entry }, { ...options, project: mine.project });
}
/** `recordOnStep` for a change: its `changed` row with the Take back (`changeEntry`). The row's id, or null when the host did not add it. */
export async function recordChange(mine, change, options) {
    const added = await recordOnStep(mine, changeEntry(change), options);
    return added.ok && added.data.outcome === 'added' ? added.data.id : null;
}
/* ---------------------------------------------------------------- the caller's own space (2.138.0) */
/**
 * 2.138.0. What a caller-space call acts on (`callerSpaceOf`): the space the host started the caller in, or a refusal in
 * words. Asks the host for the token's place every time, as `resolveCallerStep` does.
 */
export async function resolveCallerSpace(query, args, options = {}) {
    return callerSpaceOf(await placeOfCall(query, args, options), args);
}
/** 2.138.0. Add a row to the caller's space's record (`record.add { space }`), with the caller's token. Never throws. */
export async function recordOnSpace(mine, entry, options) {
    return askHost('record.add', { space: mine.space, ...(mine.token ? { token: mine.token } : {}), ...entry }, { ...options, project: mine.project });
}
/** 2.138.0. `recordOnSpace` for a change: its `changed` row with the Take back. The row's id, or null when the host did not add it. */
export async function recordSpaceChange(mine, change, options) {
    const added = await recordOnSpace(mine, changeEntry(change), options);
    return added.ok && added.data.outcome === 'added' ? added.data.id : null;
}
