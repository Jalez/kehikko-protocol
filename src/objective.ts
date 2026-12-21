import { z } from './zod.js'
import { LIMITS } from './limits.js'
import { KEHIKKO_KEY } from './ids.js'
import { ref } from './fragments.js'
import { trackerRowSchema } from './tracker.js'

const id = z.string().min(1).max(80)
const reason = z.string().max(LIMITS.REASON)
const states = ['met', 'unmet', 'unknown', 'human'] as const

/** 2.213.0. Only a fresh press in the holder's page. The host supplies the place and authority. */
export const objectiveControlParams = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('start'),
    overrides: z.object({ mr: id.optional(), pr: id.optional() }).strict().optional(),
  }).strict(),
  z.object({ action: z.enum(['pause', 'resume', 'stop']) }).strict(),
])
export type ObjectiveControlParams = z.infer<typeof objectiveControlParams>

/** The host's last check of the person's open changes in this space and its descendants. */
export const objectiveStatus = z.object({
  state: z.enum(['off', 'active', 'paused']),
  checkedAt: z.string().datetime({ offset: true }).optional(),
  items: z.array(z.object({ ref, state: z.enum([...states, 'blocked', 'working']), reason })).max(LIMITS.TRACKER_ROWS),
})
export type ObjectiveStatus = z.infer<typeof objectiveStatus>

/** Read-only POST to checklist.holder forRef.evaluate. Absent override uses the project choice. */
export const checklistEvaluateParams = z.object({
  project: z.string().min(1).max(LIMITS.PATH),
  kehikko: z.string().regex(KEHIKKO_KEY),
  row: trackerRowSchema,
  override: id.optional(),
})
export type ChecklistEvaluateParams = z.infer<typeof checklistEvaluateParams>

/** Null means no selected list. Neither missing evidence nor a human judgment is a repair request. */
export const checklistEvaluation = z.object({
  checklist: id.nullable(),
  items: z.array(z.object({ id, state: z.enum(states), reason })),
})
export type ChecklistEvaluation = z.infer<typeof checklistEvaluation>
