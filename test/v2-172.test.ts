import { describe, expect, test } from 'bun:test'

import {
  ANSWERS_MORE_METHODS,
  LIMITS,
  METHODS,
  PERSON_METHODS,
  SERVER_METHODS,
  actNeedsPress,
  inboxAdoptManyParams,
  inboxBatchResult,
  inboxUntrackManyParams,
  methodParams,
  methodResults,
  serverAskSchema,
} from '../src/index.js'

const BATCH = ['inbox.adoptMany', 'inbox.untrackMany'] as const

describe('batch Inbox acts (2.172.0)', () => {
  test('the person’s, on a fresh press, from a page only, answered by a host that says so', () => {
    for (const method of BATCH) {
      expect(METHODS[method]).toBe('inbox:person')
      expect(PERSON_METHODS as readonly string[]).toContain(method)
      expect(SERVER_METHODS as readonly string[]).not.toContain(method)
      expect(ANSWERS_MORE_METHODS as readonly string[]).toContain(method)
      expect(actNeedsPress(method, {})).toBe(true)
      expect(methodParams[method]).toBeDefined()
      expect(methodResults[method]).toBeDefined()
      expect(serverAskSchema.safeParse({ module: 'kehikot.references', pass: 'a'.repeat(40), project: '/p', method, params: { refs: ['!1'] } }).success).toBe(false)
    }
  })

  test('a batch names its own refs, each once, past the selection’s 32 and up to BATCH_REFS', () => {
    const refs = (n: number) => Array.from({ length: n }, (_, i) => `!${i + 1}`)
    expect(LIMITS.REFS).toBe(32)
    expect(inboxUntrackManyParams.safeParse({ refs: refs(40) }).success).toBe(true)
    expect(inboxUntrackManyParams.safeParse({ refs: refs(LIMITS.BATCH_REFS) }).success).toBe(true)
    expect(inboxUntrackManyParams.safeParse({ refs: refs(LIMITS.BATCH_REFS + 1) }).success).toBe(false)
    expect(inboxUntrackManyParams.safeParse({ refs: [] }).success).toBe(false)
    expect(inboxUntrackManyParams.safeParse({ refs: ['!1', '!1'] }).success).toBe(false)
  })

  test('adoptMany names a space as adopt does, its ids starting with the epic', () => {
    expect(inboxAdoptManyParams.parse({ refs: ['!1', '#2'], epic: 'auth' }).parts).toEqual([])
    expect(inboxAdoptManyParams.safeParse({ refs: ['!1'], epic: 'auth', space: ['auth', 'login'] }).success).toBe(true)
    expect(inboxAdoptManyParams.safeParse({ refs: ['!1'], epic: 'auth', space: ['billing'] }).success).toBe(false)
    expect(inboxAdoptManyParams.safeParse({ refs: ['!1'], epic: 'Not A Slug' }).success).toBe(false)
  })

  test('the answer names the one act whose Undo takes it all back, and what it left', () => {
    const done = inboxBatchResult.parse({ outcome: 'done', changed: 2, act: { module: 'kehikko.trackers', id: 'batch:7' }, said: 'Moved 2 to Auth', left: [{ ref: '!3', why: 'not in the reading' }] })
    expect(done.act).toEqual({ module: 'kehikko.trackers', id: 'batch:7' })
    const declined = inboxBatchResult.parse({ outcome: 'declined', why: 'no press' })
    expect(declined).toMatchObject({ changed: 0, act: null, left: [] })
  })
})
