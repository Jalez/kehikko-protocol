import {
  apply,
  decide,
  file as fileOne,
  filerFits,
  hashFiler,
  measureAll,
  mintToken,
  openOf,
  proposalById,
  settledOf,
  shown,
  tokenFits,
  withProposal,
  type Decision,
  type Filing,
  type Proposal,
  type ProposalBook,
  type ShownProposal,
} from './core.js'
import { dropsMuch, droppedWords, lostBetween, removedFrom, type Lost } from './kept.js'

/**
 * A module's proposals, kept and answered: the one set of operations its MCP door
 * (`./door.ts`), its page's routes and its tests all go through (2.71.0). Pure
 * over what the module hands it — a keeper for the book, a reader and a writer
 * for its texts — so a test runs it on a map and the module runs it on files
 * (`kehikot-module-protocol/proposals/store`).
 */

/** Where the book is kept: per project. The file store is `fileKeeper` in `/proposals/store`. */
export interface ProposalKeeper {
  /** The book; an empty one when there is none yet. Throws `ProposalsUnreadable` when there is one that cannot be read. */
  read(project: string): ProposalBook
  /** Throws `ProposalsUnreadable` rather than write over a book that cannot be read. */
  write(project: string, book: ProposalBook): void
}

/**
 * The book is there and cannot be read (2.115.1): a git merge left in it, half a file, no permission.
 * That is not "no proposals": nothing is listed as empty, nothing is filed or answered, and the file is
 * kept as it is. Filing, answering and withdrawing return it as their refusal (`unreadable`), the tools
 * say its `message`, and a read (`openProposals`, `settledProposals`, `proposalOf`, `measured`) throws it.
 */
export class ProposalsUnreadable extends Error {
  override name = 'ProposalsUnreadable'
  constructor(
    /** What cannot be read: the file. */
    readonly path: string,
    reason: string,
  ) {
    super(`The proposals kept in ${path} cannot be read: ${reason} Nothing was written and that file is kept as it is. Put it right or move it away, then try again.`)
  }
}

/** The refusal for a book that cannot be read; anything else goes on. */
function unreadable(error: unknown): { ok: false; why: string; unreadable: true } {
  if (error instanceof ProposalsUnreadable) return { ok: false, why: error.message, unreadable: true }
  throw error
}

export interface ProposalSite {
  keeper: ProposalKeeper
  /** The text named `file` in this project as it is NOW, or null when there is none. */
  text(project: string, file: string): string | null
  /** Write a text: what Accept does. Without it a proposal can be filed and declined but never accepted. */
  write?(project: string, file: string, text: string, proposal: Proposal): { ok: true } | { ok: false; why: string }
  /**
   * A proposal was answered or withdrawn: tell the filer where there is a way to, and the page. 2.75.0:
   * hand it to a `proposalDigester` (`./digest.ts`) to tell the filer once, when the person has answered
   * all of its proposals at that text (`digestNews`); `decisionNews` is the line for one decision.
   */
  onSettled?(project: string, proposal: Proposal): void
  /** The book changed: a page that subscribes is told. `file` names the text concerned where one call concerned one. */
  onChanged?(project: string, file?: string): void
  now?(): number
}

/** Every open proposal, measured against the texts as they are now (and the book moved on when that changed anything). */
export function openProposals(site: ProposalSite, project: string, file?: string): Proposal[] {
  const book = measured(site, project)
  return openOf(book, file)
}

/** What became of the settled ones, newest first. */
export function settledProposals(site: ProposalSite, project: string, file?: string): Proposal[] {
  return settledOf(site.keeper.read(project), file)
}

/** One proposal by id, measured, or null. */
export function proposalOf(site: ProposalSite, project: string, id: string): Proposal | null {
  return proposalById(measured(site, project), id)
}

/** The book with every open proposal measured; written back when any moved. */
export function measured(site: ProposalSite, project: string): ProposalBook {
  const book = site.keeper.read(project)
  const next = measureAll(book.proposals, (file) => site.text(project, file))
  const moved = next.some((one, i) => one !== book.proposals[i])
  if (!moved) return book
  const kept: ProposalBook = { ...book, version: 1, proposals: next }
  site.keeper.write(project, kept)
  site.onChanged?.(project)
  return kept
}

/** Who is filing, and what it says of its filing (2.115.0): what makes a filing a revision, and what it may delete. */
export interface FilingBy {
  /** What the HOST stamps on the filer's calls (its place token, a session; a module's own constant for what it files itself). Never anything the filer says of itself. */
  filer?: string | null
  /** The token handed out when the proposal was filed: the filer revises that one, whatever it is called now. */
  token?: string | null
  /** The filer says it means to delete: a revision may drop what its earlier version kept, a whole rewrite may drop much. */
  deletes?: boolean
}

