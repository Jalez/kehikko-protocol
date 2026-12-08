import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  ANSWERS_MORE_METHODS,
  CALLER_STEP,
  CALLER_STEP_SAYS,
  CAPABILITIES,
  CONTENT_STEP_RECORD,
  LIMITS,
  METHODS,
  METHOD_SINCE,
  PLACE_TOKEN,
  PROTOCOL,
  RECORD_KIND_NAMES,
  SERVER_METHODS,
  SERVER_METHOD_SINCE,
  TOOL_ACT_NAMES,
  callerStepAnswerSchema,
  callerStepOf,
  changeEntry,
  contentChangeSchema,
  doorPlaceSchema,
  doorToolSchema,
  manifestSchema,
  methodParams,
  needsProject,
  nextRecordAt,
  recordAddParams,
  recordAfter,
  recordEntrySchema,
  recordKept,
  recordReadResult,
  recordRowOf,
  resultSchemaFor,
  sectionView,
  sectionsFor,
  sinceOf,
  splitAnswers,
  stepChangeSchema,
  toolsForCaller,
  type DoorPlace,
  type RecordRow,
} from '../src/index.js'
import { askHost, callerTools, recordChange, resolveCallerStep } from '../src/serve/index.js'
import {
  CONFORMANCE_STEP,
  callerStepConformance,
  expectCallerStepConformance,
  expectStepRecordConformance,
  fakeCallerStepHost,
  type CallerStepDoor,
} from '../src/testing/index.js'

/**
 * 2.124.0: a step's record (one timeline any module adds to, kept by the host), the sections contributed beside it
 * by order, and door tools that act on the calling conversation's own step, by its token alone.
 */

const REPO = join(import.meta.dir, '..')
const AT = '2026-12-04T10:00:00.000Z'
const STEP = { module: 'kehikot.plans', epic: 'wide', id: 'wire-it-up' }
const TOKEN = 'a'.repeat(32)
const place = (over: Partial<DoorPlace> = {}): DoorPlace => ({
  token: TOKEN,
  conversation: 'conv-1',
  projectId: 'abcdef01-2345-4678-9abc-def012345678',
  project: '/tmp/project',
  epic: 'wide',
  parts: [],
  kehikko: null,
  step: STEP,
  ...over,
})
const row = (id: string, at: string, over: Partial<RecordRow> = {}): RecordRow => ({ id, at, by: { module: 'kehikot.agent' }, kind: 'note', text: id, ...over })

describe('the version', () => {
  test('is 2.124.0, and PROTOCOL is still 2', () => {
    expect(PROTOCOL).toBe(2)
    const changelog = readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')
    expect(changelog).toContain('## 2.124.0')
    expect(changelog.indexOf('## 2.124.0')).toBeGreaterThanOrEqual(changelog.indexOf(`## ${JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version}`))
  })
})

describe('record.add and record.read, the methods', () => {
  test('add is under steps:record, read under steps:read; a page and a server ask both, and a server names its project', () => {
    expect(METHODS['record.add']).toBe('steps:record')
    expect(METHODS['record.read']).toBe('steps:read')
    for (const method of ['record.add', 'record.read'] as const) {
      expect(SERVER_METHODS).toContain(method)
      expect(needsProject(method)).toBe(true)
      expect(METHOD_SINCE[method]).toBe('2.124.0')
      expect(SERVER_METHOD_SINCE[method]).toBe('2.124.0')
    }
    expect(CAPABILITIES['steps:record']).toContain("step's record")
    expect(sinceOf('capability', 'steps:record')).toBe('2.124.0')
  })
  test('said in answersMore, never in answers (hello.answers is frozen at 64)', () => {
    expect(ANSWERS_MORE_METHODS as readonly string[]).toEqual(expect.arrayContaining(['record.add', 'record.read']))
    expect(splitAnswers(['steps.list', 'record.add', 'record.read'])).toEqual({ answers: ['steps.list'], answersMore: ['record.add', 'record.read'] })
  })
  test('their params and answers are the record’s schemas', () => {
    expect(methodParams['record.add'].safeParse({ step: STEP, kind: 'note', text: 'Looked at it.' }).success).toBe(true)
    expect(methodParams['record.add'].safeParse({ kind: 'note', text: 'no step' }).success).toBe(false)
    expect(methodParams['record.read'].safeParse({ step: STEP, since: AT }).success).toBe(true)
    expect(methodParams['record.read'].safeParse({ step: { ...STEP, id: '../x' } }).success).toBe(false)
    expect(resultSchemaFor('record.read')).toBe(recordReadResult)
  })
  test('content.changed has a source of its own', () => {
    expect(CONTENT_STEP_RECORD).toBe('step-record')
    expect(contentChangeSchema.safeParse({ source: CONTENT_STEP_RECORD, epic: 'wide', at: AT }).success).toBe(true)
  })
})

