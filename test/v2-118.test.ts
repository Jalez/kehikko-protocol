import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import {
  ANSWERS_METHODS,
  ANSWERS_MORE_METHODS,
  LIMITS,
  MESSAGE,
  METHOD_NAMES,
  PROTOCOL,
  answersMoreSchema,
  helloSchema,
  hostMessageSchema,
  pageWindowOffered,
  readAnswers,
  splitAnswers,
} from '../src/index.js'
import { connect, type MessageSource } from '../src/client/index.js'
import { hostStore } from '../src/client/host-store.js'

/**
 * 2.118.0: a greeting says more than 64 methods, and every module already released still takes it. Held to the
 * released packages themselves, from their tags, as their modules bundle them (`dist`). Where a tag is not in
 * the clone those checks are skipped, loudly; in CI, which fetches them, that is a failure.
 */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')
const RELEASED = ['2.104.0', '2.115.0', '2.117.0'] as const
const HELLO = { type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's', context: { project: 'p', projectPath: null, epic: null, theme: 'light' }, state: null }
const LATER = Array.from({ length: 40 }, (_, i) => `later.method${i}`)
/** What a host that answers everything, and 40 methods newer than this package, says. */
const NEW_HOST = splitAnswers([...METHOD_NAMES, ...LATER])
/** Whatever else a later version, or a fault, may put in the field. */
const ODD: unknown[] = [undefined, null, 5, 'page.window', true, {}, { length: 3 }, [], [[]], [null, 5, {}, ''], ['x'.repeat(LIMITS.METHOD + 1)], Array(5000).fill('later.method'), LATER]

/** A page's window, with a host on the other side of it. */
function frame() {
  const listeners = new Set<(ev: MessageEvent) => void>()
  const said: { type: string }[] = []
  const source: MessageSource = { parent: {} as Window, addEventListener: (_type, fn) => void listeners.add(fn), removeEventListener: (_type, fn) => void listeners.delete(fn) }
  const from = { postMessage: (message: unknown) => void said.push(message as { type: string }) }
  return { source, said, deliver: (data: unknown) => listeners.forEach((fn) => fn({ data, origin: 'null', source: from } as unknown as MessageEvent)) }
}

describe('the version', () => {
  test('is 2.118.0, and PROTOCOL is still 2', () => {
    expect(PROTOCOL).toBe(2)
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.118.0')
  })
})

describe('which list a method is in', () => {
  test('`answers` is frozen: the 64 methods of 2.117.0, by the print of their names', () => {
    expect(ANSWERS_METHODS).toHaveLength(64)
    expect(createHash('sha256').update(ANSWERS_METHODS.join('\n')).digest('hex')).toBe('8e0a7b78441579298a409d730a8f295c29261c32a47a44e1b73bde496a9deca6')
  })
  test('the most it holds is never raised', () => {
    expect(LIMITS.ANSWERS).toBe(64)
  })
  test('a new method goes at the end of METHODS and into ANSWERS_MORE_METHODS', () => {
    expect(METHOD_NAMES as readonly string[]).toEqual([...ANSWERS_METHODS, ...ANSWERS_MORE_METHODS])
  })
  test('and there is room for them all', () => {
    expect(ANSWERS_MORE_METHODS.length).toBeLessThanOrEqual(LIMITS.ANSWERS_MORE)
  })
})

describe('what a host says', () => {
  test('every method it answers, in one field or the other, in none twice', () => {
    expect(NEW_HOST.answers).toEqual([...ANSWERS_METHODS])
    expect(NEW_HOST.answersMore).toEqual([...ANSWERS_MORE_METHODS, ...LATER])
    expect(splitAnswers(['parts.set', 'later.x', 'parts.set', 'later.x'])).toEqual({ answers: ['parts.set'], answersMore: ['later.x'] })
  })
  test('a newer method is never in `answers`, however few are granted', () => {
    expect(splitAnswers(['later.x'])).toEqual({ answers: [], answersMore: ['later.x'] })
  })
  test('nothing newer: no field, so the greeting is what it was', () => {
    for (const some of [[], ['parts.set'], ANSWERS_METHODS]) expect(Object.keys(splitAnswers(some))).toEqual(['answers'])
  })
  test('never what a module refuses, whatever a host is handed', () => {
    const said = splitAnswers([...METHOD_NAMES, '', 'x'.repeat(LIMITS.METHOD + 1), 5 as never, 'constructor', '__proto__', ...Array.from({ length: 1000 }, (_, i) => `later.${i}`)])
    expect(said.answers).toHaveLength(64)
    expect(said.answersMore).toHaveLength(LIMITS.ANSWERS_MORE)
    expect(said.answersMore!.slice(0, 2 + ANSWERS_MORE_METHODS.length)).toEqual([...ANSWERS_MORE_METHODS, 'constructor', '__proto__'])
    expect(helloSchema.safeParse({ ...HELLO, ...said }).success).toBe(true)
  })
})

