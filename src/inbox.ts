import { z } from './zod.js'
import { LIMITS } from './limits.js'
import { EPIC_SLUG, KEHIKKO_KEY } from './ids.js'
import { kehikkoSchema, ref } from './fragments.js'
import { placeSpace, spaceNodeSchema, spaceRefPathSchema } from './spaces.js'
import { SPACE_WITH_EPIC, spaceGoesWithEpic } from './compat.js'
import { ACTIVITY_PRIORITIES, ACTIVITY_STATES } from './activity.js'
import { NOTICE_LIMITS, aNotice, noticeAboutSchema, noticeTextSchema, noticeToSchema, overlapSchema } from './notices.js'
import { agentSessionRefSchema, messageChoicesSchema } from './agent-messages.js'

/**
 * 2.79.0. The person's Inbox, shown by a module's PAGE: the host keeps ONE record of what modules
 * need, are doing and have said (what `activity.set` reports), and a module that declares
 * `inbox:person` reads it and acts on it for the person — marks a thing seen, dismisses it,
 * forgets it from the log, answers its question, goes to it, or stops showing a module there.
 *
 * Every one of these is the PERSON's, and so a page's alone: a host answers them from a module's
 * frame and nowhere else — never from a module's server (none is in `SERVER_METHODS`, so
 * `serverAskSchema` refuses them), never from an agent's tool. A host holds every act but `seen`
 * to the person's fresh press inside the frame and declines it without one (`actNeedsPress`);
 * reading needs none.
 *
 * The record changes and the host says so with `kehikot.inbox` (`inboxMessageSchema`): `changed`
 * (read again; the `rev` is the record's), or `next` (the person asked for the next thing that
 * needs them, by the host's own shortcut: the page goes to it with `inbox.open`). A host sends it
 * only to a frame whose manifest declares `inbox:person`. Design notes: docs/inbox.md.
 */

/** The methods only a module's page may ask, and only for the person. None is a server method. */
export const PERSON_METHODS = [
  'inbox.read',
  'inbox.log',
  'inbox.act',
  'inbox.answer',
  'inbox.say',
  'inbox.open',
  'inbox.use',
  /* 2.88.0: a tracker item no epic names, adopted into one or no longer tracked. */
  'inbox.adoption',
  'inbox.adopt',
  'inbox.adoptWith',
  'inbox.untrack',
  'inbox.undo',
  /* 2.114.0: the project's notice board (`notices.ts`), read and acted on for the person. */
  'inbox.notices',
  'inbox.noticeAct',
  'inbox.noticeWrite',
  'inbox.noticeReply',
  'inbox.noticeUse',
  /* 2.172.0: several refs adopted into one space, or no longer tracked, as one act with one Undo. */
  'inbox.adoptMany',
  'inbox.untrackMany',
] as const
export type PersonMethod = (typeof PERSON_METHODS)[number]

/** The acts a host takes only on the person's fresh press in the frame (everything but reading and `seen`). */
export const PRESSED_METHODS: readonly PersonMethod[] = ['inbox.act', 'inbox.answer', 'inbox.say', 'inbox.open', 'inbox.use', 'inbox.adopt', 'inbox.adoptWith', 'inbox.untrack', 'inbox.undo', 'inbox.noticeAct', 'inbox.noticeWrite', 'inbox.noticeReply', 'inbox.noticeUse', 'inbox.adoptMany', 'inbox.untrackMany']

/** Whether an act is taken only on the person's fresh press: every one but `seen`. */
export const actNeedsPress = (method: string, params: unknown): boolean =>
  (PRESSED_METHODS as readonly string[]).includes(method) &&
  !(method === 'inbox.act' && typeof params === 'object' && params !== null && (params as { do?: unknown }).do === 'seen')

/**
 * Who said an item: a module's id, or the host's own lists (`kehikko`, `kehikko.<list>`). Not
 * `MODULE_ID`: the host files its own things under its own id.
 */
const inboxModule = z.string().min(1).max(64)
const inboxId = z.string().min(1).max(LIMITS.ACTIVITY_ID)
/** Another of the person's projects, by the host's number for it; absent: the one the frame stands in. */
const inboxProject = z.number().int().positive()

/** One item named: the module that reported it and its id there. */
export const inboxKeySchema = z.object({ module: inboxModule, id: inboxId })
export type InboxKey = z.infer<typeof inboxKeySchema>

/**
 * 2.112.0. The item a host's Next goes to, as `inbox.read` and the `kehikot.inbox` `next` message name
 * it: an item's key and, when it is in another of the person's projects, that `project`, which the page
 * hands back in `inbox.open`. Absent: the project the frame stands in, as from a host before 2.112.0.
 * Not on `inboxKeySchema`, whose other users (`inbox.act`'s `keys`) say the project once beside them.
 * Like `inbox.open`'s own `project`, one that does not parse is not dropped: without it the key would
 * name a different item.
 */
export const inboxNextKeySchema = inboxKeySchema.extend({ project: inboxProject.optional() })
export type InboxNextKey = z.infer<typeof inboxNextKeySchema>

/**
 * A question an item asks, as the person sees it: the text, the choices to press, and the answer
 * already sent (null while unanswered). Where the answer goes is the host's to know.
 *
 * The host’s own questions use this shape. Agent questions use asks.
 */
