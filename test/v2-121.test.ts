import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  ANSWERS_MORE_METHODS,
  ANSWERS_METHODS,
  BLOCKS_MEANS,
  LIMITS,
  MAP_TOOL_NAMES,
  METHODS,
  METHOD_SINCE,
  NOTES_VERSION,
  PROTOCOL,
  SHARES_MEANS,
  SPACE_STATE_NAMES,
  SPACE_STATE_WORDS,
  STATE_ICONS,
  flowPlaceKey,
  flowRefusal,
  kehikkoFlowsFileSchema,
  linkKey,
  linkRefusal,
  mapLine,
  normalLink,
  sharesOf,
  spaceLinksFileSchema,
  spaceStateOf,
  startNotes,
  summaryStateOf,
  threadsOf,
  type LinkAsk,
  type SpaceNode,
  type ThreadMessage,
} from '../src/index.js'
import { agentViewConformance, expectAgentConformance, type ShownAgentView } from '../src/testing/index.js'

/**
 * 2.121.0: links between spaces, a space's state on the Spaces Map, kehikko flows, threads derived from messages,
 * the agent-tasks view contract and notes 13. Additive: no method, nothing refused that was taken before.
 */

const REPO = join(import.meta.dir, '..')
const AT = '2026-12-04T10:00:00.000Z'

const node = (id: string, name: string, children: SpaceNode[] = []): SpaceNode => ({ id, name, children })
const TREE: SpaceNode[] = [
  node('auth', 'Auth', [node('login', 'Login', [node('form', 'Form UI')]), node('store', 'Session store'), node('docs', 'Docs')]),
  node('ci', 'CI', [node('release', 'Release')]),
]
const blocks = (from: string[], to: string[]): LinkAsk => ({ from, to, kind: 'blocks' })
const shares = (from: string[], to: string[]): LinkAsk => ({ from, to, kind: 'shares' })

describe('the version', () => {
  test('is in the CHANGELOG, PROTOCOL is still 2, and running sessions are told the map once', () => {
    expect(PROTOCOL).toBe(2)
    expect(readFileSync(join(REPO, 'CHANGELOG.md'), 'utf8')).toContain('## 2.121.0')
    expect(NOTES_VERSION).toBeGreaterThanOrEqual(13)
  })

  test('adds no method: the greeting says what it said, and answersMore is unchanged', () => {
    expect(ANSWERS_METHODS.length).toBe(64)
    /* What this version said: steps.status alone. Later versions add after it (2.124.0: the record), none in 2.121. */
    expect(ANSWERS_MORE_METHODS[0]).toBe('steps.status')
    expect(ANSWERS_MORE_METHODS.filter((method) => METHOD_SINCE[method] <= '2.121.0')).toEqual(['steps.status'])
    expect(Object.keys(METHODS)).toEqual([...ANSWERS_METHODS, ...ANSWERS_MORE_METHODS])
  })
})

describe('the links file, read one link at a time', () => {
  test('a link that does not read costs itself, never the file', () => {
    const read = spaceLinksFileSchema.parse({
      version: 1,
      links: [
        { from: ['auth', 'store'], to: ['auth', 'login'], kind: 'blocks', at: AT },
        { from: ['auth'], to: ['ci'], kind: 'waits-on', at: AT },
        { from: 'auth', to: ['ci'], kind: 'shares', at: AT },
        { from: ['auth', 'docs'], to: ['ci'], kind: 'shares', at: AT, by: { module: 'kehikot.claude', name: 'Claude' } },
        { from: ['auth'], to: ['ci'], kind: 'shares', at: AT, by: { module: 'NOT A MODULE' } },
      ],
    })
    expect(read.links.map((one) => linkKey(one))).toEqual(['blocks:auth/store>auth/login', 'shares:auth/docs>ci', 'shares:auth>ci'])
    expect(read.links[1]!.by).toEqual({ module: 'kehikot.claude', name: 'Claude' })
    expect(read.links[2]!.by).toBeUndefined()
  })

  test('a file of another version, or no file shape at all, does not parse', () => {
    expect(spaceLinksFileSchema.safeParse({ version: 2, links: [] }).success).toBe(false)
    expect(spaceLinksFileSchema.safeParse([]).success).toBe(false)
    expect(spaceLinksFileSchema.parse({ version: 1, links: 'nope' }).links).toEqual([])
  })

  test('is read to LIMITS.SPACE_LINKS', () => {
    const links = Array.from({ length: LIMITS.SPACE_LINKS + 5 }, () => ({ from: ['auth'], to: ['ci'], kind: 'shares', at: AT }))
    expect(spaceLinksFileSchema.parse({ version: 1, links }).links).toHaveLength(LIMITS.SPACE_LINKS)
  })

  test('a shares link is one link whichever way round', () => {
    expect(normalLink(shares(['ci'], ['auth']))).toEqual(shares(['auth'], ['ci']))
    expect(linkKey(shares(['ci'], ['auth']))).toBe(linkKey(shares(['auth'], ['ci'])))
    expect(linkKey(blocks(['ci'], ['auth']))).not.toBe(linkKey(blocks(['auth'], ['ci'])))
  })
})

