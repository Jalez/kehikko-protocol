import { hostTooOld } from '../fit.js';
import { LIMITS } from '../limits.js';
import { TOOL_REPORT_EVERY_MS } from '../tool-reports.js';
import { askHost } from './ask.js';
import { DELIVERY_SAFETY_MS } from './messages.js';
/**
 * The first call is reported at once and everything after it once in `everyMs`, all sessions in one question, each with
 * its latest only; the last call before a silence is always sent. A question that fails is asked again with what is
 * latest then, after a wait that doubles up to `DELIVERY_SAFETY_MS`. A host older than the method is asked once: it
 * keeps the rule it had. Never throws.
 */
export function toolReporter(options) {
    const now = options.now ?? Date.now;
    const asker = options.asker ?? askHost;
    const every = options.everyMs ?? TOOL_REPORT_EVERY_MS;
    /* The calls known to be running, by session: two can overlap, and one that ended does not end the other. */
    const running = new Map();
    const waiting = new Map();
    /* In the question being asked now; a session that ended meanwhile is taken off, so a failure does not bring it back. */
    const sent = new Map();
    let timer = null;
    let nextAt = 0;
    let failures = 0;
    let asking = false;
    let off = false;
    const plan = () => {
        if (off || asking || timer || waiting.size === 0)
            return;
        timer = setTimeout(() => void send(), Math.max(0, nextAt - now()));
        timer.unref?.();
    };
    const failed = () => {
        failures += 1;
        /* A later call of the session is already waiting: that one is the one to send. */
        for (const [token, one] of sent)
            if (!waiting.has(token))
                waiting.set(token, one);
    };
    const send = async () => {
        timer = null;
        const some = [...waiting.values()].slice(0, LIMITS.SESSION_MODULES);
        if (some.length === 0)
            return;
        asking = true;
        for (const one of some) {
            waiting.delete(one.token);
            sent.set(one.token, one);
        }
        const said = await asker('sessions.tools', { reports: some }, { module: options.module }).catch(() => null);
        asking = false;
        if (said?.ok)
            failures = 0;
        else if (said && (hostTooOld(said) || said.reason === 'unknown-method'))
            stop();
        else
            failed();
        sent.clear();
        nextAt = now() + Math.min(every * 2 ** failures, Math.max(every, DELIVERY_SAFETY_MS));
        plan();
    };
    const stop = () => {
        off = true;
        if (timer)
            clearTimeout(timer);
        timer = null;
        waiting.clear();
        running.clear();
    };
    /** Where the session stands after this call: `pre` while any of its calls runs. */
    const phaseAfter = (token, phase, call) => {
        if (call === undefined)
            return phase;
        const open = running.get(token) ?? new Set();
        if (phase === 'pre')
            open.add(call);
        else
            open.delete(call);
        if (open.size)
            running.set(token, open);
        else
            running.delete(token);
        return open.size ? 'pre' : 'post';
    };
    return {
        note(token, phase, call) {
            if (off)
                return;
            waiting.set(token, { token, at: now(), phase: phaseAfter(token, phase, call) });
            plan();
        },
        ended(token) {
            running.delete(token);
            waiting.delete(token);
            sent.delete(token);
        },
        stop,
    };
}
