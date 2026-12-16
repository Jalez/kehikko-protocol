import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

import { manifestSchema, type Manifest } from '../src/index.js'
import {
  MAX_TOOLS_WATCHES,
  TOOLS_LIST_CHANGED,
  TOOLS_WATCH_EVENT,
  TOOLS_WATCH_HEADER,
  doorsFetch,
  doorsHandler,
  toolsChanged,
  type Answer,
} from '../src/serve/index.js'

/**
 * 2.186.0: the host's watch of a door's tools. A host that serves agents' listening streams itself holds one watch
 * per module process, and is told every `toolsChanged()` call, so a module whose tools change while it runs is
 * still heard by every agent.
 */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')

const MANIFEST: Manifest = manifestSchema.parse({
  kind: 'kehikot.module',
  protocol: 2,
  id: 'kehikot.example',
  name: 'Example',
  version: '1.0.0',
  entry: '/app',
  modes: [{ id: 'main', label: 'Main' }],
  partless: 'An example with nothing in it that belongs to a part.',
  mcp: { url: '/mcp', transport: 'http' },
})
const tools = [{ name: 'one', description: 'The first.', inputSchema: { type: 'object' } }]
let asked = 0
const answer: Answer = (method, path, _query, body) => {
  if (path !== '/mcp') return null
  if (method !== 'POST') return { status: 405, body: { ok: false } }
  if (body?.method === 'tools/list') {
    asked++
    return { status: 200, body: { jsonrpc: '2.0', id: body.id, result: { tools } } }
  }
  return { status: 404, body: null }
}
const SECRET = 'a-launch-secret-for-the-test'
const through = doorsFetch({ manifest: MANIFEST, answer, page: { title: 'Example' }, secret: SECRET })
const listen = (headers: Record<string, string>) => through(new Request('http://127.0.0.1:9000/mcp', { headers: { accept: 'text/event-stream', ...headers } }))
const WATCH = { [TOOLS_WATCH_HEADER]: '1', authorization: `Bearer ${SECRET}` }

/** What a stream says until `wanted`, or two seconds; the stream is closed after. */
async function readUntil(response: Response, wanted: (text: string) => boolean, act?: () => void): Promise<string> {
  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let acted = false
  const deadline = Date.now() + 2000
  while (!wanted(text) && Date.now() < deadline) {
    const next = await Promise.race([reader.read(), new Promise<null>((done) => setTimeout(() => done(null), 50))])
    if (next && !next.done) text += decoder.decode(next.value)
    if (!acted && act) {
      acted = true
      act()
    }
  }
  await reader.cancel()
  return text
}

const told = (text: string) => text.split(`event: ${TOOLS_WATCH_EVENT}\n`).length - 1

describe('the host’s watch of a door’s tools', () => {
  test('the changelog and the docs say it', () => {
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.186.0')
    expect(readFileSync(join(REPO, 'docs/module-plumbing.md'), 'utf8')).toContain('The host’s watch (2.186.0)')
  })

  test('opens saying nothing, and asks the module for nothing', async () => {
    const before = asked
    const response = (await listen(WATCH))!
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/event-stream')
    const text = await readUntil(response, (said) => said.includes('watch\n\n'))
    expect(text).toContain('retry: 1000')
    expect(told(text)).toBe(0)
    expect(text).not.toContain(TOOLS_LIST_CHANGED)
    expect(asked).toBe(before)
  })

  test('is told every toolsChanged() call, even when no mark moved; an agent’s stream on the same tools is told nothing', async () => {
    const watch = (await listen(WATCH))!
    const agent = (await listen({ authorization: `Bearer ${SECRET}` }))!
    const [watched, heard] = await Promise.all([
      readUntil(watch, (said) => told(said) >= 2, () => {
        toolsChanged()
        toolsChanged()
      }),
      readUntil(agent, () => false),
    ])
    expect(told(watched)).toBe(2)
    expect(watched).toContain(`event: ${TOOLS_WATCH_EVENT}\ndata: {}\n\n`)
    expect(heard).not.toContain(TOOLS_LIST_CHANGED)
  })

  test('carries the launch secret, as every MCP call does', async () => {
    const response = (await listen({ [TOOLS_WATCH_HEADER]: '1' }))!
    expect(response.status).toBe(401)
  })

  test('a header that is not `1` is an agent’s stream, as before', async () => {
    const text = await readUntil((await listen({ [TOOLS_WATCH_HEADER]: 'yes', authorization: `Bearer ${SECRET}` }))!, (said) => said.includes('data:'))
    expect(text).toMatch(/id: [0-9a-f]{8}\./)
  })

  test(`past ${MAX_TOOLS_WATCHES} open, a watch is answered 405; one closed makes room`, async () => {
    const open: Response[] = []
    for (let i = 0; i < MAX_TOOLS_WATCHES; i++) {
      const one = (await listen(WATCH))!
      expect(one.status).toBe(200)
      open.push(one)
    }
    expect((await listen(WATCH))!.status).toBe(405)
    await open.pop()!.body!.cancel()
    await new Promise((done) => setTimeout(done, 20))
    const again = (await listen(WATCH))!
    expect(again.status).toBe(200)
    open.push(again)
    for (const one of open) await one.body!.cancel()
  })

  test('the node form serves the same watch', async () => {
    const handler = doorsHandler({ manifest: MANIFEST, answer, page: { title: 'Example' }, secret: SECRET })
    const written: string[] = []
    const closers: (() => void)[] = []
    await new Promise<void>((done) => {
      handler(
        {
          url: '/mcp',
          method: 'GET',
          headers: { accept: 'text/event-stream', [TOOLS_WATCH_HEADER]: '1', authorization: `Bearer ${SECRET}` },
          on: (event: string, listener: () => void) => {
            if (event === 'close') closers.push(listener)
          },
        } as never,
        {
          statusCode: 0,
          setHeader: () => {},
          flushHeaders: () => {},
          write: (chunk: string) => {
            written.push(chunk)
            /* The first frame is written before the watch is kept: told after. */
            if (written.length === 1) setTimeout(toolsChanged, 10)
            else done()
          },
          end: () => done(),
        } as never,
        () => done(),
      )
    })
    expect(told(written.join(''))).toBe(1)
    for (const close of closers) close()
  })
})
