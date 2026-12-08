import { CONTENT_STEP_STATUS, type ContentChange } from '../content.js'
import { spaceKeyOf, spaceOfAsk, stepsSpaceParams } from '../space-loop.js'
import { stepsStatusOf, stepsStatusResult, stepIsDone, type StatusStep, type StepRefState, type StepRun, type StepsStatusFacts, type StepsStatusResult } from '../step-status.js'

/**
 * 2.119.0. What a module that reads whose turn a step is (`steps.status`) tests against, and what a host is held
 * to: a stand-in host that answers as one does, from facts the test moves (`fakeStepsStatusHost`), and the check
 * of a host's own answer against the rule (`expectStepsStatusConformance`). In memory: nothing is stored, which
 * is the point.
 */

/** The facts a stand-in host reads, as a test gives them. Keys of `runs` are `module id`, e.g. `'kehikot.journeys wire-it'`. */
export interface StepsStatusFixture {
  /** The steps `steps.list` answers for the epic, in its order. */
  steps: StatusStep[]
  /** What the tracker reading says of a ref. Absent: `unknown`. */
  refs?: Record<string, StepRefState>
  /** The conversations started for a step, by `module id`. */
  runs?: Record<string, StepRun[]>
}

/** The facts of a fixture, as `stepsStatusOf` asks for them. */
export function fixtureFacts(fixture: StepsStatusFixture): StepsStatusFacts {
  return {
    refState: (ref) => (fixture.refs && Object.hasOwn(fixture.refs, ref) ? fixture.refs[ref]! : 'unknown'),
    runsOf: (module, id) => {
      const key = `${module} ${id}`
      return fixture.runs && Object.hasOwn(fixture.runs, key) ? fixture.runs[key]! : []
    },
  }
}

export interface FakeStepsStatusHost {
  /** What its greeting says it answers (`answers` and `answersMore` read as one). */
  answers: readonly string[] | null
  /** A connection of one module's page or server to this host. A call older hosts refuse is refused as they do. */
  connection(module: string): { answers: readonly string[] | null; request(method: string, params: unknown): Promise<unknown> }
  /**
   * Move what the host reads: the next ask answers from it, and `content` carries a new `CONTENT_STEP_STATUS` change.
   * 2.138.0: `space` is a space's ids (`[]` is Root) or, older, an epic's slug (`[epic]`).
   */
  set(space: string | readonly string[], fixture: Partial<StepsStatusFixture>): void
  /** What the context would carry: the last change per epic. */
  content: ContentChange[]
  /** How many times it worked a status out. */
  asked: number
}

export interface FakeStepsStatusHostOptions {
  /** `older`: a host before 2.119.0, which says and answers no such method. Default `app`. */
  kind?: 'app' | 'older'
  /** Each epic's facts: the older spelling of `spaces` with `[epic]`. */
  epics?: Record<string, StepsStatusFixture>
  /** 2.138.0. Each space's facts, by its key (`spaceKeyOf`: ids joined by `/`, `''` for Root). */
  spaces?: Record<string, StepsStatusFixture>
  /** Which modules were granted `steps:read`. Default: every one. */
  grants?: (module: string) => boolean
  /** The clock, for `content`. */
  now?: () => Date
}

const refusal = (reason: string, why: string) => Object.assign(new Error(why), { reason })

