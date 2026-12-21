/**
 * Which version of this package each piece of the protocol arrived in (2.22.0): every method, every
 * capability, every method a module's SERVER may ask, and every manifest declaration a host has to
 * know to do what the module asks of it. What `needsOf` and `fitOf` (`fit.ts`) read to say whether a
 * module and a host fit. Taken from CHANGELOG.md. A piece
 * that was there at the first tag (0.25.0) says `SINCE_FLOOR`. Design notes: docs/fit.md.
 */
/** The oldest version the protocol has a tag for. A piece that says it was there from the start. */
export declare const SINCE_FLOOR = "0.25.0";
/** Each method, and the version that added it. */
export declare const METHOD_SINCE: {
    readonly 'epics.list': "0.25.0";
    readonly 'epic.get': "0.25.0";
    readonly 'steps.list': "0.25.0";
    readonly 'live.get': "0.25.0";
    readonly 'stage.report': "0.25.0";
    readonly 'events.emit': "0.25.0";
    readonly 'view.goto': "0.25.0";
    readonly 'view.fold': "1.1.0";
    readonly 'view.expand': "2.58.0";
    readonly 'page.window': "2.117.0";
    readonly 'selection.set': "0.25.0";
    readonly 'passage.set': "0.25.0";
    readonly 'location.set': "2.13.0";
    readonly 'address.open': "2.16.0";
    readonly 'filters.set': "0.25.0";
    readonly 'showing.set': "0.25.0";
    readonly 'projects.pick': "0.25.0";
    readonly 'state.set': "0.25.0";
    readonly 'disposition.set': "0.25.0";
    readonly 'tracker.get': "0.25.0";
    readonly 'tracker.refresh': "0.25.0";
    readonly 'tracker.merges': "2.211.0";
    readonly 'objective.status': "2.213.0";
    readonly 'objective.control': "2.213.0";
    readonly 'tracker.columns': "2.6.0";
    readonly 'tracker.image': "2.101.0";
    readonly 'tracker.shots': "2.191.0";
    readonly 'tracker.shotsOpen': "2.191.0";
    readonly 'tracker.shot': "2.191.0";
    readonly 'content.changed': "0.27.0";
    readonly 'parts.set': "1.2.0";
    readonly 'activity.set': "1.5.0";
    readonly 'traffic.read': "2.20.0";
    readonly 'traffic.note': "2.20.0";
    readonly 'parts.get': "2.21.0";
    readonly 'dispositions.get': "2.21.0";
    readonly 'messages.send': "2.41.0";
    readonly 'messages.read': "2.41.0";
    readonly 'messages.mine': "2.50.0";
    readonly 'messages.post': "2.50.0";
    readonly 'messages.notify': "2.54.0";
    readonly 'messages.tell': "2.75.0";
    readonly 'messages.say': "2.50.0";
    readonly 'projects.mine': "2.76.0";
    readonly 'messages.notifySession': "2.81.0";
    readonly 'services.find': "2.81.0";
    readonly 'services.call': "2.116.0";
    readonly 'sessions.placeOf': "2.85.0";
    readonly 'tasks.report': "2.99.0";
    readonly 'sessions.tools': "2.192.0";
    readonly 'messages.withdraw': "2.194.0";
    readonly 'restart.release': "2.110.0";
    readonly 'inbox.read': "2.79.0";
    readonly 'inbox.log': "2.79.0";
    readonly 'inbox.act': "2.79.0";
    readonly 'inbox.say': "2.208.0";
    readonly 'inbox.answer': "2.79.0";
    readonly 'inbox.open': "2.79.0";
    readonly 'inbox.use': "2.79.0";
    readonly 'inbox.adoption': "2.88.0";
    readonly 'inbox.adopt': "2.88.0";
    readonly 'inbox.adoptWith': "2.88.0";
    readonly 'inbox.untrack': "2.88.0";
    readonly 'inbox.undo': "2.88.0";
    readonly 'inbox.notices': "2.114.0";
    readonly 'inbox.noticeAct': "2.114.0";
    readonly 'inbox.noticeWrite': "2.114.0";
    readonly 'inbox.noticeReply': "2.114.0";
    readonly 'inbox.noticeUse': "2.114.0";
    readonly 'notices.post': "2.114.0";
    readonly 'notices.end': "2.114.0";
    readonly 'notices.read': "2.114.0";
    readonly 'settings.open': "2.90.0";
    readonly 'steps.status': "2.119.0";
    readonly 'record.add': "2.124.0";
    readonly 'record.read': "2.124.0";
    readonly 'checkouts.list': "2.127.0";
    readonly 'spaces.tree': "2.132.0";
    readonly 'spaces.links': "2.132.0";
    readonly 'spaces.states': "2.132.0";
    readonly 'spaces.link': "2.132.0";
    readonly 'spaces.parent': "2.132.0";
    readonly 'spaces.create': "2.144.0";
    readonly 'spaces.sections': "2.158.0";
    readonly 'spaces.describe': "2.159.0";
    readonly 'spaces.runs': "2.161.0";
    readonly 'spaces.unqueue': "2.161.0";
    readonly 'messages.peek': "2.163.0";
    readonly 'inbox.adoptMany': "2.172.0";
    readonly 'inbox.untrackMany': "2.172.0";
    readonly 'view.native.open': "2.205.0";
    readonly 'view.native.place': "2.205.0";
    readonly 'view.native.close': "2.205.0";
};
/** Each capability, and the version that added it: the oldest of its methods. */
export declare const CAPABILITY_SINCE: {
    readonly 'epics:read': "0.25.0";
    readonly 'steps:read': "0.25.0";
    readonly 'live:read': "0.25.0";
    readonly 'stage:report': "0.25.0";
    readonly 'events:emit': "0.25.0";
    readonly 'view:navigate': "0.25.0";
    readonly 'view:fold': "1.1.0";
    readonly 'view:expand': "2.58.0";
    readonly 'selection:set': "0.25.0";
    readonly 'passage:set': "0.25.0";
    readonly 'location:set': "2.13.0";
    readonly 'address:open': "2.16.0";
    readonly 'filters:set': "0.25.0";
    readonly 'showing:set': "0.25.0";
    readonly 'projects:pick': "0.25.0";
    readonly 'state:keep': "0.25.0";
    readonly 'disposition:set': "0.25.0";
    readonly 'trackers:read': "0.25.0";
    readonly 'trackers:refresh': "0.25.0";
    readonly 'content:report': "0.27.0";
    readonly 'parts:set': "1.2.0";
    readonly 'activity:report': "1.5.0";
    readonly 'traffic:read': "2.20.0";
    readonly 'traffic:report': "2.20.0";
    readonly 'parts:read': "2.21.0";
    readonly 'dispositions:read': "2.21.0";
    readonly 'agents:message': "2.41.0";
    readonly 'messages:as-person': "2.50.0";
    readonly 'inbox:person': "2.79.0";
    readonly 'settings:open': "2.90.0";
    readonly 'sessions:observe': "2.81.0";
    readonly 'services:read': "2.81.0";
    readonly 'services:call': "2.116.0";
    readonly 'sessions:place': "2.85.0";
    readonly 'app:restart': "2.110.0";
    readonly 'steps:record': "2.124.0";
    readonly 'checkouts:read': "2.127.0";
    readonly 'spaces:read': "2.132.0";
    readonly 'spaces:links': "2.132.0";
    readonly 'view:native': "2.205.0";
    readonly 'objectives:person': "2.213.0";
};
/** Each method a module's server may ask (`SERVER_METHODS`), and the version a server could first ask it in. */
export declare const SERVER_METHOD_SINCE: {
    readonly 'tracker.get': "2.19.0";
    readonly 'tracker.columns': "2.19.0";
    readonly 'traffic.read': "2.20.0";
    readonly 'traffic.note': "2.20.0";
    readonly 'epics.list': "2.21.0";
    readonly 'epic.get': "2.21.0";
    readonly 'steps.list': "2.21.0";
    readonly 'parts.get': "2.21.0";
    readonly 'dispositions.get': "2.21.0";
    readonly 'messages.send': "2.41.0";
    readonly 'messages.read': "2.41.0";
    readonly 'messages.notify': "2.54.0";
    readonly 'messages.tell': "2.75.0";
    readonly 'projects.mine': "2.76.0";
    readonly 'messages.notifySession': "2.81.0";
    readonly 'services.find': "2.81.0";
    readonly 'services.call': "2.116.0";
    readonly 'sessions.placeOf': "2.85.0";
    readonly 'tasks.report': "2.99.0";
    readonly 'sessions.tools': "2.192.0";
    readonly 'messages.withdraw': "2.194.0";
    readonly 'restart.release': "2.110.0";
    readonly 'notices.post': "2.114.0";
    readonly 'notices.end': "2.114.0";
    readonly 'notices.read': "2.114.0";
    readonly 'steps.status': "2.119.0";
    readonly 'record.add': "2.124.0";
    readonly 'record.read': "2.124.0";
    readonly 'checkouts.list': "2.127.0";
    readonly 'spaces.tree': "2.132.0";
    readonly 'spaces.links': "2.132.0";
    readonly 'spaces.states': "2.132.0";
    readonly 'spaces.link': "2.132.0";
    readonly 'spaces.sections': "2.158.0";
    readonly 'spaces.describe': "2.159.0";
    readonly 'spaces.runs': "2.161.0";
    readonly 'messages.peek': "2.163.0";
    readonly 'content.changed': "2.179.0";
};
/**
 * The manifest declarations a host has to know to do what the module asks, and the version that
 * added each. Named by where they are in a manifest; `skills.needs.object` is a skill need written
 * as an object (`{ provides }`, `{ subject }`, `{ reacts }`, `{ uses }`), which a host before 2.21.0
 * refuses the whole manifest for. What a module only says about itself (`reacts`, `tags`, `icon`) is
 * not here: an older host still runs a module that says it.
 */
