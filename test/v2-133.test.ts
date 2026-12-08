import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import {
  INSTANCE_KEY,
  MESSAGE,
  PROTOCOL,
  contextSchema,
  conversationPlaceSchema,
  instanceKey,
  instanceKeyOf,
  instanceSchema,
  methodParams,
  placeInstanceKey,
  placeSpaceIds,
  readInstanceKey,
  sameConversationPlace,
  sameSpacePlace,
} from '../src/index.js'
import { hostStore, makeMailbox } from '../src/client/index.js'

/**
 * 2.133.0: module instances belong to the space, not the kehikko. `context.instance` names this module in
 * the space the person stands in; `kept` and `state.set` follow it; a conversation is filed by its space.
 */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')
const ID = 'kehikot.example'

describe('the version', () => {
  test('2.133.0 is in the changelog, and PROTOCOL is still 2', () => {
    expect(PROTOCOL).toBe(2)
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.133.0')
  })
})

describe('the key', () => {
  test('is the space path and the module, the root being the empty path', () => {
    expect(instanceKey(null, 'kehikot.claude')).toBe(':kehikot.claude')
    expect(instanceKey([], 'kehikot.claude')).toBe(':kehikot.claude')
    expect(instanceKey(['billing'], 'kehikot.claude')).toBe('billing:kehikot.claude')
    expect(instanceKey(['billing', 'sign-in'], 'kehikot.claude')).toBe('billing/sign-in:kehikot.claude')
    expect(instanceKey({ path: [{ id: 'billing' }, { id: 'sign-in' }], picked: ['a', 'b'] }, 'kehikot.claude')).toBe('billing/sign-in:kehikot.claude')
  })

  test('reads back, and refuses what is not its spelling', () => {
    expect(readInstanceKey('billing/sign-in:kehikot.claude')).toEqual({ space: ['billing', 'sign-in'], module: 'kehikot.claude' })
    expect(readInstanceKey(':kehikot.claude')).toEqual({ space: [], module: 'kehikot.claude' })
    for (const bad of ['billing', 'billing:', '/x:kehikot.claude', 'a//b:kehikot.claude', 'A:kehikot.claude', 'a:b:kehikot.claude', 7, null]) {
      expect(readInstanceKey(bad)).toBeNull()
    }
    expect(INSTANCE_KEY.test('x:kehikot.claude')).toBe(true)
  })

  test('context.instance is optional, and one that does not hold together reads as absent', () => {
    expect(contextSchema.parse({}).instance).toBeUndefined()
    const instance = { key: 'billing:kehikot.claude', space: ['billing'], module: 'kehikot.claude' }
    expect(contextSchema.parse({ instance }).instance).toEqual(instance)
    expect(instanceSchema.safeParse({ ...instance, key: 'other:kehikot.claude' }).success).toBe(false)
    expect(contextSchema.parse({ instance: { ...instance, key: 'other:kehikot.claude' } }).instance).toBeUndefined()
    expect(contextSchema.parse({ instance: 'nope' }).instance).toBeUndefined()
  })

  test('instanceKeyOf takes the host\'s key, else the space, never the kehikko', () => {
    const space = { id: 'billing', path: [{ id: 'billing', name: 'Billing' }], picked: [] }
    expect(instanceKeyOf({ instance: { key: 'billing:kehikot.claude' } }, 'kehikot.claude')).toBe('billing:kehikot.claude')
    expect(instanceKeyOf({ space }, 'kehikot.claude')).toBe('billing:kehikot.claude')
    expect(instanceKeyOf({ space: null }, 'kehikot.claude')).toBe(':kehikot.claude')
    expect(instanceKeyOf(null, 'kehikot.claude')).toBe(':kehikot.claude')
  })
})

describe('state.set', () => {
  test('takes the instance it is for, beside the deprecated kehikko', () => {
    expect(methodParams['state.set'].parse({ state: 's', instance: 'a:kehikot.x' })).toEqual({ state: 's', instance: 'a:kehikot.x' })
    expect(methodParams['state.set'].parse({ state: 's', kehikko: 3, instance: ':kehikot.x' })).toEqual({ state: 's', kehikko: 3, instance: ':kehikot.x' })
    expect(methodParams['state.set'].safeParse({ state: 's', instance: 'no' }).success).toBe(false)
  })
})

