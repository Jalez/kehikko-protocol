import { PROTOCOL_VERSION } from './ids.js'
import { METHODS, type Capability, type Method } from './methods.js'
import type { ServerMethod } from './server-ask.js'
import type { ActivityItem } from './activity.js'
import type { PlaceDoors, RecordedPlaceResult } from './door.js'
import type { InboxItem, InboxLogRow, InboxNextKey } from './inbox.js'
import type { Manifest } from './manifest.js'
import type { HostChanges, SessionModule } from './notes.js'
import type { SessionFacts } from './notices.js'
import type { Decision, Proposal } from './proposals/core.js'
import type { FilingBy, fileProposal } from './proposals/site.js'
import type { TrackerActivity, TrackerComment, TrackerDetailFacts, TrackerRow } from './tracker.js'

/**
 * A field table names only fields there are: each `*_FIELD_SINCE` below `satisfies` this over the shapes it dates, so a
 * name that is no field (a typo, a field renamed or moved) fails the typecheck. Every member of a union counts.
 */
type FieldsOf<T> = Partial<Record<T extends unknown ? keyof T : never, string>>
/** What `PROPOSAL_FIELD_SINCE` dates: a proposal, what a filer says of its filing, a decision, and the answer to a filing. */
type ProposalPieces = Proposal | FilingBy | Decision | Extract<ReturnType<typeof fileProposal>, { ok: true }>
/** What `SESSION_FIELD_SINCE` dates: the host's answer to `/host/place`, the manifest lines it is told from, the place a module records, and the facts it says. */
type SessionPieces = PlaceDoors | Manifest | HostChanges | SessionModule | RecordedPlaceResult | NonNullable<RecordedPlaceResult['place']> | SessionFacts

/**
 * Which version of this package each piece of the protocol arrived in (2.22.0): every method, every
 * capability, every method a module's SERVER may ask, and every manifest declaration a host has to
 * know to do what the module asks of it. What `needsOf` and `fitOf` (`fit.ts`) read to say whether a
 * module and a host fit. Taken from CHANGELOG.md. A piece
 * that was there at the first tag (0.25.0) says `SINCE_FLOOR`. Design notes: docs/fit.md.
 */

/** The oldest version the protocol has a tag for. A piece that says it was there from the start. */
export const SINCE_FLOOR = '0.25.0'

