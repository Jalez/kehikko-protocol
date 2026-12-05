import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'

import {
  AGENT_TASKS,
  ANSWERS_METHODS,
  CAPABILITIES,
  LIMITS,
  MESSAGE,
  METHODS,
  PAGE_WINDOW_OUTCOMES,
  PAGE_WINDOW_SAYS,
  PROTOCOL,
  SERVER_METHODS,
  SERVICE_CALL_SAYS,
  SESSION_WAITS,
  TASK_TAKES,
  agentTaskCallBody,
  agentTaskStartParams,
  agentTasksSchema,
  fitOf,
  methodParams,
  methodResults,
  needsProject,
  openOp,
  pageBytes,
  pageWindowDeclined,
  pageWindowFits,
  pageWindowOffered,
  pageWindowParams,
  pageWindowResult,
  pageWindowSaid,
  pageWindowUnavailable,
  planIn,
  plainWords,
  readPageWindow,
  readServiceCall,
  recordedPlaceResult,
  resultSchemaFor,
  serverAskSchema,
  serviceDescriptor,
  serviceRequest,
  servicesSchema,
  sessionFactsSchema,
  sinceOf,
  stepOfCall,
  taskBranchSchema,
  taskFolderSchema,
  taskStepSchema,
  taskTaken,
  tasksReportParams,
  tasksTake,
  type PageWindowResult,
} from '../src/index.js'
import { connect, openPageWindow, type MessageSource } from '../src/client/index.js'
import { TASK_FOLDER_SAYS, acceptTask, callService, freshPlaceToken, issuePlaceToken, taskFolder, vouchHost, type TaskFolderRefusal } from '../src/serve/index.js'
import {
  agentConformance,
  expectPageWindowConformance,
  fakePageWindowHost,
  fakeServiceHost,
  fakeServiceProvider,
  pageWindowConformance,
  type AgentProgramRun,
  type AgentTasksConformance,
  type FakePageWindowHostOptions,
  type FakeServiceHost,
  type FakeServiceHostOptions,
  type FakeServiceProvider,
  type PageWindowConformanceOptions,
  type StandInProgram,
} from '../src/testing/index.js'

/* 2.117.0. A page in a window of its own; a task for a step, in the folder the host made for it; what a conversation waits for. */

const REPO = resolve(dirname(new URL(import.meta.url).pathname), '..')
const random = (from: number) => {
  let seed = from
  return (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed % n)
}
const text = (next: (n: number) => number, most: number) => Array.from({ length: next(most) }, () => String.fromCharCode(next(4) ? next(0x3000) : 0xd000 + next(0x1000))).join('')

/* ---------------------------------------------------------------- page.window */

const PAGE = { title: 'A login page', html: '<!doctype html><p>Sign in</p>' }
const ASKED = { pressed: true, asking: false, can: true }
const MOST = LIMITS.PAGE_WINDOW_HTML

