import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import {
  ACTIVITY_FIELD_SINCE,
  INBOX_ANSWERED_THERE,
  INBOX_GO_TO_LABEL,
  INBOX_ITEM_FIELD_SINCE,
  LANDED_WAIT_MS,
  LAND_WITHIN_MS,
  landedWaitFor,
  LANDINGS,
  LIMITS,
  MESSAGE,
  MODULE_MESSAGES,
  NOTES_VERSION,
  PROTOCOL,
  WIRE_SINCE,
  activityItemSchema,
  finishLine,
  hostMessageSchema,
  inboxAnswerParams,
  inboxItemSchema,
  landedSchema,
  moduleMessageSchema,
  openedSchema,
  readTellFinished,
  refusalEnd,
  reportedSession,
  stopBlockReason,
  tellFinishedTool,
  toldReply,
  turnEnd,
  turnQuestion,
} from '../src/index.js'
import { connect, type MessageSource } from '../src/client/index.js'

/**
 * 2.120.0: the Inbox notifies; a module's question is answered in its conversation. Additive: every old
 * field still parses, nothing is refused that was taken before, and the new pieces are optional.
 */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')
const SELF = { module: 'kehikot.claude', name: 'Claude', door: 'kehikko-claude' }
const HELLO = { type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's', context: { project: 'p', projectPath: null, epic: null, theme: 'light' }, state: null }
const GO = 'go_abcdef123456'

function frame() {
  const listeners = new Set<(ev: MessageEvent) => void>()
  const said: Record<string, unknown>[] = []
  const source: MessageSource = { parent: {} as Window, addEventListener: (_type, fn) => void listeners.add(fn), removeEventListener: (_type, fn) => void listeners.delete(fn) }
  const from = { postMessage: (message: unknown) => void said.push(message as Record<string, unknown>) }
  return { source, said, deliver: (data: unknown) => listeners.forEach((fn) => fn({ data, origin: 'null', source: from } as unknown as MessageEvent)) }
}

describe('the version', () => {
  test('is in the CHANGELOG, PROTOCOL is still 2, and running sessions are told the new rule once', () => {
    expect(PROTOCOL).toBe(2)
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.120.0')
    expect(NOTES_VERSION).toBeGreaterThanOrEqual(12)
    expect(ACTIVITY_FIELD_SINCE.session).toBe('2.120.0')
    expect(INBOX_ITEM_FIELD_SINCE.asks).toBe('2.120.0')
    expect(WIRE_SINCE['kehikot.landed']).toBe('2.120.0')
    expect(WIRE_SINCE['opened.go']).toBe('2.120.0')
  })
})

describe('an activity item names its own conversation', () => {
  const to = { module: 'kehikot.claude', session: 'abc' }
  const item = (extra: Record<string, unknown>) => activityItemSchema.parse({ id: 'abc:decision', state: 'attention', label: 'Merge it?', ...extra })
  test('`session` parses, and a bad one is dropped with the item kept', () => {
    expect(item({ session: 'abc' }).session).toBe('abc')
    expect(item({ session: '' }).session).toBeUndefined()
    expect(item({ session: 'x'.repeat(LIMITS.SHOW_ID + 1) }).session).toBeUndefined()
    expect(item({ session: 7 }).session).toBeUndefined()
  })
  test('the reporter’s session: `session`, else the question’s own `to`, never another module’s', () => {
    expect(reportedSession(item({ session: 's1', question: { text: 'Q?', to } }), 'kehikot.claude')).toBe('s1')
    expect(reportedSession(item({ question: { text: 'Q?', to } }), 'kehikot.claude')).toBe('abc')
    expect(reportedSession(item({ question: { text: 'Q?', to } }), 'kehikot.orchestrator')).toBeNull()
    expect(reportedSession(item({}), 'kehikot.claude')).toBeNull()
    expect(reportedSession({ question: { to: { module: 'kehikot.claude', session: 5 } } }, 'kehikot.claude')).toBeNull()
  })
  test('the deprecated question pieces still parse: choices, replyTo, a relay’s `to`', () => {
    const old = item({ question: { text: 'Q?', choices: ['A', 'B'], to: { module: 'kehikot.codex', session: 'z' }, replyTo: 4 } })
    expect(old.question).toEqual({ text: 'Q?', choices: ['A', 'B'], to: { module: 'kehikot.codex', session: 'z' }, replyTo: 4 })
  })
})

