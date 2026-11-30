import { describe, expect, test } from 'bun:test'

import {
  PROPOSAL_SAYS,
  answerProposalTool,
  bookOf,
  changeSaid,
  decide,
  decideProposal,
  decisionOf,
  droppedWords,
  dropsMuch,
  fileProposal,
  hashText,
  hashToken,
  lostBetween,
  measure,
  memoryKeeper,
  openProposals,
  proposalLine,
  proposalOf,
  proposalRevision,
  removedFrom,
  settledProposals,
  shown,
  withdrawProposal,
  type Proposal,
  type ProposalSite,
} from '../src/proposals/index.js'
import { PROPOSAL_FIELD_SINCE } from '../src/index.js'

/*
 * 2.115.0. Proposals keep text: no version of one loses what another said. The six faults of
 * kehikko-paper#90's investigation, each numbered as it was there.
 */

const DECK = ['# One', '', 'A first paragraph that says a thing.', '', '- alpha', '- beta', '- gamma', '', '# Two', '', 'The rest of the deck, many slides long.', ''].join('\n')
const LONG = 'The sentence before everything that nobody means to change, and which goes on for longer than a line of the list shows, up to here, then teh end. And a last sentence.'
const LIST = '- alpha\n- beta\n- gamma'
const SENTENCE = 'A first paragraph that says a thing.'
const ONE = 'p'.repeat(43)
const TWO = 'q'.repeat(43)

function world(text = DECK) {
  const texts = new Map([['a', text]])
  const site: ProposalSite = { keeper: memoryKeeper(), text: (_p, f) => texts.get(f) ?? null, write: (_p, f, t) => (texts.set(f, t), { ok: true }), now: () => 1 }
  const call = (name: string, args: Record<string, unknown>, place?: string) => answerProposalTool(site, { what: 'a deck' }, name, { project: '/p', file: 'a', ...args }, { place }) as string
  const propose = (find: string, replace: string, extra: Record<string, unknown> = {}, place?: string) => call('propose_change', { find, replace, why: 'w', ...extra }, place)
  const open = () => openProposals(site, '/p')
  return { site, texts, call, propose, open, accept: (id: string, more = {}) => decideProposal(site, '/p', id, { kind: 'accept', ...more }) }
}
const tokenIn = (said: string) => /Token: ([0-9a-f]+)/.exec(said)![1]!

/** What `read_proposal` says, read back: the texts as stored. */
function readBack(said: string): { find: string; replace: string } {
  const json = said.includes('(a JSON string) ---\n')
  const mark = json ? ' (a JSON string)' : ''
  const parts = said.split(new RegExp(`(?:^|\n)--- (?:replaces|the whole text it replaces|with|end)${mark ? ' \\(a JSON string\\)' : ''} ---(?:\n|$)|\n--- end ---(?:\n|$)`))
  const [find, replace] = [parts[1]!, parts[2]!]
  return json ? { find: JSON.parse(find) as string, replace: JSON.parse(replace) as string } : { find, replace }
}

