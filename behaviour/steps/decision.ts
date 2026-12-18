import { expect } from 'bun:test'
import {
  activityQuestionSchema, methodParams, inboxReadResult, inboxItemSchema, readTellFinished, turnEnd, turnQuestion,
} from '../../src/index.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

export const decisionSteps = defineSteps<World>((define) => {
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
