import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  ANSWERS_MORE_METHODS,
  CONTENT_STEP_STATUS,
  LIMITS,
  METHODS,
  METHOD_SINCE,
  PROTOCOL,
  SERVER_METHODS,
  SERVER_METHOD_SINCE,
  STEP_RUN_STATE_NAMES,
  STEP_TURN_NAMES,
  contentChangeSchema,
  contentStamp,
  methodParams,
  needsProject,
  planIn,
  planStepSchema,
  resultSchemaFor,
  runStateOf,
  splitAnswers,
  stepsStatusOf,
  stepsStatusResult,
  turnOf,
  type StatusStep,
  type StepRefState,
  type StepRun,
  type StepRunState,
  type TurnInput,
} from '../src/index.js'
import { expectStepsStatusConformance, fakeStepsStatusHost, fixtureFacts, stepsStatusConformance, type StepsStatusFixture } from '../src/testing/index.js'

/**
 * 2.119.0: whose turn a step is, read and never stored. The rule is one pure function, held here to a table of
 * every turn and to properties over generated facts: worked out twice it says the same, and facts that are
 * missing never make a step done.
 */

const REPO = join(import.meta.dir, '..')
const AT = '2026-12-02T10:00:00.000Z'
const LATER = '2026-12-02T11:00:00.000Z'
const run = (state: StepRunState, extra: Partial<StepRun> = {}): StepRun => ({ agent: { module: 'kehikot.agent', name: 'Agent' }, session: 's1', state, at: AT, ...extra })
const input = (over: Partial<TurnInput> = {}): TurnInput => ({ refs: [], runs: [], holds: [], ...over })
const step = (id: string, over: Partial<StatusStep> = {}): StatusStep => ({ module: 'kehikot.plans', id, title: `Step ${id}`, refs: [], after: [], gates: [], ...over })

describe('the version', () => {
  test('is 2.119.0, and PROTOCOL is still 2', () => {
    expect(PROTOCOL).toBe(2)
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.119.0')
    /* Later versions came after it; the package says the newest (build.test.ts holds which). */
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8').indexOf('## 2.119.0')).toBeGreaterThan(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8').indexOf(`## ${JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version}`))
  })
})

describe('steps.status, the method', () => {
  test('is under steps:read, a page and a server ask it, and a server names its project', () => {
    expect(METHODS['steps.status']).toBe('steps:read')
    expect(SERVER_METHODS).toContain('steps.status')
    expect(needsProject('steps.status')).toBe(true)
    expect(METHOD_SINCE['steps.status']).toBe('2.119.0')
    expect(SERVER_METHOD_SINCE['steps.status']).toBe('2.119.0')
  })
  test('is said in answersMore, never in answers (the 2.118.0 rule)', () => {
    expect(ANSWERS_MORE_METHODS as readonly string[]).toContain('steps.status')
    expect(splitAnswers(['steps.list', 'steps.status'])).toEqual({ answers: ['steps.list'], answersMore: ['steps.status'] })
  })
  test('takes an epic and nothing it does not know', () => {
    expect(methodParams['steps.status'].safeParse({ epic: 'wide' }).success).toBe(true)
    expect(methodParams['steps.status'].safeParse({}).success).toBe(false)
    expect(methodParams['steps.status'].safeParse({ epic: '../x' }).success).toBe(false)
    expect(resultSchemaFor('steps.status')).toBe(stepsStatusResult)
  })
  test('content.changed has a source of its own, a word and no module id', () => {
    expect(CONTENT_STEP_STATUS).toBe('step-status')
    expect(contentChangeSchema.safeParse({ source: CONTENT_STEP_STATUS, epic: 'wide', at: AT }).success).toBe(true)
    const content = [{ source: CONTENT_STEP_STATUS, epic: 'wide', at: AT }]
    expect(contentStamp(content, { sources: [CONTENT_STEP_STATUS], epic: 'wide' })).not.toBe('')
    expect(contentStamp(content, { sources: [CONTENT_STEP_STATUS], epic: 'other' })).toBe('')
  })
})