/** A host that answers `steps.status` with the pure parts a real one uses (`stepsStatusOf`), and stores none of it. */
export function fakeStepsStatusHost(options: FakeStepsStatusHostOptions = {}): FakeStepsStatusHost {
  /* 2.138.0: one map, by space key; an epic is the top-level space `[epic]`. */
  const epics = new Map([...Object.entries(options.epics ?? {}), ...Object.entries(options.spaces ?? {})])
  const now = options.now ?? (() => new Date())
  const answers = options.kind === 'older' ? ['steps.list'] : ['steps.list', 'steps.status']
  const host: FakeStepsStatusHost = {
    answers,
    content: [],
    asked: 0,
    connection: (module) => ({
      answers,
      request: async (method, params) => {
        if (method !== 'steps.status' || options.kind === 'older') throw refusal('unknown-method', 'This Kehikot has no such method.')
        if (!(options.grants?.(module) ?? true)) throw refusal('not-granted', 'Its manifest does not declare steps:read.')
        const asked = stepsSpaceParams.safeParse(params ?? {})
        if (!asked.success) throw refusal('bad-params', 'Name the space (or, older, the epic).')
        const fixture = epics.get(spaceKeyOf(spaceOfAsk(asked.data)))
        host.asked += 1
        return { steps: fixture ? stepsStatusOf(fixture.steps, fixtureFacts(fixture)) : [] }
      },
    }),
    set: (space, fixture) => {
      const key = typeof space === 'string' ? space : spaceKeyOf(space)
      /* Content changes are keyed by the top-level space (`epic`); Root's is null, which counts for any. */
      const epic = key.split('/')[0] || null
      const had = epics.get(key) ?? { steps: [] }
      epics.set(key, { ...had, ...fixture })
      const at = now().toISOString()
      host.content = [...host.content.filter((one) => !(one.source === CONTENT_STEP_STATUS && one.epic === epic)), { source: CONTENT_STEP_STATUS, epic, at }]
    },
  }
  return host
}

export interface StepsStatusConformanceOptions {
  /** Asks the host under test for one space's (older: one epic's) status; resolves with what it answered. */
  ask(epic: string): Promise<unknown>
  /** The space asked about, by its key (`spaceKeyOf`), or an epic's slug. */
  epic: string
  /** The facts the host was given (its plans, its record of starts, its tracker reading, what agent modules said). */
  fixture: StepsStatusFixture
}

/**
 * What a host's `steps.status` is held to, as problems in words; `[]` when it holds. It parses; it lists every
 * step once, in order; each turn is the rule's (`stepsStatusOf`) for the same facts; asked twice with nothing
 * moved, it says the same; and no step is `done` but by the person's mark or its refs merged or closed.
 */
export async function stepsStatusConformance(options: StepsStatusConformanceOptions): Promise<string[]> {
  const problems: string[] = []
  const first = stepsStatusResult.safeParse(await options.ask(options.epic))
  if (!first.success) return [`its answer does not parse: ${first.error.issues[0]?.message ?? 'unknown'}`]
  const second = stepsStatusResult.safeParse(await options.ask(options.epic))
  if (!second.success || JSON.stringify(stripped(second.data)) !== JSON.stringify(stripped(first.data))) problems.push('asked twice with nothing moved, it said two things')
  const facts = fixtureFacts(options.fixture)
  const expected = stepsStatusOf(options.fixture.steps, facts)
  const said = first.data.steps
  const keys = (list: readonly { module: string; id: string }[]) => list.map((one) => `${one.module} ${one.id}`)
  if (JSON.stringify(keys(said)) !== JSON.stringify(keys(expected))) problems.push(`it lists ${keys(said).join(', ') || 'no step'}, not ${keys(expected).join(', ') || 'no step'}`)
  for (const one of said) {
    const want = expected.find((step) => step.module === one.module && step.id === one.id)
    if (want && want.turn !== one.turn) problems.push(`${one.module} ${one.id}: it says ${one.turn}, the rule says ${want.turn}`)
    const step = options.fixture.steps.find((two) => two.module === one.module && two.id === one.id)
    if (step && one.turn === 'done' && !stepIsDone(step, facts.refState)) problems.push(`${one.module} ${one.id}: done, though nobody marked it and its refs are not all merged or closed`)
  }
  return problems
}

/** `stepsStatusConformance`, throwing the problems as one error. */
export async function expectStepsStatusConformance(options: StepsStatusConformanceOptions): Promise<void> {
  const problems = await stepsStatusConformance(options)
  if (problems.length) throw new Error(`steps.status:\n- ${problems.join('\n- ')}`)
}

/** An answer without what a newer host may add beside the steps. */
const stripped = (result: StepsStatusResult) => result.steps
