import { afterEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  AGENT_TASKS,
  CALLER_DRAFT_SAYS,
  PREPARE_SAYS,
  TASK_TAKES,
  agentTaskCallBody,
  agentTaskStartParams,
  agentTaskStopCallBody,
  agentTasksSchema,
  asksPerson,
  callerDraftOf,
  doorPlaceSchema,
  onlyReads,
  prepareRefused,
  preparingRefuses,
  readServiceCall,
  serviceRequest,
  stopTarget,
  taskTaken,
  tasksPrepare,
  tasksTake,
  toolsForCaller,
  type DoorPlace,
} from '../src/index.js'
import { acceptTask, callService, callerTools, vouchHost } from '../src/serve/index.js'
import { agentConformance, fakeServiceHost, fakeServiceProvider, type AgentTasksConformance, type FakeServiceHost, type FakeServiceProvider, type StandInProgram } from '../src/testing/index.js'

const START = { project: '/p', brief: 'Look around.', place: null, title: 'Prepare a step' }
const DRAFT = { module: 'kehikot.journeys', id: 'd-1', epic: null }
const DESCRIPTOR = { name: 'Example', program: 'Example CLI', start: '/api/tasks/start', view: '/app?session={session}' }
const READS = 'Example CLI runs in its read-only mode.'
const START_OP = (body: Record<string, unknown>) => ({ service: AGENT_TASKS, op: 'start', body })
const STOP_OP = (body: Record<string, unknown>) => ({ service: AGENT_TASKS, op: 'stop', body })
const PAGE = { kind: 'page', pressed: true } as const

describe('a start that only reads (agentTaskStartParams.prepare)', () => {
  test('prepare is exactly true; anything else declines the start', () => {
    expect(agentTaskStartParams.safeParse({ ...START, prepare: true }).success).toBe(true)
    for (const prepare of ['yes', 1, false, 'true', null]) expect(agentTaskStartParams.safeParse({ ...START, prepare }).success).toBe(false)
  })
  test('a draft goes only with prepare, and one that reads needs no worktree', () => {
    expect(agentTaskStartParams.safeParse({ ...START, prepare: true, draft: DRAFT }).data?.draft).toEqual(DRAFT)
    expect(agentTaskStartParams.safeParse({ ...START, draft: DRAFT }).success).toBe(false)
    expect(agentTaskStartParams.safeParse({ ...START, prepare: true, folder: '/p-worktrees/x', branch: 'x' }).success).toBe(false)
    expect(agentTaskStartParams.safeParse({ ...START, prepare: true, draft: { ...DRAFT, id: 'Not An Id' } }).success).toBe(false)
  })
  test('without it, a start is what it was', () => {
    expect(agentTaskStartParams.safeParse(START).data).not.toHaveProperty('prepare')
  })
})

describe('which module takes it (takes, reads)', () => {
  test('takes prepare and says how, or it takes none', () => {
    expect(TASK_TAKES.prepare).toEqual(['prepare', 'draft'])
    const of = (more: Record<string, unknown>) => agentTasksSchema.parse({ ...DESCRIPTOR, ...more })
    expect(tasksTake(of({ takes: ['prepare'], reads: READS }), 'prepare')).toBe(true)
    expect(tasksPrepare(of({ takes: ['prepare'], reads: READS }))).toBe(READS)
    expect(tasksTake(of({ takes: ['prepare'] }), 'prepare')).toBe(false)
    expect(tasksPrepare(of({ takes: ['prepare'] }))).toBeNull()
    expect(tasksTake(of({ reads: READS }), 'prepare')).toBe(false)
    expect(tasksTake(of({ takes: ['folder'], reads: READS }), 'folder')).toBe(true)
    /* A sentence that does not parse is none, and the descriptor still does. */
    expect(of({ takes: ['prepare'], reads: 'two\nlines' }).reads).toBeUndefined()
  })
  test('a start that only reads is never sent to one that does not take it', () => {
    const takes = agentTasksSchema.parse({ ...DESCRIPTOR, takes: ['prepare'], reads: READS })
    const none = agentTasksSchema.parse(DESCRIPTOR)
    expect(prepareRefused({ ...START, prepare: true }, takes, 'Example')).toBeNull()
    expect(prepareRefused({ ...START, prepare: true }, none, 'Example')).toBe(PREPARE_SAYS.cannot('Example'))
    expect(prepareRefused({ ...START, prepare: true }, null, 'Example')).toBe(PREPARE_SAYS.cannot('Example'))
    expect(prepareRefused(START, none, 'Example')).toBeNull()
    /* taskTaken alone would leave the word out: the refusal comes first. */
    expect(taskTaken({ ...START, prepare: true, draft: DRAFT }, [])).toEqual(START)
    expect(taskTaken({ ...START, prepare: true, draft: DRAFT }, ['prepare'])).toEqual({ ...START, prepare: true, draft: DRAFT })
  })
})