/** Each method, and the version that added it. */
export const METHOD_SINCE = {
  'epics.list': SINCE_FLOOR,
  'epic.get': SINCE_FLOOR,
  'steps.list': SINCE_FLOOR,
  'live.get': SINCE_FLOOR,
  'stage.report': SINCE_FLOOR,
  'events.emit': SINCE_FLOOR,
  'view.goto': SINCE_FLOOR,
  'view.fold': '1.1.0',
  'view.expand': '2.58.0',
  'page.window': '2.117.0',
  'selection.set': SINCE_FLOOR,
  'passage.set': SINCE_FLOOR,
  'location.set': '2.13.0',
  'address.open': '2.16.0',
  'filters.set': SINCE_FLOOR,
  'showing.set': SINCE_FLOOR,
  'projects.pick': SINCE_FLOOR,
  'state.set': SINCE_FLOOR,
  'disposition.set': SINCE_FLOOR,
  'tracker.get': SINCE_FLOOR,
  'tracker.refresh': SINCE_FLOOR,
  'tracker.merges': '2.211.0',
  'objective.status': '2.213.0',
  'objective.control': '2.213.0',
  'tracker.columns': '2.6.0',
  'tracker.image': '2.101.0',
  'tracker.shots': '2.191.0',
  'tracker.shotsOpen': '2.191.0',
  'tracker.shot': '2.191.0',
  'content.changed': '0.27.0',
  'parts.set': '1.2.0',
  'activity.set': '1.5.0',
  'traffic.read': '2.20.0',
  'traffic.note': '2.20.0',
  'parts.get': '2.21.0',
  'dispositions.get': '2.21.0',
  'messages.send': '2.41.0',
  'messages.read': '2.41.0',
  'messages.mine': '2.50.0',
  'messages.post': '2.50.0',
  'messages.notify': '2.54.0',
  'messages.tell': '2.75.0',
  'messages.say': '2.50.0',
  'projects.mine': '2.76.0',
  'messages.notifySession': '2.81.0',
  'services.find': '2.81.0',
  'services.call': '2.116.0',
  'sessions.placeOf': '2.85.0',
  'tasks.report': '2.99.0',
  'sessions.tools': '2.192.0',
  'messages.withdraw': '2.194.0',
  'restart.release': '2.110.0',
  'inbox.read': '2.79.0',
  'inbox.log': '2.79.0',
  'inbox.act': '2.79.0',
  'inbox.say': '2.208.0',
  'inbox.answer': '2.79.0',
  'inbox.open': '2.79.0',
  'inbox.use': '2.79.0',
  'inbox.adoption': '2.88.0',
  'inbox.adopt': '2.88.0',
  'inbox.adoptWith': '2.88.0',
  'inbox.untrack': '2.88.0',
  'inbox.undo': '2.88.0',
  'inbox.notices': '2.114.0',
  'inbox.noticeAct': '2.114.0',
  'inbox.noticeWrite': '2.114.0',
  'inbox.noticeReply': '2.114.0',
  'inbox.noticeUse': '2.114.0',
  'notices.post': '2.114.0',
  'notices.end': '2.114.0',
  'notices.read': '2.114.0',
  'settings.open': '2.90.0',
  'steps.status': '2.119.0',
  'record.add': '2.124.0',
  'record.read': '2.124.0',
  'checkouts.list': '2.127.0',
  'spaces.tree': '2.132.0',
  'spaces.links': '2.132.0',
  'spaces.states': '2.132.0',
  'spaces.link': '2.132.0',
  'spaces.parent': '2.132.0',
  'spaces.create': '2.144.0',
  'spaces.sections': '2.158.0',
  'spaces.describe': '2.159.0',
  'spaces.runs': '2.161.0',
  'spaces.unqueue': '2.161.0',
  'messages.peek': '2.163.0',
  'inbox.adoptMany': '2.172.0',
  'inbox.untrackMany': '2.172.0',
  'view.native.open': '2.205.0',
  'view.native.place': '2.205.0',
  'view.native.close': '2.205.0',
} as const satisfies Record<Method, string>

/** Each capability, and the version that added it: the oldest of its methods. */
export const CAPABILITY_SINCE = {
  'epics:read': SINCE_FLOOR,
  'steps:read': SINCE_FLOOR,
  'live:read': SINCE_FLOOR,
  'stage:report': SINCE_FLOOR,
  'events:emit': SINCE_FLOOR,
  'view:navigate': SINCE_FLOOR,
  'view:fold': '1.1.0',
  'view:expand': '2.58.0',
  'selection:set': SINCE_FLOOR,
  'passage:set': SINCE_FLOOR,
  'location:set': '2.13.0',
  'address:open': '2.16.0',
  'filters:set': SINCE_FLOOR,
  'showing:set': SINCE_FLOOR,
  'projects:pick': SINCE_FLOOR,
  'state:keep': SINCE_FLOOR,
  'disposition:set': SINCE_FLOOR,
  'trackers:read': SINCE_FLOOR,
  'trackers:refresh': SINCE_FLOOR,
  'content:report': '0.27.0',
  'parts:set': '1.2.0',
  'activity:report': '1.5.0',
  'traffic:read': '2.20.0',
  'traffic:report': '2.20.0',
  'parts:read': '2.21.0',
  'dispositions:read': '2.21.0',
  'agents:message': '2.41.0',
  'messages:as-person': '2.50.0',
  'inbox:person': '2.79.0',
  'settings:open': '2.90.0',
  'sessions:observe': '2.81.0',
  'services:read': '2.81.0',
  'services:call': '2.116.0',
  'sessions:place': '2.85.0',
  'app:restart': '2.110.0',
  'steps:record': '2.124.0',
  'checkouts:read': '2.127.0',
  'spaces:read': '2.132.0',
  'spaces:links': '2.132.0',
  'view:native': '2.205.0',
  'objectives:person': '2.213.0',
} as const satisfies Record<Capability, string>