describe('a row, as a module writes it', () => {
  test('every kind the issue names', () => {
    expect(RECORD_KIND_NAMES).toEqual(['said', 'did', 'changed', 'note', 'link', 'state'])
  })
  test('text is one line, as it is read: two lines, or a mark that turns the reading round, are refused, never cut', () => {
    expect(recordEntrySchema.safeParse({ kind: 'note', text: 'two\nlines' }).success).toBe(false)
    expect(recordEntrySchema.safeParse({ kind: 'note', text: 'evil‮txt' }).success).toBe(false)
    expect(recordEntrySchema.safeParse({ kind: 'note', text: 'x'.repeat(LIMITS.RECORD_TEXT + 1) }).success).toBe(false)
  })
  test('text is text: what looks like markup is kept as written, for a host to draw as text', () => {
    expect(recordEntrySchema.parse({ kind: 'note', text: '<b>Linked</b> [!81](javascript:x)' }).text).toBe('<b>Linked</b> [!81](javascript:x)')
  })
  test('more keeps its line breaks; a link names its ref; only a changed row is taken back', () => {
    expect(recordEntrySchema.parse({ kind: 'did', text: 'Ran the tests', more: 'a\nb' }).more).toBe('a\nb')
    expect(recordEntrySchema.safeParse({ kind: 'link', text: 'Linked the change' }).success).toBe(false)
    expect(recordEntrySchema.safeParse({ kind: 'link', text: 'Linked the change', ref: '!81' }).success).toBe(true)
    expect(recordEntrySchema.safeParse({ kind: 'note', text: 'n', takeBack: { op: 'x' } }).success).toBe(false)
    expect(recordEntrySchema.safeParse({ kind: 'changed', text: 'Ticked it', takeBack: { op: 'untick:1' } }).success).toBe(true)
    expect(recordEntrySchema.safeParse({ kind: 'changed', text: 'Ticked it', takeBack: { op: 'has space' } }).success).toBe(false)
  })
  test('record.add takes the step, an optional token, and the row', () => {
    const read = recordAddParams.parse({ step: STEP, token: TOKEN, kind: 'said', text: 'You asked for a fix.', person: true })
    expect(read).toMatchObject({ step: STEP, token: TOKEN, kind: 'said', person: true })
    expect(recordAddParams.safeParse({ step: STEP, token: 'short', kind: 'note', text: 'n' }).success).toBe(false)
    /* Spelled apart from door.ts to keep the import graph acyclic: the same rule. */
    for (const token of [TOKEN, 'a'.repeat(21), 'a'.repeat(64), 'a'.repeat(65), 'with space and more chars']) {
      expect(recordAddParams.safeParse({ step: STEP, token, kind: 'note', text: 'n' }).success).toBe(PLACE_TOKEN.test(token))
    }
  })
})

