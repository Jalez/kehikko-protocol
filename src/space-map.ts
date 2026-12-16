import { z } from './zod.js'

import { MODULE_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { PLAN_ID } from './plan.js'
import { childSectionSchema, spaceSectionsSchema, type SpaceSection } from './space-sections.js'
import { spaceSummaryInput, spaceSummarySchema } from './space-summary.js'
import { ALSO_UNDER_FIELD, spaceIdsSchema, SPACE_ID, withoutEmptyAlsoUnder, type SpaceNode } from './spaces.js'
import { STEP_TURN_NAMES, type StepTurn } from './step-status.js'
import { spaceRefSchema } from './subtree.js'
import { spaceHoldsSchema } from './tree.js'
import { SPACE_LINK_KINDS, SPACE_STATE_NAMES, SPACE_LEFT_NAMES, spaceLinkBySchema, type SpaceLeft } from './space-links.js'

/**
 * 2.132.0. The spaces' map, read and edited by a module: the project's tree of spaces at any depth, the links between
 * them (`space-links.ts`) with whose each is, the state each space is in (`spaceStateOf`), and the person's and an
 * agent's edits of the links and the person's switch of whether a parent space runs its sub-spaces. The host keeps
 * the data and its one writers, and enforces the rules (`linkRefusal`, provenance, limits); a module that draws the
 * map, or an agent tool a module serves, reads and asks through these methods only. Design notes: docs/space-map.md.
 *
 * - `spaces.tree`, `spaces.links`, `spaces.states` (`spaces:read`): reads, from a page or a server naming its project.
 * - `spaces.link` (`spaces:links`): one edit of the links. From a PAGE it is the person's, only on their fresh press
 *   in the frame, and the link it adds is theirs (no `by`). From a SERVER it is an AGENT's, only for the conversation
 *   whose place token it passes (`token`): the link is signed with that conversation's module, marked with the
 *   conversation and `why`, held to the host's per-conversation and per-project pace, and it may never remove,
 *   keep or take back a link the person made. The two are told apart by where the call came from, never by a field
 *   the caller sets (`spaceLinkCallRefusal`).
 * - `spaces.parent` (`spaces:links`): the person's switch of one space's running of its sub-spaces (`[]`: the project
 *   itself, the root). From a page only, on the person's fresh press.
 *
 * Opening a space from a node is `view.goto` with `space` (2.89.0): no method here. The host announces a change of
 * anything these answer with `CONTENT_SPACES` in `context.content`.
 */

/**
 * The `source` in `context.content` when what `spaces.tree`, `spaces.links`, `spaces.states` or (2.161.0) `spaces.runs`
 * answer may have changed: a space made, renamed, moved, removed or finished, a link changed, a parent switched or
 * watched, a conversation in a space waiting, working or finishing, a start queued, started, cancelled or refused, a
 * run ending, a limit changed. `epic` null (any epic). Follow it with `contentStamp(content, { sources:
 * [CONTENT_SPACES] })` and re-read on a difference rather than poll.
 */
export const CONTENT_SPACES = 'spaces'

/** A space's path of ids, root first; `[]` only where a method says it names the project itself (the root). */
const spaceOrRoot = z.array(z.string().regex(SPACE_ID)).max(LIMITS.SPACE_DEPTH)

/* ---------------------------------------------------------------- spaces.tree */

/** `spaces.tree`: the whole tree; nothing to ask. */
export const spacesTreeParams = z.object({})

/** A kehikko's key as the host keeps it: lenient, since it is only ever handed back to the host. */
const kehikkoKey = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/)

/**
 * 2.134.0. The one kehikko a space uses (one space, one kehikko): its `key` and `name`, and `id`, the whole number
 * read_canvas prints. `own`: the space has a kehikko of its own (made with it, or the person's swap); false when it uses
 * the one of the nearest space above it that has one — up to the root — or, with none anywhere, the project's first.
 */
export const spaceKehikkoSchema = z.object({
  key: kehikkoKey,
  name: z.string().max(LIMITS.SUMMARY).catch(''),
  id: z.number().int().positive().optional().catch(undefined),
  own: z.boolean(),
})
export type SpaceKehikko = z.infer<typeof spaceKehikkoSchema>