describe('a conversation is filed by its space', () => {
  test('placeSpaceIds: the space, else the epic and its one part, else the root', () => {
    expect(placeSpaceIds({ epic: 'billing', parts: [], space: ['billing', 'sign-in', 'otp'] })).toEqual(['billing', 'sign-in', 'otp'])
    expect(placeSpaceIds({ epic: 'billing', parts: ['sign-in'] })).toEqual(['billing', 'sign-in'])
    expect(placeSpaceIds({ epic: 'billing', parts: ['a', 'b'] })).toEqual(['billing'])
    expect(placeSpaceIds({ epic: null, parts: [] })).toEqual([])
    expect(placeSpaceIds(null)).toEqual([])
  })

  test('the kehikko is not where it is kept', () => {
    const one = conversationPlaceSchema.parse({ epic: 'billing', parts: [], kehikko: 'wide' })
    const two = conversationPlaceSchema.parse({ epic: 'billing', parts: [], kehikko: 'narrow' })
    expect(placeInstanceKey(one, 'kehikot.claude')).toBe(placeInstanceKey(two, 'kehikot.claude'))
    expect(sameSpacePlace(one, two)).toBe(true)
    expect(sameConversationPlace(one, two)).toBe(false)
    expect(sameSpacePlace(one, { epic: 'other', parts: [] })).toBe(false)
    expect(sameSpacePlace(null, null)).toBe(true)
    expect(sameSpacePlace(one, null)).toBe(false)
  })
})

/* ------------------------------------------------------------------------ *
 * The client: kept follows the instance
 * ------------------------------------------------------------------------ */

function speaker() {
  const said: { type: string; method?: string; params?: Record<string, unknown> }[] = []
  return { postMessage: (message: unknown) => said.push(message as never), said }
}

function inbox(from: unknown) {
  const listeners = new Set<(ev: MessageEvent) => void>()
  const box = makeMailbox({ parent: null, addEventListener: (_type: 'message', fn: (ev: MessageEvent) => void) => void listeners.add(fn) })
  const post = (data: unknown) => {
    for (const fn of [...listeners]) fn({ data, origin: 'null', source: from } as MessageEvent)
  }
  return { box, post }
}

const at = (kehikko: number, space: string[], kept?: string | null) => ({
  epic: null,
  project: 'P',
  theme: 'light',
  kehikko: { id: kehikko, name: `K${kehikko}` },
  instance: { key: instanceKey(space, ID), space, module: ID },
  ...(kept === undefined ? {} : { kept }),
})
const hello = (context: Record<string, unknown>) => ({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's1', state: null, context })
const contextOf = (context: Record<string, unknown>) => ({ type: MESSAGE.CONTEXT, protocol: PROTOCOL, ...context })
const writes = (host: ReturnType<typeof speaker>) => host.said.filter((one) => one.type === MESSAGE.REQUEST && one.method === 'state.set').map((one) => one.params)

describe('hostStore: kept per instance', () => {
  test('a kehikko swap in one space keeps what the page holds; another space brings its own', () => {
    const host = speaker()
    const { box, post } = inbox(host)
    const store = hostStore<{ view: string }>(ID, {}, { source: box, grace: 0, reloadWhenStale: false }).start()
    post(hello(at(1, ['billing'], '{"view":"billing"}')))
    expect(store.get().kept).toEqual({ view: 'billing' })
    store.remember({ view: 'newer' })
    /* The space swapped its kehikko: the same instance, so nothing is read again. */
    post(contextOf(at(2, ['billing'], '{"view":"billing"}')))
    expect(store.get().kept).toEqual({ view: 'newer' })
    /* Another space on the same kehikko is another instance. */
    post(contextOf(at(2, ['other'], '{"view":"other"}')))
    expect(store.get().kept).toEqual({ view: 'other' })
    store.stop()
  })

  test('each write names its instance and the kehikko it is on now; one waiting is sent for its own instance', () => {
    const host = speaker()
    const { box, post } = inbox(host)
    const store = hostStore<{ view: string }>(ID, {}, { source: box, grace: 0, reloadWhenStale: false }).start()
    post(hello(at(1, ['billing'], null)))
    store.remember({ view: 'a' })
    expect(writes(host)).toEqual([{ state: '{"view":"a"}', kehikko: 1, instance: 'billing:kehikot.example' }])
    post(contextOf(at(2, ['billing'], null)))
    store.remember({ view: 'b' })
    expect(writes(host).at(-1)).toEqual({ state: '{"view":"b"}', kehikko: 2, instance: 'billing:kehikot.example' })
    store.remember({ view: 'c' }, 10_000)
    post(contextOf(at(2, [], null)))
    expect(writes(host).at(-1)).toEqual({ state: '{"view":"c"}', kehikko: 2, instance: 'billing:kehikot.example' })
    store.remember({ view: 'd' })
    expect(writes(host).at(-1)).toEqual({ state: '{"view":"d"}', kehikko: 2, instance: ':kehikot.example' })
    store.stop()
  })
})
