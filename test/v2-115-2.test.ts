import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { PROPOSAL_FIELD_SINCE } from '../src/index.js'
import {
  BESIDE_MOST,
  answerProposalTool,
  apply,
  besideAt,
  bookOf,
  decideProposal,
  file,
  fileProposal,
  hashText,
  locate,
  measure,
  measured,
  memoryKeeper,
  oddSaid,
  openProposals,
  proposalOf,
  settledProposals,
  standing,
  withProposal,
  withdrawProposal,
  type Proposal,
  type ProposalSite,
} from '../src/proposals/index.js'
import { bookPath, fileKeeper, textFiles } from '../src/proposals/store.js'

/* 2.115.2. A quote is found again as the words it was, never inside longer ones; and one odd entry of a book
   is nobody else's loss. */

const LINE = 'In this study two agents want the same farm.'
const agent = (name: string) => ({ kind: 'agent' as const, name })
const range = (find: string, replace: string, name = 'a') => ({ file: 'f', scope: 'range' as const, find, replace, why: 'w', by: agent(name), filer: name })

function world(from = LINE) {
  let text = from
  const keeper = memoryKeeper()
  const site: ProposalSite = { keeper, text: () => text, write: (_p, _f, next) => ((text = next), { ok: true as const }) }
  return {
    site,
    keeper,
    text: () => text,
    set: (next: string) => void (text = next),
    add(find: string, replace: string, name = 'a') {
      const made = fileProposal(site, '/p', range(find, replace, name))
      if (!made.ok) throw new Error(made.why)
      return { id: made.proposal.id, token: made.token! }
    },
    one: (id: string) => proposalOf(site, '/p', id)!,
    accept: (id: string) => decideProposal(site, '/p', id, { kind: 'accept' }),
  }
}

describe('a quote is not found inside a longer word', () => {
  for (const first of ['rewrite', 'insertion'] as const) {
    test(`two over the same words, the ${first} accepted first`, () => {
      const w = world()
      const rewrite = w.add('two agents want', 'one agent wants', 'a').id
      const insertion = w.add('agents want', 'agents wanted', 'b').id
      const [x, y] = first === 'rewrite' ? [rewrite, insertion] : [insertion, rewrite]
      expect(w.accept(x).ok).toBe(true)
      const after = w.text()
      expect(after).toBe(LINE.replace(first === 'rewrite' ? 'two agents want' : 'agents want', first === 'rewrite' ? 'one agent wants' : 'agents wanted'))
      expect(w.one(y)).toMatchObject({ status: 'stale' })
      const refused = w.accept(y)
      expect(refused).toMatchObject({ ok: false, stale: true })
      expect(w.text()).toBe(after)
      expect(openProposals(w.site, '/p').map((one) => one.id)).toEqual([y])
    })
  }

  test('the word grew on disk: held with the reason, refused, and back when the word is', () => {
    const w = world()
    const { id } = w.add('two agents want', 'one agent wants')
    w.set(LINE.replace('want', 'wanted'))
    expect(w.one(id)).toMatchObject({ status: 'stale', stale: { reason: 'changed', said: 'f changed and a word this begins or ends with is another word now ("wanted").' } })
    expect(w.accept(id)).toMatchObject({ ok: false, stale: true })
    expect(w.text()).toContain('wanted')
    w.set(`Before. ${LINE}`)
    expect(w.one(id)).toMatchObject({ status: 'pending' })
    expect('stale' in w.one(id)).toBe(false)
    expect(w.accept(id).ok).toBe(true)
    expect(w.text()).toBe('Before. In this study one agent wants the same farm.')
  })

  test('and at its start', () => {
    const w = world('It is able to run.')
    const { id } = w.add('able to run', 'running')
    w.set('It is unable to run.')
    expect(w.one(id).stale?.said).toContain('"unable"')
    expect(w.accept(id).ok).toBe(false)
  })

  test('apply looks for itself, whatever the hash says', () => {
    const made = file(LINE, range('two agents want', 'one agent wants'))
    if (!made.ok) throw new Error(made.why)
    const text = LINE.replace('want', 'wanted')
    const said = apply(text, { ...made.proposal, baseHash: hashText(text) })
    expect(said).toMatchObject({ ok: false, stale: true })
    expect(said.ok ? '' : said.why).toContain('"wanted"')
  })

  const grown: [string, string, string, string][] = [
    ['an accented letter', 'un caf', 'un café', 'x caf y'],
    ['a decomposed accent', 'cafe', 'cafe\u0301', 'cafe'],
    ['Cyrillic', 'дом', 'дома', 'дом'],
    ['Greek', 'λόγος', 'λόγοσ', 'λόγο'],
    ['Finnish', 'talo', 'talossa', 'talo'],
    ['Hangul', '농장', '농장을', '농장'],
    ['Arabic', 'كتاب', 'كتابها', 'كتاب'],
    ['a letter outside the basic plane', '𐐷', '𐐷𐐷', '𐐷'],
    ['a digit', 'v2', 'v21', 'v2'],
    ['a decimal', '1', '1.5', '1'],
    ['thousands', '10', '10,000', '10'],
    ['a low line', 'a_name', 'a_name_b', 'a_name'],
    ['a hyphen', 'well', 'well-known', 'well'],
    ['a typographic hyphen', 'well', 'well\u2011known', 'well'],
    ['an apostrophe', 'don', 'don’t', 'don'],
    ['a zero-width joiner', '👩', '👩\u200d🔬', '👩'],
    ['a skin tone', '👍', '👍🏽', '👍'],
    ['a flag', '🇫', '🇫🇮', '🇫'],
    ['a soft hyphen', 'won', 'won\u00adder', 'won'],
  ]
  for (const [name, find, longer, _base] of grown) {
    test(`held for ${name}`, () => {
      const base = `x ${find} y`
      const made = file(base, range(find, 'z'))
      if (!made.ok) throw new Error(made.why)
      const now = `x ${longer} y`
      if (!now.includes(find) || now.indexOf(find) !== now.lastIndexOf(find)) return expect(measure(made.proposal, now).status).toBe('stale')
      expect(measure(made.proposal, now)).toMatchObject({ status: 'stale', stale: { reason: 'changed' } })
      expect(apply(now, { ...made.proposal, baseHash: hashText(now) }).ok).toBe(false)
    })
  }

  test('what is not part of a word may change beside it', () => {
    for (const now of ['x (want) y', 'x want, y', 'x “want” y', 'x *want* y', 'x want. Y', 'x\nwant\ny', 'x want- y', "x 'want' y", 'x want... y', 'want', 'x/want/y', 'x — want — y']) {
      const made = file('x want y', range('want', 'wish'))
      if (!made.ok) throw new Error(made.why)
      expect([now, measure(made.proposal, now).status]).toEqual([now, 'pending'])
    }
  })

  test('once as characters and once as a word is still more than once', () => {
    expect(file('want wanted', range('want', 'wish')).ok).toBe(false)
    const w = world()
    const { id } = w.add('agents want', 'agents wish')
    w.set(`${LINE} Other agents wanted.`)
    expect(w.one(id)).toMatchObject({ status: 'stale', stale: { reason: 'ambiguous' } })
  })
})

