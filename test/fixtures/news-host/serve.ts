/**
 * A stand-in host's `/host/news` (2.179.0), as a host keeps it: a revision per topic, a host-wide seq, and the last
 * moves kept for a feed that comes back with `since`. Run in its own process by `test/v2-179.test.ts`: the test
 * preload puts happy-dom's `Response` in the global, which `Bun.serve` cannot answer with.
 *
 * Controlled over `/ctl/*`: `move?topic=&quietly=1&skip=1`, `drop`, `restart`, `old`, `asked`. Prints its port.
 */
import { newsEvent, newsTopicsOf } from '../../../src/news.ts'

const kept = Number(process.argv[2] ?? 64)
let boot = 'b1'
let seq = 0
const revs = new Map<string, number>()
const log: { seq: number; topic: string; rev: string }[] = []
type Feed = { topics: string[]; last: number; write: (text: string) => void; close: () => void }
const feeds = new Set<Feed>()
const asked: string[] = []
let gone = false
const rev = (topic: string) => `${boot}.${revs.get(topic) ?? 0}`
const drop = () => {
  for (const feed of [...feeds]) feed.close()
  feeds.clear()
}

const server = Bun.serve({
  port: 0,
  hostname: '127.0.0.1',
  idleTimeout: 0,
  fetch(request) {
    const url = new URL(request.url)
    const q = url.searchParams
    if (url.pathname.startsWith('/ctl/')) {
      const what = url.pathname.slice(5)
      if (what === 'move') {
        const topic = q.get('topic')!
        revs.set(topic, (revs.get(topic) ?? 0) + 1)
        seq++
        log.push({ seq, topic, rev: rev(topic) })
        while (log.length > kept) log.shift()
        if (q.get('quietly') !== '1') {
          for (const feed of feeds) {
            if (!feed.topics.includes(topic)) continue
            if (q.get('skip') !== '1') feed.write(newsEvent('moved', { topic, rev: rev(topic), seq, after: feed.last }))
            feed.last = seq
          }
        }
      } else if (what === 'drop') drop()
      else if (what === 'restart') {
        drop()
        boot = `b${Number(boot.slice(1)) + 1}`
        seq = 0
        revs.clear()
        log.length = 0
      } else if (what === 'old') {
        gone = true
        drop()
      } else if (what === 'asked') return Response.json(asked)
      return Response.json({ ok: true })
    }
    if (url.pathname !== '/host/news' || gone) return new Response('no', { status: 404 })
    asked.push(url.search)
    const topics = newsTopicsOf(q.get('topics'))
    const hello = { boot, seq, topics: Object.fromEntries(topics.map((topic) => [topic, rev(topic)])) }
    if (q.get('once') === '1') return Response.json(hello)
    const since = q.get('since') === null ? NaN : Number(q.get('since'))
    const replay = q.get('boot') === boot && Number.isFinite(since) && (log.length === 0 ? since === seq : log[0]!.seq <= since + 1)
    const encoder = new TextEncoder()
    let feed: Feed
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        feed = {
          topics,
          last: replay ? since : seq,
          write: (text) => controller.enqueue(encoder.encode(text)),
          close: () => {
            try {
              controller.close()
            } catch {
              /* closed */
            }
          },
        }
        feed.write(newsEvent('hello', { ...hello, ...(Number.isFinite(since) ? { replayed: replay } : {}) }))
        if (replay) {
          for (const one of log) {
            if (one.seq <= since || !topics.includes(one.topic)) continue
            feed.write(newsEvent('moved', { topic: one.topic, rev: one.rev, seq: one.seq, after: feed.last }))
            feed.last = one.seq
          }
        }
        feeds.add(feed)
      },
      cancel() {
        feeds.delete(feed)
      },
    })
    return new Response(body, { headers: { 'content-type': 'text/event-stream' } })
  },
})
console.log(server.port)
