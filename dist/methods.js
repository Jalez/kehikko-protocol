import { z } from './zod.js';
import { objectiveControlParams, objectiveStatus } from './objective.js';
import { LIMITS } from './limits.js';
import { EPIC_SLUG, MODULE_ID, PROJECT_ID } from './ids.js';
import { gotoRef, placeKehikko, placeParts, ref, stepNumber } from './fragments.js';
import { placeSpace } from './spaces.js';
import { SPACE_WITH_EPIC, spaceGoesWithEpic } from './compat.js';
import { INSTANCE_KEY } from './instance.js';
import { spaceRefSchema } from './subtree.js';
import { activityItemsSchema } from './activity.js';
import { settingKeySchema } from './settings.js';
/**
 * `passageSchema` and `filterChoiceSchema` are the wire's, so both directions share one definition.
 * They come from their own files, never through `wire.ts`: it re-exports `messages.ts`, which reads
 * `since.ts`, which reads this file, and that is an import cycle (check:health).
 */
import { ADDRESS_INTENTS, addressSlot, webAddress } from './address.js';
import { DISPOSITIONS } from './context.js';
import { filterChoiceSchema } from './filters.js';
import { LOCATION_INTENTS, codeLocationSchema } from './location.js';
import { passageSchema } from './passage.js';
import { TRACKER_DETAILS, trackerArchiveId, trackerColumnsResult, trackerImageResult, trackerMergesParams, trackerMergesResult, trackerReadingResult, trackerRefreshResult, trackerShotsOpenResult, trackerShotsResult } from './tracker.js';
import { PART_ID, partListSchema, partsSchema } from './parts.js';
import { dispositionSchema } from './context.js';
import { stepsListResult } from './plan.js';
import { stepsStatusResult } from './step-status.js';
import { stepsSpaceParams } from './space-loop.js';
import { recordAddParams, recordAddResult, recordReadParams, recordReadResult } from './step-record.js';
import { checkoutsListParams, checkoutsListResult } from './checkouts.js';
import { spacesCreateParams, spacesCreateResult, spacesLinkParams, spacesLinkResult, spacesLinksParams, spacesLinksResult, spacesParentParams, spacesParentResult, spacesStatesParams, spacesStatesResult, spacesTreeParams, spacesTreeResult } from './space-map.js';
import { spacesSectionsParams, spacesSectionsResult } from './space-sections.js';
import { spacesDescribeParams, spacesDescribeResult } from './space-summary.js';
import { spacesRunsParams, spacesRunsResult, spacesUnqueueParams, spacesUnqueueResult } from './space-runs.js';
import { pageWindowParams, pageWindowResult } from './page-window.js';
import { gotoProject, showAskSchema } from './show.js';
import { trafficNoteResult, trafficNoteSchema, trafficReadResult } from './traffic.js';
import { inboxActParams, inboxActResult, inboxAnswerParams, inboxAnswerResult, inboxSayParams, inboxSayResult, inboxLogParams, inboxLogResult, inboxOpenParams, inboxOpenResult, inboxReadParams, inboxReadResult, inboxUseParams, inboxUseResult, inboxAdoptionParams, inboxAdoptionResult, inboxAdoptParams, inboxAdoptResult, inboxAdoptWithParams, inboxAdoptWithResult, inboxUntrackParams, inboxUntrackResult, inboxUndoParams, inboxUndoResult, inboxNoticesParams, inboxNoticesResult, inboxNoticeActParams, inboxNoticeActResult, inboxNoticeWriteParams, inboxNoticeWriteResult, inboxNoticeReplyParams, inboxNoticeReplyResult, inboxNoticeUseParams, inboxNoticeUseResult, inboxAdoptManyParams, inboxAdoptManyResult, inboxUntrackManyParams, inboxUntrackManyResult } from './inbox.js';
import { noticeBoardSchema, noticeEndParams, noticeEndResult, noticePostParams, noticePostResult, noticeReadParams } from './notices.js';
import { restartReleaseParams, restartReleaseResult, servicesFindParams, servicesFindResult, sessionsPlaceOfParams, sessionsPlaceOfResult, tasksReportParams, tasksReportResult } from './services.js';
import { servicesCallParams, servicesCallResult } from './service-calls.js';
import { sessionsToolsParams, sessionsToolsResult } from './tool-reports.js';
import { nativeCloseParams, nativeCloseResult, nativeOpenParams, nativeOpenResult, nativePlaceParams, nativePlaceResult } from './native-view.js';
import { messageMineParams, messageMineResult, messageNotifyParams, messageNotifySessionParams, messagePostParams, messagePeekParams, messagePeekResult, messageReadParams, messageWithdrawParams, messageWithdrawResult, messageReadResult, messageSayParams, messageSendParams, messageSendResult, messageTellParams } from './agent-messages.js';
/**
 * The questions a module can ask, by name and by shape: capabilities, methods, each method's
 * params, and a few result schemas. No answering is here: no dispatch table, no handlers. A
 * response's content is `unknown` unless `methodResults` describes it.
 * Design notes: docs/methods.md.
 */
/**
 * The areas of a host's material these methods touch, each with the sentence a person reads. Names
 * for a kind of question. A module's manifest asks for them (`declares.uses`) and a host holds each
 * call to what was asked: a method is answered under its capability (`METHODS`) only when the
 * manifest listed it. The protocol grants nothing itself; the host's check is its own, and a host
 * before 1.4.0 may not make one. Since 1.4.0 the greeting says what will be answered (`hello.answers`).
 */
