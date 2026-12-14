import { z } from './zod.js'

import { MODULE_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { SESSION_WAITS } from './notices.js'
import { PLAN_ID, type PlanAside, type PlanGate, type PlanMark, type PlanStep } from './plan.js'

/**
 * 2.119.0. Whose turn a step is, READ, never stored (`steps.status`). A host works it out on every ask from
 * what is live — the conversations started for the step and what their agent modules say of them now, the
 * step's refs as the host's tracker reading has them, its gates and `after` — and from the person's own acts,
 * saved the moment they happen (`marked`, `aside` on the plan's step). Nothing derived is kept anywhere, so
 * nothing can stick. The rule is one pure function (`turnOf`), and the plan-wide reading another
 * (`stepsStatusOf`), so two hosts say the same of the same facts. Design notes: docs/plans.md.
 */

/** Whose turn a step is, each with what it means. */
export const STEP_TURNS = {
  you: 'The person’s move: a conversation waits for them, failed to start, or finished its turn; or a decision holding it is theirs.',
  agent: 'A conversation is working on it, or starting to; or a decision holding it is an agent’s, by its owner.',
  blocked: 'A gate is open, or a step it comes after is not done.',
  done: 'The person marked it done, or every ref that delivers it is merged or closed.',
  idle: 'Nobody is on it, and nothing holds it.',
  aside: 'The person set it aside: nobody’s turn, for now.',
} as const
export type StepTurn = keyof typeof STEP_TURNS
export const STEP_TURN_NAMES = Object.keys(STEP_TURNS) as StepTurn[]

/**
 * What one conversation started for a step is doing now, as its agent module says when the host asks (the
 * live facts, `sessionFactsSchema`) and as the host's own record of the start says. `unknown` when the module
 * did not say in time, or at all: never read as idle, and never as anything that makes a step done.
 */
export const STEP_RUN_STATES = {
  starting: 'Its start was accepted, and it has not said it runs yet.',
  working: 'A turn runs.',
  waits: 'It waits for the person: for leave, an answer or a decision (`waits`).',
  finished: 'It runs and its turn ended.',
  asleep: 'Its program does not run now.',
  failed: 'Its start failed.',
  unknown: 'Its agent module did not say in time, or at all.',
} as const
export type StepRunState = keyof typeof STEP_RUN_STATES
export const STEP_RUN_STATE_NAMES = Object.keys(STEP_RUN_STATES) as StepRunState[]

/** What the host's tracker reading says of one of a step's refs. `unknown`: it has not read it, or cannot. */
export const STEP_REF_STATES = ['open', 'merged', 'closed', 'unknown'] as const
export type StepRefState = (typeof STEP_REF_STATES)[number]

const moduleId = z.string().regex(MODULE_ID)
const planId = z.string().regex(PLAN_ID)
const instant = z.string().datetime({ offset: true })
const absolute = z
  .string()
  .min(1)
  .max(LIMITS.PATH)
  .refine((path) => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path), { message: 'an absolute folder' })