describe('an Inbox item that asks', () => {
  const base = { module: 'kehikot.claude', id: 'abc:decision', by: 'Claude', state: 'attention', label: 'Merge it?', entered: 1 }
  test('`asks` is text, a count and maybe an earlier answer; a bad one is dropped and the item kept', () => {
    expect(inboxItemSchema.parse({ ...base, asks: { text: 'Merge it?' } }).asks).toEqual({ text: 'Merge it?', count: 1 })
    expect(inboxItemSchema.parse({ ...base, asks: { text: 'Merge it?', count: 3, answered: 'Yes' } }).asks).toEqual({ text: 'Merge it?', count: 3, answered: 'Yes' })
    expect(inboxItemSchema.parse({ ...base, asks: { text: 'Q', thread: 't1' } }).asks).toEqual({ text: 'Q', count: 1, thread: 't1' })
    expect(inboxItemSchema.parse({ ...base, asks: { text: 'Q', thread: 'x'.repeat(201) } }).asks).toEqual({ text: 'Q', count: 1 })
    expect(inboxItemSchema.parse({ ...base, asks: { text: 'Q', count: -2 } }).asks).toEqual({ text: 'Q', count: 1 })
    expect(inboxItemSchema.parse({ ...base, asks: { text: 'x'.repeat(LIMITS.ACTIVITY_QUESTION + 1) } }).asks).toBeUndefined()
    expect(inboxItemSchema.parse({ ...base, asks: 'Merge it?' }).asks).toBeUndefined()
    expect(inboxItemSchema.safeParse({ ...base, asks: { text: 'Q', choices: ['A'] } }).data?.asks).toEqual({ text: 'Q', count: 1 })
  })
  test('the words are fixed, and `inbox.answer` still parses for a page that still sends it', () => {
    expect(INBOX_GO_TO_LABEL).toBe('Go to it')
    expect(INBOX_ANSWERED_THERE).toBe('Questions are answered in their conversation. Press Go to it.')
    expect(inboxAnswerParams.safeParse({ module: 'kehikot.claude', id: 'a', choice: 'Yes' }).success).toBe(true)
  })
})

describe('Go to it: opened with a token, landed once', () => {
  test('`opened` carries `go` when the host waits; a bad token is dropped, and an old `opened` still parses', () => {
    expect(openedSchema.parse({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'a', go: GO }).go).toBe(GO)
    expect(openedSchema.parse({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'a', go: 'x' }).go).toBeUndefined()
    expect(openedSchema.parse({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'a', go: '<script>alert(1)</script>' }).go).toBeUndefined()
    expect(openedSchema.parse({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'a' }).go).toBeUndefined()
    expect(hostMessageSchema.safeParse({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'a', go: GO }).success).toBe(true)
  })
  test('`landed` is a module message: one of three landings, the token, the item', () => {
    expect(MODULE_MESSAGES).toContain(MESSAGE.LANDED)
    expect([...LANDINGS]).toEqual(['question', 'conversation', 'none'])
    expect(LANDED_WAIT_MS).toBeGreaterThan(LAND_WITHIN_MS)
    expect(LAND_WITHIN_MS).toBe(4000)
    expect(LANDED_WAIT_MS).toBe(5000)
    expect(landedWaitFor('2.120.0')).toEqual({ waitMs: 5000, silenceIsLanded: false })
    expect(landedWaitFor('2.122.1').silenceIsLanded).toBe(false)
    expect(landedWaitFor('2.119.9')).toEqual({ waitMs: 5000, silenceIsLanded: true })
    expect(landedWaitFor('nonsense').silenceIsLanded).toBe(true)
    const good = { type: MESSAGE.LANDED, protocol: PROTOCOL, item: 'a', go: GO, landed: 'question' }
    expect(landedSchema.safeParse(good).success).toBe(true)
    expect(moduleMessageSchema.safeParse({ ...good, landed: 'conversation', why: 'It is further up.' }).success).toBe(true)
    expect(landedSchema.safeParse({ ...good, landed: 'answered' }).success).toBe(false)
    expect(landedSchema.safeParse({ ...good, go: undefined }).success).toBe(false)
    expect(landedSchema.safeParse({ ...good, why: 'x'.repeat(LIMITS.REASON + 1) }).success).toBe(false)
  })
  test('`connect` hands `land`, which says it once and only when the host asked', () => {
    const page = frame()
    const lands: Array<(landed: never, why?: string) => void> = []
    const opened: unknown[] = []
    connect('kehikot.x', { onOpened: (one) => { opened.push({ item: one.item, go: one.go }); lands.push(one.land as never) } }, { source: page.source }).listen()
    page.deliver(HELLO)
    page.deliver({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'abc:decision', go: GO })
    page.deliver({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'old' })
    expect(opened).toEqual([{ item: 'abc:decision', go: true }, { item: 'old', go: undefined }])
    lands[0]('conversation' as never, 'Opened the conversation; the question is further up.')
    lands[0]('question' as never)
    lands[1]('question' as never)
    const sent = page.said.filter((one) => one.type === MESSAGE.LANDED)
    expect(sent).toEqual([{ type: MESSAGE.LANDED, protocol: PROTOCOL, item: 'abc:decision', go: GO, landed: 'conversation', why: 'Opened the conversation; the question is further up.' }])
  })
  test('a landing that is not one of the three is not sent', () => {
    const page = frame()
    let land: ((landed: never) => void) | null = null
    connect('kehikot.x', { onOpened: (one) => void (land = one.land as never) }, { source: page.source }).listen()
    page.deliver(HELLO)
    page.deliver({ type: MESSAGE.OPENED, protocol: PROTOCOL, item: 'a', go: GO })
    land!('answered' as never)
    expect(page.said.filter((one) => one.type === MESSAGE.LANDED)).toEqual([])
  })
})

