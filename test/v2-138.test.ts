import { describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  AGENT_CHANGES_SETTING,
  CALLER_SPACE,
  CALLER_SPACE_SAYS,
  CHANGES_TAKE_BACK,
  SERVICES,
  agentTaskCallBody,
  agentTaskStartParams,
  agentTaskStopCallBody,
  callerSpaceOf,
  changeLands,
  doorPlaceSchema,
  methodParams,
  recordAddParams,
  recordKeyOf,
  recordReadParams,
  serviceDescriptor,
  spaceKeyOf,
  spaceOfAsk,
  spaceOfKey,
  spaceOwnIn,
  spaceStateRowSchema,
  spaceStepRowSchema,
  spaceTurnOf,
  spacesStatesParams,
  startSpaceOf,
  stopTarget,
  takeBackParams,
  takeBackResult,
  toolsForCaller,
  type DoorPlace,
} from '../src/index.js'
import { readSpacePlans, writeSpaceOwn, writeSpacePlan } from '../src/serve/index.js'
import { fakeStepsStatusHost } from '../src/testing/step-status.js'

/**
 * 2.138.0: one loop at every depth. A step is a child space. Every rule is run at Root (`[]`), at depth 1 and at
 * depth 5 with the SAME assertions: nothing is told which depth it is at.
 */
const DEPTHS: string[][] = [[], ['auth'], ['auth', 'sign-in', 'form', 'fields', 'email']]
const at = (ids: string[]) => (ids.length ? ids.join('/') : 'Root')

describe('which space a method asks about', () => {
  for (const ids of DEPTHS) {
    test(`steps.list and steps.status take space, at ${at(ids)}`, () => {
      for (const method of ['steps.list', 'steps.status'] as const) {
        const read = methodParams[method].safeParse({ space: ids })
        expect(read.success).toBe(true)
        expect(spaceOfAsk(read.data as { space: string[] })).toEqual(ids)
      }
      expect(spacesStatesParams.safeParse({ space: ids }).success).toBe(true)
    })
  }
  test('epic is the older spelling of space: [epic]; one of the two', () => {
    expect(spaceOfAsk(methodParams['steps.status'].parse({ epic: 'auth' }) as { epic: string })).toEqual(['auth'])
    expect(methodParams['steps.list'].safeParse({}).success).toBe(false)
    expect(methodParams['steps.list'].safeParse({ epic: 'auth', space: ['auth'] }).success).toBe(false)
  })
  test('a space key goes both ways, Root included', () => {
    for (const ids of DEPTHS) expect(spaceOfKey(spaceKeyOf(ids))).toEqual(ids)
    expect(spaceKeyOf([])).toBe('')
  })
})

describe('a space’s own facts and its turn', () => {
  test('read leniently: a field that does not parse is dropped, never the rest', () => {
    const own = spaceOwnIn({ kind: 'Not A Word', marked: { at: '2026-12-08T10:00:00Z', says: 'merged' }, aside: 'soon', doneWhen: [{ id: 'a', text: 'Works' }, { id: 'a', text: 'twice' }, 'junk'] })
    expect(own).toEqual({ marked: { at: '2026-12-08T10:00:00Z', says: 'merged' }, doneWhen: [{ id: 'a', text: 'Works', done: false }] })
    expect(spaceOwnIn(null)).toBeNull()
  })
  test('the turn is turnOf over the space’s own mark and aside', () => {
    expect(spaceTurnOf({ own: { marked: { at: '2026-12-08T10:00:00Z' } }, refs: [], runs: [], holds: [] }).turn).toBe('done')
    expect(spaceTurnOf({ own: { aside: { at: '2026-12-08T10:00:00Z' } }, refs: [], runs: [], holds: [] }).turn).toBe('aside')
    expect(spaceTurnOf({ refs: [], runs: [], holds: ['Design'] }).turn).toBe('blocked')
    expect(spaceTurnOf({ own: null, refs: [], runs: [], holds: [] }).turn).toBe('idle')
  })
  test('spaces.states rows carry a turn; a step row names its parent at any depth', () => {
    const row = spaceStateRowSchema.parse({ space: ['auth', 'sign-in'], state: 'idle', turn: 'you', turnWhy: 'A conversation finished its turn.' })
    expect(row.turn).toBe('you')
    expect(spaceStateRowSchema.parse({ space: ['auth'], state: 'idle' }).turn).toBeNull()
    expect(spaceStateRowSchema.parse({ space: ['auth'], state: 'idle', turn: 'a-later-word' }).turn).toBeNull()
    for (const ids of DEPTHS) {
      const step = spaceStepRowSchema.parse({ top: ids[0] ?? '', parent: ids, module: 'kehikot.plans', id: 'wire', state: 'idle' })
      expect(step.parent).toEqual(ids)
    }
  })
  test('a planner keeps a space’s own facts beside its plan, in that space’s own folder', () => {
    const project = mkdtempSync(join(tmpdir(), 'kehikot-138-'))
    try {
      for (const ids of DEPTHS) {
        const dir = join(project, '.kehikot', ...ids.flatMap((id) => ['spaces', id]))
        mkdirSync(dir, { recursive: true })
        writeSpacePlan(project, 'kehikot.plans', ids, { steps: [{ id: 'wire', title: 'Wire it up' }] })
        writeSpaceOwn(project, 'kehikot.plans', ids, { kind: 'feature', doneWhen: [{ id: 'works', text: 'It works' }] })
        const file = join(dir, 'modules', 'plans', 'steps.json')
        const written = JSON.parse(readFileSync(file, 'utf8'))
        expect(written.plan.steps[0].id).toBe('wire')
        expect(written.own.kind).toBe('feature')
        /* The plan written again keeps the space's own facts; taken out, the facts stay. */
        writeSpacePlan(project, 'kehikot.plans', ids, null)
        expect(JSON.parse(readFileSync(file, 'utf8')).own.kind).toBe('feature')
      }
      const read = readSpacePlans(project, [])
      expect(read.map((one) => one.ids)).toEqual(DEPTHS)
      expect(read.every((one) => one.own?.kind === 'feature' && one.plan.steps.length === 0)).toBe(true)
    } finally {
      rmSync(project, { recursive: true, force: true })
    }
  })
})

