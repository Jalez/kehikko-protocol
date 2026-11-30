import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  AGENT_TASKS,
  AGENT_TASK_CALL_BRIEF_MAX,
  CAPABILITIES,
  LIMITS,
  MESSAGE,
  METHODS,
  PLACE_TOKEN,
  PROTOCOL,
  SERVER_METHODS,
  SERVICES,
  SERVICE_CALL_OUTCOMES,
  SERVICE_CALL_SAYS,
  SERVICE_OPS,
  agentTaskStartParams,
  askerIn,
  callDeclined,
  callUnavailable,
  closedSaid,
  fitOf,
  jsonBytes,
  methodParams,
  methodResults,
  needsProject,
  openOp,
  plainWords,
  planDoneSchema,
  planIn,
  planSchema,
  plansUnion,
  readServiceCall,
  refuseRelayed,
  serviceAnswer,
  serviceCalled,
  serviceRequest,
  servicesCallParams,
  servicesCallResult,
  sinceOf,
  stepsListResult,
  whySaid,
  type ServicesCallResult,
} from '../src/index.js'
import { connect, hostTooOld, type MessageSource } from '../src/client/index.js'
import { callService, readPlans, relayServiceCall, vouchHost, writePlan } from '../src/serve/index.js'
import { expectServiceConformance, fakeServiceHost, fakeServiceProvider, serviceConformance, type FakeServiceHost, type FakeServiceHostOptions, type FakeServiceProvider } from '../src/testing/index.js'

/* 2.116.0. A module calls another module's service through the host; a step says what it is done by. */

const BODY = { brief: 'Wire the seam up.\nThen say what is left.', title: 'Wire it up' }
const TOKEN = 'A'.repeat(32)
const CALL = { service: AGENT_TASKS, op: 'start', body: BODY }
const PAGE = { kind: 'page', pressed: true } as const
const SERVER = { kind: 'server', placed: true } as const
const spec = openOp(AGENT_TASKS, 'start')!
const ASKER = { module: 'kehikot.planner', session: 'a-conversation' }
const HOST_SAYS = ['asker', 'provider', 'project', 'place', 'folder', 'branch', 'checkout']

