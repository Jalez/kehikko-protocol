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
export const HELD_PATH = '/api/kehikot/held';
/** `sessions`: shells and conversations running in the module's own process. `busy`: those not to be ended now (`heldOf`). */
export const heldSchema = /*#__PURE__*/ z
    .object({ sessions: /*#__PURE__*/ z.number().int().min(0), busy: /*#__PURE__*/ z.number().int().min(0) })
    .refine((held) => held.busy <= held.sessions, { message: 'busy sessions are some of the sessions' });
/** A module's answer, or null for anything that is not one. Never throws. */
export function heldIn(body) {
    const read = heldSchema.safeParse(body);
    return read.success ? read.data : null;
}
/**
 * THE RULE, the same for every module: one that outlives the module is not counted at all. The rest are
 * busy unless they are known to be idle with nothing to lose: no turn, nobody asked, nothing typed, nothing
 * running behind them. An idle conversation is resumed by its id when its place is next opened.
 */
export function heldOf(sessions) {
    const held = { sessions: 0, busy: 0 };
    for (const one of sessions) {
        if (one.outlives)
            continue;
        held.sessions += 1;
        if (one.working !== false || one.waits || one.typed || (one.waking ?? 0) > 0)
            held.busy += 1;
    }
    return held;
}
