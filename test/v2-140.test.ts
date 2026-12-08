import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  PROTOCOL,
  STEP_TURNS,
  decisionAgent,
  spaceTurnOf,
  stepsStatusOf,
  stepsStatusResult,
  turnOf,
  type PlanGate,
  type StatusStep,
  type StepRun,
  type StepRunState,
  type TurnInput,
} from '../src/index.js'
import { fixtureFacts } from '../src/testing/index.js'

/**
 * 2.140.0: an open decision gate is somebody's move, never only a wait. It is the person's turn, unless its owner
 * names an agent — one of the step's conversations, their agent module, or a module id — which makes it that
 * agent's. The same rule for every step, every space and every project.
 */

const REPO = join(import.meta.dir, '..')
const AT = '2026-12-08T10:00:00.000Z'
const run = (state: StepRunState, extra: Partial<StepRun> = {}): StepRun => ({ agent: { module: 'kehikot.vibe', name: 'Vibe' }, session: 'conv-7', state, at: AT, ...extra })
const input = (over: Partial<TurnInput> = {}): TurnInput => ({ refs: [], runs: [], holds: [], ...over })
const step = (id: string, over: Partial<StatusStep> = {}): StatusStep => ({ module: 'kehikot.plans', id, title: `Step ${id}`, refs: [], after: [], gates: [], ...over })
const gate = (id: string, over: Partial<PlanGate> = {}): PlanGate => ({ id, title: `Gate ${id}`, kind: 'decision', waitsOn: [], done: false, ...over })
const legal = { gate: 'legal', title: 'Legal sign-off' }

describe('the version', () => {
  test('is in the changelog, and PROTOCOL is still 2', () => {
    expect(PROTOCOL).toBe(2)
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.140.0')
  })
  test('the turns say a decision is somebody’s', () => {
    expect(STEP_TURNS.you).toContain('decision')
    expect(STEP_TURNS.agent).toContain('decision')
  })
})

describe('turnOf, an open decision', () => {
  test('with no owner, it is the person’s, and says so', () => {
    const said = turnOf(input({ holds: ['Legal sign-off'], decisions: [legal] }))
    expect(said).toEqual({ turn: 'you', why: 'A decision waits for you: Legal sign-off.', decision: legal })
  })
  test('an owner in words (a person or a role) is the person’s', () => {
    expect(turnOf(input({ holds: ['x'], decisions: [{ ...legal, owner: 'the legal team' }] })).turn).toBe('you')
  })
  test('an owner naming one of its conversations, their agent module or a module id is that agent’s', () => {
    const runs = [run('asleep')]
    for (const owner of ['conv-7', 'kehikot.vibe', 'vibe', ' VIBE ']) {
      const said = turnOf(input({ runs, holds: ['x'], decisions: [{ ...legal, owner }] }))
      expect([owner, said.turn, said.why]).toEqual([owner, 'agent', 'Vibe has a decision to make: Legal sign-off.'])
    }
    expect(turnOf(input({ holds: ['x'], decisions: [{ ...legal, owner: 'kehikot.codex' }] }))).toEqual({ turn: 'agent', why: 'kehikot.codex has a decision to make: Legal sign-off.', decision: { ...legal, owner: 'kehikot.codex' } })
  })
  test('it comes after the conversations and before blocked and a finished turn', () => {
    expect(turnOf(input({ runs: [run('working')], decisions: [legal] })).turn).toBe('agent')
    expect(turnOf(input({ runs: [run('working')], decisions: [legal] })).decision).toBeUndefined()
    expect(turnOf(input({ runs: [run('waits')], decisions: [legal] })).why).toContain('waits for your answer')
    expect(turnOf(input({ runs: [run('finished')], holds: ['Step one'], decisions: [legal] })).decision).toEqual(legal)
    expect(turnOf(input({ aside: { at: AT }, decisions: [legal] })).turn).toBe('aside')
    expect(turnOf(input({ marked: { at: AT }, decisions: [legal] })).turn).toBe('done')
    expect(turnOf(input({ holds: ['Step one'] })).turn).toBe('blocked')
  })
  test('a space’s turn is the same rule', () => {
    expect(spaceTurnOf({ refs: [], runs: [], holds: ['x'], decisions: [legal] }).turn).toBe('you')
  })
  test('decisionAgent: nothing named is nobody', () => {
    expect(decisionAgent(undefined, [run('working')])).toBeNull()
    expect(decisionAgent('  ', [run('working')])).toBeNull()
    expect(decisionAgent('Jaakko', [])).toBeNull()
  })
})

describe('stepsStatusOf, decisions across the plan', () => {
  test('an open decision gate decides the step and those under it, under its gate id; one decided or of another kind does not', () => {
    const steps = [
      step('top', { gates: [gate('legal', { title: 'Legal sign-off', owner: 'kehikot.codex' })] }),
      step('child', { under: 'top' }),
      step('work', { gates: [gate('w', { kind: 'work' })] }),
      step('decided', { gates: [gate('d', { done: true })] }),
    ]
    const said = stepsStatusOf(steps, fixtureFacts({ steps }))
    expect(said.map((one) => one.turn)).toEqual(['agent', 'agent', 'blocked', 'idle'])
    expect(said[0]!.decision).toEqual({ gate: 'legal', title: 'Legal sign-off', owner: 'kehikot.codex' })
    expect(said[1]!.decision?.gate).toBe('legal')
    expect(said[2]!.decision).toBeUndefined()
    expect(stepsStatusResult.parse({ steps: said }).steps[0]!.decision?.gate).toBe('legal')
  })
  test('an older reader’s answer without decision still parses; a bad one costs only the decision', () => {
    const one = { module: 'kehikot.plans', id: 'a', turn: 'you', why: 'w', runs: [], refs: [] }
    expect(stepsStatusResult.parse({ steps: [one] }).steps[0]!.decision).toBeUndefined()
    expect(stepsStatusResult.parse({ steps: [{ ...one, decision: { gate: 'NOT AN ID' } }] }).steps).toHaveLength(1)
  })
})