export const CAPABILITIES = {
    'epics:read': 'Read which epics exist, and their titles, ledes and projects.',
    /**
     * Read an epic's steps (`steps.list`). From 2.21.0 the answer is the union of every module that
     * publishes a plan (`steps.json`), each step saying which module provides it, with the phases,
     * order and gates the plans say.
     */
    'steps:read': "Read an epic's steps: their titles, bodies, order and phases, what holds them, and the references they name.",
    'live:read': 'Read what the last refresh found in the trackers for an epic.',
    'stage:report': "Say where work is — working, in review, or blocked — into the host's database.",
    'events:emit': 'Send an extension payload: a notification, a report of its own calls.',
    /** Asks the host to MOVE; reads and writes nothing. See `view.goto`. */
    'view:navigate': 'Ask the host to show a particular epic, step or reference. The host decides.',
    /**
     * Asks the host to FOLD or UNFOLD containers; moves, resizes, removes and reorders nothing. See
     * `view.fold`. The host decides, shows it happening and says who asked.
     */
    'view:fold': 'Ask the host to fold containers to their headers or unfold them. The host decides, and you see it happen.',
    /**
     * 2.58.0. Asks the host to show THIS container large over the canvas for a while, and to put it
     * back (`view.expand`): only on the person's press in the module's page. Moves, resizes and saves
     * nothing in the arrangement; the page is not reloaded.
     */
    'view:expand': 'Show this container large over the canvas when you press to, and put it back; or show a page it made in a separate window, when you press to and then say Open to Kehikot, every time. Nothing in your arrangement changes.',
    /**
     * Say which references the person has picked out. A SHARED write: the selection goes into the
     * context every framed module receives.
     */
    'selection:set': 'Say which references the person has picked out. Every module on the canvas is told.',
    /**
     * Say where in a document the person is pointing. A SHARED write like `selection:set`: a passage
     * names a file on the host's machine, a place in it and a paragraph of what was there, put in
     * front of every other pane.
     */
    'passage:set': 'Say where in a document the person is pointing, and quote it. Every module on the canvas is told.',
    /**
     * 2.13.0. Say where in a change's code the person is pointing — a file, a line or lines, a side of
     * the diff — and whether they want to look there or comment there. A SHARED write like
     * `passage:set`: it goes into `context.location` on this kehikko.
     */
    'location:set': 'Say where in a change’s code the person is pointing — a file and a line — or ask for a comment there. Every module on the canvas is told.',
    /**
     * 2.16.0. Hand a web address to the canvas, for whichever module shows pages to open. A SHARED write
     * like `location:set`: it goes into `context.address` on this kehikko. Names an address and nothing
     * else — not the Browser, not whether one is there. With no such module the host asks the person.
     */
    'address:open': 'Hand a web address (https:, or this machine) to the canvas to be opened by a module that shows pages. Every module on the canvas is told; with none, you are asked.',
    /**
     * Ask for its own container's filters to be moved. Reaches this container's own narrowing and
     * nothing else: not another container's, not the canvas.
     */
    'filters:set': 'Move this container’s own filters, so it can show you something you asked to see.',
    /**
     * Say what this container is showing. A SHARED write: it goes into the `containers` list in the
     * context every framed module receives, attributed to this container. It moves nobody; a consumer
     * decides for itself what to do with it.
     */
    'showing:set': 'Say what this container is showing — which references, and which places in which documents — so a neighbour '
        + 'can narrow to it. Every module on the canvas is told.',
    /**
     * Ask the person to choose one of their projects, and be told which. The module cannot enumerate,
     * name a project it was not given, filter the menu or open the picker unseen: it receives ONE
     * answer to ONE question, in a dialog the host drew.
     */
    'projects:pick': 'Ask you to choose one of your projects, and be told where it is. The host draws the picker.',
    /** Keep a little state of its own, and get it back next time. To the host it is a string it never reads. */
    'state:keep': 'Keep a small amount of its own state between sessions. The host does not read it.',
    /**
     * Say why a reference closed: done, won't do, a duplicate, superseded. A write into the project,
     * read back by every module in `context.dispositions`. A verdict a person reaches: a module sets
     * it on a press, not on its own judgment.
     */
    'disposition:set': "Mark why a closed reference closed — done, won't do, duplicate or superseded — for every module to read.",
    /**
     * Read what the trackers last said about the project's refs, from the reading the host keeps for
     * everybody. See `tracker.get` and `tracker.ts`. Replaces `live:read`; the module gets rows and
     * never a credential.
     */
    'trackers:read': 'Read what GitHub and GitLab last said about the project’s issues, merge requests and pull requests.',
    /**
     * Ask the host to read the trackers again. Apart from `trackers:read` because it spends the
     * person's rate limit, on behalf of every module on the canvas.
     */
    'trackers:refresh': 'Ask the host to read GitHub and GitLab again, for every module on the canvas.',
    /**
     * Say that the material this module keeps changed. See `content.changed` and `content.ts`. Writes
     * nothing, but moves every other container on the canvas to re-read.
     */
    'content:report': 'Tell every module on the canvas that the material this one keeps has changed, so they read it again.',
    /**
     * Ask the host to edit the open project's list of an epic's parts: add one, rename one, move one,
     * remove one. See `parts.set`. A write into the epic, read back by every module in `context.parts`.
     * The host is the list's only writer and decides; a module offers the edit on a person's press.
     * 2.144.0: and `spaces.create`, a new space at any depth (Root's top level included): the same edit of the tree at
     * every depth, under the one capability. 2.158.0: and `spaces.sections`, a space's sections and which one each of its
     * children is in, at every depth. 2.159.0: and `spaces.describe`, a space's summary, at every depth.
     */
    'parts:set': 'Ask the host to add a space at any depth, add, rename, move or remove a part of an epic, edit the sections a space groups its sub-spaces in, or change a space’s summary. The host decides, and every module is told.',
    /**
     * Say what this module's things are doing NOW: working, needing the person, finished. A write into
     * the host's marks, read back by nobody else as data; the host draws it. See `activity.set` and
     * `activity.ts`. 1.5.0.
     */
    'activity:report': 'Say which of the things you run are working, need your attention or have finished, so the host can mark them.',
    /**
     * 2.20.0. Read the host's record of traffic: the calls Kehikot and every module made and received
     * on this computer, and the connections open on their processes. Addresses and reasons, never what
     * a call carried. See `traffic.read` and `traffic.ts`. For a module that shows traffic, and no other.
     */
    'traffic:read': 'Read the record of the calls Kehikot and its modules make and receive on this computer — when, what kind, to where and why — never what they carried.',
    /**
     * 2.20.0. Add this module's own calls to the host's record, each with its reason. Writes into the
     * host's memory only; read back by a module holding `traffic:read`. See `traffic.note`.
     */
    'traffic:report': 'Note the calls this module makes, each with its reason, in Kehikot’s record of traffic on this computer.',
    /**
     * 2.21.0. Read an epic's parts and what the modules hold for each (`parts.get`): the list every
     * framed page is handed in `context.parts`, asked for by name — what a module's SERVER reads, having
     * no frame to be handed it.
     */
    'parts:read': "Read an epic's parts and what the modules hold for each — the documents and references of every part.",
    /**
     * 2.21.0. Read why closed references closed (`dispositions.get`): the marks every framed page is
     * handed in `context.dispositions`, asked for by name, as a module's server must.
     */
    'dispositions:read': "Read why closed references closed — done, won't do, duplicate or superseded — as every module is shown it.",
    /**
     * 2.41.0. Send and read messages between the agent sessions a module runs, kept by the host per
     * project (`messages.send`, `messages.read`, `agent-messages.ts`). A module that runs agent sessions
     * asks it from its SERVER, for a session its token names; the host stamps the sender. A message is
     * text to read, never an instruction. See docs/agent-messages.md.
     */
    'agents:message': 'Send messages between the agent sessions you run, and read the ones sent to them. The host keeps them, and you can read them all.',
    /**
     * 2.50.0. Send the PERSON's messages to agent sessions, marked by the host as theirs
     * (`messages.say`, `from.person`): only from this module's page, only on a press of theirs there,
     * and only once the person turned the module's `PERSON_MESSAGES_SETTING` on in the host. A receiver
     * takes such a message as its person's instruction. Never asked by a module's server or an agent.
     */
    'messages:as-person': 'Send what you type or press in this module to agent sessions as your own instruction — only on your press, and only once you allow it in its settings.',
    /**
     * 2.79.0. Show the person's Inbox — the host's one record of what modules need, are doing and have
     * said — and act on it for them: mark seen, dismiss, forget, answer a question, go to an item, stop
     * showing a module (`inbox.*`, `inbox.ts`). Only from this module's PAGE, every act but `seen` only
     * on the person's press there; never asked by a module's server or an agent.
     */
    /**
     * 2.81.0. Tell an agent session something it did not ask about, found by the session's own id
     * (`messages.notifySession`): for a module that watches this computer's processes and sees what a
     * session started. Only modules that observe sessions declare it; the module asks for
     * `agents:message` too, and the person's mute of its messages holds.
     */
    'sessions:observe': 'Tell an agent session about work it started on this computer, found by its own session id.',
    /**
     * 2.81.0. Ask which modules provide a service here, with each one's descriptor (`services.find`,
     * `services.ts`): how a consumer finds a service without naming the module that provides it.
     */
    'services:read': 'See which modules here provide a service to other modules, and how to use it.',
    /**
     * 2.85.0. Ask which place — epic, parts, kehikko — an agent session is filed under in a project, by
     * the session's own id (`sessions.placeOf`, `services.ts`): for a module whose work is started from a
     * session and belongs where that session does. Only from a module's server.
     */
    'sessions:place': 'See which epic, parts and kehikko an agent session is working on, by its session id.',
    /**
     * 2.116.0. Call another module's service through the host (`services.call`, `service-calls.ts`): only the
     * operations the protocol opens to modules, and the host asks the person first wherever one starts work.
     */
    'services:call': 'Ask Kehikot to have another module do something it offers, such as starting an agent’s conversation. When you press for it here, Kehikot shows you what it would start, every time.',
    /** 2.110.0: a work queue lets an app restart the host asked it to hold go (`restart.release`). */
    'app:restart': 'Let Kehikot restart, when a restart it asked to have held behind other work may go.',
    'inbox:person': 'Show your Inbox — what modules need, are doing and have said — and, on your press, mark it seen, dismiss, forget, answer, write to a session or go to it.',
    /**
     * 2.90.0. Asks the host to open THIS module's settings (the ones it declared, `declares.settings`),
     * at one setting when it names one (`settings.open`): only on the person's press in the module's
     * page. Reads and changes no value; the person changes it in the host's form.
     */
    'settings:open': "Open this module's settings when you press to, at the setting it names. Nothing is changed until you change it.",
    /**
     * 2.124.0. Add rows to a step's record, the one timeline the host keeps per step (`record.add`,
     * `step-record.ts`): what was said and done in its conversation, what changed, notes, links. Reading the
     * record is `steps:read`'s.
     */
    'steps:record': "Add to a step's record — what was said and done in its conversation, what changed, notes and links — which everyone working on the step reads.",
    /**
     * 2.127.0. Read which worktrees Kehikot made for the spaces of a project (`checkouts.list`, `checkouts.ts`):
     * each one's space, folder, branch, and what the tracker says of its change. For the module that keeps
     * worktrees (`checkouts.keeper`), so it removes only what Kehikot made. Reads; never removes.
     */
    'checkouts:read': "See which worktrees Kehikot made for your project's spaces — their folders, branches and whether their changes are merged — so only those are ever cleaned up.",
    /**
     * 2.132.0. Read the project's tree of spaces at any depth, the links between them with whose each is, and the state
     * each space is in (`spaces.tree`, `spaces.links`, `spaces.states`, `space-map.ts`). Reads; changes nothing.
     * 2.161.0: and the runs spaces started, at work and waiting, with the limits (`spaces.runs`, `space-runs.ts`).
     */
    'spaces:read': "Read your project's spaces at every depth, the links between them and whose each is, the state each space is in, and the runs spaces started, at work and waiting.",
    /**
     * 2.132.0. Edit the links between spaces (`spaces.link`): from the module's page on the person's press, as theirs;
     * from its server for an agent's conversation that asks, signed as that agent's, held to the host's rules and pace,
     * and never removing a link the person made. And the person's switch of whether a parent space runs its sub-spaces
     * (`spaces.parent`), on their press only. 2.161.0: and the person's cancel of a waiting start (`spaces.unqueue`), on
     * their press only.
     */
    'spaces:links': 'Add, remove, keep or stack links between your spaces when you press to, or for an agent’s conversation that asks (marked as the agent’s, for you to keep or take back); and, when you press to, switch whether a parent space runs its sub-spaces or cancel a start waiting for a limit.',
    /**
     * 2.205.0. Show a web page drawn by the app itself in part of the module's own frame, and drive it over the
     * DevTools protocol (`view.native.open`, `.place`, `.close`; `native-view.ts`). From a page only.
     */
    'view:native': 'Show a web page drawn by the app itself in its container, and drive that page.',
    'objectives:person': 'Show checklist maintenance in this space and, on your press, start, pause, resume or stop it.',
};
export const CAPABILITY_NAMES = /*#__PURE__*/ Object.keys(CAPABILITIES);
/**
 * Every method, and the capability it belongs to. A plain object: never index it with a string out
 * of a frame (`constructor` answers with something inherited). Use `own()` from `./ids.js`, or a
 * `Map`.
 *
 * A new method goes at the END, and into `ANSWERS_MORE_METHODS` (`answers.ts`): a module before 2.118.0
 * refuses a greeting with a 65th name, and a host that takes this package without `splitAnswers` cuts at 64.
 */