describe('half a word, meant', () => {
  test('is filed, kept, and accepted while the word is the same', () => {
    const w = world()
    const { id } = w.add('arm', 'ield')
    expect(w.one(id).beside).toEqual({ left: 'f', right: '' })
    w.set(`Before. ${LINE} After.`)
    expect(w.one(id).status).toBe('pending')
    expect(w.accept(id).ok).toBe(true)
    expect(w.text()).toContain('the same field. After.')
  })
  for (const now of ['farms', 'alarm', 'arm', 'far-farm', 'farm-house']) {
    test(`is held when the word became ${now}`, () => {
      const w = world()
      const { id } = w.add('arm', 'ield')
      w.set(LINE.replace('farm', now))
      expect(w.one(id)).toMatchObject({ status: 'stale', stale: { reason: 'changed' } })
      expect(w.accept(id).ok).toBe(false)
      expect(w.text()).toContain(now)
    })
  }
  test('the filing says so to the agent, and a whole word says nothing', () => {
    const w = world()
    const say = (find: string) => answerProposalTool(w.site, { what: 'a text' }, 'propose_change', { project: '/p', file: 'f', find, replace: 'z', why: 'w' }) as string
    expect(say('arm')).toContain('find begins or ends inside a word: the text has "f" right before it')
    expect(say('study')).not.toContain('inside a word')
  })
  test('a tool to read it lists why it is held', () => {
    const w = world()
    const { id } = w.add('two agents want', 'one agent wants')
    w.set(LINE.replace('want', 'wanted'))
    expect(answerProposalTool(w.site, { what: 'a text' }, 'read_proposal', { project: '/p', id }) as string).toContain('Out of date: f changed and a word this begins')
  })
})

