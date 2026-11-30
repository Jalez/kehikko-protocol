import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import {
  DIGEST_QUIET_MS,
  ProposalsUnreadable,
  answerProposalTool,
  decideProposal,
  fileProposal,
  measured,
  memoryKeeper,
  openProposals,
  proposalDigester,
  proposalOf,
  settledProposals,
  withdrawProposal,
  type ProposalSite,
} from '../src/proposals/index.js'
import { bookPath, fileKeeper, textFiles } from '../src/proposals/store.js'

/* 2.115.1. A book that cannot be read is said and kept: never an empty one, never written over. */

const BASE = 'The quick brown fox\njumps over the lazy dog.\n'
let project = ''
let path = ''
let site: ProposalSite
const filing = { file: 'a.md', scope: 'range' as const, find: 'lazy dog', replace: 'old dog', why: 'w', by: { kind: 'agent' as const, name: 'x' } }
beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), 'kehikot-unreadable-'))
  path = bookPath(project, 'kehikot.slides')!
  writeFileSync(join(project, 'a.md'), BASE)
  const files = textFiles({ dir: () => project })
  site = { keeper: fileKeeper('kehikot.slides'), text: files.text, write: files.write }
})
afterEach(() => rmSync(project, { recursive: true, force: true }))

function filed(): { id: string; token: string; book: string } {
  const made = fileProposal(site, project, filing)
  if (!made.ok) throw new Error(made.why)
  return { id: made.proposal.id, token: made.token!, book: readFileSync(path, 'utf8') }
}
function put(text: string): void {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}
const merged = (book: string) => `<<<<<<< HEAD\n${book}=======\n${book}>>>>>>> other\n`

const broken: [string, (book: string) => string, string][] = [
  ['a git merge left in it', merged, 'a git merge was left in it.'],
  ['half a file', (book) => book.slice(0, -20), 'it is not JSON.'],
  ['an empty file', () => '', 'it is not JSON.'],
  ['JSON of another shape', () => '[]', 'not a list of proposals.'],
  ['null', () => 'null', 'not a list of proposals.'],
  ['proposals that are no list', () => '{"version":1,"proposals":{}}', 'not a list of proposals.'],
]

describe('a book that cannot be read', () => {
  for (const [name, make, reason] of broken) {
    test(`${name}: refused everywhere in one sentence, and nothing is written`, () => {
      const { id, token, book } = filed()
      const bad = make(book)
      put(bad)
      const call = (tool: string, args: Record<string, unknown> = {}) => answerProposalTool(site, { what: 'a deck' }, tool, { project, file: 'a.md', ...args }) as string

      for (const read of [() => openProposals(site, project), () => settledProposals(site, project), () => proposalOf(site, project, id), () => measured(site, project)]) expect(read).toThrow(ProposalsUnreadable)
      for (const refused of [
        fileProposal(site, project, filing),
        decideProposal(site, project, id, { kind: 'accept' }),
        decideProposal(site, project, id, { kind: 'decline' }),
        withdrawProposal(site, project, id, token),
      ]) {
        expect(refused).toMatchObject({ ok: false, unreadable: true })
        const why = refused.ok ? '' : refused.why
        expect(why).toContain(`${path} cannot be read`)
        expect(why).toContain(reason)
      }
      for (const said of [
        call('propose_change', { find: 'lazy dog', replace: 'x', why: 'w' }),
        call('list_proposals'),
        call('read_proposal', { id }),
        call('withdraw_proposal', { id, token }),
      ]) {
        expect(said).toContain(reason)
        expect(said).toContain('kept as it is')
        expect(said).not.toContain('No proposed changes')
      }
      expect(() => site.keeper.write(project, { version: 1, proposals: [] })).toThrow(ProposalsUnreadable)
      expect(() => site.keeper.write(project, JSON.parse(book))).toThrow(ProposalsUnreadable)
      expect(readFileSync(path, 'utf8')).toBe(bad)
      expect(readdirSync(dirname(path))).toEqual(['all.json'])
      expect(readFileSync(join(project, 'a.md'), 'utf8')).toBe(BASE)

      /* Put right, everything is there again. */
      put(book)
      expect(openProposals(site, project).map((one) => one.id)).toEqual([id])
      expect(decideProposal(site, project, id, { kind: 'accept' }).ok).toBe(true)
    })
  }
  test('something there that is no file', () => {
    mkdirSync(path, { recursive: true })
    expect(() => openProposals(site, project)).toThrow(ProposalsUnreadable)
    expect(fileProposal(site, project, filing)).toMatchObject({ ok: false, unreadable: true })
    expect(existsSync(path)).toBe(true)
  })
  test('a missing file is an empty book, and an empty list in one too', () => {
    expect(openProposals(site, project)).toEqual([])
    put('{"version":1,"proposals":[]}')
    expect(openProposals(site, project)).toEqual([])
    expect(fileProposal(site, project, filing).ok).toBe(true)
  })
  test('moved away, a new book is begun', () => {
    filed()
    put('{')
    rmSync(path)
    expect(fileProposal(site, project, filing).ok).toBe(true)
  })
  test('any other error is not hidden as one', () => {
    const other: ProposalSite = { ...site, keeper: { ...memoryKeeper(), read: () => { throw new TypeError('a fault') } } }
    expect(() => fileProposal(other, project, filing)).toThrow(TypeError)
    expect(() => decideProposal(other, project, 'p', { kind: 'decline' })).toThrow(TypeError)
    expect(() => withdrawProposal(other, project, 'p', 't')).toThrow(TypeError)
    expect(() => answerProposalTool(other, { what: 'a deck' }, 'list_proposals', { project })).toThrow(TypeError)
  })
})

test('a digest waits while what is open cannot be read, and is sent when it can', async () => {
  const sent: string[] = []
  let run: (() => void) | null = null
  const digester = proposalDigester({
    open: (p, file) => openProposals(site, p, file),
    send: ({ text }) => void sent.push(text),
    setTimer: (go, ms) => ((run = go), expect(ms).toBe(DIGEST_QUIET_MS), go),
    clearTimer: () => {},
  })
  site = { ...site, onSettled: (p, one) => digester.settled(p, one) }
  const { id } = filed()
  expect(decideProposal(site, project, id, { kind: 'decline', reason: 'No.' }).ok).toBe(true)
  const good = readFileSync(path, 'utf8')
  put('{')
  run!()
  await digester.flush()
  expect(sent).toEqual([])
  expect(digester.waiting()).toBe(1)
  put(good)
  await digester.flush()
  expect(sent).toHaveLength(1)
})
