import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { afterEach, describe, expect, test } from 'bun:test'

import { HOST_MESSAGES, MESSAGE, MODULE_MESSAGES, PROTOCOL, hostMessageSchema, moduleMessageSchema, sinceOf } from '../src/index.js'
import { connect, hostStore, makeMailbox, type HostEvents } from '../src/client/index.js'

/** 2.196.0: a host asks a page whether a reload would lose anything, before it makes one by itself. */

const ID = 'kehikot.example'
type Said = { type: string; id?: string; unsaved?: boolean }

function world(events: HostEvents, store = false) {
  const said: Said[] = []
  const host = { postMessage: (message: unknown) => void said.push(message as Said) }
  const listeners = new Set<(ev: MessageEvent) => void>()
  const source = makeMailbox({ parent: null, addEventListener: (_type: 'message', fn: (ev: MessageEvent) => void) => void listeners.add(fn) })
  const post = (data: unknown) => {
    for (const fn of [...listeners]) fn({ data, origin: 'null', source: host } as unknown as MessageEvent)
  }
  if (store) hostStore(ID, events, { source, grace: 0, reloadWhenStale: false, pointerTarget: false, findKeys: false, keepView: false }).start()
  else connect(ID, events, { source, pointerTarget: false, findKeys: false }).listen()
  post({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's1', state: null, context: { epic: null, project: 'P', theme: 'light', kehikko: { id: 1, name: 'K1' } } })
  return async () => {
    post({ type: MESSAGE.UNSAVED, protocol: PROTOCOL, id: 'u1' })
    await new Promise((done) => setTimeout(done, 1))
    return said.filter((one) => one.type === MESSAGE.UNSAVED_RESULT)
  }
}
const answer = (unsaved: boolean) => [{ type: MESSAGE.UNSAVED_RESULT, id: 'u1', unsaved }]

test('the version, the lists and the shapes', () => {
  const root = resolve(dirname(new URL(import.meta.url).pathname), '..')
  expect(readFileSync(join(root, 'CHANGELOG.md'), 'utf8')).toMatch(/## 2\.196\.0 — \d{4}-\d{2}-\d{2}\n\nKind: feature\n/)
  expect(HOST_MESSAGES).toContain(MESSAGE.UNSAVED)
  expect(MODULE_MESSAGES).toContain(MESSAGE.UNSAVED_RESULT)
  expect(sinceOf('wire', 'kehikot.unsaved')).toBe('2.196.0')
  expect(hostMessageSchema.safeParse({ type: MESSAGE.UNSAVED, protocol: PROTOCOL, id: 'u1' }).success).toBe(true)
  expect(moduleMessageSchema.safeParse({ type: MESSAGE.UNSAVED_RESULT, id: 'u1', unsaved: false }).success).toBe(true)
  expect(moduleMessageSchema.safeParse({ type: MESSAGE.UNSAVED_RESULT, id: 'u1' }).success).toBe(false)
})

describe.each([['connect', false], ['hostStore', true]] as const)('%s', (_name, store) => {
  test('says what the page says, at once or later', async () => {
    expect(await world({ onUnsaved: () => false }, store)()).toEqual(answer(false))
    expect(await world({ onUnsaved: () => true }, store)()).toEqual(answer(true))
    expect(await world({ onUnsaved: async () => false }, store)()).toEqual(answer(false))
  })

  test('a page that cannot tell says nothing', async () => {
    expect(await world({}, store)()).toEqual([])
  })

  test('a page that fails to say, or says something else, counts as unsaved', async () => {
    const fails = () => {
      throw new Error('no')
    }
    expect(await world({ onUnsaved: fails }, store)()).toEqual(answer(true))
    expect(await world({ onUnsaved: () => Promise.reject(new Error('no')) }, store)()).toEqual(answer(true))
    expect(await world({ onUnsaved: (() => undefined) as unknown as () => boolean }, store)()).toEqual(answer(true))
  })
})

describe('an open dialog', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'document')
  afterEach(() => {
    if (was) Object.defineProperty(globalThis, 'document', was)
    else delete (globalThis as { document?: unknown }).document
  })

  test('is unsaved, whatever the page says', async () => {
    const ask = world({ onUnsaved: () => false })
    Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => ({}) } })
    expect(await ask()).toEqual(answer(true))
  })
})
