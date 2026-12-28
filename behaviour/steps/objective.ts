import { expect } from 'bun:test'
import {
  METHODS, methodParams, methodResults, trackerRowSchema, checklistEvaluateParams, checklistEvaluation,
} from '../../src/index.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const readAt = '2026-12-21T12:00:00Z'
const row = {
  ref: 'gh#7', tracker: 'github', host: 'github.com', repo: 'org/app', number: 7,
  kind: 'change', state: 'open', title: 'Fix', url: 'https://github.com/org/app/pull/7', readAt,
}
const control = methodParams['objective.control']
export const objectiveSteps = defineSteps<World>((define) => {
  define('the tracker reports a reply and a canceled run', () => {
    const evidence = {
      headSha: 'a', baseSha: 'b', pipelineSha: 'a', pipelineId: '23', pipeline: 'canceled',
      conflicts: false, needsRebase: true,
      reviewers: [{ login: 'sam', state: 'requested', lastReplyAt: readAt, historyComplete: false }],
    }
    expect(trackerRowSchema.parse({ ...row, ...evidence })).toMatchObject(evidence)
  })
  define('an older reading leaves the missing facts unknown', () => {
    expect(trackerRowSchema.parse(row).conflicts).toBeUndefined()
    expect(trackerRowSchema.parse({ ...row, needsRebase: 'no' }).needsRebase).toBeUndefined()
  })
  define('a reviewer is asked again after a push', () => {
    const reviewer = { login: 'sam', state: 'requested', reviewedAt: readAt, reviewedSha: 'abc1234' }
    const change = { ...row, headSha: 'def5678', reviewers: [reviewer] }
    expect(trackerRowSchema.parse(change)).toMatchObject(change)
  })
  define('an unknown reviewed commit leaves the request intact', () => {
    const request = { login: 'sam', state: 'requested', reviewedAt: readAt }
    for (const extra of [{}, { reviewedSha: '' }, { reviewedSha: 42 }, { reviewedSha: null }]) {
      const change = { ...row, headSha: 'def5678', reviewers: [{ ...request, ...extra }] }
      const reviewer = trackerRowSchema.parse(change).reviewers?.[0]
      expect(reviewer).toMatchObject(request)
      expect(reviewer?.reviewedSha).toBeUndefined()
    }
  })
  define('the person starts maintenance with a pull request override', () => {
    expect(METHODS['objective.control']).toBe('objectives:person')
    const start = { action: 'start', overrides: { pr: 'review' } }
    expect(control.parse(start)).toEqual(start)
    expect(control.safeParse({ ...start, merge: true }).success).toBe(false)
    expect(methodParams['objective.status'].safeParse({ space: [] }).success).toBe(false)
  })
  define('the holder can distinguish human judgment from unknown evidence', () => {
    const request = checklistEvaluateParams.parse({ project: '/app', kehikko: 'ab', row, override: 'review' })
    const items = [{ id: 'a', state: 'human', reason: 'Sign off' }, { id: 'b', state: 'unknown', reason: 'No result' }]
    expect(checklistEvaluation.parse({ checklist: request.override, items }).items).toEqual(items)
  })
  define('the page can pause maintenance without changing the selection', () => {
    expect(control.safeParse({ action: 'pause', overrides: { pr: 'other' } }).success).toBe(false)
    expect(control.parse({ action: 'pause' }).action).toBe('pause')
    const status = { state: 'paused', checkedAt: readAt, items: [{ ref: row.ref, state: 'human', reason: 'Sign off' }] }
    expect(methodResults['objective.control']!.parse(status)).toEqual(methodResults['objective.status']!.parse(status))
  })
})
