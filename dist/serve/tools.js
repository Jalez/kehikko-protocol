import { homedir } from 'node:os';
import { toolCallDecision } from '../guards.js';
import { noticesAtTool } from '../notices.js';
import { checkoutOf, checkoutRootOf } from './checkout.js';
/**
 * 2.80.0. THE CALL EVERY AGENT MODULE MAKES before any tool runs: what becomes of `call` under every
 * kind of guard the modules placed on the session's kehikko declare (`toolCallDecision`), with this
 * computer's facts filled in — the home folder for `~/` patterns, and which checkout a file is in
 * (`checkoutOf`). Pass `facts` to tell them otherwise (a test, or `env` with `KEHIKOT_DIRECT`).
 */
export function checkToolCall(call, guards, facts = {}) {
    return toolCallDecision(guards, call, {
        home: facts.home !== undefined ? facts.home : homedir(), // kehikot-storage: allow read-only: the home folder an edit guard's ~/ patterns name
        checkoutOf: facts.checkoutOf ?? ((path) => checkoutOf(path)),
        ...(facts.env ? { env: facts.env } : {}),
    });
}
/**
 * 2.114.0. What an agent is told at a tool call about the project's notice board (`noticesAtTool`), with this
 * computer's facts filled in (`checkoutRootOf`). Beside `checkToolCall`, never instead of it: it decides
 * nothing. Say `text` by the means the CLI has (`NOTICE_WARNS`) and keep `told` in the session's record.
 */
export function checkNotices(call, board, told, facts) {
    return noticesAtTool(board, call, { ...facts, checkoutRootOf: facts.checkoutRootOf ?? checkoutRootOf }, told);
}