export const METHODS = {
    'epics.list': 'epics:read',
    'epic.get': 'epics:read',
    'steps.list': 'steps:read',
    'live.get': 'live:read',
    'stage.report': 'stage:report',
    'events.emit': 'events:emit',
    'view.goto': 'view:navigate',
    'view.fold': 'view:fold',
    /** This container shown large over the canvas, or put back (2.58.0). */
    'view.expand': 'view:expand',
    /**
     * A page the module made, shown in a window of its own outside the canvas (2.117.0). Under `view:expand`: what
     * this container shows, shown elsewhere on the person's press. A capability of its own would keep every
     * older host from framing a module that declares it (`fitOf`), over something such a module can do without.
     */
    'page.window': 'view:expand',
    'selection.set': 'selection:set',
    'passage.set': 'passage:set',
    'location.set': 'location:set',
    'address.open': 'address:open',
    'filters.set': 'filters:set',
    'showing.set': 'showing:set',
    'projects.pick': 'projects:pick',
    'state.set': 'state:keep',
    'disposition.set': 'disposition:set',
    'tracker.get': 'trackers:read',
    'tracker.refresh': 'trackers:refresh',
    /** The boards and their columns: part of the same reading, so under the same capability. (2.6.0) */
    'tracker.columns': 'trackers:read',
    'tracker.image': 'trackers:read',
    'content.changed': 'content:report',
    'parts.set': 'parts:set',
    'activity.set': 'activity:report',
    /** The record of traffic, from `since` (2.20.0). */
    'traffic.read': 'traffic:read',
    /** A module's own calls, noted with their reasons (2.20.0). */
    'traffic.note': 'traffic:report',
    /** An epic's parts with what the modules hold, as `context.parts` carries them (2.21.0). */
    'parts.get': 'parts:read',
    /** The open project's dispositions, as `context.dispositions` carries them (2.21.0). */
    'dispositions.get': 'dispositions:read',
    /** One agent session's message to others in its project (2.41.0). */
    'messages.send': 'agents:message',
    /** The messages one agent session may read, and its unread ones (2.41.0). */
    'messages.read': 'agents:message',
    /** The messages addressed to the asking module, and the ones sent through it, from its page (2.50.0). */
    'messages.mine': 'agents:message',
    /** A module's own message from its page; `once` for an introduction (2.50.0). */
    'messages.post': 'agents:message',
    /** A module's own notice to the one session whose place token asked it for something, from its server (2.54.0). */
    'messages.notify': 'agents:message',
    /** A module's own news to every agent session at a place (an epic, its parts, a kehikko), from its server (2.75.0). */
    'messages.tell': 'agents:message',
    /** The person's own message, from a module's page on their press (2.50.0). */
    'messages.say': 'messages:as-person',
    /**
     * The projects in which the asking module keeps its own folder (2.76.0). Under `agents:message`
     * since 2.77.0: it exists so that messages reach a module's asleep sessions after a restart, and a
     * module that runs agent sessions already declares it, so an older host is not asked for a
     * capability it does not know.
     */
    'projects.mine': 'agents:message',
    /** A module's own notice to one agent session found by its own id, from its server (2.81.0). */
    'messages.notifySession': 'sessions:observe',
    /** Who provides a service here, with each one's descriptor (2.81.0). */
    'services.find': 'services:read',
    /** Another module's service, called through the host (2.116.0). */
    'services.call': 'services:call',
    /** Which place a session is filed under, by its own id (2.85.0). */
    'sessions.placeOf': 'sessions:place',
    /**
     * What became of a task an agent module accepted (`agent.tasks`, 2.99.0): its sessions' states, for
     * the Inbox, which is what `activity:report` is for, and every agent module declares it.
     */
    'tasks.report': 'activity:report',
    /** A restart the host asked a work queue to hold may go, or was cancelled in the queue (2.110.0). */
    'restart.release': 'app:restart',
    /** The person's Inbox, read by a module's page (2.79.0). */
    'inbox.read': 'inbox:person',
    /** Earlier: the Inbox's log, a page of it (2.79.0). */
    'inbox.log': 'inbox:person',
    /** Seen, dismiss, forget, seen-all: the person's acts on Inbox items, from a page (2.79.0). */
    'inbox.act': 'inbox:person',
    /** The person's answer to an item's question, from a page on their press (2.79.0). */
    'inbox.answer': 'inbox:person',
    /** Go to where an item happened, from a page on the person's press (2.79.0). */
    'inbox.open': 'inbox:person',
    /** The person's "Use inbox" for one module, from a page on their press (2.79.0). */
    'inbox.use': 'inbox:person',
    /** What a page needs to offer adopting a tracker item no epic names (2.88.0). A read. */
    'inbox.adoption': 'inbox:person',
    /** Add such an item's ref to an epic, from a page on the person's press (2.88.0). */
    'inbox.adopt': 'inbox:person',
    /** Open the host's adoption dialog with the person's agent, on their press (2.88.0). */
    'inbox.adoptWith': 'inbox:person',
    /** Tell nothing more about such an item's ref, on the person's press (2.88.0). */
    'inbox.untrack': 'inbox:person',
    /** Take back the last adopt or untrack of an item, on the person's press (2.88.0). */
    'inbox.undo': 'inbox:person',
    /** The project's notice board, read by a module's page (2.114.0). */
    'inbox.notices': 'inbox:person',
    /** Keep, decline or end a notice, from a page on the person's press (2.114.0). */
    'inbox.noticeAct': 'inbox:person',
    /** A notice the person writes, from a page on their press (2.114.0). */
    'inbox.noticeWrite': 'inbox:person',
    /** The person's reply to a notice's author, from a page on their press (2.114.0). */
    'inbox.noticeReply': 'inbox:person',
    /** A module's notices on or off, from a page on the person's press (2.114.0). */
    'inbox.noticeUse': 'inbox:person',
    /**
     * A module's own notice on a project's board, ended, and the board for one of its sessions, from its
     * server (2.114.0). Under `agents:message`, which every module that has anything to tell agent
     * sessions declares already, so an older host is asked for no capability it does not know.
     */
    'notices.post': 'agents:message',
    'notices.end': 'agents:message',
    'notices.read': 'agents:message',
    /** This module's settings, opened in the host at one setting, on the person's press (2.90.0). */
    'settings.open': 'settings:open',
    /** Whose turn each step of an epic is, worked out on every ask and never stored (2.119.0, `step-status.ts`). */
    'steps.status': 'steps:read',
    /** Add a row to a step's record, which the host keeps (2.124.0, `step-record.ts`). */
    'record.add': 'steps:record',
    /** A step's record, oldest first (2.124.0, `step-record.ts`). */
    'record.read': 'steps:read',
    /** The worktrees the host made for a project's spaces (2.127.0, `checkouts.ts`). */
    'checkouts.list': 'checkouts:read',
    /** The project's tree of spaces at every depth, and the finished ones (2.132.0, `space-map.ts`). */
    'spaces.tree': 'spaces:read',
    /** The links between spaces, with whose each is, and the plans' order between spaces (2.132.0). */
    'spaces.links': 'spaces:read',
    /** Every space's state, why, watches and parent mark (2.132.0). */
    'spaces.states': 'spaces:read',
    /** One edit of the links: the person's from a page on their press, an agent's from a server for its conversation (2.132.0). */
    'spaces.link': 'spaces:links',
    /** The person's switch of whether a parent space runs its sub-spaces, from a page on their press (2.132.0). */
    'spaces.parent': 'spaces:links',
    /** A new space at any depth, from a page on the person's press (2.144.0): the tree's edit, as `parts.set` one level down. */
    'spaces.create': 'parts:set',
    /** A space's sections and which one each child is in, from a page or a server: sections have no owner (2.158.0, `space-sections.ts`). */
    'spaces.sections': 'parts:set',
    /** A space's summary, from a page or a server: summaries have no owner (2.159.0, `space-summary.ts`). */
    'spaces.describe': 'parts:set',
    /** The runs spaces started, at work and waiting, and the limits (2.161.0, `space-runs.ts`): a read of the spaces, as `spaces.states`. */
    'spaces.runs': 'spaces:read',
    /** The person's cancel of one waiting start, from a page on their press (2.161.0): as `spaces.parent`, the person's say over the spaces' running. */
    'spaces.unqueue': 'spaces:links',
    /** Several of a module's sessions' reads in one question from its server, each as `messages.read` without `unread` (2.163.0). */
    'messages.peek': 'agents:message',
    /** Several refs filed in one space, moved from another where one files them, as one act with one Undo (2.172.0). */
    'inbox.adoptMany': 'inbox:person',
    /** Several refs no longer tracked, as one act with one Undo (2.172.0). */
    'inbox.untrackMany': 'inbox:person',
    /* 2.191.0: after the others, as `ANSWERS_MORE_METHODS` says. */
    'tracker.shots': 'trackers:read',
    'tracker.shotsOpen': 'trackers:read',
    'tracker.shot': 'trackers:read',
    /** When an agent module's sessions last made a tool call (2.192.0, `tool-reports.ts`): what they are doing, as their states are. */
    'sessions.tools': 'activity:report',
    'messages.withdraw': 'agents:message',
    /* 2.205.0: a native view in the module's own frame (`native-view.ts`). From a page only. */
    'view.native.open': 'view:native',
    'view.native.place': 'view:native',
    'view.native.close': 'view:native',
    'inbox.say': 'inbox:person',
    'tracker.merges': 'trackers:refresh',
    'objective.status': 'objectives:person',
    'objective.control': 'objectives:person',
};
export const METHOD_NAMES = /*#__PURE__*/ Object.keys(METHODS);
/**
 * An epic slug, as it arrives from somebody else's program. Checked for shape and length, not
 * membership, so it refuses the same way whether or not the epic exists. A host's own "no such
 * epic" must not list the ones that do.
 */
