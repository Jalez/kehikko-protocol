import { describe, expect, test } from 'bun:test'

import { ORCHESTRATION, ORCHESTRATOR_SETTINGS, spacesRunsResult } from '../src/index.js'

/** 2.164.0: the person may let up to 100 runs of a tree be at work at once, and start up to 300 an hour. */
describe('2.164.0 wider orchestrator limits', () => {
  test('at work up to 100, starts an hour up to 300, defaults unchanged', () => {
    expect(ORCHESTRATOR_SETTINGS.atWork).toEqual({ min: 1, max: 100, default: 3 })
    expect(ORCHESTRATOR_SETTINGS.startsAnHour).toEqual({ min: 1, max: 300, default: 8 })
    expect(ORCHESTRATOR_SETTINGS.depth).toEqual({ min: 1, max: 3, default: 2 })
    /* A full tree can be started again within the hour. */
    expect(ORCHESTRATOR_SETTINGS.startsAnHour.max).toBe(3 * ORCHESTRATOR_SETTINGS.atWork.max)
  })

  test('spacesRunsResult takes the new bounds and refuses past them', () => {
    const limits = (atWork: number, startsAnHour: number) => spacesRunsResult.safeParse({ runs: [], waiting: [], limits: { atWork, startsAnHour, depth: 2, queued: ORCHESTRATION.QUEUED } }).success
    expect(limits(30, 90)).toBe(true)
    expect(limits(100, 300)).toBe(true)
    expect(limits(101, 300)).toBe(false)
    expect(limits(100, 301)).toBe(false)
  })
})