/** What a space's kehikko reads as when a host sends none, or one of another shape: null, never fatal. */
const kehikkoOrNull = spaceKehikkoSchema.nullable().optional().catch(null).transform((one) => one ?? null)

/** 2.134.0. A space of `spaces.tree`: a space of the tree (`spaceNodeSchema`) with the kehikko it uses. */
export interface SpaceMapNode extends SpaceNode {
  /** Always there once parsed (null when not said); optional (2.135.0) so a tree is easy to write by hand. */
  kehikko?: SpaceKehikko | null
  /** 2.158.0. Its sections, in order (`space-sections.ts`); always there once parsed (`[]` from an older host). */
  sections?: SpaceSection[]
  /** 2.158.0. The id of the section of its parent it is in; null (always there once parsed) for none. */
  section?: string | null
  /** 2.159.0. What it provides, in at most `LIMITS.SPACE_SUMMARY_WORDS` words (`space-summary.ts`); null (always there once parsed) for none. */
  summary?: string | null
  children: SpaceMapNode[]
}

/**
 * A space as `spaces.tree` answers it: `id`, `name` and `children` as in `spaces.json`, and (2.134.0) `kehikko`, the
 * one it uses (`spaceKehikkoSchema`), null from an older host or when the host has none to say. 2.158.0: `sections`
 * and `section` (`space-sections.ts`), read leniently. 2.159.0: `summary` (`space-summary.ts`), read leniently: null
 * for a space that has none (one made before summaries) and from an older host. 2.160.0: `alsoUnder`, the ids of the
 * other parents it is listed under (absent for none, and from an older host); the node stays at its home, and `rooted`
 * shows it under each.
 */
export const spaceMapNodeSchema: z.ZodType<SpaceMapNode, z.ZodTypeDef, unknown> = z.lazy(() =>
  z
    .object({
      id: z.string().regex(SPACE_ID),
      name: z.string().max(LIMITS.TITLE).catch(''),
      ...ALSO_UNDER_FIELD,
      kehikko: kehikkoOrNull,
      sections: spaceSectionsSchema,
      section: childSectionSchema,
      summary: spaceSummarySchema,
      children: z.array(spaceMapNodeSchema).default([]),
    })
    .transform(withoutEmptyAlsoUnder),
)

/**
 * The project's tree of spaces, top-level first, in order, at every depth (`spaceMapNodeSchema`; the root is the
 * project itself and no entry), and the spaces the person finished, by path (a space under a finished one is finished
 * with it). `root` (2.134.0): the root space's own kehikko, as each node says its own; (2.158.0) and Root's sections,
 * which its top-level spaces' `section` names.
 */
export const spacesTreeResult = z.object({
  tree: z.array(spaceMapNodeSchema).max(LIMITS.SPACES),
  finished: z.array(spaceIdsSchema).max(LIMITS.SPACES).default([]),
  root: z.object({ kehikko: kehikkoOrNull, sections: spaceSectionsSchema }).default({ kehikko: null, sections: [] }),
  /**
   * 2.136.0. Where each epic and part is held now, for every space moved across the top two levels (and may list
   * the rest): what a module moving its epic-keyed data into the tree reads with `spaceOfHeld`. `[]` from an older host.
   */
  holds: spaceHoldsSchema.default([]),
})
export type SpacesTreeResult = z.infer<typeof spacesTreeResult>

/* ---------------------------------------------------------------- spaces.links */

/** `spaces.links`: every link of the project, and the plans' order between spaces; nothing to ask. */
export const spacesLinksParams = z.object({})

/**
 * One edge between two spaces. `source: 'link'`: a link of the project's file (`key` is `linkKey`), with `at`, `by`
 * (the agent's module; absent: the person's), and for an agent's link made on this computer the conversation
 * (`session`) and its `why`; `stacked` for a blocks link marked "start on an unmerged branch". `source: 'plan'`: a
 * plan's own order (`after`) between the spaces two of its steps were started in, drawn and never copied (`plan`: the
 * plan's module as the person reads it); changed in the plan, never with `spaces.link`.
 */
