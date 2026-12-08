import { describe, expect, test } from 'bun:test'

import {
  INBOX_ITEM_FIELD_SINCE,
  INBOX_LOG_ROW_FIELD_SINCE,
  LIMITS,
  inboxActParams,
  inboxItemSchema,
  inboxLogResult,
  inboxLogRowSchema,
  inboxReadResult,
} from '../src/index.js'

/* 2.113.0. An Inbox item says when its module last reported and whether it is quiet now; a row of Earlier says its place and icon. */

const item = { module: 'kehikot.queue', id: 'run-1', by: 'Queue', state: 'working' as const, label: 'A run', where: 'Auth', entered: 1 }
const row = { key: 'kehikot.queue/run-1', module: 'kehikot.queue', id: 'run-1', by: 'Queue', label: 'A run', what: 'Finished', where: 'Auth', at: 2 }
const space = [{ id: 'auth', name: 'Auth' }, { id: 'sign-in', name: 'Sign-in' }]

describe('how fresh an item is', () => {
  test('carried as said, and the item keeps its state', () => {
    const read = inboxItemSchema.parse({ ...item, heard: 1_795_960_000_000, quiet: true })
    expect(read).toMatchObject({ heard: 1_795_960_000_000, quiet: true, state: 'working' })
    expect(inboxItemSchema.parse({ ...item, heard: 5 }).quiet).toBeUndefined()
    expect(inboxItemSchema.parse({ ...item, quiet: true }).heard).toBeUndefined()
  })
  test("in the project's items and in elsewhere's", () => {
    const fresh = { ...item, heard: 5, quiet: true as const }
    const read = inboxReadResult.parse({ rev: 1, items: [fresh], elsewhere: [{ project: { id: 7, name: 'Other' }, items: [fresh] }] })
    expect(read.items[0]).toMatchObject({ heard: 5, quiet: true })
    expect(read.elsewhere[0]?.items[0]).toMatchObject({ heard: 5, quiet: true })
  })
  test('an older host says neither', () => {
    const read = inboxItemSchema.parse(item)
    expect(read.heard).toBeUndefined()
    expect(read.quiet).toBeUndefined()
  })
  test('what does not parse is dropped on its own and the item kept', () => {
    for (const heard of [-1, 1.5, '14:05', null, {}]) {
      const read = inboxItemSchema.parse({ ...item, heard, quiet: true })
      expect(read.heard).toBeUndefined()
      expect(read.quiet).toBe(true)
    }
    for (const quiet of [false, 'true', 1, null]) {
      const read = inboxItemSchema.parse({ ...item, heard: 5, quiet })
      expect(read.quiet).toBeUndefined()
      expect(read.heard).toBe(5)
    }
  })
  test('is nothing an act carries', () => {
    const key = { module: item.module, id: item.id }
    expect(inboxActParams.parse({ do: 'seen', keys: [{ ...key, heard: 5, quiet: true }], heard: 5, quiet: true })).toEqual({ do: 'seen', keys: [key], scope: 'everywhere' })
  })
  test('is listed as added in 2.113.0, and every listed field is in the schema', () => {
    expect(INBOX_ITEM_FIELD_SINCE).toMatchObject({ heard: '2.113.0', quiet: '2.113.0' })
    for (const field of Object.keys(INBOX_ITEM_FIELD_SINCE)) expect(Object.keys(inboxItemSchema.shape)).toContain(field)
  })
})

describe("a row of Earlier's place and icon", () => {
  test('carried as said, beside where', () => {
    const said = { ...row, icon: 'lucide:list-checks', place: { space, kehikko: 'Wide' } }
    expect(inboxLogResult.parse({ rows: [said], more: false, total: 1 }).rows[0]).toMatchObject(said)
  })
  test('an older host says neither', () => {
    const read = inboxLogRowSchema.parse(row)
    expect(read.place).toBeUndefined()
    expect(read.icon).toBeUndefined()
    expect(read.where).toBe(row.where)
  })
  test('what does not parse is dropped on its own and the row kept', () => {
    /* 2.142.0: `[]` is Root, kept. */
    expect(inboxLogRowSchema.parse({ ...row, place: { space: [], kehikko: 'Wide' } }).place).toEqual({ space: [], kehikko: 'Wide' })
    expect(inboxLogRowSchema.parse({ ...row, place: { space: 'Auth', kehikko: 'Wide' } }).place).toEqual({ kehikko: 'Wide' })
    for (const place of ['Auth', 3, null, []]) expect(inboxLogRowSchema.parse({ ...row, place }).place).toBeUndefined()
    for (const icon of ['x'.repeat(LIMITS.URL + 1), 3, null, {}]) {
      const read = inboxLogRowSchema.parse({ ...row, icon })
      expect(read.icon).toBeUndefined()
      expect(read.label).toBe(row.label)
    }
  })
  test("reads them exactly as an item's", () => {
    for (const said of [{ place: { space }, icon: 'lucide:bell' }, { place: 3, icon: 3 }]) {
      const { place, icon } = inboxItemSchema.parse({ ...item, ...said })
      expect(inboxLogRowSchema.parse({ ...row, ...said })).toMatchObject({ place, icon } as object)
    }
  })
  test('are listed as added in 2.113.0, and every listed field is in the schema', () => {
    expect(INBOX_LOG_ROW_FIELD_SINCE).toEqual({ place: '2.113.0', icon: '2.113.0' })
    for (const field of Object.keys(INBOX_LOG_ROW_FIELD_SINCE)) expect(Object.keys(inboxLogRowSchema.shape)).toContain(field)
  })
})