describe('what a module reads', () => {
  test('`answersMore` never costs the greeting, and keeps the names in it', () => {
    for (const answersMore of ODD) {
      const read = helloSchema.safeParse({ ...HELLO, answers: ['parts.set'], answersMore })
      expect(read.success).toBe(true)
      expect(read.data!.answers).toEqual(['parts.set'])
      const kept = read.data!.answersMore
      if (!Array.isArray(answersMore)) expect(kept).toBeUndefined()
      else expect(kept!.every((name) => typeof name === 'string' && name.length > 0 && name.length <= LIMITS.METHOD)).toBe(true)
      expect((kept ?? []).length).toBeLessThanOrEqual(LIMITS.ANSWERS_MORE)
    }
    expect(answersMoreSchema.parse(['a.b', null, 'c.d'])).toEqual(['a.b', 'c.d'])
    expect('answersMore' in helloSchema.parse(HELLO)).toBe(false)
  })
  test('`answers` itself is as strict as it was', () => {
    expect(helloSchema.safeParse({ ...HELLO, answers: Array(LIMITS.ANSWERS + 1).fill('a') }).success).toBe(false)
  })
  test('both as one list, and unknown stays unknown', () => {
    expect(readAnswers({ answers: ['a', 'b'], answersMore: ['c', 'a'] })).toEqual(['a', 'b', 'c'])
    expect(readAnswers({ answers: [] })).toEqual([])
    expect(readAnswers({ answers: [], answersMore: ['c'] })).toEqual(['c'])
    expect(readAnswers({})).toBeNull()
    expect(readAnswers({ answersMore: ['c'] })).toBeNull()
    expect(readAnswers(helloSchema.parse({ ...HELLO, ...NEW_HOST }))).toEqual([...METHOD_NAMES, ...LATER])
  })
  test('`connect` and the store say it as `answers`, so what asks it needs no change', () => {
    const page = frame()
    let answers: readonly string[] | null = null
    connect('kehikot.x', { onHello: (_context, _state, host) => void (answers = host!.answers) }, { source: page.source }).listen()
    page.deliver({ ...HELLO, ...NEW_HOST })
    expect(answers as unknown).toEqual([...METHOD_NAMES, ...LATER])
    expect(pageWindowOffered(answers)).toBe(true)
    page.deliver({ ...HELLO, ...splitAnswers(['view.goto', 'later.method1']) })
    expect(answers as unknown).toEqual(['view.goto', 'later.method1'])
    expect(pageWindowOffered(answers)).toBe(false)
    page.deliver(HELLO)
    expect(answers).toBeNull()

    const other = frame()
    const store = hostStore('kehikot.x', {}, { source: other.source, applyTheme: false, reloadWhenStale: false })
    store.start()
    other.deliver({ ...HELLO, ...splitAnswers(['view.goto', 'later.method1']) })
    expect(store.get().answers).toEqual(['view.goto', 'later.method1'])
    store.stop()
  })
  test('a method only `answersMore` says is asked: the activity list is sent', () => {
    /* The client's own question of the list. A host may say any name in either field. */
    for (const [greeting, sent] of [[{ answers: [], answersMore: ['activity.set'] }, true], [{ answers: ['view.goto'] }, false]] as const) {
      const page = frame()
      const live = connect('kehikot.x', {}, { source: page.source })
      live.listen()
      live.activity([{ id: 'a', state: 'working', label: 'A' }] as never)
      page.deliver({ ...HELLO, ...greeting })
      expect(page.said.some((one) => one.type === MESSAGE.REQUEST && (one as { method?: string }).method === 'activity.set')).toBe(sent)
    }
  })
})

