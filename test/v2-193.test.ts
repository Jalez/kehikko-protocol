import { describe, expect, test } from 'bun:test'

import { LIMITS, messageMineResult } from '../src/index.js'

/** 2.193.0: `messages.mine` says which sessions that wrote to the module have ended. */
describe('messages.mine, ended', () => {
  const one = { module: 'kehikot.claude', session: 'sess-1', at: '2026-12-17T12:00:00.000Z' }
  test('a session, and when its work ended', () => {
    expect(messageMineResult.parse({ messages: [], ended: [one] }).ended).toEqual([one])
  })
  test('none from an older host, and a malformed list never costs the messages', () => {
    expect(messageMineResult.parse({ messages: [] }).ended).toEqual([])
    expect(messageMineResult.parse({ messages: [], ended: [{ module: 'kehikot.claude' }] }).ended).toEqual([])
    expect(messageMineResult.parse({ messages: [], ended: Array.from({ length: LIMITS.MESSAGES_KEPT + 1 }, () => one) }).ended).toEqual([])
  })
})
