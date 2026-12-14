import { launchHeaders, launchSecret } from './secret.js'
import { mintServerPass } from './ask.js'
import { askedHosts } from './host-door.js'
import {
  NEWS_BEAT_MS,
  NEWS_COALESCE_MS,
  NEWS_GLOBAL_TOPICS,
  NEWS_PATH,
  NEWS_SAFETY_MS,
  newsHelloSchema,
  newsMovedSchema,
  type NewsHello,
} from '../news.js'

/**
 * 2.179.0. A module's SERVER follows the host's news (`/host/news`, docs/content.md#news): one stream from the module to
 * the host, by topic, the same news the host's page hears on `/host/watch`. The module re-reads a topic when it moved,
 * never on a clock of its own. Node-only, like the rest of `/serve`.
 *
 *     const news = followNews({
 *       module: ID, project, topics: ['messages', 'spaces'],
 *       onMoved: (topic) => dirty.add(topic),
 *       fallback: { read: () => readEverything(), everyMs: 60_000 },
 *     })
 *
 * What it promises, and how:
 *
 * - **Nothing lost silently.** Each `moved` carries the host's `seq` and the `after` it follows on this feed; an `after`
 *   that is not the last `seq` heard is a gap, and the feed is opened again with `since`. The host replays what it
 *   still keeps (`NEWS_KEPT`, memory only), or says it cannot (`replayed: false`) and every topic is read once.
 * - **A drop is noticed.** The host writes a beat every `NEWS_BEAT_MS`; nothing heard for twice that, or a closed stream,
 *   opens it again, 500 ms doubling to 30 s.
 * - **A new boot** (the host restarted) is a new `boot` in the hello: every topic is read once. No replay log survives
 *   a restart, on purpose.
 * - **Push is never the only way.** Every `safetyMs` (`NEWS_SAFETY_MS`, on by default) the revisions are asked once and
 *   every topic is read again. A revision that moved without its news reaching this feed is a CATCH: logged as a bug
 *   and counted (`state().caught`); a healthy run has none.
 * - **An older host** (one that answers `NEWS_PATH` with 404, or not with a stream) is read the old way:
 *   `fallback.read` every `fallback.everyMs`, the module's interval from before this existed.
 *
 * `onMoved` should be cheap — mark the topic dirty and read on next use — since a reconnect calls it once per topic.
 * Never throws.
 */

export interface FollowNewsOptions {
  /** This module's id: who follows. Its manifest's `declares.uses` is what each topic is held to. */
  module: string
  /** The topics to follow (`NEWS_TOPICS`). */
  topics: readonly string[]
  /** The project the news is about, as its absolute folder. Left out only when every topic is global (`NEWS_GLOBAL_TOPICS`). */
  project?: string
  /**
   * A topic moved: read it again. `why`: `moved` (the host said so), `reconnect` (the feed was away longer than the
   * host keeps, or the host restarted), `safety` (the slow safety-net read). `epic` when the host could tell which.
   */
  onMoved(topic: string, about: { why: 'moved' | 'reconnect' | 'safety'; epic?: string | null }): void | Promise<void>
  /** How to read on a host before `NEWS_SINCE`: `read` every `everyMs`. Without it, an older host means no news at all. */
  fallback?: { read(): void | Promise<void>; everyMs: number }
  /** The safety-net read's interval, in ms. Default `NEWS_SAFETY_MS`; `0` turns it off (tests only). */
  safetyMs?: number
  env?: Record<string, string | undefined>
  /** Injected by the tests. */
  fetch?: typeof fetch
  log?: (line: string) => void
  /** Injected by the tests: the reconnect waits, first and most. */
  backoff?: { firstMs: number; mostMs: number }
  /** Injected by the tests: how long a silent feed is believed. Default twice `NEWS_BEAT_MS`. */
  silentMs?: number
}