export const spaceEdgeSchema = z.object({
  key: z.string().min(1).max(LIMITS.SPACE_DEPTH * 2 * 64 + 16),
  from: spaceIdsSchema,
  to: spaceIdsSchema,
  kind: z.enum(SPACE_LINK_KINDS),
  source: z.enum(['link', 'plan']),
  at: z.string().datetime({ offset: true }).nullable().default(null),
  by: spaceLinkBySchema.nullable().default(null),
  session: z.string().max(LIMITS.ACTIVITY_ID).nullable().default(null),
  why: z.string().max(LIMITS.SPACE_LINK_WHY).nullable().default(null),
  stacked: z.boolean().default(false),
  plan: z.string().max(LIMITS.TITLE).nullable().default(null),
})
export type SpaceEdge = z.infer<typeof spaceEdgeSchema>

/**
 * The project's edges. `off`: the links file does not read, so there are no links and the host says why (plan edges
 * may still come); null when the links are on.
 */
export const spacesLinksResult = z.object({
  edges: z.array(spaceEdgeSchema).max(LIMITS.SPACE_LINKS * 2),
  off: z.string().max(LIMITS.REASON).nullable().default(null),
})
export type SpacesLinksResult = z.infer<typeof spacesLinksResult>

/* ---------------------------------------------------------------- spaces.states */

/**
 * `spaces.states`: the state of every space of the project. `space`: the space being looked at; the host works out the
 * steps' turns of the top-level space it is in (the turns are the costly part), and every other space's state from its
 * conversations and links alone. Absent: the root, where no step's turn is needed.
 *
 * 2.138.0: at any depth, `[]` being Root. The host works out the `turn` of each CHILD of the space asked about (a
 * step is a child space) from the child's own facts (`spaceOwnSchema`, kept by its planners) and what is live
 * (`spaceTurnOf`), and lists the loose steps of that space's own plans (`steps`, with `parent`). Absent: Root.
 */
export const spacesStatesParams = z.object({ space: spaceRefSchema.optional() })

/** Whether a parent space runs its sub-spaces: it does (`on`), the person switched that off (`off`), or stopped it (`stopped`). */
export const PARENT_MARKS = ['on', 'off', 'stopped'] as const
export type ParentMark = (typeof PARENT_MARKS)[number]

/**
 * One space's state as `spaceStateOf` says it, with why in words; `watched`: how many open watches of its parent's
 * conversation name it; `parent`: for a space that is a parent of sub-spaces, whether it runs them, null when it is no
 * parent (or the host does not say); `finished`: the person finished it.
 * 2.138.0: `turn` and `turnWhy`, whose turn the space is (`STEP_TURNS`, `spaceTurnOf`): said for each child of the space
 * `spaces.states` was asked about, null for every other space and from an older host.
 * 2.188.0: `left`, how the conversations here left it when nobody works on it (`spaceLeftOf`): `paused` (a turn ended,
 * the work still open) or `stalled`; null otherwise and from an older host. Never `done`.
 */
export const spaceStateRowSchema = z.object({
  space: spaceIdsSchema,
  state: z.enum(SPACE_STATE_NAMES as [string, ...string[]]),
  why: z.string().max(LIMITS.REASON).default(''),
  watched: z.number().int().min(0).max(1_000_000).default(0),
  parent: z.enum(PARENT_MARKS).nullable().default(null),
  finished: z.boolean().default(false),
  turn: z.enum(STEP_TURN_NAMES as [StepTurn, ...StepTurn[]]).nullable().catch(null).default(null),
  turnWhy: z.string().max(LIMITS.REASON).catch('').default(''),
  left: z.enum(SPACE_LEFT_NAMES as [SpaceLeft, ...SpaceLeft[]]).nullable().catch(null).default(null),
})
export type SpaceStateRow = z.infer<typeof spaceStateRowSchema>

