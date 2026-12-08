import { describe, expect, test } from 'bun:test'

import {
  AGENT_LINK_ACTS,
  ANSWERS_MORE_METHODS,
  CAPABILITIES,
  CAPABILITY_SINCE,
  CONTENT_SPACES,
  METHODS,
  METHOD_SINCE,
  SERVER_METHODS,
  SERVER_METHOD_SINCE,
  SPACE_EDIT_SAYS,
  contentStamp,
  methodParams,
  needsProject,
  resultSchemaFor,
  serverAskSchema,
  spaceLinkCallRefusal,
  spaceLinkOwnerRefusal,
  spacesLinkResult,
  spacesLinksResult,
  spacesParentResult,
  spacesStatesResult,
  spacesTreeResult,
} from '../src/index.js'

const TOKEN = 'a'.repeat(32)
const AT = '2026-12-08T10:00:00.000Z'

describe('2.132.0 the spaces’ map: methods and capabilities', () => {
  test('reads are under spaces:read, from a page or a server naming its project', () => {
    for (const method of ['spaces.tree', 'spaces.links', 'spaces.states'] as const) {
      expect(METHODS[method]).toBe('spaces:read')
      expect(METHOD_SINCE[method]).toBe('2.132.0')
      expect(SERVER_METHODS).toContain(method)
      expect(SERVER_METHOD_SINCE[method]).toBe('2.132.0')
      expect(needsProject(method)).toBe(true)
      expect(ANSWERS_MORE_METHODS).toContain(method)
      expect(resultSchemaFor(method)).toBeDefined()
    }
    expect(CAPABILITY_SINCE['spaces:read']).toBe('2.132.0')
    expect(CAPABILITIES['spaces:read']).toContain('spaces')
  })

  test('edits are under spaces:links; spaces.link from a server names no project (the token’s), spaces.parent is a page’s only', () => {
    expect(METHODS['spaces.link']).toBe('spaces:links')
    expect(METHODS['spaces.parent']).toBe('spaces:links')
    expect(CAPABILITY_SINCE['spaces:links']).toBe('2.132.0')
    expect(SERVER_METHODS).toContain('spaces.link')
    expect(needsProject('spaces.link')).toBe(false)
    expect(SERVER_METHODS as readonly string[]).not.toContain('spaces.parent')
    expect(serverAskSchema.safeParse({ module: 'kehikot.map', pass: 'p'.repeat(32), method: 'spaces.parent', params: {} }).success).toBe(false)
    expect(serverAskSchema.safeParse({ module: 'kehikot.map', pass: 'p'.repeat(32), method: 'spaces.tree', params: {} }).success).toBe(false)
    expect(serverAskSchema.safeParse({ module: 'kehikot.map', pass: 'p'.repeat(32), project: '/p', method: 'spaces.tree', params: {} }).success).toBe(true)
  })

  test('the change is announced under CONTENT_SPACES', () => {
    expect(CONTENT_SPACES).toBe('spaces')
    const stamp = contentStamp([{ source: 'spaces', epic: null, at: AT }], { sources: [CONTENT_SPACES] })
    expect(stamp).toContain('spaces')
  })
})

