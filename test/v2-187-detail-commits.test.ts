import { describe, expect, test } from 'bun:test'

import { LIMITS, TRACKER_DETAIL_FIELD_SINCE, trackerCommitSchema, trackerDetailSchema, trackerRowSchema } from '../src/index.js'

/**
 * 2.187.0: a change's detail carries its commits — the newest `LIMITS.TRACKER_COMMITS`, oldest
 * first, each its sha and title — because a commit's title is the quickest read of what the change
 * was about. Optional and dropped rather than fatal, like every field after 2.98.0: absent from an
 * older host, which says nothing about whether there are any.
 */

const at = '2026-12-16T10:00:00.000Z'
const sha = 'a'.repeat(40)

describe('detail.commits (2.187.0)', () => {
  test('carries a change\'s commits, oldest first, as the tracker gave them', () => {
    const detail = trackerDetailSchema.parse({
      readAt: at,
      commits: [
        { sha, title: 'feat: the first step', author: 'ann', at },
        { sha: 'b'.repeat(40), title: 'fix: the second' },
      ],
      commitsClipped: true,
      commitCount: 60,
    })
    expect(detail.commits?.map((c) => c.title)).toEqual(['feat: the first step', 'fix: the second'])
    expect(detail.commits?.[1]).toEqual({ sha: 'b'.repeat(40), title: 'fix: the second' })
    expect(detail.commitsClipped).toBe(true)
    expect(detail.commitCount).toBe(60)
  })

  test('from an older host it is absent, not empty', () => {
    const detail = trackerDetailSchema.parse({ body: '', readAt: at })
    expect(detail).not.toHaveProperty('commits')
    expect(detail).not.toHaveProperty('commitsClipped')
    expect(detail).not.toHaveProperty('commitCount')
  })

  test('drops a list that does not parse and keeps the row', () => {
    const row = trackerRowSchema.parse({
      ref: '!12',
      tracker: 'gitlab',
      host: 'gitlab.example.org',
      repo: 'group/project',
      number: 12,
      kind: 'change',
      state: 'open',
      title: 'Read the item',
      url: 'https://gitlab.example.org/group/project/-/merge_requests/12',
      readAt: at,
      detail: { body: 'Still read.', readAt: at, commits: [{ sha: '', title: 'x' }], commitsClipped: 'yes', commitCount: -1 },
    })
    expect(row.detail?.body).toBe('Still read.')
    expect(row.detail?.commits).toBeUndefined()
    expect(row.detail?.commitsClipped).toBeUndefined()
    expect(row.detail?.commitCount).toBeUndefined()
  })

  test('is bounded: how many, a title, a sha, an author', () => {
    expect(LIMITS.TRACKER_COMMITS).toBe(50)
    const many = Array.from({ length: LIMITS.TRACKER_COMMITS + 1 }, (_, i) => ({ sha: `s${i}`, title: 't' }))
    expect(trackerDetailSchema.parse({ readAt: at, commits: many }).commits).toBeUndefined()
    expect(trackerCommitSchema.safeParse({ sha, title: 'x'.repeat(LIMITS.TITLE + 1) }).success).toBe(false)
    expect(trackerCommitSchema.safeParse({ sha: 'x'.repeat(LIMITS.TRACKER_WORD + 1), title: 't' }).success).toBe(false)
    expect(trackerCommitSchema.parse({ sha, title: 't', author: 'x'.repeat(LIMITS.TRACKER_PERSON + 1) })).toEqual({ sha, title: 't' })
  })

  test('a title may be empty (git allows it), a sha may not', () => {
    expect(trackerCommitSchema.parse({ sha, title: '' }).title).toBe('')
    expect(trackerCommitSchema.safeParse({ title: 't' }).success).toBe(false)
  })

  test('an author or a time that does not parse is dropped, the commit kept', () => {
    expect(trackerCommitSchema.parse({ sha, title: 't', author: '', at: 'yesterday' })).toEqual({ sha, title: 't' })
  })

  test('is dated 2.187.0', () => {
    expect(TRACKER_DETAIL_FIELD_SINCE.commits).toBe('2.187.0')
    expect(TRACKER_DETAIL_FIELD_SINCE.commitsClipped).toBe('2.187.0')
    expect(TRACKER_DETAIL_FIELD_SINCE.commitCount).toBe('2.187.0')
  })
})
