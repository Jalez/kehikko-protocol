import { type PlacedGuard, type ToolCall, type ToolCallDecision, type ToolFacts } from '../guards.js';
import { type BoardTold, type NoticeBoard, type NoticeToolFacts } from '../notices.js';
/**
 * 2.80.0. THE CALL EVERY AGENT MODULE MAKES before any tool runs: what becomes of `call` under every
 * kind of guard the modules placed on the session's kehikko declare (`toolCallDecision`), with this
 * computer's facts filled in — the home folder for `~/` patterns, and which checkout a file is in
 * (`checkoutOf`). Pass `facts` to tell them otherwise (a test, or `env` with `KEHIKOT_DIRECT`).
 */
export declare function checkToolCall(call: ToolCall, guards: readonly PlacedGuard[], facts?: ToolFacts): ToolCallDecision;
/**
 * 2.114.0. What an agent is told at a tool call about the project's notice board (`noticesAtTool`), with this
 * computer's facts filled in (`checkoutRootOf`). Beside `checkToolCall`, never instead of it: it decides
 * nothing. Say `text` by the means the CLI has (`NOTICE_WARNS`) and keep `told` in the session's record.
 */
export declare function checkNotices(call: ToolCall, board: NoticeBoard | null | undefined, told: BoardTold | null, facts: NoticeToolFacts): {
    text: string | null;
    told: BoardTold | null;
};