describe('linkRefusal', () => {
  const none = { edges: [] }

  test('names the loop a blocks link would close', () => {
    expect(linkRefusal([blocks(['auth', 'login'], ['auth', 'docs'])], none, TREE, blocks(['auth', 'docs'], ['auth', 'login']))).toBe(
      'That would make a loop: Login waits for Docs, which waits for Login. Nothing was linked.',
    )
    const chain = [blocks(['auth', 'login'], ['auth', 'store']), blocks(['auth', 'store'], ['ci', 'release'])]
    expect(linkRefusal(chain, none, TREE, blocks(['ci', 'release'], ['auth', 'login']))).toBe(
      'That would make a loop: Login waits for Release, which waits for Session store, which waits for Login. Nothing was linked.',
    )
  })

  test('looks for the loop over the links and the plans’ order together', () => {
    const plans = { edges: [{ from: ['auth', 'store'], to: ['auth', 'login'] }] }
    expect(linkRefusal([], plans, TREE, blocks(['auth', 'login'], ['auth', 'store']))).toContain('That would make a loop: Session store waits for Login, which waits for Session store.')
    expect(linkRefusal([], plans, TREE, blocks(['auth', 'login'], ['ci']))).toBeNull()
  })

  test('a shares link closes no loop', () => {
    expect(linkRefusal([blocks(['auth', 'login'], ['auth', 'docs'])], none, TREE, shares(['auth', 'docs'], ['auth', 'login']))).toBeNull()
  })

  test('refuses a space and one it holds or is held by, and itself', () => {
    expect(linkRefusal([], none, TREE, blocks(['auth'], ['auth', 'login', 'form']))).toBe('A space cannot block a space it holds or is held by.')
    expect(linkRefusal([], none, TREE, blocks(['auth', 'login', 'form'], ['auth']))).toBe('A space cannot block a space it holds or is held by.')
    expect(linkRefusal([], none, TREE, shares(['auth', 'login'], ['auth']))).toContain('holds or is held by')
    expect(linkRefusal([], none, TREE, blocks(['ci'], ['ci']))).toBe('A space cannot link to itself.')
  })

  test('refuses the same link again, a shares link either way round', () => {
    expect(linkRefusal([blocks(['auth'], ['ci'])], none, TREE, blocks(['auth'], ['ci']))).toBe('Already linked so; nothing changed.')
    expect(linkRefusal([shares(['auth'], ['ci'])], none, TREE, shares(['ci'], ['auth']))).toBe('Already linked so; nothing changed.')
    expect(linkRefusal([shares(['auth'], ['ci'])], none, TREE, blocks(['ci'], ['auth']))).toBeNull()
  })

  test('refuses a space the tree does not have', () => {
    expect(linkRefusal([], none, TREE, blocks(['auth', 'nope'], ['ci']))).toBe('There is no space auth/nope in this project.')
  })

  test('sends two steps of one plan back to the plan', () => {
    const plans = {
      edges: [],
      steps: [
        { space: ['auth', 'login'], plan: 'kehikot.journeys/auth', said: "Auth's plan in Journeys", tool: 'set_dependency' },
        { space: ['auth', 'store'], plan: 'kehikot.journeys/auth', said: "Auth's plan in Journeys", tool: 'set_dependency' },
        { space: ['ci', 'release'], plan: 'kehikot.journeys/ci', said: "CI's plan in Journeys" },
      ],
    }
    expect(linkRefusal([], plans, TREE, blocks(['auth', 'login'], ['auth', 'store']))).toBe(
      "Login and Session store are both steps of Auth's plan in Journeys; their order is the plan's. Change it there (set_dependency).",
    )
    expect(linkRefusal([], plans, TREE, shares(['auth', 'login'], ['auth', 'store']))).toBeNull()
    expect(linkRefusal([], plans, TREE, blocks(['auth', 'login'], ['ci', 'release']))).toBeNull()
  })

  test('holds the limits', () => {
    const into = Array.from({ length: LIMITS.SPACE_BLOCKS_INTO }, () => blocks(['ci'], ['auth', 'docs']))
    expect(linkRefusal(into.map((one, at) => ({ ...one, from: at % 2 ? ['ci'] : ['ci', 'release'] })), none, TREE, blocks(['auth', 'store'], ['auth', 'docs']))).toBe(
      `Docs waits for ${LIMITS.SPACE_BLOCKS_INTO} spaces already, the most it may.`,
    )
    const full = Array.from({ length: LIMITS.SPACE_LINKS }, () => shares(['auth'], ['ci']))
    expect(linkRefusal(full, none, TREE, blocks(['auth', 'store'], ['auth', 'docs']))).toContain(`${LIMITS.SPACE_LINKS} links already`)
  })
})

