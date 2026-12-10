import { describe, expect, test } from 'bun:test'

import { messageTools } from '../src/index.js'
import { TO_SCHEMA } from '../src/agent-messages.js'

/**
 * 2.158.1 (Jalez/kehikko#665): what `send_message` tells an agent about a message with no `to`. An answer
 * (`replyTo`) goes to the sender of the message it answers alone; a message naming nobody is refused; every
 * session in the project is `{ "project": true }`, said on purpose. Never "left out: every session".
 */

const tool = (name: 'send_message' | 'read_messages', act = false) => messageTools(act).find((one) => one.name === name)!
const property = (name: string) => (tool('send_message').inputSchema.properties as Record<string, { description: string }>)[name]!

describe('a message with no to (2.158.1)', () => {
  test('to says the default: a reply’s sender, else refused, and the project only on purpose', () => {
    expect(TO_SCHEMA.description).not.toContain('Left out: every agent session in the project')
    expect(TO_SCHEMA.description).toContain('Left out with replyTo: only the sender of the message it answers')
    expect(TO_SCHEMA.description).toContain('Left out without replyTo: refused')
    expect(TO_SCHEMA.description).toContain('{ "project": true }')
    expect(property('to').description).toBe(TO_SCHEMA.description)
  })

  test('replyTo and the tool itself say where an answer goes, with and without the permission to act', () => {
    expect(property('replyTo').description).toContain('the answer goes only to that message’s sender')
    for (const act of [false, true]) expect(tool('send_message', act).description).toContain('leave to out: the answer goes to its sender alone')
  })

  test('read_messages says an answer to a session’s own message comes to it alone', () => {
    expect(tool('read_messages').description).toContain('an answer to a message of its own comes to it alone')
  })
})