describe('as a module calls it through the host', () => {
  const spec = () => {
    const read = readServiceCall(START_OP({ brief: 'b', title: 't', prepare: true, draft: { id: 'd-1' } }), PAGE)
    if (!read.ok) throw new Error(read.result.why)
    return read
  }
  test('the caller says prepare and its own draft; the host writes whose', () => {
    expect(agentTaskCallBody.safeParse({ brief: 'b', title: 't', prepare: true, draft: { id: 'd-1', epic: 'auth' } }).success).toBe(true)
    for (const body of [
      { brief: 'b', title: 't', draft: { id: 'd-1' } },
      { brief: 'b', title: 't', prepare: 'yes' },
      { brief: 'b', title: 't', prepare: true, draft: { id: 'd-1', module: 'kehikot.other' } },
      { brief: 'b', title: 't', prepare: true, draft: { id: 'd-1' }, step: { epic: 'e', id: 's' } },
      { brief: 'b', title: 't', prepare: true, step: { epic: 'e', id: 's' } },
    ])
      expect(readServiceCall(START_OP(body), PAGE).ok).toBe(false)
    const request = serviceRequest(spec(), { project: '/p', place: null }, { module: 'kehikot.journeys' }, ['prepare'])
    expect(request).toMatchObject({ prepare: true, draft: { module: 'kehikot.journeys', id: 'd-1', epic: null } })
  })
  test('to a provider that does not take it, nothing is put together', () => {
    for (const takes of [[], ['folder'], ['later']]) expect(serviceRequest(spec(), { project: '/p', place: null }, { module: 'kehikot.journeys' }, takes)).toBeNull()
  })
  test('closing the draft stops its conversation: by forDraft, its own only, with no dialog', () => {
    expect(agentTaskStopCallBody.safeParse({ forDraft: 'd-1' }).success).toBe(true)
    expect(agentTaskStopCallBody.safeParse({ forDraft: 'd-1', session: 's' }).success).toBe(false)
    const starts = [
      { module: 'kehikot.journeys', session: 'old', draft: 'd-1' },
      { module: 'kehikot.journeys', session: 'new', draft: 'd-1' },
      { module: 'kehikot.other', session: 'theirs', draft: 'd-2' },
    ]
    expect(stopTarget({ forDraft: 'd-1' }, 'kehikot.journeys', starts)).toEqual({ ok: true, session: 'new' })
    expect(stopTarget({ forDraft: 'd-2' }, 'kehikot.journeys', starts).ok).toBe(false)
    expect(asksPerson({ service: AGENT_TASKS, op: 'stop', body: { forDraft: 'd-1' } })).toBe(false)
    expect(asksPerson({ service: AGENT_TASKS, op: 'stop', body: { session: 's' } })).toBe(true)
    expect(asksPerson({ service: AGENT_TASKS, op: 'start', body: { forDraft: 'd-1' } })).toBe(true)
  })
})