const epic = /*#__PURE__*/ z.string().regex(EPIC_SLUG, 'an epic slug is lowercase letters, digits and dashes');
/**
 * The three stages a module may report: the three no tracker can see. Every other stage is read
 * from a tracker and is not a module's to write.
 */
export const REPORTED_STAGES = ['working', 'in-review', 'blocked'];
/** One CI run of one change, as the `tracker.shots` methods are asked about it: a check's own `url`. */
const trackerRun = { ref, run: /*#__PURE__*/ z.string().url().max(LIMITS.URL) };
/**
 * Which refs a tracker call is about: exactly one of these. `refs`: these, by spelling, up to `TRACKER_ASK`;
 * asking makes the host read a ref it has not seen before. `space` (2.137.0): every ref that space and every space
 * under it holds, at any depth — `[]` is Root, the whole project, including each listed source's recent issues and
 * changes. `epic` and `project: true` are the older spellings of `space: [epic]` and `space: []` (`trackerScopeOf`).
 * A host before 2.137.0 strips `space` and refuses the call as naming no scope; ask it with `epic` or `project`.
 */
const trackerScope = {
    refs: /*#__PURE__*/ z.array(ref).min(1).max(LIMITS.TRACKER_ASK).optional(),
    space: /*#__PURE__*/ spaceRefSchema.optional(),
    epic: /*#__PURE__*/ epic.optional(),
    project: /*#__PURE__*/ z.literal(true).optional(),
};
/** A part's name as somebody typed it: trimmed, not empty, at most `LIMITS.TITLE`. Refused, not clipped, when longer. */
const partName = /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.TITLE);
const partId = /*#__PURE__*/ z.string().regex(PART_ID, 'a part id is lowercase letters, digits and dashes');
/** Where a part goes: right after this part, or first with `null`. Absent means last. */
const after = /*#__PURE__*/ partId.nullable().optional();
const oneScope = (scope) => [scope.refs, scope.space, scope.epic, scope.project].filter((one) => one !== undefined).length === 1;
const ONE_SCOPE = 'name exactly one of refs, space, epic or project';
/**
 * 2.137.0. What a `tracker.get` or `tracker.refresh` is about, read once: these `refs`, or a space's whole subtree
 * (`space`; `[]` is Root, the whole project). `epic` is `space: [epic]` and `project: true` is `space: []`; `parts`
 * is not read, since a space always includes everything under it. Pure.
 */
