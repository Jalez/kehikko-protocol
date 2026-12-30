import { expect } from 'bun:test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { latestRuns, runsIn, runResultSchema } from '../../src/runs.ts'
import { readRuns, writeRuns } from '../../src/serve/runs.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const pass = runResultSchema.parse({ id: '1', label: 'build', refs: ['gh#7'], queuedAt: 1, state: 'passed', exit: 0 })
const lost = { ...pass, id: '2', queuedAt: 2, state: 'cancelled', exit: null, outcomeUnknown: true } as const
const cancelled = { ...pass, id: '3', label: 'test', state: 'cancelled', exit: null } as const

export const runSteps = defineSteps<World>((define) => {
  define('a publisher records a lost outcome and a genuine cancellation', (world) => {
    const project = mkdtempSync(join(tmpdir(), 'kehikot-runs-'))
    world.scratch.push(project)
    expect(writeRuns(project, 'kehikot.queue', [pass, lost, cancelled])?.dropped).toBe(0)
  })
  define('readers distinguish them and the earlier pass stays superseded', (world) => {
    const rows = readRuns(world.scratch.at(-1))
    expect(rows).toHaveLength(3)
    expect(latestRuns(rows, 'gh#7')).toEqual([lost, cancelled].map(row => ({ ...row, from: 'kehikot.queue' })))
    expect(rows.find(row => row.id === '3')).not.toHaveProperty('outcomeUnknown')
  })
  define('malformed outcome markers invalidate only their own rows', () => {
    const invalid = [
      ...['passed', 'failed', 'queued', 'running'].map(state => ({ ...lost, state })),
      { ...lost, exit: 0 },
      ...[false, null, 'true', 1].map(outcomeUnknown => ({ ...lost, outcomeUnknown })),
    ]
    for (const row of invalid) expect(runsIn({ runs: [row, cancelled] })).toEqual([cancelled])
  })
})
