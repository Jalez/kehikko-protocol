import { expect, test } from 'bun:test'
import { checkDoor } from '../src/check/door.ts'
import { messagingLine } from '../src/agent-messages.ts'

test('startup directs both kinds of connection to the host and explains fallback and recovery', () => {
  const self = { name: 'Test', door: 'test-door', module: 'test.agent' }
  for (const listed of [true, false]) {
    const line = messagingLine(self, 'session-id', false, listed)
    expect(line).toContain('kehikko door')
    expect(line).toContain('on older hosts use test-door')
    expect(line).toContain('Direct messages arrive automatically')
    expect(line).toContain('read_messages only for history or recovery')
    expect(line).toContain(listed ? 'session-id' : 'placeToken')
  }
})

test('running door validation distinguishes host messaging from a missing fallback', () => {
  const manifest = { id: 'test.agent', mcp: { url: '/mcp', transport: 'http' as const, about: '', subjects: [] }, declares: { uses: ['agents:message'] } }
  const sessions = { name: 'sessions', _meta: { 'kehikot/messageDoor': 'kehikko' } }
  expect(checkDoor(manifest, [sessions]).failures).toEqual([])
  expect(checkDoor(manifest, [sessions, { name: 'send_message' }]).failures).toHaveLength(1)
  expect(checkDoor(manifest, [{ name: 'sessions' }]).failures).toHaveLength(2)
})
