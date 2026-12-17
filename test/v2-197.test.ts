import { describe, expect, test } from 'bun:test'

import { HEADER_ICONS, LIMITS, footerItemSchema, headerItemSchema, headerItemsSchema, signalRun } from '../src/index.js'

/** 2.197.0: a run that is also the header's signal, drawn in the row at every width. */
describe('a run with a signal (2.197.0)', () => {
  const working = { kind: 'run', id: 'working-elsewhere', label: 'Show the other conversation that is working', icon: 'activity', signal: { words: '1 other working', short: '1' } } as const

  test('is a run with its words kept, and the icon is one a module may count on', () => {
    const item = headerItemSchema.parse(working)
    expect(item.kind === 'run' && item.signal).toEqual({ words: '1 other working', short: '1' })
    expect(HEADER_ICONS).toContain('activity')
  })

  test('is a word or three, and a short form of four characters at most, neither empty', () => {
    const said = (words: string, short: string) => headerItemSchema.safeParse({ ...working, signal: { words, short } }).success
    expect(said('', '1')).toBe(false)
    expect(said('1 other working', '')).toBe(false)
    expect(said('x'.repeat(LIMITS.HEADER_SIGNAL + 1), '1')).toBe(false)
    expect(said('x'.repeat(LIMITS.HEADER_SIGNAL), 'x'.repeat(LIMITS.HEADER_SIGNAL_SHORT))).toBe(true)
    expect(said('1 other working', 'x'.repeat(LIMITS.HEADER_SIGNAL_SHORT + 1))).toBe(false)
    expect(headerItemSchema.safeParse({ ...working, signal: '1 working' }).success).toBe(false)
  })

  test('is pressed once: not on a run that has to be confirmed', () => {
    expect(headerItemSchema.safeParse({ ...working, confirm: true }).success).toBe(false)
  })

  test('is one per header', () => {
    const other = { ...working, id: 'other', signal: { words: '2 waiting', short: '2' } }
    expect(headerItemsSchema.safeParse([working, other]).success).toBe(false)
    expect(headerItemsSchema.safeParse([working, { ...other, signal: undefined }]).success).toBe(true)
  })

  test('signalRun finds it, and nothing where no run has one', () => {
    const items = headerItemsSchema.parse([{ kind: 'run', id: 'compile', label: 'Compile' }, working])
    expect(signalRun(items)?.id).toBe('working-elsewhere')
    expect(signalRun(items.slice(0, 1))).toBeNull()
    expect(signalRun([])).toBeNull()
  })

  test('is the header’s alone: a footer run drops it', () => {
    const run = footerItemSchema.parse({ ...working })
    expect('signal' in run).toBe(false)
  })
})