export function trackerScopeOf(params) {
    if (params.refs !== undefined)
        return { refs: [...params.refs] };
    if (params.space !== undefined)
        return { space: [...params.space] };
    if (params.epic !== undefined)
        return { space: [params.epic] };
    return { space: [] };
}
export const methodParams = {
    'epics.list': /*#__PURE__*/ z.object({}),
    'epic.get': /*#__PURE__*/ z.object({ epic }),
    /** 2.138.0: the plans of a space at any depth (`space`, `[]` is Root); `epic` is the older spelling of `space: [epic]` (`stepsSpaceParams`). */
    'steps.list': stepsSpaceParams,
    /**
     * The old door to tracker state: the epic's refs in four bags. A host answers it as a view over
     * the same shared reading `tracker.get` serves. New code asks `tracker.get`.
     */
    'live.get': /*#__PURE__*/ z.object({ epic }),
    /**
     * Ask the host to show something; answered with `navigationResult`. The same triple
     * `kehikot.goto` carries. Unlike `gotoSchema`, an epic alone is allowed; a call that names none
     * of epic, step or ref is refused.
     */
    'view.goto': /*#__PURE__*/ z
        .object({
        epic: /*#__PURE__*/ epic.optional(),
        step: /*#__PURE__*/ stepNumber.optional(),
        /**
         * Bounded at `GOTO_REF` rather than `REF`, and REFUSED rather than clipped: a clipped ref is
         * a DIFFERENT ref.
         */
        ref: /*#__PURE__*/ gotoRef.optional(),
        /**
         * 1.4.0. Parts of the epic to pick out once there (`context.parts` ids). With an epic, so
         * that a host before 1.4.0, which strips what it does not know, still goes to the epic.
         */
        parts: /*#__PURE__*/ placeParts.optional(),
        /** 1.4.0. The kehikko to be on first: its `key`. With an epic, for the same reason. */
        kehikko: /*#__PURE__*/ placeKehikko.optional(),
        /**
         * 2.28.0. The project to stand in first: its id (`context.projectId`) or, without one, its
         * absolute folder (`context.projectPath`) — `projectKey`'s key. The host switches to it as the
         * person's own switch does, then goes to the epic, kehikko and parts IN it; one it does not hold
         * is `declined`. With an epic: a project alone names no place in it. Say `project` in
         * `declares.navigates`; a host before 2.28.0 strips it and would go to that epic where it is.
         */
        project: /*#__PURE__*/ gotoProject.optional(),
        /**
         * 2.28.0. One thing to be shown on the kehikko the move ends on (`showAskSchema`): relayed as
         * `context.show` to the containers there whose manifests say they show `subject`, after a
         * `moved`. Say `show` in `declares.navigates`.
         */
        show: /*#__PURE__*/ showAskSchema.optional(),
        /**
         * 2.89.0. The space to stand in, as a path of ids (`spaces.ts`), with the `epic` it is in (its
         * first id), so a host before 2.89.0, which strips it, still goes to that epic. Deeper than
         * `parts` can say; send `parts` too (`epicPartsOf`) for such a host.
         */
        space: /*#__PURE__*/ placeSpace.optional(),
    })
        .refine(spaceGoesWithEpic, { message: SPACE_WITH_EPIC, path: ['space'] })
        .refine((g) => g.epic !== undefined || g.step !== undefined || g.ref !== undefined, {
        message: 'view.goto has to name an epic, a step or a ref; a call that names nothing asks for nothing',
    })
        .refine((g) => (g.parts === undefined && g.kehikko === undefined) || g.epic !== undefined, {
        message: 'view.goto: `parts` and `kehikko` go with the `epic` they are in',
    })
        .refine((g) => g.project === undefined || g.epic !== undefined, {
        message: 'view.goto: `project` goes with the `epic` to go to in it',
    }),
    /**
     * Ask the host to fold containers to their headers, unfold them, or both; answered with
     * `foldResult`. Each list names module ids on this kehikko (`context.containers`); a call naming
     * none, or one id in both, is refused. A container already as asked is left alone. Folding only.
     */
    'view.fold': /*#__PURE__*/ z
        .object({
        fold: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(MODULE_ID)).max(LIMITS.CONTAINERS).default([]),
        unfold: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(MODULE_ID)).max(LIMITS.CONTAINERS).default([]),
    })
        .refine((f) => f.fold.length + f.unfold.length > 0, {
        message: 'view.fold has to name a container to fold or to unfold; a call that names none asks for nothing',
    })
        .refine((f) => !f.fold.some((id) => f.unfold.includes(id)), {
        message: 'a container cannot be in both fold and unfold',
    }),
    /**
     * 2.58.0. Ask the host to show the asking module's own container large over the canvas
     * (`expand: true`, the default) or to put it back (`expand: false`); answered with `expandResult`.
     * Only the asker's own container, so there is no id. Expanding is honoured only on the person's
     * fresh press in the page; putting back, always. Nothing in the arrangement changes, and the page
     * keeps running: the host moves the frame, never reloads it.
     */
    'view.expand': /*#__PURE__*/ z.object({ expand: /*#__PURE__*/ z.boolean().default(true) }),
    /** 2.117.0. From a page only, on the person's press, and the host asks them every time: answered with `pageWindowResult`. See `page-window.ts`. */
    'page.window': pageWindowParams,
    /**
     * Say which references the person has picked out. Refs only, never their kinds: the host relays
     * this into the context every module receives, and a module that needs the kind asks `live.get`.
     * An empty list is a real call and clears the selection.
     */
    'selection.set': /*#__PURE__*/ z.object({
        refs: /*#__PURE__*/ z.array(ref).max(LIMITS.REFS),
    }),
    /**
     * Say where in a document the person is pointing; the host relays it into the context every
     * framed module receives. `passage` is required and nullable: `null` is a real call that clears
     * it. The shape is `passageSchema` from `wire.ts`, shared with the context.
     */
    'passage.set': /*#__PURE__*/ z.object({
        passage: /*#__PURE__*/ passageSchema.nullable(),
    }),
    /**
     * 2.13.0. Say where in a change's code the person is pointing; answered with `locationSetResult`. The
     * host relays it into `context.location` on this kehikko, stamped with who pointed and when.
     * `location` is required and nullable: `null` is a real call that clears it. `intent` says why:
     * `show` (absent means `show`) or `comment`. A host takes it only while `location.change` is in
     * `context.selection`: a module pointing into a change nobody picked calls `selection.set` first.
     */
    'location.set': /*#__PURE__*/ z.object({
        location: /*#__PURE__*/ codeLocationSchema.nullable(),
        intent: /*#__PURE__*/ z.enum(LOCATION_INTENTS).optional(),
    }),
    /**
     * 2.16.0. Hand a web address to the canvas; answered with `addressOpenResult`. `url` is held to
     * `addressRefusal` (https:, or http: to this machine; no credentials; at most `LIMITS.URL`), and
     * refused rather than repaired. `title` is what to call the page, when the sender knows. `intent`
     * is `show` (absent means `show`). The host stamps who asked and when into `context.address`, where
     * a module that shows pages (`REACTS_TO.address`) takes it. A tracker ref goes through
     * `selection.set`, not here.
     */
    'address.open': /*#__PURE__*/ z.object({
        url: webAddress,
        title: /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.TITLE).optional(),
        intent: /*#__PURE__*/ z.enum(ADDRESS_INTENTS).optional(),
        /** 2.166.0. Open it in this slot (`ADDRESS_SLOT`): its own pane, beside the sender's other slots. A host before 2.166.0 strips it. */
        slot: /*#__PURE__*/ addressSlot.optional(),
    }),
    /**
     * Ask the host to put this container's filters somewhere. A request: the host may refuse for any reason. A
     * whole choice replacing what is there, in the shape of `context.filters`; `{}` puts every group back to its
     * fallback. The host drops groups the module is not offering, and the result is what it settled on.
     */
    'filters.set': /*#__PURE__*/ z.object({
        filters: filterChoiceSchema,
    }),
    /**
     * Say what this container is showing; the host holds it against this module's container and
     * relays it in `context.containers`. Both lists are required every time, with no default: whole
     * replacement, never a merge. `{ refs: [], documents: [] }` is the real call for showing nothing.
     */
    'showing.set': /*#__PURE__*/ z.object({
        refs: /*#__PURE__*/ z.array(ref).max(LIMITS.REFS),
        documents: /*#__PURE__*/ z.array(passageSchema).max(LIMITS.SHOWING_DOCUMENTS),
    }),
    /**
     * Ask the person to choose one of their projects; answered with `projectPickResult`. Takes nothing: the call
     * is `{}` and the host composes the dialog. The answer waits on a person, so pass a deadline with `within`
     * (see `PERSON_ANSWERS_WITHIN_MS`) instead of the default `ANSWER_WITHIN_MS`.
     */
    'projects.pick': /*#__PURE__*/ z.object({}),
    /**
     * Keep a small amount of this module's own state: an OPAQUE string the host does not parse and
     * checks only for length. Per module, not per pane. It comes back in the greeting, before the
     * module's first render.
     */
    'state.set': /*#__PURE__*/ z.object({
        state: /*#__PURE__*/ z.string().max(LIMITS.MODULE_STATE),
        /**
         * 2.51.0. Which container the string is for: the `id` of the kehikko this page was last told it
         * is on (`context.kehikko.id`). A host that keeps state per container files it there when this
         * module is on that kehikko, and under the kehikko the person has open when it is absent. Sent
         * by the client from the context it last heard, so a write that was still waiting when the person
         * moved lands on the kehikko it was about. A host before 2.51.0 strips it and keeps one string
         * per module.
         */
        kehikko: /*#__PURE__*/ z.number().int().optional(),
        /**
         * 2.133.0. Which INSTANCE the string is for: the `context.instance.key` this page was last told. A host
         * that keeps state per instance files it there, and reads `kehikko` only when this is absent (a client
         * before 2.133.0), as the instance of the space that kehikko is shown for. `kehikko` is deprecated for
         * filing and still sent beside it for a host before 2.133.0, which strips this.
         */
        instance: /*#__PURE__*/ z.string().max(LIMITS.SPACE_DEPTH * (LIMITS.EPIC_SLUG + 1) + 64).regex(INSTANCE_KEY).optional(),
    }),
    'stage.report': /*#__PURE__*/ z.object({
        ref,
        stage: /*#__PURE__*/ z.enum(REPORTED_STAGES),
        /**
         * A line a person reads beside the report. REFUSED rather than clipped when it is too long:
         * what is stored is what was sent.
         */
        note: /*#__PURE__*/ z.string().max(LIMITS.MESSAGE).default(''),
    }),
    /**
     * Mark one reference, or take a mark back with `value: null`. `target` is the other ref for
     * `duplicate` and `superseded`, and refused for `done` and `wont-do`. `by` and `at` are not here:
     * who pressed and when are the host's own facts.
     */
    'disposition.set': /*#__PURE__*/ z
        .object({
        ref,
        value: /*#__PURE__*/ z.enum(DISPOSITIONS).nullable(),
        target: /*#__PURE__*/ ref.optional(),
        note: /*#__PURE__*/ z.string().max(LIMITS.SUMMARY).default(''),
    })
        .refine((p) => p.target === undefined || p.value === 'duplicate' || p.value === 'superseded', {
        message: 'only a duplicate or a superseded mark names another ref',
    }),
    /**
     * What the trackers last said, from the host's shared reading; answered at once with
     * `trackerReadingResult` (see `tracker.ts`), where a ref not read yet comes back in `missing`.
     * `detail: 'detail'` costs a call per ref at the tracker, so it is only accepted with `refs`.
     * `parts` (2.19.0) is no longer read (2.137.0): a scope is a space's whole subtree at any depth, so `epic`
     * already covers its parts and everything under them. Still accepted, so an older module's call parses.
     */
    'tracker.get': /*#__PURE__*/ z
        .object({ ...trackerScope, detail: /*#__PURE__*/ z.enum(TRACKER_DETAILS).default('summary'), parts: /*#__PURE__*/ z.boolean().optional() })
        .refine(oneScope, { message: ONE_SCOPE })
        .refine((p) => p.detail === 'summary' || p.refs !== undefined, {
        message: 'detail is read a ref at a time, so ask for it by refs',
    }),
    /**
     * Read the trackers again, for these refs or this space's subtree (Root: the whole project), and answer when the read lands.
     * Every module on the canvas is told through `context.tracker`. See `trackerRefreshResult`. A host joins a
     * refresh to one already running rather than starting a second.
     */
    'tracker.refresh': /*#__PURE__*/ z.object(trackerScope).refine(oneScope, { message: ONE_SCOPE }),
    'tracker.merges': trackerMergesParams,
    'objective.status': /*#__PURE__*/ z.object({}).strict(),
    'objective.control': objectiveControlParams,
    /**
     * The boards of the open project's sources and their columns, from the host's reading; answered at
     * once with `trackerColumnsResult`. Where each item stands is on its row (`column`). (2.6.0)
     */
    'tracker.columns': /*#__PURE__*/ z.object({}),
    /**
     * One image from an item's description or a comment, fetched by the host with the person's own
     * sign-in (2.101.0): `ref` is the item whose text holds it, `url` the image's `https:` address as
     * written there. Only an address on that item's tracker or its known upload hosts is fetched, only
     * image types in `TRACKER_IMAGE_TYPES`, at most `LIMITS.TRACKER_IMAGE_BYTES`; anything else is
     * `declined` with a reason (`trackerImageResult`). A page never loads an image address itself.
     */
    'tracker.image': /*#__PURE__*/ z.object({ ref, url: /*#__PURE__*/ z.string().url().max(LIMITS.URL) }),
    /**
     * The archives one CI run of a change kept, each with its size (2.191.0; `trackerShotsResult`). `run` is the `url` of
     * one of that change's own `checks`; any other is `declined` as `host`. One read of the tracker, on the person's
     * press: nothing lists them before.
     */
    'tracker.shots': /*#__PURE__*/ z.object(trackerRun),
    /**
     * Download one archive and say which pictures are in it (2.191.0; `trackerShotsOpenResult`), on a press of its own.
     * `most` is the size the person was shown: the host counts the bytes as they arrive and stops past it. One the host
     * already holds is not downloaded again. It may take a while: pass `within: TRACKER_SHOTS_WITHIN_MS`.
     */
    'tracker.shotsOpen': /*#__PURE__*/ z.object({ ...trackerRun, archive: trackerArchiveId, most: /*#__PURE__*/ z.number().int().min(1).max(LIMITS.TRACKER_SHOTS_BYTES) }),
    /**
     * One picture of an archive that was opened, by its number (2.191.0), answered as `tracker.image` is. It downloads
     * nothing: an archive the host no longer holds is `declined` as `unreadable`, and the module opens it again.
     */
    'tracker.shot': /*#__PURE__*/ z.object({ ...trackerRun, archive: trackerArchiveId, n: /*#__PURE__*/ z.number().int().min(0).max(LIMITS.TRACKER_SHOTS - 1) }),
    /**
     * This module's own material changed, for this epic or, with no epic, for no one epic in particular. The host
     * tells every container in the project through `context.content`, the caller's included. Whose material and
     * `at` are the host's facts, not params. Report AFTER the write has landed.
     */
    'content.changed': /*#__PURE__*/ z
        .object({
        epic: /*#__PURE__*/ epic.optional(),
        /**
         * 2.179.0. `facts` (`NEWS_FACTS`): not this module's material but the place or facts of one of its agent sessions
         * moved, the session `token` names; the host reads that session's place and facts again once, instead of asking
         * every session on a clock. A host before 2.179.0 drops both and records an ordinary change.
         */
        topic: /*#__PURE__*/ z.literal('facts').optional(),
        token: /*#__PURE__*/ z.string().regex(/^[A-Za-z0-9_-]{22,64}$/).optional(),
    })
        .refine((said) => (said.topic === 'facts') === (said.token !== undefined), { message: 'topic facts goes with the session token, and a token only with it', path: ['token'] }),
    /**
     * Ask the host to make ONE edit to an epic's list of parts; answered with `partsSetResult`, which carries the
     * list as it then stands. Exactly one of `add`, `rename`, `move`, `remove`. `epic` is required: the edit is
     * written down, so it names what it is for. The HOST makes a new part's id (`partIdFor`), and no edit changes one.
     */
    'parts.set': /*#__PURE__*/ z
        .object({
        epic,
        /** A new part, called `name`, placed by `after`. The answer's `id` is the id the host gave it. */
        add: /*#__PURE__*/ z.object({ name: partName, after }).optional(),
        /** Another name for the part `id`. Its id, its place and everything filed under it stay. */
        rename: /*#__PURE__*/ z.object({ id: partId, name: partName }).optional(),
        /** The part `id`, placed by `after`. */
        move: /*#__PURE__*/ z.object({ id: partId, after }).optional(),
        /** The part `id` leaves the list. What modules filed under it is theirs and is not touched. */
        remove: /*#__PURE__*/ z.object({ id: partId }).optional(),
    })
        .refine((p) => [p.add, p.rename, p.move, p.remove].filter((one) => one !== undefined).length === 1, {
        message: 'parts.set makes one edit: name exactly one of add, rename, move or remove',
    })
        .refine((p) => p.move === undefined || p.move.after !== p.move.id, {
        message: 'a part cannot be moved to after itself',
    }),
    /**
     * 1.5.0. This module's COMPLETE list of activity items right now; answered with `activitySetResult`. Replaces,
     * never merges: an item absent from the list is gone, and `[]` is a real call that says nothing is going on.
     * Duplicate ids are refused. See `activity.ts`.
     */
    'activity.set': /*#__PURE__*/ z.object({ items: activityItemsSchema }),
    'events.emit': /*#__PURE__*/ z.object({
        extension: /*#__PURE__*/ z.string().min(1).max(LIMITS.EXTENSION),
        /**
         * Unknown here, and checked against the named extension's own schema by whoever routes it; see
         * `./extensions.js`. So this method can carry an extension this version of the package has
         * never heard of.
         */
        payload: /*#__PURE__*/ z.unknown(),
    }),
    /**
     * 2.20.0. The rows of the host's record of traffic after `since` (a `seq`; 0 for all it keeps),
     * oldest first, at most `limit`. `sample: true` also asks the host to look at its processes'
     * connections, which it does only while such reads keep coming (`processes` in the answer).
     */
    'traffic.read': /*#__PURE__*/ z.object({
        since: /*#__PURE__*/ z.number().int().min(0).default(0),
        limit: /*#__PURE__*/ z.number().int().min(1).max(LIMITS.TRAFFIC_KEPT).default(1000),
        sample: /*#__PURE__*/ z.boolean().default(false),
    }),
    /**
     * 2.20.0. Calls this module made, each with its reason, added to the host's record as its own
     * (`reported: 'module'`). Sanitize first (`trafficTarget`); the host sanitizes again.
     */
    'traffic.note': /*#__PURE__*/ z.object({ calls: /*#__PURE__*/ z.array(trafficNoteSchema).min(1).max(LIMITS.TRAFFIC_NOTE) }),
    /**
     * 2.21.0. An epic's parts, each with what every module holds for it; answered with `partsGetResult`.
     * The same list `context.parts` carries, with `picked` false throughout: picking is a person's,
     * on one screen, and a server asking has none (a conversation's place says its picks).
     */
    'parts.get': /*#__PURE__*/ z.object({ epic }),
    /** 2.21.0. Every disposition in the project; answered with `dispositionsGetResult`, as `context.dispositions`. */
    'dispositions.get': /*#__PURE__*/ z.object({}),
    /**
     * 2.41.0. A message from the session `token` names, answered with `messageSendResult`. Asked by a
     * module's SERVER (`SERVER_METHODS`); the project is the token's, never named. See `agent-messages.ts`.
     */
    'messages.send': messageSendParams,
    /** 2.41.0. What the session `token` names may read, answered with `messageReadResult`. */
    'messages.read': messageReadParams,
    /** 2.163.0. From a server: what each session `tokens` names may read, as `messages.read` without `unread`; answered with `messagePeekResult`. */
    'messages.peek': messagePeekParams,
    /** 2.50.0. From a page: the messages to the asking module and the ones sent through it; answered with `messageMineResult`. */
    'messages.mine': messageMineParams,
    /** 2.50.0. From a page: the module's own message (`once` for an introduction); answered with `messageSendResult`. */
    'messages.post': messagePostParams,
    /** 2.54.0. From a module's server: its notice to the session the `token` names; answered with `messageSendResult`. */
    'messages.notify': messageNotifyParams,
    /** 2.75.0. From a module's server: its news to every session at a place; answered with `messageSendResult`. */
    'messages.tell': messageTellParams,
    /**
     * 2.50.0. From a page only, on the person's press, under `messages:as-person`: the person's message;
     * answered with `messageSendResult`. See `messageSayParams` for every condition a host holds it to.
     */
    'messages.say': messageSayParams,
    /**
     * 2.76.0. The person's projects in which the ASKING module keeps its folder (`moduleDir`), answered
     * with `projectsMineResult`. Takes nothing: which module asks is who the host vouched for. Asked by a
     * module's server (`SERVER_METHODS`) or its page.
     */
    'projects.mine': /*#__PURE__*/ z.object({}),
    /** 2.81.0. From a module's server: a notice to one session by its own id; answered with `messageSendResult`. */
    'messages.notifySession': messageNotifySessionParams,
    /** 2.81.0. From a module's server or page: who provides a service here; answered with `servicesFindResult`. See `services.ts`. */
    'services.find': servicesFindParams,
    /** 2.116.0. From a page on the person's press, or a server for the conversation `token` names: answered with `servicesCallResult`. */
    'services.call': servicesCallParams,
    /** 2.85.0. From a module's server about one project: the place a session is filed under; answered with `sessionsPlaceOfResult`. */
    'sessions.placeOf': sessionsPlaceOfParams,
    /** 2.99.0. From an agent module's server: what became of a task its `agent.tasks` start accepted; answered with `tasksReportResult`. */
    'tasks.report': tasksReportParams,
    /** 2.192.0. From an agent module's server: when each session `token` names last made a tool call; answered with `sessionsToolsResult`. Send it with `toolReporter`. */
    'sessions.tools': sessionsToolsParams,
    /** 2.194.0. From a server: take back the module's own notices the session `token` names was not handed yet; answered with `messageWithdrawResult`. */
    'messages.withdraw': messageWithdrawParams,
    /** 2.110.0. From a work queue's server: the restart held under a token may go, or was cancelled; answered with `restartReleaseResult`. See `services.ts`. */
    'restart.release': restartReleaseParams,
    /** 2.79.0. From a page only: the person's Inbox; answered with `inboxReadResult`. See `inbox.ts`. */
    'inbox.read': inboxReadParams,
    /** 2.79.0. From a page only: a page of Earlier; answered with `inboxLogResult`. */
    'inbox.log': inboxLogParams,
    /** 2.79.0. From a page only, on the person's press but for `seen`: answered with `inboxActResult`. */
    'inbox.act': inboxActParams,
    /** 2.79.0. From a page only, on the person's press: answered with `inboxAnswerResult`. */
    'inbox.answer': inboxAnswerParams,
    'inbox.say': inboxSayParams,
    /** 2.79.0. From a page only, on the person's press (or a host's `next`): answered with `inboxOpenResult`. */
    'inbox.open': inboxOpenParams,
    /** 2.79.0. From a page only, on the person's press: answered with `inboxUseResult`. */
    'inbox.use': inboxUseParams,
    /** 2.88.0. From a page only; a read: answered with `inboxAdoptionResult`. */
    'inbox.adoption': inboxAdoptionParams,
    /** 2.88.0. From a page only, on the person's press: answered with `inboxAdoptResult`. */
    'inbox.adopt': inboxAdoptParams,
    /** 2.88.0. From a page only, on the person's press: answered with `inboxAdoptWithResult`. */
    'inbox.adoptWith': inboxAdoptWithParams,
    /** 2.88.0. From a page only, on the person's press: answered with `inboxUntrackResult`. */
    'inbox.untrack': inboxUntrackParams,
    /** 2.88.0. From a page only, on the person's press: answered with `inboxUndoResult`. */
    'inbox.undo': inboxUndoParams,
    /** 2.114.0. From a page only; a read: answered with `inboxNoticesResult`. */
    'inbox.notices': inboxNoticesParams,
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeActResult`. */
    'inbox.noticeAct': inboxNoticeActParams,
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeWriteResult`. */
    'inbox.noticeWrite': inboxNoticeWriteParams,
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeReplyResult`. */
    'inbox.noticeReply': inboxNoticeReplyParams,
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeUseResult`. */
    'inbox.noticeUse': inboxNoticeUseParams,
    /** 2.114.0. From a module's server, about one project: its own notice; answered with `noticePostResult`. */
    'notices.post': noticePostParams,
    /** 2.114.0. From a module's server, about one project: one of its own taken down; answered with `noticeEndResult`. */
    'notices.end': noticeEndParams,
    /** 2.114.0. From the server of the module that runs the session `token` names: its board; answered with `noticeBoardSchema`. */
    'notices.read': noticeReadParams,
    /**
     * 2.90.0. Ask the host to open the asking module's own settings, scrolled to the setting `key`
     * names (one of the keys it declared in `declares.settings`) and focused there; without `key`, at
     * the top. Only the asker's own settings, so there is no module id. Honoured only on the person's
     * fresh press in the page. Answered with `settingsOpenResult`.
     */
    'settings.open': /*#__PURE__*/ z.object({ key: /*#__PURE__*/ settingKeySchema.optional() }),
    /**
     * 2.119.0. From a page or a server (`SERVER_METHODS`, naming its project): whose turn each step of the epic is;
     * answered with `stepsStatusResult`. Worked out on every ask (`stepsStatusOf`); nothing of it is stored.
     * 2.138.0: the loose steps of a space's plans at any depth (`space`); `epic` is its older spelling (`stepsSpaceParams`).
     * Whose turn a started step has is its space's, in `spaces.states`.
     */
    'steps.status': stepsSpaceParams,
    /**
     * 2.124.0. From a page or a server (`SERVER_METHODS`, naming its project): add a row to a step's record. The
     * host stamps `id`, `at` and `by.module`; with `token`, `by.session` too, and only for the token's own step.
     * Answered with `recordAddResult`.
     */
    'record.add': recordAddParams,
    /** 2.124.0. From a page or a server (naming its project): a step's record, after `since`; answered with `recordReadResult`. */
    'record.read': recordReadParams,
    /** 2.127.0. From a server naming its project: the worktrees the host made for its spaces; answered with `checkoutsListResult`. */
    'checkouts.list': checkoutsListParams,
    /** 2.132.0. From a page or a server naming its project: the tree of spaces; answered with `spacesTreeResult`. */
    'spaces.tree': spacesTreeParams,
    /** 2.132.0. From a page or a server naming its project: the edges between spaces; answered with `spacesLinksResult`. */
    'spaces.links': spacesLinksParams,
    /** 2.132.0. From a page or a server naming its project: every space's state; answered with `spacesStatesResult`. */
    'spaces.states': spacesStatesParams,
    /**
     * 2.132.0. From a page on the person's fresh press (theirs, no `token`), or a server for the conversation its `token`
     * names (an agent's; the project is the token's): one edit of the links (`spaceLinkCallRefusal`); answered with `spacesLinkResult`.
     */
    'spaces.link': spacesLinkParams,
    /** 2.132.0. From a page only, on the person's fresh press: a parent space's running of its sub-spaces; answered with `spacesParentResult`. */
    'spaces.parent': spacesParentParams,
    /** 2.144.0. From a page, on the person's press: a new space in `space` (`[]`: Root), at any depth; answered with `spacesCreateResult`. */
    'spaces.create': spacesCreateParams,
    /** 2.158.0. From a page or a server: one edit of a space's sections (`[]`: Root) at any depth; answered with `spacesSectionsResult`. */
    'spaces.sections': spacesSectionsParams,
    /** 2.159.0. From a page or a server: a space's summary, at any depth; answered with `spacesDescribeResult`. */
    'spaces.describe': spacesDescribeParams,
    /** 2.161.0. From a page or a server naming its project: the runs spaces started in `space` and below (`[]` or absent: Root); answered with `spacesRunsResult`. */
    'spaces.runs': spacesRunsParams,
    /** 2.161.0. From a page only, on the person's fresh press (`spacePressRefusal`): cancel one waiting start; answered with `spacesUnqueueResult`. */
    'spaces.unqueue': spacesUnqueueParams,
    /** 2.172.0. From a page only, on the person's press: answered with `inboxAdoptManyResult`. */
    'inbox.adoptMany': inboxAdoptManyParams,
    /** 2.172.0. From a page only, on the person's press: answered with `inboxUntrackManyResult`. */
    'inbox.untrackMany': inboxUntrackManyParams,
    /** 2.205.0. From a page only: open a native view in the module's own frame; answered with `nativeOpenResult`. See `native-view.ts`. */
    'view.native.open': nativeOpenParams,
    /** 2.205.0. From a page only: move, resize, hide or show one; answered with `nativePlaceResult`. */
    'view.native.place': nativePlaceParams,
    /** 2.205.0. From a page only: close one; answered with `nativeCloseResult`. */
    'view.native.close': nativeCloseParams,
};
/* ------------------------------------------------------------------------ *
 * The answers that are outcomes rather than material
 * ------------------------------------------------------------------------ */