describe('1. the same filer proposing again with a fragment', () => {
  for (const how of ['token', 'place'] as const) {
    test(`is refused, by ${how}, naming what would go, and the first waits as it was`, () => {
      const w = world()
      const first = w.propose(LIST, '- alpha\n- BETA\n- gamma', {}, how === 'place' ? ONE : undefined)
      const extra = how === 'token' ? { token: tokenIn(first) } : {}
      const said = w.propose(LIST, '- BETA!', extra, how === 'place' ? ONE : undefined)
      expect(said).toMatch(/^Not revised:/)
      expect(said).toContain('alpha')
      expect(said).toContain('gamma')
      expect(said).toContain('deletes: true')
      expect(said).toContain(JSON.stringify('- alpha\n- BETA\n- gamma'))
      expect(w.open()).toHaveLength(1)
      expect(w.open()[0]).toMatchObject({ replace: '- alpha\n- BETA\n- gamma', status: 'pending' })
      expect(w.open()[0]!.revisions).toBeUndefined()
      w.accept(w.open()[0]!.id)
      expect(w.texts.get('a')).toContain('- alpha\n- BETA\n- gamma')
    })
  }
  test('is taken with deletes: true, and the answer names what goes', () => {
    const w = world()
    const token = tokenIn(w.propose(LIST, '- alpha\n- BETA\n- gamma'))
    const said = w.propose(LIST, '- BETA!', { token, deletes: true })
    expect(said).toMatch(/^Revised /)
    expect(said).toContain('It also takes out text your earlier version left in place')
    expect(w.open()[0]).toMatchObject({ replace: '- BETA!', revisions: 1 })
  })
  test('what the first ADDED, or already removed, may go; other words in the place of words are a revision', () => {
    const w = world()
    const token = tokenIn(w.propose(SENTENCE, 'A first paragraph that very clearly says a thing.'))
    expect(w.propose(SENTENCE, 'A first paragraph that says one thing.', { token })).toMatch(/^Revised /)
    expect(w.propose(SENTENCE, 'A first paragraph, which says one thing.', { token })).toMatch(/^Revised /)
  })
  test('a first filing that deletes is an ordinary proposal, and the answer says what it removes', () => {
    const w = world()
    const said = w.propose(LIST, '- beta')
    expect(said).toMatch(/^Filed as /)
    expect(said).toContain('- - alpha')
    expect(said).toMatch(/Removed: .*alpha.*gamma/)
  })
})

describe('2. whole: true with a fragment', () => {
  test('is refused at the first filing, naming what it drops; nothing is filed', () => {
    const w = world()
    const said = w.propose(DECK, SENTENCE.replace('says', 'makes'), { whole: true })
    expect(said).toMatch(/^Not filed: that rewrite of the whole text drops/)
    expect(said).toContain('# Two')
    expect(w.open()).toHaveLength(0)
  })
  test('is refused as a revision, and the rewrite waiting is untouched', () => {
    const w = world()
    const token = tokenIn(w.propose(DECK, DECK.replace('thing', 'point'), { whole: true }))
    expect(w.propose(DECK, 'A first paragraph that makes a point.', { whole: true, token })).toMatch(/^Not revised/)
    w.accept(w.open()[0]!.id)
    expect(w.texts.get('a')).toBe(DECK.replace('thing', 'point'))
  })
  test('small steps do not add up unsaid: the drop is measured against the text', () => {
    const base = Array.from({ length: 12 }, (_, i) => `alpha${i} beta${i} gamma${i} delta${i}`).join('\n')
    const cut = (n: number) => base.split('\n').slice(n).join('\n')
    const w = world(base)
    const token = tokenIn(w.propose(base, cut(2), { whole: true }))
    const second = w.propose(base, `${cut(4)}`, { whole: true, token })
    expect(second).toMatch(/^Not (revised|filed)/)
  })
  test('nor by way of words the version before put in their place', () => {
    const many = (word: string, n: number) => Array.from({ length: n }, (_, i) => `${word}${i}`).join(' ')
    const w = world(many('old', 30))
    const token = tokenIn(w.propose(many('old', 30), many('new', 22), { whole: true }))
    expect(w.propose(many('old', 30), many('new', 14), { whole: true, token })).toMatch(/^Not revised: that rewrite of the whole text drops 16 of its 30 words/)
  })
  test('with deletes: true it is filed; a later small change to that one need not say it again', () => {
    const w = world()
    const token = tokenIn(w.propose(DECK, 'Only this, then.', { whole: true, deletes: true }))
    expect(w.propose(DECK, 'Only this, now.', { whole: true, token })).toMatch(/^Revised /)
  })
  test('a rewrite that rewords and adds is not asked', () => {
    const w = world()
    expect(w.propose(DECK, DECK.replace('A first paragraph that says a thing.', 'One paragraph, reworded from start to end, longer than before.'), { whole: true })).toMatch(/^Filed as /)
  })
  test('is listed as what it changes, never as "(the whole text)" alone', () => {
    const w = world()
    w.propose(DECK, DECK.replace('thing', 'point'), { whole: true })
    const list = w.call('list_proposals', {})
    expect(list).toContain('(1 place in the whole text, the rest of it stays; read_proposal has both texts whole) "thing" -> "point"')
  })
})

