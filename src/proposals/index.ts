/**
 * Proposed changes to the texts a module keeps (2.71.0): the model, the diff,
 * measuring and applying with stale detection, deciding with a reason, the
 * book, the sentences, and the four MCP tools. Pure — no filesystem, no DOM —
 * so a server, a page and a test import the same thing. The file store is
 * `kehikot-module-protocol/proposals/store`, the React parts
 * `kehikot-module-protocol/client/proposals`. Design notes: docs/proposals.md.
 */

export {
  PROPOSAL_STATUSES,
  STALE_REASONS,
  ACCEPT_WAYS,
  PROPOSAL_MOST,
  PROPOSAL_SAYS,
  BOOK_KEEPS_SETTLED,
  fingerprint,
  hashText,
  mintProposalId,
  mintToken,
  hashToken,
  tokenFits,
  hashFiler,
  filerFits,
  proposalRevision,
  shown,
  locate,
  standing,
  file,
  measure,
  measureAll,
  staleSaid,
  apply,
  decide,
  decisionOf,
  proposalHunks,
  emptyBook,
  bookOf,
  oddSaid,
  withProposal,
  openOf,
  settledOf,
  proposalById,
  outcomeSaid,
  decisionNews,
  proposalLine,
  countSaid,
  type Proposal,
  type ShownProposal,
  type ProposalAuthor,
  type ProposalStatus,
  type StaleReason,
  type AcceptWay,
  type Filing,
  type Decision,
  type ProposalBook,
} from './core.js'

export { besideAt, BESIDE_MOST, type Beside } from './words.js'

export { tokenize, diffBlocks, hunksOf, takeHunks, partOf, type Block, type Hunk } from './diff.js'

export { removedFrom, lostBetween, droppedWords, dropsMuch, changeSaid, WHOLE_DROPS_MOST, CHANGE_SAID_MOST, type Lost } from './kept.js'

export {
  openProposals,
  settledProposals,
  proposalOf,
  measured,
  fileProposal,
  decideProposal,
  withdrawProposal,
  memoryKeeper,
  ProposalsUnreadable,
  type FilingBy,
  type NotFiled,
  type ProposalKeeper,
  type ProposalSite,
} from './site.js'

export { PROPOSAL_TOOL_NAMES, isProposalTool, proposalTools, answerProposalTool, type ProposalToolName, type ProposalToolDefinition, type ProposalDoorOptions, type ProposalCall } from './door.js'

export {
  DIGEST_QUIET_MS,
  DIGEST_REASONS_MOST,
  filerKey,
  digestNews,
  proposalDigester,
  type ProposalDigest,
  type ProposalDigester,
  type ProposalDigesterOptions,
} from './digest.js'
