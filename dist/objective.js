import { z } from './zod.js';
import { LIMITS } from './limits.js';
import { KEHIKKO_KEY } from './ids.js';
import { ref } from './fragments.js';
import { trackerRowSchema } from './tracker.js';
const id = /*#__PURE__*/ z.string().min(1).max(80);
const reason = /*#__PURE__*/ z.string().max(LIMITS.REASON);
const states = ['met', 'unmet', 'unknown', 'human'];
/** 2.213.0. Only a fresh press in the holder's page. The host supplies the place and authority. */
export const objectiveControlParams = /*#__PURE__*/ z.discriminatedUnion('action', [
    /*#__PURE__*/ z.object({
        action: /*#__PURE__*/ z.literal('start'),
        overrides: /*#__PURE__*/ z.object({ mr: /*#__PURE__*/ id.optional(), pr: /*#__PURE__*/ id.optional() }).strict().optional(),
    }).strict(),
    /*#__PURE__*/ z.object({ action: /*#__PURE__*/ z.enum(['pause', 'resume', 'stop']) }).strict(),
]);
/** The host's last check of the person's open changes in this space and its descendants. */
export const objectiveStatus = /*#__PURE__*/ z.object({
    state: /*#__PURE__*/ z.enum(['off', 'active', 'paused']),
    checkedAt: /*#__PURE__*/ z.string().datetime({ offset: true }).optional(),
    items: /*#__PURE__*/ z.array(/*#__PURE__*/ z.object({ ref, state: /*#__PURE__*/ z.enum([...states, 'blocked', 'working']), reason })).max(LIMITS.TRACKER_ROWS),
});
/** Read-only POST to checklist.holder forRef.evaluate. Absent override uses the project choice. */
export const checklistEvaluateParams = /*#__PURE__*/ z.object({
    project: /*#__PURE__*/ z.string().min(1).max(LIMITS.PATH),
    kehikko: /*#__PURE__*/ z.string().regex(KEHIKKO_KEY),
    row: trackerRowSchema,
    override: /*#__PURE__*/ id.optional(),
});
/** Null means no selected list. Neither missing evidence nor a human judgment is a repair request. */
export const checklistEvaluation = /*#__PURE__*/ z.object({
    checklist: /*#__PURE__*/ id.nullable(),
    items: /*#__PURE__*/ z.array(/*#__PURE__*/ z.object({ id, state: /*#__PURE__*/ z.enum(states), reason })),
});
