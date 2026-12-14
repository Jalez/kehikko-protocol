import { describe, expect, test } from 'bun:test'

import { checkPollingSources, pollsForNews } from '../src/check/polling.ts'
import {
  CONTENT_MESSAGES,
  CONTENT_SPACES,
  NEWS_COALESCE_MS,
  NEWS_FOR_METHOD,
  NEWS_TRACKER,
  NewsReader,
  contentChangeSchema,
  contentStamp,
  newsStamp,
} from '../src/index.js'

const AT = '2026-12-09T10:00:00.000Z'
const LATER = '2026-12-09T10:00:05.000Z'

describe('2.146.0: CONTENT_MESSAGES', () => {
  test('is a word, not a module id, and parses as a content source', () => {
    expect(CONTENT_MESSAGES).toBe('messages')
    expect(contentChangeSchema.safeParse({ source: CONTENT_MESSAGES, epic: null, at: AT }).success).toBe(true)
  })

  test('a reader of messages moves on its news and on nothing else', () => {
    const first = contentStamp([{ source: CONTENT_MESSAGES, epic: null, at: AT }], { sources: [CONTENT_MESSAGES] })
    const other = contentStamp(
      [
        { source: CONTENT_MESSAGES, epic: null, at: AT },
        { source: CONTENT_SPACES, epic: null, at: LATER },
      ],
      { sources: [CONTENT_MESSAGES] },
    )
    const sent = contentStamp([{ source: CONTENT_MESSAGES, epic: null, at: LATER }], { sources: [CONTENT_MESSAGES] })
    expect(other).toBe(first)
    expect(sent).not.toBe(first)
  })
})

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('2.146.0: news, not timers', () => {
  test('every method a module might poll names the topic that moves for it', () => {
    expect(NEWS_FOR_METHOD['messages.mine']).toBe(CONTENT_MESSAGES)
    expect(NEWS_FOR_METHOD['spaces.tree']).toBe(CONTENT_SPACES)
    expect(NEWS_FOR_METHOD['tracker.get']).toBe(NEWS_TRACKER)
  })

  test('newsStamp follows a module id topic, a host topic and the tracker, and nothing else', () => {
    const topics = ['kehikot.learning', NEWS_TRACKER]
    const context = { content: [{ source: 'kehikot.learning', epic: null, at: AT }], tracker: { at: AT } }
    const base = newsStamp(context, { topics })
    expect(newsStamp({ ...context, content: [...context.content, { source: CONTENT_SPACES, epic: null, at: LATER }] }, { topics })).toBe(base)
    expect(newsStamp({ ...context, tracker: { at: LATER } }, { topics })).not.toBe(base)
    expect(newsStamp({ ...context, content: [{ source: 'kehikot.learning', epic: null, at: LATER }] }, { topics: ['kehikot.learning'] })).not.toBe(
      newsStamp(context, { topics: ['kehikot.learning'] }),
    )
  })

  test('NewsReader reads once per burst, never for an unchanged stamp, and not while hidden', async () => {
    let reads = 0
    const reader = new NewsReader(() => void reads++, 10)
    reader.saw('a')
    reader.saw('a')
    await pause(30)
    expect(reads).toBe(0)
    reader.saw('b')
    reader.saw('c')
    reader.saw('d')
    await pause(30)
    expect(reads).toBe(1)
    reader.saw('d')
    await pause(30)
    expect(reads).toBe(1)
    reader.saw('e', false)
    await pause(30)
    expect(reads).toBe(1)
    reader.saw('e', true)
    await pause(30)
    expect(reads).toBe(2)
    reader.saw('f')
    reader.saw('e')
    await pause(30)
    expect(reads).toBe(2)
    reader.stop()
    expect(NEWS_COALESCE_MS).toBe(50)
  })

  test('check:polling fails a timer that re-asks a method with a topic, and passes the rest', () => {
    const polls = "setInterval(() => void bridge.request('messages.mine', {}), 4000)"
    expect(pollsForNews(polls)).toEqual(['messages.mine'])
    expect(pollsForNews("setInterval(tick, 1000)\nrequest('messages.say', {})")).toEqual([])
    expect(pollsForNews("setInterval(tick, 1000) // kehikot-polling: allow a clock on screen\nrequest('messages.mine')")).toEqual([])
    expect(pollsForNews("/* setInterval(read) */ request('messages.mine')")).toEqual([])
    const check = checkPollingSources('m', [{ path: 'src/app.tsx', text: polls }])
    expect(check.failures[0]).toContain('src/app.tsx')
    expect(check.failures[0]).toContain(CONTENT_MESSAGES)
  })

  test('check:polling (2.178.1) judges a method asked inside the timer, not one elsewhere in its file', () => {
    // An agent module's live.ts: spaces.tree asked once per session start, beside unrelated clocks.
    const beside = [
      'class Live {',
      '  start() {',
      '    setInterval(() => this.rest(), 60_000)',
      '    setInterval(() => void lookAll(), 5000)',
      '  }',
      '  rest() { this.idle = [] }',
      '}',
      'const lookAll = async () => { await look() }',
      "const context = { spacesTree: (project) => askHost('spaces.tree', {}, { project }) }",
    ].join('\n')
    expect(pollsForNews(beside)).toEqual([])
    // Asked through a function of the file the callback calls: still the timer's.
    const through = [
      "const read = useCallback(async () => { await bridge.request('messages.mine', { since }) }, [clock])",
      'useEffect(() => {',
      '  const timer = setInterval(() => void read(), 4000)',
      '  return () => clearInterval(timer)',
      '}, [read])',
    ].join('\n')
    expect(pollsForNews(through)).toEqual(['messages.mine'])
    const method = [
      'class Watcher {',
      '  start() { setInterval(() => this.tick(), 1000) }',
      '  async tick() { await this.again() }',
      "  private async again(): Promise<void> { await askHost('spaces.tree') }",
      '}',
    ].join('\n')
    expect(pollsForNews(method)).toEqual(['spaces.tree'])
    expect(pollsForNews("function poll() { request('spaces.tree') }\nsetInterval(poll, 1000)")).toEqual(['spaces.tree'])
    expect(pollsForNews("function poll() { request('spaces.tree') }\nsetInterval(poll, 1000) // kehikot-polling: allow an older host")).toEqual([])
  })
})
