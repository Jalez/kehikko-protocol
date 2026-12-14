import { describe, expect, test } from 'bun:test'

import { BIND_TRIES, bindRetrying, portInUse } from '../src/ready/bind.ts'

/* A serve that fails as Bun does on the ports another Worker took between the probe and the bind. */
const taken = (ports: number[]) => (port: number) => {
  if (ports.includes(port)) throw new Error(`Failed to start server. Is port ${port} in use?`)
  return { port }
}

describe('2.181.1 a module that loses its port between the probe and the bind', () => {
  test('binds the next free port instead of ending, and says so', async () => {
    const said: string[] = []
    const asked: number[] = []
    const bound = await bindRetrying('kehikot.history', 20953, taken([20953]), {
      next: async (lost) => (asked.push(lost), lost + 1),
      say: (line) => said.push(line),
    })
    expect(bound).toEqual({ server: { port: 20954 }, port: 20954 })
    expect(asked).toEqual([20953])
    expect(said).toEqual(['kehikot.history: port 20953 was taken between finding it free and binding it; binding 20954 instead.'])
  })

  test('the first port bound is used as claimed, with nothing said', async () => {
    const said: string[] = []
    expect(await bindRetrying('kehikot.map', 21000, taken([]), { say: (line) => said.push(line) })).toEqual({ server: { port: 21000 }, port: 21000 })
    expect(said).toEqual([])
  })

  test('every port it lost is passed on, so the next one is new', async () => {
    const seen: number[][] = []
    const bound = await bindRetrying('kehikot.notes', 20000, taken([20000, 20001, 20002]), {
      next: async (lost, tried) => (seen.push([...tried]), lost + 1),
      say: () => {},
    })
    expect(bound.port).toBe(20003)
    expect(seen).toEqual([[20000], [20000, 20001], [20000, 20001, 20002]])
  })

  test(`at most ${BIND_TRIES} tries, then the error as it was`, async () => {
    const all = Array.from({ length: 50 }, (_, i) => 20000 + i)
    await expect(bindRetrying('kehikot.x', 20000, taken(all), { next: async (lost) => lost + 1, say: () => {} })).rejects.toThrow('Is port 20004 in use?')
  })

  test('no free port left: the error as it was', async () => {
    await expect(bindRetrying('kehikot.x', 20000, taken([20000]), { next: async () => null, say: () => {} })).rejects.toThrow('Is port 20000 in use?')
  })

  test('any other error is not retried', async () => {
    let calls = 0
    const serve = () => { calls += 1; throw new Error('permission denied') }
    await expect(bindRetrying('kehikot.x', 20000, serve, { next: async () => 1, say: () => {} })).rejects.toThrow('permission denied')
    expect(calls).toBe(1)
  })

  test('in use, by Bun’s words or a node-style code', () => {
    expect(portInUse(new Error('Failed to start server. Is port 20953 in use?'))).toBe(true)
    expect(portInUse(Object.assign(new Error('listen'), { code: 'EADDRINUSE' }))).toBe(true)
    expect(portInUse(new Error('EACCES'))).toBe(false)
    expect(portInUse(null)).toBe(false)
  })

  /* Bun throws on a port held in the same process, as a sibling Worker holds it. Nothing is fetched: the test
     preload's DOM replaces the global Response, which Bun.serve then refuses. */
  test('a real Bun server on a port that is held binds the next one', async () => {
    const holder = Bun.serve({ hostname: '127.0.0.1', port: 0, fetch: () => new Response('held') })
    const held = holder.port!
    try {
      const { server, port } = await bindRetrying('kehikot.x', held, (at) => Bun.serve({ hostname: '127.0.0.1', port: at, fetch: () => new Response('mine') }), {
        next: async () => 0,
        say: () => {},
      })
      expect(port).toBe(0)
      expect(server.port).not.toBe(held)
      server.stop(true)
    } finally {
      holder.stop(true)
    }
  })
})