describe('3. list_proposals', () => {
  test('a change far into a long quote is seen', () => {
    const w = world(LONG)
    w.propose(LONG, LONG.replace('teh', 'the'))
    const line = proposalLine(w.open()[0]!).split('\t')[2]!
    expect(line).toEndWith('"teh" -> "the"')
    expect(line).not.toContain('…')
  })
  test('what is listed, filed again by the same filer as it is listed, deletes nothing', () => {
    for (const [text, find, replace] of [[DECK, LIST, '- alpha\n- BETA\n- gamma'], [LONG, LONG, LONG.replace('teh', 'the')]] as const) {
      const w = world(text)
      w.propose(find, replace, {}, ONE)
      const listed = w.call('list_proposals', {}).split('\t')[2]!.split(' -> ')[1]!
      for (const back of [listed, listed.replace(/^"|"$/g, '')]) expect(w.propose(find, back, {}, ONE)).toMatch(/^Not revised/)
      w.accept(w.open()[0]!.id)
      expect(w.texts.get('a')).toBe(text.replace(find, replace))
    }
  })
  test('a short change on one line is listed as it is stored; one that could be read another way is quoted', () => {
    const w = world('lazy dog\na -> b\n"quoted"\n')
    const change = (find: string, replace: string) => {
      const id = /Filed as (p-[0-9a-f]+)/.exec(w.propose(find, replace))![1]!
      return proposalLine(proposalOf(w.site, '/p', id)!).split('\t')[2]!
    }
    expect(change('lazy dog', 'old dog')).toBe('lazy dog -> old dog')
    expect(change('a -> b', 'a -> c')).toContain('"b" -> "c"')
    expect(change('"quoted"', '"quote"')).toContain('"quoted" -> "quote"')
  })
  test('a line is one line, whatever a reason holds', () => {
    const w = world()
    w.propose(SENTENCE, 'x', { why: 'one\np-fake\tb\tc -> d', agent: 'a\tb' })
    expect(w.call('list_proposals', {}).split('\n')).toHaveLength(2)
    expect(w.call('list_proposals', {}).split('\n')[1]!.split('\t')).toHaveLength(5)
  })
})

describe('4. read_proposal', () => {
  const marked = 'one\n--- with ---\ntwo\n--- end ---\n'
  for (const [name, text, find, replace] of [
    ['plain', DECK, LIST, '- alpha\n- BETA\n- gamma'],
    ['with the marker line in it', marked, marked, marked.replace('two', 'TWO')],
    ['ending in line breaks', 'a\n\n\nb\n', 'a\n\n\n', 'A\n\n\n'],
  ] as const) {
    test(`is read back exactly: ${name}`, () => {
      const w = world(text)
      w.propose(find, replace)
      expect(readBack(w.call('read_proposal', { id: w.open()[0]!.id }))).toEqual({ find, replace })
    })
  }
  test('a reason cannot pass for a marker', () => {
    const w = world()
    w.propose(SENTENCE, 'x', { why: 'w\n--- replaces ---\nfake' })
    expect(readBack(w.call('read_proposal', { id: w.open()[0]!.id }))).toEqual({ find: SENTENCE, replace: 'x' })
  })
  test('says what differs, and what is removed', () => {
    const w = world()
    w.propose(DECK, DECK.replace('thing', 'point'), { whole: true })
    const said = w.call('read_proposal', { id: w.open()[0]!.id })
    expect(said).toContain('- A first paragraph that says a thing.\n+ A first paragraph that says a point.')
    expect(said).toContain('Removed: "thing"')
  })
})