/**
 * What became of a `view.goto`; all three are `ok: true`. `moved`: the reader is now looking at it. `declined`:
 * the host will not, right now. `no-such-target`: no such epic, step or ref. `navigationResult.epic` is where
 * the reader ended up, null when the host did not move or moved within the open epic.
 */
export const NAVIGATION_OUTCOMES = ['moved', 'declined', 'no-such-target'];
export const navigationResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(NAVIGATION_OUTCOMES),
    epic: /*#__PURE__*/ z.string().regex(EPIC_SLUG).nullable().default(null),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * What became of a `view.fold`; all four are `ok: true`. `changed`: at least one container was folded or
 * unfolded. `unchanged`: every one was already as asked. `declined`: the host will not, right now.
 * `no-such-container`: an id is not on this kehikko, and nothing was changed.
 */
export const FOLD_OUTCOMES = ['changed', 'unchanged', 'declined', 'no-such-container'];
/**
 * `folded` and `unfolded` are what THIS call changed, and nothing it left alone: handed back the
 * other way round (`{ fold: unfolded, unfold: folded }`) they put the canvas as it was. A caller
 * that puts things back leaves out any container whose `folded` in `context.containers` has moved
 * since, because a person moved it.
 */
export const foldResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(FOLD_OUTCOMES),
    folded: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(MODULE_ID)).max(LIMITS.CONTAINERS).default([]),
    unfolded: /*#__PURE__*/ z.array(/*#__PURE__*/ z.string().regex(MODULE_ID)).max(LIMITS.CONTAINERS).default([]),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * 2.90.0. What became of a `settings.open`. `opened`: the host shows the module's settings now, at
 * the setting named when it has one. `declined`: the host will not, right now (no press of the
 * person's, no settings declared, a `key` the module did not declare, the module not ready) and
 * `why` says so in words a person reads.
 */
export const SETTINGS_OPEN_OUTCOMES = ['opened', 'declined'];
export const settingsOpenResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(SETTINGS_OPEN_OUTCOMES),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * 2.58.0. What became of a `view.expand`; all four are `ok: true`. `expanded`: the container is shown
 * large now. `shrunk`: it is back in its place. `unchanged`: it already was as asked. `declined`: the
 * host will not, right now (no press of the person's, a drag in hand, the container is not on the
 * open kehikko) and `why` says so.
 */
export const EXPAND_OUTCOMES = ['expanded', 'shrunk', 'unchanged', 'declined'];
export const expandResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(EXPAND_OUTCOMES),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * What became of a `parts.set`; all four are `ok: true`. `changed`: the list is different now. `unchanged`:
 * it already was as asked (the same name, the same place). `declined`: the host will not, and `why` says so
 * (no such epic, the list is full, not now). `no-such-part`: an `id` or an `after` names no part; nothing changed.
 */
export const PARTS_SET_OUTCOMES = ['changed', 'unchanged', 'declined', 'no-such-part'];
/**
 * `parts` is the epic's whole list after the call, in order, whatever the outcome (`[]` when the host
 * has no such epic to answer about). `id` is the part the call was about: for `add`, the id the host
 * made; null when nothing was. A refusal's sentence is `why`, for a person to read.
 */
export const partsSetResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(PARTS_SET_OUTCOMES),
    parts: /*#__PURE__*/ partListSchema.default([]),
    id: /*#__PURE__*/ z.string().regex(PART_ID).nullable().default(null),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * What became of an `activity.set`; both are `ok: true`. `taken`: the host holds the list as sent. `declined`:
 * it will not, right now (`why` says so). `taken` is how many items it holds.
 */
export const ACTIVITY_SET_OUTCOMES = ['taken', 'declined'];
export const activitySetResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(ACTIVITY_SET_OUTCOMES),
    taken: /*#__PURE__*/ z.number().int().min(0).max(LIMITS.ACTIVITY_ITEMS).default(0),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
    /**
     * 1.8.0. `true`: this host files each item under the project its `project` names, and holds a list that
     * carries `project` as the module's complete list across every project (an item absent from it is gone
     * wherever it was). A module may then report every project's things from one page. Absent: it does not,
     * and every item is filed under the project open now.
     */
    projects: /*#__PURE__*/ z.boolean().optional(),
    /**
     * 2.142.0. `true`: this host takes a place of Root (`space: []`, `placeIsRoot`) on an item. Absent: it does not
     * (a host before 2.142.0 refuses the whole list for one), and the protocol's client leaves such a space out.
     */
    roots: /*#__PURE__*/ z.boolean().optional(),
});
/**
 * 2.13.0. What became of a `location.set`; all three are `ok: true`. `taken`: `context.location` is it now
 * (or, for `null`, is cleared). `not-selected`: its change is not in `context.selection`, so the host did
 * not keep it — pick the change with `selection.set` and point again. `declined`: the host will not, right now.
 */
