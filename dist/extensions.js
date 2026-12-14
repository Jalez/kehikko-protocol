import { z } from './zod.js';
import { LIMITS } from './limits.js';
import { EPIC_SLUG } from './ids.js';
import { placeSchema, ref } from './fragments.js';
/**
 * The extension formats modules agree on: named, versioned payload shapes such as
 * `kehikot.notifications@1`. The version is part of the name, and an `@1` payload's fields never change.
 * Design notes: docs/extensions.md.
 */
/**
 * An epic slug, since everything here is filed against one. Restated here because `events.emit`
 * carries its slug inside a payload, which the bridge's own slug check does not see.
 */
const epic = /*#__PURE__*/ z.string().regex(EPIC_SLUG, 'an epic slug is lowercase letters, digits and dashes');
/** A reference like `gh#41`. The same bound wherever one appears. */
const refs = /*#__PURE__*/ z.array(ref).max(LIMITS.REFS).default([]);
/**
 * `kehikot.notifications@1` — a line on a notification panel: what happened, and on which work
 * (`refs`). There is no field for who sent it, and there must never be: the side doing the showing
 * states the by-line.
 */
export const notificationPayload = /*#__PURE__*/ z.object({
    epic,
    message: /*#__PURE__*/ z.string().min(1).max(LIMITS.MESSAGE),
    level: /*#__PURE__*/ z.enum(['info', 'attention', 'done', 'blocked']).default('info'),
    refs,
    step: /*#__PURE__*/ z.number().int().min(1).optional(),
    /**
     * 1.4.0. Where a press on this line goes, more exactly than `epic` alone: parts to pick out
     * (`context.parts` ids) and the kehikko to be on (its `key`). A panel answers a press with
     * `view.goto` carrying the same three. Optional: a line without it goes to its epic as before, and
     * a reader before 1.4.0 strips it.
     */
    place: /*#__PURE__*/ placeSchema.optional(),
});
/**
 * `kehikot.calls@1` — one call somebody made, whether or not the host made it: a module reporting
 * its own traffic. Reported, not intercepted; whether a row was reported or observed is stated by
 * the recorder and is not a field here.
 */
export const callPayload = /*#__PURE__*/ z.object({
    /** What was called, as a person would name it: `api.github.com`, `tectonic`. */
    target: /*#__PURE__*/ z.string().min(1).max(LIMITS.PROJECT),
    ok: /*#__PURE__*/ z.boolean(),
    /** How long it took. Bounded at an hour, which is longer than anything worth charting. */
    ms: /*#__PURE__*/ z.number().int().min(0).max(3_600_000),
    /** Optional, for a call that concerns particular work. */
    refs,
    /** Free, short, and only worth showing when the call failed. */
    why: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).default(''),
});
/**
 * The formats this version of the protocol describes. A plain object: look names up with `known()`
 * or `Object.hasOwn`, never `EXTENSIONS[name]`. A host may know formats that are not in here, but
 * must not accept a payload for a name it cannot check.
 */
export const EXTENSIONS = {
    'kehikot.notifications@1': {
        about: 'Say what it did, and on which issues or changes — a line on a notification panel.',
        payload: notificationPayload,
    },
    'kehikot.calls@1': {
        about: 'Report the calls it makes to the outside, so an activity chart covers more than the host.',
        payload: callPayload,
    },
};
export const EXTENSION_NAMES = /*#__PURE__*/ Object.keys(EXTENSIONS);
/**
 * A name this version of the protocol can check, which is the only kind worth accepting. Exact:
 * the name as `EXTENSIONS` spells it.
 */
export function known(extension) {
    return Object.hasOwn(EXTENSIONS, extension);
}
/**
 * The schema for one extension, or `undefined` for a name this version does not know. A reading,
 * not a router: delivery, to whom and under whose name, belongs to whoever is delivering.
 */
export function schemaFor(extension) {
    return Object.hasOwn(EXTENSIONS, extension) ? EXTENSIONS[extension]?.payload : undefined;
}