describe('sharesOf', () => {
  test('a link at either end, then the siblings, each once; a top-level space has no siblings that share', () => {
    expect(sharesOf(TREE, [shares(['auth', 'docs'], ['ci', 'release'])], ['auth', 'docs'])).toEqual([
      { space: ['ci', 'release'], how: 'link' },
      { space: ['auth', 'login'], how: 'sibling' },
      { space: ['auth', 'store'], how: 'sibling' },
    ])
    expect(sharesOf(TREE, [shares(['auth', 'docs'], ['ci', 'release'])], ['ci', 'release'])).toEqual([{ space: ['auth', 'docs'], how: 'link' }])
    expect(sharesOf(TREE, [], ['auth'])).toEqual([])
  })

  test('a sibling linked too is said as a link; a link to a space the tree lost is left out', () => {
    expect(sharesOf(TREE, [shares(['auth', 'login'], ['auth', 'store']), shares(['auth', 'login'], ['gone'])], ['auth', 'login'])).toEqual([
      { space: ['auth', 'store'], how: 'link' },
      { space: ['auth', 'docs'], how: 'sibling' },
    ])
  })

  test('shares means the same everywhere, and never makes anything wait', () => {
    expect(SHARES_MEANS).toContain('kept informed of each other')
    expect(SHARES_MEANS).toContain('never makes anything wait')
    expect(mapLine('kehikko')).toContain(SHARES_MEANS)
    expect(mapLine('kehikko')).toContain(BLOCKS_MEANS)
  })
})

describe('spaceStateOf', () => {
  test('the sessions first, then the step, then the links', () => {
    expect(spaceStateOf({ sessions: ['working', 'waits'], turn: 'done', waitsFor: ['Docs'] }).state).toBe('you')
    expect(spaceStateOf({ sessions: ['working'], turn: 'blocked', waitsFor: ['Docs'] }).state).toBe('working')
    expect(spaceStateOf({ sessions: [], turn: 'done', waitsFor: ['Docs'] }).state).toBe('done')
    expect(spaceStateOf({ sessions: [], merged: true, waitsFor: ['Docs'] }).state).toBe('done')
    expect(spaceStateOf({ sessions: [], turn: 'you', waitsFor: [] }).state).toBe('you')
    expect(spaceStateOf({ sessions: [], turn: 'agent', waitsFor: [] }).state).toBe('working')
    expect(spaceStateOf({ sessions: [], turn: 'blocked', waitsFor: [] }).state).toBe('blocked')
    expect(spaceStateOf({ sessions: [], turn: 'aside', waitsFor: [] }).state).toBe('idle')
    expect(spaceStateOf({ sessions: [], turn: 'idle', waitsFor: ['Docs'] })).toEqual({ state: 'blocked', why: 'It waits for Docs.' })
    expect(spaceStateOf({ sessions: [], turn: 'idle', waitsFor: [] }).state).toBe('ready')
    expect(spaceStateOf({ sessions: [], freed: true, waitsFor: [] }).state).toBe('ready')
    expect(spaceStateOf({ sessions: [], waitsFor: [] }).state).toBe('idle')
  })

  test('missing facts never make a space done nor free it', () => {
    for (const sessions of [['unknown'], ['asleep'], []] as const) {
      expect(spaceStateOf({ sessions, waitsFor: ['Docs'] }).state).toBe('blocked')
      expect(spaceStateOf({ sessions, waitsFor: [] }).state).not.toBe('done')
    }
  })

  test('a folded space is said by its worst sub-space', () => {
    expect(summaryStateOf(['done', 'blocked', 'you'])).toBe('you')
    expect(summaryStateOf(['done', 'working', 'blocked'])).toBe('working')
    expect(summaryStateOf(['done', 'done'])).toBe('done')
    expect(summaryStateOf(['done', 'blocked'])).toBe('blocked')
    expect(summaryStateOf([])).toBe('idle')
  })

  test('every state has an icon and a word, and the icons are Lucide names', () => {
    for (const state of SPACE_STATE_NAMES) {
      expect(STATE_ICONS[state]).toMatch(/^[a-z][a-z-]+$/)
      expect(SPACE_STATE_WORDS[state].length).toBeGreaterThan(0)
    }
    expect(STATE_ICONS).toEqual({ you: 'circle-help', done: 'check', working: 'activity', blocked: 'lock', ready: 'play', idle: 'pause' })
  })
})

