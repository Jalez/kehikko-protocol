import { expect } from 'bun:test'
import { METHODS, methodParams, methodResults } from '../../src/index.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const from = '2026-09-30T21:00:00Z'
const until = '2026-11-29T22:00:00Z'
const source = { tracker: 'github', host: 'github.com', repo: 'org/app' }
const row = { ...source, ref: 'gh#7', number: 7, kind: 'change', state: 'merged', title: 'Fix', url: 'https://github.com/org/app/pull/7', mergedAt: from, readAt: until }
const full = { ...source, complete: true, error: null, rows: [row] }
const result = methodResults['tracker.merges']!

export const mergeSteps = defineSteps<World>((define) => {
  define('a page asks for sixty local days of merges', () => {
    expect(METHODS['tracker.merges']).toBe('trackers:refresh')
    const params = methodParams['tracker.merges']
    expect(params.parse({ from, until })).toEqual({ from, until })
    for (const end of [from, '2026-09-01T00:00:00Z', '2026-11-30T21:00:00.001Z', until.replace('Z', '+02:00')]) {
      expect(params.safeParse({ from, until: end }).success).toBe(false)
    }
  })
  define('the reply keeps partial and failed sources beside complete ones', () => {
    const partial = { ...full, complete: false, error: 'Page two failed' }
    const empty = { ...full, repo: 'org/docs', rows: [] }
    const failed = { ...empty, repo: 'org/lib', complete: false, error: 'Access denied' }
    const reply = result.parse({ from, until, sources: [partial, empty, failed] })
    expect(reply.sources).toMatchObject([partial, empty, failed])
    expect(result.safeParse({ from, until, sources: [{ ...partial, error: null }] }).success).toBe(false)
  })
  define('only verified merges inside the requested interval pass', () => {
    const accepts = (patch: object) => result.safeParse({ from, until, sources: [{ ...full, rows: [{ ...row, ...patch }] }] }).success
    expect(accepts({})).toBe(true)
    for (const mergedAt of [null, undefined, '2026-09-30T20:59:59Z', until]) expect(accepts({ mergedAt, closedAt: from })).toBe(false)
    for (const patch of [{ kind: 'issue' }, { state: 'closed' }, { repo: 'org/lib' }]) expect(accepts(patch)).toBe(false)
  })
})
