import { expect, test } from 'bun:test'
import { shouldRemind, stopBlockReason, TURN_REMINDER } from '../src/turns.ts'

test('a stalled idle turn gets the short reminder once after 20 seconds', () => {
  const turn = {
    on: true, wake: true, own: true, stalled: true, state: 'idle',
    endedForMs: 20_000, personSince: false, remindedThisTurn: false, afterReminder: false,
  } as const
  expect(shouldRemind({ ...turn, endedForMs: 19_999 }).remind).toBe(false)
  expect(shouldRemind(turn).remind).toBe(true)
  expect(shouldRemind({ ...turn, remindedThisTurn: true }).remind).toBe(false)
  expect(TURN_REMINDER).toBe(
    '[KEHIKOT] Call tell_finished with done if finished, or with needs-decision and the question. Set up a wake if waiting.',
  )
})

test('the Stop hook gives the same reminder', () => {
  expect(stopBlockReason({ module: 'test.agent', name: 'Test', door: 'test-door' })).toBe(TURN_REMINDER)
})