describe('the answer, as a module reads it', () => {
  const good = { module: 'kehikot.plans', id: 'a', turn: 'you', why: 'Agent waits for your answer.', runs: [run('waits', { waits: 'answer' })], refs: [{ ref: 'o/r#1', state: 'open' }] }
  test('a whole answer parses', () => {
    expect(stepsStatusResult.parse({ steps: [good] }).steps).toHaveLength(1)
  })
  test('a step with a turn a later version added is left out, never the answer', () => {
    const read = stepsStatusResult.parse({ steps: [good, { ...good, id: 'b', turn: 'later-turn' }], beside: 1 })
    expect(read.steps.map((one) => one.id)).toEqual(['a'])
    expect((read as Record<string, unknown>).beside).toBe(1)
  })
  test('a run state or ref state it does not know is unknown, never idle or done', () => {
    const read = stepsStatusResult.parse({ steps: [{ ...good, runs: [{ ...run('working'), state: 'dreaming' }], refs: [{ ref: 'o/r#1', state: 'shelved' }] }] })
    expect(read.steps[0]!.runs[0]!.state).toBe('unknown')
    expect(read.steps[0]!.refs[0]!.state).toBe('unknown')
  })
  test('bounded: at most STEP_RUNS runs, a why of REASON, and a relative folder is dropped', () => {
    const many = Array.from({ length: 20 }, () => run('working'))
    const read = stepsStatusResult.parse({ steps: [{ ...good, runs: many, why: 'x'.repeat(LIMITS.REASON + 1) }, { ...good, id: 'c', runs: [{ ...run('working'), folder: 'relative/here' }] }] })
    expect(read.steps[0]!.runs).toHaveLength(LIMITS.STEP_RUNS)
    expect(read.steps[0]!.why).toBe('')
    expect(read.steps[1]!.runs[0]!.folder).toBeUndefined()
  })
  test('not an object, or no steps: none, never a throw', () => {
    expect(stepsStatusResult.parse({}).steps).toEqual([])
    expect(stepsStatusResult.parse({ steps: 'no' }).steps).toEqual([])
  })
})

describe("a step's mark and set aside, as a plan keeps them", () => {
  test('written and read', () => {
    const parsed = planStepSchema.parse({ id: 'a', title: 'A', marked: { at: AT, says: 'merged in !81' }, aside: { at: AT } })
    expect(parsed.marked).toEqual({ at: AT, says: 'merged in !81' })
    expect(parsed.aside).toEqual({ at: AT })
  })
  test('a writer is held to one line and a time', () => {
    expect(planStepSchema.safeParse({ id: 'a', title: 'A', marked: { at: AT, says: 'two\nlines' } }).success).toBe(false)
    expect(planStepSchema.safeParse({ id: 'a', title: 'A', marked: { at: 'yesterday' } }).success).toBe(false)
    expect(planStepSchema.safeParse({ id: 'a', title: 'A', marked: { at: AT, says: 'x'.repeat(LIMITS.PLAN_MARK_SAYS + 1) } }).success).toBe(false)
  })
  test('a reader drops a bad mark or aside, never the step', () => {
    const plan = planIn({ steps: [{ id: 'a', title: 'A', marked: { at: 'soon' }, aside: 5 }, { id: 'b', title: 'B', marked: { at: AT } }] })!
    expect(plan.steps.map((one) => one.id)).toEqual(['a', 'b'])
    expect(plan.steps[0]!.marked).toBeUndefined()
    expect(plan.steps[0]!.aside).toBeUndefined()
    expect(plan.steps[1]!.marked).toEqual({ at: AT })
  })
})

