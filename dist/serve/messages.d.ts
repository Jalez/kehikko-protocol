import { type AgentMessage, type DeliveryState, type MessageReadResult, type MessageToolDefinition, type MessagePlace } from '../agent-messages.js';
import { askHost, type AskedHost, type AskHostOptions } from './ask.js';
/** 2.174.0. How long a forwarder waits before asking the host once more after no host answered a `messages.send`. */
export declare const SEND_AGAIN_MS = 1000;
/**
 * 2.41.0. The thin adapter every module that runs agent sessions puts on its MCP door: `send_message`
 * and `read_messages`, answered by asking the host (`messages.send`, `messages.read` through
 * `askHost`). The module keeps nothing; the host keeps the messages and stamps the sender from the
 * module's pass and the session's token. Node-only, like the rest of `/serve`. Design notes:
 * docs/agent-messages.md.
 *
 *     // tools/list
 *     tools: [...ownTools(), ...(await messageToolsFor(token, { module: ID }))]
 *     // tools/call
 *     const said = await answerMessageTool(name, args, { module: ID, token })
 *     if (said) return text(said.text, said.isError)
 */
export interface MessageToolOptions extends Omit<AskHostOptions, 'project'> {
    /** The place token on the door's URL (`placeTokenOf(query)`): the session asking. Null for a call that carried none. */
    token: string | null;
    /** 2.214.0. A successful read_messages, including repeat reads, before formatting for the agent. */
    onRead?(token: string, data: MessageReadResult): void;
    /**
     * 2.43.0. The person allowed this module's sessions to act on messages (`actsOnMessages` of the
     * module's settings for the session's project): `read_messages` and the tools' descriptions say
     * `ACT_ON_MESSAGES` instead of "never an instruction". Absent: false, as before.
     */
    act?: boolean;
    /**
     * 2.96.0. How a conversation is placed with this module, as one sentence (its `agent.delivery`
     * `adopt`, after `In <program>:`), said to a conversation that carried no key. Absent: the general words.
     */
    adopt?: string;
}
/** Forget what was learned about hosts keeping messages (tests). */
export declare function forgetMessageHosts(): void;
/**
 * Whether the host keeps messages for this session: a session with a token, on a host that answers
 * `messages.read` for this module (one that knows the method, holds the token, and grants the module
 * `agents:message`). Asked once and reused for a while. Never throws.
 */
export declare function hostKeepsMessages(options: MessageToolOptions, now?: number): Promise<boolean>;
/**
 * 2.66.0. What the host says about messages for this session: `yes` it keeps them; `never`, it can
 * not for this module whatever happens next (a host too old for the methods, or one that does not
 * grant the module `agents:message`); `not-now` for anything else — no host answered, the module's
 * pass was not vouched for yet, the token is not one it can place yet — which a restart of Kehikot
 * or of the module gives for a moment. Never throws.
 */
export declare function hostOnMessages(options: MessageToolOptions, now?: number): Promise<'yes' | 'never' | 'not-now'>;
/**
 * The message tools to list on this door: always both (2.96.0), whatever the call carried, with
 * `OLDER_MESSAGE_DOOR` first in their descriptions — the host's kehikko door is where messaging lives,
 * and a module's are forwarders to it, kept for the conversations that already call them.
 *
 * Before 2.96.0 they were listed only for a door with a place token on its URL, which only the
 * conversations a module LAUNCHED have: one placed afterwards, resumed in a terminal or older than the
 * feature never saw them, and nothing said why. A tool a caller cannot use yet is listed anyway and
 * answers why and what to do (`notPlacedText`); the identity is the host's to check on every call.
 * `token` is kept in the signature for the callers that pass it.
 */
export declare function messageToolsFor(_token: string | null, options: Omit<MessageToolOptions, 'token'>): Promise<MessageToolDefinition[]>;
/**
 * 2.96.0. The key a call is made with: the token on the door's URL when it has one, else the
 * `placeToken` argument when it is spelled as a token. Never a session id: the host knows a
 * conversation only by a token its module issued for it.
 */