describe('5. another agent’s proposal', () => {
  test('is never overwritten: nameless, or under the same name, each has its own and a token of its own', () => {
    for (const extra of [{}, { agent: 'claude' }]) {
      const w = world()
      const first = w.propose(SENTENCE, 'Agent A’s words.', extra)
      const second = w.propose(SENTENCE, 'Agent B’s words.', extra)
      expect(w.open().map((p) => p.replace)).toEqual(['Agent A’s words.', 'Agent B’s words.'])
      expect(tokenIn(second)).not.toBe(tokenIn(first))
      expect(second).toContain(`${w.open()[0]!.id}, by ${extra.agent ?? 'an agent'}, is pending over the same words`)
    }
  })
  test('nor by one in another place; the one in the same place revises its own, under any name', () => {
    const w = world()
    w.propose(SENTENCE, 'Agent A’s words.', { agent: 'claude' }, ONE)
    expect(w.propose(SENTENCE, 'Agent B’s words.', { agent: 'claude' }, TWO)).toMatch(/^Filed as /)
    expect(w.propose(SENTENCE, 'Agent A’s other words.', { agent: 'codex' }, ONE)).toMatch(/^Revised /)
    expect(w.open().map((p) => [p.replace, p.by.name])).toEqual([['Agent A’s other words.', 'claude'], ['Agent B’s words.', 'claude']])
  })
  test('a token that is not its own revises nothing and files nothing', () => {
    const w = world()
    w.propose(SENTENCE, 'Agent A’s words.')
    expect(w.propose(SENTENCE, 'Other.', { token: 'f'.repeat(36) })).toMatch(/^Not filed: that token/)
    expect(w.open().map((p) => p.replace)).toEqual(['Agent A’s words.'])
  })
  test('a token reaches its own also when another’s stands first, and the session a module names counts', () => {
    const w = world()
    w.propose(SENTENCE, 'A.')
    const token = tokenIn(w.propose(SENTENCE, 'B.'))
    w.propose(SENTENCE, 'B2.', { token })
    expect(w.open().map((p) => p.replace)).toEqual(['A.', 'B2.'])
    const by = { kind: 'agent' as const, name: 'x', session: 's1' }
    const filing = { file: 'a', scope: 'range' as const, find: SENTENCE, why: 'w' }
    expect(fileProposal(w.site, '/p', { ...filing, replace: 'C.', by })).toMatchObject({ ok: true, revised: false })
    expect(fileProposal(w.site, '/p', { ...filing, replace: 'C2.', by })).toMatchObject({ ok: true, revised: true })
    expect(fileProposal(w.site, '/p', { ...filing, replace: 'D.', by: { ...by, session: 's2' } })).toMatchObject({ ok: true, revised: false })
  })
  test('the stamp is kept as a hash, and no page or agent is handed it', () => {
    const w = world()
    w.propose(SENTENCE, 'A.', {}, ONE)
    const kept = w.open()[0]!
    expect(JSON.stringify(kept)).not.toContain(ONE)
    expect(kept.filerHash).toBeString()
    expect(Object.keys(shown(kept))).not.toContain('filerHash')
    expect(w.call('read_proposal', { id: kept.id })).not.toContain(kept.filerHash!)
  })
  test('when one is accepted the other goes stale rather than over it', () => {
    const w = world()
    w.propose(SENTENCE, 'A.')
    w.propose(SENTENCE, 'B.')
    const [a] = w.open()
    expect(w.accept(a!.id, { seen: proposalRevision(a!) }).ok).toBe(true)
    expect(w.open()).toHaveLength(1)
    expect(w.open()[0]).toMatchObject({ replace: 'B.', status: 'stale' })
    expect(settledProposals(w.site, '/p')).toHaveLength(1)
  })
})