describe('at a door: the caller that only reads, and its own draft', () => {
  const PLACE = { token: 'T'.repeat(32), projectId: 'project-aaaa', project: '/p', epic: null, parts: [], kehikko: null }
  const place = (more: Record<string, unknown>): DoorPlace => doorPlaceSchema.parse({ ...PLACE, ...more })
  const TOOLS = [
    { name: 'read_it', annotations: { readOnlyHint: true } },
    { name: 'write_it', annotations: { readOnlyHint: false, destructiveHint: false } },
    { name: 'unsaid' },
    { name: 'propose_fields', acts: 'caller-draft', annotations: { readOnlyHint: true } },
  ]
  test('the place says it, as the host recorded the start', () => {
    expect(place({ prepare: true, draft: DRAFT })).toMatchObject({ prepare: true, draft: DRAFT })
    expect(place({ draft: { ...DRAFT, id: 'Bad Id' } }).draft).toBeUndefined()
    expect(place({}).prepare).toBeUndefined()
  })
  test('a caller that only reads is listed only what says readOnlyHint: true', () => {
    const names = (at: DoorPlace | null, module?: string) => toolsForCaller(TOOLS, at, module).map((one) => one.name)
    expect(names(place({ prepare: true, draft: DRAFT }), 'kehikot.journeys')).toEqual(['read_it', 'propose_fields'])
    expect(names(place({ prepare: true }), 'kehikot.journeys')).toEqual(['read_it'])
    expect(names(place({}))).toEqual(['read_it', 'write_it', 'unsaid'])
    expect(names(null)).toEqual(['read_it', 'write_it', 'unsaid'])
    /* Another module's draft lists nothing of this one's. */
    expect(names(place({ draft: DRAFT }), 'kehikot.other')).toEqual(['read_it', 'write_it', 'unsaid'])
    expect(onlyReads({ annotations: { readOnlyHint: 'true' } })).toBe(false)
  })
  test('and refused anything else, whatever it is called with', () => {
    expect(preparingRefuses(TOOLS[1], place({ prepare: true }))).toBe(PREPARE_SAYS.door)
    expect(preparingRefuses(TOOLS[2], place({ prepare: true }))).toBe(PREPARE_SAYS.door)
    expect(preparingRefuses(TOOLS[0], place({ prepare: true }))).toBeNull()
    expect(preparingRefuses(TOOLS[1], place({}))).toBeNull()
    expect(preparingRefuses(TOOLS[1], null)).toBeNull()
  })
  test('a caller-draft tool acts on the token’s draft of this module, never one the call names', () => {
    const at = place({ prepare: true, draft: DRAFT, conversation: 'c-1' })
    expect(callerDraftOf(at, 'kehikot.journeys')).toEqual({ ok: true, draft: DRAFT, project: '/p', conversation: 'c-1', token: PLACE.token })
    expect(callerDraftOf(at, 'kehikot.journeys', { draft: 'd-1' }).ok).toBe(true)
    expect(callerDraftOf(at, 'kehikot.journeys', { draft: 'd-2' })).toEqual({ ok: false, refused: 'not-yours', why: CALLER_DRAFT_SAYS.notYours('d-1') })
    expect(callerDraftOf(at, 'kehikot.other')).toMatchObject({ ok: false, refused: 'no-draft' })
    expect(callerDraftOf(place({}), 'kehikot.journeys')).toMatchObject({ ok: false, refused: 'no-draft' })
    expect(callerDraftOf(null, 'kehikot.journeys')).toMatchObject({ ok: false, refused: 'no-place' })
  })
})

describe('over a stand-in host and provider', () => {
  const TOKEN = 'A'.repeat(32)
  const BODY = { brief: 'Prepare the next step.', title: 'Prepare a step', prepare: true, draft: { id: 'd-1' } }
  let host: FakeServiceHost
  let provider: FakeServiceProvider
  afterEach(async () => {
    await host.close()
    await provider.close()
  })
  async function world(takes: string[] | undefined) {
    let origin = ''
    provider = await fakeServiceProvider({ hosts: () => origin, ...(takes ? { takes } : {}) })
    host = await fakeServiceHost({
      provider: () => ({ origin: provider.origin, start: provider.tasks.start, stop: provider.tasks.stop, takes: provider.tasks.takes }),
      project: '/p',
      conversations: new Map([[TOKEN, { project: '/p', place: { epic: 'seam', parts: [], kehikko: null }, session: 'a-conversation' }]]),
    })
    origin = host.origin
  }
  const call = (body: Record<string, unknown>) => callService(AGENT_TASKS, 'start', body, { module: 'kehikot.journeys', token: TOKEN, env: { KEHIKOT_ORIGINS: host.origin } })

  test('a provider that takes it receives it, with the draft the caller’s own', async () => {
    await world(['prepare'])
    expect((await call(BODY)).outcome).toBe('answered')
    expect(provider.started[0]!.request).toMatchObject({ prepare: true, draft: { module: 'kehikot.journeys', id: 'd-1' } })
    expect(host.starts.at(-1)).toMatchObject({ module: 'kehikot.journeys', draft: 'd-1' })
  })
  test('a provider that does not is never sent it, from a server or a page; the caller is told why', async () => {
    for (const takes of [undefined, [], ['folder']]) {
      await world(takes)
      const said = await call(BODY)
      expect(said).toMatchObject({ outcome: 'declined', why: PREPARE_SAYS.cannot('Stand-in agent') })
      const asked = await host.page('kehikot.journeys', START_OP(BODY), { pressed: true })
      expect(asked.outcome).toBe('asked')
      expect((await host.dialogs.at(-1)!.answer(true))?.outcome).toBe('declined')
      expect(provider.started).toHaveLength(0)
      await host.close()
      await provider.close()
    }
    await world(['prepare'])
  })
  test('closing the draft stops it on the press, with no dialog', async () => {
    await world(['prepare'])
    await call(BODY)
    const dialogs = host.dialogs.length
    const said = await host.page('kehikot.journeys', STOP_OP({ forDraft: 'd-1' }), { pressed: true })
    expect(said.outcome).toBe('answered')
    expect(host.dialogs).toHaveLength(dialogs)
    expect((await host.page('kehikot.journeys', STOP_OP({ forDraft: 'd-1' }), { pressed: false })).outcome).toBe('declined')
  })
})