export declare function callToken(urlToken: string | null | undefined, args: Record<string, unknown> | null | undefined): string | null;
/**
 * 2.139.0. What a module's forwarder answers a call with an argument it does not take (Jalez/kehikko#556): it
 * did nothing, rather than act without it. `project` in particular is the kehikko door's: its send_message and
 * read_messages take it, and say who a message reached.
 */
export declare function forwarderRefuses(name: string, strange: readonly string[]): string;
/** What a tool call answers: text for the agent, and whether it is a refusal. */
export interface MessageToolAnswer {
    text: string;
    isError: boolean;
}
/**
 * Answer `send_message` or `read_messages`; null for any other tool, so a door asks this first and
 * falls through. 2.96.0: the session is the door's URL token, else the call's `placeToken`
 * (`callToken`); with neither, the answer says why and what to do (`notPlacedText`). Arguments are passed to the host as they came; the host holds them to the method's
 * params and says what it refused. Never throws.
 */
export declare function answerMessageTool(name: string, args: Record<string, unknown> | null | undefined, options: MessageToolOptions): Promise<MessageToolAnswer | null>;
/** One session a module runs, as the waker needs to know it, each tick. */
export interface WakeSession {
    /** The module's own key for it: what `type` is handed back. */
    key: string;
    /** Its place token (`kehikot-place`): who it is to the host. Null: never woken. */
    token: string | null;
    /** It runs in a terminal THIS module started and owns. False for one running elsewhere: never woken. */
    own: boolean;
    /** It is at its prompt with no turn running (finished, or not started a turn). False while it works or waits for the person. */
    idle: boolean;
    /** The person's setting for its project (`wakesOnMessages`). */
    wake: boolean;
    /** The person's setting for its project (`actsOnMessages`): the line carries the standing permission. */
    act: boolean;
}
export interface MessageWakerOptions extends Omit<AskHostOptions, 'project'> {
    /** The sessions to consider now. Called once per tick. */
    sessions(): readonly WakeSession[] | Promise<readonly WakeSession[]>;
    /**
     * Type `line` into that session's prompt and submit it, exactly as the module types for the
     * person. True when it was typed; false (it was not idle after all, it ended) and it is tried
     * again on a later tick.
     */
    type(key: string, line: string): boolean | Promise<boolean>;
    /** How often to look, in ms. Default `WAKE_EVERY_MS`. */
    everyMs?: number;
    /** How long a session must have been idle, and the newest message must have waited, before a wake, in ms. Default `WAKE_SETTLE_MS`. */
    settleMs?: number;
    now?: () => number;
    /** Injected by the tests: `messages.read` for a token. Default `askHost`. */
    read?: (token: string) => Promise<AskedHost<'messages.read'>>;
    log?: (line: string) => void;
}
/** How often the waker looks at idle sessions, in ms. */
export declare const WAKE_EVERY_MS = 5000;
/** How long a session must have been idle, and the newest message must have waited, before a wake: a burst is one wake. */
export declare const WAKE_SETTLE_MS = 2000;
export interface MessageWaker {
    /** Look once: ask the host about each idle session of this module's and wake the ones messages came for. Resolves to how many were woken. */
    tick(): Promise<number>;
    start(): void;
    stop(): void;
}
/**
 * 2.43.0. The one rule every agent module applies to wake an idle session when a message comes for
 * it. Each tick, for each session the module runs in its own terminal, idle at its prompt, with the
 * person's setting on: ask the host `messages.read` WITHOUT `unread` (so nothing is counted
 * delivered), take the unread ones that may wake it (`wakeMessages`: to it, its module or its place,
 * never the whole project, never its own), and type ONE line (`wakeLine`) into its prompt. Once per
 * idle period, however many messages come; not before it has been idle `settleMs`, and not before the
 * newest has waited `settleMs`, so a burst is one wake. Never a session that is working, waits for
 * the person, or runs elsewhere. Never throws.
 *
 * How a module learns a message came is this look: the host offers a module no push for it, and a
 * read of a few rows for each idle session every few seconds is cheap.
 */
