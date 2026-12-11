import { beforeEach, describe, expect, test } from 'bun:test'

import { MESSAGE_KEY, messageSendParams, messageSendResult, messageTools, sentText } from '../src/agent-messages.js'
import { answerMessageTool, forgetMessageHosts } from '../src/serve/messages.js'

/* 2.174.0: a message's own key, so a send made again after a failed call never goes twice (Jalez/kehikko#795). */

const TOKEN = 'tok-aaaaaaaaaaaaaaaaaaaaaa'
const HOST = 'http://127.0.0.1:4888'

describe('the key', () => {
  test('its spelling; messages.send takes it; send_message lists it', () => {
    expect(MESSAGE_KEY.test('stand-down_1')).toBe(true)
    expect(MESSAGE_KEY.test('short')).toBe(false)
    expect(messageSendParams.safeParse({ token: TOKEN, body: 'x', key: 'stand-down-1' }).success).toBe(true)
    expect(messageSendParams.safeParse({ token: TOKEN, body: 'x', key: 'has space' }).success).toBe(false)
    const send = messageTools().find((one) => one.name === 'send_message')!
    expect((send.inputSchema as { properties: Record<string, unknown> }).properties.key).toBeDefined()
  })

  test('a repeated send says it was sent, and as which message', () => {
    expect(sentText(messageSendResult.parse({ outcome: 'sent', id: 41, why: '', repeated: true }))).toBe('Already sent as message #41, with this key; not sent again.')
    expect(sentText(messageSendResult.parse({ outcome: 'sent', id: 41, why: '' }))).toBe('Sent (message #41).')
  })
})

describe('a forwarder', () => {
  let asked: Record<string, unknown>[] = []
  let down = 0
  const fake = (async (_url: string, init?: RequestInit) => {
    if (down > 0) {
      down -= 1
      throw new Error('ECONNRESET')
    }
    const body = JSON.parse(String(init?.body)) as { params: Record<string, unknown> }
    asked.push(body.params)
    return Response.json({ ok: true, data: { outcome: 'sent', id: 7, why: '' } })
  }) as unknown as typeof fetch
  const options = { module: 'kehikot.claude', env: { KEHIKOT_ORIGINS: HOST }, fetch: fake, token: TOKEN }

  beforeEach(() => {
    asked = []
    down = 0
    forgetMessageHosts()
  })

  test('passes the agent’s key, or makes one', async () => {
    await answerMessageTool('send_message', { body: 'hi', to: { project: true }, key: 'stand-down-1' }, options)
    await answerMessageTool('send_message', { body: 'hi', to: { project: true } }, options)
    expect(asked[0]!.key).toBe('stand-down-1')
    expect(String(asked[1]!.key)).toMatch(MESSAGE_KEY)
  })

  test('asks once more, with the same key, when no host answered', async () => {
    down = 1
    const said = await answerMessageTool('send_message', { body: 'hi', to: { project: true } }, options)
    expect(said).toEqual({ text: 'Sent (message #7).', isError: false })
    expect(asked).toHaveLength(1)
  })
})