describe('a record, as a host keeps and answers it', () => {
  test('a row is stamped: id, at, the caller as by.module, the token’s session over the module’s word', () => {
    const kept = recordRowOf({ kind: 'said', text: 'Fixed it.', session: 'said-by-module', person: true }, { id: 'r1', at: AT, module: 'kehikot.agent', session: 'from-token' })
    expect(kept).toEqual({ id: 'r1', at: AT, by: { module: 'kehikot.agent', session: 'from-token', person: true }, kind: 'said', text: 'Fixed it.' })
    expect(recordRowOf({ kind: 'note', text: 'n', session: 'mine' }, { id: 'r2', at: AT, module: 'kehikot.agent' }).by.session).toBe('mine')
  })
  test('at strictly grows within a record, so since never skips a row', () => {
    const now = new Date(AT)
    expect(nextRecordAt(null, now)).toBe(AT)
    expect(nextRecordAt(AT, now)).toBe('2026-12-04T10:00:00.001Z')
    expect(nextRecordAt('2026-12-04T11:00:00.000Z', now)).toBe('2026-12-04T11:00:00.001Z')
    expect(nextRecordAt('2026-12-04T09:00:00.000Z', now)).toBe(AT)
  })
  test('since answers only the later rows; past the page, more', () => {
    const rows = [row('a', '2026-12-04T10:00:00.000Z'), row('b', '2026-12-04T10:00:00.001Z'), row('c', '2026-12-04T10:00:00.002Z')]
    expect(recordAfter(rows).rows.map((one) => one.id)).toEqual(['a', 'b', 'c'])
    expect(recordAfter(rows, '2026-12-04T10:00:00.000Z').rows.map((one) => one.id)).toEqual(['b', 'c'])
    expect(recordAfter(rows, null, 2)).toEqual({ rows: rows.slice(0, 2), more: true })
    expect(recordKept(rows, 2).map((one) => one.id)).toEqual(['b', 'c'])
  })
  test('read one row at a time: a kind a later version added, or a bad optional field, costs that row or that field only', () => {
    const read = recordReadResult.parse({
      rows: [row('a', AT), { ...row('b', AT), kind: 'later-kind' }, { ...row('c', AT), more: 'bad‮', takeBack: { op: 'no spaces allowed' } }],
      more: 'yes',
      beside: 1,
    })
    expect(read.rows.map((one) => one.id)).toEqual(['a', 'c'])
    expect(read.rows[1]!.more).toBeUndefined()
    expect(read.rows[1]!.takeBack).toBeUndefined()
    expect(read.more).toBe(false)
    expect(recordReadResult.parse({}).rows).toEqual([])
  })
})

describe('sections beside the record, contributed and laid out by order', () => {
  const base = { kind: 'kehikot.module', protocol: 2, id: 'kehikot.vc', name: 'VC', entry: '/app', partless: 'No parts.', modes: [{ id: 'main', label: 'Main' }] }
  test('a manifest says them at the top level; one that does not parse is dropped, the rest kept', () => {
    const parsed = manifestSchema.parse({
      ...base,
      sections: [
        { id: 'version-control', order: 20, title: 'Version control', view: '/app?view=vc&step={step}&epic={epic}' },
        { id: 'version-control', order: 21, title: 'Twice', view: '/app?step={step}' },
        { id: 'no-step', order: 5, title: 'No step', view: '/app?view=x' },
        { id: 'elsewhere', order: 5, title: 'Elsewhere', view: 'https://example.com/?{step}' },
        { id: 'markup', order: 5, title: 'Two\nlines', view: '/app?step={step}' },
      ],
    })
    expect(parsed.sections?.map((one) => one.id)).toEqual(['version-control'])
    expect(parsed.sections?.[0]?.for).toBe('step')
  })
  test('a sections that is no list costs the manifest nothing', () => {
    expect(manifestSchema.parse({ ...base, sections: 'yes' }).sections).toBeUndefined()
    expect(manifestSchema.parse(base).sections).toBeUndefined()
  })
  test('laid out by order, then module, then id; a section for another place is not shown here', () => {
    const view = '/app?step={step}'
    const laid = sectionsFor('step', [
      { id: 'kehikot.links', sections: [{ id: 'links', for: 'step', order: 30, title: 'Links', view }] },
      { id: 'kehikot.b', sections: [{ id: 'turn', for: 'step', order: 10, title: 'Whose turn', view }] },
      { id: 'kehikot.a', sections: [{ id: 'z', for: 'step', order: 15, title: 'Done when', view }, { id: 'a', for: 'step', order: 15, title: 'Also 15', view }] },
      { id: 'kehikot.none' },
    ])
    expect(laid.map((one) => `${one.order} ${one.module} ${one.id}`)).toEqual(['10 kehikot.b turn', '15 kehikot.a a', '15 kehikot.a z', '30 kehikot.links links'])
  })
  test('its view is filled for one step, URL-encoded', () => {
    expect(sectionView('/app?step={step}&epic={epic}&from={provider}', { module: 'kehikot.plans', epic: 'wide', id: 'a&b' })).toBe('/app?step=a%26b&epic=wide&from=kehikot.plans')
  })
})