/** The words of one entry of a list read one at a time: what does not parse costs that entry, never the list. */
const each = <T extends z.ZodTypeAny>(one: T, most: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((list) => list.flatMap((entry) => { const read = one.safeParse(entry); return read.success ? [read.data as z.infer<T>] : [] }).slice(0, most))

/**
 * One conversation started for a step. `agent`: the agent module, and its name as the person reads it.
 * `session`: the conversation's own id, null while it has not said one. `waits`: what it waits for, with
 * `waits`. `at`: when it was started. `folder` and `branch`: where it works, when the host knows.
 */
export const stepRunSchema = z.object({
  agent: z.object({ module: moduleId, name: z.string().max(LIMITS.TITLE).catch('') }),
  session: z.string().min(1).max(LIMITS.TITLE).nullable(),
  state: z.enum(STEP_RUN_STATE_NAMES as [StepRunState, ...StepRunState[]]).catch('unknown'),
  waits: z.enum(SESSION_WAITS).optional().catch(undefined),
  at: instant,
  folder: absolute.optional().catch(undefined),
  branch: z.string().min(1).max(LIMITS.TITLE).optional().catch(undefined),
})
export type StepRun = z.infer<typeof stepRunSchema>

/** One ref that delivers a step, and what the host's tracker reading says of it. */
export const stepRefSchema = z.object({
  ref: z.string().min(1).max(LIMITS.REF),
  state: z.enum(STEP_REF_STATES).catch('unknown'),
})
export type StepRef = z.infer<typeof stepRefSchema>

/**
 * 2.140.0. An open decision gate (`kind: 'decision'`) that decides a step's turn: the gate's `id` (the same gate on
 * every step it holds, so a reader draws one decision once), its title, and its owner in the plan's words.
 */
export const stepDecisionSchema = z.object({
  gate: planId,
  title: z.string().min(1).max(LIMITS.TITLE),
  owner: z.string().min(1).max(LIMITS.PLAN_OWNER).optional().catch(undefined),
})
export type StepDecision = z.infer<typeof stepDecisionSchema>

/**
 * One step's status: whose `turn`, `why` in words (one or two sentences a person reads), the `runs` started for
 * it (the newest first, at most `LIMITS.STEP_RUNS`), and its delivering `refs` as the tracker reading has them.
 * Keyed as `steps.list` keys a step: `(module, id)`.
 */
export const stepStatusSchema = z.object({
  module: moduleId,
  id: planId,
  turn: z.enum(STEP_TURN_NAMES as [StepTurn, ...StepTurn[]]),
  why: z.string().max(LIMITS.REASON).catch(''),
  runs: each(stepRunSchema, LIMITS.STEP_RUNS),
  refs: each(stepRefSchema, LIMITS.PLAN_STEP_REFS),
  /** 2.140.0. The open decision its turn is, when a decision decided it. Absent from an older host. */
  decision: stepDecisionSchema.optional().catch(undefined),
})
export type StepStatus = z.infer<typeof stepStatusSchema>

/**
 * `steps.status`'s answer: a status for every step `steps.list` answers for the epic, in its order. Read one
 * step at a time: a step a reader cannot read (a turn a later version added) is left out, never the answer.
 * An epic with no published steps is `{ steps: [] }`.
 */
export const stepsStatusResult = z
  .object({ steps: each(stepStatusSchema, LIMITS.PLAN_STEPS * LIMITS.HOLDINGS_MODULES) })
  .passthrough()
export type StepsStatusResult = z.infer<typeof stepsStatusResult>

/* ------------------------------------------------------------------------ *
 * The rule
 * ------------------------------------------------------------------------ */

/** What `turnOf` reads for one step. */
export interface TurnInput {
  /** The person's done mark (`PlanStep.marked`). */
  marked?: PlanMark | null
  /** Set aside by the person (`PlanStep.aside`). */
  aside?: PlanAside | null
  /** The refs that deliver it, as the tracker reading has them. */
  refs: readonly Pick<StepRef, 'ref' | 'state'>[]
  /** The conversations started for it. */
  runs: readonly (Pick<StepRun, 'state' | 'at'> & { agent?: { name?: string; module?: string }; session?: string | null; waits?: StepRun['waits'] })[]
  /** What holds it, in words: each open gate's title and each step it comes after that is not done. */
  holds: readonly string[]
  /** 2.140.0. The open decision gates among what holds it, in order. A decision is somebody's move, never only a wait. */
  decisions?: readonly StepDecision[]
}

/** A ref the tracker says is through: merged, or closed. */
export const refSettled = (state: StepRefState): boolean => state === 'merged' || state === 'closed'

/** A list of names in a sentence, cut to fit. */
function listed(names: readonly string[], most = 160): string {
  const said: string[] = []
  let length = 0
  for (const name of names) {
    if (length + name.length > most) {
      said.push(`and ${names.length - said.length} more`)
      break
    }
    said.push(name)
    length += name.length + 2
  }
  return said.join(', ')
}

const named = (run: TurnInput['runs'][number]): string => (run.agent?.name?.trim() ? run.agent.name.trim() : 'A conversation')
const WAITS_FOR: Record<NonNullable<StepRun['waits']>, string> = {
  permission: 'waits for your leave to go on',
  answer: 'waits for your answer',
  decision: 'ended its turn with a decision for you',
}
/**
 * 2.140.0. The agent a decision's owner names, by the name to say, or null: the owner is one of the step's
 * conversations (its session id) or their agent module (its id or its name), or a module id (`a.b`). Anything
 * else — no owner, or a person or a role in words — is the person's. Compared without case. Pure.
 */
export function decisionAgent(owner: string | undefined, runs: TurnInput['runs']): string | null {
  const said = owner?.trim().toLowerCase()
  if (!said) return null
  const same = (word: string | null | undefined) => typeof word === 'string' && word.trim().toLowerCase() === said
  const run = runs.find((one) => same(one.session) || same(one.agent?.module) || same(one.agent?.name))
  if (run) return run.agent?.name?.trim() || owner!.trim()
  return said.includes('.') && MODULE_ID.test(said) ? owner!.trim() : null
}

const clip = (line: string): string => (line.length > LIMITS.REASON ? `${line.slice(0, LIMITS.REASON - 1)}…` : line)

/**
 * THE RULE: whose turn one step is, and why in words. The first that holds:
 *
 * 1. the person marked it done, or every ref that delivers it (one at least) is merged or closed → `done`;
 * 2. it is set aside → `aside`, unless a conversation is working on it;
 * 3. a conversation waits for the person, or the newest start failed → `you`;
 * 4. a conversation is working, or starting → `agent`;
 * 5. a decision gate is open → `agent` when its owner names an agent (`decisionAgent`), else `you`, with `decision`;
 * 6. a gate is open, or a step it comes after is not done → `blocked`;
 * 7. a conversation finished its turn → `you`;
 * 8. otherwise → `idle`.
 *
 * Ticking every *Done when* completes nothing: it is not read here. A conversation that is `asleep` or
 * `unknown` counts for nothing, so facts that are missing never make a step done, nor anybody's turn. Pure.
 */
export function turnOf(input: TurnInput): { turn: StepTurn; why: string; decision?: StepDecision } {
  if (input.marked) return { turn: 'done', why: clip(input.marked.says ? `You marked it done: ${input.marked.says}` : 'You marked it done.') }
  if (input.refs.length > 0 && input.refs.every((one) => refSettled(one.state))) {
    return { turn: 'done', why: clip(`What delivers it is merged or closed: ${listed(input.refs.map((one) => one.ref))}.`) }
  }
  const working = input.runs.filter((run) => run.state === 'working')
  if (input.aside && working.length === 0) return { turn: 'aside', why: 'You set it aside.' }
  const waiting = input.runs.find((run) => run.state === 'waits')
  if (waiting) return { turn: 'you', why: clip(`${named(waiting)} ${WAITS_FOR[waiting.waits ?? 'answer']}.`) }
  const newest = [...input.runs].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]
  if (newest?.state === 'failed') return { turn: 'you', why: clip(`${named(newest)} failed to start. Start it again, or look at why.`) }
  const busy = working[0] ?? input.runs.find((run) => run.state === 'starting')
  if (busy) return { turn: 'agent', why: clip(`${named(busy)} is ${busy.state === 'working' ? 'working on it' : 'starting'}.`) }
  const decision = input.decisions?.[0]
  if (decision) {
    const agent = decisionAgent(decision.owner, input.runs)
    return agent
      ? { turn: 'agent', why: clip(`${agent} has a decision to make: ${decision.title}.`), decision }
      : { turn: 'you', why: clip(`A decision waits for you: ${decision.title}.`), decision }
  }
  if (input.holds.length > 0) return { turn: 'blocked', why: clip(`It waits for ${listed(input.holds)}.`) }
  const finished = input.runs.find((run) => run.state === 'finished')
  if (finished) return { turn: 'you', why: clip(`${named(finished)} finished its turn.`) }
  return { turn: 'idle', why: 'Nobody is on it, and nothing holds it.' }
}