/** Each method a module's server may ask (`SERVER_METHODS`), and the version a server could first ask it in. */
export const SERVER_METHOD_SINCE = {
  'tracker.get': '2.19.0',
  'tracker.columns': '2.19.0',
  'traffic.read': '2.20.0',
  'traffic.note': '2.20.0',
  'epics.list': '2.21.0',
  'epic.get': '2.21.0',
  'steps.list': '2.21.0',
  'parts.get': '2.21.0',
  'dispositions.get': '2.21.0',
  'messages.send': '2.41.0',
  'messages.read': '2.41.0',
  'messages.notify': '2.54.0',
  'messages.tell': '2.75.0',
  'projects.mine': '2.76.0',
  'messages.notifySession': '2.81.0',
  'services.find': '2.81.0',
  'services.call': '2.116.0',
  'sessions.placeOf': '2.85.0',
  'tasks.report': '2.99.0',
  'sessions.tools': '2.192.0',
  'messages.withdraw': '2.194.0',
  'restart.release': '2.110.0',
  'notices.post': '2.114.0',
  'notices.end': '2.114.0',
  'notices.read': '2.114.0',
  'steps.status': '2.119.0',
  'record.add': '2.124.0',
  'record.read': '2.124.0',
  'checkouts.list': '2.127.0',
  'spaces.tree': '2.132.0',
  'spaces.links': '2.132.0',
  'spaces.states': '2.132.0',
  'spaces.link': '2.132.0',
  'spaces.sections': '2.158.0',
  'spaces.describe': '2.159.0',
  'spaces.runs': '2.161.0',
  'messages.peek': '2.163.0',
  'content.changed': '2.179.0',
} as const satisfies Record<ServerMethod, string>

/**
 * The manifest declarations a host has to know to do what the module asks, and the version that
 * added each. Named by where they are in a manifest; `skills.needs.object` is a skill need written
 * as an object (`{ provides }`, `{ subject }`, `{ reacts }`, `{ uses }`), which a host before 2.21.0
 * refuses the whole manifest for. What a module only says about itself (`reacts`, `tags`, `icon`) is
 * not here: an older host still runs a module that says it.
 */
export const DECLARATION_SINCE = {
  'mcp.subjects': '1.1.0',
  'mcp.as': '1.3.0',
  'declares.skills': '2.5.0',
  'declares.scopes': '2.9.0',
  'skills.needs': '2.12.0',
  'declares.settings': '2.15.0',
  'declares.provides': '2.21.0',
  'declares.agentSessions': '2.21.0',
  'skills.needs.object': '2.21.0',
  'skills.needs.service': '2.85.0',
  'agentSessions.installsSkills': '2.23.0',
  'declares.navigates': '2.28.0',
  'modes.scope': '2.29.0',
} as const
export type Declaration = keyof typeof DECLARATION_SINCE
export const DECLARATION_NAMES = Object.keys(DECLARATION_SINCE) as Declaration[]

/**
 * The fields of a tracker row (`trackerRowSchema`) added after the tracker reading first had a shape,
 * and the version that added each (2.26.0). Nothing a manifest names, so `needsOf` and `fitOf` do not
 * read it: a module that reads one of these from an older host finds it absent and must not take the
 * absence for a fact. What a module reads to know which host can fill a field, and what an official
 * list's `protocol` is set from when a module only works with one. A field not here is older than the
 * changelog's account of the row.
 */
export const TRACKER_FIELD_SINCE = {
  column: '2.6.0',
  columns: '2.6.0',
  reviewers: '2.7.0',
  authorLogin: '2.7.0',
  assigneeLogins: '2.7.0',
  myRoles: '2.7.0',
  discussions: '2.7.0',
  lastPushAt: '2.7.0',
  baseBranch: '2.8.0',
  headBranch: '2.8.0',
  stack: '2.8.0',
  lastActivity: '2.8.0',
  people: '2.10.0',
  workItem: '2.11.0',
  branches: '2.19.0',
  contributes: '2.26.0',
  contributedBy: '2.26.0',
  pipelineUrl: '2.34.0',
  pipelineAt: '2.34.0',
  headSha: '2.213.0',
  baseSha: '2.213.0',
  conflicts: '2.213.0',
  needsRebase: '2.213.0',
  pipelineId: '2.213.0',
  pipelineSha: '2.213.0',
} as const satisfies FieldsOf<TrackerRow>
export type TrackerField = keyof typeof TRACKER_FIELD_SINCE

