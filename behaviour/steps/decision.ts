import { expect } from 'bun:test'
import {
  messageReadResult, type AgentMessage, actNeedsPress, planOfJourney, activityQuestionSchema, methodParams, inboxReadResult, inboxItemSchema, readTellFinished, turnEnd, turnQuestion,
} from '../../src/index.ts'
import { answerMessageTool, messageDelivery } from '../../src/serve/messages.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const hostSteps = defineSteps<World>((define) => {
  define('a review request belongs to Parent then Child', (world) => {
    world.decision = inboxReadResult.parse({ rev: 1, items: [{
      module: 'kehikko.trackers', id: 'review', by: 'Tracker', state: 'attention', label: 'Review', entered: 1,
      action: 'review', place: { space: [{ id: 'parent', name: 'Parent' }, { id: 'child', name: 'Child' }] },
    }] }).items[0]
  })
  define('opening the action and visiting its owner are separate presses', (world) => {
    const item = world.decision!
    expect(item.place?.space?.map(step => step.id)).toEqual(['parent', 'child'])
    expect(item.action).toBe('review')
    expect(inboxItemSchema.parse({ ...item, action: 'external' }).action).toBe('external')
    expect(inboxItemSchema.parse({ ...item, action: 'other' }).action).toBeUndefined()
    const key = { module: item.module, id: item.id }
    const open = methodParams['inbox.open']
    for (const params of [key, { ...key, target: 'action' }]) {
      expect(open.parse({ ...params, url: 'https://example.invalid' })).toEqual(params)
      expect(actNeedsPress('inbox.open', params)).toBe(true)
    }
    expect(open.safeParse({ ...key, target: 'other' }).success).toBe(false)
  })
  define('a Journey decision reaches the Inbox without an agent', (world) => {
    const plan = planOfJourney({
      steps: [{ title: 'Release', blockedBy: ['when'] }],
      gates: [{ id: 'when', kind: 'decision', title: 'Which day?', note: 'Allow time for review.' }],
    })
    const gate = plan!.steps[0]!.gates[0]!
    expect(gate.note).toBe('Allow time for review.')
    world.decision = inboxItemSchema.parse({
      module: 'kehikko.decisions', id: gate.id, by: 'Journey', state: 'attention', entered: 1,
      label: 'Release', detail: gate.note, question: { text: gate.title },
    })
  })
  define('the saved answer survives pending and delivered reads', (world) => {
    const item = world.decision!
    const reply = methodParams['inbox.answer'].parse({ module: item.module, id: item.id, answer: 'Friday' })
    expect(actNeedsPress('inbox.answer', reply)).toBe(true)
    for (const delivery of ['pending', 'delivered', 'unknown']) {
      const row = { ...item, question: { ...item.question, answered: reply.answer, delivery } }
      const read = inboxReadResult.parse(JSON.parse(JSON.stringify({ rev: 2, items: [row] })))
      expect(read.items.map(one => one.question)).toEqual([{
        text: 'Which day?', choices: [], answered: 'Friday', delivery: delivery === 'unknown' ? undefined : delivery,
      }])
    }
  })
})