export declare const DECLARATION_SINCE: {
    readonly 'mcp.subjects': "1.1.0";
    readonly 'mcp.as': "1.3.0";
    readonly 'declares.skills': "2.5.0";
    readonly 'declares.scopes': "2.9.0";
    readonly 'skills.needs': "2.12.0";
    readonly 'declares.settings': "2.15.0";
    readonly 'declares.provides': "2.21.0";
    readonly 'declares.agentSessions': "2.21.0";
    readonly 'skills.needs.object': "2.21.0";
    readonly 'skills.needs.service': "2.85.0";
    readonly 'agentSessions.installsSkills': "2.23.0";
    readonly 'declares.navigates': "2.28.0";
    readonly 'modes.scope': "2.29.0";
};
export type Declaration = keyof typeof DECLARATION_SINCE;
export declare const DECLARATION_NAMES: Declaration[];
/**
 * The fields of a tracker row (`trackerRowSchema`) added after the tracker reading first had a shape,
 * and the version that added each (2.26.0). Nothing a manifest names, so `needsOf` and `fitOf` do not
 * read it: a module that reads one of these from an older host finds it absent and must not take the
 * absence for a fact. What a module reads to know which host can fill a field, and what an official
 * list's `protocol` is set from when a module only works with one. A field not here is older than the
 * changelog's account of the row.
 */