describe('starting work in a space', () => {
  for (const ids of DEPTHS) {
    test(`a module’s start names the space, at ${at(ids)}`, () => {
      const body = agentTaskCallBody.parse({ title: 'Wire it up', brief: 'Do it.', space: ids })
      expect(startSpaceOf(body)).toEqual({ space: ids })
      expect(agentTaskStartParams.parse({ project: '/p', brief: 'b', place: null, title: 't', space: ids }).space).toEqual(ids)
      expect(agentTaskStopCallBody.safeParse({ forSpace: ids }).success).toBe(true)
    })
  }
  test('step is the older spelling; not both; prepare is not started in a space', () => {
    expect(startSpaceOf(agentTaskCallBody.parse({ title: 't', brief: 'b', step: { epic: 'auth', id: 'wire' } }))).toEqual({ step: { epic: 'auth', id: 'wire' } })
    expect(agentTaskCallBody.safeParse({ title: 't', brief: 'b', step: { epic: 'auth', id: 'wire' }, space: ['auth'] }).success).toBe(false)
    expect(agentTaskCallBody.safeParse({ title: 't', brief: 'b', prepare: true, space: ['auth'] }).success).toBe(false)
    expect(agentTaskStopCallBody.safeParse({ forSpace: ['auth'], session: 's' }).success).toBe(false)
  })
  test('a stop by space is the latest start there this module made, at any depth', () => {
    const starts = DEPTHS.flatMap((ids, n) => [
      { module: 'kehikot.plans', session: `old-${n}`, space: ids },
      { module: 'kehikot.other', session: `theirs-${n}`, space: ids },
      { module: 'kehikot.plans', session: `new-${n}`, space: ids },
    ])
    DEPTHS.forEach((ids, n) => expect(stopTarget({ forSpace: ids }, 'kehikot.plans', starts)).toEqual({ ok: true, session: `new-${n}` }))
    expect(stopTarget({ forSpace: ['elsewhere'] }, 'kehikot.plans', starts).ok).toBe(false)
  })
})

describe('the record is one per space', () => {
  for (const ids of DEPTHS) {
    test(`record.add and record.read take space, at ${at(ids)}`, () => {
      expect(recordAddParams.safeParse({ space: ids, kind: 'note', text: 'A note' }).success).toBe(true)
      expect(recordReadParams.safeParse({ space: ids }).success).toBe(true)
      expect(recordKeyOf({ space: ids })).toBe(`space ${ids.join('/')}`)
    })
  }
  test('space or (older) step: exactly one', () => {
    expect(recordAddParams.safeParse({ step: { module: 'kehikot.plans', epic: 'auth', id: 'wire' }, kind: 'note', text: 'A note' }).success).toBe(true)
    expect(recordAddParams.safeParse({ kind: 'note', text: 'A note' }).success).toBe(false)
    expect(recordReadParams.safeParse({ space: [], step: { module: 'kehikot.plans', epic: 'auth', id: 'wire' } }).success).toBe(false)
  })
})

