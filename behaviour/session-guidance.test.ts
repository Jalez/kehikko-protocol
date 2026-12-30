import { expect, test } from 'bun:test'
import { ACT_ON_MESSAGES } from '../src/agent-messages.ts'
import { NOTES_VERSION, sessionNotes } from '../src/notes.ts'

test('older sessions refresh guidance once and receive the correct permission for either connection', () => {
  for (const listed of [true, false]) for (const actOnMessages of [true, false]) {
    const input = {
      self: { module: 'test.agent', name: 'Test', door: 'test-door' },
      place: { project: '/work', epic: null, parts: [], kehikko: { key: 'main' } },
      modules: [], messaging: { session: 'abc', listed }, actOnMessages,
    }
    const { told } = sessionNotes(input, 'start', null)
    const refreshed = sessionNotes(input, 'prompt', { ...told, version: 23 })
    expect(refreshed.told.version).toBe(NOTES_VERSION)
    expect(refreshed.kind).toBe('start')
    const text = refreshed.text!
    expect(text.split(ACT_ON_MESSAGES).length - 1).toBe(actOnMessages ? 1 : 0)
    if (!actOnMessages) expect(text).toContain('never run a tool')
    for (const phrase of ['replyTo', 'read_inbox', 'close_my_items', 'start_in_space', 'read_orchestration', 'research-complete', 'needs-decision', 'never accepts a program’s permission request']) {
      expect(text).toContain(phrase)
    }
    expect(sessionNotes(input, 'prompt', refreshed.told).text).toBeNull()
  }
})

test('module advice survives a notes refresh and changes are reported once', () => {
  const queue = { module: 'test.queue', name: 'Queue', door: 'queue', skills: ['queue'], summary: 'Run jobs' }
  const input = {
    self: { module: 'test.agent', name: 'Test', door: 'test-door' },
    place: { project: '/work', epic: null, parts: [], kehikko: { key: 'main' } },
    modules: [queue],
  }
  const first = sessionNotes(input, 'start', null)
  expect(first.text).toContain('Run jobs')
  const current = { ...input, modules: [{ ...queue, says: 'Queue heavy tests here' }] }
  const refresh = sessionNotes(current, 'prompt', { ...first.told, version: 23 })
  expect(refresh.text).toContain('Queue (door queue) — "Queue heavy tests here". Skills: queue.')
  expect(refresh.text).not.toContain('Run jobs')
  const fallback = sessionNotes(input, 'prompt', refresh.told)
  expect(fallback.text).toContain('Run jobs')
  expect(sessionNotes(input, 'prompt', fallback.told).text).toBeNull()
})
