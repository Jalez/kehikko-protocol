import { expect, test } from 'bun:test'
import { messageDelivery, type DeliverySession } from '../src/serve/messages.ts'

for (const durable of [true, false]) {
  for (const initial of ['asleep', 'busy', 'asks'] as const) {
    test(`addressed note on returning from ${initial}, durable=${durable}`, async () => {
      const session = 'recv'
      const module = 'kehikot.codex'
      const place = { epic: null, parts: [], kehikko: null }
      const you = { module, session, place }
      const note = { id: 7, at: new Date(0).toISOString(), from: { module: 'kehikot.claude', session: 'sender', place },
        to: { session: { module, session } }, kind: initial === 'busy' ? 'question' : 'note',
        replyTo: initial === 'asks' ? 3 : null, body: 'Which branch?' }
      const one: DeliverySession = { key: session, token: 'a'.repeat(32), own: true, wake: true, act: false, state: initial }
      let now = 10000
      let pending = true
      let reads = 0
      const typed: string[] = []
      const loop = messageDelivery({
        module, now: () => now, sessions: () => [one],
        // The old session has already used its one agent wake for this question.
        filter: (_, data) => one.state === 'asleep' ? { ...data, unread: 0, messages: [] } : data,
        env: { KEHIKOT_ORIGIN: 'http://127.0.0.1:12345' },
        fetch: (async (_url, init) => {
          reads++
          const { unread, delivery } = JSON.parse(String(init?.body)).params
          const messages = pending && (initial === 'asleep' || one.state === 'idle') ? [note] : []
          if (unread || delivery?.action === 'claim') pending = false
          return Response.json({ ok: true, data: { you, messages, unread: messages.length,
            delivery: delivery && { supported: true, claim: delivery.action === 'preview' ? undefined : 'ticket' } } })
        }) as typeof fetch,
        ...(durable
          ? { durable: true as const, type: (_: string, text: string) => { typed.push(text); return 'submitted' as const }, resume: () => 'rejected' as const }
          : { durable: false as const, type: (_: string, text: string) => { typed.push(text); return true }, resume: () => false }),
      })
      one.wake = false
      await loop.tick([session])
      one.wake = true
      one.own = false
      await loop.tick([session])
      expect(reads).toBe(0)
      one.own = true
      expect(await loop.tick([session])).toBe(0)
      const first = reads
      now += 5000
      expect(await loop.look()).toBe(0)
      expect(reads).toBe(first)
      one.state = 'idle'
      expect(await loop.look()).toBe(0)
      now += 5000
      expect(await loop.look()).toBe(1)
      await loop.look()
      await loop.tick()
      expect(typed).toHaveLength(1)
      expect(typed[0]).toContain(note.body)
    })
  }
}
