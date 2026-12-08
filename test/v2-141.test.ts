import { describe, expect, test } from 'bun:test'

import { MESSAGE, PROTOCOL, activityItemsSchema, activitySetResult, inboxPlaceSchema, placeIsRoot } from '../src/index.js'
import { connect, type MessageSource } from '../src/client/index.js'

/** 2.141.0: a place may name Root (`space: []`), the project itself, as every other space reference does. */

const item = (id: string, more: Record<string, unknown> = {}) => ({ id, state: 'attention', label: id, ...more })

describe('a place of Root', () => {
  test('`space: []` is Root: no epic, no parts; a kehikko may be named', () => {
    expect(activityItemsSchema.safeParse([item('a', { place: { space: [] } })]).success).toBe(true)
    expect(activityItemsSchema.safeParse([item('a', { place: { space: [], kehikko: 'wide' } })]).success).toBe(true)
    expect(activityItemsSchema.safeParse([item('a', { place: { space: [], epic: 'auth' } })]).success).toBe(false)
    expect(activityItemsSchema.safeParse([item('a', { place: { space: [], parts: ['p'] } })]).success).toBe(false)
    /* Every other depth as before: the space's first id is the epic. */
    expect(activityItemsSchema.safeParse([item('a', { place: { epic: 'auth', space: ['auth', 'login', 'errors'] } })]).success).toBe(true)
    expect(activityItemsSchema.safeParse([item('a', { place: { epic: 'other', space: ['auth'] } })]).success).toBe(false)
  })

  test('placeIsRoot says it; a place naming no space is not Root', () => {
    expect(placeIsRoot({ space: [] })).toBe(true)
    expect(placeIsRoot({ space: ['auth'] })).toBe(false)
    expect(placeIsRoot({})).toBe(false)
    expect(placeIsRoot(undefined)).toBe(false)
  })

  test('an Inbox item’s place may say Root by an empty path', () => {
    expect(inboxPlaceSchema.parse({ space: [] }).space).toEqual([])
    expect(inboxPlaceSchema.parse({}).space).toBeUndefined()
  })

  test('a host says it takes one; saying nothing is not saying yes', () => {
    expect(activitySetResult.parse({ outcome: 'taken', taken: 1, roots: true }).roots).toBe(true)
    expect(activitySetResult.parse({ outcome: 'taken', taken: 1 }).roots).toBeUndefined()
  })
})

describe('the client helper, Root places', () => {
  function rig() {
    const listeners = new Set<(ev: MessageEvent) => void>()
    const source: MessageSource = {
      parent: {} as Window,
      addEventListener: (_t, fn) => void listeners.add(fn),
      removeEventListener: (_t, fn) => void listeners.delete(fn),
    }
    const said: any[] = []
    const host = { postMessage: (m: unknown) => void said.push(m) }
    const deliver = (data: unknown) => listeners.forEach((fn) => fn({ data, origin: 'null', source: host } as unknown as MessageEvent))
    const live = connect('kehikot.example', {}, { source })
    live.listen()
    const greet = () => deliver({ type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's', context: { epic: null, project: null, projectPath: '/work/a', theme: 'light' } })
    const sets = () => said.filter((m) => m.type === MESSAGE.REQUEST && m.method === 'activity.set')
    const answer = (n: number, data: Record<string, unknown>) => deliver({ type: MESSAGE.RESPONSE, id: sets()[n].id, ok: true, data })
    return { live, greet, sets, answer }
  }
  const flush = () => new Promise((done) => setTimeout(done, 0))

  test('a host that has not said it takes Root is sent the item without that space (an older host would refuse the list)', async () => {
    const r = rig()
    r.greet()
    r.live.activity([item('a', { place: { space: [], kehikko: 'wide' } }), item('b', { place: { space: [] } }), item('c', { place: { epic: 'x', space: ['x'] } })] as any)
    expect(r.sets()[0].params).toEqual({ items: [item('a', { place: { kehikko: 'wide' } }), item('b'), item('c', { place: { epic: 'x', space: ['x'] } })] })
    r.answer(0, { outcome: 'taken', taken: 3 })
    await flush()
    expect(r.sets()).toHaveLength(1)
  })

  test('one that says so is sent the list again with Root, once; with projects in the same answer, still once', async () => {
    const r = rig()
    r.greet()
    r.live.activity([item('a', { place: { space: [] } })] as any)
    r.answer(0, { outcome: 'taken', taken: 1, roots: true, projects: true })
    await flush()
    expect(r.sets()).toHaveLength(2)
    expect(r.sets()[1].params).toEqual({ items: [item('a', { place: { space: [] } })] })
  })

  test('a list with no Root place is not sent again for it', async () => {
    const r = rig()
    r.greet()
    r.live.activity([item('a', { place: { epic: 'x' } })] as any)
    r.answer(0, { outcome: 'taken', taken: 1, roots: true })
    await flush()
    expect(r.sets()).toHaveLength(1)
  })
})
