import { describe, expect, test } from 'bun:test'

import {
  ANSWERS_MORE_METHODS,
  CAPABILITIES,
  CONTENT_SPACES,
  METHODS,
  METHOD_SINCE,
  NEWS_FOR_METHOD,
  ORCHESTRATION,
  SERVER_METHODS,
  SERVER_METHOD_SINCE,
  SPACE_EDIT_SAYS,
  SPACE_PRESSED_METHODS,
  methodParams,
  needsProject,
  resultSchemaFor,
  serverAskSchema,
  spacePressRefusal,
  spacesRunsResult,
  spacesUnqueueResult,
  type SpacesRunsResult,
} from '../src/index.js'

const PASS = 'p'.repeat(32)
const AT = '2026-12-10T10:00:00.000Z'

const ANSWER: SpacesRunsResult = {
  runs: [
    {
      id: '41',
      space: ['catalog', 'tools'],
      title: 'Add the tool request form',
      module: 'kehikot.claude',
      session: 'b6f1c2d0-9a7e-4e44-8f0a-1d2c3b4a5e6f',
      since: AT,
      by: { module: 'kehikot.codex', session: 'c-1', space: ['catalog'], name: 'Codex' },
    },
  ],
  waiting: [
    {
      id: 'q7',
      space: ['catalog', 'search'],
      title: 'Index the catalogue',
      queue: ['catalog'],
      place: 1,
      since: AT,
      waits: { limit: 'at-work', count: 3, of: 3 },
      by: { module: null, session: null, space: null, name: '' },
    },
    {
      id: 'q8',
      space: ['support'],
      title: 'Triage',
      queue: [],
      place: 1,
      since: AT,
      waits: { limit: 'starts-an-hour', count: 8, of: 8 },
      by: { module: 'kehikot.claude', session: 's-root', space: [], name: 'Claude' },
    },
  ],
  limits: { atWork: 3, startsAnHour: 8, depth: 2, queued: ORCHESTRATION.QUEUED },
}