/** How a follower stands, for a module's own diagnostics and for tests. */
export interface NewsFollowState {
  /** `push`: a stream is open. `connecting`: opening one, or waiting to. `fallback`: the host is older; read on the clock. `stopped`. */
  mode: 'push' | 'connecting' | 'fallback' | 'stopped'
  boot: string | null
  /** The last `seq` heard. */
  seq: number | null
  /** Feeds opened after the first. */
  reconnects: number
  /** Gaps seen inside one feed (an `after` that was not the last `seq`). */
  gaps: number
  /** Reconnects the host replayed (`replayed: true`), rather than every topic being read again. */
  replays: number
  /** Revisions the safety net found moved with no news of it on this feed: each one is a bug. */
  caught: number
}

export interface NewsFollower {
  stop(): void
  state(): NewsFollowState
  /** Run the safety-net read now (tests, or a module that knows it slept). */
  safety(): Promise<void>
}

/** How long the safety net waits for news already on its way before it calls a move missed. */
const SETTLE_MS = 10 * NEWS_COALESCE_MS
const FIRST_MS = 500
const MOST_MS = 30_000

/** The feed's URL on one origin. Pure; exported for tests. */
export function newsUrl(origin: string, asked: { module: string; pass: string; topics: readonly string[]; project?: string; since?: { boot: string; seq: number } | null; once?: boolean }): string {
  const query = new URLSearchParams({ module: asked.module, pass: asked.pass, topics: asked.topics.join(',') })
  if (asked.project !== undefined) query.set('project', asked.project)
  if (asked.since) {
    query.set('boot', asked.since.boot)
    query.set('since', String(asked.since.seq))
  }
  if (asked.once) query.set('once', '1')
  return `${origin}${NEWS_PATH}?${query}`
}

/** Splits a stream of SSE text into its messages. Pure; exported for tests. */
export function sseMessages(buffer: string): { messages: { event: string; data: string }[]; rest: string; heard: boolean } {
  const messages: { event: string; data: string }[] = []
  const parts = buffer.split(/\r?\n\r?\n/)
  const rest = parts.pop() ?? ''
  for (const part of parts) {
    let event = 'message'
    const data: string[] = []
    for (const line of part.split(/\r?\n/)) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) data.push(line.slice(5).trimStart())
    }
    if (data.length) messages.push({ event, data: data.join('\n') })
  }
  return { messages, rest, heard: parts.length > 0 }
}

