import { type Decision, type Filing, type Proposal, type ProposalBook, type ShownProposal } from './core.js';
import { type Lost } from './kept.js';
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
    read(project: string): ProposalBook;
    /** Throws `ProposalsUnreadable` rather than write over a book that cannot be read. */
    write(project: string, book: ProposalBook): void;
}
/**
 * The book is there and cannot be read (2.115.1): a git merge left in it, half a file, no permission.
 * That is not "no proposals": nothing is listed as empty, nothing is filed or answered, and the file is
 * kept as it is. Filing, answering and withdrawing return it as their refusal (`unreadable`), the tools
 * say its `message`, and a read (`openProposals`, `settledProposals`, `proposalOf`, `measured`) throws it.
 */
export declare class ProposalsUnreadable extends Error {
    /** What cannot be read: the file. */
    readonly path: string;
    name: string;
    constructor(
    /** What cannot be read: the file. */
    path: string, reason: string);
}
export interface ProposalSite {
    keeper: ProposalKeeper;
    /** The text named `file` in this project as it is NOW, or null when there is none. */
    text(project: string, file: string): string | null;
    /** Write a text: what Accept does. Without it a proposal can be filed and declined but never accepted. */
    write?(project: string, file: string, text: string, proposal: Proposal): {
        ok: true;
    } | {
        ok: false;
        why: string;
    };
    /**
     * A proposal was answered or withdrawn: tell the filer where there is a way to, and the page. 2.75.0:
     * hand it to a `proposalDigester` (`./digest.ts`) to tell the filer once, when the person has answered
     * all of its proposals at that text (`digestNews`); `decisionNews` is the line for one decision.
     */
    onSettled?(project: string, proposal: Proposal): void;
    /** The book changed: a page that subscribes is told. `file` names the text concerned where one call concerned one. */
    onChanged?(project: string, file?: string): void;
    now?(): number;
}
/** Every open proposal, measured against the texts as they are now (and the book moved on when that changed anything). */
export declare function openProposals(site: ProposalSite, project: string, file?: string): Proposal[];
/** What became of the settled ones, newest first. */
export declare function settledProposals(site: ProposalSite, project: string, file?: string): Proposal[];
/** One proposal by id, measured, or null. */
export declare function proposalOf(site: ProposalSite, project: string, id: string): Proposal | null;
/** The book with every open proposal measured; written back when any moved. */
export declare function measured(site: ProposalSite, project: string): ProposalBook;
/** Who is filing, and what it says of its filing (2.115.0): what makes a filing a revision, and what it may delete. */
export interface FilingBy {
    /** What the HOST stamps on the filer's calls (its place token, a session; a module's own constant for what it files itself). Never anything the filer says of itself. */
    filer?: string | null;
    /** The token handed out when the proposal was filed: the filer revises that one, whatever it is called now. */
    token?: string | null;
    /** The filer says it means to delete: a revision may drop what its earlier version kept, a whole rewrite may drop much. */
    deletes?: boolean;
}
/** Why a filing is not taken. `lost`: what it would delete unseen; `earlier`: the pending proposal it would have replaced. */
export interface NotFiled {
    ok: false;
    why: string;
    lost?: Lost;
    earlier?: ShownProposal;
    /** 2.115.1. The book cannot be read (`ProposalsUnreadable`). */
    unreadable?: true;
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
export declare function fileProposal(site: ProposalSite, project: string, filing: Omit<Filing, 'tokenHash' | 'filerHash' | 'id' | 'now'> & FilingBy): {
    ok: true;
    proposal: ShownProposal;
    token: string | null;
    revised: boolean;
    lost?: Lost;
    beside: ShownProposal[];
} | NotFiled;
/**
 * The person's answer. Accept applies the text through `site.write` (refused in
 * words when the text moved, and nothing is written); decline keeps the reason.
 * 2.115.0: so is an answer to a version the person did not see (`Decision.seen`),
 * which is `stale` with `revised`: the page reads the proposal again.
 * The settled proposal is told to `onSettled`.
 */
export declare function decideProposal(site: ProposalSite, project: string, id: string, decision: Exclude<Decision, {
    kind: 'withdraw';
}>): {
    ok: true;
    proposal: ShownProposal;
    stale: false;
} | {
    ok: false;
    why: string;
    stale: boolean;
    revised?: true;
    unreadable?: true;
};
/** The filer takes it back, proving itself with the token it was handed. */
export declare function withdrawProposal(site: ProposalSite, project: string, id: string, token: string): {
    ok: true;
    proposal: ShownProposal;
} | {
    ok: false;
    why: string;
    unreadable?: true;
};
/** A keeper over a map, for tests and for a module that keeps its book elsewhere. */
export declare function memoryKeeper(): ProposalKeeper & {
    books: Map<string, ProposalBook>;
};
