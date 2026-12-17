import { describe, expect, test } from 'bun:test'

import {
  ANSWERS_METHODS,
  ANSWERS_MORE_METHODS,
  LIMITS,
  METHODS,
  METHOD_SINCE,
  TRACKER_SHOTS_REFUSALS,
  TRACKER_SHOTS_WITHIN_MS,
  TRACKER_SHOT_TYPES,
  methodParams,
  resultSchemaFor,
  trackerImageResult,
  trackerShotsOpenResult,
  trackerShotsResult,
} from '../src/index.js'

const run = 'https://github.com/o/r/actions/runs/500/job/1'
const of = { ref: 'gh#5', run }
const names = ['tracker.shots', 'tracker.shotsOpen', 'tracker.shot'] as const

describe('2.191.0: the pictures a change’s CI took', () => {
  test('three methods, held to trackers:read, each with its answer', () => {
    for (const name of names) {
      expect(METHODS[name]).toBe('trackers:read')
      expect(METHOD_SINCE[name]).toBe('2.191.0')
      expect(ANSWERS_MORE_METHODS).toContain(name)
      expect(ANSWERS_METHODS).not.toContain(name as never)
    }
    expect(resultSchemaFor('tracker.shots')).toBe(trackerShotsResult)
    expect(resultSchemaFor('tracker.shotsOpen')).toBe(trackerShotsOpenResult)
    expect(resultSchemaFor('tracker.shot')).toBe(trackerImageResult)
    expect(TRACKER_SHOTS_WITHIN_MS).toBeGreaterThan(60_000)
  })

  test('listing names the change and the run, and nothing else finds one', () => {
    const params = methodParams['tracker.shots']
    expect(params.safeParse(of).success).toBe(true)
    expect(params.safeParse({ run }).success).toBe(false)
    expect(params.safeParse({ ref: 'gh#5' }).success).toBe(false)
    expect(params.safeParse({ ref: 'gh#5', run: 'run 500' }).success).toBe(false)
  })

  test('opening says which archive and the most bytes the person agreed to, never above the limit', () => {
    const params = methodParams['tracker.shotsOpen']
    expect(params.safeParse({ ...of, archive: '17078553866', most: 9_278_730 }).success).toBe(true)
    expect(params.safeParse({ ...of, archive: '17078553866' }).success).toBe(false)
    for (const most of [0, -1, 1.5, LIMITS.TRACKER_SHOTS_BYTES + 1]) expect(params.safeParse({ ...of, archive: '1', most }).success).toBe(false)
    for (const archive of ['', '../1', 'a/b', '1?x', 'x'.repeat(65)]) expect(params.safeParse({ ...of, archive, most: 1 }).success).toBe(false)
  })

  test('a picture is asked for by its number, never by a name', () => {
    const params = methodParams['tracker.shot']
    expect(params.safeParse({ ...of, archive: '1', n: 0 }).success).toBe(true)
    for (const n of [-1, 0.5, 'a.png', LIMITS.TRACKER_SHOTS]) expect(params.safeParse({ ...of, archive: '1', n }).success).toBe(false)
  })

  test('the archives of a run, each with its size before anything is downloaded', () => {
    const listed = { outcome: 'listed', archives: [{ id: '1', name: 'try-shots', bytes: 9_278_730, held: false, expiresAt: '2026-12-31T04:09:02Z' }], clipped: false }
    expect(trackerShotsResult.parse(listed)).toEqual(listed as never)
    expect(trackerShotsResult.parse({ ...listed, archives: [{ id: '1', name: 'a', bytes: 1, expiresAt: 'soon' }] })).toEqual({ outcome: 'listed', archives: [{ id: '1', name: 'a', bytes: 1, held: false }], clipped: false } as never)
    expect(trackerShotsResult.safeParse({ ...listed, archives: [{ id: '1', name: 'a' }] }).success).toBe(false)
    expect(trackerShotsResult.safeParse({ ...listed, archives: Array.from({ length: LIMITS.TRACKER_SHOT_ARCHIVES + 1 }, (_, i) => ({ id: String(i), name: 'a', bytes: 1 })) }).success).toBe(false)
  })

  test('an opened archive lists its pictures, raster images only', () => {
    const opened = { outcome: 'opened', pictures: [{ n: 0, label: 'idle-dark-280.png', mime: 'image/png', bytes: 70_000 }], clipped: true }
    expect(trackerShotsOpenResult.parse(opened)).toEqual(opened as never)
    expect(trackerShotsOpenResult.safeParse({ ...opened, pictures: [{ ...opened.pictures[0], mime: 'image/svg+xml' }] }).success).toBe(false)
    expect([...TRACKER_SHOT_TYPES].sort()).toEqual(['image/gif', 'image/jpeg', 'image/png', 'image/webp'])
  })

  test('why not: every word, and one a newer host adds is read as unreadable', () => {
    expect([...TRACKER_SHOTS_REFUSALS]).toEqual(['host', 'size', 'unreadable', 'expired', 'none', 'unsupported'])
    for (const schema of [trackerShotsResult, trackerShotsOpenResult]) {
      for (const why of TRACKER_SHOTS_REFUSALS) expect(schema.parse({ outcome: 'declined', why })).toEqual({ outcome: 'declined', why })
      expect(schema.parse({ outcome: 'declined', why: 'later' })).toEqual({ outcome: 'declined', why: 'unreadable' })
    }
  })
})