/* ---------------------------------------------------------------- an agent module held to it */

describe('the agent conformance holds a module that takes prepare', () => {
  const ID = 'kehikot.example'
  const project = realpathSync.native(mkdtempSync(join(tmpdir(), 'kehikot-prepare-')))
  const manifest = (more: Record<string, unknown> = { takes: ['prepare'], reads: READS }) => ({ id: ID, declares: { uses: ['activity:report'] }, services: { [AGENT_TASKS]: { ...DESCRIPTOR, ...more } } })
  interface Faults {
    /** Starts it writing: the word is read past. */
    ignores?: boolean
    /** Resumes it writing. */
    forgets?: boolean
    /** Takes `prepare: 'yes'` as yes. */
    lenient?: boolean
    /** Holds every run to reading, so `held` tells nothing. */
    always?: boolean
  }
  function example(faults: Faults = {}): AgentTasksConformance {
    let program: StandInProgram = { bootMs: 0 }
    const held: boolean[] = []
    const kept = new Map<string, boolean>()
    let made = 0
    return {
      start: async (raw, headers) => {
        const vouched = await vouchHost(headers)
        if (!vouched.ok) return { status: 403, body: { ok: false, error: vouched.why } }
        const body = { ...(raw as Record<string, unknown>) }
        if (faults.lenient && body.prepare !== undefined) body.prepare = true
        const read = agentTaskStartParams.safeParse(body)
        if (!read.success) return { status: 200, body: { outcome: 'declined', session: null, why: 'That is not a task it can start.' } }
        const reads = faults.always || (read.data.prepare === true && !faults.ignores)
        const conversation = `conv-${++made}`
        return {
          status: 200,
          body: acceptTask(`h-${made}`, async () => {
            await Bun.sleep(program.bootMs)
            if (program.fails) return { ok: false, why: 'Example CLI is not signed in.' }
            kept.set(conversation, reads)
            held.push(reads)
            return { ok: true, conversation }
          }, { module: ID }),
        }
      },
      program: async (behaviour) => {
        program = behaviour
        return () => void (program = { bootMs: 0 })
      },
      prepare: {
        held: () => held,
        resume: async (conversation) => {
          if (!kept.has(conversation)) return { ok: false, why: 'It has no such conversation.' }
          held.push(faults.forgets ? false : kept.get(conversation)!)
          return { ok: true }
        },
      },
    }
  }
  const run = (faults: Faults = {}, more?: Record<string, unknown>, change: (tasks: AgentTasksConformance) => AgentTasksConformance = (tasks) => tasks) =>
    agentConformance({ manifest: manifest(more), door: async () => ({ status: 200, body: { result: { tools: [] } } }), project, adopt: async () => ({ said: '', conversation: 'x' }), tasks: change(example(faults)), reportWithinMs: 2000 })
  const failing = async (faults: Faults, ...expected: string[]) => {
    const { failures } = await run(faults)
    for (const one of expected) expect(failures.some((said) => said.startsWith(one))).toBe(true)
  }

  test('one that keeps it passes', async () => {
    const { failures, passed } = await run()
    expect(failures).toEqual([])
    for (const one of ['runs a conversation that only reads held to reading', 'resumes a conversation that only reads still held to reading', 'runs an ordinary task NOT held to reading (so the measure is real)', 'takes a start that only reads']) expect(passed).toContain(one)
    expect(passed.filter((one) => one.startsWith('declines prepare:'))).toHaveLength(3)
  }, 30_000)
  test('a prepare conversation that can write fails', async () => {
    await failing({ ignores: true }, 'runs a conversation that only reads held to reading', 'resumes a conversation that only reads still held to reading')
  }, 30_000)
  test('one resumed writing fails', async () => {
    await failing({ forgets: true }, 'resumes a conversation that only reads still held to reading')
  }, 30_000)
  test('one that reads the word leniently fails', async () => {
    await failing({ lenient: true }, 'declines prepare: "yes"', 'declines prepare: 1', 'declines prepare: false')
  }, 30_000)
  test('a measure that holds every run tells nothing, and fails', async () => {
    await failing({ always: true }, 'runs an ordinary task NOT held to reading')
  }, 30_000)
  test('saying it, saying how, and being held to it go together', async () => {
    for (const [more, change] of [
      [{ takes: ['prepare'], reads: READS }, ({ prepare: _prepare, ...rest }: AgentTasksConformance) => rest],
      [{ takes: ['prepare'] }, (tasks: AgentTasksConformance) => tasks],
      [{}, (tasks: AgentTasksConformance) => tasks],
    ] as [Record<string, unknown>, (tasks: AgentTasksConformance) => AgentTasksConformance][]) {
      const { failures } = await run({}, more, change)
      expect(failures).toHaveLength(1)
      expect(failures[0]).toStartWith('says it holds a conversation to reading, says how, and is held to it')
    }
  }, 30_000)
  test('one before 2.126.0 is held to nothing new', async () => {
    const { failures, passed } = await run({}, {}, ({ prepare: _prepare, ...rest }) => rest)
    expect(failures).toEqual([])
    expect(passed.join('\n')).not.toMatch(/reading/)
  }, 30_000)
})