/**
 * The fields of a ref's `detail` (`trackerDetailSchema`) added after it first had a shape, and the
 * version that added each (2.98.0). Like `TRACKER_FIELD_SINCE`: a host before a field leaves it out,
 * and a module reading the detail finds it absent and must not take the absence for "none".
 */
export const TRACKER_DETAIL_FIELD_SINCE = {
  milestone: '2.98.0',
  comments: '2.98.0',
  commentCount: '2.98.0',
  checks: '2.98.0',
  checksClipped: '2.98.0',
  fork: '2.98.0',
  commits: '2.187.0',
  commitsClipped: '2.187.0',
  commitCount: '2.187.0',
} as const satisfies FieldsOf<TrackerDetailFacts>
export type TrackerDetailField = keyof typeof TRACKER_DETAIL_FIELD_SINCE

/**
 * The fields of a comment in a ref's detail (`trackerCommentSchema`) added after it first had a shape
 * (2.98.0), and the version that added each. A host before a field leaves it out: a comment with no
 * `bot` is not said to be a person's, only not said to be a bot's.
 */
export const TRACKER_COMMENT_FIELD_SINCE = {
  bot: '2.109.0',
} as const satisfies FieldsOf<TrackerComment>
export type TrackerCommentField = keyof typeof TRACKER_COMMENT_FIELD_SINCE

/**
 * The fields of a row's latest activity (`trackerActivitySchema`, the row's `lastActivity`) added
 * after 2.67.0, and the version that added each. Not `ACTIVITY_FIELD_SINCE`, which is about an
 * activity item a module sets. A host before a field leaves it out: activity with no `bot` is not
 * said to be a person's, only not said to be a bot's.
 */
export const TRACKER_ACTIVITY_FIELD_SINCE = {
  bot: '2.111.0',
} as const satisfies FieldsOf<TrackerActivity>
export type TrackerActivityField = keyof typeof TRACKER_ACTIVITY_FIELD_SINCE

/**
 * The fields of a proposal, of a filing and of an answer to one (`/proposals`) added after proposals
 * first had a shape (2.71.0), and the version that added each. All optional: a book kept before them is
 * read and answered, a page that sends no `seen` is held to `decide`'s rule for one, and a filing with
 * neither `filer` nor `token` is another filer's.
 */
export const PROPOSAL_FIELD_SINCE = {
  filerHash: '2.115.0',
  filer: '2.115.0',
  token: '2.115.0',
  deletes: '2.115.0',
  seen: '2.115.0',
  revised: '2.115.0',
  beside: '2.115.2',
} as const satisfies FieldsOf<ProposalPieces>
export type ProposalField = keyof typeof PROPOSAL_FIELD_SINCE

/**
 * The fields of an Inbox item (`inboxItemSchema`) added after `inbox.read` first had a shape (2.79.0),
 * and the version that added each. A host before a field leaves it out: an item with no `place` still
 * has its `where`, one with no `icon` is drawn with a neutral one, and one with no `heard` or `quiet`
 * says nothing of how fresh it is.
 */
export const INBOX_ITEM_FIELD_SINCE = {
  go: '2.87.0',
  adoptable: '2.88.0',
  after: '2.88.0',
  place: '2.112.0',
  icon: '2.112.0',
  heard: '2.113.0',
  quiet: '2.113.0',
  notice: '2.114.0',
  asks: '2.120.0',
  writeTo: '2.209.0',
  action: '2.212.0',
} as const satisfies FieldsOf<InboxItem>
export type InboxItemField = keyof typeof INBOX_ITEM_FIELD_SINCE

/**
 * The fields of a row of the Inbox's Earlier (`inboxLogRowSchema`) added after `inbox.log` first had a
 * shape (2.79.0), and the version that added each. A host before a field leaves it out: a row with no
 * `place` still has its `where`, and one with no `icon` is drawn with a neutral one.
 */
