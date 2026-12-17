import { describe, expect, test } from 'bun:test'

import { messageNotifyParams, messageWithdrawParams, messageWithdrawResult, METHODS, SERVER_METHODS, SERVER_METHOD_SINCE, WITHDRAW_MOST } from '../src/index.js'

/** 2.194.0: a module takes back its own notice before the session is handed it, and a notice may carry a key. */
const token = 'a'.repeat(24)

describe('messages.withdraw', () => {
  test('a server method under agents:message, since 2.194.0', () => {
    expect(SERVER_METHODS).toContain('messages.withdraw')
    expect(SERVER_METHOD_SINCE['messages.withdraw']).toBe('2.194.0')
    expect(METHODS['messages.withdraw']).toBe('agents:message')
  })
  test('names the session by its token and the notices by their ids, a few at a time', () => {
    expect(messageWithdrawParams.parse({ token, ids: [7] })).toEqual({ token, ids: [7] })
    expect(messageWithdrawParams.safeParse({ token, ids: [] }).success).toBe(false)
    expect(messageWithdrawParams.safeParse({ ids: [7] }).success).toBe(false)
    expect(messageWithdrawParams.safeParse({ token, ids: Array.from({ length: WITHDRAW_MOST + 1 }, (_, n) => n + 1) }).success).toBe(false)
  })
  test('answers which were taken back', () => {
    expect(messageWithdrawResult.parse({ withdrawn: [] })).toEqual({ withdrawn: [] })
  })
})

describe('messages.notify, key', () => {
  test('optional, spelled as a message key is', () => {
    expect(messageNotifyParams.parse({ token, body: 'x' }).key).toBeUndefined()
    expect(messageNotifyParams.parse({ token, body: 'x', key: 'report-0001' }).key).toBe('report-0001')
    expect(messageNotifyParams.safeParse({ token, body: 'x', key: 'no' }).success).toBe(false)
  })
})