describe('the place a token names, and the tool’s mark', () => {
  test('a place carries the step its conversation was started for; a bad one reads as absent, never the place', () => {
    expect(doorPlaceSchema.parse(place()).step).toEqual(STEP)
    expect(doorPlaceSchema.parse({ ...place(), step: { module: 'x', epic: '../', id: '' } }).step).toBeUndefined()
    expect(doorPlaceSchema.parse({ ...place(), step: null }).step).toBeNull()
  })
  test('a tool says acts: caller-step; a word a later version adds reads as absent', () => {
    expect(TOOL_ACT_NAMES).toEqual([CALLER_STEP, 'caller-draft', 'caller-space'])
    expect(doorToolSchema.parse({ name: 't', acts: 'caller-step' }).acts).toBe('caller-step')
    expect(doorToolSchema.parse({ name: 't', acts: 'caller-kehikko' }).acts).toBeUndefined()
  })
})

describe('THE RULE: a caller-step tool acts on the token’s step alone', () => {
  test('no place, or a place with no step: refused in words', () => {
    expect(callerStepOf(null, {})).toEqual({ ok: false, refused: 'no-place', why: CALLER_STEP_SAYS.noPlace })
    expect(callerStepOf(place({ step: null }), {})).toEqual({ ok: false, refused: 'no-step', why: CALLER_STEP_SAYS.noStep })
    expect(callerStepOf(place({ step: undefined }), {})).toMatchObject({ refused: 'no-step' })
  })
  test('another step named in the call, however it is named: refused in words', () => {
    for (const args of [{ step: { ...STEP, id: 'other' } }, { step: 'other' }, { step: { ...STEP, module: 'kehikot.else' } }, { epic: 'other-epic' }, { step: 42 }]) {
      expect(callerStepOf(place(), args)).toEqual({ ok: false, refused: 'not-yours', why: CALLER_STEP_SAYS.notYours(STEP) })
    }
  })
  test('the token’s own step, named or not, is acted on', () => {
    const ok = { ok: true, step: STEP, project: '/tmp/project', conversation: 'conv-1', token: TOKEN }
    expect(callerStepOf(place(), {})).toEqual(ok)
    expect(callerStepOf(place(), { step: STEP, epic: 'wide' })).toEqual(ok)
    expect(callerStepOf(place(), { step: STEP.id, epic: null })).toEqual(ok)
  })
  test('listed only to a caller whose place has a step', () => {
    const tools = [{ name: 'a' }, { name: 'mine', acts: CALLER_STEP }, { name: 'b', acts: 'later' }]
    expect(toolsForCaller(tools, place()).map((one) => one.name)).toEqual(['a', 'mine', 'b'])
    expect(toolsForCaller(tools, place({ step: null })).map((one) => one.name)).toEqual(['a', 'b'])
    expect(toolsForCaller(tools, null).map((one) => one.name)).toEqual(['a', 'b'])
  })
  test('a change is one record row: changed, what it was, with its Take back', () => {
    const change = stepChangeSchema.parse({ id: 'c1', module: 'kehikot.plans', what: 'Ticked “tests pass”', at: AT, by: { module: 'kehikot.agent', session: 'conv-1' }, takeBack: { op: 'untick:c1' } })
    expect(changeEntry(change)).toEqual({ kind: 'changed', text: 'Ticked “tests pass”', takeBack: { op: 'untick:c1' }, session: 'conv-1' })
    expect(recordEntrySchema.safeParse(changeEntry(change)).success).toBe(true)
    expect(stepChangeSchema.safeParse({ ...change, what: 'two\nlines' }).success).toBe(false)
  })
})

