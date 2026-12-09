import { describe, expect, test } from 'bun:test'

import { spaceMapNodeSchema, spacesStatesResult, spacesTreeResult, spaceStepRowSchema } from '../src/index.js'
import { hostProjectNamed, hostProjectNamedUrls, PROJECT_NAMED_PATH, resolveDoorProject } from '../src/serve/index.js'

const HOST = { KEHIKOT_ORIGIN: 'http://127.0.0.1:4590' }
const ID = 'proj-1234abcd'

/** A fake host that answers `/host/project-named` and `/host/is-project` from one table, and counts what it was asked. */
function fakeHost(answers: Record<string, unknown>, status = 200) {
  const asked: string[] = []
  const fetch = (async (input: string | URL | Request) => {
    const url = new URL(String(input))
    asked.push(`${url.pathname}?${url.searchParams.toString()}`)
    const key = url.searchParams.get('named') ?? url.searchParams.get('path') ?? ''
    if (!(key in answers)) return new Response('no', { status: 404 })
    return new Response(JSON.stringify(answers[key]), { status, headers: { 'content-type': 'application/json' } })
  }) as typeof fetch
  return { fetch, asked }
}

describe('2.134.0 each space’s kehikko in spaces.tree', () => {
  test('a node carries its kehikko, own or from above; an older host’s node reads as null', () => {
    const read = spacesTreeResult.parse({
      tree: [
        { id: 'auth', name: 'Auth', kehikko: { key: 'wide', name: 'Wide', id: 3, own: true }, children: [{ id: 'login', name: 'Login', kehikko: { key: 'wide', name: 'Wide', id: 3, own: false } }] },
        { id: 'ci', name: 'CI' },
      ],
      root: { kehikko: { key: 'main', name: 'Main', id: 1, own: true } },
    })
    expect(read.tree[0]!.kehikko).toEqual({ key: 'wide', name: 'Wide', id: 3, own: true })
    expect(read.tree[0]!.children[0]!.kehikko?.own).toBe(false)
    expect(read.tree[1]!.kehikko).toBeNull()
    expect(read.root.kehikko?.name).toBe('Main')
    expect(read.finished).toEqual([])
  })

  test('a 2.132 answer still parses, and a malformed kehikko is dropped, not fatal', () => {
    const old = spacesTreeResult.parse({ tree: [{ id: 'auth', name: 'Auth', children: [] }], finished: [] })
    /* 2.157.0: Root's sections, none from a host that says none. */
    expect(old.root).toEqual({ kehikko: null, sections: [] })
    expect(old.tree[0]!.kehikko).toBeNull()
    const bad = spaceMapNodeSchema.parse({ id: 'auth', name: 'Auth', kehikko: { key: '../x', own: 'yes' } })
    expect(bad.kehikko).toBeNull()
  })
})

describe('2.134.0 the plans’ steps in spaces.states', () => {
  test('a step not started has no space (a ghost); a started one names its space', () => {
    const read = spacesStatesResult.parse({
      states: [],
      steps: [
        { top: 'auth', module: 'kehikot.plan', id: 'design', title: 'Design', space: ['auth', 'design'], plan: 'Plan', state: 'working', why: 'A conversation is working.' },
        { top: 'auth', module: 'kehikot.plan', id: 'build', title: 'Build', after: ['design'], state: 'blocked', why: 'Waits for Design.' },
      ],
    })
    expect(read.steps[0]!.space).toEqual(['auth', 'design'])
    expect(read.steps[1]!.space).toBeNull()
    expect(read.steps[1]!.after).toEqual(['design'])
  })

  test('an older host’s answer has no steps', () => {
    expect(spacesStatesResult.parse({ states: [] }).steps).toEqual([])
    expect(spaceStepRowSchema.safeParse({ top: 'auth', module: 'kehikot.plan', id: 'x', state: 'nonsense' }).success).toBe(false)
  })
})

describe('2.134.0 a project by its name or id', () => {
  test('asks the starting host’s /host/project-named', () => {
    expect(PROJECT_NAMED_PATH).toBe('/host/project-named')
    expect(hostProjectNamedUrls('My project', HOST)).toEqual(['http://127.0.0.1:4590/host/project-named?named=My%20project'])
  })

  test('a name the host knows is its folder, id and name', async () => {
    const host = fakeHost({ Atlas: { ok: true, project: true, path: '/work/atlas', id: ID, name: 'Atlas' } })
    expect(await hostProjectNamed('Atlas', { env: HOST, fetch: host.fetch })).toEqual({ project: true, path: '/work/atlas', id: ID, name: 'Atlas' })
    expect(await resolveDoorProject('Atlas', { env: HOST, fetch: host.fetch })).toEqual({ ok: true, path: '/work/atlas', id: ID, name: 'Atlas' })
    expect(await resolveDoorProject({ project: 'Atlas' }, { env: HOST, fetch: host.fetch })).toEqual({ ok: true, path: '/work/atlas', id: ID, name: 'Atlas' })
  })

  test('a name the host refuses is refused in its words; an older host (no route) as before', async () => {
    const host = fakeHost({ Two: { ok: true, project: false, why: 'More than one project is called Two; name it by its folder.' } })
    expect(await resolveDoorProject('Two', { env: HOST, fetch: host.fetch })).toEqual({ ok: false, reason: 'not-project', why: 'More than one project is called Two; name it by its folder.' })
    const older = fakeHost({})
    expect(await resolveDoorProject('Atlas', { env: HOST, fetch: older.fetch })).toEqual({ ok: false, reason: 'not-project', why: 'Atlas is not a project open in Kehikot.' })
  })

  test('an answer saying yes without a folder, or of another shape, is no', async () => {
    const host = fakeHost({ A: { ok: true, project: true }, B: { project: true, path: '/b' }, C: { ok: true, project: true, path: 'relative' } })
    for (const named of ['A', 'B', 'C']) expect((await hostProjectNamed(named, { env: HOST, fetch: host.fetch })).project).toBe(false)
  })

  test('an absolute folder still goes to /host/is-project, never by name', async () => {
    const host = fakeHost({ '/work/atlas': { ok: true, project: true, id: ID } })
    const found = await resolveDoorProject('/work/atlas', { env: HOST, fetch: host.fetch, keepMs: 0 })
    expect(found).toEqual({ ok: true, path: '/work/atlas', id: ID })
    expect(host.asked.every((one) => one.startsWith('/host/is-project'))).toBe(true)
  })
})
