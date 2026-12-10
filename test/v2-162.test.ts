import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import { agentDeliverParams, messageReadResult, type WakeReader } from '../src/index.js'
import { deliveryReply, knockNames, messageDelivery, type DeliverySession } from '../src/serve/index.js'

/**
 * 2.162.0: a knock names the sessions a message was kept for (`agentDeliverParams.sessions`), and `messageDelivery`
 * asks the host about those alone. Before it, one message to one session made a module running 19 sessions ask the
 * host `messages.read` 19 times, each ask a server-pass check back at the module: 19 identical answers in a burst.
 */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')
const YOU: WakeReader = { module: 'kehikot.claude', session: 'me-1', place: { epic: 'methods', parts: [], kehikko: 'writing' } }
const token = (n: number) => String(n).padStart(2, '0').repeat(16)
const sessions: DeliverySession[] = Array.from({ length: 19 }, (_, n) => ({ key: `sess-${n}`, token: token(n), own: true, state: 'busy', wake: true, act: false }))

function rig() {
  const asked: string[] = []
  const delivery = messageDelivery({
    module: 'kehikot.claude',
    sessions: () => sessions,
    type: () => true,
    read: async (one) => {
      asked.push(one)
      return { ok: true, data: messageReadResult.parse({ messages: [], unread: 0, you: YOU }) }
    },
  })
  return { delivery, asked }
}

describe('2.162.0', () => {
  test('the changelog says it', () => {
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.162.0')
  })

  test('a knock may name its sessions; one that does not still parses, and so does one from an older host', () => {
    expect(agentDeliverParams.parse({ project: '/p', sessions: ['sess-3'] }).sessions).toEqual(['sess-3'])
    expect(agentDeliverParams.parse({ project: '/p' }).sessions).toBeUndefined()
    expect(agentDeliverParams.parse({ project: '/p', sessions: 'nonsense' }).sessions).toBeUndefined()
  })
})

describe('a knock for one session asks about that session alone', () => {
  test('ten knocks for one session of nineteen: one ask each, never nineteen', async () => {
    const r = rig()
    await r.delivery.look()
    expect(r.asked).toHaveLength(19)
    r.asked.length = 0
    for (let n = 0; n < 10; n++) await r.delivery.tick(['sess-4'])
    expect(r.asked).toEqual(Array.from({ length: 10 }, () => token(4)))
  })

  test('a session the host knows only by its token is named by the token’s digest', async () => {
    const r = rig()
    await r.delivery.look()
    r.asked.length = 0
    const digest = `t-${createHash('sha256').update(token(7)).digest('base64url').slice(0, 16)}`
    expect(knockNames(sessions[7]!)).toEqual(['sess-7', digest])
    await r.delivery.tick([digest])
    expect(r.asked).toEqual([token(7)])
  })

  test('a knock naming none asks nobody; a knock that names nothing at all asks every session, as before', async () => {
    const r = rig()
    await r.delivery.look()
    r.asked.length = 0
    await r.delivery.tick([])
    expect(r.asked).toHaveLength(0)
    await r.delivery.tick()
    expect(r.asked).toHaveLength(19)
  })

  test('the deliver route hands the module the whole knock', async () => {
    let got: unknown = null
    const reply = await deliveryReply('POST', { project: '/p', sessions: ['sess-1'] }, async (_project, knock) => {
      got = knock.sessions
      return 0
    })
    expect(reply.status).toBe(200)
    expect(got).toEqual(['sess-1'])
  })
})