/** Why a filing is not taken. `lost`: what it would delete unseen; `earlier`: the pending proposal it would have replaced. */
export interface NotFiled {
  ok: false
  why: string
  lost?: Lost
  earlier?: ShownProposal
  /** 2.115.1. The book cannot be read (`ProposalsUnreadable`). */
  unreadable?: true
}

/**
 * File a proposal over a text as it is now. Hands back the proposal as the
 * filer sees it and, when the filing is an agent's, the token that lets it
 * withdraw the proposal later. The same filer proposing again over the same
 * quoted text of the same file REVISES its pending proposal rather than filing
 * a second one.
 *
 * 2.115.0. The same filer is the one with the token or with what the host stamps
 * on its calls (`FilingBy`), never one that gives the same name: two agents over
 * the same words are two proposals, and `beside` names the others. A revision
 * that would drop text its earlier version kept is refused without `deletes`
 * (`lostBetween`), and so is a rewrite of a whole text that drops much of it
 * (`dropsMuch`); nothing is changed by a refusal.
 */
export function fileProposal(
  site: ProposalSite,
  project: string,
  filing: Omit<Filing, 'tokenHash' | 'filerHash' | 'id' | 'now'> & FilingBy,
): { ok: true; proposal: ShownProposal; token: string | null; revised: boolean; lost?: Lost; beside: ShownProposal[] } | NotFiled {
  try {
    return filed(site, project, filing)
  } catch (error) {
    return unreadable(error)
  }
}

function filed(site: ProposalSite, project: string, filing: Parameters<typeof fileProposal>[2]): ReturnType<typeof fileProposal> {
  const { filer, token, deletes, ...asked } = filing
  const text = site.text(project, asked.file)
  if (text === null) return { ok: false, why: `There is no text called ${JSON.stringify(asked.file)} in this project to propose a change to.` }
  const now = site.now?.() ?? Date.now()
  const book = measured(site, project)
  const over = openOf(book, asked.file).filter((one) => one.by.kind === asked.by.kind && one.scope === asked.scope && one.find === asked.find)
  /* Its own over the same words: by the token it holds, else by what the host says of who is calling. Never by a name. */
  const own = token
    ? over.find((one) => tokenFits(one, token))
    : over.find((one) => filerFits(one, filer) || (Boolean(asked.by.session) && one.by.session === asked.by.session))
  if (token && !own) {
    return { ok: false, why: 'Not filed: that token is not the one of a pending proposal over those words. list_proposals says what became of yours. To file a new proposal, leave the token out.' }
  }
  const minted = asked.by.kind === 'agent' && !own?.tokenHash ? mintToken() : null
  const tokenHash = own?.tokenHash ?? minted?.hash
  const filerHash = own?.filerHash ?? (filer ? hashFiler(filer) : undefined)
  const made = fileOne(text, {
    ...asked,
    /* A revision is by whoever filed it, whatever name it gives this time. */
    ...(own ? { by: own.by } : {}),
    now: own?.createdAt ?? now,
    id: own?.id,
    ...(tokenHash ? { tokenHash } : {}),
    ...(filerHash ? { filerHash } : {}),
  })
  if (!made.ok) return made
  /* Its words are in the text once and it is out of date all the same: they stand in other words than it quoted.
     To take that for what its filer means now would be to guess. */
  if (own?.status === 'stale' && own.scope === 'range') {
    return { ok: false, why: `Not revised: ${own.stale?.said ?? 'the text changed under it.'} Read the text as it is now and quote whole words of it, or withdraw ${own.id} with its token and propose over these words again.`, earlier: shown(own) }
  }
  let lost: Lost | null = null
  if (asked.by.kind !== 'person') {
    lost = own ? lostBetween(own.find, own.replace, asked.replace) : null
    if (own && lost?.shrinks && !deletes) {
      return { ok: false, why: 'Not revised: it would also delete text your proposal so far keeps. Nothing has changed.', lost, earlier: shown(own) }
    }
    /* Against what the text holds, not against the version before: small steps would otherwise add up unsaid. */
    if (asked.scope === 'file' && !deletes && dropsMuch(asked.find, asked.replace)) {
      const { dropped, of } = droppedWords(asked.find, asked.replace)
      /* A revision that drops no more than the version that was let through says nothing new. */
      if (!own || dropped > droppedWords(own.find, own.replace).dropped) return {
        ok: false,
        why: `${own ? 'Not revised' : 'Not filed'}: that rewrite of the whole text drops ${dropped} of its ${of} words with nothing in their place. Nothing has changed.`,
        lost: { text: removedFrom(asked.find, asked.replace), shrinks: true },
        ...(own ? { earlier: shown(own) } : {}),
      }
    }
  }
  const proposal: Proposal = own ? { ...made.proposal, revisedAt: now, revisions: (own.revisions ?? 0) + 1 } : made.proposal
  site.keeper.write(project, withProposal(book, proposal))
  site.onChanged?.(project, asked.file)
  return {
    ok: true,
    proposal: shown(proposal),
    token: minted?.token ?? null,
    revised: own !== undefined,
    ...(lost ? { lost } : {}),
    beside: over.filter((one) => one !== own).map(shown),
  }
}

