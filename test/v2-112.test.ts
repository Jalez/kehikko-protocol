import { describe, expect, test } from 'bun:test'

import {
  INBOX_ITEM_FIELD_SINCE,
  INBOX_NEXT_FIELD_SINCE,
  LIMITS,
  MESSAGE,
  PROTOCOL,
  inboxActParams,
  inboxItemSchema,
  inboxKeySchema,
  inboxMessageSchema,
  inboxOpenParams,
  inboxReadResult,
} from '../src/index.js'

/* 2.112.0. An Inbox item says its place in pieces and its module's icon; the Inbox's next says its project. */

const item = { module: 'kehikot.queue', id: 'run-1', by: 'Queue', state: 'attention' as const, label: 'A run failed', where: 'Auth › Sign-in · Wide', entered: 1 }
const space = [{ id: 'auth', name: 'Auth' }, { id: 'sign-in', name: 'Sign-in' }]

describe("an item's place and icon", () => {
  test('carried as said, beside where', () => {
    const read = inboxItemSchema.parse({ ...item, icon: 'lucide:list-checks', place: { space, kehikko: 'Wide' } })
    expect(read.place).toEqual({ space, kehikko: 'Wide' })
    expect(read.icon).toBe('lucide:list-checks')
    expect(read.where).toBe(item.where)
    expect(inboxItemSchema.parse({ ...item, place: { kehikko: 'Wide' } }).place).toEqual({ kehikko: 'Wide' })
    expect(inboxItemSchema.parse({ ...item, place: { space } }).place).toEqual({ space })
  })
  test('an older host says neither', () => {
    const read = inboxItemSchema.parse(item)
    expect(read.place).toBeUndefined()
    expect(read.icon).toBeUndefined()
    expect(read.where).toBe(item.where)
  })
  test('what does not parse is dropped on its own and the item kept', () => {
    const deep = Array.from({ length: LIMITS.SPACE_DEPTH + 1 }, (_, i) => ({ id: `s${i}`, name: 'S' }))
    /* 2.141.0: `[]` is Root, not a bad path. */
    expect(inboxItemSchema.parse({ ...item, place: { space: [], kehikko: 'Wide' } }).place).toEqual({ space: [], kehikko: 'Wide' })
    for (const bad of [deep, 'Auth', [{ name: 'no id' }]]) {
      expect(inboxItemSchema.parse({ ...item, place: { space: bad, kehikko: 'Wide' } }).place).toEqual({ kehikko: 'Wide' })
    }
    expect(inboxItemSchema.parse({ ...item, place: { space, kehikko: 'x'.repeat(81) } }).place).toEqual({ space })
    for (const place of ['Auth', 3, null, []]) expect(inboxItemSchema.parse({ ...item, place }).place).toBeUndefined()
    for (const icon of ['x'.repeat(LIMITS.URL + 1), 3, null, {}]) {
      const read = inboxItemSchema.parse({ ...item, icon })
      expect(read.icon).toBeUndefined()
      expect(read.label).toBe(item.label)
    }
  })
  test('are listed as added in 2.112.0, and every listed field is in the schema', () => {
    expect(INBOX_ITEM_FIELD_SINCE).toMatchObject({ place: '2.112.0', icon: '2.112.0' })
    for (const field of Object.keys(INBOX_ITEM_FIELD_SINCE)) expect(Object.keys(inboxItemSchema.shape)).toContain(field)
  })
})

describe("next's project", () => {
  const key = { module: 'kehikot.queue', id: 'run-1' }
  const message = { type: MESSAGE.INBOX, protocol: PROTOCOL, kind: 'next' as const, rev: 2 }
  test('in inbox.read and in kehikot.inbox, and handed to inbox.open', () => {
    const next = { ...key, project: 7 }
    expect(inboxReadResult.parse({ rev: 1, items: [], next }).next).toEqual(next)
    expect(inboxMessageSchema.parse({ ...message, next }).next).toEqual(next)
    expect(inboxOpenParams.parse(next)).toEqual(next)
  })
  test('an older host never sends it', () => {
    expect(inboxReadResult.parse({ rev: 1, items: [], next: key }).next).toEqual(key)
    expect(inboxReadResult.parse({ rev: 1, items: [] }).next).toBeNull()
    expect(inboxMessageSchema.parse({ ...message, next: key }).next).toEqual(key)
    expect(inboxMessageSchema.parse({ ...message, next: null }).next).toBeNull()
  })
  test('one that is not a project number is refused, as by inbox.open: without it the key is another item', () => {
    for (const project of ['7', 0, 1.5]) {
      expect(inboxMessageSchema.safeParse({ ...message, next: { ...key, project } }).success).toBe(false)
      expect(inboxOpenParams.safeParse({ ...key, project }).success).toBe(false)
    }
  })
  test("the shared key does not carry it: an older page's reading, and inbox.act's keys, drop it", () => {
    expect(inboxKeySchema.parse({ ...key, project: 7 })).toEqual(key)
    expect(inboxActParams.parse({ do: 'seen', keys: [{ ...key, project: 7 }] }).keys).toEqual([key])
  })
  test('is listed as added in 2.112.0', () => {
    expect(INBOX_NEXT_FIELD_SINCE).toEqual({ project: '2.112.0' })
  })
})
