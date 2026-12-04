import { afterEach, beforeEach, describe, expect, test } from 'bun:test'

import {
  AGENT_TASKS,
  STOP_SAYS,
  methodParams,
  openOp,
  readServiceCall,
  serviceCalled,
  stopTarget,
  stopTold,
  type ServicesCallResult,
} from '../src/index.js'
import { callService } from '../src/serve/index.js'
import { fakeServiceHost, fakeServiceProvider, type FakeServiceHost, type FakeServiceProvider } from '../src/testing/index.js'

const TOKEN = 'T'.repeat(32)
const MINE = { module: 'kehikot.journeys', session: 'conv-mine', step: { epic: 'e1', id: 's1' } }
const OTHERS = { module: 'kehikot.planner', session: 'conv-others', step: { epic: 'e1', id: 's1' } }
const STOP = (body: Record<string, unknown>) => ({ service: AGENT_TASKS, op: 'stop', body })

describe('agent.tasks.stop is open to modules, under the relayed start`s capability', () => {
  test('the same method and capability, no new method', () => {
    expect(methodParams['services.call']).toBeDefined()
    expect(openOp(AGENT_TASKS, 'stop')?.route).toBe('stop')
  })
  test('the body names the conversation or its step, never both and never neither', () => {
    const page = { kind: 'page', pressed: true } as const
    for (const body of [{}, { session: 'a', forStep: { epic: 'e', id: 's' } }, { session: '' }, { forStep: { epic: 'e', id: 's', module: 'x' } }]) expect(readServiceCall(STOP(body), page).ok).toBe(false)
    expect(readServiceCall(STOP({ session: 'a' }), page).ok).toBe(true)
    expect(readServiceCall(STOP({ forStep: { epic: 'e', id: 's' } }), page).ok).toBe(true)
    const forged = readServiceCall(STOP({ session: 'a', project: '/x' }), page)
    expect(forged.ok).toBe(false)
  })
})

describe('whose conversation it is (stopTarget)', () => {
  const starts = [MINE, OTHERS]
  test('its own, by session or by step', () => {
    expect(stopTarget({ session: 'conv-mine' }, MINE.module, starts)).toEqual({ ok: true, session: 'conv-mine' })
    expect(stopTarget({ forStep: { epic: 'e1', id: 's1' } }, MINE.module, starts)).toEqual({ ok: true, session: 'conv-mine' })
  })
  test('never another module`s, never one nobody started for a module', () => {
    for (const body of [{ session: 'conv-others' }, { session: 'a-persons-own' }, { forStep: { epic: 'e9', id: 'x' } }]) {
      const got = stopTarget(body, MINE.module, starts)
      expect(got.ok).toBe(false)
      if (!got.ok) expect(got.result.answer).toEqual({ outcome: 'notYours', why: STOP_SAYS.notYours })
    }
  })
  test('a provider`s answer is told in words', () => {
    expect(stopTold({ outcome: 'gone', why: '' })).toMatchObject({ outcome: 'stopped' })
    expect(stopTold({ outcome: 'cannot', why: '' }).why).toBe(STOP_SAYS.cannot)
    expect(stopTold({ outcome: 'cannot', why: 'It runs in a terminal.' })).toEqual({ outcome: 'cannot', why: 'It runs in a terminal.' })
  })
})

describe('through a stand-in host', () => {
  let provider: FakeServiceProvider
  let host: FakeServiceHost
  const make = async (stops = true) => {
    const hosts = { origin: '' }
    provider = await fakeServiceProvider({ hosts: () => hosts.origin, stops })
    host = await fakeServiceHost({
      provider: () => ({ origin: provider.origin, start: provider.tasks.start, ...(provider.tasks.stop ? { stop: provider.tasks.stop } : {}) }),
      conversations: new Map([[TOKEN, { project: '/p', place: { epic: 'e', parts: [], kehikko: null }, session: 'asking' }]]),
    })
    hosts.origin = host.origin
  }
  beforeEach(() => make())
  afterEach(async () => {
    await provider.close()
    await host.close()
  })
  const from = (module: string, body: Record<string, unknown>): Promise<ServicesCallResult> => host.page(module, STOP(body), { pressed: true })
  const answer = (said: ServicesCallResult) => said.answer as { outcome: string; why: string }
  const env = () => ({ KEHIKOT_ORIGIN: host.origin, KEHIKOT_ORIGINS: host.origin })

  test('a module stops the conversation it started, after the person says yes', async () => {
    host.starts.push({ module: MINE.module, session: 'stand-in-conversation', step: null })
    const asked = await from(MINE.module, { session: 'stand-in-conversation' })
    expect(asked.outcome).toBe('asked')
    const said = await host.dialogs[0]!.answer(true)
    expect(said?.outcome).toBe('answered')
    expect(answer(said!)).toMatchObject({ outcome: 'stopped' })
    expect(provider.stopped).toHaveLength(1)
    expect(provider.stopped[0]!.request).toMatchObject({ session: 'stand-in-conversation', project: '/project' })
  })

  test('from a server, for a start it relayed itself', async () => {
    const started = await callService(AGENT_TASKS, 'start', { brief: 'b', title: 't' }, { module: MINE.module, token: TOKEN, env: env() })
    expect(started.outcome).toBe('answered')
    expect(host.starts.map((one) => one.module)).toEqual([MINE.module])
    const said = await callService(AGENT_TASKS, 'stop', { session: 'stand-in-conversation' }, { module: MINE.module, token: TOKEN, env: env() })
    expect(said.outcome).toBe('answered')
    expect(serviceCalled(AGENT_TASKS, 'stop', said).answer).toMatchObject({ outcome: 'stopped' })
  })

  test('NOT YOURS: another module`s conversation, and one a person started, say so in words and relay nothing', async () => {
    host.starts.push({ module: OTHERS.module, session: 'stand-in-conversation', step: { epic: 'e1', id: 's1' } })
    const server = (body: Record<string, unknown>) => callService(AGENT_TASKS, 'stop', body, { module: MINE.module, token: TOKEN, env: env() })
    for (const body of [{ session: 'stand-in-conversation' }, { session: 'person-started' }, { forStep: { epic: 'e1', id: 's1' } }]) {
      const said = await server(body)
      expect(said.outcome).toBe('answered')
      expect(answer(said)).toEqual({ outcome: 'notYours', why: STOP_SAYS.notYours })
    }
    expect(provider.stopped).toHaveLength(0)
    expect(host.relayed).toHaveLength(0)
  })

  test('a provider with no stop: cannot, in words', async () => {
    await provider.close()
    await host.close()
    await make(false)
    host.starts.push({ module: MINE.module, session: 'stand-in-conversation', step: null })
    await from(MINE.module, { session: 'stand-in-conversation' })
    const said = await host.dialogs[0]!.answer(true)
    expect(answer(said!)).toEqual({ outcome: 'cannot', why: STOP_SAYS.noStop })
  })
})
