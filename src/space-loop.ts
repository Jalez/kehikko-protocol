import { z } from './zod.js'

import { EPIC_SLUG, MODULE_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { planAsideSchema, planDoneSchema, planMarkSchema, type PlanDone } from './plan.js'
import { spaceIdsOf, type SpaceLike } from './spaces.js'
import { spaceRefSchema, type SpaceRef } from './subtree.js'
import { turnOf, type TurnInput } from './step-status.js'

/**
 * 2.138.0. ONE LOOP AT EVERY DEPTH. A step is a child space: a parent space starts work in its children, each in its
 * own worktree, and whose turn a child has is read from that child's own facts. There is no step key apart from
 * space ids (`[]` is Root), and no rule here has a branch for Root, the top level or any depth.
 *
 * - **A space's own facts** (`spaceOwnSchema`): its Done when, the person's done mark, set aside, and its kind. A
 *   planner keeps them for the space they are about, in that space's own folder, beside its plan:
 *   `<space>/modules/<m>/steps.json` holds `{ version, module, plan?, own? }` (`writeSpaceOwn`, `readSpacePlans` in
 *   `/serve`). A plan's steps that no start made a space of yet are the planner's loose steps.
 * - **Which space a method asks about** (`stepsSpaceParams`, `spaceOfAsk`): `steps.list` and `steps.status` take
 *   `space`; `epic` is its older spelling, read as `[epic]`.
 * - **Whose turn a child has** (`spaceTurnOf`): `turnOf`, the one rule, over the child's own facts and what is live.
 * - **Starting work in a space** (`agent.tasks.start { space }`): `step` is its older spelling, which a host turns
 *   into the step's space. `startSpaceOf` reads which one a body says.
 * - **The record is one per space** (`record.add` / `record.read` take `space`; `step` is the older spelling).
 *
 * Design notes: docs/space-loop.md.
 */

/** A space's kind, as a planner says it: one short word ("feature", "fix", "research"). Words only; it allows nothing. */
export const SPACE_KIND = /^[a-z][a-z0-9-]{0,31}$/

/**
 * What a space holds of its own in a planner's file: the outcomes that say what it is for (`doneWhen`), the person's
 * done mark (`marked`), set aside (`aside`) and its kind. The same at every depth. Read leniently (`spaceOwnIn`): a
 * field that does not parse is dropped, never the rest.
 */
export const spaceOwnSchema = z.object({
  doneWhen: z
    .array(planDoneSchema)
    .max(LIMITS.PLAN_DONE)
    .refine((list) => new Set(list.map((one) => one.id)).size === list.length, { message: 'two outcomes of one space cannot share an id' })
    .optional(),
  marked: planMarkSchema.optional(),
  aside: planAsideSchema.optional(),
  kind: z.string().regex(SPACE_KIND).optional(),
})
export type SpaceOwn = z.infer<typeof spaceOwnSchema>
export type SpaceOwnInput = z.input<typeof spaceOwnSchema>

/** A space's own facts out of anything: each field that parses, the rest left out; null for a non-object. Never throws. */
export function spaceOwnIn(raw: unknown): SpaceOwn | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const given = raw as Record<string, unknown>
  const out: SpaceOwn = {}
  if (Array.isArray(given.doneWhen)) {
    const list: PlanDone[] = []
    for (const one of given.doneWhen) {
      if (list.length >= LIMITS.PLAN_DONE) break
      const read = planDoneSchema.safeParse(one && typeof one === 'object' ? { ...one, done: (one as { done?: unknown }).done === true } : one)
      if (read.success && !list.some((had) => had.id === read.data.id)) list.push(read.data)
    }
    out.doneWhen = list
  }
  const marked = planMarkSchema.safeParse(given.marked)
  if (marked.success) out.marked = marked.data
  const aside = planAsideSchema.safeParse(given.aside)
  if (aside.success) out.aside = aside.data
  if (typeof given.kind === 'string' && SPACE_KIND.test(given.kind)) out.kind = given.kind
  return out
}

/* ---------------------------------------------------------------- which space a method asks about */

/**
 * The params of `steps.list` and `steps.status` (2.138.0): the space asked about, at any depth (`[]` is Root), or
 * the older `epic`, read as `[epic]`. Exactly one.
 */
export const stepsSpaceParams = z
  .object({
    space: spaceRefSchema.optional(),
    /** The older spelling of `space: [epic]`. */
    epic: z.string().regex(EPIC_SLUG, 'an epic slug is lowercase letters, digits and dashes').optional(),
  })
  .refine((asked) => (asked.space === undefined) !== (asked.epic === undefined), { message: 'name the space (or, older, the epic): exactly one' })
export type StepsSpaceParams = z.infer<typeof stepsSpaceParams>

/** The space a `{ space }` or older `{ epic }` names, as ids (`[]` is Root); null when it names neither. Pure. */
export function spaceOfAsk(params: { space?: readonly string[] | null; epic?: string | null } | null | undefined): SpaceRef | null {
  if (!params) return null
  if (Array.isArray(params.space)) return [...params.space]
  if (typeof params.epic === 'string' && params.epic) return [params.epic]
  return null
}

