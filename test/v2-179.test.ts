import { afterEach, describe, expect, test } from 'bun:test'

import {
  NEWS_FOR_METHOD,
  NEWS_INBOX,
  NEWS_NOTICES,
  NEWS_ORCHESTRATION,
  NEWS_PROJECTS,
  NEWS_REGISTRY,
  NEWS_TOPICS,
  NewsReader,
  methodParams,
  newsEvent,
  newsTopicMethods,
  newsTopicsOf,
} from '../src/index.ts'
import { followNews, sseMessages, type NewsFollower } from '../src/serve/news.ts'
import { checkPollingSources, isBundle, pollingTimers } from '../src/check/polling.ts'

/** Bun's fetch with the runtime's own signal: the preload's happy-dom signal is refused by it. */
const Native = (globalThis as unknown as { NativeAbortController: typeof AbortController }).NativeAbortController
const nativeFetch = ((input: string, init: RequestInit = {}) => {
  const control = new Native()
  const given = init.signal as (EventTarget & { aborted?: boolean }) | null | undefined
  if (given?.aborted) control.abort()
  given?.addEventListener('abort', () => control.abort())
  return Bun.fetch(input, { ...init, signal: control.signal })
}) as unknown as typeof fetch

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function until(what: () => boolean, ms = 3000): Promise<void> {
  const end = Date.now() + ms
  while (!what()) {
    if (Date.now() > end) throw new Error('timed out waiting')
    await wait(10)
  }
}

describe('2.179.0 topics', () => {
  test('the host topics are in NEWS_FOR_METHOD, and each topic names the methods that hold it', () => {
    expect(NEWS_FOR_METHOD['projects.mine']).toBe(NEWS_PROJECTS)
    expect(NEWS_FOR_METHOD['inbox.read']).toBe(NEWS_INBOX)
    expect(NEWS_FOR_METHOD['notices.read']).toBe(NEWS_NOTICES)
    expect(NEWS_TOPICS).toContain(NEWS_REGISTRY)
    expect(NEWS_TOPICS).toContain(NEWS_ORCHESTRATION)
    expect(newsTopicMethods(NEWS_ORCHESTRATION)).toContain('spaces.runs')
    expect(newsTopicMethods(NEWS_REGISTRY)).toEqual([])
    expect(newsTopicMethods('facts')).toBeNull()
    expect(newsTopicMethods('kehikot.anything')).toBeNull()
    expect(newsTopicsOf(' inbox,,spaces,inbox ')).toEqual(['inbox', 'spaces'])
  })

  test('content.changed takes topic facts only with a session token', () => {
    const params = methodParams['content.changed']!
    expect(params.safeParse({}).success).toBe(true)
    expect(params.safeParse({ topic: 'facts', token: 'a'.repeat(24) }).success).toBe(true)
    expect(params.safeParse({ topic: 'facts' }).success).toBe(false)
    expect(params.safeParse({ token: 'a'.repeat(24) }).success).toBe(false)
  })

  test('sseMessages splits events and keeps a partial one', () => {
    const split = sseMessages(`: beat\n\n${newsEvent('hello', { boot: 'b', seq: 0, topics: {} })}event: moved\ndata: {"to`)
    expect(split.messages).toEqual([{ event: 'hello', data: '{"boot":"b","seq":0,"topics":{}}' }])
    expect(split.rest).toBe('event: moved\ndata: {"to')
    expect(split.heard).toBe(true)
  })
})

/** The stand-in host (`fixtures/news-host/serve.ts`), in its own process, driven over `/ctl/*`. */
async function standInHost(options: { kept?: number } = {}) {
  const child = Bun.spawn(['bun', new URL('./fixtures/news-host/serve.ts', import.meta.url).pathname, String(options.kept ?? 64)], { stdout: 'pipe', stderr: 'inherit' })
  const reader = child.stdout.getReader()
  let text = ''
  while (!/\n/.test(text)) {
    const { value, done } = await reader.read()
    if (done) throw new Error('the stand-in host did not start')
    text += new TextDecoder().decode(value)
  }
  reader.releaseLock()
  const origin = `http://127.0.0.1:${text.trim()}`
  const ctl = async (what: string, query: Record<string, string> = {}) => (await Bun.fetch(`${origin}/ctl/${what}?${new URLSearchParams(query)}`)).json()
  return {
    origin,
    move: (topic: string, how: { quietly?: boolean; skip?: boolean } = {}) =>
      ctl('move', { topic, ...(how.quietly ? { quietly: '1' } : {}), ...(how.skip ? { skip: '1' } : {}) }),
    drop: () => ctl('drop'),
    restart: () => ctl('restart'),
    old: () => ctl('old'),
    asked: async () => ((await ctl('asked')) as string[]).map((search) => new URLSearchParams(search)),
    stop: () => child.kill(),
  }
}

