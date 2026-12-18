import type { ServerAskRefusal } from '../server-ask.js';
import { FakeHeld } from './kehikot-held.js';
/**
 * 2.204.0, split out of `kehikot.ts`. The modules the stand-in Kehikot (`fakeKehikot`) knows, the passes it mints for
 * the calls it makes of them, and what goes between it and their servers besides questions: a module's notices to a
 * session (`messages.notify`, `messages.withdraw`) and an app restart a work queue holds (`holdRestart`,
 * `restart.release`). Each answer is held to the method's schema in this package. Node-only.
 */
/** A module the stand-in knows: its id and what its manifest declares; a served manifest is one. `origin`: where it serves, when it does. */
export interface FakeModule {
    id: string;
    name?: string;
    declares?: {
        uses?: readonly string[];
    } | null;
    services?: Record<string, unknown> | null;
    origin?: string | null;
}
/** A module's notice to a session (`messages.notify`): `handed` once the session was handed it, `withdrawn` once taken back. */
export interface FakeNotice {
    id: number;
    module: string;
    token: string;
    body: string;
    kind: 'note' | 'report' | null;
    key: string | null;
    handed: boolean;
    withdrawn: boolean;
}
/** What the stand-in answers one question with: the data, or a refusal as the host words it. */
export type Answer = {
    ok: true;
    data: unknown;
} | {
    ok: false;
    reason: 'unknown-module' | 'unknown-method' | 'failed' | 'silent';
    error: string;
    refused?: ServerAskRefusal;
};
export declare const ok: (data: unknown) => Answer;
export declare const failed: (error: string, refused?: ServerAskRefusal) => Answer;
export declare class FakeMessages extends FakeHeld {
    readonly modules: Map<string, FakeModule>;
    /** Every module's notice to a session, in order. */
    readonly notices: FakeNotice[];
    /** The restart a work queue holds now (`holdRestart`), and every release it was sent. */
    restart: {
        token: string;
        module: string;
        reason: 'app-update' | 'app-restart';
        label: string;
    } | null;
    readonly released: {
        token: string;
        go: boolean;
        outcome: string;
    }[];
    protected readonly passes: Set<string>;
    constructor(project: string, projectId: string, projectName: string, modules: readonly FakeModule[]);
    /** The session behind `token` is handed what it was sent (it came to its prompt): its notices can no longer be taken back. */
    hand(token: string): FakeNotice[];
    /** The notices the session behind `token` has, or will be handed: those not taken back. */
    toldTo(token: string): FakeNotice[];
    /** A pass this host vouches for once (`HOST_PASS_PATH`), as Kehikot mints one for each call it makes of a module. */
    mintPass(): string;
    /**
     * Kehikot asks the work queue to hold an app restart behind its runs (`work.queue`'s `hold`, as the host's "Restart to
     * update" does): the first module by id whose served manifest says it holds, at its `origin`. Held, it waits for
     * `restart.release`; `restart` says what is held.
     */
    holdRestart(why?: {
        reason?: 'app-update' | 'app-restart';
        label?: string;
    }): Promise<{
        held: boolean;
        ahead: number;
        why: string;
    }>;
    /** `messages.notify`: to the one session the token names, once per key. */
    protected notify(module: string, raw: Record<string, unknown>): Answer;
    /** `messages.withdraw`: the module's own notices to that session, only while it was not handed them. */
    protected withdraw(module: string, raw: Record<string, unknown>): Answer;
    /** `restart.release`: only the module holding the restart, with its token. */
    protected release(module: string, raw: Record<string, unknown>): Answer;
}
