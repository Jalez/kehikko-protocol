import { describe, expect, test } from 'bun:test'

import { ADDRESS_SLOTS_MOST, methodParams, contextSchema, sharedAddressSchema, slotKeyOf, spaceSchema, withSlotted } from '../src/index.js'

/** 2.166.0: an address may go in a slot of its own, carried as the newest per sender and slot; a space says its branch. */
describe('2.166.0 address slots', () => {
  test('address.open takes a slot, and refuses one that is not a word', () => {
    expect(methodParams['address.open'].safeParse({ url: 'http://127.0.0.1:5281/', slot: 'view-1' }).success).toBe(true)
    expect(methodParams['address.open'].safeParse({ url: 'http://127.0.0.1:5281/', slot: 'View 1' }).success).toBe(false)
    expect(methodParams['address.open'].safeParse({ url: 'http://127.0.0.1:5281/' }).success).toBe(true)
  })

  test('a shared address keeps its slot, and drops one that does not read', () => {
    expect(sharedAddressSchema.parse({ url: 'https://a.example/', slot: 'app' }).slot).toBe('app')
    expect(sharedAddressSchema.parse({ url: 'https://a.example/', slot: '<b>' }).slot).toBeUndefined()
  })

  test('slot keys: sender and slot; none without a slot', () => {
    expect(slotKeyOf({ by: 'kehikot.try', slot: 'view-0' })).toBe('kehikot.try/view-0')
    expect(slotKeyOf({ agent: true, slot: 'a' })).toBe('agent/a')
    expect(slotKeyOf({ by: 'kehikot.try' })).toBeNull()
  })

  test('withSlotted: the newest per sender and slot, newest first, at most the bound; unslotted left out', () => {
    const at = (n: number) => `2026-12-10T00:00:${String(n).padStart(2, '0')}Z`
    let list = withSlotted([], { url: 'http://127.0.0.1:1/', intent: 'show', by: 'm.a', slot: 's0', at: at(1) })
    list = withSlotted(list, { url: 'http://127.0.0.1:2/', intent: 'show', by: 'm.a', slot: 's1', at: at(2) })
    list = withSlotted(list, { url: 'http://127.0.0.1:3/', intent: 'show', by: 'm.a', slot: 's0', at: at(3) })
    list = withSlotted(list, { url: 'http://127.0.0.1:4/', intent: 'show', by: 'm.a', at: at(4) })
    expect(list.map((one) => one.url)).toEqual(['http://127.0.0.1:3/', 'http://127.0.0.1:2/'])
    for (let n = 10; n < 30; n++) list = withSlotted(list, { url: `http://127.0.0.1:${n}/`, intent: 'show', by: 'm.b', slot: `s${n}`, at: at(n) })
    expect(list.length).toBe(ADDRESS_SLOTS_MOST)
    expect(list[0]!.url).toBe('http://127.0.0.1:29/')
  })

  test('the context carries addresses, [] from an older host or when it does not read', () => {
    expect(contextSchema.parse({}).addresses).toEqual([])
    expect(contextSchema.parse({ addresses: 'nonsense' }).addresses).toEqual([])
    expect(contextSchema.parse({ addresses: [{ url: 'https://a.example/', slot: 'x', at: '1' }] }).addresses[0]!.slot).toBe('x')
  })
})

describe('2.166.0 a space’s branch', () => {
  const space = { id: 'auth', path: [{ id: 'auth', name: 'Auth' }] }
  test('read when there, absent otherwise, dropped when it does not read', () => {
    expect(spaceSchema.parse({ ...space, branch: 'space/auth' }).branch).toBe('space/auth')
    expect(spaceSchema.parse(space).branch).toBeUndefined()
    expect(spaceSchema.parse({ ...space, branch: 'no spaces allowed' }).branch).toBeUndefined()
  })
})