describe('callerTools applies the whole rule of toolsForCaller (2.126.1)', () => {
  const TOKEN = 'T'.repeat(32)
  const PLACE = { token: TOKEN, projectId: 'project-aaaa', project: '/p', epic: null, parts: [], kehikko: null }
  const TOOLS = [
    { name: 'read_it', annotations: { readOnlyHint: true } },
    { name: 'write_it', annotations: { readOnlyHint: false } },
    { name: 'step_tool', acts: 'caller-step' },
    { name: 'draft_tool', acts: 'caller-draft', annotations: { readOnlyHint: true } },
  ]
  const STEP = { module: 'kehikot.journeys', epic: 'e', id: 'p-1' }
  const listed = async (more: Record<string, unknown> | null, module?: string) => {
    const fetch = (async () => Response.json({ ok: true, place: more ? { ...PLACE, ...more } : null })) as unknown as typeof globalThis.fetch
    const query = new URLSearchParams({ 'kehikot-place': TOKEN })
    return (await callerTools(TOOLS, query, { fetch, env: { KEHIKOT_ORIGIN: 'http://127.0.0.1:1' }, module })).map((one) => one.name)
  }
  test('a caller-draft tool is hidden from a caller without a draft of this module', async () => {
    expect(await listed({}, 'kehikot.journeys')).toEqual(['read_it', 'write_it'])
    expect(await listed({ draft: DRAFT }, 'kehikot.other')).toEqual(['read_it', 'write_it'])
    expect(await listed({ draft: DRAFT }, 'kehikot.journeys')).toEqual(['read_it', 'write_it', 'draft_tool'])
  })
  test('a caller-step tool is hidden from a caller without a step', async () => {
    expect(await listed({})).toEqual(['read_it', 'write_it'])
    expect(await listed({ step: STEP })).toEqual(['read_it', 'write_it', 'step_tool'])
  })
  test('a caller that only reads is listed only the read-only tools', async () => {
    expect(await listed({ prepare: true, step: STEP, draft: DRAFT }, 'kehikot.journeys')).toEqual(['read_it', 'draft_tool'])
    expect(await listed({ prepare: true })).toEqual(['read_it'])
  })
})
