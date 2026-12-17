import { describe, expect, test } from 'bun:test'

import { CHECKLIST_HOLDER, checklistAnswerParams, checklistForRef, serviceDescriptor } from '../src/index.js'

/** 2.190.0. `checklist.holder`'s two routes for the person's own use of it from another module's page. */

const tools = { list: 'checklists', create: 'create_checklist', add: 'add_checklist_item', hold: 'hold_checklist', check: 'check_item' }

describe('checklist.holder, what applies to a ref and the person’s answer', () => {
  test('a holder before 2.190.0 still parses, and names no routes', () => {
    expect(serviceDescriptor(CHECKLIST_HOLDER, { name: 'Lists', tools })?.forRef).toBeUndefined()
  })

  test('a holder names its two routes, each on its own origin', () => {
    const forRef = { read: '/api/for-ref', answer: '/api/for-ref/answer' }
    expect(serviceDescriptor(CHECKLIST_HOLDER, { name: 'Lists', tools, forRef })?.forRef).toEqual(forRef)
    expect(serviceDescriptor(CHECKLIST_HOLDER, { name: 'Lists', tools, forRef: { read: 'http://x.test/api/a', answer: '/api/b' } })).toBeNull()
    expect(serviceDescriptor(CHECKLIST_HOLDER, { name: 'Lists', tools, forRef: { read: '/api/a' } })).toBeNull()
  })

  test('the answer keeps working and blocked, and says who answered', () => {
    const items = [
      { id: 'i1', text: 'Tests', state: 'working', by: 'an agent' },
      { id: 'i2', text: 'Docs', state: 'blocked', byPerson: true, note: 'no docs yet' },
      { id: 'i3', text: 'Small', state: null },
    ]
    const read = checklistForRef.parse({ ref: 'gh#7', standing: { id: 'prs', name: 'Pull requests', items } })
    expect(read.standing!.items.map((one) => [one.state, one.byPerson])).toEqual([['working', false], ['blocked', true], [null, false]])
    expect(read.why).toBe('')
  })

  test('no standing list is null, with the provider’s own words for it', () => {
    expect(checklistForRef.parse({ ref: 'gh#7', standing: null, why: 'None is chosen.' })).toEqual({ ref: 'gh#7', standing: null, why: 'None is chosen.' })
  })

  test('an answer is one line of one list for one ref; null takes it back; no field says who answers', () => {
    const body = { project: '/p', ref: 'gh#7', type: 'pr', checklist: 'prs', item: 'i1', state: 'failed', note: 'blank page' }
    expect(checklistAnswerParams.parse(body)).toEqual(body as never)
    expect(checklistAnswerParams.parse({ ...body, state: null }).state).toBeNull()
    expect(checklistAnswerParams.parse({ ...body, by: 'the person', byPerson: true })).not.toHaveProperty('byPerson')
    expect(checklistAnswerParams.safeParse({ ...body, state: 'done' }).success).toBe(false)
    expect(checklistAnswerParams.safeParse({ ...body, state: undefined }).success).toBe(false)
    expect(checklistAnswerParams.safeParse({ ...body, project: '' }).success).toBe(false)
  })
})