export const LOCATION_SET_OUTCOMES = ['taken', 'not-selected', 'declined'];
export const locationSetResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(LOCATION_SET_OUTCOMES),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * 2.16.0. What became of an `address.open`; all three are `ok: true`. `shown`: a module on this kehikko
 * that shows pages has it (`context.address` is it now). `offered`: none does, and the host put the
 * address in front of the person instead — to open it in their own browser, or to add a module that
 * shows pages — so the sender does nothing more. `declined`: the host will not, right now (`why`
 * says so); the sender may fall back to what it did before, on a person's press.
 */
export const ADDRESS_OPEN_OUTCOMES = ['shown', 'offered', 'declined'];
export const addressOpenResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(ADDRESS_OPEN_OUTCOMES),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * The least an `epics.list` can answer with. `slug` is required: it is the argument to every other
 * call. `title` and `project` are optional and bounded. Every other field passes through untouched.
 * There is no bound on how many epics come back.
 */
export const epicSpine = /*#__PURE__*/ z
    .object({
    slug: /*#__PURE__*/ z.string().regex(EPIC_SLUG),
    title: /*#__PURE__*/ z.string().max(LIMITS.TITLE).optional(),
    project: /*#__PURE__*/ z.string().max(LIMITS.PROJECT).nullable().optional(),
})
    .passthrough();
