import { describe, expect, test } from 'bun:test'

import { heldIn, heldOf, HELD_PATH } from '../src/index.js'

/** 2.195.0: a module says what a restart of it would end now, so a host need not wait on what it could hold. */
const idle = { working: false }

describe('what a restart would end now', () => {
  test('nothing running is nothing held', () => {
    expect(HELD_PATH).toBe('/api/kehikot/held')
    expect(heldOf([])).toEqual({ sessions: 0, busy: 0 })
  })

  test('an idle session is held and not busy; one that outlives its module is not held, whatever it does', () => {
    expect(heldOf([idle, { outlives: true, working: true }, { outlives: true }])).toEqual({ sessions: 1, busy: 0 })
  })

  test('busy: a turn, a question, text typed, work behind it, or not known', () => {
    for (const one of [{ working: true }, { ...idle, waits: true }, { ...idle, typed: true }, { ...idle, waking: 2 }, {}]) {
      expect(heldOf([idle, one])).toEqual({ sessions: 2, busy: 1 })
    }
    expect(heldOf([{ ...idle, waits: false, typed: false, waking: 0 }, { ...idle, waking: null }])).toEqual({ sessions: 2, busy: 0 })
  })

  test('an answer is read, and anything else is no answer', () => {
    expect(heldIn({ sessions: 2, busy: 1, more: 'later' })).toEqual({ sessions: 2, busy: 1 })
    for (const wrong of [null, undefined, [], 'x', {}, { sessions: 1 }, { sessions: 1, busy: 2 }, { sessions: -1, busy: 0 }, { sessions: 1.5, busy: 0 }]) expect(heldIn(wrong)).toBeNull()
  })
})