describe('2.179.0 followNews', () => {
  let follower: NewsFollower | null = null
  let host: Awaited<ReturnType<typeof standInHost>> | null = null
  afterEach(() => {
    follower?.stop()
    host?.stop()
    follower = null
    host = null
  })

  const follow = (h: Awaited<ReturnType<typeof standInHost>>, more: Partial<Parameters<typeof followNews>[0]> = {}) => {
    const moved: { topic: string; why: string }[] = []
    const lines: string[] = []
    follower = followNews({
      module: 'kehikot.test',
      project: '/tmp/project',
      topics: ['messages', 'spaces'],
      onMoved: (topic, about) => void moved.push({ topic, why: about.why }),
      env: { KEHIKOT_HOST: h.origin },
      /* Bun's own: the preload puts happy-dom's in the global, which cannot read a stream from Bun.serve. */
      fetch: nativeFetch,
      safetyMs: 0,
      backoff: { firstMs: 100, mostMs: 200 },
      log: (line) => void lines.push(line),
      ...more,
    })
    return { moved, lines }
  }

  test('a move is told once per burst, and only for a topic followed', async () => {
    host = await standInHost()
    const { moved } = follow(host)
    await until(() => follower!.state().mode === 'push')
    await host.move('messages')
    await host.move('messages')
    await host.move('inbox')
    await until(() => moved.length > 0)
    await wait(80)
    expect(moved).toEqual([{ topic: 'messages', why: 'moved' }])
  })

  test('a feed dropped mid-change comes back with since, and the host replays what it missed', async () => {
    host = await standInHost()
    const { moved } = follow(host)
    await until(() => follower!.state().mode === 'push')
    await host.drop()
    /* Moved while the feed was away. */
    await host.move('spaces')
    await until(() => moved.length > 0)
    expect(moved).toEqual([{ topic: 'spaces', why: 'moved' }])
    expect(follower!.state().replays).toBe(1)
    const back = (await host.asked()).at(-1)!
    expect(back.get('since')).toBe('0')
    expect(back.get('boot')).toBe('b1')
  })

  test('a gap longer than the host keeps reads every topic once', async () => {
    host = await standInHost({ kept: 1 })
    const { moved } = follow(host)
    await until(() => follower!.state().mode === 'push')
    await host.drop()
    await host.move('spaces')
    await host.move('messages')
    await until(() => moved.length >= 2)
    expect(moved.map((one) => one.why)).toEqual(['reconnect', 'reconnect'])
    expect(moved.map((one) => one.topic).sort()).toEqual(['messages', 'spaces'])
  })

  test('a host that started again reads every topic once', async () => {
    host = await standInHost()
    const { moved } = follow(host)
    await until(() => follower!.state().mode === 'push')
    await host.restart()
    await until(() => moved.length >= 2)
    expect(follower!.state().boot).toBe('b2')
    expect(moved.every((one) => one.why === 'reconnect')).toBe(true)
  })

  test('an event lost inside a feed is a gap: the feed opens again from the last seq and the change lands', async () => {
    host = await standInHost()
    const { moved } = follow(host)
    await until(() => follower!.state().mode === 'push')
    await host.move('messages', { skip: true })
    await host.move('spaces')
    await until(() => moved.some((one) => one.topic === 'messages'))
    expect(follower!.state().gaps).toBe(1)
    expect(moved.map((one) => one.topic).sort()).toEqual(['messages', 'spaces'])
  })

  test('the safety net reads every topic, and counts a move the push never told as a catch', async () => {
    host = await standInHost()
    const { moved, lines } = follow(host)
    await until(() => follower!.state().mode === 'push')
    await host.move('messages', { quietly: true })
    await follower!.safety()
    expect(follower!.state().caught).toBe(1)
    expect(lines.some((line) => line.startsWith('BUG:'))).toBe(true)
    expect(moved.filter((one) => one.why === 'safety').map((one) => one.topic).sort()).toEqual(['messages', 'spaces'])
    /* A second look finds nothing new. */
    await follower!.safety()
    expect(follower!.state().caught).toBe(1)
  })

  test('an older host (404) is read on the fallback clock', async () => {
    host = await standInHost()
    await host.old()
    let reads = 0
    follow(host, { fallback: { read: () => void reads++, everyMs: 20 } })
    await until(() => reads >= 2)
    expect(follower!.state().mode).toBe('fallback')
  })

  test('a silent feed is opened again', async () => {
    host = await standInHost()
    follow(host, { silentMs: 60 })
    await until(() => follower!.state().mode === 'push')
    await until(() => follower!.state().reconnects >= 1)
  })
})

