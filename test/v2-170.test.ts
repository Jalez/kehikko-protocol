import { describe, expect, test } from 'bun:test'

import { LEASE_PORTS_MOST, leaseLineFor, workQueueSchema } from '../src/index.js'

/** 2.170.0: one lease holds several ports, and a person's own press is marked as theirs (Jalez/kehikko#779). */
const quote = (word: string) => `'${word}'`
const line = "'/q/kehikot-queue' lease dev --label {label} --ports {ports} {person} -- sh -c {command}"

describe('2.170.0 lease ports and the person’s press', () => {
  test('a queue says its person flag beside a line that has the place for it', () => {
    const queue = workQueueSchema.parse({ name: 'Queue', run: { test: 'q run -- {command}' }, lease: line, personFlag: '--person' })
    expect(queue.personFlag).toBe('--person')
    expect(workQueueSchema.safeParse({ name: 'Queue', run: { test: 'q run -- {command}' }, lease: line, personFlag: 'rm -rf /' }).success).toBe(false)
  })

  test('leaseLineFor fills ports, the person’s flag only on their press, the label and the command', () => {
    expect(leaseLineFor(line, { command: 'sh /run/try.sh', label: 'Try #9', ports: 3, personPass: 'P'.repeat(32), personFlag: '--person', quote })).toBe(
      `'/q/kehikot-queue' lease dev --label 'Try #9' --ports 3 --person '${'P'.repeat(32)}' -- sh -c 'sh /run/try.sh'`,
    )
    expect(leaseLineFor(line, { command: 'x', label: 'y', ports: 3, personPass: null, personFlag: '--person', quote })).toContain('--ports 3  --')
  })

  test('ports are 1 to the most; a line without the places leases one', () => {
    expect(leaseLineFor(line, { command: 'x', label: 'y', ports: 99, quote })).toContain(`--ports ${LEASE_PORTS_MOST}`)
    expect(leaseLineFor(line, { command: 'x', label: 'y', ports: 0, quote })).toContain('--ports 1')
    expect(leaseLineFor("q lease dev -- sh -c {command}", { command: 'x', label: 'y', ports: 3, personPass: 'P'.repeat(32), personFlag: '--person', quote })).toBe("q lease dev -- sh -c 'x'")
  })
})

describe('2.170.0 a person’s press, proven by the host', () => {
  test('a press may carry the host’s pass; a malformed one is refused', async () => {
    const { pressSchema } = await import('../src/index.js')
    const press = { type: 'kehikot.press', protocol: 2, id: 'p1', item: 'try' }
    expect(pressSchema.parse({ ...press, pass: 'A'.repeat(32) }).pass).toBe('A'.repeat(32))
    expect(pressSchema.safeParse({ ...press, pass: 'short' }).success).toBe(false)
  })

  test('vouchPressPass asks the host and believes only what it says; a malformed pass is never asked', async () => {
    const { vouchPressPass } = await import('../src/serve/index.js')
    const asked: string[] = []
    const fetcher = (async (url: string) => {
      asked.push(url)
      return new Response(JSON.stringify(url.includes('good') ? { person: true, module: 'kehikot.try', item: 'try' } : { person: false }))
    }) as unknown as typeof fetch
    const env = { KEHIKOT_ORIGINS: 'http://127.0.0.1:4181' }
    expect(await vouchPressPass(`good${'a'.repeat(28)}`, { env, fetch: fetcher })).toEqual({ person: true, module: 'kehikot.try', item: 'try' })
    expect(await vouchPressPass('B'.repeat(32), { env, fetch: fetcher })).toEqual({ person: false })
    expect(await vouchPressPass('not a pass', { env, fetch: fetcher })).toEqual({ person: false })
    expect(asked.every((url) => url.startsWith('http://127.0.0.1:4181/host/press-pass?pass='))).toBe(true)
    expect(asked.length).toBe(2)
  })
})