/* ------------------------------------------------------------------------ *
 * A whole epic
 * ------------------------------------------------------------------------ */

/** What `stepsStatusOf` asks of the host's live facts. Both are answered from what the host already holds. */
export interface StepsStatusFacts {
  /** What the tracker reading says of a ref. A ref it has not read is `unknown`. */
  refState(ref: string): StepRefState
  /** The conversations started for a step, any order: the newest `LIMITS.STEP_RUNS` are kept. */
  runsOf(module: string, id: string): readonly StepRun[]
}

/** A step as `steps.list` hands it over: enough of one for this reading. */
export type StatusStep = Pick<PlanStep, 'id' | 'title' | 'refs' | 'under' | 'after' | 'gates'> &
  Partial<Pick<PlanStep, 'marked' | 'aside'>> & { module: string }

/** A step that is done by rule 1, before any conversation is looked at. What `after` waits for. */
export function stepIsDone(step: Pick<StatusStep, 'marked' | 'refs'>, refState: (ref: string) => StepRefState): boolean {
  return Boolean(step.marked) || (step.refs.length > 0 && step.refs.every((ref) => refSettled(refState(ref))))
}

/** A gate that still holds: not marked done, and for a `ref` gate, its row not merged or closed. */
export function gateOpen(gate: Pick<PlanGate, 'done' | 'kind' | 'ref'>, refState: (ref: string) => StepRefState): boolean {
  if (gate.done) return false
  return !(gate.kind === 'ref' && gate.ref !== undefined && refSettled(refState(gate.ref)))
}