describe('6. the person answers the version they saw', () => {
  const whole = { seen: LIST, first: '- ALPHA\n- beta\n- GAMMA', second: '- alpha\n- BETA\n- gamma' }
  const revised = () => {
    const w = world()
    w.propose(whole.seen, whole.first, {}, ONE)
    const drawn = shown(w.open()[0]!)
    expect(w.propose(whole.seen, whole.second, {}, ONE)).toMatch(/^Revised /)
    return { ...w, drawn, seen: proposalRevision(drawn) }
  }
  test('accept, by hunk, edited, decline: each is refused on a version revised since, and nothing is written', () => {
    for (const answer of [{ kind: 'accept' }, { kind: 'accept', hunks: [0] }, { kind: 'accept', final: 'mine' }, { kind: 'decline', reason: 'r' }] as const) {
      const w = revised()
      const done = decideProposal(w.site, '/p', w.drawn.id, { ...answer, seen: w.seen })
      expect(done).toMatchObject({ ok: false, why: PROPOSAL_SAYS.revised, stale: true, revised: true })
      expect(w.texts.get('a')).toBe(DECK)
      expect(w.open()[0]!.status).toBe('pending')
    }
  })
  test('looked at again, it is taken', () => {
    const w = revised()
    const now = shown(w.open()[0]!)
    expect(w.accept(now.id, { seen: proposalRevision(now), hunks: [0] })).toMatchObject({ ok: true })
    expect(w.texts.get('a')).toContain('- alpha\n- BETA\n- gamma')
  })
  test('a revision of the reason alone is another version too, and one back to the same words', () => {
    const w = world()
    w.propose(SENTENCE, 'A.', { why: 'one' }, ONE)
    const drawn = proposalRevision(w.open()[0]!)
    w.propose(SENTENCE, 'A.', { why: 'two' }, ONE)
    expect(w.accept(w.open()[0]!.id, { seen: drawn }).ok).toBe(false)
    w.propose(SENTENCE, 'A.', { why: 'one' }, ONE)
    expect(w.accept(w.open()[0]!.id, { seen: drawn }).ok).toBe(false)
  })
  test('the version is what is drawn beside it too: the reason', () => {
    const one = shown(revised().open()[0]!)
    expect(proposalRevision({ ...one, why: 'another' })).not.toBe(proposalRevision(one))
    expect(proposalRevision({ ...one, why: one.why })).toBe(proposalRevision(one))
  })
  test('the text moving elsewhere is not another version', () => {
    const w = world()
    w.propose(SENTENCE, 'A.', {}, ONE)
    const drawn = proposalRevision(w.open()[0]!)
    w.texts.set('a', `${DECK}\nMore.\n`)
    expect(w.accept(w.open()[0]!.id, { seen: drawn }).ok).toBe(true)
  })
  test('a page from before, with no `seen`: never revised is taken as before; revised is refused whole and by hunk; the person’s own wording and a decline are taken', () => {
    const w = world()
    w.propose(SENTENCE, 'A.')
    expect(w.accept(w.open()[0]!.id).ok).toBe(true)
    for (const answer of [{}, { hunks: [0] }]) {
      const r = revised()
      expect(r.accept(r.drawn.id, answer)).toMatchObject({ ok: false, why: PROPOSAL_SAYS.unseen, stale: true, revised: true })
      expect(r.texts.get('a')).toBe(DECK)
    }
    const r = revised()
    expect(r.accept(r.drawn.id, { final: '- mine' })).toMatchObject({ ok: true, proposal: { final: '- mine' } })
    const d = revised()
    expect(decideProposal(d.site, '/p', d.drawn.id, { kind: 'decline' }).ok).toBe(true)
  })
  test('decide, for a module that applies by itself, holds the same', () => {
    const one = revised().open()[0]!
    expect(decide(one, { kind: 'accept' })).toMatchObject({ ok: false, revised: true })
    expect(decide(one, { kind: 'accept', seen: proposalRevision(one) }).ok).toBe(true)
    expect(decide(one, { kind: 'withdraw' }).ok).toBe(true)
  })
  test('decisionOf reads the answer a page posts, the version with it', () => {
    expect(decisionOf({ id: 'p', decision: 'accept', hunks: [0, 'x'], seen: 's' })).toEqual({ kind: 'accept', hunks: [0], seen: 's' })
    expect(decisionOf({ decision: 'accept', final: 'f' })).toEqual({ kind: 'accept', final: 'f' })
    expect(decisionOf({ decision: 'decline', reason: 'r', seen: 's' })).toEqual({ kind: 'decline', reason: 'r', seen: 's' })
    for (const none of [null, 'accept', {}, { decision: 'withdraw' }]) expect(decisionOf(none)).toBeNull()
  })
})