describe('2.179.0 NewsReader safety net', () => {
  test('reads on its safety clock while visible, and once on being shown if it ran out while hidden', async () => {
    let reads = 0
    const reader = new NewsReader(() => void reads++, 5, 30)
    reader.saw('a', true)
    await until(() => reads >= 1)
    reader.saw('a', false)
    const hidden = reads
    await wait(80)
    expect(reads).toBe(hidden)
    reader.saw('a', true)
    expect(reads).toBe(hidden + 1)
    reader.stop()
  })

  test('safetyMs 0 reads only on news', async () => {
    let reads = 0
    const reader = new NewsReader(() => void reads++, 5, 0)
    reader.saw('a', true)
    await wait(40)
    expect(reads).toBe(0)
    reader.saw('b', true)
    await until(() => reads === 1)
    reader.stop()
  })
})

describe('2.179.0 check:polling v2 (report-only)', () => {
  test('a setInterval needs a reason on its line or the line above', () => {
    expect(pollingTimers('a.ts', 'setInterval(tick, 1000)')).toEqual([{ path: 'a.ts', line: 1, kind: 'interval', why: 'unsaid' }])
    expect(pollingTimers('a.ts', 'setInterval(tick, 1000) // kehikot-polling: allow lsof, the process table')).toEqual([])
    expect(pollingTimers('a.ts', '// kehikot-polling: allow git status\nsetInterval(tick, 1000)')).toEqual([])
  })

  test('a setTimeout that schedules its own function again is a repeating timer', () => {
    const rearm = 'function schedule(delay) {\n  timer = setTimeout(() => {\n    void tick().then(() => schedule(1000))\n  }, delay)\n}'
    expect(pollingTimers('a.ts', rearm)).toEqual([{ path: 'a.ts', line: 2, kind: 'rearm', why: 'unsaid' }])
    const through = 'const loop = () => {\n  setTimeout(again, 500)\n}\nfunction again() { loop() }'
    expect(pollingTimers('a.ts', through).map((one) => one.kind)).toEqual(['rearm'])
    expect(pollingTimers('a.ts', 'function later() {\n  setTimeout(() => done(), 50)\n}')).toEqual([])
  })

  test('refetchInterval is a timer, unless false', () => {
    expect(pollingTimers('a.tsx', 'useQuery({ refetchInterval: 5000 })').map((one) => one.kind)).toEqual(['refetch'])
    expect(pollingTimers('a.tsx', 'useQuery({ refetchInterval: false })')).toEqual([])
  })

  test('a method with a topic inside the timer is reported even with a reason', () => {
    const said = "setInterval(() => request('messages.mine'), 4000) // kehikot-polling: allow an older host"
    expect(pollingTimers('a.ts', said)).toEqual([
      { path: 'a.ts', line: 1, kind: 'interval', why: 'news', methods: ['messages.mine'], reason: 'an older host' },
    ])
  })

  test('a bundle behind a #! line, or one known by the bundler’s helpers, is read by neither rule', () => {
    const timer = 'setInterval(() => ask("messages.mine"), 1000)\n'
    expect(isBundle('#!/usr/bin/env bun\n// @bun\n' + timer)).toBe(true)
    expect(isBundle('#!/usr/bin/env bun\nfunction __accessProp(key) {}\n' + timer)).toBe(true)
    expect(isBundle('#!/usr/bin/env bun\n// node_modules/kehikot-module-protocol/dist/ready/run.js\n' + timer)).toBe(true)
    expect(isBundle('#!/usr/bin/env bun\nimport { x } from "./x"\n' + timer)).toBe(false)
    const check = checkPollingSources('m', [{ path: 'serve.ts', text: '#!/usr/bin/env bun\nvar __toESM = 1\n' + timer }])
    expect(check.failures).toEqual([])
    expect(check.timers).toEqual([])
  })

  test('a bundle is not read; the report never fails the check', () => {
    expect(pollingTimers('serve.js', '// @bun\nsetInterval(tick, 1)')).toEqual([])
    const check = checkPollingSources('m', [{ path: 'a.ts', text: 'setInterval(tick, 1000)' }])
    expect(check.failures).toEqual([])
    expect(check.timers).toHaveLength(1)
  })

  test('this package’s own followNews and NewsReader timers all give their reason', () => {
    const fs = require('node:fs') as typeof import('node:fs')
    for (const path of ['src/serve/news.ts', 'src/news.ts']) {
      expect(pollingTimers(path, fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))).toEqual([])
    }
  })
})