/** 2.179.0. Follow the host's news for `topics` from a module's server. See the essay above. */
export function followNews(options: FollowNewsOptions): NewsFollower {
  const { module, project, onMoved, fallback, log = () => {} } = options
  const topics = [...new Set(options.topics)]
  const env = options.env ?? process.env
  const fetching = options.fetch ?? fetch
  const safetyMs = options.safetyMs ?? NEWS_SAFETY_MS
  const firstMs = options.backoff?.firstMs ?? FIRST_MS
  const mostMs = options.backoff?.mostMs ?? MOST_MS
  const silentMs = options.silentMs ?? 2 * NEWS_BEAT_MS
  const aboutProject = topics.some((topic) => !NEWS_GLOBAL_TOPICS.includes(topic)) ? project : undefined

  const state: NewsFollowState = { mode: 'connecting', boot: null, seq: null, reconnects: 0, gaps: 0, replays: 0, caught: 0 }
  /** The revision of each topic as this feed last heard it. */
  const heard = new Map<string, string>()
  let opened = false
  let stopped = false
  let wait = firstMs
  let control: AbortController | null = null
  let again: ReturnType<typeof setTimeout> | null = null
  let quiet: ReturnType<typeof setTimeout> | null = null
  let safetyClock: ReturnType<typeof setInterval> | null = null
  let fallbackClock: ReturnType<typeof setInterval> | null = null
  /** Topics moved in this burst, with the epic when one epic alone moved. */
  const burst = new Map<string, string | null | undefined>()
  let burstTimer: ReturnType<typeof setTimeout> | null = null

  const tell = (topic: string, about: { why: 'moved' | 'reconnect' | 'safety'; epic?: string | null }) => {
    try {
      void Promise.resolve(onMoved(topic, about)).catch((error) => log(`reading ${topic} again failed — ${error instanceof Error ? error.message : String(error)}`))
    } catch (error) {
      log(`reading ${topic} again failed — ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const gathered = (topic: string, epic: string | null | undefined) => {
    if (burst.has(topic)) {
      if (burst.get(topic) !== epic) burst.set(topic, undefined)
    } else burst.set(topic, epic)
    if (burstTimer) return
    burstTimer = setTimeout(() => {
      burstTimer = null
      const told = [...burst]
      burst.clear()
      for (const [one, epicOf] of told) tell(one, { why: 'moved', ...(epicOf !== undefined ? { epic: epicOf } : {}) })
    }, NEWS_COALESCE_MS)
    ;(burstTimer as { unref?: () => void }).unref?.()
  }

  const everyTopic = (why: 'reconnect' | 'safety') => {
    for (const topic of topics) tell(topic, { why })
  }

  function hello(said: NewsHello): void {
    const sameBoot = state.boot === said.boot
    const first = !opened
    opened = true
    state.boot = said.boot
    state.mode = 'push'
    if (first) {
      for (const [topic, rev] of Object.entries(said.topics)) heard.set(topic, rev)
      state.seq = said.seq
      return
    }
    state.reconnects++
    if (sameBoot && said.replayed) {
      /* What was missed follows as `moved`, after the seq this feed last heard. */
      state.replays++
      return
    }
    log(sameBoot ? 'the news feed was away longer than the host keeps; reading every topic again' : 'the host started again; reading every topic again')
    for (const [topic, rev] of Object.entries(said.topics)) heard.set(topic, rev)
    state.seq = said.seq
    everyTopic('reconnect')
  }

  /** Answers false when the feed has to be opened again (a gap). */
  function moved(raw: unknown): boolean {
    const said = newsMovedSchema.safeParse(raw)
    if (!said.success) return true
    const { topic, rev, epic, seq, after } = said.data
    if (state.seq !== null && after !== state.seq) {
      state.gaps++
      log(`the news feed skipped from ${state.seq} to ${after}; opening it again from ${state.seq}`)
      return false
    }
    state.seq = seq
    if (!topics.includes(topic) || heard.get(topic) === rev) return true
    heard.set(topic, rev)
    gathered(topic, epic)
    return true
  }

  function listenQuiet(): void {
    if (quiet) clearTimeout(quiet)
    quiet = setTimeout(() => {
      quiet = null
      log(`the news feed said nothing for ${Math.round(silentMs / 1000)} s; opening it again`)
      control?.abort()
    }, silentMs)
    ;(quiet as { unref?: () => void }).unref?.()
  }

  function startFallback(why: string): void {
    state.mode = 'fallback'
    if (!fallback) {
      log(`${why}; this module has no fallback read, so it hears no news from it`)
      return
    }
    log(`${why}; reading every ${Math.round(fallback.everyMs / 1000)} s instead`)
    if (fallbackClock) return
    fallbackClock = setInterval(() => void Promise.resolve(fallback.read()).catch(() => undefined), fallback.everyMs) // kehikot-polling: allow fallback for hosts before 2.179.0, which have no /host/news
    ;(fallbackClock as { unref?: () => void }).unref?.()
  }

  function retry(): void {
    if (stopped) return
    state.mode = 'connecting'
    again = setTimeout(connect, wait) // kehikot-polling: allow reconnect backoff to the host's news feed
    ;(again as { unref?: () => void }).unref?.()
    wait = Math.min(wait * 2, mostMs)
  }

  async function connect(): Promise<void> {
    again = null
    if (stopped) return
    const origins = askedHosts(env)
    let older = origins.length > 0
    for (const origin of origins) {
      control = new AbortController()
      const since = opened && state.boot !== null && state.seq !== null ? { boot: state.boot, seq: state.seq } : null
      let response: Response
      try {
        response = await fetching(newsUrl(origin, { module, pass: mintServerPass(), topics, project: aboutProject, since }), {
          headers: { accept: 'text/event-stream', ...launchHeaders(launchSecret(env)) },
          signal: control.signal,
        })
      } catch {
        older = false
        continue
      }
      if (response.status === 404 || (response.ok && !(response.headers.get('content-type') ?? '').includes('text/event-stream'))) {
        await response.body?.cancel().catch(() => undefined)
        continue
      }
      older = false
      if (!response.ok || !response.body) {
        const text = await response.text().catch(() => '')
        log(`the host would not open the news feed (${response.status}): ${text.slice(0, 200)}`)
        continue
      }
      await read(response.body)
      if (stopped) return
      break
    }
    if (stopped) return
    if (older && !opened) return startFallback('the host is older than its news feed')
    retry()
  }

  async function read(body: ReadableStream<Uint8Array>): Promise<void> {
    const reader = body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    listenQuiet()
    try {
      for (;;) {
        const { value, done } = await reader.read()
        if (done) return
        buffer += decoder.decode(value, { stream: true })
        const split = sseMessages(buffer)
        buffer = split.rest
        if (split.heard) listenQuiet()
        for (const message of split.messages) {
          let data: unknown
          try {
            data = JSON.parse(message.data)
          } catch {
            continue
          }
          if (message.event === 'hello') {
            const said = newsHelloSchema.safeParse(data)
            if (!said.success) continue
            wait = firstMs
            hello(said.data)
          } else if (message.event === 'moved' && !moved(data)) {
            control?.abort()
            return
          }
        }
      }
    } catch {
      /* Aborted (silence, a gap, stop) or dropped: `connect` opens it again. */
    } finally {
      if (quiet) clearTimeout(quiet)
      quiet = null
      reader.releaseLock()
    }
  }

  async function safety(): Promise<void> {
    if (stopped) return
    /* Ask the revisions once, and count a topic that moved with no news of it here: push missed it. */
    if (state.mode === 'push') {
      for (const origin of askedHosts(env)) {
        try {
          const response = await fetching(newsUrl(origin, { module, pass: mintServerPass(), topics, project: aboutProject, once: true }), {
            headers: launchHeaders(launchSecret(env)),
          })
          if (!response.ok) continue
          const said = newsHelloSchema.safeParse(await response.json())
          if (!said.success) continue
          /* News of a move just made may still be on its way (gathered over NEWS_COALESCE_MS): give it time to land. */
          await new Promise((resolve) => setTimeout(resolve, SETTLE_MS))
          if (said.data.boot === state.boot && !stopped) {
            for (const [topic, rev] of Object.entries(said.data.topics)) {
              const was = heard.get(topic)
              if (was === undefined || was === rev || burst.has(topic)) continue
              state.caught++
              log(`BUG: the safety net found ${topic} at ${rev}, but its news never reached this feed (last heard ${was})`)
              heard.set(topic, rev)
            }
          }
          break
        } catch {
          /* Not this origin. */
        }
      }
    }
    everyTopic('safety')
  }

  void connect()
  if (safetyMs > 0) {
    safetyClock = setInterval(() => void safety(), safetyMs) // kehikot-polling: allow safety net — push is never the only way news arrives
    ;(safetyClock as { unref?: () => void }).unref?.()
  }

  return {
    stop() {
      stopped = true
      state.mode = 'stopped'
      control?.abort()
      for (const timer of [again, quiet, burstTimer]) if (timer) clearTimeout(timer)
      for (const clock of [safetyClock, fallbackClock]) if (clock) clearInterval(clock)
      again = quiet = burstTimer = null
      safetyClock = fallbackClock = null
    },
    state: () => ({ ...state }),
    safety,
  }
}