/**
 * The person's answer. Accept applies the text through `site.write` (refused in
 * words when the text moved, and nothing is written); decline keeps the reason.
 * 2.115.0: so is an answer to a version the person did not see (`Decision.seen`),
 * which is `stale` with `revised`: the page reads the proposal again.
 * The settled proposal is told to `onSettled`.
 */
export function decideProposal(
  site: ProposalSite,
  project: string,
  id: string,
  decision: Exclude<Decision, { kind: 'withdraw' }>,
): { ok: true; proposal: ShownProposal; stale: false } | { ok: false; why: string; stale: boolean; revised?: true; unreadable?: true } {
  try {
    return decided(site, project, id, decision)
  } catch (error) {
    return { ...unreadable(error), stale: false }
  }
}

function decided(site: ProposalSite, project: string, id: string, decision: Parameters<typeof decideProposal>[3]): ReturnType<typeof decideProposal> {
  const book = measured(site, project)
  const one = proposalById(book, id)
  if (!one) return { ok: false, why: 'There is no proposal by that id here.', stale: false }
  const now = site.now?.() ?? Date.now()
  const settled = decide(one, { ...decision, now: decision.now ?? now })
  if (!settled.ok) return { ok: false, why: settled.why, stale: one.status === 'stale' || settled.revised === true, ...(settled.revised ? { revised: true as const } : {}) }
  if (decision.kind === 'accept') {
    if (!site.write) return { ok: false, why: 'This module does not apply proposals; nothing was written.', stale: false }
    const text = site.text(project, one.file)
    const applied = apply(text ?? '', text === null ? { ...one, status: 'stale', stale: { reason: 'gone', said: `${one.file} is no longer there.` } } : one, settled.proposal.final)
    if (!applied.ok) return { ok: false, why: applied.why, stale: applied.stale }
    const written = site.write(project, one.file, applied.text, settled.proposal)
    if (!written.ok) return { ok: false, why: written.why, stale: false }
  }
  site.keeper.write(project, withProposal(site.keeper.read(project), settled.proposal))
  site.onSettled?.(project, settled.proposal)
  site.onChanged?.(project, one.file)
  return { ok: true, proposal: shown(settled.proposal), stale: false }
}

/** The filer takes it back, proving itself with the token it was handed. */
export function withdrawProposal(site: ProposalSite, project: string, id: string, token: string): { ok: true; proposal: ShownProposal } | { ok: false; why: string; unreadable?: true } {
  try {
    return withdrawn(site, project, id, token)
  } catch (error) {
    return unreadable(error)
  }
}

function withdrawn(site: ProposalSite, project: string, id: string, token: string): ReturnType<typeof withdrawProposal> {
  const book = measured(site, project)
  const one = proposalById(book, id)
  if (!one) return { ok: false, why: 'There is no proposal by that id in this project. list_proposals shows what there is.' }
  if (one.status !== 'pending' && one.status !== 'stale') return { ok: false, why: `That proposal was already ${one.status}, so it can no longer be withdrawn.` }
  if (!tokenFits(one, token)) return { ok: false, why: 'That proposal is not yours to withdraw: the token does not match the one propose_change returned for it.' }
  const settled = decide(one, { kind: 'withdraw', now: site.now?.() ?? Date.now() })
  if (!settled.ok) return settled
  site.keeper.write(project, withProposal(book, settled.proposal))
  site.onSettled?.(project, settled.proposal)
  site.onChanged?.(project, one.file)
  return { ok: true, proposal: shown(settled.proposal) }
}

/** A keeper over a map, for tests and for a module that keeps its book elsewhere. */
export function memoryKeeper(): ProposalKeeper & { books: Map<string, ProposalBook> } {
  const books = new Map<string, ProposalBook>()
  return {
    books,
    read: (project) => books.get(project) ?? { version: 1, proposals: [] },
    write: (project, book) => void books.set(project, book),
  }
}
