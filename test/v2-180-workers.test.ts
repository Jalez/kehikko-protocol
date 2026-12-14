import { describe, expect, test } from 'bun:test'

import { TRAFFIC_WORKERS_MAX, trafficReadResult, trafficWorkerSchema } from '../src/index.ts'

const answer = { calls: [], newest: 0, oldest: 0, kept: 100, started: 1 }
const row = { id: 'kehikot.inbox', pid: 51234, heapBytes: 44_040_192, cpuMs: 1830, elu: 0.04, eluFrom: 'cpu', uptimeS: 3120, at: 2 }

describe('2.180.0 traffic.read workers', () => {
  test('each Worker is a row with the module host’s pid, its heap, its thread’s CPU, its loop’s use and its age', () => {
    expect(trafficReadResult.parse({ ...answer, workers: [row] }).workers).toEqual([row])
    /* A runtime that cannot say CPU per thread, or how busy the loop was. */
    expect(trafficWorkerSchema.parse({ id: 'kehikot.map', pid: 1, heapBytes: 1, uptimeS: 0, at: 0 })).toEqual({
      id: 'kehikot.map', pid: 1, heapBytes: 1, cpuMs: null, elu: null, eluFrom: null, uptimeS: 0, at: 0,
    })
  })

  test('absent from an older host, and one that does not parse is dropped, not fatal', () => {
    const older = trafficReadResult.parse(answer)
    expect(older.workers).toBeUndefined()
    expect(older.kept).toBe(100)
    for (const bad of [[{ ...row, elu: 2 }], [{ ...row, eluFrom: 'guess' }], 'lots', Array.from({ length: TRAFFIC_WORKERS_MAX + 1 }, () => row)]) {
      const read = trafficReadResult.parse({ ...answer, workers: bad })
      expect(read.workers).toBeUndefined()
      expect(read.newest).toBe(0)
    }
  })
})