export const epicsListResult = /*#__PURE__*/ z.object({ epics: /*#__PURE__*/ z.array(epicSpine) }).passthrough();
/** 2.21.0. `parts.get`'s answer: the epic's parts in order, each with what the modules hold (`partsSchema`). */
export const partsGetResult = /*#__PURE__*/ z.object({ parts: partsSchema });
/** 2.21.0. `dispositions.get`'s answer: the project's marks, as `context.dispositions` carries them. */
export const dispositionsGetResult = /*#__PURE__*/ z.object({ dispositions: /*#__PURE__*/ z.array(dispositionSchema).max(LIMITS.DISPOSITIONS) });
/**
 * What became of a `projects.pick`; all three are `ok: true`. `picked`: `project` says which. `cancelled`: the
 * picker was closed without choosing. `declined`: the host would not ask, also its answer when it has no
 * projects. A module treats `cancelled` and `declined` alike; a host keeps its holdings out of `why`.
 */
export const PICK_OUTCOMES = ['picked', 'cancelled', 'declined'];
/**
 * One project, as a host hands it over: the same fields `context` uses for the open project.
 * `path` is absolute and resolved; `name` is what the host calls it and is never a path. `id` (2.1.0)
 * is its `PROJECT_ID`, as `context.projectId`; absent from an older host, and then the path is the key.
 */
export const pickedProject = /*#__PURE__*/ z.object({
    path: /*#__PURE__*/ z.string().min(1).max(LIMITS.PATH),
    name: /*#__PURE__*/ z.string().max(LIMITS.PROJECT).default(''),
    id: /*#__PURE__*/ z.string().regex(PROJECT_ID).optional(),
});
/**
 * 2.76.0. `projects.mine`'s answer: the person's projects, in the host's order, in which the asking
 * module keeps its own folder (`<project>/.kehikot/<module>/` exists). Never a project whose folder is
 * gone, never one the host only opened by itself (the unpicked home folder). Empty is a true answer:
 * the module keeps nothing in any project the person has.
 */
export const projectsMineResult = /*#__PURE__*/ z.object({
    projects: /*#__PURE__*/ z.array(pickedProject).max(LIMITS.PROJECTS_KNOWN).default([]),
});
export const projectPickResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(PICK_OUTCOMES),
    /**
     * Null unless `outcome` is `picked`, and a module should check the outcome
     * rather than the field. A host that filled this in beside `cancelled` would
     * be answering a question nobody was allowed to ask.
     */
    project: /*#__PURE__*/ pickedProject.nullable().default(null),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/**
 * The answers this package describes, by method. Partial: absence means UNSPECIFIED, not empty, so
 * never treat a missing schema as "expects nothing". A plain object: look up with
 * `resultSchemaFor`, never by indexing with a method name from a stranger's program.
 */
export const methodResults = {
    'epics.list': epicsListResult,
    'view.goto': navigationResult,
    'view.fold': foldResult,
    'view.expand': expandResult,
    'page.window': pageWindowResult,
    'projects.pick': projectPickResult,
    /**
     * The tracker reading is specified though it is a host's material, and the
     * exception is the reason it exists: two modules showing one ref have to read
     * the same fields to agree about it. See `tracker.ts`.
     */
    'tracker.get': trackerReadingResult,
    'tracker.refresh': trackerRefreshResult,
    'tracker.merges': trackerMergesResult,
    'objective.status': objectiveStatus,
    'objective.control': objectiveStatus,
    'tracker.columns': trackerColumnsResult,
    'tracker.image': trackerImageResult,
    'tracker.shots': trackerShotsResult,
    'tracker.shotsOpen': trackerShotsOpenResult,
    'tracker.shot': trackerImageResult,
    'parts.set': partsSetResult,
    'activity.set': activitySetResult,
    'location.set': locationSetResult,
    'address.open': addressOpenResult,
    'traffic.read': trafficReadResult,
    'traffic.note': trafficNoteResult,
    /** 2.21.0: the union of every module's plan (`plan.ts`). An older host's answer has no schema here. */
    'steps.list': stepsListResult,
    'parts.get': partsGetResult,
    'dispositions.get': dispositionsGetResult,
    'messages.send': messageSendResult,
    'messages.read': messageReadResult,
    'messages.peek': messagePeekResult,
    'messages.mine': messageMineResult,
    'messages.post': messageSendResult,
    'messages.notify': messageSendResult,
    'messages.tell': messageSendResult,
    'messages.say': messageSendResult,
    'projects.mine': projectsMineResult,
    'messages.notifySession': messageSendResult,
    'services.find': servicesFindResult,
    'services.call': servicesCallResult,
    'sessions.placeOf': sessionsPlaceOfResult,
    'tasks.report': tasksReportResult,
    'sessions.tools': sessionsToolsResult,
    'messages.withdraw': messageWithdrawResult,
    'restart.release': restartReleaseResult,
    'inbox.read': inboxReadResult,
    'inbox.log': inboxLogResult,
    'inbox.act': inboxActResult,
    'inbox.answer': inboxAnswerResult,
    'inbox.say': inboxSayResult,
    'inbox.open': inboxOpenResult,
    'inbox.use': inboxUseResult,
    'inbox.adoption': inboxAdoptionResult,
    'inbox.adopt': inboxAdoptResult,
    'inbox.adoptWith': inboxAdoptWithResult,
    'inbox.untrack': inboxUntrackResult,
    'inbox.undo': inboxUndoResult,
    'inbox.notices': inboxNoticesResult,
    'inbox.noticeAct': inboxNoticeActResult,
    'inbox.noticeWrite': inboxNoticeWriteResult,
    'inbox.noticeReply': inboxNoticeReplyResult,
    'inbox.noticeUse': inboxNoticeUseResult,
    'notices.post': noticePostResult,
    'notices.end': noticeEndResult,
    'notices.read': noticeBoardSchema,
    'settings.open': settingsOpenResult,
    /** 2.119.0: whose turn each step is (`step-status.ts`). */
    'steps.status': stepsStatusResult,
    /** 2.124.0: a step's record (`step-record.ts`). */
    'record.add': recordAddResult,
    'record.read': recordReadResult,
    /** 2.127.0: the worktrees the host made (`checkouts.ts`). */
    'checkouts.list': checkoutsListResult,
    /** 2.132.0: the spaces' map (`space-map.ts`). */
    'spaces.tree': spacesTreeResult,
    'spaces.links': spacesLinksResult,
    'spaces.states': spacesStatesResult,
    'spaces.link': spacesLinkResult,
    'spaces.parent': spacesParentResult,
    /** 2.144.0: a new space at any depth (`space-map.ts`). */
    'spaces.create': spacesCreateResult,
    /** 2.158.0: a space's sections (`space-sections.ts`). */
    'spaces.sections': spacesSectionsResult,
    /** 2.159.0: a space's summary (`space-summary.ts`). */
    'spaces.describe': spacesDescribeResult,
    /** 2.161.0: space runs, at work and waiting, and the person's cancel of a waiting one (`space-runs.ts`). */
    'spaces.runs': spacesRunsResult,
    'spaces.unqueue': spacesUnqueueResult,
    /** 2.172.0: batch Inbox acts, one act with one Undo (`inbox.ts`). */
    'inbox.adoptMany': inboxAdoptManyResult,
    'inbox.untrackMany': inboxUntrackManyResult,
    /** 2.205.0: native views (`native-view.ts`). */
    'view.native.open': nativeOpenResult,
    'view.native.place': nativePlaceResult,
    'view.native.close': nativeCloseResult,
};
/** The schema for one method's answer, or nothing — which means unspecified. */
export function resultSchemaFor(method) {
    return Object.hasOwn(methodResults, method) ? methodResults[method] : undefined;
}
