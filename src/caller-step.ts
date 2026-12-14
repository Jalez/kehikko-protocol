import { z } from './zod.js'

import { MODULE_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { plainWords } from './plain.js'
import { taskStepSchema, type TaskStep } from './services.js'
import { RECORD_ID, sameStep, takeBackSchema, type RecordEntry } from './step-record.js'
import type { DoorPlace } from './door.js'
import { sameSpace } from './subtree.js'

/**
 * 2.124.0. Door tools that act on the CALLING conversation's own step. A conversation started for a step
 * (`agent.tasks.start { step }`) says things about its step with no ids to name: link this merge request, note
 * this, tick this Done when, I'm done, make a follow-up step. Such a tool is marked `acts: 'caller-step'` where
 * its door lists it, and:
 *
 * - **The caller's place token is the authority.** The token names the conversation, and the host's record of
 *   the start names its step (`DoorPlace.step`). The tool acts on that step only, never on a step the call
 *   names: a call that names another is refused, in words (`CALLER_STEP_SAYS.notYours`), and nothing is done.
 *   Without a step on the token, it refuses in words too (`noPlace`, `noStep`).
 * - **It is listed only to callers it can serve**: a door lists it only when the token on its URL names a place
 *   with a step (`toolsForCaller`). A conversation is given a step when it is started, never later, so a caller
 *   without one has nothing such a tool could do.
 * - **Each tool that changes something answers a change with a Take back** (`stepChangeSchema`, the shape of
 *   Jalez/kehikko-protocol#181) and adds a row to the step's record (`changeEntry`, then `record.add` with the
 *   caller's token, which the host holds to the same step).
 *
 * Shapes and pure functions; resolving the token is `resolveCallerStep` in `/serve`, and the check every door
 * that lists such a tool runs is `expectCallerStepConformance` in `/testing`. Design notes: docs/step-record.md.
 */

/** What a door tool may say it acts on, beside what its arguments name, each with what it means. */
export const TOOL_ACTS = {
  'caller-step': 'The step the calling conversation was started for, named by its place token alone, never by the call.',
  /** 2.126.0 (`caller-draft.ts`). */
  'caller-draft': 'The draft the calling conversation was started to prepare, named by its place token alone, never by the call.',
  /** 2.138.0. A step is a child space: the same rule, keyed by the space (`callerSpaceOf`). */
  'caller-space': 'The space the calling conversation was started in, named by its place token alone, never by the call.',
} as const
export type ToolAct = keyof typeof TOOL_ACTS
export const TOOL_ACT_NAMES = Object.keys(TOOL_ACTS) as ToolAct[]

/** The mark, as a tool carries it: `{ name, …, acts: CALLER_STEP }`. */
export const CALLER_STEP = 'caller-step' satisfies ToolAct

/** Whether a tool, as its door lists it, acts on its caller's own step. */
export const actsOnCallerStep = (tool: { acts?: unknown } | null | undefined): boolean => tool?.acts === CALLER_STEP

/**
 * The tools a door lists to one caller: every tool, but a caller-step tool only when the caller's place (from
 * the token on the door's URL) has a step. Order kept. Pure.
 *
 * 2.126.0: a caller-draft tool only when the place has a draft of THIS module's (`module`, the door's own id; without
 * it, any draft); and to a caller that only reads (`place.prepare`), only the tools that say `readOnlyHint: true`.
 */
export function toolsForCaller<T extends { acts?: unknown; annotations?: unknown }>(tools: readonly T[], place: Pick<DoorPlace, 'step' | 'draft' | 'prepare' | 'startedIn'> | null | undefined, module?: string): T[] {
  const served = !!place?.step
  const drafted = !!place?.draft && (module === undefined || place.draft.module === module)
  /* 2.138.0: a caller-space tool only when the host started the caller in a space. */
  const placed = Array.isArray(place?.startedIn)
  return tools.filter((tool) => (served || !actsOnCallerStep(tool)) && (drafted || tool.acts !== 'caller-draft') && (placed || tool.acts !== CALLER_SPACE) && (!place?.prepare || onlyReads(tool)))
}

/** 2.126.0. Whether a tool, as its door lists it, says it only reads: `annotations: { readOnlyHint: true }`, and nothing less. */
export function onlyReads(tool: { annotations?: unknown } | null | undefined): boolean {
  const said = tool?.annotations
  return !!said && typeof said === 'object' && (said as { readOnlyHint?: unknown }).readOnlyHint === true
}

/** The arguments that would name a step. A caller-step tool takes none of them; a call that names another step than the token's is refused. */
export const CALLER_STEP_NAMING = ['step', 'epic'] as const

/** Why a caller-step tool refused: no place for the call, a place with no step, or a call naming another step. */
export const CALLER_STEP_REFUSALS = ['no-place', 'no-step', 'not-yours'] as const
export type CallerStepRefusal = (typeof CALLER_STEP_REFUSALS)[number]

/**
 * What a caller-step tool says when it does nothing, in one wording for every module. Each says that nothing
 * was done, and what to do instead.
 */
export const CALLER_STEP_SAYS = {
  noPlace:
    'This tool acts on the step this conversation was started for, and Kehikot does not know this conversation, so it has no step to act on. Nothing was done.',
  noStep:
    'This conversation was not started for a step, so there is no step of its own for this tool to act on. Nothing was done. Ask the person to start a conversation for the step from its page.',
  notYours: (step: TaskStep): string =>
    `This tool acts only on this conversation's own step (${step.id} in ${step.epic}), never on a step named in the call. Nothing was done. Call it again without naming a step.`,
} as const

/** The step a caller-step call acts on, or why it does nothing. */
export type CallerStep =
  | { ok: true; step: TaskStep; project: string; conversation: string | null; token: string | null }
  | { ok: false; refused: CallerStepRefusal; why: string }

const named = (value: unknown): boolean => value !== undefined && value !== null && value !== ''

/**
 * THE RULE: what a caller-step call acts on. `place` is what the host answered for the caller's token (`hostPlace`),
 * null when the call carried none or the host does not know it. The step is the place's — the host's record of
 * the start — and nothing else: a `step` argument that is not that step, or an `epic` argument that is not its
 * epic, refuses the call. Pure.
 */
export function callerStepOf(place: DoorPlace | null | undefined, args: Record<string, unknown> | null | undefined = {}): CallerStep {
  if (!place) return { ok: false, refused: 'no-place', why: CALLER_STEP_SAYS.noPlace }
  const step = place.step
  if (!step) return { ok: false, refused: 'no-step', why: CALLER_STEP_SAYS.noStep }
  const given = args && typeof args === 'object' && !Array.isArray(args) ? args : {}
  const askedStep = Object.hasOwn(given, 'step') ? given.step : undefined
  if (named(askedStep)) {
    const read = taskStepSchema.safeParse(askedStep)
    const sameId = typeof askedStep === 'string' && askedStep === step.id
    if (!sameId && !(read.success && sameStep(read.data, step))) return { ok: false, refused: 'not-yours', why: CALLER_STEP_SAYS.notYours(step) }
  }
  const askedEpic = Object.hasOwn(given, 'epic') ? given.epic : undefined
  if (named(askedEpic) && askedEpic !== step.epic) return { ok: false, refused: 'not-yours', why: CALLER_STEP_SAYS.notYours(step) }
  return { ok: true, step, project: place.project, conversation: place.conversation ?? null, token: place.token }
}

/* ------------------------------------------------------------------------ *
 * The caller's own space (2.138.0)
 * ------------------------------------------------------------------------ */

/** 2.138.0. The mark of a tool that acts on the space its caller was started in: `{ name, …, acts: CALLER_SPACE }`. */
export const CALLER_SPACE = 'caller-space' satisfies ToolAct

/** 2.138.0. The arguments that would name a space. A caller-space tool takes none of them; a call naming another space is refused. */
export const CALLER_SPACE_NAMING = ['space', 'step', 'epic'] as const

/** 2.138.0. What a caller-space tool says when it does nothing: the same words for every module, at every depth. */
export const CALLER_SPACE_SAYS = {
  noPlace: 'This tool acts on the space this conversation was started in, and Kehikot does not know this conversation, so it has no space to act on. Nothing was done.',
  noSpace: 'Kehikot did not start this conversation in a space, so there is no space of its own for this tool to act on. Nothing was done. Ask the person to start work in the space from its page, or its parent space’s conversation to start it there.',
  notYours: (space: readonly string[]): string =>
    `This tool acts only on the space this conversation was started in (${space.length ? space.join('/') : 'Root'}), never on a space named in the call. Nothing was done. Call it again without naming a space.`,
} as const

/** 2.138.0. The space a caller-space call acts on, or why it does nothing. */
export type CallerSpace =
  | { ok: true; space: string[]; project: string; conversation: string | null; token: string | null; changes: 'land' | 'ask' }
  | { ok: false; refused: CallerStepRefusal; why: string }

/**
 * 2.138.0. THE RULE for a caller-space call: the space is the one the host's record of the start names
 * (`DoorPlace.startedIn`), and nothing else — a `space` argument naming another space, or a `step`/`epic` argument,
 * refuses the call in words. The same at every depth, Root included. Pure.
 */
export function callerSpaceOf(place: DoorPlace | null | undefined, args: Record<string, unknown> | null | undefined = {}): CallerSpace {
  if (!place) return { ok: false, refused: 'no-place', why: CALLER_SPACE_SAYS.noPlace }
  const space = place.startedIn
  if (!Array.isArray(space)) return { ok: false, refused: 'no-step', why: CALLER_SPACE_SAYS.noSpace }
  const given = args && typeof args === 'object' && !Array.isArray(args) ? args : {}
  const asked = Object.hasOwn(given, 'space') ? given.space : undefined
  if (named(asked)) {
    const ids = typeof asked === 'string' ? asked.split('/').filter(Boolean) : Array.isArray(asked) ? asked : null
    if (!ids || !sameSpace(ids as string[], space)) return { ok: false, refused: 'not-yours', why: CALLER_SPACE_SAYS.notYours(space) }
  }
  if (named(Object.hasOwn(given, 'step') ? given.step : undefined) || named(Object.hasOwn(given, 'epic') ? given.epic : undefined)) {
    return { ok: false, refused: 'not-yours', why: CALLER_SPACE_SAYS.notYours(space) }
  }
  return { ok: true, space: [...space], project: place.project, conversation: place.conversation ?? null, token: place.token, changes: place.changes === 'ask' ? 'ask' : 'land' }
}

/* ------------------------------------------------------------------------ *
 * The change it made
 * ------------------------------------------------------------------------ */

const what = z
  .string()
  .trim()
  .min(1)
  .max(LIMITS.RECORD_TEXT)
  .refine((text) => !/[\u0000-\u001f\u007f\u2028\u2029]/.test(text) && plainWords(text) === text, { message: 'one line of text, as it is read' })

/**
 * One change an agent made through a door (the shape of Jalez/kehikko-protocol#181): its `id`, the `module`
 * whose door made it, `what` it was in one line in the module's words ("Linked !81"), when, by which
 * conversation, and how it is taken back when it can be. A caller-step tool that changes something answers it
 * in `structuredContent.change`, and adds it to the step's record (`changeEntry`). Text, never markup.
 */
export const stepChangeSchema = z.object({
  id: z.string().regex(RECORD_ID),
  module: z.string().regex(MODULE_ID),
  what,
  at: z.string().datetime({ offset: true }),
  by: z.object({ module: z.string().regex(MODULE_ID), session: z.string().trim().min(1).max(LIMITS.TITLE).optional().catch(undefined) }),
  takeBack: takeBackSchema.optional().catch(undefined),
})
export type StepChange = z.infer<typeof stepChangeSchema>

/**
 * A caller-step tool's `structuredContent`: the step it acted on, the change it made (absent for one that only
 * read or said something), and the id of the row it added to the step's record (null when the host did not take
 * it, say an older host). Other fields pass through.
 */
export const callerStepAnswerSchema = z
  .object({
    step: taskStepSchema,
    change: stepChangeSchema.optional().catch(undefined),
    row: z.string().regex(RECORD_ID).nullable().default(null),
  })
  .passthrough()
export type CallerStepAnswer = z.infer<typeof callerStepAnswerSchema>

/** The record row a change is: a `changed` row saying `what`, with its Take back, in the conversation that made it. Pure. */
export function changeEntry(change: Pick<StepChange, 'what' | 'takeBack' | 'by'>): RecordEntry {
  return {
    kind: 'changed',
    text: change.what,
    ...(change.takeBack ? { takeBack: change.takeBack } : {}),
    ...(change.by.session ? { session: change.by.session } : {}),
  }
}
