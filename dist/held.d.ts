import { z } from './zod.js';
/**
 * 2.195.0. What a restart of a module would end NOW.
 *
 * `holds: ['live-sessions']` in a manifest (`abilities.ts`) says what a module CAN hold, and is as true with
 * no session open as with ten. A host that put an automatic update off on that word alone put it off
 * until the app restarted. So a module that says it also answers `GET HELD_PATH` on its own origin with
 * `{ sessions, busy }`, and a host updates it once `busy` is 0. Counts only: no title, no id, no folder, so
 * any caller on this computer may read it.
 *
 * A module without the route is an older one: a host never takes that for "nothing held".
 */
export declare const HELD_PATH = "/api/kehikot/held";
/** `sessions`: shells and conversations running in the module's own process. `busy`: those not to be ended now (`heldOf`). */
export declare const heldSchema: z.ZodEffects<z.ZodObject<{
    sessions: z.ZodNumber;
    busy: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    busy: number;
    sessions: number;
}, {
    busy: number;
    sessions: number;
}>, {
    busy: number;
    sessions: number;
}, {
    busy: number;
    sessions: number;
}>;
export type Held = z.infer<typeof heldSchema>;
/** A module's answer, or null for anything that is not one. Never throws. */
export declare function heldIn(body: unknown): Held | null;
/** One running session, as its module knows it. */
export interface HeldSession {
    /** It runs on when the module's process ends (its program's own background): a restart ends only the view of it. */
    outlives?: boolean;
    /** Whether a turn, or a command in a shell, runs. Not said: not known, which counts as busy. */
    working?: boolean;
    /** It waits for the person: leave, an answer, a decision. */
    waits?: boolean;
    /** Text is typed into it and not sent. */
    typed?: boolean;
    /** Its own background work still running, and wakes it scheduled (as `keepsCutOffMark`). */
    waking?: number | null;
}
/**
 * THE RULE, the same for every module: one that outlives the module is not counted at all. The rest are
 * busy unless they are known to be idle with nothing to lose: no turn, nobody asked, nothing typed, nothing
 * running behind them. An idle conversation is resumed by its id when its place is next opened.
 */
export declare function heldOf(sessions: Iterable<HeldSession>): Held;