describe('tell_finished: ask in your reply, answered here', () => {
  test('the tool lists no choices, and says the question is asked in the reply and answered here', () => {
    const tool = tellFinishedTool()
    expect((tool.inputSchema.properties as Record<string, unknown>).choices).toBeUndefined()
    expect(tool.description).toContain('ask in your own reply, ending with the question on its own line')
    expect(tool.description).toContain('answers here')
    expect(tool.description).not.toContain('Never leave a question only in your own reply')
    expect(tool.description).not.toMatch(/answers? it (?:from|in) the Inbox/)
  })
  test('choices from a cached tool list are accepted, ignored and said; never an error, whatever they are', () => {
    for (const choices of [['A', 'B'], ['A', 'A'], ['1', '2', '3', '4', '5', '6', '7'], 'A', 5, [{}]]) {
      const read = readTellFinished({ event: 'needs-decision', label: 'Which?', choices })
      expect(read).toEqual({ ok: true, told: { kind: 'needs-decision', label: 'Which?', choicesIgnored: true } })
      if (read.ok) expect(toldReply(read.told, true)).toContain('Choices are no longer shown')
    }
    expect(readTellFinished({ event: 'done', choices: ['A'] })).toEqual({ ok: true, told: { kind: 'done', label: '', choicesIgnored: true } })
    expect(readTellFinished({ event: 'needs-decision', label: 'Which?', choices: [] })).toEqual({ ok: true, told: { kind: 'needs-decision', label: 'Which?' } })
  })
  test('the reply says the person answers here', () => {
    const said = toldReply({ kind: 'needs-decision', label: 'Merge it?' }, true)
    expect(said).toContain('“Merge it?”')
    expect(said).toContain('answers here')
    expect(said).not.toContain('Inbox as a decision')
  })
  test('a decision and a refusal ask in text, without choices', () => {
    const to = { module: 'kehikot.claude', session: 'abc' }
    const decision = turnEnd({ told: { kind: 'needs-decision', label: 'Merge it?', choices: ['Yes', 'No'] }, waking: 0 })
    expect(decision.asks).toEqual({ text: 'Merge it?', choices: [] })
    expect(decision.detail).toBe('asks you to decide: answer in its conversation')
    expect(turnQuestion(decision, to)).toEqual({ text: 'Merge it?', to })
    const refused = refusalEnd({ tool: 'Bash', action: 'rm -rf x', reason: '' })
    expect(refused.asks).toEqual({ text: 'Allow Bash: rm -rf x?', choices: [] })
    expect(refused.detail.endsWith('Answer there.')).toBe(true)
  })
  test('the notes and the stop reason say the same rule, and send no question elsewhere', () => {
    const line = finishLine(SELF)
    expect(line).toContain('ask in your own reply, ending with the question on its own line')
    expect(line).toContain('tell_finished({ event: "needs-decision", label })')
    expect(line).toContain('The person is notified and answers here.')
    expect(line).not.toContain('choices')
    expect(line).not.toContain('Never leave a question only in your own reply')
    expect(line).not.toContain('ask through it instead')
    expect(line).not.toContain('from the Inbox')
    expect(stopBlockReason(SELF)).toContain('ask in your reply')
  })
})
