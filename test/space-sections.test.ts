import { describe, expect, test } from 'bun:test'

import {
  ANSWERS_MORE_METHODS,
  LIMITS,
  METHODS,
  METHOD_SINCE,
  SERVER_METHODS,
  bySection,
  editSections,
  methodParams,
  methodResults,
  needsProject,
  sectionIdFor,
  sectionOf,
  sectionsRead,
  spacesSectionsResult,
  spacesTreeResult,
  type SpaceSection,
  type SpacesSectionsParams,
} from '../src/index.js'

/* One rule at every depth: Root (`[]`), a top-level space, and a space deep down. */
const DEPTHS: [string, string[]][] = [
  ['Root', []],
  ['a top-level space', ['auth']],
  ['a deep space', ['auth', 'sign-in', 'errors']],
]

const SECTIONS: SpaceSection[] = [
  { id: 'now', name: 'Now' },
  { id: 'next', name: 'Next' },
]
const CHILDREN = [
  { id: 'a', section: 'next' },
  { id: 'b' },
  { id: 'c', section: 'now' },
  { id: 'd', section: 'gone' },
  { id: 'e', section: 'next' },
]

describe('spaces.sections, the method', () => {
  test('under parts:set, the tree’s edit; asked from a page or a server naming its project', () => {
    expect(METHODS['spaces.sections']).toBe('parts:set')
    expect(METHOD_SINCE['spaces.sections']).toBe('2.157.0')
    expect(ANSWERS_MORE_METHODS as readonly string[]).toContain('spaces.sections')
    expect(SERVER_METHODS as readonly string[]).toContain('spaces.sections')
    expect(needsProject('spaces.sections')).toBe(true)
    expect(methodResults['spaces.sections']).toBe(spacesSectionsResult)
  })

  for (const [label, space] of DEPTHS) {
    test(`${label}: every act parses the same`, () => {
      const params = methodParams['spaces.sections']
      expect(params.parse({ act: 'add', space, name: '  Later ' })).toEqual({ act: 'add', space, name: 'Later' })
      expect(params.safeParse({ act: 'add', space, name: 'Later', after: null }).success).toBe(true)
      expect(params.safeParse({ act: 'rename', space, section: 'now', name: 'Today' }).success).toBe(true)
      expect(params.safeParse({ act: 'move', space, section: 'now', after: 'next' }).success).toBe(true)
      expect(params.safeParse({ act: 'remove', space, section: 'now' }).success).toBe(true)
      expect(params.safeParse({ act: 'place', space, child: 'a', section: null }).success).toBe(true)
    })
  }

  test('refused: an empty name, a bad id, an unknown act, a move with no after; a no says why', () => {
    const params = methodParams['spaces.sections']
    expect(params.safeParse({ act: 'add', space: [], name: ' ' }).success).toBe(false)
    expect(params.safeParse({ act: 'rename', space: [], section: 'Bad Id', name: 'x' }).success).toBe(false)
    expect(params.safeParse({ act: 'shuffle', space: [] }).success).toBe(false)
    expect(params.safeParse({ act: 'move', space: [], section: 'now' }).success).toBe(false)
    expect(params.safeParse({ act: 'place', space: [], child: 'a' }).success).toBe(false)
    expect(spacesSectionsResult.safeParse({ outcome: 'declined' }).success).toBe(false)
    expect(spacesSectionsResult.parse({ outcome: 'changed', section: 'now', sections: SECTIONS }).sections).toEqual(SECTIONS)
  })
})

describe('spaces.tree carries sections', () => {
  test('each node’s sections and section, and Root’s; an older host’s tree reads as none', () => {
    const read = spacesTreeResult.parse({
      tree: [
        { id: 'auth', name: 'Auth', section: 'now', sections: SECTIONS, children: [{ id: 'sign-in', name: 'Sign in', section: 'next' }] },
        { id: 'old', name: 'Old' },
      ],
      root: { kehikko: null, sections: [{ id: 'now', name: 'Now' }] },
    })
    expect(read.root.sections).toEqual([{ id: 'now', name: 'Now' }])
    expect(read.tree[0]!.sections).toEqual(SECTIONS)
    expect(read.tree[0]!.section).toBe('now')
    expect(read.tree[0]!.children[0]!.section).toBe('next')
    expect(read.tree[1]!.sections).toEqual([])
    expect(read.tree[1]!.section).toBeNull()
    expect(spacesTreeResult.parse({ tree: [] }).root.sections).toEqual([])
  })

  test('read leniently: a bad entry, a repeated id and a bad section are dropped, never fatal', () => {
    expect(sectionsRead([{ id: 'a', name: 'A' }, { id: 'a', name: 'Again' }, { id: 'B!', name: 'x' }, 7, { id: 'c', name: 'C' }])).toEqual([
      { id: 'a', name: 'A' },
      { id: 'c', name: 'C' },
    ])
    expect(sectionsRead('nope')).toEqual([])
    expect(sectionsRead(Array.from({ length: 50 }, (_, i) => ({ id: `s${i}`, name: '' }))).length).toBe(LIMITS.SPACE_SECTIONS)
    const node = spacesTreeResult.parse({ tree: [{ id: 'x', name: 'X', section: 'Not An Id', sections: 'no' }] }).tree[0]!
    expect(node.section).toBeNull()
    expect(node.sections).toEqual([])
  })
})