describe('2.132.0 shapes', () => {
  test('spaces.tree: the tree at any depth, finished paths', () => {
    const read = spacesTreeResult.parse({ tree: [{ id: 'auth', name: 'Auth', children: [{ id: 'login', name: 'Login', children: [{ id: 'form', name: 'Form' }] }] }], finished: [['auth', 'login']] })
    expect(read.tree[0]!.children[0]!.children[0]!.id).toBe('form')
    expect(spacesTreeResult.parse({ tree: [] }).finished).toEqual([])
  })

  test('spaces.links: provenance, stacked, why; plan edges; off says why', () => {
    const read = spacesLinksResult.parse({
      edges: [
        { key: 'blocks:a>b', from: ['a'], to: ['b'], kind: 'blocks', source: 'link', at: AT, by: { module: 'kehikot.claude', name: 'Claude' }, session: 's1', why: 'API first', stacked: true },
        { key: 'plan:a/x>a/y', from: ['a', 'x'], to: ['a', 'y'], kind: 'blocks', source: 'plan', plan: 'Journeys' },
      ],
    })
    expect(read.edges[0]!.by?.module).toBe('kehikot.claude')
    expect(read.edges[0]!.stacked).toBe(true)
    expect(read.edges[1]!.by).toBeNull()
    expect(read.off).toBeNull()
    expect(spacesLinksResult.safeParse({ edges: [{ key: 'k', from: ['a'], to: ['b'], kind: 'nope', source: 'link' }] }).success).toBe(false)
  })

  test('spaces.states: state, why, watches, parent mark, finished', () => {
    const read = spacesStatesResult.parse({ states: [{ space: ['a'], state: 'blocked', why: 'It waits for B.', watched: 2, parent: 'off', finished: false }] })
    expect(read.states[0]!.parent).toBe('off')
    expect(read.root.parent).toBeNull()
    expect(spacesStatesResult.safeParse({ states: [{ space: ['a'], state: 'sleepy' }] }).success).toBe(false)
    expect(methodParams['spaces.states'].safeParse({ space: ['a', 'b'] }).success).toBe(true)
    expect(methodParams['spaces.states'].safeParse({}).success).toBe(true)
  })

  test('spaces.link params: acts, stacked only with adding a blocks link, token shape', () => {
    const params = methodParams['spaces.link']
    expect(params.safeParse({ act: 'add', from: ['a'], to: ['b'], kind: 'blocks', stacked: true }).success).toBe(true)
    expect(params.safeParse({ act: 'add', from: ['a'], to: ['b'], kind: 'shares', stacked: true }).success).toBe(false)
    expect(params.safeParse({ act: 'remove', from: ['a'], to: ['b'], kind: 'blocks', stacked: false }).success).toBe(false)
    expect(params.safeParse({ act: 'add', from: ['a'], to: ['b'], kind: 'blocks', token: TOKEN, why: 'x' }).success).toBe(true)
    expect(params.safeParse({ act: 'add', from: ['a'], to: ['b'], kind: 'blocks', token: 'short' }).success).toBe(false)
    expect(params.safeParse({ act: 'merge', from: ['a'], to: ['b'], kind: 'blocks' }).success).toBe(false)
    expect(spacesLinkResult.safeParse({ outcome: 'declined', why: '' }).success).toBe(false)
    expect(spacesLinkResult.parse({ outcome: 'changed', key: 'blocks:a>b' }).key).toBe('blocks:a>b')
  })

  test('spaces.parent params: a space or the root ([]), runs', () => {
    const params = methodParams['spaces.parent']
    expect(params.safeParse({ space: [], runs: false }).success).toBe(true)
    expect(params.safeParse({ space: ['a', 'b'], runs: true }).success).toBe(true)
    expect(params.safeParse({ space: ['A!'], runs: true }).success).toBe(false)
    expect(spacesParentResult.parse({ outcome: 'changed', mark: 'off' }).mark).toBe('off')
  })
})

describe('2.132.0 who may edit a link', () => {
  test('a page: the person’s, on a fresh press, with no token', () => {
    expect(spaceLinkCallRefusal({ kind: 'page', pressed: true }, { act: 'keep' })).toBeNull()
    expect(spaceLinkCallRefusal({ kind: 'page', pressed: false }, { act: 'add' })).toBe(SPACE_EDIT_SAYS.noPress)
    expect(spaceLinkCallRefusal({ kind: 'page', pressed: true }, { act: 'add', token: TOKEN })).toBe(SPACE_EDIT_SAYS.pageToken)
  })

  test('a server: an agent’s, for a conversation the host knows, never keep or take back', () => {
    expect(spaceLinkCallRefusal({ kind: 'server', placed: true }, { act: 'add', token: TOKEN })).toBeNull()
    expect(spaceLinkCallRefusal({ kind: 'server', placed: true }, { act: 'add' })).toBe(SPACE_EDIT_SAYS.noToken)
    expect(spaceLinkCallRefusal({ kind: 'server', placed: false }, { act: 'add', token: TOKEN })).toBe(SPACE_EDIT_SAYS.noPlace)
    expect(spaceLinkCallRefusal({ kind: 'server', placed: true }, { act: 'keep', token: TOKEN })).toBe(SPACE_EDIT_SAYS.agentAct)
    expect(spaceLinkCallRefusal({ kind: 'server', placed: true }, { act: 'take-back', token: TOKEN })).toBe(SPACE_EDIT_SAYS.agentAct)
    expect(AGENT_LINK_ACTS).toEqual(['add', 'remove', 'stack', 'unstack'])
  })

  test('an agent never removes the person’s link; take back and keep are for an agent’s', () => {
    const persons = {}
    const agents = { by: { module: 'kehikot.claude', name: 'Claude' } }
    expect(spaceLinkOwnerRefusal('remove', persons, true)).toBe(SPACE_EDIT_SAYS.personsLink)
    expect(spaceLinkOwnerRefusal('remove', agents, true)).toBeNull()
    expect(spaceLinkOwnerRefusal('remove', persons, false)).toBeNull()
    expect(spaceLinkOwnerRefusal('take-back', persons, false)).toBe(SPACE_EDIT_SAYS.notAgents)
    expect(spaceLinkOwnerRefusal('keep', agents, false)).toBeNull()
    expect(spaceLinkOwnerRefusal('add', null, true)).toBeNull()
  })
})