export const inboxQuestionSchema = z.object({
  text: z.string().max(LIMITS.ACTIVITY_QUESTION),
  choices: z.array(z.string().max(LIMITS.MESSAGE_CHOICE)).max(LIMITS.MESSAGE_CHOICES).default([]),
  /** 2.212.0. Delivery of a saved step answer to an agent. Absent means unknown. */
  delivery: z.enum(['pending', 'delivered']).optional().catch(undefined),
  answered: z.string().max(LIMITS.MESSAGE_BODY).nullable().default(null),
})
export type InboxQuestion = z.infer<typeof inboxQuestionSchema>

/**
 * 2.87.0. An item whose primary action is to take the person to its place (`inboxItemSchema.go`):
 * `label` is the button's words when the host has its own (text, never markup); absent, a page says
 * "Take me there". Taking it is `inbox.open`, as for any item.
 */
export const inboxGoSchema = z.object({ label: z.string().max(LIMITS.MESSAGE_CHOICE).optional() })
export type InboxGo = z.infer<typeof inboxGoSchema>

/** What a page says on an item's `go` button when the host gave no `label`. */
export const INBOX_GO_LABEL = 'Take me there'

/**
 * A module's question. From 2.208.0 the host sets answerHere when the page may offer choices
 * and a free-text reply. Older hosts omit it. Keep Go to it available either way.
 */
export const inboxAsksSchema = z.object({
  answerHere: z.boolean().optional().catch(undefined),
  choices: messageChoicesSchema.optional().catch(undefined),
  text: z.string().max(LIMITS.ACTIVITY_QUESTION),
  count: z.number().int().min(1).max(1_000_000).default(1).catch(1),
  answered: z.string().max(LIMITS.MESSAGE_BODY).optional().catch(undefined),
  /**
   * The host's key for the conversation, the same on every item of it it lists (opaque: never shown,
   * never parsed). A page draws the items that share one as ONE row, with every question readable inside,
   * one Go to it and one Dismiss for them all. Absent: the item is its own row.
   */
  thread: z.string().min(1).max(200).optional().catch(undefined),
})
export type InboxAsks = z.infer<typeof inboxAsksSchema>

/** 2.120.0. The words on the button that takes the person to a question's conversation (`inbox.open`). */
export const INBOX_GO_TO_LABEL = 'Go to it'

/**
 * 2.120.0–2.207.x. The sentence a host answers `inbox.answer` with for a question that is not its own, and a
 * page shows when a stale draft is refused: questions are answered where they were asked.
 */
export const INBOX_ANSWERED_THERE = 'Questions are answered in their conversation. Press Go to it.'

/**
 * 2.112.0. An item's place in pieces, for a page that draws them: `space`, the path of the space it is
 * about, root first, by name (the steps every other path carries, `spacePathSchema`; a page draws the
 * names, or `spaceSaid`), and `kehikko`, the name of the kehikko it is about. Each is absent when the
 * item names none. Names only, and text: where the item goes is the host's to know (`inbox.open`).
 * Dropped, not fatal, each on its own, when it does not parse.
 */
export const inboxPlaceSchema = z.object({
  /** 2.142.0: `[]` is Root, the project itself (a page says `ROOT_SPACE_NAME`); absent, the item names no space. */
  space: spaceRefPathSchema.optional().catch(undefined),
  kehikko: kehikkoSchema.shape.name.optional().catch(undefined),
})
export type InboxPlace = z.infer<typeof inboxPlaceSchema>

/**
 * One open item of the record, in the words the host has for it. Every string is TEXT: a page never
 * renders one as markup or a link and never opens a URL from one.
 *
 * - `by`: who says it, the module's registered name (the host's word) with no words added: "Queue",
 *   not "Queue says". A page adds its own. (A host before 2.112.0 may end it with " says".) `label` and
 *   `detail` are the module's claim. `says` is the words of its declared event (2.31.0), when it is one.
 * - `icon` (2.112.0): the icon of the module that says it, spelled as in its manifest (`icon.ts`,
 *   `MODULE_ICONS`): a KEY, never a path or a URL. A page draws a key it does not know, or an absent
 *   one, as its own neutral icon, and fetches nothing for it.
 * - `where`: its place in words (parts · kehikko · epic), or the project's name for one about the
 *   whole project; `here` whether it belongs to the kehikko the frame is on (or names none and
 *   the host cannot tell), `project` whether it is about the whole project.
 * - `place` (2.112.0): the same place in pieces (`inboxPlaceSchema`). `where` is always said too; a page
 *   falls back to it when `place` is absent (an older host, or a place the host can say only in words).
 * - `entered`: when it entered its state, ms since the epoch. `seen`: a finished thing the person
 *   has been to. A dismissed item is not listed; a module the person stopped showing is not listed.
 * - `heard` (2.113.0): when the module that says it last reported its list for that project, ms since the
 *   epoch. Absent: the host does not say (an older host, or an item no module's report put there).
 * - `quiet` (2.113.0): `true` when the module that says it is not running or not answering now, so the
 *   item may be out of date. The item is NOT closed: a module's work can outlive its server. A page says
 *   it in words, never by colour alone ("last heard 14:05, not running"; "may be out of date" with no
 *   `heard`). Absent: nothing is known against the item — not a promise that its module is running.
 *   Neither field, present or absent, old or new, means the work ended: only the item's `state`, or its
 *   leaving the list, says that. Both are read, never written: no act and no tool sets them.
 * - `mutable`: whether a page may offer "Stop showing <by> here" (`inbox.use`): a module's items, never
 *   the host's own lists.
 * - `go` (2.87.0): the item's primary action is to take the person to its place — an agent's offer
 *   ("the failing test is in the auth epic, part 3"). A page draws it as a primary button, `label`
 *   when given (text), else its own words ("Take me there"), beside dismiss; pressing it is
 *   `inbox.open`, which goes there with a Go back mark and closes the offer. Absent: an ordinary item.
 */