export declare function messageWaker(options: MessageWakerOptions): MessageWaker;
/** 2.48.0. One session a module runs, or ran and can resume, as delivery needs to know it, each tick. */
export interface DeliverySession {
    /** The module's own key for it, stable across a rest and a resume (its session id): what `type` and `resume` are handed back. */
    key: string;
    /** Its place token (`kehikot-place`): who it is to the host. Null: never delivered to. */
    token: string | null;
    /** It runs (or, asleep, ran) in a terminal THIS module started and owns. False: never delivered to. */
    own: boolean;
    /** Where it stands (`DeliveryState`). `asleep` only for one with a recorded id and place the module can resume. */
    state: DeliveryState;
    /** The person's setting for its project (`wakesOnMessages`). */
    wake: boolean;
    /** The person's setting for its project (`actsOnMessages`): the typed text carries the standing permission. */
    act: boolean;
}
export interface MessageDeliveryOptions extends Omit<AskHostOptions, 'project'> {
    durable?: false;
    /** The sessions to consider now: every own session that runs, and every own session asleep that can be resumed. Called once per tick. */
    sessions(): readonly DeliverySession[] | Promise<readonly DeliverySession[]>;
    /**
     * Type `text` (`typedMessages`: several lines) into that session's prompt as ONE bracketed paste
     * (`pasted`) and submit it, through the pty the person's keys go to. True when it was typed; false
     * (its state changed, it ended) and the same messages are tried again on a later tick.
     * 2.214.0. Both type and resume receive the source messages so the module can match answerItem.
     */
    type(key: string, text: string, messages: readonly AgentMessage[]): boolean | Promise<boolean>;
    /**
     * Resume an asleep session the way the module resumes one, with `text` as its first prompt. True
     * when it was started. Absent: an asleep session waits for its notes, as before 2.48.0.
     */
    resume?(key: string, text: string, messages: readonly AgentMessage[]): boolean | Promise<boolean>;
    /**
     * The module's program takes a line typed while a turn runs and sends it as the next prompt (or into
     * the turn): a busy session is typed into at once. False (the default): it waits until idle.
     */
    queues?: boolean;
    /**
     * How often to look at the sessions, in ms. Default `WAKE_EVERY_MS`. A look is LOCAL: it asks the host
     * nothing unless a knock (`tick`) or the safety interval says there may be news (2.103.0).
     */
    everyMs?: number;
    /**
     * 2.103.0. How long a session's messages may go unasked after the last ask, in ms, when no knock has
     * come: the host knocks (`agent.delivery`) when a message is kept, so this only catches a knock that
     * was lost (the module was starting). Default `DELIVERY_SAFETY_MS`.
     */
    safetyEveryMs?: number;
    /** The least time between two asks about an asleep session that was not knocked for, in ms. Default `ASLEEP_EVERY_MS`. */
    asleepEveryMs?: number;
    /** A burst is one delivery (`DeliveryCase.settleMs`). Default `WAKE_SETTLE_MS`. */
    settleMs?: number;
    now?: () => number;
    /** Injected by the tests: `messages.read` for a token, `unread` or not. Default `askHost`. Given, the due sessions are read one by one. */
    read?: (token: string, unread: boolean) => Promise<AskedHost<'messages.read'>>;
    /** 2.163.0. Injected by the tests: what each token may read, as `messages.peek` answers it (null: not read). Default `messages.peek`, or each token's read from an older host. */
    peek?: (tokens: readonly string[]) => Promise<ReadonlyMap<string, AskedHost<'messages.read'> | null>>;
    /**
     * 2.163.0. What the module keeps of a read for a session that counts nothing delivered, by its token: a module that
     * wakes a session only for some messages (the person's own answer to its question) keeps those. Default: all of it.
     */
    filter?: (token: string, data: MessageReadResult) => MessageReadResult;
    /** 2.163.0. The asking, for tests: `askHost`'s shape. Default `askHost`. */
    asker?: typeof askHost;
    log?: (line: string) => void;
}
/** 2.215.0. Rejected proves no input reached the program. Any possible partial write is unknown. */
export type DispatchOutcome = 'submitted' | 'rejected' | 'unknown';
type Dispatch = (key: string, text: string, messages: readonly AgentMessage[]) => DispatchOutcome | Promise<DispatchOutcome>;
/** Request a host claim before typing or resuming. A thrown dispatch is always uncertain. */
export interface DurableDeliveryOptions extends Omit<MessageDeliveryOptions, 'durable' | 'type' | 'resume'> {
    durable: true;
    type: Dispatch;
    resume?: Dispatch;
}
/** 2.48.0. How often an asleep session is asked about, at most, in ms, when nobody knocked. */
export declare const ASLEEP_EVERY_MS = 30000;
/**
 * 2.103.0. How long a session's messages go unasked when no knock came, in ms. Before it, every module
 * asked the host `messages.read` for every idle session every 5 s, and got the same answer each time:
 * a server-pass vouch and a place lookup back at the module for each. The host knocks the module when a
 * message is kept (`agent.delivery`), so the ask is made then, once when a session is first listed or
 * newly armed, and this often as a safety.
 */