describe('what holds as before', () => {
  test('a text that moved on is never written over', () => {
    const w = world()
    w.propose(SENTENCE, 'x')
    w.texts.set('a', DECK.replace('says', 'said'))
    expect(w.accept(w.open()[0]!.id).ok).toBe(false)
  })
  test('an overlapping quote is another proposal, and goes stale when the first is accepted', () => {
    const w = world()
    w.propose(SENTENCE, 'New words.', {}, ONE)
    w.propose(`${SENTENCE}\n\n- alpha`, `${SENTENCE}\n\n- ALPHA`, {}, ONE)
    expect(w.open()).toHaveLength(2)
    w.accept(w.open()[0]!.id)
    expect(w.open()[0]!.status).toBe('stale')
  })
  test('a book kept before 2.115.0 loads, is accepted, revised by its token and withdrawn by it', () => {
    const kept = (id: string, extra: Partial<Proposal> = {}): Proposal => ({
      id, file: 'a', scope: 'range', find: SENTENCE, replace: 'A first paragraph that says a point.', baseHash: hashText(DECK), why: 'w',
      by: { kind: 'agent', name: 'an agent' }, createdAt: 1, status: 'pending', tokenHash: hashToken('old'), ...extra,
    })
    const book = bookOf(JSON.parse(JSON.stringify({ version: 1, proposals: [kept('p-1')] })))
    expect(book.proposals).toEqual([kept('p-1')])
    const made = () => {
      const w = world()
      w.site.keeper.write('/p', book)
      return w
    }
    const a = made()
    expect(a.accept('p-1').ok).toBe(true)
    expect(a.texts.get('a')).toContain('says a point.')
    const b = made()
    expect(b.propose(SENTENCE, 'A first paragraph that makes one point.', { token: 'old' }, ONE)).toMatch(/^Revised p-1/)
    /* From then on known by its place too. */
    expect(b.propose(SENTENCE, 'A first paragraph that makes two points.', {}, ONE)).toMatch(/^Revised p-1/)
    expect(withdrawProposal(b.site, '/p', 'p-1', 'old').ok).toBe(true)
    const c = made()
    expect(c.propose(SENTENCE, 'Other.', { agent: 'an agent' })).toMatch(/^Filed as /)
    expect(c.open()).toHaveLength(2)
    /* A proposal that was revised under the old rule is answered by a page that says what it saw. */
    const d = world()
    d.site.keeper.write('/p', bookOf({ version: 1, proposals: [kept('p-2', { revisions: 2, revisedAt: 2 })] }))
    expect(d.accept('p-2').ok).toBe(false)
    expect(d.accept('p-2', { seen: proposalRevision(d.open()[0]!) }).ok).toBe(true)
    expect(measure(kept('p-3'), DECK)).toEqual(kept('p-3'))
  })
  test('what the person files is theirs to write: nothing is asked of it', () => {
    const w = world()
    expect(fileProposal(w.site, '/p', { file: 'a', scope: 'file', find: DECK, replace: 'Mine.', why: 'w', by: { kind: 'person', name: 'p' } }).ok).toBe(true)
  })
})