export const inboxItemSchema = z.object({
  /** 2.209.0. Host-verified destination in this project for a separate inbox.say on the person's press.
   * Never derive it from asks.thread. Missing or invalid means no write action for this item. */
  writeTo: agentSessionRefSchema.optional().catch(undefined),
  /** 2.212.0. Offer Open review or Open task via inbox.open with target 'action'.
   * The host resolves the destination. Opening either destination leaves the requirement open. */
  action: z.enum(['review', 'external']).optional().catch(undefined),
  module: inboxModule,
  id: inboxId,
  by: z.string().max(LIMITS.TITLE),
  state: z.enum(ACTIVITY_STATES),
  says: z.string().max(LIMITS.TITLE).optional(),
  label: z.string().max(LIMITS.ACTIVITY_LABEL),
  detail: z.string().max(LIMITS.ACTIVITY_DETAIL).optional(),
  priority: z.enum(ACTIVITY_PRIORITIES).default('normal'),
  /** 2.112.0. The icon of the module that says it, by key. Dropped, not fatal, when it does not parse. */
  icon: z.string().max(LIMITS.URL).optional().catch(undefined),
  where: z.string().max(LIMITS.TITLE * 2).default(''),
  /** 2.112.0. The place in pieces, beside `where`. Dropped, not fatal, when it does not parse. */
  place: inboxPlaceSchema.optional().catch(undefined),
  here: z.boolean().default(true),
  project: z.boolean().default(false),
  entered: z.number().int().min(0),
  /** 2.113.0. When its module last reported, ms since the epoch. Dropped, not fatal, when it does not parse. */
  heard: z.number().int().min(0).optional().catch(undefined),
  /** 2.113.0. Its module is not running or not answering now; the item stays open. Dropped, not fatal, when it does not parse. */
  quiet: z.literal(true).optional().catch(undefined),
  seen: z.boolean().default(false),
  /** 2.120.0: the host's own questions only (`inboxQuestionSchema`). */
  question: inboxQuestionSchema.optional(),
  /**
   * 2.120.0. A module's question, with optional inline answers (`inboxAsksSchema`); the item's
   * primary action is then Go to it (`INBOX_GO_TO_LABEL`, `inbox.open`). Dropped, not fatal, when it
   * does not parse. A page before 2.120.0 strips it and shows the label.
   */
  asks: inboxAsksSchema.optional().catch(undefined),
  mutable: z.boolean().default(false),
  go: inboxGoSchema.optional(),
  /**
   * 2.88.0. A tracker item about a ref no epic of the project names: a page may offer to add it to an
   * epic (`inbox.adopt`, `inbox.adoptWith`) and to stop tracking it (`inbox.untrack`).
   */
  adoptable: z.boolean().default(false),
  /**
   * 2.88.0. What the person's last act on this item did, in one line ("Added to Auth · its Claude Code
   * conversation came along"), and whether `inbox.undo` takes it back. Text, like every string here.
   */
  after: z.object({ said: z.string().max(LIMITS.REASON), undo: z.boolean().default(false) }).optional(),
  /**
   * 2.114.0. This item is a notice whose author proposes to make it permanent, at the `rev` the item
   * says: a page offers Keep and Decline (`inbox.noticeAct`). The only notice that is an Inbox item, and
   * so the only one counted; it has no sound. Dropped, not fatal, when it does not parse.
   */
  notice: z.object({ id: z.number().int().min(1), rev: z.number().int().min(1) }).optional().catch(undefined),
})
export type InboxItem = z.infer<typeof inboxItemSchema>

/** How many items an answer carries at most, per project. */
export const INBOX_ITEMS_MAX = 500

/**
 * `inbox.read`: the record of the project the frame stands in, and the other projects' live items.
 *
 * - `rev`: changes with every write; `kehikot.inbox` carries the newest.
 * - `items`: the open items, as above. `next`: what the host's Next goes to now, or null;
 *   with its `project` (2.112.0) when that is one of `elsewhere`.
 * - `elsewhere`: the person's other projects that hold live items, each with its own.
 * - `earlier`: how many closed items the log holds (`inbox.log`).
 * - `muted`: the modules the person stopped showing, by id and name, for the way back (`inbox.use`).
 */
export const inboxReadResult = z.object({
  rev: z.number().int().min(0),
  items: z.array(inboxItemSchema).max(INBOX_ITEMS_MAX),
  next: inboxNextKeySchema.nullable().default(null),
  elsewhere: z
    .array(
      z.object({
        project: z.object({ id: inboxProject, name: z.string().max(LIMITS.TITLE) }),
        items: z.array(inboxItemSchema).max(INBOX_ITEMS_MAX),
      }),
    )
    .max(50)
    .default([]),
  earlier: z.number().int().min(0).default(0),
  muted: z.array(z.object({ id: inboxModule, name: z.string().max(LIMITS.TITLE) })).max(200).default([]),
})
export type InboxReadResult = z.infer<typeof inboxReadResult>

/** Which items a log page or an act over many is about: this kehikko, or everywhere in the project. */
export const INBOX_SCOPES = ['here', 'everywhere'] as const
export type InboxScope = (typeof INBOX_SCOPES)[number]