describe('kehikko flows', () => {
  test('the file is read one place and one entry at a time', () => {
    const read = kehikkoFlowsFileSchema.parse({
      version: 1,
      places: {
        '': { kehikot: ['plan', 'plan', 'design'], hands: [] },
        'auth/login': { kehikot: ['dev', 'Not A Key', 'review'], hands: [{ from: 'dev', to: 'review', label: 'pull requests', at: AT }, { from: 'dev', to: 'review', label: 'two\nlines', at: AT }] },
        'Not/A Place': { kehikot: ['x1'], hands: [] },
        auth: 'nope',
      },
    })
    expect(Object.keys(read.places)).toEqual(['', 'auth/login'])
    expect(read.places['']!.kehikot).toEqual(['plan', 'design'])
    expect(read.places['auth/login']!.kehikot).toEqual(['dev', 'review'])
    expect(read.places['auth/login']!.hands.map((one) => one.label)).toEqual(['pull requests'])
    expect(kehikkoFlowsFileSchema.safeParse({ version: 2, places: {} }).success).toBe(false)
    expect(flowPlaceKey(['auth', 'login'])).toBe('auth/login')
    expect(flowPlaceKey(null)).toBe('')
  })

  test('flowRefusal says why in words', () => {
    const known = ['plan', 'design', 'review']
    const place = { kehikot: ['plan', 'design'], hands: [{ from: 'plan', to: 'design', label: 'what to design', at: AT }] }
    expect(flowRefusal(place, known, { from: 'plan', to: 'x9', label: 'a' })).toBe("There is no kehikko 'x9' in this project.")
    expect(flowRefusal(place, known, { from: 'plan', to: 'plan', label: 'a' })).toBe('A kehikko does not hand work to itself.')
    expect(flowRefusal(place, known, { from: 'plan', to: 'design', label: 'what to design' })).toBe('Already so; nothing changed.')
    expect(flowRefusal(place, known, { from: 'design', to: 'review', label: 'x'.repeat(LIMITS.FLOW_LABEL + 1) })).toContain('one line')
    expect(flowRefusal(place, new Set(known), { from: 'design', to: 'review', label: 'designs to check' })).toBeNull()
    const full = { kehikot: Array.from({ length: LIMITS.FLOW_KEHIKOT }, (_, n) => `k${n}`), hands: [] }
    expect(flowRefusal(full, [...full.kehikot, 'plan'], { from: 'k0', to: 'plan', label: 'a' })).toBe(`A place lists at most ${LIMITS.FLOW_KEHIKOT} kehikot.`)
  })
})