export const INBOX_LOG_ROW_FIELD_SINCE = {
  place: '2.113.0',
  icon: '2.113.0',
} as const satisfies FieldsOf<InboxLogRow>
export type InboxLogRowField = keyof typeof INBOX_LOG_ROW_FIELD_SINCE

/**
 * The fields of the Inbox's next key (`inboxNextKeySchema`: `inbox.read`'s `next` and the one in
 * `kehikot.inbox`) added after 2.79.0. A host before `project` never sends it, and a page before it
 * drops it.
 */
export const INBOX_NEXT_FIELD_SINCE = {
  project: '2.112.0',
} as const satisfies FieldsOf<InboxNextKey>
export type InboxNextField = keyof typeof INBOX_NEXT_FIELD_SINCE

/**
 * The fields of an activity item (`activityItemSchema`) added after `activity.set` first had a shape
 * (1.5.0), and the version that added each. Like `TRACKER_FIELD_SINCE`: nothing a manifest has to
 * be held to, since a host that does not know a field strips it and files the item by what it does
 * know. What a module reads to know whether a host will act on a field it sends. `event` (2.31.0)
 * goes with `events`, which is not in `DECLARATION_SINCE` for the same reason: an older host
 * treats the item by its state, and nothing is lost but the event's name and sound.
 */
export const ACTIVITY_FIELD_SINCE = {
  priority: '1.7.0',
  refs: '1.7.0',
  group: '1.7.0',
  project: '1.8.0',
  projectId: '2.1.0',
  event: '2.31.0',
  session: '2.120.0',
} as const satisfies FieldsOf<ActivityItem>
export type ActivityField = keyof typeof ACTIVITY_FIELD_SINCE

/**
 * What a session that a module runs is told about the modules around it (2.36.0): the fields of the
 * host's answer to `POST /host/place` (`placeDoorsSchema`) and the top-level manifest lines it is told
 * from, with the version that added each. Like `TRACKER_FIELD_SINCE`, nothing `fitOf` holds a module
 * to: a host before a field leaves it out of the answer, or ignores the manifest line and runs the
 * module, and a module reading the answer finds it absent and must not take the absence for "none".
 * (`modules` was in hosts' answers before; 2.36.0 is when the protocol gave it a shape.)
 */
export const SESSION_FIELD_SINCE = {
  everywhere: '2.23.0',
  modules: '2.36.0',
  absent: '2.36.0',
  agentSays: '2.36.0',
  absentSays: '2.36.0',
  /** Unread messages for the session, and how many more wait (2.41.0), when the module asked with `messages: true`. */
  messages: '2.41.0',
  messagesMore: '2.41.0',
  /** The skills the person wrote for the session's kehikko, each with its SKILL.md (2.53.0). */
  kehikkoSkills: '2.53.0',
  /** The guards of the modules placed on the session's kehikko (2.61.0), and the manifest field they come from. */
  guards: '2.61.0',
  /** Kehikot's own changes for agents, and each module's version and releases' lines for agents (2.62.0). */
  host: '2.62.0',
  version: '2.62.0',
  changes: '2.62.0',
  /** The notice board for the session, when the module asked with `notices: true` (2.114.0); and what a module says of one it runs, for overlaps and for a notice's end. */
  notices: '2.114.0',
  facts: '2.114.0',
  /** What a conversation waits for the person for, in its `facts` (2.117.0). */
  waits: '2.117.0',
  closed: '2.114.0',
} as const satisfies FieldsOf<SessionPieces>
export type SessionField = keyof typeof SESSION_FIELD_SINCE

/**
 * Wire messages and message fields added after 2.37.0, and the version that added each (2.38.0): what a
 * module reads to know whether the host it is in will act on something it sends, or sends something
 * it may count on. Like `TRACKER_FIELD_SINCE`, nothing `fitOf` holds a module to: a host before a
 * message drops it without a word (a type it does not know), and one before a field leaves it out.
 * The greeting says which of these a host does (`hello.footer`); a module goes by that, not by this.
 */