export const inboxReadParams = z.object({})

/** `inbox.log`: Earlier, a page of it, newest first. */
export const inboxLogParams = z.object({
  scope: z.enum(INBOX_SCOPES).default('everywhere'),
  offset: z.number().int().min(0).max(100_000).default(0),
  limit: z.number().int().min(1).max(100).default(20),
})

/**
 * One row of Earlier: what became of an item (`what`, in words) and when. `by` is as on an item: the
 * registered name, no words added. So are `place` and `icon` (2.113.0): the place in pieces beside
 * `where`, and the icon key of the module that said it. Absent: as from an older host, or a row the host
 * kept before it kept them; a page falls back to `where` and to its own neutral icon.
 */
export const inboxLogRowSchema = z.object({
  key: z.string().max(400),
  module: inboxModule,
  id: inboxId,
  by: z.string().max(LIMITS.TITLE),
  label: z.string().max(LIMITS.ACTIVITY_LABEL),
  what: z.string().max(LIMITS.TITLE),
  where: z.string().max(LIMITS.TITLE * 2).default(''),
  /** 2.113.0. The place in pieces, beside `where`. Dropped, not fatal, when it does not parse. */
  place: inboxPlaceSchema.optional().catch(undefined),
  /** 2.113.0. The icon of the module that said it, by key. Dropped, not fatal, when it does not parse. */
  icon: z.string().max(LIMITS.URL).optional().catch(undefined),
  at: z.number().int().min(0),
  priority: z.enum(ACTIVITY_PRIORITIES).default('normal'),
})
export type InboxLogRow = z.infer<typeof inboxLogRowSchema>

export const inboxLogResult = z.object({
  rows: z.array(inboxLogRowSchema).max(100),
  more: z.boolean(),
  total: z.number().int().min(0),
})
export type InboxLogResult = z.infer<typeof inboxLogResult>

/**
 * `inbox.act`: the person's act on items. `seen` and `dismiss` name the items (`keys`); `forget`
 * names them, or with none forgets the whole log in `scope`; `seen-all` marks every finished thing
 * in `scope` seen. `project`: another project's items (`elsewhere`). Every act but `seen` only on
 * the person's fresh press.
 */
export const INBOX_ACTS = ['seen', 'dismiss', 'forget', 'seen-all'] as const
export type InboxAct = (typeof INBOX_ACTS)[number]

export const inboxActParams = z
  .object({
    do: z.enum(INBOX_ACTS),
    keys: z.array(inboxKeySchema).min(1).max(512).optional(),
    scope: z.enum(INBOX_SCOPES).default('everywhere'),
    project: inboxProject.optional(),
  })
  .refine((act) => act.keys !== undefined || act.do === 'forget' || act.do === 'seen-all', {
    message: 'seen and dismiss name the items (keys)',
    path: ['keys'],
  })

/**
 * What became of an act; all `ok: true`. `done`: taken, `changed` items moved. `declined`: not taken
 * (no fresh press, no such project), with the host's sentence.
 */