describe('a script without spaces between words', () => {
  const zh = '两个代理想要同一个农场。'
  test('is filed, and stays pending when the sentence changes elsewhere', () => {
    const w = world(zh)
    const { id } = w.add('想要', '需要')
    expect(w.one(id).beside).toEqual({ left: '理', right: '同' })
    w.set('昨天两个代理想要同一个大农场。')
    expect(w.one(id).status).toBe('pending')
    expect(w.accept(id).ok).toBe(true)
    expect(w.text()).toBe('昨天两个代理需要同一个大农场。')
  })
  test('is held when the letter beside it changed', () => {
    const w = world(zh)
    const { id } = w.add('想要', '需要')
    w.set('两个代理想要的同一个农场。')
    expect(w.one(id).status).toBe('stale')
  })
  test('marks go with their letter', () => {
    const thai = 'ผมกินข้าว'
    const at = thai.indexOf('ข')
    expect(besideAt(thai, at, thai.length)).toEqual({ left: 'น', right: '' })
    expect(besideAt(thai, 0, thai.indexOf('น'))).toEqual({ left: '', right: 'น' })
    expect(besideAt('กิน', 0, 1)).toEqual({ left: '', right: '\u0e34' })
    expect(besideAt('กินน', 3, 4).left).toBe('น')
    expect(besideAt('กิน', 2, 3).left).toBe('กิ')
  })
  test('one filed before anything was kept is not held for it', () => {
    const { beside: _none, ...old } = kept('两个', zh)
    expect(measure(old, `昨天${zh}`).status).toBe('pending')
    const { beside: _no, ...mid } = kept('想要', zh)
    expect(measure(mid, `昨天${zh}`).status).toBe('pending')
  })
  test('another script beside it is not part of it', () => {
    expect(besideAt('使うAPIは', 2, 5)).toEqual({ left: '', right: '' })
  })
})

/** A proposal over `text`, as it is filed now. */
function kept(find: string, text = LINE, extra: Partial<Proposal> = {}): Proposal {
  const made = file(text, { ...range(find, 'z'), id: 'p-1', now: 1 })
  if (!made.ok) throw new Error(made.why)
  return { ...made.proposal, ...extra }
}
const before = (one: Proposal): Proposal => {
  const { beside: _none, ...rest } = one
  return rest
}

describe('what was filed before 2.115.2', () => {
  test('is pending as it was, and the same object: nothing is written by a read', () => {
    const old = before(kept('two agents want'))
    expect(measure(old, LINE)).toBe(old)
    expect(apply(LINE, old).ok).toBe(true)
    expect(measure(old, `More. ${LINE}`)).toMatchObject({ status: 'pending' })
    expect(measure(before(kept(LINE, LINE, { scope: 'file' })), LINE)).toMatchObject({ status: 'pending' })
  })
  test('one an older version had already moved onto the longer word is held, not accepted', () => {
    const text = LINE.replace('want', 'wanted')
    const moved = { ...before(kept('two agents want')), baseHash: hashText(text) }
    expect(measure(moved, text)).toMatchObject({ status: 'stale', stale: { reason: 'changed' } })
    expect(apply(text, moved).ok).toBe(false)
  })
  test('one over half a word is held with why, never dropped, and can be declined, withdrawn or filed again', () => {
    const w = world()
    const { id, token } = w.add('arm', 'ield')
    const bare = (book: ReturnType<typeof w.keeper.read>) => ({ ...book, proposals: book.proposals.map(before) })
    w.keeper.write('/p', bare(w.keeper.read('/p')))
    expect(w.one(id).stale?.said).toBe('What this quotes begins or ends inside a word of f ("farm"), and it was filed before it was kept whether it always did. Filed again, it can be accepted.')
    expect(w.accept(id)).toMatchObject({ ok: false, stale: true })
    const again = fileProposal(w.site, '/p', { ...range('arm', 'ields'), token })
    expect(again.ok ? '' : again.why).toContain('Not revised')
    expect(w.one(id)).toMatchObject({ replace: 'ield', status: 'stale' })
    const another = fileProposal(w.site, '/p', range('arm', 'ield', 'somebody else'))
    expect(another.ok).toBe(true)
    expect(withdrawProposal(w.site, '/p', id, token).ok).toBe(true)
    expect(w.accept(w.add('arm', 'ield', 'a').id).ok).toBe(true)
  })
  test('what is not a `beside` counts as none', () => {
    for (const beside of [null, 5, 'x', {}, { left: 'f' }, { left: 1, right: 2 }] as never[]) {
      expect(measure({ ...kept('arm'), beside }, `More. ${LINE}`).status).toBe('stale')
      expect(measure({ ...kept('two agents want'), beside }, `More. ${LINE}`).status).toBe('pending')
      expect(bookOf({ version: 1, proposals: [{ ...kept('study'), beside }] }).proposals).toHaveLength(1)
    }
  })
  test('the field is dated', () => expect(PROPOSAL_FIELD_SINCE.beside).toBe('2.115.2'))
})