describe('the rule, a table of every turn', () => {
  const cases: [string, TurnInput, string][] = [
    ['marked by the person', input({ marked: { at: AT } }), 'done'],
    ['marked wins over a working run and an open ref', input({ marked: { at: AT }, runs: [run('working')], refs: [{ ref: '!1', state: 'open' }] }), 'done'],
    ['marked wins over what holds it', input({ marked: { at: AT }, holds: ['Legal'] }), 'done'],
    ['every delivering ref merged or closed', input({ refs: [{ ref: '!1', state: 'merged' }, { ref: '#2', state: 'closed' }] }), 'done'],
    ['one ref still open', input({ refs: [{ ref: '!1', state: 'merged' }, { ref: '#2', state: 'open' }] }), 'idle'],
    ['a ref unread', input({ refs: [{ ref: '!1', state: 'merged' }, { ref: '#2', state: 'unknown' }] }), 'idle'],
    ['set aside', input({ aside: { at: AT } }), 'aside'],
    ['set aside beats a waiting run', input({ aside: { at: AT }, runs: [run('waits')] }), 'aside'],
    ['set aside beats blocked', input({ aside: { at: AT }, holds: ['Legal'] }), 'aside'],
    ['a working run beats set aside', input({ aside: { at: AT }, runs: [run('working')] }), 'agent'],
    ['a run waits', input({ runs: [run('waits', { waits: 'permission' })] }), 'you'],
    ['a run waits, another works', input({ runs: [run('working'), run('waits')] }), 'you'],
    ['the newest start failed', input({ runs: [run('failed')] }), 'you'],
    ['an older failure under a newer working run', input({ runs: [run('failed'), run('working', { at: LATER })] }), 'agent'],
    ['a run works', input({ runs: [run('working')] }), 'agent'],
    ['a run starts', input({ runs: [run('starting')] }), 'agent'],
    ['a working run beats what holds it', input({ runs: [run('working')], holds: ['Legal'] }), 'agent'],
    ['a gate or an after', input({ holds: ['Legal'] }), 'blocked'],
    ['blocked beats a finished turn', input({ holds: ['Legal'], runs: [run('finished')] }), 'blocked'],
    ['a run finished its turn', input({ runs: [run('finished')] }), 'you'],
    ['a run asleep', input({ runs: [run('asleep')] }), 'idle'],
    ['a run unknown', input({ runs: [run('unknown')] }), 'idle'],
    ['nothing at all', input(), 'idle'],
  ]
  for (const [name, given, turn] of cases) test(`${name} → ${turn}`, () => expect(turnOf(given).turn).toBe(turn as never))

  test('why is words, at most REASON, and names what it read', () => {
    expect(turnOf(input({ marked: { at: AT, says: 'merged in !81' } })).why).toBe('You marked it done: merged in !81')
    expect(turnOf(input({ runs: [run('waits', { waits: 'permission', agent: { module: 'kehikot.agent', name: 'Claude' } })] })).why).toBe('Claude waits for your leave to go on.')
    expect(turnOf(input({ holds: ['Legal decision', 'Step one'] })).why).toBe('It waits for Legal decision, Step one.')
    const long = turnOf(input({ holds: Array.from({ length: 80 }, (_, i) => `A long gate title number ${i}`) })).why
    expect(long.length).toBeLessThanOrEqual(LIMITS.REASON)
    expect(long).toContain('more')
  })
  test('ticking every Done when completes nothing: the rule does not read it', () => {
    const plan = planIn({ steps: [{ id: 'a', title: 'A', doneWhen: [{ id: 'x', text: 'It works', done: true }] }] })!
    expect(stepsStatusOf([{ ...plan.steps[0]!, module: 'kehikot.plans' }], fixtureFacts({ steps: [] }))[0]!.turn).toBe('idle')
  })
})

describe('a run, out of what its agent module said', () => {
  const cases: [string, string, Parameters<typeof runStateOf>[1], StepRunState][] = [
    ['the start failed', 'failed', { running: true, working: true }, 'failed'],
    ['no answer, still starting', 'starting', null, 'starting'],
    ['no answer, once started', 'started', null, 'unknown'],
    ['waits, whatever working says', 'started', { running: true, working: true, waits: 'answer' }, 'waits'],
    ['an odd waits is not read', 'started', { running: true, working: false, waits: 'coffee' }, 'finished'],
    ['working', 'started', { running: true, working: true }, 'working'],
    ['not running', 'started', { running: false }, 'asleep'],
    ['runs, turn ended', 'started', { running: true, working: false }, 'finished'],
    ['runs, turn not said', 'started', { running: true }, 'unknown'],
    ['says nothing', 'started', {}, 'unknown'],
  ]
  for (const [name, outcome, facts, state] of cases) test(`${name} → ${state}`, () => expect(runStateOf(outcome, facts)).toBe(state))
})