describe('what a module already released does', () => {
  const made: string[] = []
  const released = new Map<string, { front: Record<string, any>; client: Record<string, any> }>()
  beforeAll(async () => {
    for (const version of RELEASED) {
      try {
        const dir = realpathSync(mkdtempSync(join(tmpdir(), 'kehikot-v118-')))
        made.push(dir)
        execFileSync('tar', ['-x', '-C', dir], { input: execFileSync('git', ['-C', REPO, 'archive', `v${version}`, 'dist', 'package.json'], { maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }) })
        symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'))
        released.set(version, { front: await import(join(dir, 'dist/index.js')), client: await import(join(dir, 'dist/client/index.js')) })
      } catch (error) {
        if (process.env.CI) throw error
        console.warn(`v${version} is not available here: what it makes of a greeting is not checked`)
      }
    }
  })
  afterAll(() => {
    for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
  })

  for (const version of RELEASED) {
    const against = (name: string, run: (old: { front: Record<string, any>; client: Record<string, any> }) => void) =>
      test(`[${version}] ${name}`, () => {
        const old = released.get(version)
        if (old) run(old)
        else expect(process.env.CI).toBeFalsy()
      })

    against('is the released package', ({ front }) => {
      expect(front.PACKAGE_VERSION).toBe(version)
      expect(front.LIMITS.ANSWERS).toBe(64)
      expect(front.helloSchema).not.toBe(helloSchema)
    })
    against('refuses the whole greeting over a 65th name in `answers`, which is why none is ever said there', ({ front }) => {
      expect(front.helloSchema.safeParse({ ...HELLO, answers: [...METHOD_NAMES.slice(0, 64), 'later.method'] }).success).toBe(false)
      expect(front.hostMessageSchema.safeParse({ ...HELLO, answers: [...METHOD_NAMES.slice(0, 64), 'later.method'] }).success).toBe(false)
    })
    against('takes a new host’s greeting, with all it answers and 40 methods more, and strips what it does not know', ({ front }) => {
      for (const schema of [front.helloSchema, front.hostMessageSchema]) {
        const read = schema.safeParse({ ...HELLO, ...NEW_HOST })
        expect(read.success).toBe(true)
        expect(read.data.answers).toEqual([...ANSWERS_METHODS])
        expect('answersMore' in read.data).toBe(false)
      }
    })
    against('takes it whatever `answersMore` holds', ({ front }) => {
      for (const answersMore of ODD) expect(front.hostMessageSchema.safeParse({ ...HELLO, answers: [...ANSWERS_METHODS], answersMore }).success).toBe(true)
    })
    against('its page answers the greeting: it is ready, and knows the 64', ({ client, front }) => {
      const page = frame()
      let answers: readonly string[] | null = null
      client.connect('kehikot.x', { onHello: (_context: unknown, _state: unknown, host: { answers: readonly string[] }) => void (answers = host.answers) }, { source: page.source }).listen()
      page.deliver({ ...HELLO, answers: [...METHOD_NAMES.slice(0, 64), 'later.method'] })
      expect(page.said.filter((one) => one.type === front.MESSAGE.READY)).toEqual([])
      page.deliver({ ...HELLO, ...NEW_HOST })
      expect(page.said.filter((one) => one.type === front.MESSAGE.READY)).toHaveLength(1)
      expect(answers as unknown).toEqual([...ANSWERS_METHODS])
    })
    against('and this version takes its host’s greeting, which has no `answersMore`', ({ front }) => {
      const read = hostMessageSchema.parse({ ...HELLO, answers: front.METHOD_NAMES.slice(0, front.LIMITS.ANSWERS) })
      if (read.type !== MESSAGE.HELLO) throw new Error('not a greeting')
      expect(readAnswers(read)).toEqual(front.METHOD_NAMES)
    })
  }
  test('the frozen names are exactly those of the released 2.117.0', () => {
    const old = released.get('2.117.0')
    if (old) expect([...ANSWERS_METHODS]).toEqual(old.front.METHOD_NAMES)
    else expect(process.env.CI).toBeFalsy()
  })
})