export declare const TRACKER_FIELD_SINCE: {
    readonly column: "2.6.0";
    readonly columns: "2.6.0";
    readonly reviewers: "2.7.0";
    readonly authorLogin: "2.7.0";
    readonly assigneeLogins: "2.7.0";
    readonly myRoles: "2.7.0";
    readonly discussions: "2.7.0";
    readonly lastPushAt: "2.7.0";
    readonly baseBranch: "2.8.0";
    readonly headBranch: "2.8.0";
    readonly stack: "2.8.0";
    readonly lastActivity: "2.8.0";
    readonly people: "2.10.0";
    readonly workItem: "2.11.0";
    readonly branches: "2.19.0";
    readonly contributes: "2.26.0";
    readonly contributedBy: "2.26.0";
    readonly pipelineUrl: "2.34.0";
    readonly pipelineAt: "2.34.0";
    readonly headSha: "2.213.0";
    readonly baseSha: "2.213.0";
    readonly conflicts: "2.213.0";
    readonly needsRebase: "2.213.0";
    readonly pipelineId: "2.213.0";
    readonly pipelineSha: "2.213.0";
};
export type TrackerField = keyof typeof TRACKER_FIELD_SINCE;
/**
 * The fields of a ref's `detail` (`trackerDetailSchema`) added after it first had a shape, and the
 * version that added each (2.98.0). Like `TRACKER_FIELD_SINCE`: a host before a field leaves it out,
 * and a module reading the detail finds it absent and must not take the absence for "none".
 */
export declare const TRACKER_DETAIL_FIELD_SINCE: {
    readonly milestone: "2.98.0";
    readonly comments: "2.98.0";
    readonly commentCount: "2.98.0";
    readonly checks: "2.98.0";
    readonly checksClipped: "2.98.0";
    readonly fork: "2.98.0";
    readonly commits: "2.187.0";
    readonly commitsClipped: "2.187.0";
    readonly commitCount: "2.187.0";
};
export type TrackerDetailField = keyof typeof TRACKER_DETAIL_FIELD_SINCE;
/**
 * The fields of a comment in a ref's detail (`trackerCommentSchema`) added after it first had a shape
 * (2.98.0), and the version that added each. A host before a field leaves it out: a comment with no
 * `bot` is not said to be a person's, only not said to be a bot's.
 */
export declare const TRACKER_COMMENT_FIELD_SINCE: {
    readonly bot: "2.109.0";
};
export type TrackerCommentField = keyof typeof TRACKER_COMMENT_FIELD_SINCE;
/**
 * The fields of a row's latest activity (`trackerActivitySchema`, the row's `lastActivity`) added
 * after 2.67.0, and the version that added each. Not `ACTIVITY_FIELD_SINCE`, which is about an
 * activity item a module sets. A host before a field leaves it out: activity with no `bot` is not
 * said to be a person's, only not said to be a bot's.
 */
export declare const TRACKER_ACTIVITY_FIELD_SINCE: {
    readonly bot: "2.111.0";
};
export type TrackerActivityField = keyof typeof TRACKER_ACTIVITY_FIELD_SINCE;
/**
 * The fields of a proposal, of a filing and of an answer to one (`/proposals`) added after proposals
 * first had a shape (2.71.0), and the version that added each. All optional: a book kept before them is
 * read and answered, a page that sends no `seen` is held to `decide`'s rule for one, and a filing with
 * neither `filer` nor `token` is another filer's.
 */