/**
 * Every step's status for one epic, in the order given (`steps.list`'s): the rule (`turnOf`) for each, with what
 * holds it worked out across the plan. A gate on a step, and an `after` on it, hold the steps `under` it too;
 * `after` names a step of the same module's plan, and holds while that step is not done by rule 1. Pure and
 * bounded; a loop of `under` is cut.
 */
export function stepsStatusOf(steps: readonly StatusStep[], facts: StepsStatusFacts): StepStatus[] {
  const key = (module: string, id: string) => JSON.stringify([module, id])
  const byKey = new Map(steps.map((step) => [key(step.module, step.id), step]))
  const doneMemo = new Map<string, boolean>()
  const done = (step: StatusStep): boolean => {
    const at = key(step.module, step.id)
    if (!doneMemo.has(at)) doneMemo.set(at, stepIsDone(step, facts.refState))
    return doneMemo.get(at)!
  }
  return steps.map((step) => {
    const holds: string[] = []
    const decisions: StepDecision[] = []
    const seen = new Set<string>()
    for (let at: StatusStep | undefined = step; at && !seen.has(key(at.module, at.id)); at = at.under === undefined ? undefined : byKey.get(key(at.module, at.under))) {
      seen.add(key(at.module, at.id))
      for (const gate of at.gates) {
        if (!gateOpen(gate, facts.refState)) continue
        if (!holds.includes(gate.title)) holds.push(gate.title)
        if (gate.kind === 'decision' && !decisions.some((one) => one.gate === gate.id)) decisions.push({ gate: gate.id, title: gate.title, ...(gate.owner ? { owner: gate.owner } : {}) })
      }
      for (const id of at.after) {
        const before = byKey.get(key(at.module, id))
        if (before && before !== step && !done(before) && !holds.includes(before.title)) holds.push(before.title)
      }
    }
    const runs = [...facts.runsOf(step.module, step.id)].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, LIMITS.STEP_RUNS)
    const refs = step.refs.map((ref) => ({ ref, state: facts.refState(ref) }))
    const { turn, why, decision } = turnOf({ marked: step.marked ?? null, aside: step.aside ?? null, refs, runs, holds, decisions })
    return { module: step.module, id: step.id, turn, why, runs, refs, ...(decision ? { decision } : {}) }
  })
}

/**
 * A run's state out of what its agent module said of it (`sessionFactsSchema`) and what the host's record of
 * the start says. `outcome`: the record's (`starting`, `failed`, or anything once it started). `facts`: what the
 * module answered, null when it did not answer in time or at all — `unknown`, never `asleep` or `finished`.
 */
export function runStateOf(outcome: string, facts: { running?: boolean; working?: boolean; waits?: unknown } | null | undefined): StepRunState {
  if (outcome === 'failed') return 'failed'
  if (!facts) return outcome === 'starting' ? 'starting' : 'unknown'
  if (facts.waits !== undefined && (SESSION_WAITS as readonly unknown[]).includes(facts.waits)) return 'waits'
  if (facts.working === true) return 'working'
  if (facts.running === false) return outcome === 'starting' ? 'starting' : 'asleep'
  if (facts.running === true) return facts.working === false ? 'finished' : outcome === 'starting' ? 'starting' : 'unknown'
  return outcome === 'starting' ? 'starting' : 'unknown'
}
