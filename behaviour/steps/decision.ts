import { expect } from 'bun:test'
import {
  actNeedsPress, planOfJourney, activityQuestionSchema, methodParams, inboxReadResult, inboxItemSchema, readTellFinished, turnEnd, turnQuestion,
} from '../../src/index.ts'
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

export const decisionSteps = [...hostSteps, ...agentSteps]
