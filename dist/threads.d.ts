import type { AgentMessage } from './agent-messages.js';
/**
 * 2.121.0. Threads between conversations, DERIVED from the messages a host already keeps (`agentMessageSchema`):
 * nothing new is stored. A question and the answers to it stay together, so a host can show "Login asks Docs:
 * …, 2 replies, open". Pure. Design notes: docs/space-links.md.
 *
 * - A message with `kind: 'question'` and no `replyTo` opens a thread.
 * - A message joins a thread through its `replyTo` chain, back to the question that opened it; or, with no
 *   `replyTo`, through the same `thread` name between the same two conversations.
 * - `a` is the conversation that asked; `b` the one it asked (the question's `to.session`), else the first one
 *   that answered. `open`: the thread's last message is a question nobody answered after it.
 */
/** One side of a thread: a conversation by its module and its own id (null: the person, writing through a module). */
export interface ThreadSide {
    module: string;
    session: string | null;
}
/** One thread: the question that opened it (`root`, its message id), its two sides, how many messages came after it, and whether it waits. */
export interface Thread {
    root: number;
    a: ThreadSide;
    b: ThreadSide | null;
    /** The ids of the messages after the root, in order. */
    replies: number[];
    open: boolean;
    /** When its last message was sent (ISO). */
    at: string;
}
/** What `threadsOf` reads of a message: enough of `AgentMessage`. */
export type ThreadMessage = Pick<AgentMessage, 'id' | 'at' | 'kind' | 'replyTo' | 'thread'> & {
    from: Pick<AgentMessage['from'], 'module' | 'session'>;
    to: {
        session?: {
            module: string;
            session: string;
        } | undefined;
    } & Record<string, unknown>;
};
/**
 * The threads among `messages`, the newest first (by the last message), at most `LIMITS.THREADS`. Messages may
 * come in any order; they are read by id. A reply whose question is not among them joins nothing. Pure.
 */
export declare function threadsOf(messages: readonly ThreadMessage[]): Thread[];