describe('a whole epic', () => {
  test('a gate holds the step and those under it; a ref gate is through when its row closes', () => {
    const steps = [
      step('goal'),
      step('top', { under: 'goal', gates: [{ id: 'legal', title: 'Legal', kind: 'decision', waitsOn: [], done: false }] }),
      step('child', { under: 'top' }),
      step('reffed', { gates: [{ id: 'up', title: 'Upstream', kind: 'ref', ref: 'o/r#9', waitsOn: [], done: false }] }),
    ]
    const turns = (refs: Record<string, StepRefState>) => stepsStatusOf(steps, fixtureFacts({ steps, refs })).map((one) => one.turn)
    /* `legal` is a decision: the person's since 2.140.0 (test/v2-140.test.ts), on the step and those under it. */
    expect(turns({})).toEqual(['idle', 'you', 'you', 'blocked'])
    expect(turns({ 'o/r#9': 'closed' })).toEqual(['idle', 'you', 'you', 'idle'])
    const decided = steps.map((one) => (one.id === 'top' ? { ...one, gates: [{ ...one.gates[0]!, done: true }] } : one))
    expect(stepsStatusOf(decided, fixtureFacts({ steps: decided })).map((one) => one.turn)).toEqual(['idle', 'idle', 'idle', 'blocked'])
  })
  test('after holds until that step is done by its mark or its refs, and holds those under it', () => {
    const steps = [step('one', { refs: ['!1'] }), step('two', { after: ['one'] }), step('under-two', { under: 'two' })]
    expect(stepsStatusOf(steps, fixtureFacts({ steps })).map((one) => one.turn)).toEqual(['idle', 'blocked', 'blocked'])
    expect(stepsStatusOf(steps, fixtureFacts({ steps, refs: { '!1': 'merged' } })).map((one) => one.turn)).toEqual(['done', 'idle', 'idle'])
    const marked = [{ ...steps[0]!, marked: { at: AT } }, steps[1]!, steps[2]!]
    expect(stepsStatusOf(marked, fixtureFacts({ steps: marked })).map((one) => one.turn)).toEqual(['done', 'idle', 'idle'])
  })
  test('after names a step of the same module only', () => {
    const steps = [step('one'), { ...step('two', { after: ['one'] }), module: 'kehikot.other' }]
    expect(stepsStatusOf(steps, fixtureFacts({ steps })).map((one) => one.turn)).toEqual(['idle', 'idle'])
  })
  test('a loop of under is cut', () => {
    const steps = [step('a', { under: 'b' }), step('b', { under: 'a', gates: [{ id: 'g', title: 'G', kind: 'work', waitsOn: [], done: false }] })]
    expect(stepsStatusOf(steps, fixtureFacts({ steps })).map((one) => one.turn)).toEqual(['blocked', 'blocked'])
  })
  test('runs: the newest first, at most STEP_RUNS; refs as the reading has them', () => {
    const runs = Array.from({ length: 12 }, (_, i) => run('asleep', { session: `s${i}`, at: new Date(Date.parse(AT) + i * 1000).toISOString() }))
    const steps = [step('a', { refs: ['!1', '#2'] })]
    const [one] = stepsStatusOf(steps, fixtureFacts({ steps, runs: { 'kehikot.plans a': runs }, refs: { '!1': 'open' } }))
    expect(one!.runs).toHaveLength(LIMITS.STEP_RUNS)
    expect(one!.runs[0]!.session).toBe('s11')
    expect(one!.refs).toEqual([{ ref: '!1', state: 'open' }, { ref: '#2', state: 'unknown' }])
    expect(stepsStatusResult.safeParse({ steps: [one] }).success).toBe(true)
  })
})

/* ------------------------------------------------------------------------ *
 * Properties over generated facts (a seeded generator: the same run every time)
 * ------------------------------------------------------------------------ */

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = <T>(random: () => number, list: readonly T[]): T => list[Math.floor(random() * list.length)]!