/** A refusal a person reads: one line of words, no code, no address, no id of a provider. */
function inWords(said: ServicesCallResult, outcome: 'declined' | 'unavailable' = 'declined'): string {
  expect(said.outcome).toBe(outcome)
  expect(said.answer).toBeNull()
  expect(said.why.length).toBeGreaterThan(3)
  expect(said.why.length).toBeLessThanOrEqual(LIMITS.REASON)
  expect(said.why).not.toMatch(/\n|127\.0\.0\.1|localhost|ECONN|E_|HTTP|\b[45]\d\d\b|stand-in|undefined|null|\[object/i)
  expect(servicesCallResult.safeParse(said).success).toBe(true)
  return said.why
}

describe('the method', () => {
  test('under its own capability, from a page and a server, naming no project', () => {
    expect(METHODS['services.call']).toBe('services:call')
    expect(CAPABILITIES['services:call']).toContain('every time')
    expect(SERVER_METHODS).toContain('services.call')
    expect(needsProject('services.call')).toBe(false)
    expect(methodParams['services.call']).toBe(servicesCallParams)
    expect(methodResults['services.call']).toBe(servicesCallResult)
    for (const kind of ['method', 'serverMethod'] as const) expect(sinceOf(kind, 'services.call')).toBe('2.116.0')
    expect(sinceOf('capability', 'services:call')).toBe('2.116.0')
  })
  test('a host before it says the module needs a newer Kehikot, when the module declares it', () => {
    const manifest = { protocol: 2, declares: { uses: ['services:call'] }, build: { protocol: '2.116.0' } }
    expect(fitOf(manifest, { version: '2.115.1' })).toMatchObject({ fit: 'host-too-old', since: '2.116.0' })
    expect(fitOf(manifest, { version: '2.116.0' }).fit).toBe('fits')
  })
})

test('a token is spelled as everywhere', () => {
  for (const n of [0, 21, 22, 64, 65]) expect(servicesCallParams.safeParse({ ...CALL, token: 'a'.repeat(n) }).success).toBe(PLACE_TOKEN.test('a'.repeat(n)))
})

describe('what is open', () => {
  test('one operation, with a person before it', () => {
    expect(Object.entries(SERVICE_OPS).flatMap(([service, ops]) => Object.keys(ops).map((op) => `${service}.${op}`))).toEqual(['agent.tasks.start'])
    expect(spec.confirm).toBe('person')
    expect([...spec.hostSays].sort()).toEqual([...HOST_SAYS].sort())
  })
  const closed: [string, string][] = [
    ['conversations.finder', 'bring'],
    ['conversations.finder', 'find'],
    ['agent.delivery', 'deliver'],
    ['agent.tasks', 'view'],
    ['agent.tasks', 'stop'],
    ['work.queue', 'hold'],
    ['review.drafts', 'send'],
    ['document.proposals', 'propose'],
    ['checklist.holder', 'check'],
    ['nobody.knows', 'start'],
    ['agent.tasks', 'constructor'],
    ['constructor', 'constructor'],
  ['constructor', 'keys'],
    ['agent.tasks', 'toString'],
  ]
  for (const [service, op] of closed) {
    test(`${service}.${op} is refused in words, from a page and a server, whoever asks`, () => {
      expect(openOp(service, op)).toBeNull()
      for (const from of [PAGE, SERVER]) {
        const read = readServiceCall({ service, op, body: {}, ...(from.kind === 'server' ? { token: TOKEN } : {}) }, from)
        if (read.ok) throw new Error('open')
        expect(inWords(read.result)).toBe(closedSaid(service, op))
      }
    })
  }
  test('every other service there is has nothing open', () => {
    for (const service of Object.keys(SERVICES)) if (service !== AGENT_TASKS) expect(Object.hasOwn(SERVICE_OPS, service)).toBe(false)
  })
  test('what is not a name is not a call', () => {
    for (const raw of [null, 5, 'x', [], {}, { ...CALL, service: 'Agent Tasks' }, { ...CALL, op: '../start' }, { ...CALL, op: '__proto__' }, { ...CALL, body: [] }, { ...CALL, body: 'brief' }, { service: AGENT_TASKS, op: 'start' }]) {
      const read = readServiceCall(raw, PAGE)
      if (read.ok) throw new Error('read')
      expect(inWords(read.result)).toBe(SERVICE_CALL_SAYS.malformed)
    }
  })
})

describe('who may', () => {
  test('a page on a press; never without one, and never with a conversation’s token', () => {
    expect(readServiceCall(CALL, PAGE)).toMatchObject({ ok: true, next: 'ask', body: BODY })
    const unpressed = readServiceCall(CALL, { kind: 'page', pressed: false })
    expect(unpressed.ok ? '' : inWords(unpressed.result)).toBe(SERVICE_CALL_SAYS.noPress)
    const withToken = readServiceCall({ ...CALL, token: TOKEN }, PAGE)
    expect(withToken.ok ? '' : inWords(withToken.result)).toBe(SERVICE_CALL_SAYS.pageToken)
  })
  test('a server for a conversation whose place is known; never without one', () => {
    expect(readServiceCall({ ...CALL, token: TOKEN }, SERVER)).toMatchObject({ ok: true, next: 'relay' })
    for (const [raw, from] of [[CALL, SERVER], [{ ...CALL, token: TOKEN }, { kind: 'server', placed: false }]] as const) {
      const read = readServiceCall(raw, from)
      expect(read.ok ? '' : inWords(read.result)).toBe(SERVICE_CALL_SAYS.noPlace)
    }
    const odd = readServiceCall({ ...CALL, token: 'short' }, SERVER)
    expect(odd.ok ? '' : inWords(odd.result)).toBe(SERVICE_CALL_SAYS.malformed)
  })
})

describe('what a caller cannot say', () => {
  for (const key of HOST_SAYS) {
    for (const value of ['x', null, undefined, { module: 'kehikot.other' }]) {
      test(`${key} in the body is declined (${JSON.stringify(value) ?? 'undefined'})`, () => {
        for (const [raw, from] of [[{ ...CALL, body: { ...BODY, [key]: value } }, PAGE], [{ ...CALL, token: TOKEN, body: { ...BODY, [key]: value } }, SERVER]] as const) {
          const read = readServiceCall(raw, from)
          expect(read.ok ? '' : inWords(read.result)).toBe(`The body says ${key}, which is Kehikot’s to say. Leave it out.`)
        }
      })
    }
  }
  test('several are named together', () => {
    const read = readServiceCall({ ...CALL, body: { ...BODY, project: '/x', branch: 'y' } }, PAGE)
    expect(read.ok ? '' : inWords(read.result)).toBe('The body says project, branch, which is Kehikot’s to say. Leave them out.')
  })
  test('a key nobody knows is left out, and an asker beside the body too', () => {
    const read = readServiceCall(JSON.parse(JSON.stringify({ ...CALL, asker: ASKER, project: '/elsewhere', body: { ...BODY, kind: 'review', now: true, step: { id: 'x' }, ['__proto__x']: 1 } })), PAGE)
    expect(read).toMatchObject({ ok: true })
    if (read.ok) expect(read.body).toEqual(BODY)
    const proto = readServiceCall(JSON.parse(`{"service":"agent.tasks","op":"start","body":{"brief":"b","title":"t","__proto__":{"project":"/x"}}}`), PAGE)
    if (!proto.ok) throw new Error(proto.result.why)
    expect(proto.body).toEqual({ brief: 'b', title: 't' })
    expect((proto.body as { project?: string }).project).toBeUndefined()
  })
  test('what the host says goes over whatever the body holds, and only what the operation takes is sent', () => {
    const sent = serviceRequest({ spec, body: { ...BODY, project: '/forged', asker: { module: 'kehikot.other' } } }, { project: '/p', place: null, provider: 'x' }, ASKER)
    expect(sent).toEqual({ ...BODY, project: '/p', place: null, asker: ASKER })
    expect(serviceRequest({ spec, body: BODY }, { project: '' }, ASKER)).toBeNull()
  })
})

describe('the body', () => {
  const bodyOf = (body: Record<string, unknown>) => readServiceCall({ ...CALL, body }, PAGE)
  test('is the brief and the title, within bounds, and says which did not fit', () => {
    for (const [body, field] of [
      [{ title: 't' }, 'brief'],
      [{ brief: '', title: 't' }, 'brief'],
      [{ brief: '  \n ', title: 't' }, 'brief'],
      [{ brief: 5, title: 't' }, 'brief'],
      [{ brief: 'x'.repeat(AGENT_TASK_CALL_BRIEF_MAX + 1), title: 't' }, 'brief'],
      [{ brief: 'b' }, 'title'],
      [{ brief: 'b', title: 'two\nlines' }, 'title'],
      [{ brief: 'b', title: 'x'.repeat(LIMITS.TITLE + 1) }, 'title'],
      [{ brief: '\u202e\u200b', title: 't' }, 'brief'],
    ] as const) {
      const read = bodyOf(body)
      expect(read.ok ? '' : inWords(read.result)).toBe(`The body does not fit agent.tasks.start: ${field}.`)
    }
    expect(bodyOf({ brief: 'x'.repeat(AGENT_TASK_CALL_BRIEF_MAX), title: 'x'.repeat(LIMITS.TITLE) }).ok).toBe(true)
  })
  test('what is shown is what is sent: nothing unseen is in it', () => {
    const read = bodyOf({ brief: 'Do\u202e this\u2066.\r\n\tAnd\u{e0041}\u{e0042} \x07th\u200bat\ud800.\u2028End', title: ' A\u00ad title\x1b ' })
    if (!read.ok) throw new Error(read.result.why)
    expect(read.body).toEqual({ brief: 'Do this.\n\tAnd that.\nEnd', title: 'A title' })
  })
  test('what scripts and emoji need stays', () => {
    for (const text of ['می\u200cخواهم', '👩\u200d🔬', '👍🏽', 'क्\u200dष', 'café', 'e\u0301', '☀\ufe0f', '农场', '𐐷']) expect(plainWords(text)).toBe(text)
  })
  test('any text becomes one that is whole, and the same again', () => {
    let seed = 11
    const next = (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed % n)
    for (let round = 0; round < 500; round++) {
      const text = Array.from({ length: next(40) }, () => String.fromCharCode(next(4) ? next(0x3000) : 0xd000 + next(0x1000))).join('')
      const once = plainWords(text)
      expect(once.isWellFormed()).toBe(true)
      expect(plainWords(once)).toBe(once)
      expect(once).not.toMatch(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/)
    }
  })
})

describe('sizes', () => {
  test('any body: read or declined in words, and whatever is read is within its bounds', () => {
    let seed = 5
    const next = (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed % n)
    const chars = ['a', 'é', '农', '👩', '\n', '"', '\u0000']
    for (let round = 0; round < 300; round++) {
      const long = (most: number) => chars[next(chars.length)]!.repeat(next(most))
      const body: Record<string, unknown> = { brief: long(next(3) ? 12_000 : 70_000), title: long(300) }
      if (!next(4)) body.extra = long(80_000)
      const bytes = new TextEncoder().encode(JSON.stringify(body)).length
      expect(jsonBytes(body)).toBe(bytes)
      const read = readServiceCall({ ...CALL, body }, PAGE)
      if (!read.ok) {
        inWords(read.result)
        if (bytes > LIMITS.SERVICE_CALL_BYTES) expect(read.result.why).toBe(SERVICE_CALL_SAYS.tooLarge)
        continue
      }
      expect(bytes).toBeLessThanOrEqual(LIMITS.SERVICE_CALL_BYTES)
      const { brief, title } = read.body as { brief: string; title: string }
      expect(brief.length).toBeLessThanOrEqual(AGENT_TASK_CALL_BRIEF_MAX)
      expect(title.length).toBeLessThanOrEqual(LIMITS.TITLE)
      expect(agentTaskStartParams.safeParse(serviceRequest(read, { project: '/p', place: null }, ASKER)).success).toBe(true)
    }
  })
  test('a body of exactly the most, and one byte more', () => {
    const pad = LIMITS.SERVICE_CALL_BYTES - jsonBytes({ ...BODY, extra: '' })
    expect(readServiceCall({ ...CALL, body: { ...BODY, extra: 'x'.repeat(pad) } }, PAGE).ok).toBe(true)
    expect(readServiceCall({ ...CALL, body: { ...BODY, extra: 'x'.repeat(pad + 1) } }, PAGE)).toMatchObject({ ok: false, result: { why: SERVICE_CALL_SAYS.tooLarge } })
  })
  test('what is not JSON has no size that fits', () => {
    const loop: Record<string, unknown> = {}
    loop.self = loop
    for (const value of [loop, { big: 1n }, undefined, () => 1]) expect(jsonBytes(value)).toBe(Infinity)
    expect(readServiceCall({ ...CALL, body: loop }, PAGE)).toMatchObject({ ok: false, result: { outcome: 'declined' } })
  })
  test('the answer is held to the same size, and a why to a line', () => {
    const answer = { more: 'x'.repeat(LIMITS.SERVICE_CALL_BYTES) }
    expect(servicesCallResult.safeParse({ outcome: 'answered', answer }).success).toBe(false)
    let seed = 3
    const next = (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed % n)
    for (let round = 0; round < 200; round++) {
      const why = ['x', '👩', '\n', 'é '][next(4)]!.repeat(next(900))
      const said = whySaid(why, 'It gave no reason.')
      expect(said.length).toBeLessThanOrEqual(LIMITS.REASON)
      expect(said.isWellFormed()).toBe(true)
      expect(servicesCallResult.safeParse(callDeclined(why)).success).toBe(true)
      expect(servicesCallResult.safeParse(callUnavailable(why)).success).toBe(true)
    }
  })
})

describe('an answer', () => {
  test('four outcomes; a no says why; an answer comes with answered and only with it', () => {
    expect([...SERVICE_CALL_OUTCOMES]).toEqual(['asked', 'answered', 'declined', 'unavailable'])
    const ok = (said: unknown) => servicesCallResult.safeParse(said).success
    expect(ok({ outcome: 'asked' })).toBe(true)
    expect(ok({ outcome: 'answered', answer: {} })).toBe(true)
    for (const bad of [{ outcome: 'answered' }, { outcome: 'asked', answer: {} }, { outcome: 'declined' }, { outcome: 'unavailable', why: ' ' }, { outcome: 'declined', why: 'x'.repeat(401) }, { outcome: 'started' }, { outcome: 'declined', why: 'no', answer: {} }]) expect(ok(bad)).toBe(false)
  })
  test('the caller is given the operation’s shape and nothing beside it', () => {
    expect(serviceAnswer(spec, { outcome: 'started', session: 's', pending: true, why: '', origin: 'http://x', module: 'kehikot.y' })).toEqual({ outcome: 'started', pending: true, why: '' })
    expect(serviceAnswer(spec, { outcome: 'maybe' })).toBeNull()
    expect(serviceAnswer(spec, null)).toBeNull()
  })
  test('read by the module that asked: never throws, and holds the host to it', () => {
    expect(serviceCalled(AGENT_TASKS, 'start', { outcome: 'answered', answer: { outcome: 'started', session: 's' } })).toEqual({ outcome: 'answered', why: '', answer: { outcome: 'started', pending: false, why: '' } })
    expect(serviceCalled(AGENT_TASKS, 'start', { outcome: 'asked' })).toEqual({ outcome: 'asked', why: '', answer: null })
    for (const odd of [null, 5, {}, { outcome: 'answered', answer: { outcome: 'x' } }, { outcome: 'declined' }]) inWords(serviceCalled(AGENT_TASKS, 'start', odd), 'unavailable')
  })
})

describe('the provider’s side', () => {
  test('an asker is data, read leniently, and an older provider never sees it', () => {
    expect(askerIn({ asker: ASKER })).toEqual(ASKER)
    expect(askerIn({ asker: { module: 'kehikot.planner', session: '', more: 1 } })).toEqual({ module: 'kehikot.planner' })
    for (const body of [null, {}, { asker: 'x' }, { asker: { module: 'Not An Id' } }, { asker: null }]) expect(askerIn(body)).toBeNull()
    const base = { project: '/p', place: null, ...BODY }
    expect(agentTaskStartParams.parse({ ...base, asker: ASKER }).asker).toEqual(ASKER)
    for (const asker of ['x', null, { module: 5 }]) expect(agentTaskStartParams.parse({ ...base, asker }).asker).toBeUndefined()
    expect(agentTaskStartParams.parse(base)).toEqual(base)
  })
  test('a closed operation asked for a module is refused in words; one the host asks is not', () => {
    for (const asker of [ASKER, 'somebody', {}]) expect(refuseRelayed('conversations.finder', 'bring', { asker })).toContain('not for a module')
    for (const body of [{}, null, { asker: null }]) expect(refuseRelayed('conversations.finder', 'bring', body)).toBeNull()
    expect(refuseRelayed(AGENT_TASKS, 'start', { asker: ASKER })).toBeNull()
  })
})

/* ---------------------------------------------------------------- over a stand-in host and provider */

let host: FakeServiceHost
let provider: FakeServiceProvider
const open: { close(): Promise<void> }[] = []
async function world(options: FakeServiceHostOptions = {}, lateMs?: number) {
  let origin = ''
  provider = await fakeServiceProvider({ hosts: () => origin, ...(lateMs ? { lateMs } : {}) })
  host = await fakeServiceHost({
    provider: () => ({ origin: provider.origin, start: provider.tasks.start }),
    project: '/the/project',
    conversations: new Map([
      [TOKEN, { project: '/the/project', place: { epic: 'seam', parts: ['wire'], kehikko: null }, session: 'a-conversation' }],
      ['B'.repeat(32), { project: '/the/project', place: null, session: 'nowhere' }],
    ]),
    providerMs: 400,
    ...options,
  })
  origin = host.origin
  open.push(host, provider)
}
afterEach(async () => {
  for (const one of open.splice(0)) await one.close()
})
const call = (body: Record<string, unknown> = BODY, extra: { service?: string; op?: string; token?: string; module?: string; timeoutMs?: number } = {}) =>
  callService(extra.service ?? AGENT_TASKS, extra.op ?? 'start', body, {
    module: extra.module ?? 'kehikot.planner',
    token: extra.token ?? TOKEN,
    env: { KEHIKOT_ORIGINS: host.origin },
    ...(extra.timeoutMs ? { timeoutMs: extra.timeoutMs } : {}),
  })

describe('from a server, for a conversation', () => {
  test('relayed with what the host says and who asked, and answered without saying who did it', async () => {
    await world()
    const said = await call()
    expect(said).toEqual({ outcome: 'answered', why: '', answer: { outcome: 'started', pending: true, why: '' } })
    expect(JSON.stringify(said)).not.toMatch(/127\.0\.0\.1|stand-in/i)
    expect(provider.started).toEqual([{ request: { ...BODY, project: '/the/project', place: { epic: 'seam', parts: ['wire'], kehikko: null }, asker: ASKER }, asker: ASKER }])
    expect(host.dialogs).toEqual([])
  })
  test('within the host’s limits, and declined in words past them', async () => {
    await world({ most: 2 })
    for (let i = 0; i < 2; i++) expect((await call()).outcome).toBe('answered')
    expect(inWords(await call())).toContain('as many tasks')
    expect(provider.started).toHaveLength(2)
  })
  test('declined with no place, with another’s project, with a token nobody knows, and without the capability', async () => {
    await world({ grants: (module) => module === 'kehikot.planner' })
    expect(inWords(await call(BODY, { token: 'B'.repeat(32) }))).toBe(SERVICE_CALL_SAYS.noPlace)
    expect(inWords(await call(BODY, { token: 'C'.repeat(32) }))).toBe(SERVICE_CALL_SAYS.noPlace)
    expect((await call(BODY, { module: 'kehikot.other' })).outcome).toBe('declined')
    const response = await fetch(`${host.origin}/host/server-ask`, { method: 'POST', body: JSON.stringify({ module: 'kehikot.planner', pass: 'p'.repeat(32), project: '/another', method: 'services.call', params: { ...CALL, token: TOKEN } }) })
    expect(((await response.json()) as { data: ServicesCallResult }).data).toMatchObject({ outcome: 'declined' })
    expect(provider.started).toEqual([])
  })
  test('a forged asker, a closed operation and too large a body reach nobody', async () => {
    await world()
    expect(inWords(await call({ ...BODY, asker: { module: 'kehikot.other', session: 'x' } }))).toContain('asker')
    expect(inWords(await call({}, { service: 'conversations.finder', op: 'bring' }))).toBe(closedSaid('conversations.finder', 'bring'))
    expect((await call({ ...BODY, extra: 'x'.repeat(LIMITS.SERVICE_CALL_BYTES) })).outcome).toBe('declined')
    expect(host.relayed).toEqual([])
    expect(provider.refused).toEqual([])
  })
  test('nothing provides it', async () => {
    await world({ provider: () => null })
    expect(inWords(await call(), 'unavailable')).toBe(SERVICE_CALL_SAYS.none)
  })
  test('a provider that is not there', async () => {
    await world({ provider: () => ({ origin: 'http://127.0.0.1:1', start: '/api/tasks/start' }) })
    expect(inWords(await call(), 'unavailable')).toBe(SERVICE_CALL_SAYS.silent)
  })
  for (const [behaviour, outcome, why] of [
    ['refuses', 'declined', 'It takes no more tasks today. Ask tomorrow.'],
    ['wordless', 'declined', 'It would not, and gave no reason.'],
    ['late', 'unavailable', SERVICE_CALL_SAYS.late],
    ['silent', 'unavailable', SERVICE_CALL_SAYS.late],
    ['oversized', 'unavailable', SERVICE_CALL_SAYS.oversized],
    ['garbled', 'unavailable', SERVICE_CALL_SAYS.unreadable],
    ['twice', 'unavailable', SERVICE_CALL_SAYS.unreadable],
    ['other', 'unavailable', SERVICE_CALL_SAYS.unreadable],
    ['elsewhere', 'unavailable', SERVICE_CALL_SAYS.silent],
  ] as const) {
    test(`a provider that answers badly: ${behaviour}`, async () => {
      await world({}, 600)
      provider.behaviour = behaviour
      const began = Date.now()
      expect(inWords(await call(), outcome)).toBe(why)
      expect(Date.now() - began).toBeLessThan(3000)
      expect(provider.started).toHaveLength(1)
    })
  }
  test('a provider’s own no is its answer', async () => {
    await world()
    provider.behaviour = 'declines'
    expect(await call()).toEqual({ outcome: 'answered', why: '', answer: { outcome: 'declined', pending: false, why: 'Its program is not installed.' } })
  })
  test('a late answer changes nothing after', async () => {
    await world({}, 500)
    provider.behaviour = 'late'
    expect((await call()).outcome).toBe('unavailable')
    provider.behaviour = 'accepts'
    await Bun.sleep(250)
    expect((await call()).outcome).toBe('answered')
    expect(provider.started).toHaveLength(2)
  })
})

describe('a host that does not relay', () => {
  test('an older one is said in words', async () => {
    await world({ relays: false })
    expect(inWords(await call(), 'unavailable')).toContain('2.116')
  })
  test('none at all', async () => {
    await world()
    expect((await callService(AGENT_TASKS, 'start', BODY, { module: 'kehikot.planner', token: TOKEN, env: { KEHIKOT_ORIGINS: 'http://127.0.0.1:1' } })).outcome).toBe('unavailable')
  })
  test('one that never answers is waited for so long and no longer', async () => {
    await world()
    provider.behaviour = 'silent'
    const said = await call(BODY, { timeoutMs: 60 })
    expect(said.outcome).toBe('unavailable')
    expect(LIMITS.SERVICE_CALL_PROVIDER_MS).toBeLessThan(LIMITS.SERVER_ASK_MS)
    expect(LIMITS.SERVER_ASK_MS).toBeLessThan(LIMITS.SERVICE_CALL_MS)
  })
  for (const [what, instead] of [
    ['says no and gives no why', () => ({ outcome: 'declined' })],
    ['answers two ways at once', (answer: ServicesCallResult) => [answer, answer]],
    ['says asked and answered', () => ({ outcome: 'asked', answer: { outcome: 'started' } })],
    ['answers another shape', () => ({ outcome: 'answered', answer: { outcome: 'perhaps' } })],
    ['answers too much', () => ({ outcome: 'answered', answer: { outcome: 'started', why: 'x'.repeat(LIMITS.SERVICE_CALL_BYTES) } })],
  ] as [string, (answer: ServicesCallResult) => unknown][]) {
    test(`one that ${what}`, async () => {
      await world({ instead })
      inWords(await call(), 'unavailable')
    })
  }
})

describe('from a page', () => {
  test('a press opens the host’s dialog every time, with the body, and nothing is relayed before the person’s yes', async () => {
    await world()
    expect(await host.page('kehikot.planner', CALL, { pressed: true })).toEqual({ outcome: 'asked', why: '', answer: null })
    expect(host.relayed).toEqual([])
    expect(host.dialogs[0]!.body).toEqual(BODY)
    expect(inWords(await host.page('kehikot.planner', CALL, { pressed: true }))).toContain('another one')
    expect((await host.dialogs[0]!.answer(true))?.outcome).toBe('answered')
    expect(await host.dialogs[0]!.answer(true)).toBeNull()
    expect(provider.started).toEqual([{ request: { ...BODY, project: '/the/project', place: null, asker: { module: 'kehikot.planner' } }, asker: { module: 'kehikot.planner' } }])
    expect((await host.page('kehikot.planner', CALL, { pressed: true })).outcome).toBe('asked')
    expect(await host.dialogs[1]!.answer(false)).toBeNull()
    expect(provider.started).toHaveLength(1)
  })
  test('without a press there is no dialog', async () => {
    await world()
    expect(inWords(await host.page('kehikot.planner', CALL))).toBe(SERVICE_CALL_SAYS.noPress)
    expect(host.dialogs).toEqual([])
  })
})

describe('from a page, over the wire', () => {
  function wired() {
    const listeners = new Set<(ev: MessageEvent) => void>()
    const source: MessageSource = { parent: {} as Window, addEventListener: (_type, fn) => void listeners.add(fn), removeEventListener: (_type, fn) => void listeners.delete(fn) }
    const said: { type: string; id: string }[] = []
    const from = { postMessage: (message: unknown) => void said.push(message as { type: string; id: string }) }
    const deliver = (data: unknown) => listeners.forEach((fn) => fn({ data, origin: 'null', source: from } as unknown as MessageEvent))
    const live = connect('kehikot.planner', {}, { source, answerWithin: 60 })
    live.listen()
    deliver({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's1', context: { epic: 'seam', project: null, theme: 'light' } })
    const answer = live.request('services.call', CALL)
    const { id } = said.find((one) => one.type === MESSAGE.REQUEST)!
    return { answer, respond: (data: unknown) => deliver({ type: MESSAGE.RESPONSE, id, ok: true, data }), refuse: (more: object) => deliver({ type: MESSAGE.RESPONSE, id, ok: false, ...more }) }
  }
  test('a second answer to one call changes nothing', async () => {
    const { answer, respond } = wired()
    respond({ outcome: 'asked', why: '', answer: null })
    respond({ outcome: 'answered', why: '', answer: { outcome: 'started' } })
    expect(serviceCalled(AGENT_TASKS, 'start', await answer).outcome).toBe('asked')
  })
  test('one that comes late is refused to the page, once', async () => {
    const { answer, respond } = wired()
    const refused = await answer.then(() => null, (error: unknown) => error)
    respond({ outcome: 'asked', why: '', answer: null })
    expect(refused).toBeInstanceOf(Error)
  })
  test('an older host’s refusal says so', async () => {
    const { answer, refuse } = wired()
    refuse({ reason: 'unknown-method', error: 'This host does not answer services.call.' })
    const refused = await answer.then(() => null, (error: unknown) => error)
    expect(hostTooOld(refused)).toMatchObject({ since: '2.116.0' })
  })
})

describe('a provider’s route', () => {
  const route = (path: string) => async (body: unknown, headers: Record<string, string>) => {
    const response = await fetch(`${provider.origin}${path}`, { method: 'POST', headers, body: JSON.stringify(body) })
    return { status: response.status, body: await response.json() }
  }
  const request = { project: '/p', place: null, ...BODY }
  test('one that keeps the rules passes', async () => {
    await world()
    const { passed } = await expectServiceConformance({
      service: AGENT_TASKS,
      op: 'start',
      host,
      call: route(provider.tasks.start),
      request,
      closed: [{ service: 'conversations.finder', op: 'bring', request: { project: '/p', session: 's', to: null, from: null }, call: route(provider.bring) }],
    })
    expect(passed).toHaveLength(8)
    expect(provider.refused.map((one) => one.why)).toContain('Only Kehikot itself may ask this, and not for a module.')
  })
  test('one that takes anybody’s word, or a closed operation, is named', async () => {
    await world()
    const trusting = async () => ({ status: 200, body: { outcome: 'started', session: 's' } })
    const { failures } = await serviceConformance({ service: AGENT_TASKS, op: 'start', host, call: trusting, request, closed: [{ service: 'conversations.finder', op: 'bring', request: {}, call: async () => ({ status: 200, body: { outcome: 'brought' } }) }] })
    expect(failures).toHaveLength(5)
    expect(failures.join('\n')).toContain('conversations.finder.bring')
    const { failures: other } = await serviceConformance({ service: AGENT_TASKS, op: 'start', host, call: async () => ({ status: 403, body: {} }), request })
    expect(other).toHaveLength(3)
    expect((await serviceConformance({ service: 'conversations.finder', op: 'bring', host, call: trusting, request })).failures).toEqual(['conversations.finder.bring is not open to modules, so nothing relays it.'])
    await expect(expectServiceConformance({ service: AGENT_TASKS, op: 'start', host, call: trusting, request })).rejects.toThrow('fails the service conformance')
  })
  test('vouching is the host’s alone', async () => {
    await world()
    const env = { KEHIKOT_ORIGINS: host.origin }
    const pass = host.mintPass()
    expect((await vouchHost({ 'x-kehikot-caller': 'kehikot.planner', 'x-kehikot-pass': pass }, { env })).ok).toBe(false)
    expect((await vouchHost({ 'x-kehikot-caller': 'kehikko', 'x-kehikot-pass': pass }, { env })).ok).toBe(true)
  })
})

test('a relay goes to the provider’s own routes only', async () => {
  let asked = 0
  const fake = (async () => (asked++, new Response('{}'))) as unknown as typeof fetch
  for (const [origin, path] of [['http://127.0.0.1:1', 'http://elsewhere/api/x'], ['http://127.0.0.1:1', '/api/../x'], ['http://127.0.0.1:1', '/app'], ['not a url', '/api/x']] as const) {
    inWords((await relayServiceCall({ origin, path, spec, request: {}, pass: 'x', fetch: fake })).result, 'unavailable')
  }
  expect(asked).toBe(0)
})

/* ---------------------------------------------------------------- doneWhen */

const PLAN = { steps: [{ id: 'wire', title: 'Wire it up', doneWhen: [{ id: 'posts', text: ' A post arrives ', done: true }, { id: 'told', text: 'The person is told' }] }] }

describe('doneWhen', () => {
  test('a writer is held to it', () => {
    expect(planSchema.parse(PLAN).steps[0]!.doneWhen).toEqual([{ id: 'posts', text: 'A post arrives', done: true }, { id: 'told', text: 'The person is told', done: false }])
    const bad = (doneWhen: unknown) => expect(planSchema.safeParse({ steps: [{ id: 'a', title: 'A', doneWhen }] }).success).toBe(false)
    bad([{ id: 'a', text: 'x' }, { id: 'a', text: 'y' }])
    bad(Array.from({ length: LIMITS.PLAN_DONE + 1 }, (_, i) => ({ id: `d${i}`, text: 'x' })))
    bad([{ id: 'a', text: 'x'.repeat(LIMITS.PLAN_DONE_TEXT + 1) }])
    for (const text of ['', '  ', 'two\nlines', 'a\u2028b', 'a\x00b', 5]) bad([{ id: 'a', text }])
    bad([{ id: 'Not An Id', text: 'x' }])
    bad([{ id: 'a', text: 'x', done: 'yes' }])
    bad('x')
    expect(planDoneSchema.parse({ id: 'a', text: 'x'.repeat(LIMITS.PLAN_DONE_TEXT) }).done).toBe(false)
    expect([LIMITS.PLAN_DONE, LIMITS.PLAN_DONE_TEXT]).toEqual([20, 200])
  })
  test('absent stays absent, so a plan without it is written as it was', () => {
    expect('doneWhen' in planSchema.parse({ steps: [{ id: 'a', title: 'A' }] }).steps[0]!).toBe(false)
    expect('doneWhen' in planIn({ steps: [{ id: 'a', title: 'A' }] })!.steps[0]!).toBe(false)
    expect(planIn({ steps: [{ id: 'a', title: 'A', doneWhen: [] }] })!.steps[0]!.doneWhen).toEqual([])
  })
  test('a reader loses the entry that is bad, never the step or the plan', () => {
    const read = planIn({
      steps: [
        { id: 'a', title: 'A', doneWhen: [null, 5, 'x', {}, { id: 'ok', text: 'Fine', done: true, more: 1 }, { id: 'ok', text: 'again' }, { id: 'late', text: 'two\nlines' }, { id: 'odd', text: 'Ticked oddly', done: 'yes' }, { id: 'long', text: 'x'.repeat(201) }] },
        { id: 'b', title: 'B', doneWhen: 'not a list' },
        { id: 'c', title: 'C', doneWhen: Array.from({ length: 50 }, (_, i) => ({ id: `d${i}`, text: `${i}` })) },
      ],
    })!
    expect(read.steps.map((one) => one.id)).toEqual(['a', 'b', 'c'])
    expect(read.steps[0]!.doneWhen).toEqual([{ id: 'ok', text: 'Fine', done: true }, { id: 'odd', text: 'Ticked oddly', done: false }])
    expect('doneWhen' in read.steps[1]!).toBe(false)
    expect(read.steps[2]!.doneWhen).toHaveLength(LIMITS.PLAN_DONE)
    expect(planSchema.safeParse(read).success).toBe(true)
  })
  test('steps.list carries it', () => {
    const union = plansUnion([{ module: 'kehikot.planner', plan: planIn(PLAN)! }])
    expect(stepsListResult.parse(union).steps![0]!.doneWhen).toHaveLength(2)
  })
})

describe('writePlan', () => {
  let project = ''
  beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'kehikot-done-'))
    mkdirSync(join(project, '.kehikot/planner'), { recursive: true })
  })
  afterEach(() => rmSync(project, { recursive: true, force: true }))
  const file = () => join(project, '.kehikot/planner/steps.json')
  const onDisk = () => JSON.parse(readFileSync(file(), 'utf8')).epics.seam
  const write = (plan: unknown) => writePlan(project, 'kehikot.planner', 'seam', plan as never)

  test('writes the outcomes and reads them back; the same again is no write; left out, they are taken out', () => {
    write(PLAN)
    expect(readPlans(project)[0]!.epics.seam!.steps[0]!.doneWhen).toHaveLength(2)
    expect(write(PLAN)!.changed).toBe(false)
    write({ steps: [{ id: 'wire', title: 'Wire it up' }] })
    expect('doneWhen' in onDisk().steps[0]).toBe(false)
  })
  test('fields it does not know are kept: the file’s, and the ones given', () => {
    writeFileSync(file(), JSON.stringify({ version: 1, later: 1, epics: { other: { x: 1 }, seam: { mood: 'calm', phases: [{ id: 'p', title: 'P', colour: 'red' }], steps: [{ id: 'wire', title: 'Old', body: 'old', effort: 3, kind: 'x', gates: [{ id: 'g', title: 'G', kind: 'decision', due: 'Friday' }], doneWhen: [{ id: 'posts', text: 'A post', by: 'a' }] }, { id: 'gone', title: 'Gone', effort: 9 }] } } }))
    write({ phases: [{ id: 'p', title: 'P2' }], steps: [{ id: 'wire', title: 'New', kind: 'y', fresh: [1], gates: [{ id: 'g', title: 'G', kind: 'access' }], doneWhen: [{ id: 'posts', text: 'A post', done: true }, { id: 'told', text: 'Told', weight: 2 }] }] })
    expect(onDisk()).toEqual({
      mood: 'calm',
      phases: [{ id: 'p', title: 'P2', colour: 'red' }],
      steps: [
        {
          id: 'wire', title: 'New', body: '', refs: [], related: [], after: [], effort: 3, kind: 'y', fresh: [1],
          gates: [{ id: 'g', title: 'G', kind: 'access', waitsOn: [], done: false, due: 'Friday' }],
          doneWhen: [{ id: 'posts', text: 'A post', done: true, by: 'a' }, { id: 'told', text: 'Told', done: false, weight: 2 }],
        },
      ],
    })
    expect(JSON.parse(readFileSync(file(), 'utf8'))).toMatchObject({ later: 1, epics: { other: { x: 1 } } })
    expect(write({ phases: [{ id: 'p', title: 'P2' }], steps: [{ id: 'wire', title: 'New', kind: 'y', gates: [{ id: 'g', title: 'G', kind: 'access' }], doneWhen: [{ id: 'posts', text: 'A post', done: true }, { id: 'told', text: 'Told' }] }] })!.changed).toBe(false)
  })
  test('a plan that was not one before is written as it is given', () => {
    for (const before of [null, 'x', [], { steps: 'x' }, { steps: [null, 5] }]) {
      writeFileSync(file(), JSON.stringify({ epics: { seam: before } }))
      write(PLAN)
      expect(onDisk().steps).toHaveLength(1)
      expect(Object.keys(onDisk())).toEqual(['phases', 'steps'])
    }
  })
})
