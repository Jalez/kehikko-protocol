import { describe, expect, test } from 'bun:test'

import { CONTENT_SPACES, CONTENT_SPACES_EVERYWHERE, MODULE_ID, NEWS_FOR_METHOD, SPACE_RUNS_PROJECTS_MOST, contentStamp, methodParams, resultSchemaFor, spacesRunsParams, spacesRunsResult } from '../src/index.ts'

/*
 * 2.167.0: Space runs for every project at once. `spaces.runs { everywhere: true }` answers the runs of every project the
 * host knows, each marked with its project, and `projects` with each one's name and own limits; its news is
 * `CONTENT_SPACES_EVERYWHERE`, moved in whatever project's context is open.
 */

const SINCE = '2026-12-11T09:00:00.000Z'
const limits = { atWork: 3, startsAnHour: 20, depth: 3, queued: 10 }

describe('spaces.runs, everywhere', () => {
  test('the params take everywhere: true, and nothing else for it', () => {
    expect(spacesRunsParams.parse({ everywhere: true })).toEqual({ everywhere: true })
    expect(spacesRunsParams.parse({})).toEqual({})
    expect(spacesRunsParams.safeParse({ everywhere: false }).success).toBe(false)
    expect(methodParams['spaces.runs'].parse({ everywhere: true })).toEqual({ everywhere: true })
  })

  test('every run and waiting start marked with its project; projects with names and their own limits', () => {
    const answer = spacesRunsResult.parse({
      runs: [{ id: 'r1', space: ['auth'], title: 'Login', module: 'kehikot.claude', session: 's1', since: SINCE, project: 'project-alpha' }],
      waiting: [{ id: 'q2', space: ['docs'], title: 'Guide', queue: [], place: 1, since: SINCE, waits: { limit: 'at-work', count: 2, of: 2 }, project: 'project-beta' }],
      limits,
      projects: [
        { id: 'project-alpha', name: 'Alpha', limits },
        { id: 'project-beta', name: 'Beta', limits: { ...limits, atWork: 2 } },
      ],
    })
    expect(answer.runs[0]!.project).toBe('project-alpha')
    expect(answer.waiting[0]!.project).toBe('project-beta')
    expect(answer.projects!.map((one) => [one.name, one.limits.atWork])).toEqual([['Alpha', 3], ['Beta', 2]])
    expect(resultSchemaFor('spaces.runs')?.safeParse(answer).success).toBe(true)
    expect(spacesRunsResult.safeParse({ ...answer, runs: [{ ...answer.runs[0], project: 'Not An Id' }] }).success).toBe(false)
    expect(SPACE_RUNS_PROJECTS_MOST).toBe(200)
  })

  test('one project’s answer is as before: no project marks, no projects', () => {
    const one = spacesRunsResult.parse({ runs: [], waiting: [], limits })
    expect(one.projects).toBeUndefined()
  })

  test('its news is a source of its own, a word as the host’s other sources are; the method still names CONTENT_SPACES for one project', () => {
    expect(CONTENT_SPACES_EVERYWHERE).toBe('spaces-everywhere')
    expect(MODULE_ID.test(CONTENT_SPACES_EVERYWHERE)).toBe(true)
    expect(NEWS_FOR_METHOD['spaces.runs']).toBe(CONTENT_SPACES)
    const content = [{ source: CONTENT_SPACES_EVERYWHERE, epic: null, at: SINCE }]
    expect(contentStamp(content, { sources: [CONTENT_SPACES_EVERYWHERE] })).not.toBe(contentStamp([], { sources: [CONTENT_SPACES_EVERYWHERE] }))
  })
})
