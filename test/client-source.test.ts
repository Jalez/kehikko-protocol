import { describe, expect, test } from 'bun:test'

import { StreamSource, type StreamMessage } from '../src/client/source.js'

/* 2.153.0: the stream `follow` reads with, over `fetch`, so it can carry the page's ticket. It keeps
   `EventSource`'s rules (WHATWG HTML, "Server-sent events"); these pin the ones a page relies on. */

type Call = { url: string; headers: Record<string, string>; signal: AbortSignal }

/** A server whose answers are queued: each a list of chunks, or a status, or a failure. */
function server(answers: (string[] | { status: number; type?: string } | 'fail')[]) {
  const calls: Call[] = []
  const fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, signal: init.signal! })
    const answer = answers.shift() ?? 'fail'
    if (answer === 'fail') throw new TypeError('Failed to fetch')
    if (!Array.isArray(answer)) return new Response('no', { status: answer.status, headers: { 'content-type': answer.type ?? 'text/plain' } })
    const chunks = [...answer]
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        const next = chunks.shift()
        if (next === undefined) controller.close()
        else controller.enqueue(new TextEncoder().encode(next))
      },
    })
    return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream; charset=utf-8' } })
  }) as unknown as typeof globalThis.fetch
  return { fetch, calls }
}

const settle = (ms = 15) => new Promise((resolve) => setTimeout(resolve, ms))

describe('StreamSource', () => {
  test('opens, sends the headers it is given, and hands over unnamed and named events', async () => {
    const { fetch, calls } = server([['data: {"a":1}\n\n', 'event: line\ndata: one\ndata: two\n\n', ': a comment\n\n']])
    const opened: string[] = []
    const plain: StreamMessage[] = []
    const lines: StreamMessage[] = []
    const source = new StreamSource('/api/events', { fetch, headers: () => ({ 'x-module-ticket': 't' }), retryMs: 60_000 })
    source.onopen = () => opened.push('open')
    source.onmessage = (message) => plain.push(message)
    source.addEventListener('line', (message) => lines.push(message))
    await settle()
    source.close()
    expect(calls[0]?.headers).toEqual({ accept: 'text/event-stream', 'x-module-ticket': 't' })
    expect(opened).toEqual(['open'])
    expect(plain.map((message) => message.data)).toEqual(['{"a":1}'])
    expect(lines).toEqual([{ type: 'line', data: 'one\ntwo', lastEventId: '' }])
    expect(source.readyState).toBe(StreamSource.CLOSED)
  })

  test('a line split anywhere across chunks, `\\r\\n` included, is one line', async () => {
    const { fetch } = server([['da', 'ta: {"x"', ':1}\r', '\n\r\n', 'data: 2\r\rdata: 3\n\n']])
    const heard: string[] = []
    const source = new StreamSource('/e', { fetch, retryMs: 60_000 })
    source.onmessage = (message) => heard.push(message.data)
    await settle()
    source.close()
    expect(heard).toEqual(['{"x":1}', '2', '3'])
  })

  test('a stream that ends reconnects by itself, still CONNECTING, with Last-Event-ID and the server’s retry', async () => {
    const { fetch, calls } = server([['retry: 5\nid: 41\ndata: a\n\n', 'id: 42\ndata: b\n\n'], ['data: c\n\n']])
    const heard: string[] = []
    const states: number[] = []
    const source = new StreamSource('/e', { fetch, retryMs: 60_000 })
    source.onmessage = (message) => heard.push(`${message.data}@${message.lastEventId}`)
    source.onerror = () => states.push(source.readyState)
    await settle(40)
    source.close()
    expect(heard).toEqual(['a@41', 'b@42', 'c@42'])
    expect(states[0]).toBe(StreamSource.CONNECTING)
    expect(calls[0]?.headers['last-event-id']).toBeUndefined()
    expect(calls[1]?.headers['last-event-id']).toBe('42')
  })

  test('a request that fails is tried again; the headers are asked afresh', async () => {
    let n = 0
    const { fetch, calls } = server(['fail', ['data: ok\n\n']])
    const heard: string[] = []
    const source = new StreamSource('/e', { fetch, retryMs: 5, headers: () => ({ 'x-module-ticket': `t${++n}` }) })
    source.onmessage = (message) => heard.push(message.data)
    await settle(40)
    source.close()
    expect(heard).toEqual(['ok'])
    expect(calls.map((call) => call.headers['x-module-ticket']).slice(0, 2)).toEqual(['t1', 't2'])
  })

  test('an answer that is not a stream fails it for good: CLOSED, error, nothing asked again', async () => {
    for (const answer of [{ status: 401, type: 'application/json' }, { status: 200, type: 'text/html' }, { status: 204 }]) {
      const { fetch, calls } = server([answer])
      const states: number[] = []
      const source = new StreamSource('/e', { fetch, retryMs: 1 })
      source.onerror = () => states.push(source.readyState)
      await settle()
      expect(states).toEqual([StreamSource.CLOSED])
      expect(calls).toHaveLength(1)
    }
  })

  test('close() aborts the request, and nothing is heard or asked after it', async () => {
    const { fetch, calls } = server([['data: a\n\n']])
    const heard: string[] = []
    const source = new StreamSource('/e', { fetch, retryMs: 1 })
    source.onmessage = (message) => heard.push(message.data)
    source.close()
    await settle()
    expect(calls[0]?.signal.aborted).toBe(true)
    expect(heard).toEqual([])
    expect(calls).toHaveLength(1)
  })

  test('an id with a NUL is ignored, and an event with no data is not dispatched', async () => {
    const { fetch } = server([['id: 7\ndata: a\n\nid: x\0y\nevent: line\n\ndata: b\n\n']])
    const heard: string[] = []
    const source = new StreamSource('/e', { fetch, retryMs: 60_000 })
    source.onmessage = (message) => heard.push(`${message.data}@${message.lastEventId}`)
    await settle()
    source.close()
    expect(heard).toEqual(['a@7', 'b@7'])
  })
})
