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
    expect(leaseLineFor(line, { command: 'sh /run/try.sh', label: 'Try #9', ports: 3, person: true, personFlag: '--person', quote })).toBe(
      "'/q/kehikot-queue' lease dev --label 'Try #9' --ports 3 --person -- sh -c 'sh /run/try.sh'",
    )
    expect(leaseLineFor(line, { command: 'x', label: 'y', ports: 3, person: false, personFlag: '--person', quote })).toContain('--ports 3  --')
  })

  test('ports are 1 to the most; a line without the places leases one', () => {
    expect(leaseLineFor(line, { command: 'x', label: 'y', ports: 99, quote })).toContain(`--ports ${LEASE_PORTS_MOST}`)
    expect(leaseLineFor(line, { command: 'x', label: 'y', ports: 0, quote })).toContain('--ports 1')
    expect(leaseLineFor("q lease dev -- sh -c {command}", { command: 'x', label: 'y', ports: 3, person: true, personFlag: '--person', quote })).toBe("q lease dev -- sh -c 'x'")
  })
})