describe('2.161.0 space runs: spaces.runs and spaces.unqueue', () => {
  test('spaces.runs is a read under spaces:read, from a page or a server naming its project', () => {
    expect(METHODS['spaces.runs']).toBe('spaces:read')
    expect(METHOD_SINCE['spaces.runs']).toBe('2.161.0')
    expect(SERVER_METHODS).toContain('spaces.runs')
    expect(SERVER_METHOD_SINCE['spaces.runs']).toBe('2.161.0')
    expect(needsProject('spaces.runs')).toBe(true)
    expect(ANSWERS_MORE_METHODS).toContain('spaces.runs')
    expect(resultSchemaFor('spaces.runs')).toBe(spacesRunsResult)
    expect(CAPABILITIES['spaces:read']).toContain('runs')
    expect(serverAskSchema.safeParse({ module: 'kehikot.queue', pass: PASS, project: '/p', method: 'spaces.runs', params: {} }).success).toBe(true)
    expect(serverAskSchema.safeParse({ module: 'kehikot.queue', pass: PASS, method: 'spaces.runs', params: {} }).success).toBe(false)
  })

  test('spaces.unqueue is under spaces:links, a page’s only: never from a server, so never for an agent', () => {
    expect(METHODS['spaces.unqueue']).toBe('spaces:links')
    expect(METHOD_SINCE['spaces.unqueue']).toBe('2.161.0')
    expect(ANSWERS_MORE_METHODS).toContain('spaces.unqueue')
    expect(resultSchemaFor('spaces.unqueue')).toBe(spacesUnqueueResult)
    expect(SERVER_METHODS as readonly string[]).not.toContain('spaces.unqueue')
    expect(serverAskSchema.safeParse({ module: 'kehikot.queue', pass: PASS, project: '/p', method: 'spaces.unqueue', params: { id: 'q7' } }).success).toBe(false)
    expect(SPACE_PRESSED_METHODS).toContain('spaces.unqueue')
    expect(CAPABILITIES['spaces:links']).toContain('cancel a start waiting')
  })

  test('the one press rule: a page on the person’s fresh press goes on; without it, or from a server, declined', () => {
    for (const method of SPACE_PRESSED_METHODS) {
      expect(spacePressRefusal({ kind: 'page', pressed: true }, method)).toBeNull()
      expect(spacePressRefusal({ kind: 'page', pressed: false }, method)).toBe(SPACE_EDIT_SAYS.noPress)
      expect(spacePressRefusal({ kind: 'server', placed: true }, method)).not.toBeNull()
      expect(spacePressRefusal({ kind: 'server', placed: false }, method)).not.toBeNull()
    }
    expect(spacePressRefusal({ kind: 'server', placed: true }, 'spaces.unqueue')).toBe(SPACE_EDIT_SAYS.serverUnqueue)
    expect(spacePressRefusal({ kind: 'server', placed: true }, 'spaces.parent')).toBe(SPACE_EDIT_SAYS.serverParent)
  })

  test('news: spaces.runs re-reads on CONTENT_SPACES, never on a timer', () => {
    expect(NEWS_FOR_METHOD['spaces.runs']).toBe(CONTENT_SPACES)
  })

  test('params: a space and its subtree, [] or absent for Root; unqueue takes one id', () => {
    const runs = methodParams['spaces.runs']
    expect(runs.safeParse({}).success).toBe(true)
    expect(runs.safeParse({ space: [] }).success).toBe(true)
    expect(runs.safeParse({ space: ['catalog', 'tools'] }).success).toBe(true)
    expect(runs.safeParse({ space: ['Not An Id'] }).success).toBe(false)
    const unqueue = methodParams['spaces.unqueue']
    expect(unqueue.safeParse({ id: 'q7' }).success).toBe(true)
    expect(unqueue.safeParse({ id: '' }).success).toBe(false)
    expect(unqueue.safeParse({ id: 'q 7' }).success).toBe(false)
    expect(unqueue.safeParse({}).success).toBe(false)
  })

  test('spacesRunsResult round-trips, and fills what an answer leaves out', () => {
    const read = spacesRunsResult.parse(JSON.parse(JSON.stringify(ANSWER)))
    expect(read).toEqual(ANSWER)
    expect(spacesRunsResult.parse(JSON.parse(JSON.stringify(read)))).toEqual(read)

    const lean = spacesRunsResult.parse({
      runs: [{ id: '1', space: ['a'], module: 'kehikot.claude', since: AT }],
      waiting: [{ id: '2', space: ['b'], queue: [], place: 2, since: AT, waits: { limit: 'depth', count: 2, of: 2 } }],
      limits: { atWork: 1, startsAnHour: 1, depth: 1, queued: 0 },
    })
    expect(lean.runs[0]).toMatchObject({ title: '', session: null, by: { module: null, session: null, space: null, name: '' } })
    expect(lean.waiting[0]).toMatchObject({ title: '', by: { module: null } })
  })

  test('spacesRunsResult refuses what is out of shape', () => {
    const bad = (patch: (a: SpacesRunsResult) => void): boolean => {
      const copy = structuredClone(ANSWER)
      patch(copy)
      return spacesRunsResult.safeParse(copy).success
    }
    expect(bad(() => {})).toBe(true)
    expect(bad((a) => void (a.waiting[0]!.place = 0))).toBe(false)
    expect(bad((a) => void (a.waiting[0]!.place = ORCHESTRATION.QUEUED + 1))).toBe(false)
    expect(bad((a) => void ((a.waiting[0]!.waits as { limit: string }).limit = 'mood'))).toBe(false)
    expect(bad((a) => void (a.runs[0]!.space = []))).toBe(false)
    expect(bad((a) => void (a.runs[0]!.since = 'yesterday'))).toBe(false)
    expect(bad((a) => void (a.limits.atWork = 0))).toBe(false)
    expect(bad((a) => void (a.limits.queued = ORCHESTRATION.QUEUED + 1))).toBe(false)
  })

  test('spacesUnqueueResult: changed, unchanged, or declined with why', () => {
    for (const outcome of ['changed', 'unchanged'] as const) {
      const read = spacesUnqueueResult.parse({ outcome })
      expect(spacesUnqueueResult.parse(JSON.parse(JSON.stringify(read)))).toEqual({ outcome, why: '' })
    }
    expect(spacesUnqueueResult.safeParse({ outcome: 'declined', why: SPACE_EDIT_SAYS.serverUnqueue }).success).toBe(true)
    expect(spacesUnqueueResult.safeParse({ outcome: 'declined' }).success).toBe(false)
    expect(spacesUnqueueResult.safeParse({ outcome: 'started' }).success).toBe(false)
  })
})