export const WIRE_SINCE = {
  'kehikot.footer': '2.38.0',
  'hello.footer': '2.38.0',
  'press.place': '2.38.0',
  'run.copy': '2.40.0',
  'run.open': '2.40.0',
  'press.carried': '2.40.0',
  'hello.carries': '2.40.0',
  'footer.input': '2.46.0',
  'press.text': '2.46.0',
  'hello.footerKinds': '2.46.0',
  'footer.actsOn': '2.47.0',
  'ready.hold': '2.70.0',
  'kehikot.drawn': '2.70.0',
  'kehikot.inbox': '2.79.0',
  'kehikot.loading': '2.84.0',
  'ready.label': '2.84.0',
  'opened.go': '2.120.0',
  'kehikot.landed': '2.120.0',
  'kehikot.unsaved': '2.196.0',
  'kehikot.unsaved.result': '2.196.0',
} as const
export type WirePiece = keyof typeof WIRE_SINCE

/** Every table, in one place. Plain objects: read them with `sinceOf`, never by indexing with a stranger's string. */
export const SINCE = {
  methods: METHOD_SINCE,
  capabilities: CAPABILITY_SINCE,
  serverMethods: SERVER_METHOD_SINCE,
  declarations: DECLARATION_SINCE,
  trackerFields: TRACKER_FIELD_SINCE,
  activityFields: ACTIVITY_FIELD_SINCE,
  sessionFields: SESSION_FIELD_SINCE,
  wire: WIRE_SINCE,
} as const

/** The kinds of piece the tables know. */
export type PieceKind = 'method' | 'capability' | 'serverMethod' | 'declaration' | 'trackerField' | 'activityField' | 'sessionField' | 'wire'

const TABLE: Record<PieceKind, Record<string, string>> = {
  method: METHOD_SINCE,
  capability: CAPABILITY_SINCE,
  serverMethod: SERVER_METHOD_SINCE,
  declaration: DECLARATION_SINCE,
  trackerField: TRACKER_FIELD_SINCE,
  activityField: ACTIVITY_FIELD_SINCE,
  sessionField: SESSION_FIELD_SINCE,
  wire: WIRE_SINCE,
}

/**
 * The version a piece arrived in, or null when this package does not know it: a piece from a
 * newer protocol, or a word nobody defined.
 */
export function sinceOf(kind: PieceKind, piece: string): string | null {
  const table = TABLE[kind]
  return Object.hasOwn(table, piece) ? (table[piece] ?? null) : null
}

/**
 * What a piece is called for a person, in a few words that fit "It uses ___". One per capability
 * and declaration; a method is called what its capability is called.
 */
export const PIECE_SAID = {
  capabilities: {
    'epics:read': 'the list of epics',
    'steps:read': "an epic's steps",
    'live:read': 'the live tracker state',
    'stage:report': 'stage reports',
    'events:emit': 'notices to other modules',
    'view:navigate': 'navigation',
    'view:fold': 'container folding',
    'view:expand': 'showing its container large',
    'selection:set': 'the shared selection',
    'passage:set': 'the shared passage',
    'location:set': 'places in code',
    'address:open': 'web addresses on the canvas',
    'filters:set': 'its own filters',
    'showing:set': 'the list of what containers show',
    'projects:pick': 'the project picker',
    'state:keep': 'kept state',
    'disposition:set': 'marks for why references closed',
    'trackers:read': 'the tracker reading',
    'trackers:refresh': 'tracker refreshes',
    'content:report': 'content reports',
    'parts:set': "edits to an epic's parts",
    'activity:report': 'activity marks',
    'traffic:read': 'the call log',
    'traffic:report': 'its own entries in the call log',
    'parts:read': "an epic's parts from the host",
    'dispositions:read': 'marks for why references closed, from the host',
    'agents:message': 'messages between agent sessions',
    'messages:as-person': 'messages to agent sessions as the person',
    'inbox:person': 'your Inbox, shown and acted on for you',
    'settings:open': 'opening its settings at a setting',
    'sessions:observe': 'notices to agent sessions it sees working on this computer',
    'services:read': 'which modules here provide a service to other modules',
    'services:call': 'calls of other modules’ services through Kehikot',
    'sessions:place': 'which epic, parts and kehikko an agent session is on',
    'app:restart': 'letting Kehikot restart when it may',
    'steps:record': "rows in a step's record",
    'checkouts:read': 'which worktrees Kehikot made for your spaces',
    'spaces:read': 'your spaces, their links and states',
    'spaces:links': 'editing the links between your spaces',
    'view:native': 'web pages drawn by the app itself',
    'objectives:person': 'checklist maintenance for this space',
  } as const satisfies Record<Capability, string>,
  declarations: {
    'mcp.subjects': 'door subjects',
    'mcp.as': 'a door name of its own',
    'declares.skills': 'agent skills',
    'declares.scopes': 'the all-epics view',
    'skills.needs': 'skills that need other modules',
    'declares.settings': 'settings',
    'declares.provides': 'material it publishes for other modules',
    'declares.agentSessions': 'agent sessions',
    'skills.needs.object': 'skills that need what other modules provide',
    'skills.needs.service': 'skills that need a service another module provides',
    'agentSessions.installsSkills': 'skills it installs for its own agent',
    'declares.navigates': 'jumps to other projects and to what other modules show',
    'modes.scope': 'scopes',
  } as const satisfies Record<Declaration, string>,
} as const