function generated(seed: number): StepsStatusFixture {
  const random = rng(seed)
  const count = 1 + Math.floor(random() * 8)
  const ids = Array.from({ length: count }, (_, i) => `s${i}`)
  const refNames = ['!1', '!2', '#3', '#4', 'o/r#5']
  const steps: StatusStep[] = ids.map((id, i) => ({
    module: random() < 0.8 ? 'kehikot.plans' : 'kehikot.other',
    id,
    title: `Step ${id}`,
    refs: refNames.filter(() => random() < 0.3),
    after: ids.filter((other, j) => j !== i && random() < 0.2),
    gates: random() < 0.3 ? [{ id: 'g', title: 'Gate', kind: pick(random, ['decision', 'ref', 'work'] as const), ref: pick(random, refNames), waitsOn: [], done: random() < 0.5 }] : [],
    ...(random() < 0.4 ? { under: pick(random, ids) } : {}),
    ...(random() < 0.15 ? { marked: { at: AT } } : {}),
    ...(random() < 0.15 ? { aside: { at: AT } } : {}),
  }))
  const refs: Record<string, StepRefState> = {}
  for (const ref of refNames) if (random() < 0.7) refs[ref] = pick(random, ['open', 'merged', 'closed', 'unknown'] as const)
  const runs: Record<string, StepRun[]> = {}
  for (const one of steps) {
    const n = Math.floor(random() * 4)
    if (n) runs[`${one.module} ${one.id}`] = Array.from({ length: n }, (_, i) => run(pick(random, STEP_RUN_STATE_NAMES), { session: `x${i}`, at: new Date(Date.parse(AT) + Math.floor(random() * 1e6)).toISOString() }))
  }
  return { steps, refs, runs }
}

describe('properties', () => {
  const SEEDS = Array.from({ length: 400 }, (_, i) => i + 1)
  test('worked out twice from the same facts, it says the same', () => {
    for (const seed of SEEDS) {
      const fixture = generated(seed)
      expect(JSON.stringify(stepsStatusOf(fixture.steps, fixtureFacts(fixture)))).toBe(JSON.stringify(stepsStatusOf(structuredClone(fixture.steps), fixtureFacts(structuredClone(fixture)))))
    }
  })
  test('facts missing never make a step done: no run facts and no reading, and only a mark is done', () => {
    for (const seed of SEEDS) {
      const fixture = generated(seed)
      for (const one of stepsStatusOf(fixture.steps, fixtureFacts({ steps: fixture.steps }))) {
        const marked = Boolean(fixture.steps.find((s) => s.module === one.module && s.id === one.id)!.marked)
        expect([one.id, one.turn === 'done']).toEqual([one.id, marked])
      }
    }
  })
  test('a run turning unknown never makes a step done, nor takes it from done', () => {
    for (const seed of SEEDS) {
      const fixture = generated(seed)
      const blind = { ...fixture, runs: Object.fromEntries(Object.entries(fixture.runs ?? {}).map(([k, list]) => [k, list.map((r) => ({ ...r, state: 'unknown' as const }))])) }
      const before = stepsStatusOf(fixture.steps, fixtureFacts(fixture))
      const after = stepsStatusOf(fixture.steps, fixtureFacts(blind))
      before.forEach((one, i) => expect(one.turn === 'done').toBe(after[i]!.turn === 'done'))
    }
  })
  test('every turn is one of STEP_TURNS, every why fits, and the answer parses', () => {
    const seen = new Set<string>()
    for (const seed of SEEDS) {
      const fixture = generated(seed)
      const steps = stepsStatusOf(fixture.steps, fixtureFacts(fixture))
      for (const one of steps) {
        expect(STEP_TURN_NAMES).toContain(one.turn)
        expect(one.why.length).toBeGreaterThan(0)
        expect(one.why.length).toBeLessThanOrEqual(LIMITS.REASON)
        seen.add(one.turn)
      }
      expect(stepsStatusResult.parse({ steps }).steps).toHaveLength(steps.length)
    }
    expect([...seen].sort()).toEqual([...STEP_TURN_NAMES].sort())
  })
  test('the order of runs given does not matter', () => {
    for (const seed of SEEDS) {
      const fixture = generated(seed)
      const reversed = { ...fixture, runs: Object.fromEntries(Object.entries(fixture.runs ?? {}).map(([k, list]) => [k, [...list].reverse()])) }
      expect(stepsStatusOf(fixture.steps, fixtureFacts(reversed)).map((one) => one.turn)).toEqual(stepsStatusOf(fixture.steps, fixtureFacts(fixture)).map((one) => one.turn))
    }
  })
})