const deliverySteps = defineSteps<World>((define) => {
  define('only host-confirmed item identities reach the read tool and delivery handlers', async (world) => {
    const { module, id: session, asks } = world.decision!
    const token = 'a'.repeat(32)
    const place = { epic: null, parts: [], kehikko: null }
    const you = { module, session, place }
    const to = { session: { module, session } }
    const first = { module, id: session + ':decision:one' }
    const second = { module, id: session + ':decision:two' }
    const body = 'Blue'
    const send = { token, to, body, answerItem: first }
    for (const method of ['messages.send', 'messages.say', 'messages.post'] as const) {
      expect(methodParams[method].parse(send)).not.toHaveProperty('answerItem')
    }
    const messages = [first, undefined, second, { ...first, module: '!' }, { module, id: '' },
      { module, id: 'a'.repeat(129) }].map((answerItem, i) => ({
      id: i + 1, at: '2026-01-01T00:00:00Z', from: { module, session: null, person: true, place },
      to, body, answers: asks!.text, answerItem,
    }))
    const data = messageReadResult.parse({ you, messages, unread: messages.length })
    const expected = [first, undefined, second, undefined, undefined, undefined]
    const items = (batch: readonly AgentMessage[]) => batch.map(m => m.answerItem)
    const seen: unknown[] = []
    const result = await answerMessageTool('read_messages', { unread: true }, {
      module, token, env: { KEHIKOT_ORIGIN: 'http://127.0.0.1:12345' },
      fetch: (async () => Response.json({ ok: true, data: { you, messages } })) as typeof fetch,
      onRead: (key, read) => seen.push([key, items(read.messages)]),
    })
    expect(result?.isError).toBe(false)
    expect(seen).toEqual([[token, expected]])
    for (const state of ['idle', 'asleep'] as const) {
      const received: unknown[] = []
      const record = (key: string, text: string, batch: readonly AgentMessage[]) => {
        received.push([key, text.includes(first.id), items(batch)])
        return true
      }
      const delivery = messageDelivery({
        module, now: () => Date.UTC(2026, 0, 2), settleMs: 0, read: async () => ({ ok: true, data }),
        sessions: () => [{ key: session, token, own: true, wake: true, act: false, state }],
        type: record, resume: record,
      })
      expect(await delivery.tick()).toBe(1)
      expect(received).toEqual([[session, false, expected]])
    }
  })
})

const agentSteps = defineSteps<World>((define) => {
  define('a {word} reaches the Inbox', (world, kind) => {
    const to = { module: 'example.agent', session: 'one' }
    const decision = readTellFinished({ event: 'needs-decision', label: 'Which colour?', choices: kind === 'question' ? undefined : ['Red', 'Blue'] })
    if (!decision.ok) throw new Error(decision.error)
    const end = turnEnd(kind !== 'refusal'
      ? { waking: 0, told: decision.told }
      : { waking: 0, told: null, refused: { tool: 'Shell', action: 'build', reason: 'permission required' } })
    const question = activityQuestionSchema.parse(turnQuestion(end, to))
    expect(question.to).toEqual(to)
    world.decision = inboxItemSchema.parse({
      module: to.module, id: to.session, by: 'Agent', state: end.state, label: end.label, entered: 1,
      asks: { text: question.text, choices: question.choices, answerHere: true },
    })
  })
  define('the person can write separately to each addressable conversation', (world) => {
    const item = world.decision!
    const asks = { ...item.asks!, thread: 'opaque-group' }
    const first = { module: 'example.relayed', session: 'first' }
    const second = { module: item.module, session: 'second' }
    const { items } = inboxReadResult.parse({ rev: 1, items: [
      { ...item, asks, writeTo: first },
      { ...item, id: 'two', asks: undefined, writeTo: second },
      { ...item, id: 'three', asks },
      { ...item, id: 'four', asks, writeTo: { ...first, session: '' } },
    ] })
    expect(items.map(row => row.asks?.thread)).toEqual(['opaque-group', undefined, 'opaque-group', 'opaque-group'])
    const destinations = items.flatMap(row => row.writeTo
      ? [methodParams['inbox.say'].parse({ to: row.writeTo, body: 'A separate message' }).to]
      : [])
    expect(destinations).toEqual([first, second])
  })
  define('the person can answer with {word} or {word}', (world, first, second) => {
    const item = world.decision!
    expect(item.asks?.answerHere).toBe(true)
    expect(item.asks?.choices).toEqual([first, second])
    for (const choice of [first, second]) {
      expect(methodParams['inbox.answer'].parse({ module: item.module, id: item.id, choice }).choice).toBe(choice)
    }
  })
  define('the question offers only a text field', (world) => {
    expect(world.decision?.asks?.answerHere).toBe(true)
    expect(world.decision?.asks?.choices).toBeUndefined()
  })
  define('the person can reply in their own words', (world) => {
    const { module, id } = world.decision!
    const answer = 'Please wait until Friday.'
    expect(methodParams['inbox.answer'].parse({ module, id, answer }).answer).toBe(answer)
  })
})

export const decisionSteps = [...hostSteps, ...agentSteps, ...deliverySteps]