/* ------------------------------------------------------------------------ *
 * A door, held to the conformance
 * ------------------------------------------------------------------------ */

const ID = 'kehikot.example'
type Tool = { name: string; acts?: string; inputSchema: { type: 'object'; properties: Record<string, unknown> } }
const TOOLS: Tool[] = [
  { name: 'plain_tool', inputSchema: { type: 'object', properties: {} } },
  { name: 'note_my_step', acts: CALLER_STEP, inputSchema: { type: 'object', properties: { text: { type: 'string' } } } },
]
const reply = (text: string, isError: boolean, structuredContent?: unknown) => ({ status: 200, body: { jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text }], isError, ...(structuredContent ? { structuredContent } : {}) } } })

/** A door written with the /serve helpers, as a module would. `wrong` breaks one rule, for the conformance to catch. */
const doorWith = (wrong?: 'lists-to-all' | 'acts-on-args' | 'mute' | 'unmarked'): CallerStepDoor => async (_method, _path, query, body) => {
  const rpc = body as { method?: string; params?: { name?: string; arguments?: Record<string, unknown> } }
  if (rpc.method === 'tools/list') {
    const tools = wrong === 'unmarked' ? TOOLS.map(({ acts: _acts, ...rest }) => rest) : TOOLS
    return { status: 200, body: { jsonrpc: '2.0', id: 1, result: { tools: wrong === 'lists-to-all' ? tools : await callerTools(TOOLS, query).then((kept) => tools.filter((one) => kept.some((k) => k.name === one.name))) } } }
  }
  if (rpc.method === 'tools/call' && rpc.params?.name === 'note_my_step') {
    const args = rpc.params.arguments ?? {}
    const mine = await resolveCallerStep(query, wrong === 'acts-on-args' ? {} : args)
    if (!mine.ok) return wrong === 'mute' ? reply('No.', true) : reply(mine.why, true)
    const step = wrong === 'acts-on-args' && args.step && typeof args.step === 'object' ? (args.step as typeof mine.step) : mine.step
    const change = { id: 'c1', module: ID, what: `Noted: ${String(args.text ?? '')}`, at: new Date().toISOString(), by: { module: ID, ...(mine.conversation ? { session: mine.conversation } : {}) }, takeBack: { op: 'unnote:c1' } }
    const row = await recordChange({ ...mine, step }, change, { module: ID })
    return reply('Noted.', false, { step, change, row })
  }
  return reply('No such tool.', true)
}

