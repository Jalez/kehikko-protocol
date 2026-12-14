import { z } from './zod.js'

import { MODULE_ID, PROJECT_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { ORCHESTRATION, ORCHESTRATOR_SETTINGS } from './orchestrator.js'
import { SPACE_EDIT_OUTCOMES } from './space-map.js'
import { spaceIdsSchema, spaceRefSchema } from './spaces.js'

/**
 * 2.161.0. Space runs: the runs that spaces started, at work and waiting, as the host's orchestration holds them, for a
 * module to draw (a "Space runs" section, a map's marks on queued and running spaces). The host keeps the runs, the
 * queues and the limits and is their one writer; a module reads them here and never polls. Design notes:
 * docs/space-map.md#space-runs-21610.
 *
 * - `spaces.runs` (`spaces:read`): a read, from a page or a server naming its project. `space` asks for one space and
 *   its whole subtree (`inSubtree`), `[]` or absent for Root, the whole project: the one rule at every depth.
 * - `spaces.unqueue` (`spaces:links`): the person's cancel of ONE waiting start. From a page only, on the person's
 *   fresh press (`SPACE_PRESSED_METHODS`, `spacePressRefusal`); never from a server, so never for an agent.
 *
 * The host announces a change of anything `spaces.runs` answers with `CONTENT_SPACES` in `context.content`: a start
 * queued, started, cancelled or refused, a run ending, a limit changed.
 *
 * 2.168.0, every project at once: `spaces.runs { everywhere: true }` answers the runs of every project the host knows,
 * each run and waiting start marked with its `project`, and `projects` with each one's name and limits (the limits are
 * a project's own). Its news is `CONTENT_SPACES_EVERYWHERE`, which the host moves in the context of whatever project
 * is open whenever any project's runs change: a machine-wide view follows that, never a timer.
 */

/**
 * 2.168.0. The `source` in `context.content` when what `spaces.runs { everywhere: true }` answers may have changed: a
 * start queued, started, cancelled or refused, a run ending or a limit changed in ANY project the host knows. The host
 * moves it in every project's content, so a module showing every project's runs hears it whichever project is open.
 * `epic` null. Follow it with `contentStamp(content, { sources: [CONTENT_SPACES_EVERYWHERE] })`.
 */
export const CONTENT_SPACES_EVERYWHERE = 'spaces-everywhere'

/** A project's permanent id (`PROJECT_ID`), as `context.projectId` says it: what a run of a machine-wide answer is marked with. */
const projectId = z.string().regex(PROJECT_ID)

/** The id of a run at work (the host's start) or of a waiting start (its place in a queue), as the host makes it and takes it back. */
export const SPACE_RUN_ID = /^[A-Za-z0-9_-]{1,64}$/
const runId = z.string().regex(SPACE_RUN_ID)

/** A conversation's session id, as the host shows it. Lenient: only ever shown, or handed back to the host. */
const sessionId = z.string().min(1).max(128)

/** When something happened, as ISO 8601. */
const at = z.string().datetime({ offset: true })

/**
 * Who started a run or queued a start: the person (`module` null), or a space's conversation — the agent module it
 * runs in, its session, and the space it is the conversation of (`[]`: Root). `name`: the module's registered name as
 * the host stamps it, `''` for the person or when the host does not say.
 */
export const spaceRunBySchema = z.object({
  module: z.string().regex(MODULE_ID).nullable().default(null),
  session: sessionId.nullable().default(null),
  space: spaceRefSchema.nullable().default(null),
  name: z.string().max(LIMITS.NAME).catch('').default(''),
})
export type SpaceRunBy = z.infer<typeof spaceRunBySchema>

/**
 * One run at work: `id` (the host's start), the `space` it works in, its `title`, the agent `module` and `session` of
 * its conversation (null while it is still starting), `since` when it started, and `by` who started it.
 */
export const spaceRunSchema = z.object({
  id: runId,
  space: spaceIdsSchema,
  title: z.string().max(LIMITS.TITLE).catch(''),
  module: z.string().regex(MODULE_ID),
  session: sessionId.nullable().default(null),
  since: at,
  by: spaceRunBySchema.default({}),
  /** 2.168.0. The project it works in, in a machine-wide answer (`everywhere`); absent in one project's. */
  project: projectId.optional(),
})
export type SpaceRun = z.infer<typeof spaceRunSchema>

/**
 * Which of the person's limits a start waits for (`ORCHESTRATOR_SETTINGS`): runs at work at once (`at-work`), starts
 * in an hour (`starts-an-hour`), or how deep a tree may start (`depth`).
 */
export const SPACE_RUN_LIMITS = ['at-work', 'starts-an-hour', 'depth'] as const
export type SpaceRunLimit = (typeof SPACE_RUN_LIMITS)[number]

/** Why a start waits: the limit that is full, and how full — `count` of `of` (`3` of `3` at work). */
export const spaceRunWaitsSchema = z.object({
  limit: z.enum(SPACE_RUN_LIMITS),
  count: z.number().int().min(0).max(1_000_000),
  of: z.number().int().min(0).max(1_000_000),
})
export type SpaceRunWaits = z.infer<typeof spaceRunWaitsSchema>

/**
 * One start waiting in a queue: `id` (what `spaces.unqueue` takes), the `space` it would work in, its `title`, `queue`
 * the space whose conversation's queue it waits in (`[]`: Root), `place` its place in that line (1 is next), `since`
 * when it was queued, `waits` why, and `by` who queued it.
 */
export const spaceWaitingSchema = z.object({
  id: runId,
  space: spaceIdsSchema,
  title: z.string().max(LIMITS.TITLE).catch(''),
  queue: spaceRefSchema,
  place: z.number().int().min(1).max(ORCHESTRATION.QUEUED),
  since: at,
  waits: spaceRunWaitsSchema,
  by: spaceRunBySchema.default({}),
  /** 2.168.0. The project it would work in, in a machine-wide answer (`everywhere`); absent in one project's. */
  project: projectId.optional(),
})
export type SpaceWaiting = z.infer<typeof spaceWaitingSchema>

/** The person's limits as they are in force (`ORCHESTRATOR_SETTINGS`), and how many starts a queue holds at most (`ORCHESTRATION.QUEUED`). */
export const spaceRunLimitsSchema = z.object({
  atWork: z.number().int().min(ORCHESTRATOR_SETTINGS.atWork.min).max(ORCHESTRATOR_SETTINGS.atWork.max),
  startsAnHour: z.number().int().min(ORCHESTRATOR_SETTINGS.startsAnHour.min).max(ORCHESTRATOR_SETTINGS.startsAnHour.max),
  depth: z.number().int().min(ORCHESTRATOR_SETTINGS.depth.min).max(ORCHESTRATOR_SETTINGS.depth.max),
  queued: z.number().int().min(0).max(ORCHESTRATION.QUEUED),
})
export type SpaceRunLimits = z.infer<typeof spaceRunLimitsSchema>

/** How many runs or waiting starts one answer lists at most: every limit's most, many times over. */
const RUNS_MOST = 1_000

/** 2.168.0. How many projects a machine-wide answer lists at most. */
export const SPACE_RUNS_PROJECTS_MOST = 200

/** 2.168.0. One project of a machine-wide answer: its permanent id, its name as the host shows it, and its own limits. */
export const spaceRunsProjectSchema = z.object({
  id: projectId,
  name: z.string().max(LIMITS.NAME).catch(''),
  limits: spaceRunLimitsSchema,
})
export type SpaceRunsProject = z.infer<typeof spaceRunsProjectSchema>

/* ---------------------------------------------------------------- spaces.runs */

/**
 * `spaces.runs`: the runs of one space and its whole subtree; `[]` or absent is Root, the whole project. 2.168.0:
 * `everywhere: true` asks for every project the host knows instead, whole (`space` is then not read). A host before
 * 2.168.0 strips it and answers the open project's, without `projects`: tell the two apart by `projects`.
 */
export const spacesRunsParams = z.object({ space: spaceRefSchema.optional(), everywhere: z.literal(true).optional() })
export type SpacesRunsParams = z.infer<typeof spacesRunsParams>

/**
 * The runs at work, oldest first; the starts waiting, by queue and place; and the limits in force. 2.168.0, asked
 * `everywhere`: every project's runs and waiting starts, each marked with its `project`; `projects`, each project with
 * runs or waiting starts by name with its own limits; and `limits`, the open project's (or the defaults with none open).
 */
export const spacesRunsResult = z.object({
  runs: z.array(spaceRunSchema).max(RUNS_MOST),
  waiting: z.array(spaceWaitingSchema).max(RUNS_MOST),
  limits: spaceRunLimitsSchema,
  projects: z.array(spaceRunsProjectSchema).max(SPACE_RUNS_PROJECTS_MOST).optional(),
})
export type SpacesRunsResult = z.infer<typeof spacesRunsResult>

/* ---------------------------------------------------------------- spaces.unqueue */

/** `spaces.unqueue`: the person's cancel of ONE waiting start, by the `id` `spaces.runs` gave it. A run at work is not a waiting start. */
export const spacesUnqueueParams = z.object({ id: runId })
export type SpacesUnqueueParams = z.infer<typeof spacesUnqueueParams>

/**
 * What came of it. `changed`: it no longer waits, and whoever queued it is told. `unchanged`: it was not waiting any
 * more (it started, or is gone). `declined`: the host would not, and `why` says why.
 */
export const spacesUnqueueResult = z
  .object({
    outcome: z.enum(SPACE_EDIT_OUTCOMES),
    why: z.string().max(LIMITS.REASON).default(''),
  })
  .refine((r) => r.outcome !== 'declined' || r.why.trim() !== '', { message: 'a no says why', path: ['why'] })
export type SpacesUnqueueResult = z.infer<typeof spacesUnqueueResult>