/**
 * 2.134.0. One step of the plans of the top-level space `spaces.states` was asked about (`space`), whether or not it
 * was started: `module` and `id` name it, `title` is the plan's, `after` the ids of the steps of the same plan it
 * waits for. `space`: the space a start made for it, still in the tree; null when it has none yet — a step the map
 * draws as a ghost, not started. `top`: the top-level space whose plan it is. `plan`: the plan's module, as the person
 * reads it. `state` and `why` as `spaceStateOf` says them for the step (a ghost's too), with its turn and the plan's order.
 */
export const spaceStepRowSchema = z.object({
  /** The top-level space of `parent`; 2.138.0: its older spelling, `''` for a step of Root's plans. */
  top: z.string().regex(SPACE_ID).or(z.literal('')),
  /** 2.138.0. The space whose plan the step is in, at any depth (`[]` is Root): the space `spaces.states` was asked about. */
  parent: spaceRefSchema.optional().catch(undefined),
  module: z.string().regex(MODULE_ID),
  id: z.string().regex(PLAN_ID),
  title: z.string().max(LIMITS.TITLE).catch(''),
  after: z.array(z.string().regex(PLAN_ID)).max(LIMITS.PLAN_STEPS).default([]),
  space: spaceIdsSchema.nullable().default(null),
  plan: z.string().max(LIMITS.TITLE).nullable().default(null),
  state: z.enum(SPACE_STATE_NAMES as [string, ...string[]]),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type SpaceStepRow = z.infer<typeof spaceStepRowSchema>

/**
 * Every space's state, in tree order; `root`: the project itself as a parent of the top-level spaces, null when not
 * said. `steps` (2.134.0): the plans' steps of the top-level space asked about, in plan order, started or not
 * (`spaceStepRowSchema`); `[]` when `space` was left out, the space has no plan, or the host is older.
 * 2.138.0: the loose steps of the plans of the space asked about, at any depth (`parent`).
 */
export const spacesStatesResult = z.object({
  states: z.array(spaceStateRowSchema).max(LIMITS.SPACES),
  root: z.object({ parent: z.enum(PARENT_MARKS).nullable().default(null) }).default({ parent: null }),
  steps: z.array(spaceStepRowSchema).max(LIMITS.PLAN_STEPS * LIMITS.HOLDINGS_MODULES).default([]),
})
export type SpacesStatesResult = z.infer<typeof spacesStatesResult>

/* ---------------------------------------------------------------- spaces.link */

/**
 * The edits of one link. `add`: a new link (or, for a blocks link there already with `stacked` given, only its stacked
 * mark). `remove`: away, whoever made it — the person's alone for a link the person made. `take-back`: remove an
 * agent's link (refused for the person's). `keep`: make an agent's link the person's (its `by` cleared). `stack`,
 * `unstack`: a blocks link's "start on an unmerged branch" mark.
 */
export const SPACE_LINK_ACTS = ['add', 'remove', 'take-back', 'keep', 'stack', 'unstack'] as const
export type SpaceLinkAct = (typeof SPACE_LINK_ACTS)[number]

/** The acts an agent may ask through a module's server: never `keep` or `take-back`, which are the person's verdicts on an agent's link. */
export const AGENT_LINK_ACTS: readonly SpaceLinkAct[] = ['add', 'remove', 'stack', 'unstack']

/** A conversation's place token (`PLACE_TOKEN`), which names who asks and the project. */
const TOKEN = /^[A-Za-z0-9_-]{22,64}$/

/**
 * `spaces.link`'s params: the act, the link's ends and kind (a shares link either way round). `stacked` with `add` of a
 * blocks link. `why`: one line the person reads beside an agent's link. `token`: from a SERVER only, the place token of
 * the conversation the edit is for (the agent's); a page passes none (the person's).
 */
export const spacesLinkParams = z
  .object({
    act: z.enum(SPACE_LINK_ACTS),
    from: spaceIdsSchema,
    to: spaceIdsSchema,
    kind: z.enum(SPACE_LINK_KINDS),
    stacked: z.boolean().optional(),
    why: z.string().max(LIMITS.SPACE_LINK_WHY).optional(),
    token: z.string().regex(TOKEN).optional(),
  })
  .refine((p) => p.stacked === undefined || (p.act === 'add' && p.kind === 'blocks'), {
    message: 'stacked goes with adding a blocks link: a shares link makes nothing wait',
    path: ['stacked'],
  })

/** - `changed`: done. `unchanged`: it was so already. `declined`: the host would not, and `why` says why. */
export const SPACE_EDIT_OUTCOMES = ['changed', 'unchanged', 'declined'] as const
export type SpaceEditOutcome = (typeof SPACE_EDIT_OUTCOMES)[number]

/** An edit's answer: what came of it, why in words (always for `declined`), and the link's key when there is one. */
export const spacesLinkResult = z
  .object({
    outcome: z.enum(SPACE_EDIT_OUTCOMES),
    why: z.string().max(LIMITS.REASON).default(''),
    key: z.string().max(LIMITS.SPACE_DEPTH * 2 * 64 + 16).nullable().default(null),
  })
  .refine((r) => r.outcome !== 'declined' || r.why.trim() !== '', { message: 'a no says why', path: ['why'] })
export type SpacesLinkResult = z.infer<typeof spacesLinkResult>

/** The words an edit is declined with before the host looks at the links. */
export const SPACE_EDIT_SAYS = {
  noPress: 'Nothing was changed: this takes your press in the module’s page, just before.',
  pageToken: 'Nothing was changed: a page edits for the person, and passes no conversation’s token.',
  noToken: 'Nothing was changed: a module’s server edits a link only for an agent’s conversation, whose place token it passes.',
  noPlace: 'Nothing was changed: Kehikot does not know the conversation that token names.',
  agentAct: 'Nothing was changed: keeping or taking back an agent’s link is the person’s, in the page.',
  personsLink: 'That link is the person’s; only they remove it.',
  notAgents: 'That link is yours already.',
  serverParent: 'Nothing was changed: whether a parent space runs its sub-spaces is the person’s switch, in the page.',
  /** 2.161.0. */
  serverUnqueue: 'Nothing was cancelled: cancelling a waiting start is the person’s, by their press in the page.',
} as const

/** Where a `spaces.link` call came from, as the host knows it: a page (and whether the person pressed just before), or a server (and whether the token names a conversation it knows). */
export type SpaceEditFrom = { kind: 'page'; pressed: boolean } | { kind: 'server'; placed: boolean }

/**
 * THE RULE for who may ask an edit, before any link is looked at: null when the call may go on (and is then the
 * person's from a page, an agent's from a server), else the words it is declined with. A page: no token, and the
 * person's fresh press. A server: a token naming a conversation the host knows, and only `AGENT_LINK_ACTS`. Pure.
 */
export function spaceLinkCallRefusal(from: SpaceEditFrom, params: Pick<z.infer<typeof spacesLinkParams>, 'act' | 'token'>): string | null {
  if (from.kind === 'page') {
    if (params.token !== undefined) return SPACE_EDIT_SAYS.pageToken
    return from.pressed ? null : SPACE_EDIT_SAYS.noPress
  }
  if (params.token === undefined) return SPACE_EDIT_SAYS.noToken
  if (!AGENT_LINK_ACTS.includes(params.act)) return SPACE_EDIT_SAYS.agentAct
  return from.placed ? null : SPACE_EDIT_SAYS.noPlace
}

/**
 * Whether an act may touch an existing link, by whose it is: an agent never removes the person's link; `take-back`
 * and `keep` are only for an agent's link. Null when it may; else the words. `byAgent`: the call is an agent's. Pure.
 */
export function spaceLinkOwnerRefusal(act: SpaceLinkAct, link: { by?: unknown } | null, byAgent: boolean): string | null {
  if (!link) return null
  const agents = link.by !== undefined && link.by !== null
  if (byAgent && act === 'remove' && !agents) return SPACE_EDIT_SAYS.personsLink
  if ((act === 'take-back' || act === 'keep') && !agents) return SPACE_EDIT_SAYS.notAgents
  return null
}

/* ---------------------------------------------------------------- spaces.parent */

/** `spaces.parent`: one space (`[]`: the project itself) runs its sub-spaces, or they work with the person directly. */
export const spacesParentParams = z.object({ space: spaceOrRoot, runs: z.boolean() })

/** Its answer: what came of it and, for a no, why; `mark` is what is in force after. */
export const spacesParentResult = z
  .object({
    outcome: z.enum(SPACE_EDIT_OUTCOMES),
    why: z.string().max(LIMITS.REASON).default(''),
    mark: z.enum(PARENT_MARKS).nullable().default(null),
  })
  .refine((r) => r.outcome !== 'declined' || r.why.trim() !== '', { message: 'a no says why', path: ['why'] })
export type SpacesParentResult = z.infer<typeof spacesParentResult>

/**
 * The methods of the spaces' map that only a page asks, and only on the person's fresh press: never in
 * `SERVER_METHODS`, so never for an agent. 2.161.0: and `spaces.unqueue`, the person's cancel of a waiting start.
 */
export const SPACE_PRESSED_METHODS = ['spaces.parent', 'spaces.unqueue'] as const
export type SpacePressedMethod = (typeof SPACE_PRESSED_METHODS)[number]

const PRESSED_SERVER_SAYS: Record<SpacePressedMethod, string> = {
  'spaces.parent': SPACE_EDIT_SAYS.serverParent,
  'spaces.unqueue': SPACE_EDIT_SAYS.serverUnqueue,
}

/**
 * 2.161.0. THE RULE for a method of `SPACE_PRESSED_METHODS`, the same for each: null when the call may go on (a page,
 * on the person's fresh press), else the words it is declined with — `noPress` for a page without the press, the
 * method's own words for a server (an agent's, which never may). Pure.
 */
export function spacePressRefusal(from: SpaceEditFrom, method: SpacePressedMethod): string | null {
  if (from.kind === 'server') return PRESSED_SERVER_SAYS[method]
  return from.pressed ? null : SPACE_EDIT_SAYS.noPress
}

/* ---------------------------------------------------------------- spaces.create (2.144.0) */

/**
 * 2.144.0. `spaces.create`: a new space, called `name`, made IN the space `space` — `[]` is Root, so a top-level space
 * — at any depth, by the one rule `edit_space`'s create follows. `after`: the sibling it goes right after, `null` for
 * first, absent for last. The HOST makes the new space's id (`spaceIdFor`) and its folder, and is the tree's only
 * writer; a module asks, from its page, on the person's press. Under `parts:set`, the capability for edits of the tree
 * (`parts.set` is the same edit one level down, kept for older modules).
 *
 * 2.159.0: `summary`, what the new space provides in at most `LIMITS.SPACE_SUMMARY_WORDS` words (`space-summary.ts`).
 * Optional on the wire, so a module built before it still parses, but a host from 2.159.0 declines a create without
 * one, saying `summaryRefusal`'s words: every new space has a summary.
 */
export const spacesCreateParams = z.object({
  space: spaceOrRoot,
  name: z.string().trim().min(1).max(LIMITS.TITLE),
  after: z.string().regex(SPACE_ID).nullable().optional(),
  summary: spaceSummaryInput.optional(),
})

/**
 * What came of a `spaces.create`. `changed`: the space is made and `space` is its whole path of ids (the parent's,
 * then the new id). `declined`: the host will not (no such space to make it in, the tree is full or too deep, an
 * `after` that is no sibling, not now), and `why` says so; `space` is null.
 */
export const spacesCreateResult = z
  .object({
    outcome: z.enum(['changed', 'declined']),
    space: spaceIdsSchema.nullable().default(null),
    why: z.string().max(LIMITS.REASON).default(''),
  })
  .refine((r) => r.outcome !== 'declined' || r.why.trim() !== '', { message: 'a no says why', path: ['why'] })
  .refine((r) => r.outcome !== 'changed' || r.space !== null, { message: 'a made space says its path', path: ['space'] })
export type SpacesCreateResult = z.infer<typeof spacesCreateResult>
