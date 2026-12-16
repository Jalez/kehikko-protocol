import { z } from './zod.js'

import { MODULE_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { nodeAt, spaceAt, spaceIdsSchema, type SpaceNode } from './spaces.js'
import type { StepTurn } from './step-status.js'

/**
 * 2.121.0. Links between spaces: what a project's plan cannot say about how its spaces relate. A host keeps
 * them in ONE committed file per project (`.kehikot/host/space-links.json`), written only by the host, and
 * draws them on its Spaces Map. Shapes and rules only — the file, the tools and the drawing are the host's.
 * Design notes: docs/space-links.md.
 *
 * Each relation has exactly one source of truth. The order of the steps of one plan belongs to the plan
 * (`planStepSchema.after`): a host draws it and never copies it, and refuses a link between two spaces that are
 * both steps of the same plan. A link holds everything else: blocks across epics, to a space that has no
 * step, between a step's space and a space that is none, and every shares link. A loop is looked for over
 * the union of both (`linkRefusal`).
 */

/** The two kinds of link. `blocks` runs from → to: `to` waits until `from` is done. `shares` has no direction. */
export const SPACE_LINK_KINDS = ['blocks', 'shares'] as const
export type SpaceLinkKind = (typeof SPACE_LINK_KINDS)[number]

/**
 * What `shares` MEANS, said once, here. Every host, door and note that says what a shares link does says
 * these words; a change of meaning is a change of this sentence and nothing else.
 */
export const SHARES_MEANS =
  'Two spaces that share are kept informed of each other, may read each other’s work, and are drawn as related; sharing never makes anything wait.'

/** What `blocks` means, in the same place. */
export const BLOCKS_MEANS = 'A space that blocks another is done before the other starts: the other waits for it.'

/** Both meanings, by kind. */
export const SPACE_LINK_MEANS: Record<SpaceLinkKind, string> = { blocks: BLOCKS_MEANS, shares: SHARES_MEANS }

/**
 * Sibling sub-spaces share by RULE, without a link: two spaces with the same parent are kept informed of each
 * other (`sharesOf`). Not stored and not drawn — a line between every two siblings would be n² lines. Top-level
 * spaces are not siblings in this sense: they share only by a link.
 */
export const SIBLINGS_SHARE = true

const instant = z.string().datetime({ offset: true })

/** Who made a link, when an agent did: the module it came through and that module's name. Absent: the person's. */
export const spaceLinkBySchema = z.object({
  module: z.string().regex(MODULE_ID),
  name: z.string().max(LIMITS.TITLE).catch(''),
})
export type SpaceLinkBy = z.infer<typeof spaceLinkBySchema>

/**
 * One link. `from` and `to` are paths of space ids, root first. `at`: when it was made. `by`: the agent's
 * module that made it; absent for the person's (and for one the person kept). A shares link is stored once,
 * its ends in order (`normalLink`).
 */
export const spaceLinkSchema = z.object({
  from: spaceIdsSchema,
  to: spaceIdsSchema,
  kind: z.enum(SPACE_LINK_KINDS),
  at: instant,
  by: spaceLinkBySchema.optional().catch(undefined),
})
export type SpaceLink = z.infer<typeof spaceLinkSchema>

/** The words of one entry of a list read one at a time: what does not parse costs that entry, never the list. */
const each = <T extends z.ZodTypeAny>(one: T, most: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((list) => list.flatMap((entry) => { const read = one.safeParse(entry); return read.success ? [read.data as z.infer<T>] : [] }).slice(0, most))

/** The file's version. A file of another version does not parse: a host leaves it alone and says so. */
export const SPACE_LINKS_VERSION = 1

/**
 * `.kehikot/host/space-links.json`. Read one link at a time: a link a reader cannot read (a kind a later
 * version added, a path that is no path) is left out, never the file. A file that is not this shape at all
 * does not parse, and a host then shows no links, says why, and never writes over it.
 */
export const spaceLinksFileSchema = z
  .object({
    version: z.literal(SPACE_LINKS_VERSION),
    links: each(spaceLinkSchema, LIMITS.SPACE_LINKS),
  })
  .passthrough()
export type SpaceLinksFile = z.infer<typeof spaceLinksFileSchema>

/** The file with no links in it, as a host writes it first. */
export const emptySpaceLinks = (): SpaceLinksFile => ({ version: SPACE_LINKS_VERSION, links: [] })

const pathKey = (ids: readonly string[]): string => ids.join('/')

/** A link as it is stored: a shares link with its ends in order (the smaller path first), a blocks link as given. */
export function normalLink<T extends Pick<SpaceLink, 'from' | 'to' | 'kind'>>(link: T): T {
  if (link.kind !== 'shares' || pathKey(link.from) <= pathKey(link.to)) return link
  return { ...link, from: link.to, to: link.from }
}

/** One key per link, the same for both ends of a shares link: `blocks:auth/login>auth/docs`. */
export function linkKey(link: Pick<SpaceLink, 'from' | 'to' | 'kind'>): string {
  const one = normalLink(link)
  return `${one.kind}:${pathKey(one.from)}>${pathKey(one.to)}`
}

const samePath = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((id, at) => id === b[at])
const startsWith = (long: readonly string[], short: readonly string[]): boolean => short.length <= long.length && short.every((id, at) => id === long[at])

/** Whether one path is the other's ancestor or descendant (or the same). */
export const pathsNest = (a: readonly string[], b: readonly string[]): boolean => startsWith(a, b) || startsWith(b, a)

/** A blocks edge from a plan (`after`), read through the spaces its steps were started in: `from` is done before `to`. */
export interface PlanSpaceEdge {
  from: readonly string[]
  to: readonly string[]
}

/** A step of a plan that has a space, for the refusal that sends a plan's order back to the plan. */
export interface PlanStepSpace {
  space: readonly string[]
  /** The plan it is a step of: a key two steps of one plan share. */
  plan: string
  /** The plan in words: `Auth's plan in Journeys`. */
  said: string
  /** The module's tool that orders the plan's steps, when it says one: `set_dependency`. */
  tool?: string
}

/** What the plans say, for `linkRefusal`: their order as space edges, and which spaces are steps of which plan. */
export interface SpacePlans {
  edges: readonly PlanSpaceEdge[]
  steps?: readonly PlanStepSpace[]
}

/** A link asked for: its ends and kind. */
export type LinkAsk = Pick<SpaceLink, 'from' | 'to' | 'kind'>

const nameIn = (tree: readonly SpaceNode[], ids: readonly string[]): string => {
  const node = nodeAt(tree, ids)
  return node?.name?.trim() ? node.name.trim() : (ids[ids.length - 1] ?? '')
}

/**
 * The loop a new blocks link would close, as the names of the spaces around it, starting and ending at the
 * link's `to`: `[Login, Docs, Login]` for "Docs blocks Login" when Login already blocks Docs. Null when none.
 * Depth-first over the union of `edges` (links and plans' order), bounded by the edges given.
 */
export function loopOf(edges: readonly PlanSpaceEdge[], next: Pick<LinkAsk, 'from' | 'to'>): string[][] | null {
  const out = new Map<string, string[][]>()
  for (const edge of edges) {
    const key = pathKey(edge.from)
    const list = out.get(key) ?? []
    list.push([...edge.to])
    out.set(key, list)
  }
  const goal = pathKey(next.from)
  const seen = new Set<string>()
  const path: string[][] = []
  const walk = (at: readonly string[]): boolean => {
    const key = pathKey(at)
    path.push([...at])
    if (key === goal) return true
    if (seen.has(key)) {
      path.pop()
      return false
    }
    seen.add(key)
    for (const to of out.get(key) ?? []) if (walk(to)) return true
    path.pop()
    return false
  }
  if (!walk(next.to)) return null
  /* path runs to → … → from along blocks; said as waits: to waits for from, which waits for the one before it, … back to to. */
  return [[...next.to], ...[...path].reverse()]
}

/** How the refusals say a space: its name, else its id. */
export type SpaceNamer = (ids: readonly string[]) => string

/**
 * THE RULE for a new link: why it is refused, in words a person or an agent reads, or null when it may be made.
 * In order: an end that is no space; a link to itself; between a space and one it holds or is held by; the
 * same link again (a shares link either way round); two steps of one plan (their order is the plan's); more
 * than `LIMITS.SPACE_LINKS` links, or `LIMITS.SPACE_BLOCKS_INTO` blocks into one space; and a blocks link
 * that would close a loop over the links and the plans' order together, the loop named. Pure.
 */
export function linkRefusal(links: readonly LinkAsk[], plans: SpacePlans, tree: readonly SpaceNode[], next: LinkAsk): string | null {
  const said: SpaceNamer = (ids) => nameIn(tree, ids)
  for (const end of [next.from, next.to]) if (!spaceAt(tree, end)) return `There is no space ${end.join('/')} in this project.`
  if (samePath(next.from, next.to)) return 'A space cannot link to itself.'
  if (pathsNest(next.from, next.to)) {
    return next.kind === 'blocks' ? 'A space cannot block a space it holds or is held by.' : 'A space already shares with a space it holds or is held by; that needs no link.'
  }
  const key = linkKey(next)
  if (links.some((one) => linkKey(one) === key)) return 'Already linked so; nothing changed.'
  if (next.kind === 'blocks') {
    const steps = plans.steps ?? []
    const a = steps.find((one) => samePath(one.space, next.from))
    const b = a && steps.find((one) => one.plan === a.plan && samePath(one.space, next.to))
    if (a && b) {
      return `${said(next.from)} and ${said(next.to)} are both steps of ${a.said}; their order is the plan's. Change it there${a.tool ? ` (${a.tool})` : ''}.`
    }
  }
  if (links.length >= LIMITS.SPACE_LINKS) return `This project holds ${LIMITS.SPACE_LINKS} links already, the most it may; remove one first.`
  if (next.kind === 'blocks') {
    const into = links.filter((one) => one.kind === 'blocks' && samePath(one.to, next.to)).length
    if (into >= LIMITS.SPACE_BLOCKS_INTO) return `${said(next.to)} waits for ${LIMITS.SPACE_BLOCKS_INTO} spaces already, the most it may.`
    const edges = [...links.filter((one) => one.kind === 'blocks'), ...plans.edges]
    const loop = loopOf(edges, next)
    if (loop) {
      const names = loop.map(said)
      return `That would make a loop: ${names[0]} waits for ${names.slice(1).join(', which waits for ')}. Nothing was linked.`
    }
  }
  return null
}

/** One space another shares with, and how: by a `link`, or as a `sibling` (by rule, undrawn). */
export interface SharedSpace {
  space: string[]
  how: 'link' | 'sibling'
}

/**
 * The spaces `space` shares with: every shares link with it at either end, then its siblings (the other
 * children of its parent; none for a top-level space), each once — a sibling linked as well is said as a
 * link. A link to a space the tree no longer has is left out. Pure.
 */
export function sharesOf(tree: readonly SpaceNode[], links: readonly LinkAsk[], space: readonly string[]): SharedSpace[] {
  const found: SharedSpace[] = []
  const seen = new Set<string>()
  const add = (ids: readonly string[], how: SharedSpace['how']) => {
    const key = pathKey(ids)
    if (seen.has(key) || samePath(ids, space) || !spaceAt(tree, ids)) return
    seen.add(key)
    found.push({ space: [...ids], how })
  }
  for (const one of links) {
    if (one.kind !== 'shares') continue
    if (samePath(one.from, space)) add(one.to, 'link')
    else if (samePath(one.to, space)) add(one.from, 'link')
  }
  if (SIBLINGS_SHARE && space.length > 1) {
    const parent = nodeAt(tree, space.slice(0, -1))
    for (const child of parent?.children ?? []) add([...space.slice(0, -1), child.id], 'sibling')
  }
  return found
}

/** The spaces whose blocks links hold `space`: every blocks link into it, by its `from`. Plans' order is the host's to add. */
export function blockersOf(links: readonly LinkAsk[], space: readonly string[]): string[][] {
  return links.filter((one) => one.kind === 'blocks' && samePath(one.to, space)).map((one) => [...one.from])
}

/* ------------------------------------------------------------------------ *
 * A space's state, read and never stored
 * ------------------------------------------------------------------------ */

/** The states a space is drawn in, each with what it means. */
export const SPACE_STATES = {
  you: 'Needs you: a conversation here waits for you.',
  working: 'Working: a conversation here is at work.',
  blocked: 'Blocked: it waits for a space that is not done.',
  ready: 'Ready: nothing holds it, and nobody is on it yet.',
  idle: 'Idle: nobody is on it, and it waits for nothing.',
  done: 'Done: its step is done, or its change is merged.',
} as const
export type SpaceState = keyof typeof SPACE_STATES
export const SPACE_STATE_NAMES = Object.keys(SPACE_STATES) as SpaceState[]

/** The word for a state, as a badge's tooltip and spoken name say it. */
export const SPACE_STATE_WORDS: Record<SpaceState, string> = {
  you: 'needs you',
  working: 'working',
  blocked: 'blocked',
  ready: 'ready',
  idle: 'idle',
  done: 'done',
}

/**
 * The icon each state is drawn with, by its Lucide name. A badge is the icon alone; its word
 * (`SPACE_STATE_WORDS`) is its tooltip and its spoken name. Never colour alone.
 */
export const STATE_ICONS: Record<SpaceState, string> = {
  you: 'circle-help',
  done: 'check',
  working: 'activity',
  blocked: 'lock',
  ready: 'play',
  idle: 'pause',
}

/**
 * What one live conversation placed in the space says now, as the host's Inbox and facts read it. `finished`: it ended
 * its turn (told done); `stalled` (2.188.0): its turn stopped without finishing (`STALLED_EVENT`), which needs the person
 * as `waits` does.
 */
export type SpaceSessionState = 'waits' | 'stalled' | 'working' | 'finished' | 'asleep' | 'unknown'

/** What `spaceStateOf` reads for one space. */
export interface SpaceStateInput {
  /** The live conversations placed in it: what each says now. */
  sessions: readonly SpaceSessionState[]
  /** Its step's turn (`turnOf`), when it is a step's space or a step not started yet. */
  turn?: StepTurn | null
  /** The names of the spaces its blocks links wait for that are not done. A space whose state is not known counts as not done. */
  waitsFor: readonly string[]
  /** Its checkout's change is merged, as the tracker reading says. Unknown is false. */
  merged?: boolean
  /** It had blocks links into it, every one done now: free to start. */
  freed?: boolean
}

const clip = (line: string): string => (line.length > LIMITS.REASON ? `${line.slice(0, LIMITS.REASON - 1)}…` : line)

/**
 * THE RULE: what state one space is drawn in, and why in words. The first that holds:
 *
 * 1. a conversation in it waits for the person, or stopped without finishing → `you`;
 * 2. a conversation in it is working → `working`;
 * 3. its step is done, or its change is merged → `done`;
 * 4. its step's turn: `you` → `you`, `agent` → `working`, `blocked` → `blocked`, `aside` → `idle`;
 * 5. a space it waits for by a link is not done → `blocked`;
 * 6. it is a step nobody is on (`idle`), or a space whose blocks are all done → `ready`;
 * 7. otherwise → `idle`.
 *
 * The worst of the sessions first, then the step's turn, then the links. Facts that are missing never make a
 * space done and never free it: a session that is `asleep` or `unknown` counts for nothing. Pure.
 */
export function spaceStateOf(input: SpaceStateInput): { state: SpaceState; why: string } {
  if (input.sessions.includes('waits')) return { state: 'you', why: 'A conversation here waits for you.' }
  if (input.sessions.includes('stalled')) return { state: 'you', why: 'A conversation here stopped without finishing.' }
  if (input.sessions.includes('working')) return { state: 'working', why: 'A conversation here is at work.' }
  if (input.turn === 'done') return { state: 'done', why: 'Its step is done.' }
  if (input.merged) return { state: 'done', why: 'Its change is merged.' }
  if (input.turn === 'you') return { state: 'you', why: 'Its step waits for you.' }
  if (input.turn === 'agent') return { state: 'working', why: 'A conversation is on its step.' }
  if (input.turn === 'blocked') return { state: 'blocked', why: 'Its step waits for another.' }
  if (input.turn === 'aside') return { state: 'idle', why: 'You set its step aside.' }
  if (input.waitsFor.length > 0) return { state: 'blocked', why: clip(`It waits for ${input.waitsFor.join(', ')}.`) }
  if (input.turn === 'idle' || input.freed) return { state: 'ready', why: 'Nothing holds it, and nobody is on it yet.' }
  if (input.sessions.includes('finished')) return { state: 'idle', why: 'A conversation here finished its turn.' }
  return { state: 'idle', why: 'Nobody is on it, and it waits for nothing.' }
}

/**
 * 2.188.0. How the conversations here left a space nobody works on: `paused`, one ended its turn and the space is not
 * done (its work is still open, and nobody is on it); `stalled`, one stopped without finishing. Neither is `done`: a
 * turn that ended is not the space's work finished (that is its step done, its change merged, or the person finishing
 * it). A Map draws each in its own word and sign, apart from `ready` and `done` (`SPACE_STATES` says too little: a
 * paused space is `ready` or `idle` there, a stalled one `you`).
 */
export const SPACE_LEFT = {
  paused: 'Paused: a conversation here ended its turn, and the work is still open. Nobody is on it.',
  stalled: 'Stalled: a conversation here stopped without finishing.',
} as const
export type SpaceLeft = keyof typeof SPACE_LEFT
export const SPACE_LEFT_NAMES = Object.keys(SPACE_LEFT) as SpaceLeft[]

/**
 * THE RULE for `SpaceLeft`: none while a conversation here waits for the person or works, or once the space is `done`;
 * else `stalled` when one stopped without finishing, `paused` when one finished its turn; else none. Pure.
 */
export function spaceLeftOf(sessions: readonly SpaceSessionState[], state: SpaceState): SpaceLeft | null {
  if (state === 'done' || sessions.includes('waits') || sessions.includes('working')) return null
  if (sessions.includes('stalled')) return 'stalled'
  if (sessions.includes('finished')) return 'paused'
  return null
}

/**
 * The state a folded space is said in, from its sub-spaces' states: `you` if one needs the person, else
 * `working`, else `done` when every one is (and there is one), else `blocked`, else `ready`, else `idle`. Pure.
 */
export function summaryStateOf(states: readonly SpaceState[]): SpaceState {
  if (states.includes('you')) return 'you'
  if (states.includes('working')) return 'working'
  if (states.length > 0 && states.every((one) => one === 'done')) return 'done'
  if (states.includes('blocked')) return 'blocked'
  if (states.includes('ready')) return 'ready'
  return 'idle'
}