describe('threadsOf', () => {
  const A = { module: 'kehikot.claude', session: 'a1' }
  const B = { module: 'kehikot.codex', session: 'b1' }
  const C = { module: 'kehikot.vibe', session: 'c1' }
  const msg = (id: number, from: typeof A, to: typeof A | null, over: Partial<ThreadMessage> = {}): ThreadMessage => ({
    id,
    at: `2026-12-04T10:00:${String(id).padStart(2, '0')}.000Z`,
    kind: 'note',
    replyTo: null,
    thread: null,
    from,
    to: to ? { session: to } : { project: true },
    ...over,
  })

  test('a question opens a thread, and replies join it through replyTo', () => {
    const threads = threadsOf([msg(1, A, B, { kind: 'question' }), msg(2, B, A, { replyTo: 1 }), msg(3, A, B, { replyTo: 2 })])
    expect(threads).toEqual([{ root: 1, a: A, b: B, replies: [2, 3], open: false, at: '2026-12-04T10:00:03.000Z' }])
  })

  test('open: the last message is a question nobody answered after it', () => {
    expect(threadsOf([msg(1, A, B, { kind: 'question' })])[0]!.open).toBe(true)
    expect(threadsOf([msg(1, A, B, { kind: 'question' }), msg(2, B, A, { replyTo: 1, kind: 'question' })])[0]!.open).toBe(true)
  })

  test('by thread name between the same two, and only them', () => {
    const threads = threadsOf([
      msg(1, A, B, { kind: 'question', thread: 'auth' }),
      msg(2, B, A, { thread: 'auth' }),
      msg(3, C, A, { thread: 'auth' }),
      msg(4, A, B, { thread: 'other' }),
    ])
    expect(threads).toHaveLength(1)
    expect(threads[0]!.replies).toEqual([2])
  })

  test('a question to a place takes its other side from the first that answers; a lone reply joins nothing', () => {
    const threads = threadsOf([msg(5, C, null, { replyTo: 99 }), msg(1, A, null, { kind: 'question' }), msg(2, C, A, { replyTo: 1 })])
    expect(threads).toEqual([{ root: 1, a: A, b: C, replies: [2], open: false, at: '2026-12-04T10:00:02.000Z' }])
  })

  test('the newest first, read by id whatever the order given', () => {
    const threads = threadsOf([msg(3, B, A, { kind: 'question' }), msg(1, A, B, { kind: 'question' }), msg(4, A, B, { replyTo: 1 })])
    expect(threads.map((one) => one.root)).toEqual([1, 3])
  })
})

describe('notes 13', () => {
  test('a start says the map line, and the four tools by name', () => {
    const text = startNotes({ self: { module: 'kehikot.claude', name: 'Claude', door: 'kehikko-claude' }, place: { project: '/p', epic: 'auth', parts: [], kehikko: null }, modules: [], absent: [], hostDoor: 'kehikko' })
    for (const name of MAP_TOOL_NAMES) expect(text).toContain(name)
    expect(text).toContain(SHARES_MEANS)
    expect(text).toContain('Map and flows are off')
  })
})

describe('the agent-tasks view contract', () => {
  const MANIFEST = { id: 'kehikot.agent', services: { 'agent.tasks': { name: 'Agent', program: 'agent', start: '/api/task', view: '/app?session={session}' } } }
  const ID = 'own conversation/1'

  /** A stand-in page: `keeps` is what it shows, `lands` whether it answers opened with go, `takes` whether typing reaches the conversation. */
  const page = (opts: { keeps: 'any' | 'tasks'; lands: boolean; takes: boolean }) => async (path: string): Promise<ShownAgentView> => {
    const asked = new URLSearchParams(path.slice(path.indexOf('?'))).get('session')
    return {
      showing: () => (opts.keeps === 'any' ? asked : null),
      opened: async (message) => (opts.lands && message.go ? { type: 'kehikot.landed', protocol: 2, item: message.item, go: message.go, landed: 'question' } : null),
      type: async (text) => (opts.takes ? text : null),
      close: () => {},
    }
  }

  test('a view that shows any conversation, lands and takes typing passes', async () => {
    const said = await agentViewConformance({ manifest: MANIFEST, conversation: async () => ID, show: page({ keeps: 'any', lands: true, takes: true }) })
    expect(said.failures).toEqual([])
    expect(said.passed).toContain('shows a conversation no task started')
  })

  test('a view of task runs only, one that never lands, and one that takes no typing each fail in words', async () => {
    const said = await agentViewConformance({ manifest: MANIFEST, conversation: async () => ID, show: page({ keeps: 'tasks', lands: false, takes: false }) })
    expect(said.failures.join('\n')).toContain('shows a conversation no task started')
    expect(said.failures.join('\n')).toContain('call land() from onOpened')
    expect(said.failures.join('\n')).toContain('takes what is typed in the view')
    await expect(expectAgentConformance.view({ manifest: MANIFEST, conversation: async () => ID, show: page({ keeps: 'tasks', lands: true, takes: true }) })).rejects.toThrow('agent-tasks view contract')
  })

  test('a module without agent.tasks fails it, and is not held to it by the shared check', async () => {
    const said = await agentViewConformance({ manifest: { id: 'kehikot.agent' }, conversation: async () => ID, show: page({ keeps: 'any', lands: true, takes: true }) })
    expect(said.failures[0]).toContain('provides agent.tasks with a view')
  })
})