export declare const PROPOSAL_FIELD_SINCE: {
    readonly filerHash: "2.115.0";
    readonly filer: "2.115.0";
    readonly token: "2.115.0";
    readonly deletes: "2.115.0";
    readonly seen: "2.115.0";
    readonly revised: "2.115.0";
    readonly beside: "2.115.2";
};
export type ProposalField = keyof typeof PROPOSAL_FIELD_SINCE;
/**
 * The fields of an Inbox item (`inboxItemSchema`) added after `inbox.read` first had a shape (2.79.0),
 * and the version that added each. A host before a field leaves it out: an item with no `place` still
 * has its `where`, one with no `icon` is drawn with a neutral one, and one with no `heard` or `quiet`
 * says nothing of how fresh it is.
 */
export declare const INBOX_ITEM_FIELD_SINCE: {
    readonly go: "2.87.0";
    readonly adoptable: "2.88.0";
    readonly after: "2.88.0";
    readonly place: "2.112.0";
    readonly icon: "2.112.0";
    readonly heard: "2.113.0";
    readonly quiet: "2.113.0";
    readonly notice: "2.114.0";
    readonly asks: "2.120.0";
    readonly writeTo: "2.209.0";
    readonly action: "2.212.0";
};
export type InboxItemField = keyof typeof INBOX_ITEM_FIELD_SINCE;
/**
 * The fields of a row of the Inbox's Earlier (`inboxLogRowSchema`) added after `inbox.log` first had a
 * shape (2.79.0), and the version that added each. A host before a field leaves it out: a row with no
 * `place` still has its `where`, and one with no `icon` is drawn with a neutral one.
 */
export declare const INBOX_LOG_ROW_FIELD_SINCE: {
    readonly place: "2.113.0";
    readonly icon: "2.113.0";
};
export type InboxLogRowField = keyof typeof INBOX_LOG_ROW_FIELD_SINCE;
/**
 * The fields of the Inbox's next key (`inboxNextKeySchema`: `inbox.read`'s `next` and the one in
 * `kehikot.inbox`) added after 2.79.0. A host before `project` never sends it, and a page before it
 * drops it.
 */
export declare const INBOX_NEXT_FIELD_SINCE: {
    readonly project: "2.112.0";
};
export type InboxNextField = keyof typeof INBOX_NEXT_FIELD_SINCE;
/**
 * The fields of an activity item (`activityItemSchema`) added after `activity.set` first had a shape
 * (1.5.0), and the version that added each. Like `TRACKER_FIELD_SINCE`: nothing a manifest has to
 * be held to, since a host that does not know a field strips it and files the item by what it does
 * know. What a module reads to know whether a host will act on a field it sends. `event` (2.31.0)
 * goes with `events`, which is not in `DECLARATION_SINCE` for the same reason: an older host
 * treats the item by its state, and nothing is lost but the event's name and sound.
 */
export declare const ACTIVITY_FIELD_SINCE: {
    readonly priority: "1.7.0";
    readonly refs: "1.7.0";
    readonly group: "1.7.0";
    readonly project: "1.8.0";
    readonly projectId: "2.1.0";
    readonly event: "2.31.0";
    readonly session: "2.120.0";
};
export type ActivityField = keyof typeof ACTIVITY_FIELD_SINCE;
/**
 * What a session that a module runs is told about the modules around it (2.36.0): the fields of the
 * host's answer to `POST /host/place` (`placeDoorsSchema`) and the top-level manifest lines it is told
 * from, with the version that added each. Like `TRACKER_FIELD_SINCE`, nothing `fitOf` holds a module
 * to: a host before a field leaves it out of the answer, or ignores the manifest line and runs the
 * module, and a module reading the answer finds it absent and must not take the absence for "none".
 * (`modules` was in hosts' answers before; 2.36.0 is when the protocol gave it a shape.)
 */
export declare const SESSION_FIELD_SINCE: {
    readonly everywhere: "2.23.0";
    readonly modules: "2.36.0";
    readonly absent: "2.36.0";
    readonly agentSays: "2.36.0";
    readonly absentSays: "2.36.0";
    /** Unread messages for the session, and how many more wait (2.41.0), when the module asked with `messages: true`. */
    readonly messages: "2.41.0";
    readonly messagesMore: "2.41.0";
    /** The skills the person wrote for the session's kehikko, each with its SKILL.md (2.53.0). */
    readonly kehikkoSkills: "2.53.0";
    /** The guards of the modules placed on the session's kehikko (2.61.0), and the manifest field they come from. */
    readonly guards: "2.61.0";
    /** Kehikot's own changes for agents, and each module's version and releases' lines for agents (2.62.0). */
    readonly host: "2.62.0";
    readonly version: "2.62.0";
    readonly changes: "2.62.0";
    /** The notice board for the session, when the module asked with `notices: true` (2.114.0); and what a module says of one it runs, for overlaps and for a notice's end. */
    readonly notices: "2.114.0";
    readonly facts: "2.114.0";
    /** What a conversation waits for the person for, in its `facts` (2.117.0). */
    readonly waits: "2.117.0";
    readonly closed: "2.114.0";
};
export type SessionField = keyof typeof SESSION_FIELD_SINCE;
/**
 * Wire messages and message fields added after 2.37.0, and the version that added each (2.38.0): what a
 * module reads to know whether the host it is in will act on something it sends, or sends something
 * it may count on. Like `TRACKER_FIELD_SINCE`, nothing `fitOf` holds a module to: a host before a
 * message drops it without a word (a type it does not know), and one before a field leaves it out.
 * The greeting says which of these a host does (`hello.footer`); a module goes by that, not by this.
 */