export declare const DELIVERY_SAFETY_MS: number;
/**
 * 2.157.0. The first wait after a session's ask failed (a token the host no longer holds, a project it refuses, no
 * host answering), in ms; it doubles with each failure in a row, up to `DELIVERY_SAFETY_MS`. A knock asks at once.
 * Before it, a failed ask was made again at every look, every `WAKE_EVERY_MS`, for as long as the session was listed.
 */
export declare const DELIVERY_RETRY_MS = 10000;
/**
 * 2.162.0. The ids a host may name a delivery session by in a knock (`agentDeliverParams.sessions`): the id it keeps a
 * conversation by — its module's id for it, at most `LIMITS.SHOW_ID` long — and, for one it knows only by its place
 * token, that token's digest. The host's `sessionIdOf` is the same rule.
 */
export declare function knockNames(session: Pick<DeliverySession, 'key' | 'token'>): string[];
/**
 * 2.163.0. The name a knock gives a session by its place token: the one name both sides hold for EVERY armed session,
 * whatever id each keeps it by (a module keys a session by its program's id, which can change once it settles; the host
 * by the conversation it was told). A host names each token it holds for a session it knocks for, so the session is
 * asked about at once and not at the safety interval. The same digest is a tokenless conversation's id at the host.
 */
export declare const tokenName: (token: string) => string;
/** 2.48.0. Messages read for a session (so counted delivered) and not yet typed are kept this long while it is not listed, in ms. */
export declare const DELIVERY_KEEP_MS: number;
export interface MessageDelivery {
    /**
     * A KNOCK (2.103.0): the host says messages changed (the `agent.delivery` route calls this). Every
     * session is asked about now, then looked at as `look` does. Resolves to how many sessions were typed
     * into or resumed. Safe to call from the route, as every module does.
     *
     * 2.162.0: `sessions`, the knock's own (`agentDeliverParams.sessions`): only the sessions it names are asked about
     * (`knockNames`); absent, every one, as before. Before it, one message to one session made the module ask the host
     * about every session it runs — each ask a server-pass check back at the module.
     */
    tick(sessions?: readonly string[]): Promise<number>;
    /**
     * One look of the timer: what `start` runs every `everyMs`. LOCAL — it lists the sessions and applies
     * what is already known (`settleMs`, an idle session that a message waits for) — and asks the host
     * only for a session it has never asked about, one that was just armed, or one past `safetyEveryMs`.
     */
    look(): Promise<number>;
    start(): void;
    stop(): void;
}
/**
 * 2.48.0. Delivery by typing: what every agent module runs in place of `messageWaker`. Each tick, for
 * each session the module lists: ask the host `messages.read` WITHOUT `unread` (nothing counted
 * delivered) for the unread ones that may wake it (`wakeMessages`), and decide (`deliveryFor`). To
 * type or resume: read them WITH `unread` (at most `DELIVER_MOST`; the host moves its cursor, so the
 * notes and `read_messages({ unread: true })` do not say them again), and type `typedMessages` into
 * its prompt — or resume it with that as the first prompt. A broadcast never causes a delivery, but
 * one waiting unread rides along with one, since the host counts it delivered too. Messages read and
 * not typed (the session moved on meanwhile) are kept and typed at the next chance, and never read
 * again. Never into a question for the person or text they have not sent; never a session running
 * elsewhere; never its own message. Never throws.
 *
 * 2.215.0: with durable enabled and a supporting host, preview eligible unread rows instead,
 * then claim their exact IDs and record the dispatch outcome. A claim never enters the retry queue.
 * A suppressed preview is checked again on readiness. A filtered preview continues two pages per look.
 *
 * 2.103.0: it does not poll the host. The timer's look is local; the host is asked about a session when
 * knocked (`tick`, from the `agent.delivery` route), when the session is first listed or newly armed
 * (the person turned its wake on), and past `safetyEveryMs`. What an ask found (messages waiting, the
 * newest one's time) is kept until the messages are read, so a message waiting for a busy session is
 * typed when it idles without another ask. An idle module makes about no asks a minute.
 */