describe('a tool that acts on its caller’s own space', () => {
  const place = (startedIn: string[] | null): DoorPlace =>
    doorPlaceSchema.parse({ token: 'a'.repeat(24), projectId: '00000000-0000-4000-8000-000000000000', project: '/p', epic: null, parts: [], kehikko: null, startedIn })
  const tools = [{ name: 'note_here', acts: CALLER_SPACE }, { name: 'read' }]
  for (const ids of DEPTHS) {
    test(`listed and served only for the space the host started it in, at ${at(ids)}`, () => {
      expect(toolsForCaller(tools, place(ids)).map((one) => one.name)).toEqual(['note_here', 'read'])
      const mine = callerSpaceOf(place(ids), {})
      expect(mine.ok && mine.space).toEqual(ids)
      expect(mine.ok && mine.changes).toBe('land')
      expect(callerSpaceOf(place(ids), { space: ids }).ok).toBe(true)
      const other = callerSpaceOf(place(ids), { space: [...ids, 'deeper'] })
      expect(!other.ok && other.why).toBe(CALLER_SPACE_SAYS.notYours(ids))
    })
  }
  test('not listed, and refused in words, for a caller started in no space', () => {
    expect(toolsForCaller(tools, place(null)).map((one) => one.name)).toEqual(['read'])
    const none = callerSpaceOf(place(null), {})
    expect(!none.ok && none.why).toBe(CALLER_SPACE_SAYS.noSpace)
    expect(callerSpaceOf(null, {}).ok).toBe(false)
  })
})

describe('an agent’s change, and Take back (#181)', () => {
  test('the ask-first setting word; anything but ask lands', () => {
    expect(AGENT_CHANGES_SETTING.label).toBe('Ask before agents change things')
    expect(changeLands('ask')).toBe(false)
    expect(changeLands('land')).toBe(true)
    expect(changeLands(undefined)).toBe(true)
    expect(doorPlaceSchema.parse({ token: 'a'.repeat(24), projectId: '00000000-0000-4000-8000-000000000000', project: '/p', epic: null, parts: [], kehikko: null, changes: 'ask' }).changes).toBe('ask')
  })
  test('changes.takeBack is a service; the host posts the space, the op and the row; a refusal says why', () => {
    expect(SERVICES[CHANGES_TAKE_BACK]).toBeDefined()
    expect(serviceDescriptor(CHANGES_TAKE_BACK, { takeBack: '/api/take-back' })).toEqual({ takeBack: '/api/take-back' })
    for (const ids of DEPTHS) expect(takeBackParams.safeParse({ project: '/p', space: ids, op: 'op-1', row: 'r1' }).success).toBe(true)
    expect(takeBackResult.safeParse({ outcome: 'refused', why: '' }).success).toBe(false)
    expect(takeBackResult.parse({ outcome: 'taken-back' }).why).toBe('')
  })
})

describe('conformance fakes', () => {
  test('the steps.status stand-in answers by space at any depth, and by the older epic', async () => {
    const host = fakeStepsStatusHost({
      spaces: Object.fromEntries(DEPTHS.map((ids) => [spaceKeyOf(ids), { steps: [{ module: 'kehikot.plans', id: 'wire', title: 'Wire', refs: [], after: [], gates: [] }] }])),
    })
    const ask = host.connection('kehikot.plans').request
    for (const ids of DEPTHS) expect(((await ask('steps.status', { space: ids })) as { steps: unknown[] }).steps).toHaveLength(1)
    expect(((await ask('steps.status', { epic: 'auth' })) as { steps: unknown[] }).steps).toHaveLength(1)
    host.set([], { steps: [] })
    expect(((await ask('steps.status', { space: [] })) as { steps: unknown[] }).steps).toHaveLength(0)
  })
})

describe('work through the tree: delegate down, report up (notes 20)', () => {
  test('the notes version moved, and every start says both halves, at Root and at any depth', async () => {
    const { NOTES_VERSION, spacesWorkLine, startNotes, treeLine } = await import('../src/index.js')
    expect(NOTES_VERSION).toBeGreaterThanOrEqual(20)
    const line = spacesWorkLine('kehikko')
    for (const words of ['Down — delegate', 'sub-space’s conversation', 'start_in_space', 'tell its live conversation', 'rather than being done here or by your own subagents', 'edit_space', 'small glue',
      'Up — report', 'finish, are blocked or need a decision', 'parent space’s conversation', 'what was done, what is left and what is needed',
      'Only a conversation with no parent conversation', 'asks the person directly', 'the same at Root and at every depth']) {
      expect(line).toContain(words)
    }
    expect(line).not.toContain('⟦')
    for (const epic of [null, 'auth']) {
      const text = startNotes({ self: { module: 'kehikot.claude', name: 'Claude', door: 'kehikko-claude' }, place: { project: '/p', epic, parts: [], kehikko: null }, modules: [], absent: [], hostDoor: 'kehikko' })
      expect(text).toContain(treeLine('kehikko'))
    }
  })
})
