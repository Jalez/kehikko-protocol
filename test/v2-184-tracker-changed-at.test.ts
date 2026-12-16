import { describe, expect, test } from 'bun:test'

import { newsStamp, NEWS_TRACKER, trackerChangedAt, trackerSignalSchema } from '../src/index'

/* 2.184.0. `context.tracker.changedAt`: when the reading's content last changed, not when it was last read. */
describe('trackerSignalSchema.changedAt', () => {
  test('is kept as sent, and absent from an older host', () => {
    expect(trackerSignalSchema.parse({ at: '2026-12-16T03:00:00.000Z', changedAt: '2026-12-16T02:00:00.000Z' }).changedAt).toBe('2026-12-16T02:00:00.000Z')
    expect(trackerSignalSchema.parse({ at: '2026-12-16T03:00:00.000Z' }).changedAt).toBeUndefined()
    expect(trackerSignalSchema.parse({}).changedAt).toBeUndefined()
  })

  test('trackerChangedAt: changedAt when the host says it, else at', () => {
    expect(trackerChangedAt({ at: 'b', changedAt: 'a' })).toBe('a')
    expect(trackerChangedAt({ at: 'b', changedAt: null })).toBe(null)
    expect(trackerChangedAt({ at: 'b' })).toBe('b')
    expect(trackerChangedAt(null)).toBe(null)
    expect(trackerChangedAt(undefined)).toBe(null)
  })
})

describe('newsStamp follows changedAt', () => {
  const topics = [NEWS_TRACKER]
  test('a read that changed nothing moves at alone: the stamp holds', () => {
    const before = newsStamp({ tracker: { at: '2026-12-16T03:00:00.000Z', changedAt: '2026-12-16T02:00:00.000Z' } }, { topics })
    const after = newsStamp({ tracker: { at: '2026-12-16T03:01:00.000Z', changedAt: '2026-12-16T02:00:00.000Z' } }, { topics })
    expect(after).toBe(before)
  })
  test('a real change moves it', () => {
    const before = newsStamp({ tracker: { at: '2026-12-16T03:00:00.000Z', changedAt: '2026-12-16T02:00:00.000Z' } }, { topics })
    const after = newsStamp({ tracker: { at: '2026-12-16T03:01:00.000Z', changedAt: '2026-12-16T03:01:00.000Z' } }, { topics })
    expect(after).not.toBe(before)
  })
  test('an older host with at alone: the stamp moves with at, as before', () => {
    expect(newsStamp({ tracker: { at: 'x' } }, { topics })).not.toBe(newsStamp({ tracker: { at: 'y' } }, { topics }))
  })
})
