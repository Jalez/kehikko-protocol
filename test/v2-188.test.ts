import { describe, expect, test } from 'bun:test'
import { spaceStateOf, spaceStateRowSchema, spaceLeftOf, SPACE_LEFT_NAMES } from '../src/index.ts'

describe('spaceLeftOf (2.188.0): a turn that ended is not the space done', () => {
  test('a conversation that finished its turn leaves the space paused, not done', () => {
    const sessions = ['finished'] as const
    const { state } = spaceStateOf({ sessions, waitsFor: [], freed: true })
    expect(state).toBe('ready')
    expect(spaceLeftOf(sessions, state)).toBe('paused')
  })

  test('one that stopped without finishing needs the person and is stalled', () => {
    const said = spaceStateOf({ sessions: ['stalled'], waitsFor: [] })
    expect(said).toEqual({ state: 'you', why: 'A conversation here stopped without finishing.' })
    expect(spaceLeftOf(['stalled', 'finished'], said.state)).toBe('stalled')
  })

  test('none while one waits or works, none once done, none with nobody', () => {
    expect(spaceLeftOf(['finished', 'waits'], 'you')).toBeNull()
    expect(spaceLeftOf(['stalled', 'working'], 'working')).toBeNull()
    expect(spaceLeftOf(['finished'], 'done')).toBeNull()
    expect(spaceLeftOf([], 'idle')).toBeNull()
    expect(spaceLeftOf(['asleep', 'unknown'], 'idle')).toBeNull()
  })

  test('a waiting conversation still wins over a stalled one', () => {
    expect(spaceStateOf({ sessions: ['stalled', 'waits'], waitsFor: [] }).why).toBe('A conversation here waits for you.')
  })

  test('the row carries it, null from an older host or an unknown word', () => {
    const row = { space: ['a'], state: 'ready' }
    expect(spaceStateRowSchema.parse(row).left).toBeNull()
    expect(spaceStateRowSchema.parse({ ...row, left: 'paused' }).left).toBe('paused')
    expect(spaceStateRowSchema.parse({ ...row, left: 'later' }).left).toBeNull()
    expect(SPACE_LEFT_NAMES).toEqual(['paused', 'stalled'])
  })
})