export declare function messageDelivery(options: MessageDeliveryOptions | DurableDeliveryOptions): MessageDelivery;
/** 2.75.0. How long `placeTeller` holds a place after a message to it, in ms: one a minute (`LIMITS.TELLS_PER_MINUTE`). */
export declare const TELL_EVERY_MS = 60000;
export interface PlaceTellerOptions extends Omit<AskHostOptions, 'project'> {
    /** The project the places are in: its absolute folder. */
    project: string;
    /** Default `TELL_EVERY_MS`. */
    everyMs?: number;
    now?: () => number;
    /** Timers, injected by the tests. */
    setTimer?: (run: () => void, ms: number) => unknown;
    clearTimer?: (timer: unknown) => void;
    /** Injected by the tests: `messages.tell`. Default `askHost`. */
    send?: (params: {
        to: {
            place: MessagePlace;
        };
        body: string;
        kind?: 'note' | 'report';
        thread?: string;
    }) => Promise<AskedHost<'messages.tell'>>;
    log?: (line: string) => void;
}
export interface PlaceTeller {
    /**
     * Tell every agent session at `place` something. The first news to a place in a minute goes at once
     * (`sent`); what follows within the minute is held (`held`) and goes as ONE digest when the minute is
     * up — never more than one message from this module to a place a minute.
     */
    tell(place: MessagePlace, body: string, options?: {
        kind?: 'note' | 'report';
        thread?: string;
    }): Promise<'sent' | 'held' | 'declined'>;
    /** Send what is held now, whatever the minute says (a module shutting down). */
    flush(): Promise<void>;
    stop(): void;
}
/** 2.75.0. Held news as one message: each on its own line, at most `LIMITS.MESSAGE_BODY` characters. One item is itself. */
export declare function tellDigest(bodies: readonly string[]): string;
/**
 * 2.75.0. A module's way to push news to the agent sessions working at a place — an epic, some of its
 * parts, a kehikko — rather than only the session that asked (`messages.notify`): `messages.tell`
 * through `askHost`, kept to one message per place a minute from this module, what comes faster merged
 * into one digest (`tellDigest`). The host bounds it per receiving session too (`LIMITS.TELLS_PER_MINUTE`).
 *
 *     const teller = placeTeller({ module: ID, project })
 *     await teller.tell({ epic: 'auth' }, 'The review of auth.ts finished: 3 comments.')
 */
export declare function placeTeller(options: PlaceTellerOptions): PlaceTeller;
export {};