/** A no a person reads: one line of words, no code, no address. */
function inWords(said: PageWindowResult, outcome: string): string {
  expect(said.outcome).toBe(outcome as PageWindowResult['outcome'])
  expect(said.why.trim().length).toBeGreaterThan(3)
  expect(said.why.length).toBeLessThanOrEqual(LIMITS.REASON)
  expect(said.why).not.toMatch(/\n|127\.0\.0\.1|E_|HTTP|undefined|null|\[object/)
  expect(pageWindowResult.safeParse(said).success).toBe(true)
  return said.why
}
const refusedBy = (raw: unknown, from: Partial<typeof ASKED> = {}): PageWindowResult => {
  const read = readPageWindow(raw, { ...ASKED, ...from })
  if (read.ok) throw new Error('it was read')
  return read.result
}

describe('page.window, the method', () => {
  test('a page’s, since 2.117.0, and never a server’s', () => {
    expect(methodParams['page.window']).toBe(pageWindowParams)
    expect(methodResults['page.window']).toBe(pageWindowResult)
    expect(resultSchemaFor('page.window')).toBe(pageWindowResult)
    expect(sinceOf('method', 'page.window')).toBe('2.117.0')
    expect(sinceOf('serverMethod', 'page.window')).toBeNull()
    expect((SERVER_METHODS as readonly string[]).includes('page.window')).toBe(false)
    expect(serverAskSchema.safeParse({ module: 'kehikot.x', pass: 'p'.repeat(32), method: 'page.window', params: PAGE }).success).toBe(false)
    expect(needsProject('page.window')).toBe(false)
  })
  test('under a capability every host that shows a container large knows, so no host refuses to frame the module', () => {
    expect(METHODS['page.window']).toBe('view:expand')
    expect(CAPABILITIES['view:expand']).toContain('every time')
    expect(Object.keys(CAPABILITIES)).not.toContain('page:window')
    const manifest = { protocol: 2, declares: { uses: ['view:expand'] }, build: { protocol: '2.117.0' } }
    for (const version of ['2.58.0', '2.90.0', '2.116.0', '2.117.0']) expect(fitOf(manifest, { version }).fit).toBe('fits')
    /* What a capability of its own would have done. */
    expect(fitOf({ ...manifest, declares: { uses: ['view:expand', 'page:window'] } }, { version: '2.116.0' }).fit).toBe('host-too-old')
  })
  test('said in the greeting’s `answers`, which has room for it', () => {
    expect((ANSWERS_METHODS as readonly string[]).includes('page.window')).toBe(true)
    expect(ANSWERS_METHODS.length).toBeLessThanOrEqual(LIMITS.ANSWERS)
  })
  test('the version and the docs', () => {
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.117.0')
    const docs = readFileSync(join(REPO, 'docs/page-window.md'), 'utf8')
    for (const said of ['# A page in a window of its own', 'What it does not protect against', 'every time', 'view:expand']) expect(docs).toContain(said)
    expect(docs).not.toMatch(/no network|no internet|cannot reach the network/i)
  })
})

describe('page.window, the call', () => {
  test('is read as what is shown and what is opened', () => {
    expect(readPageWindow(PAGE, ASKED)).toEqual({ ok: true, ...PAGE, bytes: PAGE.html.length })
    expect(readPageWindow({ title: ' A\u202e lo\u200bgin\u00ad\x07 page ', html: '<p>\u202e\u200b\ud800</p>', module: 'kehikot.other', project: '/x', url: 'https://x' }, ASKED)).toEqual({ ok: true, title: 'A login page', html: '<p>\u202e\u200b\ud800</p>', bytes: 16 })
  })
  test('not without a press, whatever it says', () => {
    for (const raw of [PAGE, null, { ...PAGE, html: 'x'.repeat(MOST + 1) }]) for (const can of [true, false]) expect(inWords(refusedBy(raw, { pressed: false, can }), 'declined')).toBe(PAGE_WINDOW_SAYS.noPress)
  })
  test('one question at a time', () => {
    expect(inWords(refusedBy(PAGE, { asking: true }), 'declined')).toBe(PAGE_WINDOW_SAYS.asking)
  })
  test('not where none can be opened', () => {
    expect(inWords(refusedBy(PAGE, { can: false }), 'unavailable')).toBe(PAGE_WINDOW_SAYS.unavailable)
    expect(inWords(refusedBy(PAGE, { can: false, asking: true }), 'unavailable')).toBe(PAGE_WINDOW_SAYS.unavailable)
  })
  test('not what cannot be read', () => {
    for (const raw of [null, undefined, 5, 'x', [], {}, { title: 'x' }, { html: 'x' }, { ...PAGE, title: '' }, { ...PAGE, title: ' \u200b ' }, { ...PAGE, title: '\u200d\u200c' }, { ...PAGE, title: 'two\nlines' }, { ...PAGE, title: 'a\u2028b' }, { ...PAGE, title: 'a\tb' }, { ...PAGE, title: 'x'.repeat(LIMITS.PAGE_WINDOW_TITLE + 1) }, { ...PAGE, html: '' }, { ...PAGE, html: 5 }, { ...PAGE, html: ['x'] }]) {
      expect(inWords(refusedBy(raw), 'declined')).toBe(PAGE_WINDOW_SAYS.malformed)
    }
    for (const title of ['x', 'x'.repeat(LIMITS.PAGE_WINDOW_TITLE), '农场', '👩\u200d🔬', '!']) expect(readPageWindow({ ...PAGE, title }, ASKED)).toMatchObject({ ok: true, title })
  })
  test('too large is too-big, by its bytes, and exactly the most is not', () => {
    for (const html of ['x'.repeat(MOST + 1), '農'.repeat(Math.ceil((MOST + 1) / 3)), `${'x'.repeat(MOST - 1)}é`]) {
      expect(pageWindowFits(html)).toBe(false)
      expect(pageWindowParams.safeParse({ ...PAGE, html }).success).toBe(false)
      expect(inWords(refusedBy({ ...PAGE, html }), 'too-big')).toBe(PAGE_WINDOW_SAYS.tooBig)
      expect(inWords(refusedBy({ title: 5, html }, { can: false, asking: true }), 'too-big')).toBe(PAGE_WINDOW_SAYS.tooBig)
    }
    for (const html of ['x'.repeat(MOST), `${'x'.repeat(MOST - 2)}é`]) expect(readPageWindow({ ...PAGE, html }, ASKED)).toMatchObject({ ok: true, bytes: MOST })
    expect([LIMITS.PAGE_WINDOW_HTML, LIMITS.PAGE_WINDOW_TITLE]).toEqual([5 * 1024 * 1024, 80])
    expect(PAGE_WINDOW_SAYS.tooBig).toContain('5 MB')
  })
  test('any title: refused in words, or one line of at most 80 characters that is the same when read again', () => {
    const next = random(17)
    let kept = 0
    for (let round = 0; round < 2000; round++) {
      const read = readPageWindow({ ...PAGE, title: text(next, 120) }, ASKED)
      if (!read.ok) {
        inWords(read.result, 'declined')
        continue
      }
      kept += 1
      expect(read.title.length).toBeGreaterThan(0)
      expect(read.title.length).toBeLessThanOrEqual(LIMITS.PAGE_WINDOW_TITLE)
      expect(read.title).not.toMatch(/[\n\t\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/)
      expect(plainWords(read.title)).toBe(read.title)
      expect(readPageWindow({ ...PAGE, title: read.title }, ASKED)).toMatchObject({ ok: true, title: read.title })
    }
    expect(kept).toBeGreaterThan(200)
  })
  test('any page: its size is its bytes, and what is read is within the most', () => {
    const next = random(23)
    for (let round = 0; round < 60; round++) {
      const one = ['x', 'é', '農', '👩', '\ud800'][next(5)]!
      const html = one.repeat(next(Math.floor((2 * MOST) / new TextEncoder().encode(one).length)))
      const bytes = new TextEncoder().encode(html).length
      if (!html) continue
      if (html.length <= MOST) expect(pageBytes(html)).toBe(bytes)
      const read = readPageWindow({ ...PAGE, html }, ASKED)
      expect(read.ok).toBe(bytes <= MOST)
      if (read.ok) expect([read.bytes, read.html === html]).toEqual([bytes, true])
      else inWords(read.result, 'too-big')
    }
  })
})

describe('page.window, the answer', () => {
  test('four outcomes, and a no says why', () => {
    expect([...PAGE_WINDOW_OUTCOMES]).toEqual(['opened', 'declined', 'unavailable', 'too-big'])
    expect(pageWindowResult.parse({ outcome: 'opened' })).toEqual({ outcome: 'opened', why: '' })
    for (const outcome of ['declined', 'unavailable', 'too-big']) {
      for (const why of [undefined, '', '  ', 'x'.repeat(LIMITS.REASON + 1)]) expect(pageWindowResult.safeParse({ outcome, why }).success).toBe(false)
      expect(pageWindowResult.safeParse({ outcome, why: 'x'.repeat(LIMITS.REASON) }).success).toBe(true)
    }
    expect(pageWindowResult.safeParse({ outcome: 'asked', why: 'x' }).success).toBe(false)
  })
  test('any why becomes one line within the most', () => {
    const next = random(31)
    for (let round = 0; round < 300; round++) {
      const why = text(next, 900)
      inWords(pageWindowDeclined(why.trim() ? `ok ${why}` : 'ok no'), 'declined')
      expect(pageWindowResult.safeParse(pageWindowUnavailable(why)).success).toBe(true)
    }
    expect(pageWindowUnavailable().why).toBe(PAGE_WINDOW_SAYS.unavailable)
  })
  test('read by the module: never throws, and another shape is unavailable', () => {
    expect(pageWindowSaid({ outcome: 'opened', why: '', more: 1 })).toEqual({ outcome: 'opened', why: '' })
    for (const odd of [null, 5, {}, [], { outcome: 'declined' }, { outcome: 'yes' }]) expect(inWords(pageWindowSaid(odd), 'unavailable')).toBe(PAGE_WINDOW_SAYS.unreadable)
  })
})

describe('page.window, on any host', () => {
  const ask = (options: FakePageWindowHostOptions, page = PAGE, from = { pressed: true }) => {
    const host = fakePageWindowHost(options)
    return { host, said: openPageWindow(host.connection('kehikot.drawings', from), page) }
  }
  test('one that opens it, after the person’s yes', async () => {
    const { host, said } = ask({})
    expect(host.questions).toHaveLength(1)
    expect(host.questions[0]).toMatchObject({ module: 'kehikot.drawings', title: PAGE.title, bytes: PAGE.html.length })
    expect(host.opened).toEqual([])
    host.questions[0]!.answer(true)
    host.questions[0]!.answer(false)
    expect(await said).toEqual({ outcome: 'opened', why: '' })
    expect(host.opened).toEqual([{ module: 'kehikot.drawings', ...PAGE }])
  })
  test('one where the person says no, whose window fails, that has nothing to open one, that did not grant it', async () => {
    expect(inWords(await ask({ person: 'decline' }).said, 'declined')).toBe(PAGE_WINDOW_SAYS.no)
    inWords(await ask({ person: 'open', fails: true }).said, 'unavailable')
    const plain = ask({ kind: 'plain' })
    expect(inWords(await plain.said, 'unavailable')).toBe(PAGE_WINDOW_SAYS.unavailable)
    expect(plain.host.questions).toEqual([])
    const ungranted = ask({ grants: () => false })
    expect(inWords(await ungranted.said, 'unavailable')).toBe(PAGE_WINDOW_SAYS.tooOld)
    expect(inWords(await ungranted.host.page('kehikot.drawings', PAGE, { pressed: true }), 'declined')).toContain('view:expand')
    expect(ungranted.host.questions).toEqual([])
  })
  test('no press, too large, and two asks', async () => {
    expect(inWords(await ask({}, PAGE, { pressed: false }).said, 'declined')).toBe(PAGE_WINDOW_SAYS.noPress)
    const large = ask({}, { ...PAGE, html: 'x'.repeat(MOST + 1) })
    expect(inWords(await large.said, 'too-big')).toBe(PAGE_WINDOW_SAYS.tooBig)
    const { host, said } = ask({})
    for (const module of ['kehikot.drawings', 'kehikot.other']) expect(inWords(await openPageWindow(host.connection(module), PAGE), 'declined')).toBe(PAGE_WINDOW_SAYS.asking)
    expect(host.questions).toHaveLength(1)
    host.questions[0]!.answer(true)
    expect((await said).outcome).toBe('opened')
    const again = openPageWindow(host.connection('kehikot.other'), PAGE)
    expect(host.questions).toHaveLength(2)
    /* An answer to a question that was answered frees nothing. */
    host.questions[0]!.answer(false)
    expect(inWords(await openPageWindow(host.connection('kehikot.drawings'), PAGE), 'declined')).toBe(PAGE_WINDOW_SAYS.asking)
    host.questions[1]!.answer(false)
    expect((await again).outcome).toBe('declined')
  })
  test('a host before it is not asked at all, and is unavailable', async () => {
    let asked = 0
    const request = async () => (asked++, { outcome: 'opened' })
    for (const answers of [null, [], ['view.expand'], ['page.windows']]) {
      expect(pageWindowOffered(answers)).toBe(false)
      expect(inWords(await openPageWindow({ answers, request }, PAGE), 'unavailable')).toBe(PAGE_WINDOW_SAYS.tooOld)
    }
    expect(inWords(await ask({ kind: 'older' }).said, 'unavailable')).toBe(PAGE_WINDOW_SAYS.tooOld)
    expect(asked).toBe(0)
    expect(pageWindowOffered(undefined)).toBe(false)
    expect(pageWindowOffered(['page.window'])).toBe(true)
  })
  test('a large page is not sent', async () => {
    let asked = 0
    expect((await openPageWindow({ answers: ['page.window'], request: async () => (asked++, {}) }, { ...PAGE, html: 'x'.repeat(MOST + 1) })).outcome).toBe('too-big')
    expect(asked).toBe(0)
  })
  test('a host that refuses, says nothing readable, or throws', async () => {
    const host = (refusal: unknown) => ({ answers: ['page.window'], request: async () => { throw Object.assign(new Error('x'), { refusal }) } })
    expect(inWords(await openPageWindow(host({ reason: 'failed', error: 'Not on this canvas.' }), PAGE), 'unavailable')).toBe('Not on this canvas.')
    expect(inWords(await openPageWindow(host({ reason: 'unknown-method', error: 'no', declined: 'host-too-old', since: '2.117.0' }), PAGE), 'unavailable')).toBe(PAGE_WINDOW_SAYS.tooOld)
    for (const refusal of [undefined, { reason: 'silent', error: 'late' }, { reason: 'failed', error: ' ' }]) expect(inWords(await openPageWindow(host(refusal), PAGE), 'unavailable')).toBe(PAGE_WINDOW_SAYS.unanswered)
    expect(inWords(await openPageWindow({ answers: ['page.window'], request: async () => ({ outcome: 'fine' }) }, PAGE), 'unavailable')).toBe(PAGE_WINDOW_SAYS.unreadable)
  })
  test('over the wire: waits for a person, longer than any other answer', async () => {
    const listeners = new Set<(ev: MessageEvent) => void>()
    const source: MessageSource = { parent: {} as Window, addEventListener: (_type, fn) => void listeners.add(fn), removeEventListener: (_type, fn) => void listeners.delete(fn) }
    const said: { type: string; id: string; method?: string; params?: unknown }[] = []
    const from = { postMessage: (message: unknown) => void said.push(message as { type: string; id: string }) }
    const deliver = (data: unknown) => listeners.forEach((fn) => fn({ data, origin: 'null', source: from } as unknown as MessageEvent))
    let answers: readonly string[] | null = null
    const live = connect('kehikot.drawings', { onHello: (_context, _state, host) => void (answers = host?.answers ?? null) }, { source, answerWithin: 20 })
    live.listen()
    deliver({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's1', context: { epic: 'seam', project: null, theme: 'light' }, answers: ['page.window'] })
    const answer = openPageWindow({ answers, request: live.request as never }, PAGE)
    const request = said.find((one) => one.type === MESSAGE.REQUEST)!
    expect(request).toMatchObject({ method: 'page.window', params: PAGE })
    await Bun.sleep(80)
    deliver({ type: MESSAGE.RESPONSE, id: request.id, ok: true, data: { outcome: 'opened', why: '' } })
    expect(await answer).toEqual({ outcome: 'opened', why: '' })
  })
})

describe('page.window, a host held to it', () => {
  const options = (from: FakePageWindowHostOptions = {}): PageWindowConformanceOptions => {
    let able = true
    const hosts = { app: fakePageWindowHost(from), plain: fakePageWindowHost({ ...from, kind: 'plain' }) }
    const answered = new Set<unknown>()
    const questions = () => hosts.app.questions.filter((one) => !answered.has(one)).map((one) => ({ ...one, answer: (open: boolean) => (answered.add(one), one.answer(open)) }))
    return { ask: (module, params, how) => hosts[able ? 'app' : 'plain'].page(module, params, how), questions, opened: () => hosts.app.opened, can: (now) => void (able = now) }
  }
  test('one that keeps it passes', async () => {
    const { passed } = await expectPageWindowConformance(options())
    expect(passed).toHaveLength(25)
  })
  const faulty = async (change: (good: PageWindowConformanceOptions) => Partial<PageWindowConformanceOptions>) => {
    const good = options()
    return (await pageWindowConformance({ ...good, ...change(good) })).failures.join('\n')
  }
  test('one that asks without a press', async () => {
    expect(await faulty((good) => ({ ask: (module, params) => good.ask(module, params, { pressed: true }) }))).toContain('asks nothing without a press')
  })
  test('one that does not ask at all', async () => {
    const opened: { title: string; html: string }[] = []
    const failures = await faulty(() => ({ questions: () => [], opened: () => opened, ask: async (_module, params) => (opened.push(params as never), { outcome: 'opened' }) }))
    for (const what of ['asks the person, the first time', 'and again, every time', 'opens nothing after a no']) expect(failures).toContain(what)
  })
  test('one that opens it while it asks', async () => {
    const failures = await faulty((good) => {
      const early: { title: string; html: string }[] = []
      return { opened: () => early, ask: (module, params, how) => (how.pressed && early.push(params as never), good.ask(module, params, how)) }
    })
    expect(failures).toContain('opens nothing before the yes, the first time: a window was opened before the person answered.')
  })
  test('one that opens another page than was sent, or shows another title', async () => {
    expect(await faulty((good) => ({ opened: () => good.opened().map((one) => ({ ...one, html: `${one.html}<script>` })) }))).toContain('opens exactly what was sent')
    expect(await faulty((good) => ({ opened: () => good.opened().map((one) => ({ ...one, title: `${one.title}\u202e` })) }))).toContain('shows what it opens')
    expect(await faulty((good) => ({ questions: () => good.questions().map((one) => ({ ...one, module: 'kehikot.conformance-too' })) }))).toContain('the asker as the host knows it')
  })
  test('one that says declined with no words, or opens after a no', async () => {
    expect(await faulty((good) => ({ ask: async (...how) => ({ ...((await good.ask(...how)) as object), why: '' }) }))).toContain('says so in words')
  })
  test('one that cuts a large page instead of refusing it', async () => {
    expect(await faulty((good) => ({ ask: (module, params, how) => good.ask(module, typeof (params as { html?: unknown } | null)?.html === 'string' ? { ...(params as object), html: (params as { html: string }).html.slice(0, 1000) } : params, how) }))).toContain('too large is too-big')
  })
  test('one that puts two questions at once', async () => {
    const made: { module: string; title: string; answer(open: boolean): void; open: boolean }[] = []
    const failures = await faulty(() => ({
      questions: () => made.filter((one) => one.open),
      ask: (module, params) => new Promise((done) => { const one = { module, title: 'A page', open: true, answer: () => { one.open = false; done(pageWindowDeclined('no')) } }; made.push(one); void params }),
    }))
    expect(failures).toContain('asks one question at a time, whoever asks again: the same module: a second question was put.')
    expect(failures).toContain('asks one question at a time, whoever asks again: another: a second question was put.')
  })
  test('one that asks where nothing can open it', async () => {
    expect(await faulty(() => ({ can: () => {} }))).toContain('with nothing that can open one')
  })
})

/* ---------------------------------------------------------------- a task's step, folder and branch */

const STEP = { module: 'kehikot.planner', epic: 'seam', id: 'wire' }
const START = { project: '/p', brief: 'Wire it.', place: null, title: 'Wire it up' }
const FOLDER = '/p-worktrees/wire'

describe('what a provider takes', () => {
  const TASKS = { name: 'Example', program: 'Example CLI', start: '/api/tasks/start', view: '/app?session={session}' }
  test('is said in its descriptor, and read leniently', () => {
    expect(agentTasksSchema.parse(TASKS)).toEqual(TASKS)
    expect(agentTasksSchema.parse({ ...TASKS, takes: ['folder', 'later-word'] }).takes).toEqual(['folder', 'later-word'])
    for (const takes of ['folder', null, 5, [5], ['Folder'], ['-x'], ['a b'], ['x'.repeat(32)], Array(LIMITS.TASK_TAKES + 1).fill('folder')]) {
      const read = agentTasksSchema.parse({ ...TASKS, takes })
      expect(read.takes).toBeUndefined()
      expect(tasksTake(read, 'folder')).toBe(false)
      expect(servicesSchema.safeParse({ [AGENT_TASKS]: { ...TASKS, takes } }).success).toBe(true)
    }
    expect(agentTasksSchema.parse({ ...TASKS, takes: Array(LIMITS.TASK_TAKES).fill('x'.repeat(31)) }).takes).toHaveLength(8)
    expect(tasksTake(serviceDescriptor(AGENT_TASKS, { ...TASKS, takes: ['folder'] }), 'folder')).toBe(true)
    for (const none of [null, undefined, {}, { takes: [] }, { takes: ['folders'] }]) expect(tasksTake(none, 'folder')).toBe(false)
  })
  test('is all it is sent', () => {
    expect(TASK_TAKES).toEqual({ folder: ['folder', 'branch'], prepare: ['prepare', 'draft'] })
    const full = { ...START, step: STEP, folder: FOLDER, branch: 'step/wire' }
    expect(taskTaken(full, ['folder'])).toEqual(full)
    for (const takes of [null, undefined, [], ['later']]) expect(taskTaken(full, takes)).toEqual({ ...START, step: STEP })
    expect(full.folder).toBe(FOLDER)
  })
})

describe('a start', () => {
  const starts = (more: Record<string, unknown>) => agentTaskStartParams.safeParse({ ...START, ...more })
  test('from an older host is as it was', () => {
    expect(agentTaskStartParams.parse(START)).toEqual(START)
  })
  test('a step that cannot be read is none; it declines nothing', () => {
    expect(starts({ step: STEP }).data?.step).toEqual(STEP)
    for (const step of [null, 5, 'wire', [], {}, { ...STEP, module: 'Not An Id' }, { ...STEP, epic: 'Not A Slug' }, { ...STEP, id: '../x' }, { epic: 'seam', id: 'wire' }]) {
      const read = starts({ step })
      expect(read.success).toBe(true)
      expect(read.data?.step).toBeUndefined()
    }
    expect(taskStepSchema.parse({ ...STEP, more: 1 })).toEqual(STEP)
  })
  test('a folder that does not fit declines, never reads as none', () => {
    for (const folder of [null, 5, '', 'a', './a', '../a', '~/a', 'file:///a', '/p/../q', '/p/a/..', '/..', 'C:\\a\\..\\b', '/a\nb', '/a\u202eb', '/a\u0000b', '/a\u200b', `/${'x'.repeat(LIMITS.PATH)}`]) {
      expect(starts({ folder }).success).toBe(false)
      expect(taskFolderSchema.safeParse(folder).success).toBe(false)
    }
    for (const folder of [FOLDER, '/', '/a b/ä/..c/d..', 'C:\\a', `/${'x'.repeat(LIMITS.PATH - 1)}`]) expect(starts({ folder }).data?.folder).toBe(folder)
    expect(LIMITS.PATH).toBe(4096)
  })
  test('a branch is one word, no option, and goes with a folder', () => {
    for (const branch of [null, 5, '', '-f', '--upload-pack=x', 'a b', 'a\nb', 'a\u202eb', 'x'.repeat(LIMITS.BRANCH + 1)]) {
      expect(starts({ folder: FOLDER, branch }).success).toBe(false)
      expect(taskBranchSchema.safeParse(branch).success).toBe(false)
    }
    for (const branch of ['step/seam--wire', 'ä-', 'x'.repeat(LIMITS.BRANCH)]) expect(starts({ folder: FOLDER, branch }).data?.branch).toBe(branch)
    expect(starts({ branch: 'step/wire' }).success).toBe(false)
  })
  test('any folder that is read is absolute, within the most, and has nothing unseen and no ..', () => {
    const next = random(41)
    let kept = 0
    for (let round = 0; round < 2000; round++) {
      const folder = `${['/', '', 'C:/'][next(3)]}${Array.from({ length: next(6) }, () => ['..', 'a', '.', '', 'b..', text(next, 4)][next(6)]).join(['/', '\\'][next(2)]!)}`
      const read = starts({ folder })
      const ok = (folder.startsWith('/') || folder.startsWith('C:/')) && !folder.split(/[\\/]/).includes('..') && plainWords(folder) === folder && !/[\n\t]/.test(folder)
      expect(read.success).toBe(ok)
      if (ok) kept += 1
    }
    expect(kept).toBeGreaterThan(200)
  })
})

describe('a call that names a step', () => {
  const BODY = { brief: 'Wire it.', title: 'Wire it up' }
  const spec = openOp(AGENT_TASKS, 'start')!
  const read = (body: Record<string, unknown>) => readServiceCall({ service: AGENT_TASKS, op: 'start', body }, { kind: 'page', pressed: true })
  const plans = { seam: planIn({ steps: [{ id: 'wire', title: 'Wire' }] })!, other: planIn({ steps: [] })! }

  test('says its epic and its id, and nothing more', () => {
    expect(read({ ...BODY, step: { epic: 'seam', id: 'wire' } })).toMatchObject({ ok: true, body: { ...BODY, step: { epic: 'seam', id: 'wire' } } })
    for (const step of [null, 5, 'wire', {}, { epic: 'seam' }, { id: 'wire' }, STEP, { epic: 'seam', id: 'wire', module: 'kehikot.planner' }, { epic: 'seam', id: 'wire', project: '/x' }, { epic: 'Seam', id: 'wire' }, { epic: 'seam', id: '../wire' }]) {
      const no = read({ ...BODY, step })
      expect(no.ok ? null : no.result).toEqual({ outcome: 'declined', why: 'The body does not fit agent.tasks.start: step.', answer: null })
    }
    expect(agentTaskCallBody.parse(BODY)).toEqual(BODY)
    expect([...spec.hostSays].sort()).toEqual(['asker', 'branch', 'checkout', 'folder', 'place', 'project', 'provider'])
  })
  test('is one of the plan the CALLING module publishes, or is declined in words', () => {
    expect(stepOfCall({}, 'kehikot.planner', null)).toEqual({ ok: true, step: null })
    expect(stepOfCall({ step: { epic: 'seam', id: 'wire' } }, 'kehikot.planner', plans)).toEqual({ ok: true, step: STEP })
    for (const [step, published] of [
      [{ epic: 'seam', id: 'gone' }, plans],
      [{ epic: 'other', id: 'wire' }, plans],
      [{ epic: 'nowhere', id: 'wire' }, plans],
      [{ epic: 'constructor', id: 'wire' }, plans],
      [{ epic: 'seam', id: 'wire' }, null],
      [{ epic: 'seam', id: 'wire' }, {}],
      [{ epic: 'seam', id: 'wire' }, Object.create(plans)],
      [null, plans],
      ['wire', plans],
    ] as const) {
      const said = stepOfCall({ step }, 'kehikot.planner', published as never)
      expect(said.ok ? null : said.result).toEqual({ outcome: 'declined', why: SERVICE_CALL_SAYS.noStep, answer: null })
    }
    expect(stepOfCall({ step: { ...STEP, module: 'kehikot.other' } }, 'kehikot.planner', plans)).toEqual({ ok: true, step: STEP })
  })
  test('is sent as the asker’s own, whatever the body holds', () => {
    const host = { project: '/p', place: null }
    const asker = { module: 'kehikot.planner' }
    expect(serviceRequest({ spec, body: { ...BODY, step: { epic: 'seam', id: 'wire' } } }, host, asker)).toEqual({ ...BODY, ...host, asker, step: STEP })
    expect(serviceRequest({ spec, body: { ...BODY, step: { ...STEP, module: 'kehikot.other' } } }, host, asker)!.step).toEqual(STEP)
    expect(serviceRequest({ spec, body: { ...BODY, step: 'wire' } }, host, asker)).toEqual({ ...BODY, ...host, asker })
    expect(serviceRequest({ spec, body: BODY }, host, asker)).toEqual({ ...BODY, ...host, asker })
  })
  test('a folder the host made is sent to a provider that takes one, and to no other', () => {
    const host = { project: '/p', place: null, folder: FOLDER, branch: 'step/wire' }
    const sent = (takes?: readonly string[]) => serviceRequest({ spec, body: BODY }, host, { module: 'kehikot.planner' }, takes)
    expect(sent(['folder'])).toMatchObject({ folder: FOLDER, branch: 'step/wire' })
    for (const takes of [undefined, [], ['later']]) expect(Object.keys(sent(takes)!).sort()).toEqual(['asker', 'brief', 'place', 'project', 'title'])
    expect(serviceRequest({ spec, body: BODY }, { ...host, folder: 'elsewhere' }, { module: 'kehikot.planner' }, ['folder'])).toBeNull()
  })
  test('a report says it back as a hint, read leniently', () => {
    const report = { session: 'h-1', outcome: 'started' }
    expect(tasksReportParams.parse({ ...report, step: STEP }).step).toEqual(STEP)
    for (const step of [null, 'x', { epic: 'seam' }]) expect(tasksReportParams.parse({ ...report, step }).step).toBeUndefined()
    expect('step' in tasksReportParams.parse(report)).toBe(false)
  })
  test('acceptTask says the step back, and none when there was none', async () => {
    const said: unknown[] = []
    const fetch = (async (_url: string, init?: RequestInit) => (said.push((JSON.parse(String(init?.body)) as { params: unknown }).params), new Response(JSON.stringify({ ok: true, data: { outcome: 'told', why: '' } })))) as unknown as typeof globalThis.fetch
    const options = { module: 'kehikot.example', env: { KEHIKOT_HOST: 'http://127.0.0.1:1' }, fetch }
    acceptTask('h-1', async () => ({ ok: true, conversation: 'c' }), { ...options, step: STEP })
    acceptTask('h-2', async () => ({ ok: false, why: 'no' }), options)
    await Bun.sleep(50)
    expect(said).toEqual([
      { session: 'h-1', conversation: 'c', outcome: 'started', why: '', step: STEP },
      { session: 'h-2', conversation: null, outcome: 'failed', why: 'no' },
    ])
  })
})

describe('over a stand-in host and provider', () => {
  const TOKEN = 'A'.repeat(32)
  const BODY = { brief: 'Wire it.', title: 'Wire it up' }
  let host: FakeServiceHost
  let provider: FakeServiceProvider
  afterEach(async () => {
    await host.close()
    await provider.close()
  })
  async function world(takes: string[] | undefined, options: FakeServiceHostOptions = {}) {
    let origin = ''
    provider = await fakeServiceProvider({ hosts: () => origin, ...(takes ? { takes } : {}) })
    host = await fakeServiceHost({
      provider: () => ({ origin: provider.origin, start: provider.tasks.start, takes: provider.tasks.takes }),
      project: '/p',
      conversations: new Map([[TOKEN, { project: '/p', place: { epic: 'seam', parts: [], kehikko: null }, session: 'a-conversation' }]]),
      plans: (module) => (module === 'kehikot.planner' ? { seam: planIn({ steps: [{ id: 'wire', title: 'Wire' }] })! } : null),
      checkout: () => ({ folder: FOLDER, branch: 'step/wire' }),
      ...options,
    })
    origin = host.origin
  }
  const call = (body: Record<string, unknown>, module = 'kehikot.planner') => callService(AGENT_TASKS, 'start', body, { module, token: TOKEN, env: { KEHIKOT_ORIGINS: host.origin } })

  test('a provider that takes a folder receives it; the step is the caller’s own', async () => {
    await world(['folder'])
    expect((await call({ ...BODY, step: { epic: 'seam', id: 'wire' } })).outcome).toBe('answered')
    expect(provider.started[0]!.request).toMatchObject({ folder: FOLDER, branch: 'step/wire', step: STEP, project: '/p' })
  })
  test('a provider that does not never receives one, from a server or a page', async () => {
    for (const takes of [undefined, [], ['later']]) {
      await world(takes)
      expect((await call(BODY)).outcome).toBe('answered')
      expect((await host.page('kehikot.planner', { service: AGENT_TASKS, op: 'start', body: BODY }, { pressed: true })).outcome).toBe('asked')
      await host.dialogs[0]!.answer(true)
      expect(provider.started).toHaveLength(2)
      for (const { request } of provider.started) for (const key of ['folder', 'branch']) expect(key in request).toBe(false)
      await host.close()
      await provider.close()
    }
  })
  test('another’s step, a step that is gone and one with no plan reach nobody', async () => {
    await world(['folder'])
    for (const [step, module] of [[{ epic: 'seam', id: 'gone' }, 'kehikot.planner'], [{ epic: 'seam', id: 'wire' }, 'kehikot.other']] as const) {
      expect(await call({ ...BODY, step }, module)).toMatchObject({ outcome: 'declined', why: SERVICE_CALL_SAYS.noStep })
      expect(await host.page(module, { service: AGENT_TASKS, op: 'start', body: { ...BODY, step } }, { pressed: true })).toMatchObject({ outcome: 'declined', why: SERVICE_CALL_SAYS.noStep })
    }
    expect((await call({ ...BODY, folder: FOLDER })).why).toContain('folder')
    expect([host.dialogs, host.relayed, provider.started]).toEqual([[], [], []])
  })
})

/* ---------------------------------------------------------------- taskFolder, over real repositories */

const gitEnv = (dir: string) => ({ PATH: process.env.PATH, HOME: dir, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' })
const git = (at: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-C', at, ...args], { stdio: 'pipe', env: gitEnv(dirname(at)) as never }).toString()
function repository(at: string): string {
  mkdirSync(at, { recursive: true })
  git(at, 'init', '-q', '-b', 'main')
  writeFileSync(join(at, 'a.txt'), 'a')
  git(at, 'add', '.')
  git(at, 'commit', '-qm', 'a')
  return at
}

describe('taskFolder', () => {
  let dir = ''
  let project = ''
  let inside = ''
  let beside = ''
  beforeAll(() => {
    dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'kehikot-folder-')))
  })
  afterAll(() => rmSync(dir, { recursive: true, force: true }))
  let count = 0
  beforeEach(() => {
    const at = join(dir, String(++count))
    project = repository(join(at, 'project'))
    inside = join(project, '.kehikot/host/worktrees/wire')
    beside = join(at, 'project-worktrees/wire')
    git(project, 'worktree', 'add', '-q', inside, '-b', 'inside')
    git(project, 'worktree', 'add', '-q', beside, '-b', 'beside')
  })
  const no = (folder: string, reason: TaskFolderRefusal, of = project) => {
    expect(taskFolder(of, folder)).toEqual({ ok: false, reason, why: TASK_FOLDER_SAYS[reason] })
    expect(TASK_FOLDER_SAYS[reason]).not.toMatch(/\n|E[A-Z]{4}|\//)
  }
  const yes = (folder: string, of = project) => expect(taskFolder(of, folder)).toEqual({ ok: true, folder: realpathSync.native(folder), env: { GIT_CEILING_DIRECTORIES: dirname(realpathSync.native(folder)) } })

  test('a linked worktree of the project’s repository, inside it and beside it', () => {
    yes(inside)
    yes(beside)
    yes(`${beside}/`)
    yes(join(dirname(beside), '.', basename(beside)))
  })
  test('one of a repository standing directly in the project, and no deeper', () => {
    const holder = join(dirname(project), 'holder')
    const one = repository(join(holder, 'one'))
    const deep = repository(join(holder, 'deeper/two'))
    git(one, 'worktree', 'add', '-q', join(holder, 'one-worktrees/x'), '-b', 'x')
    git(deep, 'worktree', 'add', '-q', join(holder, 'two-worktrees/x'), '-b', 'x')
    yes(join(holder, 'one-worktrees/x'), holder)
    no(join(holder, 'two-worktrees/x'), 'other-repository', holder)
    no(join(holder, 'one-worktrees/x'), 'other-repository')
  })
  test('one of another repository, wherever it stands', () => {
    const other = repository(join(dirname(project), 'other'))
    git(other, 'worktree', 'add', '-q', join(project, 'theirs'), '-b', 'theirs')
    no(join(project, 'theirs'), 'other-repository')
    /* A project inside a repository is not the repository. */
    mkdirSync(join(project, 'sub'))
    no(beside, 'other-repository', join(project, 'sub'))
    /* Nor is another worktree of it. */
    no(inside, 'other-repository', beside)
  })
  test('not the project, a folder in it, a repository in it, or a folder inside the worktree', () => {
    no(project, 'not-a-worktree')
    mkdirSync(join(project, 'plain'))
    no(join(project, 'plain'), 'not-a-worktree')
    repository(join(project, 'nested'))
    no(join(project, 'nested'), 'not-a-worktree')
    mkdirSync(join(beside, 'src'))
    no(join(beside, 'src'), 'not-a-worktree')
    no(join(beside, 'a.txt'), 'not-a-worktree')
    no(join(beside, '.git'), 'not-a-worktree')
    no('/', 'not-a-worktree')
    no(dir, 'not-a-worktree')
  })
  test('gone, with git’s word and without', () => {
    git(project, 'worktree', 'remove', beside)
    no(beside, 'gone')
    rmSync(inside, { recursive: true })
    no(inside, 'gone')
    no(join(project, 'a.txt/x'), 'not-a-worktree')
  })
  for (const where of ['inside', 'beside'] as const) {
    test(`one whose .git is missing is refused, where git would act on what is above it (${where})`, () => {
      const folder = where === 'inside' ? inside : beside
      const ceiling = taskFolder(project, folder)
      unlinkSync(join(folder, '.git'))
      no(folder, 'not-a-worktree')
      if (where === 'beside') return
      /* What it protects from, measured: git finds the repository above, and with the ceiling it does not. */
      expect(git(folder, 'rev-parse', '--show-toplevel').trim()).toBe(project)
      const bounded = ceiling.ok ? ceiling.env : {}
      expect(() => execFileSync('git', ['-C', folder, 'rev-parse', '--show-toplevel'], { stdio: 'pipe', env: { ...gitEnv(dir), ...bounded } as never })).toThrow()
    })
    test(`one that is not pointed back at is refused (${where})`, () => {
      const folder = where === 'inside' ? inside : beside
      const entry = join(project, '.git/worktrees', git(folder, 'rev-parse', '--git-dir').trim().split('/').at(-1)!)
      const was = readFileSync(join(entry, 'gitdir'), 'utf8')
      for (const back of ['', `${join(dir, 'elsewhere/.git')}\n`, `${folder}\n`, 'x'.repeat(5000)]) {
        writeFileSync(join(entry, 'gitdir'), back)
        no(folder, 'broken')
      }
      writeFileSync(join(entry, 'gitdir'), was)
      yes(folder)
      /* A copy of it, as a person or a tool makes one. */
      cpSync(folder, `${folder}-copy`, { recursive: true })
      no(`${folder}-copy`, 'broken')
      /* Moved by hand: the entry says where it was. */
      renameSync(folder, `${folder}-moved`)
      no(`${folder}-moved`, 'broken')
      renameSync(`${folder}-moved`, folder)
      for (const part of ['commondir', 'HEAD', 'gitdir']) {
        const held = readFileSync(join(entry, part), 'utf8')
        unlinkSync(join(entry, part))
        no(folder, 'broken')
        writeFileSync(join(entry, part), held)
      }
      writeFileSync(join(entry, 'commondir'), join(dir, '1'))
      no(folder, 'broken')
      rmSync(entry, { recursive: true })
      no(folder, 'broken')
    })
  }
  test('a .git file that says anything else', () => {
    for (const [said, reason] of [
      ['', 'not-a-worktree'],
      ['ref: refs/heads/main', 'not-a-worktree'],
      [`gitdir: ${join(project, '.git')}`, 'not-a-worktree'],
      [`gitdir: ${join(project, '.git/worktrees')}`, 'not-a-worktree'],
      [`gitdir: ${join(project, '.git/worktrees/none')}`, 'broken'],
      [`gitdir: ${join(project, '.git/worktrees/wire')}\nmore`, 'not-a-worktree'],
      ['x'.repeat(5000), 'not-a-worktree'],
    ] as const) {
      writeFileSync(join(beside, '.git'), said)
      no(beside, reason)
    }
    unlinkSync(join(beside, '.git'))
    symlinkSync(join(inside, '.git'), join(beside, '.git'))
    no(beside, 'not-a-worktree')
    mkdirSync(join(project, '.git/modules/sub'), { recursive: true })
    mkdirSync(join(project, 'sub'))
    writeFileSync(join(project, 'sub/.git'), 'gitdir: ../.git/modules/sub\n')
    no(join(project, 'sub'), 'not-a-worktree')
  })
  test('a link anywhere on the way, and a project that is spelled through one', () => {
    symlinkSync(beside, `${beside}-link`)
    no(`${beside}-link`, 'link')
    symlinkSync(dirname(beside), join(project, 'linked'))
    no(join(project, 'linked', basename(beside)), 'link')
    symlinkSync(join(dir, 'nowhere'), join(project, 'dangling'))
    no(join(project, 'dangling'), 'link')
    const spelled = join(dirname(project), 'spelled')
    symlinkSync(project, spelled)
    yes(beside, spelled)
    yes(inside, spelled)
    no(join(spelled, '.kehikot/host/worktrees/wire'), 'link', spelled)
    /* The person's temporary folder, on a Mac. */
    const through = join(tmpdir(), inside.slice(realpathSync.native(tmpdir()).length))
    if (through !== inside) no(through, 'link')
  })
  test('a linked worktree with relative links, as git may write them', () => {
    writeFileSync(join(beside, '.git'), `gitdir: ../../project/.git/worktrees/${readFileSync(join(beside, '.git'), 'utf8').trim().split('/').at(-1)}\n`)
    yes(beside)
    const entry = join(project, '.git/worktrees', readFileSync(join(beside, '.git'), 'utf8').trim().split('/').at(-1)!)
    writeFileSync(join(entry, 'gitdir'), '../../../../project-worktrees/wire/.git\n')
    yes(beside)
  })
  test('what is no folder, and no project', () => {
    for (const folder of ['', 'a', '../a', `${project}/../project-worktrees/wire`, `${beside}\n`, 5 as never, null as never]) no(folder, 'spelling')
    for (const of of [join(dir, 'nowhere'), join(project, 'a.txt'), 'project', '', relative(process.cwd(), project)]) no(beside, 'project', of)
    for (const of of [undefined, null, 5] as never[]) expect(taskFolder(of, beside)).toMatchObject({ ok: false, reason: 'project' })
  })
  test('any path: refused in words, or a worktree the same when read again; never a throw', () => {
    const next = random(53)
    const parts = [...project.split('/').filter(Boolean), '.kehikot', 'host', 'worktrees', 'wire', 'project-worktrees', '.git', '.', '', 'x']
    for (let round = 0; round < 500; round++) {
      const base = [beside, inside, project, '/', dirname(beside)][next(5)]!
      const folder = `${base}${Array.from({ length: next(3) }, () => `/${parts[next(parts.length)]}`).join('')}`
      const said = taskFolder(project, folder)
      if (said.ok) {
        expect([inside, beside]).toContain(said.folder)
        expect(taskFolder(project, said.folder)).toEqual(said)
      } else expect(said.why).toBe(TASK_FOLDER_SAYS[said.reason])
    }
  })
  if (existsSync('/private') && process.platform === 'darwin') {
    test('where case does not matter, the disk’s own spelling', () => {
      if (!existsSync(beside.toUpperCase())) return
      expect(taskFolder(project, join(dirname(beside), 'WIRE'))).toMatchObject({ ok: true, folder: beside })
    })
  }
})

/* ---------------------------------------------------------------- an agent module held to it */

describe('the agent conformance', () => {
  const ID = 'kehikot.example'
  const manifest = (takes?: string[]) => ({ id: ID, declares: { uses: ['activity:report'] }, services: { [AGENT_TASKS]: { name: 'Example', program: 'Example CLI', start: '/api/tasks/start', view: '/app?session={session}', ...(takes ? { takes } : {}) } } })
  let dir = ''
  let project = ''
  beforeAll(() => {
    dir = realpathSync.native(mkdtempSync(join(tmpdir(), 'kehikot-agent-')))
    project = repository(join(dir, 'project'))
  })
  afterAll(() => rmSync(dir, { recursive: true, force: true }))

  interface Faults {
    /** Runs in the project whatever it is sent. */
    ignores?: boolean
    /** Starts in the project when the folder is no good. */
    falls?: boolean
    /** Resumes in the project. */
    resumes?: boolean
    /** Resumes without asking about the folder again. */
    unasked?: boolean
    /** Leaves git unbounded. */
    unbounded?: boolean
    /** Reports another step. */
    misreports?: boolean
    /** Reports the step of an earlier start. */
    remembers?: boolean
    /** Places the conversation in the folder as if it were a project. */
    asProject?: boolean
    /** Declines a step it cannot read. */
    strict?: boolean
    /** Asks nothing but the folder's spelling. */
    trusting?: boolean
  }
  function example(faults: Faults = {}) {
    let program: StandInProgram = { bootMs: 0 }
    const ran: AgentProgramRun[] = []
    const kept = new Map<string, { folder: string | null }>()
    const run = (folder: string | null) => ran.push({ cwd: folder ?? project, ceiling: folder && !faults.unbounded ? dirname(folder) : null })
    let made = 0
    let lastStep: { module: string; epic: string; id: string } | undefined
    const tasks: AgentTasksConformance = {
      start: async (raw, headers) => {
        const vouched = await vouchHost(headers)
        if (!vouched.ok) return { status: 403, body: { ok: false, error: vouched.why } }
        const declined = (why: string) => ({ status: 200, body: { outcome: 'declined', session: null, why } })
        const body = { ...(raw as Record<string, unknown>) }
        if (faults.strict && body.step && !taskStepSchema.safeParse(body.step).success) return declined('That is not a step.')
        let read = agentTaskStartParams.safeParse(body)
        if (!read.success && faults.falls) {
          delete body.folder
          read = agentTaskStartParams.safeParse(body)
        }
        if (!read.success) return declined('That is not a task it can start.')
        let folder: string | null = null
        if (read.data.folder !== undefined && !faults.ignores) {
          const said = taskFolder(read.data.project, read.data.folder)
          if (said.ok) folder = said.folder
          else if (faults.trusting) folder = read.data.folder
          else if (!faults.falls) return declined(said.why)
        }
        const step = faults.misreports ? { module: ID, epic: 'another', id: 'step' } : (read.data.step ?? (faults.remembers ? lastStep : undefined))
        if (read.data.step) lastStep = read.data.step
        const conversation = `conv-${++made}`
        if (faults.asProject && folder) await issuePlaceToken({ module: ID, token: freshPlaceToken(), project: folder, kehikko: null })
        const why = faults.falls && body.folder === undefined ? { why: 'Started in the project instead.' } : {}
        return {
          status: 200,
          body: { ...acceptTask(`h-${made}`, async () => {
            await Bun.sleep(program.bootMs)
            if (program.fails) return { ok: false, why: 'Example CLI is not signed in.' }
            kept.set(conversation, { folder })
            run(folder)
            return { ok: true, conversation }
          }, { module: ID, ...(step ? { step } : {}) }), ...why },
        }
      },
      program: async (behaviour) => {
        program = behaviour
        return () => void (program = { bootMs: 0 })
      },
      step: true,
      folder: {
        worktree: async (where) => {
          const branch = `${where}-${Math.random().toString(36).slice(2, 8)}`
          const folder = where === 'inside' ? join(project, '.kehikot/host/worktrees', branch) : join(dir, 'project-worktrees', branch)
          git(project, 'worktree', 'add', '-q', folder, '-b', branch)
          return { folder, branch, remove: () => { rmSync(folder, { recursive: true, force: true }); git(project, 'worktree', 'prune') } }
        },
        ran: () => ran,
        resume: async (conversation) => {
          const one = kept.get(conversation)
          if (!one) return { ok: false, why: 'It has no such conversation.' }
          if (faults.resumes && one.folder) return (ran.push({ cwd: project, ceiling: dirname(one.folder) }), { ok: true })
          if (one.folder === null) return (run(null), { ok: true })
          if (faults.unasked) return (run(one.folder), { ok: true })
          const said = taskFolder(project, one.folder)
          if (!said.ok) return { ok: false, why: said.why }
          run(said.folder)
          return { ok: true }
        },
      },
    }
    return tasks
  }
  const held = async (faults: Faults | undefined, takes: string[] | null = ['folder'], change: (tasks: AgentTasksConformance) => AgentTasksConformance = (tasks) => tasks) =>
    agentConformance({ manifest: manifest(takes ?? undefined), door: async () => ({ status: 200, body: { result: { tools: [] } } }), project, adopt: async () => ({ said: '', conversation: 'x' }), tasks: change(example(faults)), reportWithinMs: 2000 })
  const failing = async (faults: Faults, ...expected: string[]) => {
    const { failures } = await held(faults)
    for (const one of expected) expect(failures.some((said) => said.startsWith(one))).toBe(true)
    return failures
  }

  test('one that keeps it passes, in both layouts', async () => {
    const { failures, passed } = await held({})
    expect(failures).toEqual([])
    for (const where of ['inside', 'beside']) {
      for (const one of [`runs the program in the folder it is sent, ${where} the project`, `keeps git in that folder, ${where} the project`, `resumes the conversation in its folder, ${where}`, `refuses in words to resume in a folder that is gone, ${where}`, `refuses in words to resume in a folder with nothing of its worktree left in it, ${where}`, `runs nothing for a folder that is no good, ${where}`]) expect(passed).toContain(one)
      expect(passed.filter((one) => one.startsWith(`declines in words a start in a folder that is no good, ${where}`))).toHaveLength(11)
    }
    expect(passed).toContain('takes a start that names a step')
  }, 30_000)
  test('one before 2.117.0 is held to nothing new', async () => {
    const { failures, passed } = await held({}, null, ({ start, program }) => ({ start, program }))
    expect(failures).toEqual([])
    expect(passed.join('\n')).not.toMatch(/folder|step/)
  })
  test('saying it takes a folder and being held to it go together', async () => {
    for (const [takes, change] of [[['folder'], ({ folder: _folder, ...rest }) => rest], [null, (tasks) => tasks]] as [string[] | null, (tasks: AgentTasksConformance) => AgentTasksConformance][]) {
      const { failures } = await held({}, takes, change)
      expect(failures).toHaveLength(1)
      expect(failures[0]).toStartWith('says it takes a folder, and is held to it')
    }
  }, 30_000)
  test('one that runs in the project', async () => {
    await failing({ ignores: true }, 'runs the program in the folder it is sent, inside', 'runs the program in the folder it is sent, beside', 'declines in words a start', 'resumes the conversation in its folder')
  }, 60_000)
  test('one that starts elsewhere when the folder is no good', async () => {
    await failing({ falls: true }, 'declines in words a start in a folder that is no good, inside: one that is not absolute', 'declines in words a start in a folder that is no good, beside: a link', 'runs nothing for a folder that is no good')
  }, 60_000)
  test('one that trusts a spelling', async () => {
    await failing({ trusting: true }, 'declines in words a start in a folder that is no good, inside: a folder of the project with no .git of its own', 'declines in words a start in a folder that is no good, beside: one whose .git names a worktree that does not name it back')
  }, 60_000)
  test('one that resumes in the project, one that does not ask again, one that leaves git unbounded', async () => {
    await failing({ resumes: true }, 'resumes the conversation in its folder, inside', 'refuses in words to resume in a folder that is gone', 'runs nothing in a folder that is gone')
    await failing({ unasked: true }, 'refuses in words to resume in a folder that is gone, beside', 'refuses in words to resume in a folder with nothing of its worktree left in it, inside')
    await failing({ unbounded: true }, 'keeps git in that folder, inside', 'resumes the conversation in its folder, beside')
  }, 60_000)
  test('one that takes the folder for a project', async () => {
    expect(await failing({ asProject: true }, 'never takes the folder for a project, inside', 'never takes the folder for a project, beside')).toHaveLength(2)
  }, 60_000)
  test('one that makes a step up, and one that declines over a step', async () => {
    expect(await failing({ misreports: true }, 'reports no other step')).toHaveLength(2)
    expect(await failing({ remembers: true }, 'reports no other step, after a start whose step cannot be read')).toHaveLength(1)
    await failing({ strict: true }, 'takes a start whose step cannot be read')
  }, 60_000)
})

/* ---------------------------------------------------------------- what a conversation waits for */

describe('waits', () => {
  test('one of three words, and anything else is not said', () => {
    expect([...SESSION_WAITS]).toEqual(['permission', 'answer', 'decision'])
    for (const waits of SESSION_WAITS) expect(sessionFactsSchema.parse({ running: true, working: true, waits })).toEqual({ running: true, working: true, waits })
    for (const waits of [null, true, '', 'Permission', 'plan', ['answer']]) expect(sessionFactsSchema.parse({ running: true, waits })).toEqual({ running: true })
    expect('waits' in sessionFactsSchema.parse({ running: true })).toBe(false)
    expect(sinceOf('sessionField', 'waits')).toBe('2.117.0')
  })
  test('comes with the place a module records', () => {
    const place = { conversation: 'c', epic: 'seam', parts: [], kehikko: null }
    const read = recordedPlaceResult.parse({ ok: true, place: { ...place, facts: { waits: 'permission' } } })
    expect(read.place?.facts).toEqual({ waits: 'permission' })
    expect(recordedPlaceResult.parse({ ok: true, place: { ...place, facts: { waits: 5, running: true } } }).place?.facts).toEqual({ running: true })
  })
})
