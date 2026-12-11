import { describe, expect, test } from 'bun:test'

import { parentDigest, type DigestFact } from '../src/orchestrator.js'

/* 2.173.0: repeated empty turns of a sub-space's conversation, said to its parent as one line (Jalez/kehikko#794). */

const space = [{ id: 'support', name: 'SUPPORT' }]
const said = (fact: Partial<DigestFact>) =>
  parentDigest({ wake: 1, facts: [{ kind: 'child-finished', space, from: 'Claude', session: 'e5023dcc', ...fact }], budget: { atWork: 0, atWorkLimit: 3, startsLeft: 8, startsLimit: 8 }, open: { watches: 0, queued: 0 } }).split('\n')[1]

describe('a child-finished fact with turns', () => {
  test('two or more: finished N turns without progress since the first, and that it may be blocked', () => {
    expect(said({ turns: 11, since: '2026-12-11T09:12:30.000Z' })).toBe('- Claude e5023dcc in your sub-space SUPPORT finished 11 turns without progress since 09:12 UTC; it may be blocked.')
    expect(said({ turns: 2 })).toBe('- Claude e5023dcc in your sub-space SUPPORT finished 2 turns without progress; it may be blocked.')
  })

  test('none, one, or nonsense: finished its turn, as before', () => {
    for (const turns of [undefined, 1, 0, 1.5]) expect(said({ ...(turns === undefined ? {} : { turns }) })).toBe('- Claude e5023dcc in your sub-space SUPPORT finished its turn.')
  })
})