export const INBOX_OUTCOMES = ['done', 'declined'] as const
export const inboxActResult = z.object({
  outcome: z.enum(INBOX_OUTCOMES),
  changed: z.number().int().min(0).default(0),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxActResult = z.infer<typeof inboxActResult>

/**
 * `inbox.answer`: the person's answer to an item's question — one of its `choices`, or their own
 * words (`answer`) — sent as the person's message where the question came from. On their press only.
 *
 * From 2.208.0 also for agent questions with asks.answerHere. The host resolves the session and
 * replyTo, sends via Inbox and dismisses only on success. A decline leaves the draft available.
 */
export const inboxAnswerParams = z
  .object({
    module: inboxModule,
    id: inboxId,
    choice: z.string().min(1).max(LIMITS.MESSAGE_CHOICE).optional(),
    answer: z.string().trim().min(1).max(LIMITS.MESSAGE_BODY).optional(),
    project: inboxProject.optional(),
  })
  .refine((said) => (said.choice === undefined) !== (said.answer === undefined), {
    message: 'an answer is one of the choices or the person’s own words, not both',
  })

/** `sent`: the question is answered. For a step this means saved, even while agent delivery is pending. `declined`: it did not, and why. */
export const inboxAnswerResult = z.object({
  outcome: z.enum(['sent', 'declined']),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxAnswerResult = z.infer<typeof inboxAnswerResult>

/** Write to a session on the person's press. The host supplies the sender. */
export const inboxSayParams = z.object({
  to: agentSessionRefSchema,
  body: z.string().trim().min(1).max(LIMITS.MESSAGE_BODY),
  project: inboxProject.optional(),
})
export const inboxSayResult = inboxAnswerResult
export type InboxSayResult = z.infer<typeof inboxSayResult>

/**
 * `inbox.open`: go to where an item happened — its project, kehikko, epic and parts — as pressing it
 * in the host's own Inbox did; the module that reported it is told (`kehikot.opened`). A finished
 * item is marked seen. On the person's press only.
 *
 * 2.87.0: for an item with `go` (an agent's offer), the host goes there as an agent's `jump` would —
 * its kehikko, epic, parts and step — leaves a Go back mark that restores where the person was, and
 * closes the item: an offer is done once taken. `opened` once the view is on its way.
 *
 * 2.120.0: for an item that `asks` (Go to it), the module is asked to land on the question
 * (`kehikot.opened` with `go`, answered by `kehikot.landed`). Once it says it landed (or, from a module
 * that does not answer, after `LANDED_WAIT_MS`), the host clears every item of that conversation that was
 * open when the person pressed, as gone to; a newer one stays. Nothing is ever typed into it.
 */
export const inboxOpenParams = inboxKeySchema.extend({
  project: inboxProject.optional(),
  /** 2.212.0. Omit for the item's place. For 'action' recheck the current item and decline
   * if its action is unavailable. The page supplies neither a URL nor a space path. */
  target: z.literal('action').optional(),
})

/** `opened`: the host went there. `declined`: it would not now. `no-such-item`: nothing open by that key. */
export const inboxOpenResult = z.object({
  outcome: z.enum(['opened', 'declined', 'no-such-item']),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxOpenResult = z.infer<typeof inboxOpenResult>

/**
 * `inbox.use`: the person's "Use inbox" for one module — `false` stops showing its items (they are
 * still kept), `true` shows them again. Machine-wide. On the person's press only; never for the
 * host's own lists.
 */
export const inboxUseParams = z.object({ module: inboxModule, use: z.boolean() })
export const inboxUseResult = inboxActResult
export type InboxUseResult = InboxActResult

/**
 * Host → module (2.79.0), `kehikot.inbox`. `changed`: the record is not what the page last read —
 * read it again (`rev` is the newest). `next`: the person asked for the next thing that needs them
 * (the host keeps the shortcut); the page goes to `next` (`inbox.open`, with its `project` when it
 * has one, taken without a press in the frame for `INBOX_NEXT_MS`) and shows it, or, with `next: null`, says nothing needs them. Sent only
 * to a frame whose manifest declares `inbox:person`. No answer.
 */
export const INBOX_SIGNALS = ['changed', 'next'] as const
export type InboxSignal = (typeof INBOX_SIGNALS)[number]

/**
 * How long after a `next` it sent a host takes an `inbox.open` with no press in the frame, in ms: the
 * person's press was the host's shortcut, and the page is going where they asked.
 */
export const INBOX_NEXT_MS = 5000

/* ---------------------------------------------------------------- adopting an item (2.88.0) */

/**
 * 2.88.0. A tracker item that no epic names — the person is its author, assignee or reviewer, and it was
 * made somewhere else, by hand or by an agent outside Kehikot — can be ADOPTED into an epic, or no longer
 * tracked. Every act is the person's: page-only, on a fresh press, never a server's or an agent's.
 *
 * - `inbox.adoption`: what the page needs to offer it (a read, no press): the item, the project's epics
 *   with their parts and refs, the host's suggestion, the conversations that worked on it
 *   (`conversations.finder`, services.ts), the person's agent for Kehikot's own tasks, and an agent's
 *   proposal when one was made.
 * - `inbox.adopt`: write the ref into an epic (and parts) through the host's one writer of epics. The host
 *   then brings along, by itself, every conversation that CONFIDENTLY worked on it (`confidentMatch`) and
 *   belongs to no place yet, through the agent module that runs it; one that belongs to another place is
 *   never moved and is said in the result. The item is then an ordinary item of that epic.
 * - `inbox.adoptWith`: open the host's adoption dialog with the person's agent for Kehikot's own tasks,
 *   which starts a conversation fed the item and proposes an epic; the person confirms there.
 * - `inbox.untrack`: tell nothing more about this ref in this project.
 * - `inbox.undo`: take back the last adopt (the ref, and the conversations brought along) or untrack.
 */

/** One item named, as every adopting act names it. */
export const inboxItemKeyParams = z.object({ module: inboxModule, id: inboxId, project: inboxProject.optional() })

/** `inbox.adoption`'s params: the item. */
export const inboxAdoptionParams = inboxItemKeyParams

const epicSlug = z.string().regex(EPIC_SLUG)
const partId = z.string().regex(EPIC_SLUG)

/**
 * A place a conversation is filed under: an epic (or none), its parts, a kehikko key (or none), the space.
 *
 * 2.133.0. A conversation belongs to the SPACE, not the kehikko (`instance.ts`): file it under
 * `placeInstanceKey(place, module)`, compare with `sameSpacePlace`. `kehikko` is deprecated for filing —
 * still read, still written by a host for a module that reads it, never part of where it is kept — so a
 * space that swaps its kehikko finds its conversations where they were.
 */
export const conversationPlaceSchema = z.object({
  epic: epicSlug.nullable(),
  parts: z.array(partId).max(LIMITS.PARTS).default([]),
  /** Deprecated for filing (2.133.0): the kehikko the place was on when it was written. Read, never keyed by. */
  kehikko: z.string().regex(KEHIKKO_KEY).nullable().default(null),
  /** 2.89.0. The space by ids, with the `epic` it is in; absent when the place says only epic and parts. */
  space: placeSpace.optional(),
})
export type ConversationPlace = z.infer<typeof conversationPlaceSchema>

/**
 * How a conversation is known to have worked on an item, strongest first: it `created` the change, it
 * `pushed` its branch, it worked on that `branch`, it `mentioned` the ref, or it only worked in the same
 * `folder` (repository). Only the first three are confident enough to bring a conversation along without
 * asking (`CONFIDENT_MATCHES`).
 */
export const CONVERSATION_MATCHES = ['created', 'pushed', 'branch', 'mentioned', 'folder'] as const
export type ConversationMatch = (typeof CONVERSATION_MATCHES)[number]
export const CONFIDENT_MATCHES: readonly ConversationMatch[] = ['created', 'pushed', 'branch']

/** Whether a match is confident enough for a host to bring the conversation along by itself. */
export const confidentMatch = (match: ConversationMatch): boolean => CONFIDENT_MATCHES.includes(match)

/** One conversation that worked on an item, as the page is shown it: its title and why it matched, never its content. */
export const adoptionConversationSchema = z.object({
  /** The agent module that runs it (the provider `services.find` answered). */
  module: z.string().min(1).max(64),
  /** The program's name in its own words (`Claude Code`), from the provider's descriptor. */
  program: z.string().max(LIMITS.TITLE),
  session: z.string().min(1).max(128),
  title: z.string().max(LIMITS.TITLE),
  folder: z.string().max(1024).default(''),
  lastActive: z.number().int().min(0),
  match: z.enum(CONVERSATION_MATCHES),
  /** Why it matched, in words ("created !4721", "pushed branch feat/x", "worked in this repository"). */
  reason: z.string().max(LIMITS.REASON),
  /** Where it is filed now, in words, when it belongs to a place; null when to none. */
  placed: z.string().max(LIMITS.TITLE * 2).nullable().default(null),
  /** Whether adopting brings it along by itself: confident, and filed under no place. */
  comes: z.boolean().default(false),
})
export type AdoptionConversation = z.infer<typeof adoptionConversationSchema>

/** `inbox.adoption`: everything a page needs to offer the item's adoption. */
export const inboxAdoptionResult = z.object({
  outcome: z.enum(['ok', 'no-such-item', 'declined']),
  why: z.string().max(LIMITS.REASON).default(''),
  item: z
    .object({
      ref: z.string().max(LIMITS.REF * 4),
      title: z.string().max(LIMITS.TITLE),
      url: z.string().max(2048),
      repo: z.string().max(400),
      host: z.string().max(200),
      author: z.string().max(LIMITS.TITLE).optional(),
      branch: z.string().max(400).optional(),
    })
    .nullable()
    .default(null),
  epics: z
    .array(
      z.object({
        epic: epicSlug,
        title: z.string().max(LIMITS.TITLE),
        parts: z.array(z.object({ id: partId, name: z.string().max(LIMITS.TITLE) })).max(LIMITS.PARTS).default([]),
        refs: z.array(z.string().max(LIMITS.REF * 4)).max(200).default([]),
      }),
    )
    .max(200)
    .default([]),
  /**
   * The epic the host would suggest, and why ("the same repository as its other refs"); `sure` when it
   * is the only epic that matches, so a page may offer it as one press. Never adopted by itself.
   */
  suggested: z
    .object({ epic: epicSlug, parts: z.array(partId).max(LIMITS.PARTS).default([]), why: z.string().max(LIMITS.REASON), sure: z.boolean(), space: placeSpace.optional() })
    .nullable()
    .default(null),
  /**
   * 2.89.0. The project's whole tree of spaces (`spaces.ts`), so a page can adopt into a space at any
   * depth. Absent from a host before 2.89.0: then `epics` and their `parts` are the two levels.
   */
  spaces: z.array(spaceNodeSchema).max(LIMITS.SPACES).optional(),
  conversations: z.array(adoptionConversationSchema).max(20).default([]),
  /**
   * The agent that would do the task (`inbox.adoptWith`); null when none would. Since 2.91.0 a host
   * fills it from the kehikko the person is on: its primary agent, or its only agent module, when that
   * provides `agent.tasks`.
   */
  agent: z.object({ module: z.string().min(1).max(64), name: z.string().max(LIMITS.TITLE) }).nullable().default(null),
  /**
   * 2.91.0. With `agent` null: the agent modules on that kehikko that could do it, none of them primary.
   * Two or more: `inbox.adoptWith` asks the person which (and that one becomes the kehikko's primary
   * agent), so a page offers "Adopt with an agent…". Empty: no agent module there can — a page may say
   * that adding one would let it find the place. Absent from an older host: say nothing of it.
   */
  taskAgents: z.array(z.object({ module: z.string().min(1).max(64), name: z.string().max(LIMITS.TITLE) })).max(16).optional(),
  /**
   * 2.91.0. With `agent` null and no `taskAgents`: the agent modules on that kehikko that do not provide
   * `agent.tasks` (an older version of them, or one that never will). A page offers "Update <name>…"
   * (`inbox.adoptWith`, which takes the person to it) rather than leaving only the picker.
   */
  agentsToUpdate: z.array(z.object({ module: z.string().min(1).max(64), name: z.string().max(LIMITS.TITLE) })).max(16).optional(),
  /** An agent's proposal, when one was made for this item: what the dialog offers to confirm. */
  proposal: z
    .object({
      epic: epicSlug,
      parts: z.array(partId).max(LIMITS.PARTS).default([]),
      conversations: z.array(z.string().min(1).max(128)).max(20).default([]),
      why: z.string().max(LIMITS.REASON),
      space: placeSpace.optional(),
    })
    .nullable()
    .default(null),
})
export type InboxAdoptionResult = z.infer<typeof inboxAdoptionResult>

/** `inbox.adopt`: the item, the epic and the parts to add its ref to. On the person's press only. */
export const inboxAdoptParams = inboxItemKeyParams
  .extend({
    epic: epicSlug,
    parts: z.array(partId).max(LIMITS.PARTS).default([]),
    /**
     * 2.89.0. The space to adopt into, by ids, with the `epic` it is in (its first id). A host before
     * 2.89.0 strips it and adopts into `epic` and `parts`, which a page fills by `epicPartsOf`.
     */
    space: placeSpace.optional(),
  })
  .refine(spaceGoesWithEpic, { message: SPACE_WITH_EPIC, path: ['space'] })

/** What became of one conversation when an item was adopted. */
export const ADOPT_BROUGHT = ['brought', 'elsewhere', 'failed'] as const
export const inboxAdoptResult = z.object({
  outcome: z.enum(['adopted', 'declined', 'no-such-item']),
  /** What it did, in one line: the item's `after`. */
  said: z.string().max(LIMITS.REASON).default(''),
  brought: z
    .array(z.object({ session: z.string().min(1).max(128), title: z.string().max(LIMITS.TITLE), program: z.string().max(LIMITS.TITLE), outcome: z.enum(ADOPT_BROUGHT), why: z.string().max(LIMITS.REASON).default('') }))
    .max(20)
    .default([]),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxAdoptResult = z.infer<typeof inboxAdoptResult>

/** `inbox.adoptWith`: open the host's adoption dialog with the person's agent. On the person's press only. */
export const inboxAdoptWithParams = inboxItemKeyParams
export const inboxAdoptWithResult = z.object({
  outcome: z.enum(['opened', 'no-agent', 'declined', 'no-such-item']),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxAdoptWithResult = z.infer<typeof inboxAdoptWithResult>

/** `inbox.untrack`: tell nothing more about this item's ref in this project (undone in the host's settings, or `inbox.undo`). */
export const inboxUntrackParams = inboxItemKeyParams
export const inboxUntrackResult = inboxActResult
/** `inbox.undo`: take back the last adopt or untrack of this item; of a batch act's item (2.172.0), the whole act. */
export const inboxUndoParams = inboxItemKeyParams
export const inboxUndoResult = inboxActResult

/*
 * 2.172.0. Batch acts: several refs at once, as ONE Inbox act with ONE Undo (Jalez/kehikko#792). A page names the
 * refs it holds — everything a filtered list shows, say — up to `LIMITS.BATCH_REFS`, not through the canvas
 * selection (`LIMITS.REFS`).
 *
 * - `inbox.adoptMany`: file every ref in one space (`epic`, `parts`, `space` as `inbox.adopt`). A ref another space
 *   already files is MOVED: its old space's claim is dropped and it is filed in the new one. A ref already filed
 *   there is left as it is.
 * - `inbox.untrackMany`: tell nothing more about each ref in this project, as `inbox.untrack` does one.
 *
 * Both are the person's, from a page on their fresh press, as every Inbox act: never a server's, never an agent's.
 * One press backs one act. The host records the act as one Inbox item and names it in the answer (`act`):
 * `inbox.undo` of that item takes the whole act back, each ref to where it was before. A host that cannot
 * declines the act whole and changes nothing; a ref it could not act on is in `left`, with why.
 */

/** The refs one batch names: at least one, each once, at most `LIMITS.BATCH_REFS`. */
const batchRefs = z
  .array(ref)
  .min(1)
  .max(LIMITS.BATCH_REFS)
  .refine((refs) => new Set(refs).size === refs.length, { message: 'A batch names each ref once.' })

/** `inbox.adoptMany`: the refs, and the space to file them in. On the person's press only. */
export const inboxAdoptManyParams = z
  .object({
    refs: batchRefs,
    epic: epicSlug,
    parts: z.array(partId).max(LIMITS.PARTS).default([]),
    /** The space at any depth, by ids, with the `epic` it is in (its first id), as `inbox.adopt`'s. */
    space: placeSpace.optional(),
    project: inboxProject.optional(),
  })
  .refine(spaceGoesWithEpic, { message: SPACE_WITH_EPIC, path: ['space'] })
export type InboxAdoptManyParams = z.infer<typeof inboxAdoptManyParams>

/** `inbox.untrackMany`: the refs to tell nothing more about. On the person's press only. */
export const inboxUntrackManyParams = z.object({ refs: batchRefs, project: inboxProject.optional() })
export type InboxUntrackManyParams = z.infer<typeof inboxUntrackManyParams>

/** What a batch act did: one act, its Undo, and the refs it left. */
export const inboxBatchResult = z.object({
  /** `done`: the act was taken (some refs may be in `left`); `declined`: nothing changed, `why` says why. */
  outcome: z.enum(['done', 'declined']),
  /** How many refs it changed. */
  changed: z.number().int().min(0).default(0),
  /** The Inbox item the act is: `inbox.undo` of it takes the whole act back. Null when nothing changed. */
  act: inboxKeySchema.nullable().default(null),
  /** What it did, in one line (the act's item says the same). */
  said: z.string().max(LIMITS.REASON).default(''),
  /** The refs it did not act on, each with why. */
  left: z
    .array(z.object({ ref, why: z.string().max(LIMITS.REASON) }))
    .max(LIMITS.BATCH_REFS)
    .default([]),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxBatchResult = z.infer<typeof inboxBatchResult>
export const inboxAdoptManyResult = inboxBatchResult
export const inboxUntrackManyResult = inboxBatchResult

/* ---------------------------------------------------------------- the notice board (2.114.0) */

/**
 * 2.114.0. The project's notice board (`notices.ts`), as the Inbox's page shows it. Reading needs no
 * press; keeping, declining, ending, writing, replying and turning a module's notices off are the
 * person's alone, each on a fresh press. A notice is not an Inbox item: it makes no sound and is not
 * counted, but for a proposal to make one permanent (`inboxItemSchema.notice`). A host says
 * `kehikot.inbox` `changed` when the board changes too.
 */
export const inboxNoticesParams = z.object({ project: inboxProject.optional() })

/**
 * A notice as the page draws it: its fields, and the host's words about it. `here`: it is for the kehikko
 * or space the frame stands in (or the project). `place`, `icon`: its author's, as an Inbox item's.
 * `replies`: its session can be written to now (`inbox.noticeReply`).
 */
export const inboxNoticeSchema = aNotice({
  here: z.boolean().default(true),
  place: inboxPlaceSchema.optional().catch(undefined),
  icon: z.string().max(LIMITS.URL).optional().catch(undefined),
  replies: z.boolean().default(false),
})
export type InboxNotice = z.infer<typeof inboxNoticeSchema>

/** Two live sessions that share something, seen from outside both: `one` and the other (`with`). Facts, shown apart from the notices. */
export const inboxOverlapSchema = overlapSchema.extend({ one: agentSessionRefSchema.extend({ name: z.string().max(80).catch('') }) })
export type InboxOverlap = z.infer<typeof inboxOverlapSchema>

/** How many notices and overlaps an answer carries at most. */
export const INBOX_NOTICES_MAX = 200

/**
 * `inbox.notices`: `rev` the board's; `notices` every open one, in `noticeOrder`; `overlaps`; `off` the
 * modules whose notices the person turned off; `ended` how many ended in `NOTICE_LIMITS.ENDED_KEPT_MS`.
 */
export const inboxNoticesResult = z.object({
  rev: z.number().int().min(0),
  notices: z.array(inboxNoticeSchema).max(INBOX_NOTICES_MAX).default([]),
  overlaps: z.array(inboxOverlapSchema).max(INBOX_NOTICES_MAX).default([]),
  off: z.array(z.object({ id: inboxModule, name: z.string().max(LIMITS.TITLE) })).max(200).default([]),
  ended: z.number().int().min(0).default(0),
})
export type InboxNoticesResult = z.infer<typeof inboxNoticesResult>

const noticeId = z.number().int().min(1)
const noticeRev = z.number().int().min(1)

/**
 * The person's act on one notice, on their press. `keep`: it is permanent from now on (proposed or not),
 * frozen as it reads. `decline`: the proposal is taken off; it stays temporary. `end`: it is taken down,
 * whoever posted it. `rev` is the one the page DREW: a host that holds another answers `changed` and does
 * nothing, so that what is kept is what the person read. `end` takes it as it is.
 */
export const INBOX_NOTICE_ACTS = ['keep', 'decline', 'end'] as const
export type InboxNoticeAct = (typeof INBOX_NOTICE_ACTS)[number]

export const inboxNoticeActParams = z
  .object({ do: z.enum(INBOX_NOTICE_ACTS), id: noticeId, rev: noticeRev.optional(), project: inboxProject.optional() })
  .refine((act) => act.do === 'end' || act.rev !== undefined, { message: 'keep and decline name the rev the person read', path: ['rev'] })

export const inboxNoticeActResult = z.object({
  outcome: z.enum(['done', 'changed', 'declined', 'no-such-notice']),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxNoticeActResult = z.infer<typeof inboxNoticeActResult>

/**
 * A notice the PERSON writes (`from.person`), on their press: `permanent`, or for `minutes` (default as
 * any). With `id` and the `rev` drawn: change one they wrote, whole. Never another's: that is ended.
 */
export const inboxNoticeWriteParams = z
  .object({
    text: noticeTextSchema,
    about: noticeAboutSchema.optional(),
    to: noticeToSchema.optional(),
    minutes: z.number().int().min(NOTICE_LIMITS.MINUTES_LEAST).max(NOTICE_LIMITS.MINUTES_MOST).optional(),
    permanent: z.boolean().default(false),
    id: noticeId.optional(),
    rev: noticeRev.optional(),
    project: inboxProject.optional(),
  })
  .refine((one) => !one.permanent || one.minutes === undefined, { message: 'a permanent notice has no time', path: ['minutes'] })
  .refine((one) => (one.id === undefined) === (one.rev === undefined), { message: 'a change names the notice and the rev the person read', path: ['rev'] })

export const inboxNoticeWriteResult = z.object({
  outcome: z.enum(['posted', 'changed', 'declined', 'no-such-notice']),
  id: noticeId.nullable().default(null),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxNoticeWriteResult = z.infer<typeof inboxNoticeWriteResult>

/**
 * The person's reply to a notice's author, on their press: sent to its session as the person's own
 * message (as `inbox.answer` is: `from.person`, by `INBOX_VIA`, `answers` the notice's text). Declined for
 * one with no session (a module's own, the person's) or one closed for good. The notice stays.
 */
export const inboxNoticeReplyParams = z.object({ id: noticeId, body: z.string().trim().min(1).max(LIMITS.MESSAGE_BODY), project: inboxProject.optional() })
export const inboxNoticeReplyResult = z.object({
  outcome: z.enum(['sent', 'declined', 'no-such-notice']),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type InboxNoticeReplyResult = z.infer<typeof inboxNoticeReplyResult>

/**
 * The person's "notices" switch for one module, machine-wide, on their press. `use: false`: the host takes
 * no notice from it or its sessions, shows theirs to no session (they are still listed here, and end as
 * any), and hands its sessions no board. `true`: as before.
 */
export const inboxNoticeUseParams = z.object({ module: inboxModule, use: z.boolean() })
export const inboxNoticeUseResult = inboxActResult