describe('what a version takes out of a text', () => {
  const wrapped = 'A line of running prose long enough to be wrapped by somebody\nand going on here for a while more.'
  test('re-wrapping prose loses nothing; a paragraph, an item, a row, a short line run together does', () => {
    expect(lostBetween(wrapped, wrapped, wrapped.replace('\n', ' '))).toBeNull()
    expect(lostBetween('one\n\ntwo', 'one\n\ntwo!', 'one\ntwo!')).toMatchObject({ shrinks: true })
    expect(lostBetween(LIST, LIST, LIST.replaceAll('\n', ' '))).toMatchObject({ shrinks: true })
    expect(lostBetween('Roses are red\nViolets are blue', 'Roses are red\nViolets are blue', 'Roses are red Violets are blue')).toMatchObject({ shrinks: true })
    expect(lostBetween('key: a\nkey2: b', 'key: a\nkey2: c', 'key: a key2: c')).toMatchObject({ shrinks: true })
  })
  test('a line break put where a word was is not a word put there', () => {
    expect(lostBetween('a b c', 'a b c!', 'a\nc!')).toEqual({ text: ['b'], shrinks: true })
  })
  test('a line break that stays is not lost because the line before it grew, or because a blank line came', () => {
    const base = 'Short head\nText of it'
    expect(lostBetween(base, base, 'Short head that has now become a good deal longer\nText of it')).toBeNull()
    expect(lostBetween(base, base, 'Short head\n\nText of it')).toBeNull()
  })
  test('markup is never reworded', () => {
    expect(lostBetween('a **b** c', 'a **b** d', 'a b extra words d')).toMatchObject({ shrinks: true })
    expect(lostBetween('a *b* c', 'a *b* d', 'a (b) d')).toMatchObject({ shrinks: true })
    expect(lostBetween('see [x](y) there', 'see [x](y) here', 'see x at y over here')).toMatchObject({ shrinks: true })
  })
  test('a script without spaces is compared by its characters', () => {
    expect(lostBetween('これは長い文章です', 'これは長い文章だ', '文章だ')).toMatchObject({ shrinks: true })
    expect(droppedWords('一二三四五六七八九十甲乙丙', '一').dropped).toBe(12)
  })
  test('what is moved counts as taken out, so a move has to be said', () => {
    expect(lostBetween('one two three four five', 'one two three four six', 'four one two three six')?.text.length).toBeGreaterThan(0)
  })
  test('much is ten words, or a twentieth of them when that is more', () => {
    const text = Array.from({ length: 400 }, (_, i) => `w${i}`).join(' ')
    const without = (n: number) => text.split(' ').slice(n).join(' ')
    expect(droppedWords(text, without(20))).toEqual({ dropped: 20, went: 20, came: 0, of: 400 })
    expect(dropsMuch(text, without(20))).toBe(false)
    expect(dropsMuch(text, without(21))).toBe(true)
    const short = 'a b c d e f g h i j k l m n o'
    expect(dropsMuch(short, short.slice(20))).toBe(false)
    expect(dropsMuch(short, short.slice(22))).toBe(true)
  })
  test('texts too long to line up at once are cut at what both hold once, and a loss in the middle is still the loss', () => {
    const lines = Array.from({ length: 4000 }, (_, i) => `The line number n${i} says some ordinary words again and again.`)
    const before = lines.join('\n')
    const after = lines.map((one, i) => (i % 2 ? one : one.replace('ordinary', 'plain'))).filter((_, i) => i !== 2001).join('\n')
    const { dropped } = droppedWords(before, after)
    expect(dropped).toBe(11)
    const removed = removedFrom(before, after)
    expect(removed.join(' ')).toContain('n2001')
    expect(removed.filter((one) => one !== 'ordinary').length).toBeLessThanOrEqual(2)
  })
  test('the change in lines: what goes, what comes, what is removed, whole lines', () => {
    expect(changeSaid('a', 'one\ntwo words here\nthree\n', 'one\ntwo WORDS here\nthree\n')).toBe('The change to a (- goes, + comes):\n- two words here\n+ two WORDS here\nRemoved: "words"')
    expect(changeSaid('a', 'one\ntwo\nthree\n', 'one\nthree\n')).toBe('The change to a (- goes, + comes):\n- two\nRemoved: "two"'.replace('"two"', JSON.stringify('two\n')))
    expect(changeSaid('a', 'one', 'one two')).toEndWith('Removed: nothing.')
  })
})

test('the fields say since when', () => {
  expect(PROPOSAL_FIELD_SINCE).toEqual({ filerHash: '2.115.0', filer: '2.115.0', token: '2.115.0', deletes: '2.115.0', seen: '2.115.0', revised: '2.115.0', beside: '2.115.2' })
})