/** The key a host files something of one space under, within a project: its ids joined by `/`, `''` for Root. Pure. */
export const spaceKeyOf = (space: SpaceLike | null | undefined): string => spaceIdsOf(space).join('/')

/** The space a key names: the inverse of `spaceKeyOf`. Pure. */
export const spaceOfKey = (key: string): SpaceRef => (key === '' ? [] : key.split('/'))

/* ---------------------------------------------------------------- whose turn a child has */

/** What `spaceTurnOf` reads for one space: its own facts (`own`), and what is live, as for `turnOf`. */
export interface SpaceTurnInput extends Omit<TurnInput, 'marked' | 'aside'> {
  own?: Pick<SpaceOwn, 'marked' | 'aside'> | null
}

/** Whose turn a space is, from its own facts and what is live: THE rule (`turnOf`), the same at every depth. Pure. */
export function spaceTurnOf(input: SpaceTurnInput): ReturnType<typeof turnOf> {
  return turnOf({ marked: input.own?.marked ?? null, aside: input.own?.aside ?? null, refs: input.refs, runs: input.runs, holds: input.holds, ...(input.decisions ? { decisions: input.decisions } : {}) })
}

/* ---------------------------------------------------------------- starting work in a space */

/** What a start, a stop or a record names: a space (`[]` is Root), or, older, a step of a plan. */
export type SpaceOrStep = { space: SpaceRef } | { step: { module?: string; epic: string; id: string } }

/**
 * Which a body names (`agent.tasks.start`, `record.add`, `record.read`): its `space`, else its older `step`; null
 * when it names neither. A host turns a step into the step's space; nothing else reads the step. Pure.
 */
export function startSpaceOf(body: Record<string, unknown> | null | undefined): SpaceOrStep | null {
  if (!body) return null
  const space = spaceRefSchema.safeParse(body.space)
  if (body.space !== undefined && space.success) return { space: space.data }
  const step = body.step
  if (step && typeof step === 'object' && typeof (step as { epic?: unknown }).epic === 'string' && typeof (step as { id?: unknown }).id === 'string') {
    const { module, epic, id } = step as { module?: unknown; epic: string; id: string }
    return { step: { ...(typeof module === 'string' && MODULE_ID.test(module) ? { module } : {}), epic, id } }
  }
  return null
}

/* ---------------------------------------------------------------- an agent's changes (Jalez/kehikko-protocol#181) */

/**
 * 2.138.0. How an agent's change lands, the person's one setting per project: at once, each with a Take back
 * (`land`, the default), or proposed first, for the person to accept (`ask`). The words are said here once; a
 * host tells a door which holds for a conversation (`DoorPlace.changes`) and a door that changes something
 * proposes instead under `ask`.
 */
export const AGENT_CHANGES = {
  land: 'Agents’ changes land at once, each with a Take back.',
  ask: 'Ask before agents change things.',
} as const
export type AgentChanges = keyof typeof AGENT_CHANGES
export const AGENT_CHANGES_NAMES = Object.keys(AGENT_CHANGES) as AgentChanges[]
/** The setting's name, as a host keeps it per project, and its label as the person reads it. */
export const AGENT_CHANGES_SETTING = { key: 'agentChanges', label: 'Ask before agents change things', default: 'land' as AgentChanges } as const

/** Whether an agent's change lands now (`land`) rather than being proposed first. Anything but `ask` lands: the default. Pure. */
export const changeLands = (setting: unknown): boolean => setting !== 'ask'

/* ---------------------------------------------------------------- Take back, through the host */

const RECORD_OP = new RegExp(`^[A-Za-z0-9_.:-]{1,${LIMITS.RECORD_ID}}$`)

/** What the host posts to `changes.takeBack`: the project's folder, the space the row is on, the row's `takeBack.op`, the row's id. */
export const takeBackParams = z.object({
  project: z.string().min(1).max(LIMITS.PATH),
  space: spaceRefSchema,
  op: z.string().regex(RECORD_OP),
  row: z.string().regex(RECORD_OP),
})
export type TakeBackParams = z.infer<typeof takeBackParams>

/**
 * What came of a take back: `taken-back`; `refused`, with why in words (something now depends on it); `gone`, it was
 * undone already or the module no longer knows the op. A host adds a `changed` row saying so.
 */
export const TAKE_BACK_OUTCOMES = ['taken-back', 'refused', 'gone'] as const
export type TakeBackOutcome = (typeof TAKE_BACK_OUTCOMES)[number]
export const takeBackResult = z
  .object({ outcome: z.enum(TAKE_BACK_OUTCOMES), why: z.string().max(LIMITS.REASON).default('') })
  .refine((result) => result.outcome !== 'refused' || result.why.trim() !== '', { message: 'a refusal says why', path: ['why'] })
export type TakeBackResult = z.infer<typeof takeBackResult>

/** The words a host says of a take back it answers itself, before any module is asked. */
export const TAKE_BACK_SAYS = {
  noRow: 'Nothing was taken back: that row is not on this space’s record.',
  notChange: 'Nothing was taken back: only a change an agent made, with a Take back, is taken back.',
  noModule: 'Nothing was taken back: the module that made the change does not take changes back, or is not running.',
  done: (what: string) => `Taken back: ${what}`,
  refused: (why: string) => `Not taken back: ${why}`,
} as const