test('a held one is not written again by every read', () => {
  const w = world()
  const { id } = w.add('two agents want', 'one agent wants')
  w.set(LINE.replace('want', 'wanted'))
  const first = measured(w.site, '/p')
  let wrote = 0
  const counting: ProposalSite = { ...w.site, keeper: { ...w.keeper, write: () => void wrote++ } }
  expect(measured(counting, '/p')).toBe(first)
  expect(wrote).toBe(0)
  w.set('Nothing of it.')
  expect(w.one(id).stale?.reason).toBe('gone')
})

describe('besideAt', () => {
  test('is bounded, whole characters, and nothing at the ends', () => {
    expect(besideAt('abc', 0, 3)).toEqual({ left: '', right: '' })
    expect(besideAt('at 3.5 km', 5, 6)).toEqual({ left: '3.', right: '' })
    expect(besideAt('a .5 km', 3, 4)).toEqual({ left: '', right: '' })
    const long = besideAt(`${'a'.repeat(1000)}X${'b'.repeat(1000)}`, 1000, 1001)
    expect([long.left.length, long.right.length]).toEqual([BESIDE_MOST, BESIDE_MOST])
    expect(besideAt('𐐷', 1, 2).left).toBe('\ud801')
    expect(besideAt('a𐐷b', 1, 3)).toEqual({ left: 'a', right: 'b' })
  })
  test('any text, any place: what it answers stands there, within its bounds', () => {
    const letters = ['a', 'é', 'e\u0301', ' ', '-', '’', '.', '1', '\n', '想', 'ก', '\u0e34', '👩', '\u200d', '🏽', '🇫', '𐐷', '_', '\ud800', '"', 'ß']
    let seed = 7
    const next = (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed % n)
    for (let round = 0; round < 3000; round++) {
      const text = Array.from({ length: 1 + next(30) }, () => letters[next(letters.length)]).join('')
      const from = next(text.length)
      const to = from + 1 + next(text.length - from)
      const { left, right } = besideAt(text, from, to)
      expect(text.slice(from - left.length, from)).toBe(left)
      expect(text.slice(to, to + right.length)).toBe(right)
      /* Put anywhere whole characters stand around it, the same words are found again. */
      const find = text.slice(from, to)
      const made = file(text, range(find, `${find}z`))
      if (!made.ok) continue
      expect(standing(text, made.proposal).ok).toBe(true)
      const moved = `\n\n${text}\n\n`
      if (locate(moved, find).ok) expect([text, find, measure(made.proposal, moved).status]).toEqual([text, find, 'pending'])
    }
  })
})