export declare const WIRE_SINCE: {
    readonly 'kehikot.footer': "2.38.0";
    readonly 'hello.footer': "2.38.0";
    readonly 'press.place': "2.38.0";
    readonly 'run.copy': "2.40.0";
    readonly 'run.open': "2.40.0";
    readonly 'press.carried': "2.40.0";
    readonly 'hello.carries': "2.40.0";
    readonly 'footer.input': "2.46.0";
    readonly 'press.text': "2.46.0";
    readonly 'hello.footerKinds': "2.46.0";
    readonly 'footer.actsOn': "2.47.0";
    readonly 'ready.hold': "2.70.0";
    readonly 'kehikot.drawn': "2.70.0";
    readonly 'kehikot.inbox': "2.79.0";
    readonly 'kehikot.loading': "2.84.0";
    readonly 'ready.label': "2.84.0";
    readonly 'opened.go': "2.120.0";
    readonly 'kehikot.landed': "2.120.0";
    readonly 'kehikot.unsaved': "2.196.0";
    readonly 'kehikot.unsaved.result': "2.196.0";
};
export type WirePiece = keyof typeof WIRE_SINCE;
/** Every table, in one place. Plain objects: read them with `sinceOf`, never by indexing with a stranger's string. */
export declare const SINCE: {
    readonly methods: {
        readonly 'epics.list': "0.25.0";
        readonly 'epic.get': "0.25.0";
        readonly 'steps.list': "0.25.0";
        readonly 'live.get': "0.25.0";
        readonly 'stage.report': "0.25.0";
        readonly 'events.emit': "0.25.0";
        readonly 'view.goto': "0.25.0";
        readonly 'view.fold': "1.1.0";
        readonly 'view.expand': "2.58.0";
        readonly 'page.window': "2.117.0";
        readonly 'selection.set': "0.25.0";
        readonly 'passage.set': "0.25.0";
        readonly 'location.set': "2.13.0";
        readonly 'address.open': "2.16.0";
        readonly 'filters.set': "0.25.0";
        readonly 'showing.set': "0.25.0";
        readonly 'projects.pick': "0.25.0";
        readonly 'state.set': "0.25.0";
        readonly 'disposition.set': "0.25.0";
        readonly 'tracker.get': "0.25.0";
        readonly 'tracker.refresh': "0.25.0";
        readonly 'tracker.merges': "2.211.0";
        readonly 'objective.status': "2.213.0";
        readonly 'objective.control': "2.213.0";
        readonly 'tracker.columns': "2.6.0";
        readonly 'tracker.image': "2.101.0";
        readonly 'tracker.shots': "2.191.0";
        readonly 'tracker.shotsOpen': "2.191.0";
        readonly 'tracker.shot': "2.191.0";
        readonly 'content.changed': "0.27.0";
        readonly 'parts.set': "1.2.0";
        readonly 'activity.set': "1.5.0";
        readonly 'traffic.read': "2.20.0";
        readonly 'traffic.note': "2.20.0";
        readonly 'parts.get': "2.21.0";
        readonly 'dispositions.get': "2.21.0";
        readonly 'messages.send': "2.41.0";
        readonly 'messages.read': "2.41.0";
        readonly 'messages.mine': "2.50.0";
        readonly 'messages.post': "2.50.0";
        readonly 'messages.notify': "2.54.0";
        readonly 'messages.tell': "2.75.0";
        readonly 'messages.say': "2.50.0";
        readonly 'projects.mine': "2.76.0";
        readonly 'messages.notifySession': "2.81.0";
        readonly 'services.find': "2.81.0";
        readonly 'services.call': "2.116.0";
        readonly 'sessions.placeOf': "2.85.0";
        readonly 'tasks.report': "2.99.0";
        readonly 'sessions.tools': "2.192.0";
        readonly 'messages.withdraw': "2.194.0";
        readonly 'restart.release': "2.110.0";
        readonly 'inbox.read': "2.79.0";
        readonly 'inbox.log': "2.79.0";
        readonly 'inbox.act': "2.79.0";
        readonly 'inbox.say': "2.208.0";
        readonly 'inbox.answer': "2.79.0";
        readonly 'inbox.open': "2.79.0";
        readonly 'inbox.use': "2.79.0";
        readonly 'inbox.adoption': "2.88.0";
        readonly 'inbox.adopt': "2.88.0";
        readonly 'inbox.adoptWith': "2.88.0";
        readonly 'inbox.untrack': "2.88.0";
        readonly 'inbox.undo': "2.88.0";
        readonly 'inbox.notices': "2.114.0";
        readonly 'inbox.noticeAct': "2.114.0";
        readonly 'inbox.noticeWrite': "2.114.0";
        readonly 'inbox.noticeReply': "2.114.0";
        readonly 'inbox.noticeUse': "2.114.0";
        readonly 'notices.post': "2.114.0";
        readonly 'notices.end': "2.114.0";
        readonly 'notices.read': "2.114.0";
        readonly 'settings.open': "2.90.0";
        readonly 'steps.status': "2.119.0";
        readonly 'record.add': "2.124.0";
        readonly 'record.read': "2.124.0";
        readonly 'checkouts.list': "2.127.0";
        readonly 'spaces.tree': "2.132.0";
        readonly 'spaces.links': "2.132.0";
        readonly 'spaces.states': "2.132.0";
        readonly 'spaces.link': "2.132.0";
        readonly 'spaces.parent': "2.132.0";
        readonly 'spaces.create': "2.144.0";
        readonly 'spaces.sections': "2.158.0";
        readonly 'spaces.describe': "2.159.0";
        readonly 'spaces.runs': "2.161.0";
        readonly 'spaces.unqueue': "2.161.0";
        readonly 'messages.peek': "2.163.0";
        readonly 'inbox.adoptMany': "2.172.0";
        readonly 'inbox.untrackMany': "2.172.0";
        readonly 'view.native.open': "2.205.0";
        readonly 'view.native.place': "2.205.0";
        readonly 'view.native.close': "2.205.0";
    };
    readonly capabilities: {
        readonly 'epics:read': "0.25.0";
        readonly 'steps:read': "0.25.0";
        readonly 'live:read': "0.25.0";
        readonly 'stage:report': "0.25.0";
        readonly 'events:emit': "0.25.0";
        readonly 'view:navigate': "0.25.0";
        readonly 'view:fold': "1.1.0";
        readonly 'view:expand': "2.58.0";
        readonly 'selection:set': "0.25.0";
        readonly 'passage:set': "0.25.0";
        readonly 'location:set': "2.13.0";
        readonly 'address:open': "2.16.0";
        readonly 'filters:set': "0.25.0";
        readonly 'showing:set': "0.25.0";
        readonly 'projects:pick': "0.25.0";
        readonly 'state:keep': "0.25.0";
        readonly 'disposition:set': "0.25.0";
        readonly 'trackers:read': "0.25.0";
        readonly 'trackers:refresh': "0.25.0";
        readonly 'content:report': "0.27.0";
        readonly 'parts:set': "1.2.0";
        readonly 'activity:report': "1.5.0";
        readonly 'traffic:read': "2.20.0";
        readonly 'traffic:report': "2.20.0";
        readonly 'parts:read': "2.21.0";
        readonly 'dispositions:read': "2.21.0";
        readonly 'agents:message': "2.41.0";
        readonly 'messages:as-person': "2.50.0";
        readonly 'inbox:person': "2.79.0";
        readonly 'settings:open': "2.90.0";
        readonly 'sessions:observe': "2.81.0";
        readonly 'services:read': "2.81.0";
        readonly 'services:call': "2.116.0";
        readonly 'sessions:place': "2.85.0";
        readonly 'app:restart': "2.110.0";
        readonly 'steps:record': "2.124.0";
        readonly 'checkouts:read': "2.127.0";
        readonly 'spaces:read': "2.132.0";
        readonly 'spaces:links': "2.132.0";
        readonly 'view:native': "2.205.0";
        readonly 'objectives:person': "2.213.0";
    };
    readonly serverMethods: {
        readonly 'tracker.get': "2.19.0";
        readonly 'tracker.columns': "2.19.0";
        readonly 'traffic.read': "2.20.0";
        readonly 'traffic.note': "2.20.0";
        readonly 'epics.list': "2.21.0";
        readonly 'epic.get': "2.21.0";
        readonly 'steps.list': "2.21.0";
        readonly 'parts.get': "2.21.0";
        readonly 'dispositions.get': "2.21.0";
        readonly 'messages.send': "2.41.0";
        readonly 'messages.read': "2.41.0";
        readonly 'messages.notify': "2.54.0";
        readonly 'messages.tell': "2.75.0";
        readonly 'projects.mine': "2.76.0";
        readonly 'messages.notifySession': "2.81.0";
        readonly 'services.find': "2.81.0";
        readonly 'services.call': "2.116.0";
        readonly 'sessions.placeOf': "2.85.0";
        readonly 'tasks.report': "2.99.0";
        readonly 'sessions.tools': "2.192.0";
        readonly 'messages.withdraw': "2.194.0";
        readonly 'restart.release': "2.110.0";
        readonly 'notices.post': "2.114.0";
        readonly 'notices.end': "2.114.0";
        readonly 'notices.read': "2.114.0";
        readonly 'steps.status': "2.119.0";
        readonly 'record.add': "2.124.0";
        readonly 'record.read': "2.124.0";
        readonly 'checkouts.list': "2.127.0";
        readonly 'spaces.tree': "2.132.0";
        readonly 'spaces.links': "2.132.0";
        readonly 'spaces.states': "2.132.0";
        readonly 'spaces.link': "2.132.0";
        readonly 'spaces.sections': "2.158.0";
        readonly 'spaces.describe': "2.159.0";
        readonly 'spaces.runs': "2.161.0";
        readonly 'messages.peek': "2.163.0";
        readonly 'content.changed': "2.179.0";
    };
    readonly declarations: {
        readonly 'mcp.subjects': "1.1.0";
        readonly 'mcp.as': "1.3.0";
        readonly 'declares.skills': "2.5.0";
        readonly 'declares.scopes': "2.9.0";
        readonly 'skills.needs': "2.12.0";
        readonly 'declares.settings': "2.15.0";
        readonly 'declares.provides': "2.21.0";
        readonly 'declares.agentSessions': "2.21.0";
        readonly 'skills.needs.object': "2.21.0";
        readonly 'skills.needs.service': "2.85.0";
        readonly 'agentSessions.installsSkills': "2.23.0";
        readonly 'declares.navigates': "2.28.0";
        readonly 'modes.scope': "2.29.0";
    };
    readonly trackerFields: {
        readonly column: "2.6.0";
        readonly columns: "2.6.0";
        readonly reviewers: "2.7.0";
        readonly authorLogin: "2.7.0";
        readonly assigneeLogins: "2.7.0";
        readonly myRoles: "2.7.0";
        readonly discussions: "2.7.0";
        readonly lastPushAt: "2.7.0";
        readonly baseBranch: "2.8.0";
        readonly headBranch: "2.8.0";
        readonly stack: "2.8.0";
        readonly lastActivity: "2.8.0";
        readonly people: "2.10.0";
        readonly workItem: "2.11.0";
        readonly branches: "2.19.0";
        readonly contributes: "2.26.0";
        readonly contributedBy: "2.26.0";
        readonly pipelineUrl: "2.34.0";
        readonly pipelineAt: "2.34.0";
        readonly headSha: "2.213.0";
        readonly baseSha: "2.213.0";
        readonly conflicts: "2.213.0";
        readonly needsRebase: "2.213.0";
        readonly pipelineId: "2.213.0";
        readonly pipelineSha: "2.213.0";
    };
    readonly activityFields: {
        readonly priority: "1.7.0";
        readonly refs: "1.7.0";
        readonly group: "1.7.0";
        readonly project: "1.8.0";
        readonly projectId: "2.1.0";
        readonly event: "2.31.0";
        readonly session: "2.120.0";
    };
    readonly sessionFields: {
        readonly everywhere: "2.23.0";
        readonly modules: "2.36.0";
        readonly absent: "2.36.0";
        readonly agentSays: "2.36.0";
        readonly absentSays: "2.36.0";
        /** Unread messages for the session, and how many more wait (2.41.0), when the module asked with `messages: true`. */
        readonly messages: "2.41.0";
        readonly messagesMore: "2.41.0";
        /** The skills the person wrote for the session's kehikko, each with its SKILL.md (2.53.0). */
        readonly kehikkoSkills: "2.53.0";
        /** The guards of the modules placed on the session's kehikko (2.61.0), and the manifest field they come from. */
        readonly guards: "2.61.0";
        /** Kehikot's own changes for agents, and each module's version and releases' lines for agents (2.62.0). */
        readonly host: "2.62.0";
        readonly version: "2.62.0";
        readonly changes: "2.62.0";
        /** The notice board for the session, when the module asked with `notices: true` (2.114.0); and what a module says of one it runs, for overlaps and for a notice's end. */
        readonly notices: "2.114.0";
        readonly facts: "2.114.0";
        /** What a conversation waits for the person for, in its `facts` (2.117.0). */
        readonly waits: "2.117.0";
        readonly closed: "2.114.0";
    };
    readonly wire: {
        readonly 'kehikot.footer': "2.38.0";
        readonly 'hello.footer': "2.38.0";
        readonly 'press.place': "2.38.0";
        readonly 'run.copy': "2.40.0";
        readonly 'run.open': "2.40.0";
        readonly 'press.carried': "2.40.0";
        readonly 'hello.carries': "2.40.0";
        readonly 'footer.input': "2.46.0";
        readonly 'press.text': "2.46.0";
        readonly 'hello.footerKinds': "2.46.0";
        readonly 'footer.actsOn': "2.47.0";
        readonly 'ready.hold': "2.70.0";
        readonly 'kehikot.drawn': "2.70.0";
        readonly 'kehikot.inbox': "2.79.0";
        readonly 'kehikot.loading': "2.84.0";
        readonly 'ready.label': "2.84.0";
        readonly 'opened.go': "2.120.0";
        readonly 'kehikot.landed': "2.120.0";
        readonly 'kehikot.unsaved': "2.196.0";
        readonly 'kehikot.unsaved.result': "2.196.0";
    };
};
/** The kinds of piece the tables know. */
export type PieceKind = 'method' | 'capability' | 'serverMethod' | 'declaration' | 'trackerField' | 'activityField' | 'sessionField' | 'wire';
/**
 * The version a piece arrived in, or null when this package does not know it: a piece from a
 * newer protocol, or a word nobody defined.
 */