/** A piece in a person's words, or the piece as written when this package has no words for it. */
export function pieceSaid(kind: PieceKind, piece: string): string {
  if (kind === 'declaration') return own(PIECE_SAID.declarations, piece) ?? piece
  if (kind === 'capability') return own(PIECE_SAID.capabilities, piece) ?? piece
  if (kind === 'trackerField' || kind === 'activityField' || kind === 'sessionField' || kind === 'wire') return piece
  const capability = methodCapability(piece)
  return capability ? (own(PIECE_SAID.capabilities, capability) ?? piece) : piece
}

/**
 * Pieces a release REMOVED, and the version that removed them: what makes a module too OLD for a
 * host. Empty in every 2.x: nothing has been taken away since 2.0.0 that a manifest can name. The
 * 3.0 release that removes a method, a capability or a declaration lists it here.
 */
export const REMOVED: { readonly [K in PieceKind]: Readonly<Record<string, string>> } = {
  method: {},
  capability: {},
  serverMethod: {},
  declaration: {},
  trackerField: {},
  activityField: {},
  sessionField: {},
  wire: {},
}

/** The version that removed a piece, or null when nothing has. */
export function removedIn(kind: PieceKind, piece: string): string | null {
  const table = REMOVED[kind]
  return Object.hasOwn(table, piece) ? (table[piece] ?? null) : null
}

/* ------------------------------------------------------------------------ *
 * Versions
 * ------------------------------------------------------------------------ */

/** A version as three numbers, or null when it is not spelled `major.minor.patch`. A suffix (`-rc.1`) is ignored. */
export function versionParts(version: unknown): [number, number, number] | null {
  if (typeof version !== 'string') return null
  const core = version.trim().split(/[-+]/, 1)[0] ?? ''
  if (!PROTOCOL_VERSION.test(core)) return null
  const [a, b, c] = core.split('.').map(Number)
  return [a ?? 0, b ?? 0, c ?? 0]
}

/** Negative, zero or positive, as `a` is older than, the same as or newer than `b`. Unreadable sorts oldest. */
export function compareVersions(a: string, b: string): number {
  const x = versionParts(a)
  const y = versionParts(b)
  if (!x || !y) return x ? 1 : y ? -1 : 0
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}

/** The newer of two versions. */
export function newerVersion(a: string, b: string): string {
  return compareVersions(a, b) >= 0 ? a : b
}

/** A version as a person reads it in a sentence: `2.21` for `2.21.0`, the patch only when it is not 0. */
export function versionSaid(version: string): string {
  const parts = versionParts(version)
  if (!parts) return version
  return parts[2] === 0 ? `${parts[0]}.${parts[1]}` : `${parts[0]}.${parts[1]}.${parts[2]}`
}

/* ------------------------------------------------------------------------ */

function own<T extends Record<string, string>>(table: T, key: string): string | undefined {
  return Object.hasOwn(table, key) ? table[key as keyof T] : undefined
}

function methodCapability(method: string): string | undefined {
  return Object.hasOwn(METHODS, method) ? METHODS[method as Method] : undefined
}