describe('an odd entry', () => {
  const ODD: [string, unknown][] = [
    ['null', null],
    ['a string', 'a proposal'],
    ['an empty object', {}],
    ['no text', { ...kept('study'), id: 'p-odd', find: undefined }],
    ['another scope', { ...kept('study'), id: 'p-odd', scope: 'passage' }],
    ['a status nobody has', { ...kept('study'), id: 'p-odd', status: 'maybe' }],
    ['a written text that is none', { ...kept('study'), id: 'p-odd', status: 'accepted', final: 5 }],
    ['a moment no clock has', { ...kept('study'), id: 'p-odd', createdAt: 1e300 }],
    ['a reason that is an object', { ...kept('study'), id: 'p-odd', status: 'declined', declinedReason: { a: 1 } }],
    ['a decider that is an object', { ...kept('study'), id: 'p-odd', status: 'declined', decidedBy: {} }],
    ['held for nothing said', { ...kept('study'), id: 'p-odd', status: 'stale', stale: { reason: 'changed', said: {} } }],
    ['held for null', { ...kept('study'), id: 'p-odd', status: 'stale', stale: null }],
    ['an author with no name', { ...kept('study'), id: 'p-odd', by: { kind: 'agent' } }],
    ['a session that is a number', { ...kept('study'), id: 'p-odd', by: { kind: 'agent', name: 'x', session: 4 } }],
    ['an id that was taken', { ...kept('farm'), id: 'p-1' }],
  ]
  let project = ''
  let path = ''
  let site: ProposalSite
  beforeEach(() => {
    project = mkdtempSync(join(tmpdir(), 'kehikot-odd-'))
    path = bookPath(project, 'kehikot.slides')!
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(join(project, 'f'), LINE)
    const files = textFiles({ dir: () => project })
    site = { keeper: fileKeeper('kehikot.slides'), text: files.text, write: files.write }
  })
  afterEach(() => rmSync(project, { recursive: true, force: true }))
  const onDisk = () => JSON.parse(readFileSync(path, 'utf8')) as { proposals: { id?: string }[] } & Record<string, unknown>

  for (const [name, odd] of ODD) {
    test(`${name}: the others are read and answered, and it is kept through every write`, () => {
      writeFileSync(path, JSON.stringify({ version: 1, note: 'mine', proposals: [kept('two agents want'), odd] }))
      const text = JSON.stringify(odd === undefined ? null : odd)
      const there = () => expect(onDisk().proposals.map((one) => JSON.stringify(one)).filter((one) => one === text)).toHaveLength(1)
      const call = (tool: string, args: Record<string, unknown> = {}) => answerProposalTool(site, { what: 'a text' }, tool, { project, ...args }) as string

      expect(openProposals(site, project).map((one) => one.id)).toEqual(['p-1'])
      expect(settledProposals(site, project)).toEqual([])
      const listed = call('list_proposals')
      expect(listed).toContain('1 proposed change')
      expect(listed).toContain('1 entry of the proposals kept here cannot be read')
      expect(call('read_proposal', { id: 'p-1' })).toContain('two agents want')
      there()

      const made = fileProposal(site, project, { ...range('study', 'report', 'b'), file: 'f' })
      if (!made.ok) throw new Error(made.why)
      there()
      expect(withdrawProposal(site, project, made.proposal.id, made.token!).ok).toBe(true)
      there()
      expect(decideProposal(site, project, 'p-1', { kind: 'accept' }).ok).toBe(true)
      there()
      writeFileSync(join(project, 'f'), 'Other.')
      openProposals(site, project)
      there()
      if (name === 'an id that was taken') return
      /* A book somebody made anew, and an empty one, lose it no more than one that was read. */
      site.keeper.write(project, { version: 1, proposals: [kept('farm', LINE, { id: 'p-9' })] })
      there()
      site.keeper.write(project, { version: 1, proposals: [] })
      there()
      expect(onDisk().proposals).toHaveLength(1)
      expect(onDisk().note).toBe('mine')
    })
  }

  test('put right by hand, it is a proposal again', () => {
    writeFileSync(path, JSON.stringify({ version: 1, proposals: [{ ...kept('study'), status: 'maybe' }] }))
    expect(openProposals(site, project)).toEqual([])
    writeFileSync(path, JSON.stringify({ version: 1, proposals: [kept('study')] }))
    expect(openProposals(site, project)).toHaveLength(1)
    expect(oddSaid(site.keeper.read(project))).toBeNull()
  })
  test('a book with none is written as it was, and an empty one is removed', () => {
    const book = { version: 1 as const, proposals: [kept('study')] }
    site.keeper.write(project, book)
    expect(readFileSync(path, 'utf8')).toBe(`${JSON.stringify(book, null, 2)}\n`)
    const at = statSync(path).mtimeMs
    openProposals(site, project)
    expect(statSync(path).mtimeMs).toBe(at)
    site.keeper.write(project, { version: 1, proposals: [] })
    expect(existsSync(path)).toBe(false)
  })
  test('a keeper that writes the book as it is handed keeps it too', () => {
    let stored = JSON.stringify({ version: 1, proposals: [kept('study'), { odd: 1 }, null] })
    const own: ProposalSite = { ...site, keeper: { read: () => bookOf(JSON.parse(stored)), write: (_p, book) => void (stored = JSON.stringify(book)) } }
    expect(fileProposal(own, project, range('farm', 'field', 'b')).ok).toBe(true)
    writeFileSync(join(project, 'f'), `More. ${LINE}`)
    expect(openProposals(own, project)).toHaveLength(2)
    expect(decideProposal(own, project, 'p-1', { kind: 'decline' }).ok).toBe(true)
    expect(bookOf(JSON.parse(stored)).odd).toEqual([{ odd: 1 }, null])
    expect(oddSaid(bookOf(JSON.parse(stored)))).toContain('2 entries')
    expect(withProposal(bookOf(JSON.parse(stored)), kept('two agents want', LINE, { id: 'p-7' })).odd).toHaveLength(2)
  })
})