export declare function sinceOf(kind: PieceKind, piece: string): string | null;
/**
 * What a piece is called for a person, in a few words that fit "It uses ___". One per capability
 * and declaration; a method is called what its capability is called.
 */
export declare const PIECE_SAID: {
    readonly capabilities: {
        readonly 'epics:read': "the list of epics";
        readonly 'steps:read': "an epic's steps";
        readonly 'live:read': "the live tracker state";
        readonly 'stage:report': "stage reports";
        readonly 'events:emit': "notices to other modules";
        readonly 'view:navigate': "navigation";
        readonly 'view:fold': "container folding";
        readonly 'view:expand': "showing its container large";
        readonly 'selection:set': "the shared selection";
        readonly 'passage:set': "the shared passage";
        readonly 'location:set': "places in code";
        readonly 'address:open': "web addresses on the canvas";
        readonly 'filters:set': "its own filters";
        readonly 'showing:set': "the list of what containers show";
        readonly 'projects:pick': "the project picker";
        readonly 'state:keep': "kept state";
        readonly 'disposition:set': "marks for why references closed";
        readonly 'trackers:read': "the tracker reading";
        readonly 'trackers:refresh': "tracker refreshes";
        readonly 'content:report': "content reports";
        readonly 'parts:set': "edits to an epic's parts";
        readonly 'activity:report': "activity marks";
        readonly 'traffic:read': "the call log";
        readonly 'traffic:report': "its own entries in the call log";
        readonly 'parts:read': "an epic's parts from the host";
        readonly 'dispositions:read': "marks for why references closed, from the host";
        readonly 'agents:message': "messages between agent sessions";
        readonly 'messages:as-person': "messages to agent sessions as the person";
        readonly 'inbox:person': "your Inbox, shown and acted on for you";
        readonly 'settings:open': "opening its settings at a setting";
        readonly 'sessions:observe': "notices to agent sessions it sees working on this computer";
        readonly 'services:read': "which modules here provide a service to other modules";
        readonly 'services:call': "calls of other modules’ services through Kehikot";
        readonly 'sessions:place': "which epic, parts and kehikko an agent session is on";
        readonly 'app:restart': "letting Kehikot restart when it may";
        readonly 'steps:record': "rows in a step's record";
        readonly 'checkouts:read': "which worktrees Kehikot made for your spaces";
        readonly 'spaces:read': "your spaces, their links and states";
        readonly 'spaces:links': "editing the links between your spaces";
        readonly 'view:native': "web pages drawn by the app itself";
        readonly 'objectives:person': "checklist maintenance for this space";
    };
    readonly declarations: {
        readonly 'mcp.subjects': "door subjects";
        readonly 'mcp.as': "a door name of its own";
        readonly 'declares.skills': "agent skills";
        readonly 'declares.scopes': "the all-epics view";
        readonly 'skills.needs': "skills that need other modules";
        readonly 'declares.settings': "settings";
        readonly 'declares.provides': "material it publishes for other modules";
        readonly 'declares.agentSessions': "agent sessions";
        readonly 'skills.needs.object': "skills that need what other modules provide";
        readonly 'skills.needs.service': "skills that need a service another module provides";
        readonly 'agentSessions.installsSkills': "skills it installs for its own agent";
        readonly 'declares.navigates': "jumps to other projects and to what other modules show";
        readonly 'modes.scope': "scopes";
    };
};
/** A piece in a person's words, or the piece as written when this package has no words for it. */
export declare function pieceSaid(kind: PieceKind, piece: string): string;
/**
 * Pieces a release REMOVED, and the version that removed them: what makes a module too OLD for a
 * host. Empty in every 2.x: nothing has been taken away since 2.0.0 that a manifest can name. The
 * 3.0 release that removes a method, a capability or a declaration lists it here.
 */
export declare const REMOVED: {
    readonly [K in PieceKind]: Readonly<Record<string, string>>;
};
/** The version that removed a piece, or null when nothing has. */
export declare function removedIn(kind: PieceKind, piece: string): string | null;
/** A version as three numbers, or null when it is not spelled `major.minor.patch`. A suffix (`-rc.1`) is ignored. */
export declare function versionParts(version: unknown): [number, number, number] | null;
/** Negative, zero or positive, as `a` is older than, the same as or newer than `b`. Unreadable sorts oldest. */
export declare function compareVersions(a: string, b: string): number;
/** The newer of two versions. */
export declare function newerVersion(a: string, b: string): string;
/** A version as a person reads it in a sentence: `2.21` for `2.21.0`, the patch only when it is not 0. */
export declare function versionSaid(version: string): string;