describe('bySection, the one grouping', () => {
  test('the children in none first (a lost section is none), then each section in order, empty ones too', () => {
    const groups = bySection(CHILDREN, [...SECTIONS, { id: 'later', name: 'Later' }])
    expect(groups.map((g) => g.section?.id ?? null)).toEqual([null, 'now', 'next', 'later'])
    expect(groups.map((g) => g.children.map((c) => c.id))).toEqual([['b', 'd'], ['c'], ['a', 'e'], []])
  })

  test('no sections: one group, every child, in order', () => {
    expect(bySection(CHILDREN, [])).toEqual([{ section: null, children: CHILDREN }])
  })

  test('sectionOf and sectionIdFor', () => {
    expect(sectionOf({ section: 'now' }, SECTIONS)).toBe('now')
    expect(sectionOf({ section: 'gone' }, SECTIONS)).toBeNull()
    expect(sectionOf({}, SECTIONS)).toBeNull()
    expect(sectionIdFor('Now', SECTIONS)).toBe('now-2')
    expect(sectionIdFor('Later on', SECTIONS)).toBe('later-on')
    expect(sectionIdFor('!!!', SECTIONS)).toBe('section')
  })
})

describe('editSections, the one edit', () => {
  const edit = (e: SpacesSectionsParams) => editSections(SECTIONS, CHILDREN, e)
  const ids = (r: ReturnType<typeof edit>) => (r.outcome === 'declined' ? r.why : r.sections.map((s) => s.id))

  test('add: last, first, after one; the host makes a unique id', () => {
    expect(ids(edit({ act: 'add', space: [], name: 'Later' }))).toEqual(['now', 'next', 'later'])
    expect(ids(edit({ act: 'add', space: [], name: 'Later', after: null }))).toEqual(['later', 'now', 'next'])
    expect(ids(edit({ act: 'add', space: [], name: 'Now', after: 'now' }))).toEqual(['now', 'now-2', 'next'])
    expect(edit({ act: 'add', space: [], name: 'x', after: 'nope' }).outcome).toBe('declined')
    const full = Array.from({ length: LIMITS.SPACE_SECTIONS }, (_, i) => ({ id: `s${i}`, name: '' }))
    expect(editSections(full, [], { act: 'add', space: [], name: 'x' }).outcome).toBe('declined')
  })

  test('rename keeps the id; the same name is unchanged', () => {
    const renamed = edit({ act: 'rename', space: [], section: 'now', name: 'Today' })
    expect(renamed.outcome === 'changed' && renamed.sections[0]).toEqual({ id: 'now', name: 'Today' })
    expect(edit({ act: 'rename', space: [], section: 'now', name: 'Now' }).outcome).toBe('unchanged')
    expect(edit({ act: 'rename', space: [], section: 'nope', name: 'x' }).outcome).toBe('declined')
  })

  test('move: after one, first; where it is already is unchanged; never after itself', () => {
    expect(ids(edit({ act: 'move', space: [], section: 'now', after: 'next' }))).toEqual(['next', 'now'])
    expect(ids(edit({ act: 'move', space: [], section: 'next', after: null }))).toEqual(['next', 'now'])
    expect(edit({ act: 'move', space: [], section: 'now', after: null }).outcome).toBe('unchanged')
    expect(edit({ act: 'move', space: [], section: 'now', after: 'now' }).outcome).toBe('declined')
  })

  test('remove leaves its children in none', () => {
    const removed = edit({ act: 'remove', space: [], section: 'next' })
    expect(removed.outcome).toBe('changed')
    if (removed.outcome === 'declined') return
    expect(removed.sections.map((s) => s.id)).toEqual(['now'])
    expect([...removed.placed]).toEqual([
      ['a', null],
      ['e', null],
    ])
  })

  test('place: into a section, into none; a child or section that is not there is declined', () => {
    const placed = edit({ act: 'place', space: [], child: 'b', section: 'now' })
    expect(placed.outcome === 'changed' && [...placed.placed]).toEqual([['b', 'now']])
    expect(edit({ act: 'place', space: [], child: 'a', section: 'next' }).outcome).toBe('unchanged')
    expect(edit({ act: 'place', space: [], child: 'd', section: null }).outcome).toBe('unchanged')
    expect(edit({ act: 'place', space: [], child: 'zz', section: null }).outcome).toBe('declined')
    expect(edit({ act: 'place', space: [], child: 'a', section: 'nope' }).outcome).toBe('declined')
  })
})