describe('expectCallerStepConformance', () => {
  test('a door written with the helpers meets it, and records on its caller’s step with the token', async () => {
    await expectCallerStepConformance({ door: doorWith(), tools: ['note_my_step'], args: { note_my_step: { text: 'looked' } } })
  })
  test('a door that lists the tool to everyone fails it', async () => {
    const { failures } = await callerStepConformance({ door: doorWith('lists-to-all'), tools: ['note_my_step'] })
    expect(failures.join('\n')).toContain('lists caller-step tools only to a caller with a step')
  })
  test('a door that acts on the step the call names fails it', async () => {
    const { failures } = await callerStepConformance({ door: doorWith('acts-on-args'), tools: ['note_my_step'], args: { note_my_step: { text: 'x' } } })
    expect(failures.join('\n')).toContain('refuses a step object not on the token')
  })
  test('a door that refuses without saying why fails it', async () => {
    const { failures } = await callerStepConformance({ door: doorWith('mute'), tools: ['note_my_step'] })
    expect(failures.some((one) => one.includes('in words'))).toBe(true)
  })
  test('a tool listed without its mark fails it', async () => {
    const { failures } = await callerStepConformance({ door: doorWith('unmarked'), tools: ['note_my_step'] })
    expect(failures.join('\n')).toContain('marks note_my_step acts: caller-step')
  })
  test('it puts the environment back', async () => {
    const had = process.env.KEHIKOT_ORIGINS
    await callerStepConformance({ door: doorWith(), tools: ['note_my_step'] })
    expect(process.env.KEHIKOT_ORIGINS).toBe(had)
  })
})

describe('a host’s record, held to the conformance (the stand-in host first)', () => {
  let host: Awaited<ReturnType<typeof fakeCallerStepHost>>
  const had = { origins: process.env.KEHIKOT_ORIGINS, host: process.env.KEHIKOT_HOST }
  beforeEach(async () => {
    host = await fakeCallerStepHost()
    process.env.KEHIKOT_ORIGINS = host.origin
    process.env.KEHIKOT_HOST = host.origin
  })
  afterEach(async () => {
    if (had.origins === undefined) delete process.env.KEHIKOT_ORIGINS
    else process.env.KEHIKOT_ORIGINS = had.origins
    if (had.host === undefined) delete process.env.KEHIKOT_HOST
    else process.env.KEHIKOT_HOST = had.host
    await host.close()
  })
  const ask = (method: 'record.add' | 'record.read') => async (params: Record<string, unknown>) => {
    const said = await askHost(method, params, { module: ID, project: host.project })
    if (!said.ok) throw new Error(said.why)
    return said.data
  }
  test('the stand-in host meets it', async () => {
    await expectStepRecordConformance({ add: ask('record.add'), read: ask('record.read'), step: CONFORMANCE_STEP, otherToken: host.tokens.none })
  })
  test('a row with the token of the step’s own conversation is stamped with that conversation', async () => {
    const added = await ask('record.add')({ step: CONFORMANCE_STEP, token: host.tokens.step, kind: 'said', text: 'You asked for a fix.', person: true })
    expect(added).toMatchObject({ outcome: 'added' })
    const read = (await ask('record.read')({ step: CONFORMANCE_STEP })) as { rows: RecordRow[] }
    expect(read.rows.at(-1)?.by).toEqual({ module: ID, session: 'conversation-with-step', person: true })
  })
  test('the door helpers: listed and resolved from the host’s place for the token', async () => {
    const tools = [{ name: 'a' }, { name: 'mine', acts: CALLER_STEP }]
    expect((await callerTools(tools, new URLSearchParams({ 'kehikot-place': host.tokens.step }))).map((one) => one.name)).toEqual(['a', 'mine'])
    expect((await callerTools(tools, new URLSearchParams({ 'kehikot-place': host.tokens.none }))).map((one) => one.name)).toEqual(['a'])
    expect((await callerTools(tools, null)).map((one) => one.name)).toEqual(['a'])
    /* A conversation placed afterwards passes its key as placeToken: resolved the same, though never listed by URL. */
    expect(await resolveCallerStep(null, { placeToken: host.tokens.step })).toMatchObject({ ok: true, step: CONFORMANCE_STEP })
    expect(await resolveCallerStep(new URLSearchParams({ 'kehikot-place': host.tokens.unknown }), {})).toMatchObject({ ok: false, refused: 'no-place' })
  })
  test('a tool’s answer parses as callerStepAnswerSchema', () => {
    expect(callerStepAnswerSchema.parse({ step: STEP, row: null }).change).toBeUndefined()
  })
})