describe('the stand-in host, and what a host is held to', () => {
  const fixture: StepsStatusFixture = { steps: [step('a', { refs: ['!1'] }), step('b', { after: ['a'] })], runs: { 'kehikot.plans a': [run('working')] } }
  test('answers from the rule, and stores nothing: a moved fact is the next answer', async () => {
    const host = fakeStepsStatusHost({ epics: { wide: fixture }, now: () => new Date(AT) })
    const page = host.connection('kehikot.plans')
    expect(host.answers).toContain('steps.status')
    expect(((await page.request('steps.status', { epic: 'wide' })) as { steps: { turn: string }[] }).steps.map((one) => one.turn)).toEqual(['agent', 'blocked'])
    host.set('wide', { refs: { '!1': 'merged' } })
    expect(contentStamp(host.content, { sources: [CONTENT_STEP_STATUS], epic: 'wide' })).toContain('wide')
    expect(((await page.request('steps.status', { epic: 'wide' })) as { steps: { turn: string }[] }).steps.map((one) => one.turn)).toEqual(['done', 'idle'])
    expect(host.asked).toBe(2)
    expect(await page.request('steps.status', { epic: 'none' })).toEqual({ steps: [] })
  })
  test('an older host says no such method, and refuses it as one does', async () => {
    const host = fakeStepsStatusHost({ kind: 'older' })
    expect(host.answers).not.toContain('steps.status')
    expect(host.connection('kehikot.plans').request('steps.status', { epic: 'wide' })).rejects.toMatchObject({ reason: 'unknown-method' })
  })
  test('a module not granted steps:read is refused', async () => {
    const host = fakeStepsStatusHost({ epics: { wide: fixture }, grants: () => false })
    expect(host.connection('kehikot.plans').request('steps.status', { epic: 'wide' })).rejects.toMatchObject({ reason: 'not-granted' })
  })
  test('the stand-in holds to the conformance', async () => {
    const host = fakeStepsStatusHost({ epics: { wide: fixture } })
    await expectStepsStatusConformance({ ask: (epic) => host.connection('kehikot.plans').request('steps.status', { epic }), epic: 'wide', fixture })
  })
  test('the conformance catches a host that stores a turn, says done without cause, or drops a step', async () => {
    let calls = 0
    const sticky = async () => ({ steps: [{ module: 'kehikot.plans', id: 'a', turn: calls++ ? 'you' : 'agent', why: 'w', runs: [], refs: [] }, { module: 'kehikot.plans', id: 'b', turn: 'blocked', why: 'w', runs: [], refs: [] }] })
    expect((await stepsStatusConformance({ ask: sticky, epic: 'wide', fixture })).join('\n')).toContain('two things')
    const eager = async () => ({ steps: [{ module: 'kehikot.plans', id: 'a', turn: 'done', why: 'w', runs: [], refs: [] }, { module: 'kehikot.plans', id: 'b', turn: 'blocked', why: 'w', runs: [], refs: [] }] })
    expect((await stepsStatusConformance({ ask: eager, epic: 'wide', fixture })).join('\n')).toContain('done, though nobody marked it')
    const short = async () => ({ steps: [{ module: 'kehikot.plans', id: 'a', turn: 'agent', why: 'w', runs: [], refs: [] }] })
    expect((await stepsStatusConformance({ ask: short, epic: 'wide', fixture })).join('\n')).toContain('it lists')
    expect(await stepsStatusConformance({ ask: async () => 'nonsense', epic: 'wide', fixture })).toHaveLength(1)
  })
})
