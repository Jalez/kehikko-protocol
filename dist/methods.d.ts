import { z } from './zod.js';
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
export declare const CAPABILITIES: {
    readonly 'epics:read': "Read which epics exist, and their titles, ledes and projects.";
    /**
     * Read an epic's steps (`steps.list`). From 2.21.0 the answer is the union of every module that
     * publishes a plan (`steps.json`), each step saying which module provides it, with the phases,
     * order and gates the plans say.
     */
    readonly 'steps:read': "Read an epic's steps: their titles, bodies, order and phases, what holds them, and the references they name.";
    readonly 'live:read': "Read what the last refresh found in the trackers for an epic.";
    readonly 'stage:report': "Say where work is — working, in review, or blocked — into the host's database.";
    readonly 'events:emit': "Send an extension payload: a notification, a report of its own calls.";
    /** Asks the host to MOVE; reads and writes nothing. See `view.goto`. */
    readonly 'view:navigate': "Ask the host to show a particular epic, step or reference. The host decides.";
    /**
     * Asks the host to FOLD or UNFOLD containers; moves, resizes, removes and reorders nothing. See
     * `view.fold`. The host decides, shows it happening and says who asked.
     */
    readonly 'view:fold': "Ask the host to fold containers to their headers or unfold them. The host decides, and you see it happen.";
    /**
     * 2.58.0. Asks the host to show THIS container large over the canvas for a while, and to put it
     * back (`view.expand`): only on the person's press in the module's page. Moves, resizes and saves
     * nothing in the arrangement; the page is not reloaded.
     */
    readonly 'view:expand': "Show this container large over the canvas when you press to, and put it back; or show a page it made in a separate window, when you press to and then say Open to Kehikot, every time. Nothing in your arrangement changes.";
    /**
     * Say which references the person has picked out. A SHARED write: the selection goes into the
     * context every framed module receives.
     */
    readonly 'selection:set': "Say which references the person has picked out. Every module on the canvas is told.";
    /**
     * Say where in a document the person is pointing. A SHARED write like `selection:set`: a passage
     * names a file on the host's machine, a place in it and a paragraph of what was there, put in
     * front of every other pane.
     */
    readonly 'passage:set': "Say where in a document the person is pointing, and quote it. Every module on the canvas is told.";
    /**
     * 2.13.0. Say where in a change's code the person is pointing — a file, a line or lines, a side of
     * the diff — and whether they want to look there or comment there. A SHARED write like
     * `passage:set`: it goes into `context.location` on this kehikko.
     */
    readonly 'location:set': "Say where in a change’s code the person is pointing — a file and a line — or ask for a comment there. Every module on the canvas is told.";
    /**
     * 2.16.0. Hand a web address to the canvas, for whichever module shows pages to open. A SHARED write
     * like `location:set`: it goes into `context.address` on this kehikko. Names an address and nothing
     * else — not the Browser, not whether one is there. With no such module the host asks the person.
     */
    readonly 'address:open': "Hand a web address (https:, or this machine) to the canvas to be opened by a module that shows pages. Every module on the canvas is told; with none, you are asked.";
    /**
     * Ask for its own container's filters to be moved. Reaches this container's own narrowing and
     * nothing else: not another container's, not the canvas.
     */
    readonly 'filters:set': "Move this container’s own filters, so it can show you something you asked to see.";
    /**
     * Say what this container is showing. A SHARED write: it goes into the `containers` list in the
     * context every framed module receives, attributed to this container. It moves nobody; a consumer
     * decides for itself what to do with it.
     */
    readonly 'showing:set': string;
    /**
     * Ask the person to choose one of their projects, and be told which. The module cannot enumerate,
     * name a project it was not given, filter the menu or open the picker unseen: it receives ONE
     * answer to ONE question, in a dialog the host drew.
     */
    readonly 'projects:pick': "Ask you to choose one of your projects, and be told where it is. The host draws the picker.";
    /** Keep a little state of its own, and get it back next time. To the host it is a string it never reads. */
    readonly 'state:keep': "Keep a small amount of its own state between sessions. The host does not read it.";
    /**
     * Say why a reference closed: done, won't do, a duplicate, superseded. A write into the project,
     * read back by every module in `context.dispositions`. A verdict a person reaches: a module sets
     * it on a press, not on its own judgment.
     */
    readonly 'disposition:set': "Mark why a closed reference closed — done, won't do, duplicate or superseded — for every module to read.";
    /**
     * Read what the trackers last said about the project's refs, from the reading the host keeps for
     * everybody. See `tracker.get` and `tracker.ts`. Replaces `live:read`; the module gets rows and
     * never a credential.
     */
    readonly 'trackers:read': "Read what GitHub and GitLab last said about the project’s issues, merge requests and pull requests.";
    /**
     * Ask the host to read the trackers again. Apart from `trackers:read` because it spends the
     * person's rate limit, on behalf of every module on the canvas.
     */
    readonly 'trackers:refresh': "Ask the host to read GitHub and GitLab again, for every module on the canvas.";
    /**
     * Say that the material this module keeps changed. See `content.changed` and `content.ts`. Writes
     * nothing, but moves every other container on the canvas to re-read.
     */
    readonly 'content:report': "Tell every module on the canvas that the material this one keeps has changed, so they read it again.";
    /**
     * Ask the host to edit the open project's list of an epic's parts: add one, rename one, move one,
     * remove one. See `parts.set`. A write into the epic, read back by every module in `context.parts`.
     * The host is the list's only writer and decides; a module offers the edit on a person's press.
     * 2.144.0: and `spaces.create`, a new space at any depth (Root's top level included): the same edit of the tree at
     * every depth, under the one capability. 2.158.0: and `spaces.sections`, a space's sections and which one each of its
     * children is in, at every depth. 2.159.0: and `spaces.describe`, a space's summary, at every depth.
     */
    readonly 'parts:set': "Ask the host to add a space at any depth, add, rename, move or remove a part of an epic, edit the sections a space groups its sub-spaces in, or change a space’s summary. The host decides, and every module is told.";
    /**
     * Say what this module's things are doing NOW: working, needing the person, finished. A write into
     * the host's marks, read back by nobody else as data; the host draws it. See `activity.set` and
     * `activity.ts`. 1.5.0.
     */
    readonly 'activity:report': "Say which of the things you run are working, need your attention or have finished, so the host can mark them.";
    /**
     * 2.20.0. Read the host's record of traffic: the calls Kehikot and every module made and received
     * on this computer, and the connections open on their processes. Addresses and reasons, never what
     * a call carried. See `traffic.read` and `traffic.ts`. For a module that shows traffic, and no other.
     */
    readonly 'traffic:read': "Read the record of the calls Kehikot and its modules make and receive on this computer — when, what kind, to where and why — never what they carried.";
    /**
     * 2.20.0. Add this module's own calls to the host's record, each with its reason. Writes into the
     * host's memory only; read back by a module holding `traffic:read`. See `traffic.note`.
     */
    readonly 'traffic:report': "Note the calls this module makes, each with its reason, in Kehikot’s record of traffic on this computer.";
    /**
     * 2.21.0. Read an epic's parts and what the modules hold for each (`parts.get`): the list every
     * framed page is handed in `context.parts`, asked for by name — what a module's SERVER reads, having
     * no frame to be handed it.
     */
    readonly 'parts:read': "Read an epic's parts and what the modules hold for each — the documents and references of every part.";
    /**
     * 2.21.0. Read why closed references closed (`dispositions.get`): the marks every framed page is
     * handed in `context.dispositions`, asked for by name, as a module's server must.
     */
    readonly 'dispositions:read': "Read why closed references closed — done, won't do, duplicate or superseded — as every module is shown it.";
    /**
     * 2.41.0. Send and read messages between the agent sessions a module runs, kept by the host per
     * project (`messages.send`, `messages.read`, `agent-messages.ts`). A module that runs agent sessions
     * asks it from its SERVER, for a session its token names; the host stamps the sender. A message is
     * text to read, never an instruction. See docs/agent-messages.md.
     */
    readonly 'agents:message': "Send messages between the agent sessions you run, and read the ones sent to them. The host keeps them, and you can read them all.";
    /**
     * 2.50.0. Send the PERSON's messages to agent sessions, marked by the host as theirs
     * (`messages.say`, `from.person`): only from this module's page, only on a press of theirs there,
     * and only once the person turned the module's `PERSON_MESSAGES_SETTING` on in the host. A receiver
     * takes such a message as its person's instruction. Never asked by a module's server or an agent.
     */
    readonly 'messages:as-person': "Send what you type or press in this module to agent sessions as your own instruction — only on your press, and only once you allow it in its settings.";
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
    readonly 'sessions:observe': "Tell an agent session about work it started on this computer, found by its own session id.";
    /**
     * 2.81.0. Ask which modules provide a service here, with each one's descriptor (`services.find`,
     * `services.ts`): how a consumer finds a service without naming the module that provides it.
     */
    readonly 'services:read': "See which modules here provide a service to other modules, and how to use it.";
    /**
     * 2.85.0. Ask which place — epic, parts, kehikko — an agent session is filed under in a project, by
     * the session's own id (`sessions.placeOf`, `services.ts`): for a module whose work is started from a
     * session and belongs where that session does. Only from a module's server.
     */
    readonly 'sessions:place': "See which epic, parts and kehikko an agent session is working on, by its session id.";
    /**
     * 2.116.0. Call another module's service through the host (`services.call`, `service-calls.ts`): only the
     * operations the protocol opens to modules, and the host asks the person first wherever one starts work.
     */
    readonly 'services:call': "Ask Kehikot to have another module do something it offers, such as starting an agent’s conversation. When you press for it here, Kehikot shows you what it would start, every time.";
    /** 2.110.0: a work queue lets an app restart the host asked it to hold go (`restart.release`). */
    readonly 'app:restart': "Let Kehikot restart, when a restart it asked to have held behind other work may go.";
    readonly 'inbox:person': "Show your Inbox — what modules need, are doing and have said — and, on your press, mark it seen, dismiss, forget, answer, write to a session or go to it.";
    /**
     * 2.90.0. Asks the host to open THIS module's settings (the ones it declared, `declares.settings`),
     * at one setting when it names one (`settings.open`): only on the person's press in the module's
     * page. Reads and changes no value; the person changes it in the host's form.
     */
    readonly 'settings:open': "Open this module's settings when you press to, at the setting it names. Nothing is changed until you change it.";
    /**
     * 2.124.0. Add rows to a step's record, the one timeline the host keeps per step (`record.add`,
     * `step-record.ts`): what was said and done in its conversation, what changed, notes, links. Reading the
     * record is `steps:read`'s.
     */
    readonly 'steps:record': "Add to a step's record — what was said and done in its conversation, what changed, notes and links — which everyone working on the step reads.";
    /**
     * 2.127.0. Read which worktrees Kehikot made for the spaces of a project (`checkouts.list`, `checkouts.ts`):
     * each one's space, folder, branch, and what the tracker says of its change. For the module that keeps
     * worktrees (`checkouts.keeper`), so it removes only what Kehikot made. Reads; never removes.
     */
    readonly 'checkouts:read': "See which worktrees Kehikot made for your project's spaces — their folders, branches and whether their changes are merged — so only those are ever cleaned up.";
    /**
     * 2.132.0. Read the project's tree of spaces at any depth, the links between them with whose each is, and the state
     * each space is in (`spaces.tree`, `spaces.links`, `spaces.states`, `space-map.ts`). Reads; changes nothing.
     * 2.161.0: and the runs spaces started, at work and waiting, with the limits (`spaces.runs`, `space-runs.ts`).
     */
    readonly 'spaces:read': "Read your project's spaces at every depth, the links between them and whose each is, the state each space is in, and the runs spaces started, at work and waiting.";
    /**
     * 2.132.0. Edit the links between spaces (`spaces.link`): from the module's page on the person's press, as theirs;
     * from its server for an agent's conversation that asks, signed as that agent's, held to the host's rules and pace,
     * and never removing a link the person made. And the person's switch of whether a parent space runs its sub-spaces
     * (`spaces.parent`), on their press only. 2.161.0: and the person's cancel of a waiting start (`spaces.unqueue`), on
     * their press only.
     */
    readonly 'spaces:links': "Add, remove, keep or stack links between your spaces when you press to, or for an agent’s conversation that asks (marked as the agent’s, for you to keep or take back); and, when you press to, switch whether a parent space runs its sub-spaces or cancel a start waiting for a limit.";
    /**
     * 2.205.0. Show a web page drawn by the app itself in part of the module's own frame, and drive it over the
     * DevTools protocol (`view.native.open`, `.place`, `.close`; `native-view.ts`). From a page only.
     */
    readonly 'view:native': "Show a web page drawn by the app itself in its container, and drive that page.";
    readonly 'objectives:person': "Show checklist maintenance in this space and, on your press, start, pause, resume or stop it.";
};
export type Capability = keyof typeof CAPABILITIES;
export declare const CAPABILITY_NAMES: Capability[];
/**
 * Every method, and the capability it belongs to. A plain object: never index it with a string out
 * of a frame (`constructor` answers with something inherited). Use `own()` from `./ids.js`, or a
 * `Map`.
 *
 * A new method goes at the END, and into `ANSWERS_MORE_METHODS` (`answers.ts`): a module before 2.118.0
 * refuses a greeting with a 65th name, and a host that takes this package without `splitAnswers` cuts at 64.
 */
export declare const METHODS: {
    readonly 'epics.list': "epics:read";
    readonly 'epic.get': "epics:read";
    readonly 'steps.list': "steps:read";
    readonly 'live.get': "live:read";
    readonly 'stage.report': "stage:report";
    readonly 'events.emit': "events:emit";
    readonly 'view.goto': "view:navigate";
    readonly 'view.fold': "view:fold";
    /** This container shown large over the canvas, or put back (2.58.0). */
    readonly 'view.expand': "view:expand";
    /**
     * A page the module made, shown in a window of its own outside the canvas (2.117.0). Under `view:expand`: what
     * this container shows, shown elsewhere on the person's press. A capability of its own would keep every
     * older host from framing a module that declares it (`fitOf`), over something such a module can do without.
     */
    readonly 'page.window': "view:expand";
    readonly 'selection.set': "selection:set";
    readonly 'passage.set': "passage:set";
    readonly 'location.set': "location:set";
    readonly 'address.open': "address:open";
    readonly 'filters.set': "filters:set";
    readonly 'showing.set': "showing:set";
    readonly 'projects.pick': "projects:pick";
    readonly 'state.set': "state:keep";
    readonly 'disposition.set': "disposition:set";
    readonly 'tracker.get': "trackers:read";
    readonly 'tracker.refresh': "trackers:refresh";
    /** The boards and their columns: part of the same reading, so under the same capability. (2.6.0) */
    readonly 'tracker.columns': "trackers:read";
    readonly 'tracker.image': "trackers:read";
    readonly 'content.changed': "content:report";
    readonly 'parts.set': "parts:set";
    readonly 'activity.set': "activity:report";
    /** The record of traffic, from `since` (2.20.0). */
    readonly 'traffic.read': "traffic:read";
    /** A module's own calls, noted with their reasons (2.20.0). */
    readonly 'traffic.note': "traffic:report";
    /** An epic's parts with what the modules hold, as `context.parts` carries them (2.21.0). */
    readonly 'parts.get': "parts:read";
    /** The open project's dispositions, as `context.dispositions` carries them (2.21.0). */
    readonly 'dispositions.get': "dispositions:read";
    /** One agent session's message to others in its project (2.41.0). */
    readonly 'messages.send': "agents:message";
    /** The messages one agent session may read, and its unread ones (2.41.0). */
    readonly 'messages.read': "agents:message";
    /** The messages addressed to the asking module, and the ones sent through it, from its page (2.50.0). */
    readonly 'messages.mine': "agents:message";
    /** A module's own message from its page; `once` for an introduction (2.50.0). */
    readonly 'messages.post': "agents:message";
    /** A module's own notice to the one session whose place token asked it for something, from its server (2.54.0). */
    readonly 'messages.notify': "agents:message";
    /** A module's own news to every agent session at a place (an epic, its parts, a kehikko), from its server (2.75.0). */
    readonly 'messages.tell': "agents:message";
    /** The person's own message, from a module's page on their press (2.50.0). */
    readonly 'messages.say': "messages:as-person";
    /**
     * The projects in which the asking module keeps its own folder (2.76.0). Under `agents:message`
     * since 2.77.0: it exists so that messages reach a module's asleep sessions after a restart, and a
     * module that runs agent sessions already declares it, so an older host is not asked for a
     * capability it does not know.
     */
    readonly 'projects.mine': "agents:message";
    /** A module's own notice to one agent session found by its own id, from its server (2.81.0). */
    readonly 'messages.notifySession': "sessions:observe";
    /** Who provides a service here, with each one's descriptor (2.81.0). */
    readonly 'services.find': "services:read";
    /** Another module's service, called through the host (2.116.0). */
    readonly 'services.call': "services:call";
    /** Which place a session is filed under, by its own id (2.85.0). */
    readonly 'sessions.placeOf': "sessions:place";
    /**
     * What became of a task an agent module accepted (`agent.tasks`, 2.99.0): its sessions' states, for
     * the Inbox, which is what `activity:report` is for, and every agent module declares it.
     */
    readonly 'tasks.report': "activity:report";
    /** A restart the host asked a work queue to hold may go, or was cancelled in the queue (2.110.0). */
    readonly 'restart.release': "app:restart";
    /** The person's Inbox, read by a module's page (2.79.0). */
    readonly 'inbox.read': "inbox:person";
    /** Earlier: the Inbox's log, a page of it (2.79.0). */
    readonly 'inbox.log': "inbox:person";
    /** Seen, dismiss, forget, seen-all: the person's acts on Inbox items, from a page (2.79.0). */
    readonly 'inbox.act': "inbox:person";
    /** The person's answer to an item's question, from a page on their press (2.79.0). */
    readonly 'inbox.answer': "inbox:person";
    /** Go to where an item happened, from a page on the person's press (2.79.0). */
    readonly 'inbox.open': "inbox:person";
    /** The person's "Use inbox" for one module, from a page on their press (2.79.0). */
    readonly 'inbox.use': "inbox:person";
    /** What a page needs to offer adopting a tracker item no epic names (2.88.0). A read. */
    readonly 'inbox.adoption': "inbox:person";
    /** Add such an item's ref to an epic, from a page on the person's press (2.88.0). */
    readonly 'inbox.adopt': "inbox:person";
    /** Open the host's adoption dialog with the person's agent, on their press (2.88.0). */
    readonly 'inbox.adoptWith': "inbox:person";
    /** Tell nothing more about such an item's ref, on the person's press (2.88.0). */
    readonly 'inbox.untrack': "inbox:person";
    /** Take back the last adopt or untrack of an item, on the person's press (2.88.0). */
    readonly 'inbox.undo': "inbox:person";
    /** The project's notice board, read by a module's page (2.114.0). */
    readonly 'inbox.notices': "inbox:person";
    /** Keep, decline or end a notice, from a page on the person's press (2.114.0). */
    readonly 'inbox.noticeAct': "inbox:person";
    /** A notice the person writes, from a page on their press (2.114.0). */
    readonly 'inbox.noticeWrite': "inbox:person";
    /** The person's reply to a notice's author, from a page on their press (2.114.0). */
    readonly 'inbox.noticeReply': "inbox:person";
    /** A module's notices on or off, from a page on the person's press (2.114.0). */
    readonly 'inbox.noticeUse': "inbox:person";
    /**
     * A module's own notice on a project's board, ended, and the board for one of its sessions, from its
     * server (2.114.0). Under `agents:message`, which every module that has anything to tell agent
     * sessions declares already, so an older host is asked for no capability it does not know.
     */
    readonly 'notices.post': "agents:message";
    readonly 'notices.end': "agents:message";
    readonly 'notices.read': "agents:message";
    /** This module's settings, opened in the host at one setting, on the person's press (2.90.0). */
    readonly 'settings.open': "settings:open";
    /** Whose turn each step of an epic is, worked out on every ask and never stored (2.119.0, `step-status.ts`). */
    readonly 'steps.status': "steps:read";
    /** Add a row to a step's record, which the host keeps (2.124.0, `step-record.ts`). */
    readonly 'record.add': "steps:record";
    /** A step's record, oldest first (2.124.0, `step-record.ts`). */
    readonly 'record.read': "steps:read";
    /** The worktrees the host made for a project's spaces (2.127.0, `checkouts.ts`). */
    readonly 'checkouts.list': "checkouts:read";
    /** The project's tree of spaces at every depth, and the finished ones (2.132.0, `space-map.ts`). */
    readonly 'spaces.tree': "spaces:read";
    /** The links between spaces, with whose each is, and the plans' order between spaces (2.132.0). */
    readonly 'spaces.links': "spaces:read";
    /** Every space's state, why, watches and parent mark (2.132.0). */
    readonly 'spaces.states': "spaces:read";
    /** One edit of the links: the person's from a page on their press, an agent's from a server for its conversation (2.132.0). */
    readonly 'spaces.link': "spaces:links";
    /** The person's switch of whether a parent space runs its sub-spaces, from a page on their press (2.132.0). */
    readonly 'spaces.parent': "spaces:links";
    /** A new space at any depth, from a page on the person's press (2.144.0): the tree's edit, as `parts.set` one level down. */
    readonly 'spaces.create': "parts:set";
    /** A space's sections and which one each child is in, from a page or a server: sections have no owner (2.158.0, `space-sections.ts`). */
    readonly 'spaces.sections': "parts:set";
    /** A space's summary, from a page or a server: summaries have no owner (2.159.0, `space-summary.ts`). */
    readonly 'spaces.describe': "parts:set";
    /** The runs spaces started, at work and waiting, and the limits (2.161.0, `space-runs.ts`): a read of the spaces, as `spaces.states`. */
    readonly 'spaces.runs': "spaces:read";
    /** The person's cancel of one waiting start, from a page on their press (2.161.0): as `spaces.parent`, the person's say over the spaces' running. */
    readonly 'spaces.unqueue': "spaces:links";
    /** Several of a module's sessions' reads in one question from its server, each as `messages.read` without `unread` (2.163.0). */
    readonly 'messages.peek': "agents:message";
    /** Several refs filed in one space, moved from another where one files them, as one act with one Undo (2.172.0). */
    readonly 'inbox.adoptMany': "inbox:person";
    /** Several refs no longer tracked, as one act with one Undo (2.172.0). */
    readonly 'inbox.untrackMany': "inbox:person";
    readonly 'tracker.shots': "trackers:read";
    readonly 'tracker.shotsOpen': "trackers:read";
    readonly 'tracker.shot': "trackers:read";
    /** When an agent module's sessions last made a tool call (2.192.0, `tool-reports.ts`): what they are doing, as their states are. */
    readonly 'sessions.tools': "activity:report";
    readonly 'messages.withdraw': "agents:message";
    readonly 'view.native.open': "view:native";
    readonly 'view.native.place': "view:native";
    readonly 'view.native.close': "view:native";
    readonly 'inbox.say': "inbox:person";
    readonly 'tracker.merges': "trackers:refresh";
    readonly 'objective.status': "objectives:person";
    readonly 'objective.control': "objectives:person";
};
export type Method = keyof typeof METHODS;
export declare const METHOD_NAMES: Method[];
/**
 * The three stages a module may report: the three no tracker can see. Every other stage is read
 * from a tracker and is not a module's to write.
 */
export declare const REPORTED_STAGES: readonly ["working", "in-review", "blocked"];
export type ReportedStage = (typeof REPORTED_STAGES)[number];
/**
 * 2.137.0. What a `tracker.get` or `tracker.refresh` is about, read once: these `refs`, or a space's whole subtree
 * (`space`; `[]` is Root, the whole project). `epic` is `space: [epic]` and `project: true` is `space: []`; `parts`
 * is not read, since a space always includes everything under it. Pure.
 */
export declare function trackerScopeOf(params: {
    refs?: readonly string[];
    space?: readonly string[];
    epic?: string;
    project?: true;
}): {
    refs: string[];
} | {
    space: string[];
};
export declare const methodParams: {
    readonly 'epics.list': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    readonly 'epic.get': z.ZodObject<{
        epic: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        epic: string;
    }, {
        epic: string;
    }>;
    /** 2.138.0: the plans of a space at any depth (`space`, `[]` is Root); `epic` is the older spelling of `space: [epic]` (`stepsSpaceParams`). */
    readonly 'steps.list': z.ZodEffects<z.ZodObject<{
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        epic: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }>;
    /**
     * The old door to tracker state: the epic's refs in four bags. A host answers it as a view over
     * the same shared reading `tracker.get` serves. New code asks `tracker.get`.
     */
    readonly 'live.get': z.ZodObject<{
        epic: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        epic: string;
    }, {
        epic: string;
    }>;
    /**
     * Ask the host to show something; answered with `navigationResult`. The same triple
     * `kehikot.goto` carries. Unlike `gotoSchema`, an epic alone is allowed; a call that names none
     * of epic, step or ref is refused.
     */
    readonly 'view.goto': z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
        epic: z.ZodOptional<z.ZodString>;
        step: z.ZodOptional<z.ZodNumber>;
        /**
         * Bounded at `GOTO_REF` rather than `REF`, and REFUSED rather than clipped: a clipped ref is
         * a DIFFERENT ref.
         */
        ref: z.ZodOptional<z.ZodString>;
        /**
         * 1.4.0. Parts of the epic to pick out once there (`context.parts` ids). With an epic, so
         * that a host before 1.4.0, which strips what it does not know, still goes to the epic.
         */
        parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        /** 1.4.0. The kehikko to be on first: its `key`. With an epic, for the same reason. */
        kehikko: z.ZodOptional<z.ZodString>;
        /**
         * 2.28.0. The project to stand in first: its id (`context.projectId`) or, without one, its
         * absolute folder (`context.projectPath`) — `projectKey`'s key. The host switches to it as the
         * person's own switch does, then goes to the epic, kehikko and parts IN it; one it does not hold
         * is `declined`. With an epic: a project alone names no place in it. Say `project` in
         * `declares.navigates`; a host before 2.28.0 strips it and would go to that epic where it is.
         */
        project: z.ZodOptional<z.ZodString>;
        /**
         * 2.28.0. One thing to be shown on the kehikko the move ends on (`showAskSchema`): relayed as
         * `context.show` to the containers there whose manifests say they show `subject`, after a
         * `moved`. Say `show` in `declares.navigates`.
         */
        show: z.ZodOptional<z.ZodObject<{
            subject: z.ZodString;
            id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            subject: string;
        }, {
            id: string;
            subject: string;
        }>>;
        /**
         * 2.89.0. The space to stand in, as a path of ids (`spaces.ts`), with the `epic` it is in (its
         * first id), so a host before 2.89.0, which strips it, still goes to that epic. Deeper than
         * `parts` can say; send `parts` too (`epicPartsOf`) for such a host.
         */
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: string[] | undefined;
        kehikko?: string | undefined;
        ref?: string | undefined;
        step?: number | undefined;
        project?: string | undefined;
        show?: {
            id: string;
            subject: string;
        } | undefined;
    }>;
    /**
     * Ask the host to fold containers to their headers, unfold them, or both; answered with
     * `foldResult`. Each list names module ids on this kehikko (`context.containers`); a call naming
     * none, or one id in both, is refused. A container already as asked is left alone. Folding only.
     */
    readonly 'view.fold': z.ZodEffects<z.ZodEffects<z.ZodObject<{
        fold: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        unfold: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        fold: string[];
        unfold: string[];
    }, {
        fold?: string[] | undefined;
        unfold?: string[] | undefined;
    }>, {
        fold: string[];
        unfold: string[];
    }, {
        fold?: string[] | undefined;
        unfold?: string[] | undefined;
    }>, {
        fold: string[];
        unfold: string[];
    }, {
        fold?: string[] | undefined;
        unfold?: string[] | undefined;
    }>;
    /**
     * 2.58.0. Ask the host to show the asking module's own container large over the canvas
     * (`expand: true`, the default) or to put it back (`expand: false`); answered with `expandResult`.
     * Only the asker's own container, so there is no id. Expanding is honoured only on the person's
     * fresh press in the page; putting back, always. Nothing in the arrangement changes, and the page
     * keeps running: the host moves the frame, never reloads it.
     */
    readonly 'view.expand': z.ZodObject<{
        expand: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        expand: boolean;
    }, {
        expand?: boolean | undefined;
    }>;
    /** 2.117.0. From a page only, on the person's press, and the host asks them every time: answered with `pageWindowResult`. See `page-window.ts`. */
    readonly 'page.window': z.ZodObject<{
        title: z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
        html: z.ZodEffects<z.ZodString, string, string>;
    }, "strip", z.ZodTypeAny, {
        title: string;
        html: string;
    }, {
        title: string;
        html: string;
    }>;
    /**
     * Say which references the person has picked out. Refs only, never their kinds: the host relays
     * this into the context every module receives, and a module that needs the kind asks `live.get`.
     * An empty list is a real call and clears the selection.
     */
    readonly 'selection.set': z.ZodObject<{
        refs: z.ZodArray<z.ZodString, "many">;
    }, "strip", z.ZodTypeAny, {
        refs: string[];
    }, {
        refs: string[];
    }>;
    /**
     * Say where in a document the person is pointing; the host relays it into the context every
     * framed module receives. `passage` is required and nullable: `null` is a real call that clears
     * it. The shape is `passageSchema` from `wire.ts`, shared with the context.
     */
    readonly 'passage.set': z.ZodObject<{
        passage: z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            path: z.ZodString;
            page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            quoted: z.ZodDefault<z.ZodString>;
            section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                title: z.ZodString;
                from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>>>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        passage: {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        } | null;
    }, {
        passage: {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        } | null;
    }>;
    /**
     * 2.13.0. Say where in a change's code the person is pointing; answered with `locationSetResult`. The
     * host relays it into `context.location` on this kehikko, stamped with who pointed and when.
     * `location` is required and nullable: `null` is a real call that clears it. `intent` says why:
     * `show` (absent means `show`) or `comment`. A host takes it only while `location.change` is in
     * `context.selection`: a module pointing into a change nobody picked calls `selection.set` first.
     */
    readonly 'location.set': z.ZodObject<{
        location: z.ZodNullable<z.ZodEffects<z.ZodObject<{
            change: z.ZodString;
            path: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
            line: z.ZodNumber;
            endLine: z.ZodOptional<z.ZodNumber>;
            side: z.ZodEnum<["new", "old"]>;
            commit: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            commit?: string | undefined;
            endLine?: number | undefined;
        }, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            commit?: string | undefined;
            endLine?: number | undefined;
        }>, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            commit?: string | undefined;
            endLine?: number | undefined;
        }, {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            commit?: string | undefined;
            endLine?: number | undefined;
        }>>;
        intent: z.ZodOptional<z.ZodEnum<["show", "comment"]>>;
    }, "strip", z.ZodTypeAny, {
        location: {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null;
        intent?: "show" | "comment" | undefined;
    }, {
        location: {
            path: string;
            change: string;
            line: number;
            side: "new" | "old";
            commit?: string | undefined;
            endLine?: number | undefined;
        } | null;
        intent?: "show" | "comment" | undefined;
    }>;
    /**
     * 2.16.0. Hand a web address to the canvas; answered with `addressOpenResult`. `url` is held to
     * `addressRefusal` (https:, or http: to this machine; no credentials; at most `LIMITS.URL`), and
     * refused rather than repaired. `title` is what to call the page, when the sender knows. `intent`
     * is `show` (absent means `show`). The host stamps who asked and when into `context.address`, where
     * a module that shows pages (`REACTS_TO.address`) takes it. A tracker ref goes through
     * `selection.set`, not here.
     */
    readonly 'address.open': z.ZodObject<{
        url: z.ZodEffects<z.ZodString, string, string>;
        title: z.ZodOptional<z.ZodString>;
        intent: z.ZodOptional<z.ZodEnum<["show"]>>;
        /** 2.166.0. Open it in this slot (`ADDRESS_SLOT`): its own pane, beside the sender's other slots. A host before 2.166.0 strips it. */
        slot: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        title?: string | undefined;
        intent?: "show" | undefined;
        slot?: string | undefined;
    }, {
        url: string;
        title?: string | undefined;
        intent?: "show" | undefined;
        slot?: string | undefined;
    }>;
    /**
     * Ask the host to put this container's filters somewhere. A request: the host may refuse for any reason. A
     * whole choice replacing what is there, in the shape of `context.filters`; `{}` puts every group back to its
     * fallback. The host drops groups the module is not offering, and the result is what it settled on.
     */
    readonly 'filters.set': z.ZodObject<{
        filters: z.ZodEffects<z.ZodRecord<z.ZodEffects<z.ZodString, string, string>, z.ZodUnion<[z.ZodString, z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>]>>, Record<string, string | string[]>, Record<string, string | string[]>>;
    }, "strip", z.ZodTypeAny, {
        filters: Record<string, string | string[]>;
    }, {
        filters: Record<string, string | string[]>;
    }>;
    /**
     * Say what this container is showing; the host holds it against this module's container and
     * relays it in `context.containers`. Both lists are required every time, with no default: whole
     * replacement, never a merge. `{ refs: [], documents: [] }` is the real call for showing nothing.
     */
    readonly 'showing.set': z.ZodObject<{
        refs: z.ZodArray<z.ZodString, "many">;
        documents: z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodObject<{
            path: z.ZodString;
            page: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            quoted: z.ZodDefault<z.ZodString>;
            section: z.ZodDefault<z.ZodNullable<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                title: z.ZodString;
                from: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
                to: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            }, "strip", z.ZodTypeAny, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>, {
                title: string;
                to: number | null;
                from: number | null;
            }, {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            }>>>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }, {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        refs: string[];
        documents: {
            path: string;
            to: number | null;
            from: number | null;
            page: number | null;
            quoted: string;
            section: {
                title: string;
                to: number | null;
                from: number | null;
            } | null;
        }[];
    }, {
        refs: string[];
        documents: {
            path: string;
            to?: number | null | undefined;
            from?: number | null | undefined;
            page?: number | null | undefined;
            quoted?: string | undefined;
            section?: {
                title: string;
                to?: number | null | undefined;
                from?: number | null | undefined;
            } | null | undefined;
        }[];
    }>;
    /**
     * Ask the person to choose one of their projects; answered with `projectPickResult`. Takes nothing: the call
     * is `{}` and the host composes the dialog. The answer waits on a person, so pass a deadline with `within`
     * (see `PERSON_ANSWERS_WITHIN_MS`) instead of the default `ANSWER_WITHIN_MS`.
     */
    readonly 'projects.pick': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /**
     * Keep a small amount of this module's own state: an OPAQUE string the host does not parse and
     * checks only for length. Per module, not per pane. It comes back in the greeting, before the
     * module's first render.
     */
    readonly 'state.set': z.ZodObject<{
        state: z.ZodString;
        /**
         * 2.51.0. Which container the string is for: the `id` of the kehikko this page was last told it
         * is on (`context.kehikko.id`). A host that keeps state per container files it there when this
         * module is on that kehikko, and under the kehikko the person has open when it is absent. Sent
         * by the client from the context it last heard, so a write that was still waiting when the person
         * moved lands on the kehikko it was about. A host before 2.51.0 strips it and keeps one string
         * per module.
         */
        kehikko: z.ZodOptional<z.ZodNumber>;
        /**
         * 2.133.0. Which INSTANCE the string is for: the `context.instance.key` this page was last told. A host
         * that keeps state per instance files it there, and reads `kehikko` only when this is absent (a client
         * before 2.133.0), as the instance of the space that kehikko is shown for. `kehikko` is deprecated for
         * filing and still sent beside it for a host before 2.133.0, which strips this.
         */
        instance: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        state: string;
        kehikko?: number | undefined;
        instance?: string | undefined;
    }, {
        state: string;
        kehikko?: number | undefined;
        instance?: string | undefined;
    }>;
    readonly 'stage.report': z.ZodObject<{
        ref: z.ZodString;
        stage: z.ZodEnum<["working", "in-review", "blocked"]>;
        /**
         * A line a person reads beside the report. REFUSED rather than clipped when it is too long:
         * what is stored is what was sent.
         */
        note: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        note: string;
        stage: "working" | "blocked" | "in-review";
    }, {
        ref: string;
        stage: "working" | "blocked" | "in-review";
        note?: string | undefined;
    }>;
    /**
     * Mark one reference, or take a mark back with `value: null`. `target` is the other ref for
     * `duplicate` and `superseded`, and refused for `done` and `wont-do`. `by` and `at` are not here:
     * who pressed and when are the host's own facts.
     */
    readonly 'disposition.set': z.ZodEffects<z.ZodObject<{
        ref: z.ZodString;
        value: z.ZodNullable<z.ZodEnum<["done", "wont-do", "duplicate", "superseded"]>>;
        target: z.ZodOptional<z.ZodString>;
        note: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        value: "done" | "wont-do" | "duplicate" | "superseded" | null;
        ref: string;
        note: string;
        target?: string | undefined;
    }, {
        value: "done" | "wont-do" | "duplicate" | "superseded" | null;
        ref: string;
        note?: string | undefined;
        target?: string | undefined;
    }>, {
        value: "done" | "wont-do" | "duplicate" | "superseded" | null;
        ref: string;
        note: string;
        target?: string | undefined;
    }, {
        value: "done" | "wont-do" | "duplicate" | "superseded" | null;
        ref: string;
        note?: string | undefined;
        target?: string | undefined;
    }>;
    /**
     * What the trackers last said, from the host's shared reading; answered at once with
     * `trackerReadingResult` (see `tracker.ts`), where a ref not read yet comes back in `missing`.
     * `detail: 'detail'` costs a call per ref at the tracker, so it is only accepted with `refs`.
     * `parts` (2.19.0) is no longer read (2.137.0): a scope is a space's whole subtree at any depth, so `epic`
     * already covers its parts and everything under them. Still accepted, so an older module's call parses.
     */
    readonly 'tracker.get': z.ZodEffects<z.ZodEffects<z.ZodObject<{
        detail: z.ZodDefault<z.ZodEnum<["summary", "detail"]>>;
        parts: z.ZodOptional<z.ZodBoolean>;
        refs: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        epic: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodLiteral<true>>;
    }, "strip", z.ZodTypeAny, {
        detail: "detail" | "summary";
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: boolean | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: boolean | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
        detail?: "detail" | "summary" | undefined;
    }>, {
        detail: "detail" | "summary";
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: boolean | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: boolean | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
        detail?: "detail" | "summary" | undefined;
    }>, {
        detail: "detail" | "summary";
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: boolean | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        parts?: boolean | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
        detail?: "detail" | "summary" | undefined;
    }>;
    /**
     * Read the trackers again, for these refs or this space's subtree (Root: the whole project), and answer when the read lands.
     * Every module on the canvas is told through `context.tracker`. See `trackerRefreshResult`. A host joins a
     * refresh to one already running rather than starting a second.
     */
    readonly 'tracker.refresh': z.ZodEffects<z.ZodObject<{
        refs: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        epic: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodLiteral<true>>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        epic?: string | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
        refs?: string[] | undefined;
        project?: true | undefined;
    }>;
    readonly 'tracker.merges': z.ZodEffects<z.ZodObject<{
        from: z.ZodString;
        until: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        until: string;
        from: string;
    }, {
        until: string;
        from: string;
    }>, {
        until: string;
        from: string;
    }, {
        until: string;
        from: string;
    }>;
    readonly 'objective.status': z.ZodObject<{}, "strict", z.ZodTypeAny, {}, {}>;
    readonly 'objective.control': z.ZodDiscriminatedUnion<"action", [z.ZodObject<{
        action: z.ZodLiteral<"start">;
        overrides: z.ZodOptional<z.ZodObject<{
            mr: z.ZodOptional<z.ZodString>;
            pr: z.ZodOptional<z.ZodString>;
        }, "strict", z.ZodTypeAny, {
            mr?: string | undefined;
            pr?: string | undefined;
        }, {
            mr?: string | undefined;
            pr?: string | undefined;
        }>>;
    }, "strict", z.ZodTypeAny, {
        action: "start";
        overrides?: {
            mr?: string | undefined;
            pr?: string | undefined;
        } | undefined;
    }, {
        action: "start";
        overrides?: {
            mr?: string | undefined;
            pr?: string | undefined;
        } | undefined;
    }>, z.ZodObject<{
        action: z.ZodEnum<["pause", "resume", "stop"]>;
    }, "strict", z.ZodTypeAny, {
        action: "resume" | "stop" | "pause";
    }, {
        action: "resume" | "stop" | "pause";
    }>]>;
    /**
     * The boards of the open project's sources and their columns, from the host's reading; answered at
     * once with `trackerColumnsResult`. Where each item stands is on its row (`column`). (2.6.0)
     */
    readonly 'tracker.columns': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /**
     * One image from an item's description or a comment, fetched by the host with the person's own
     * sign-in (2.101.0): `ref` is the item whose text holds it, `url` the image's `https:` address as
     * written there. Only an address on that item's tracker or its known upload hosts is fetched, only
     * image types in `TRACKER_IMAGE_TYPES`, at most `LIMITS.TRACKER_IMAGE_BYTES`; anything else is
     * `declined` with a reason (`trackerImageResult`). A page never loads an image address itself.
     */
    readonly 'tracker.image': z.ZodObject<{
        ref: z.ZodString;
        url: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        url: string;
    }, {
        ref: string;
        url: string;
    }>;
    /**
     * The archives one CI run of a change kept, each with its size (2.191.0; `trackerShotsResult`). `run` is the `url` of
     * one of that change's own `checks`; any other is `declined` as `host`. One read of the tracker, on the person's
     * press: nothing lists them before.
     */
    readonly 'tracker.shots': z.ZodObject<{
        ref: z.ZodString;
        run: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        run: string;
    }, {
        ref: string;
        run: string;
    }>;
    /**
     * Download one archive and say which pictures are in it (2.191.0; `trackerShotsOpenResult`), on a press of its own.
     * `most` is the size the person was shown: the host counts the bytes as they arrive and stops past it. One the host
     * already holds is not downloaded again. It may take a while: pass `within: TRACKER_SHOTS_WITHIN_MS`.
     */
    readonly 'tracker.shotsOpen': z.ZodObject<{
        archive: z.ZodString;
        most: z.ZodNumber;
        ref: z.ZodString;
        run: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        most: number;
        run: string;
        archive: string;
    }, {
        ref: string;
        most: number;
        run: string;
        archive: string;
    }>;
    /**
     * One picture of an archive that was opened, by its number (2.191.0), answered as `tracker.image` is. It downloads
     * nothing: an archive the host no longer holds is `declined` as `unreadable`, and the module opens it again.
     */
    readonly 'tracker.shot': z.ZodObject<{
        archive: z.ZodString;
        n: z.ZodNumber;
        ref: z.ZodString;
        run: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        run: string;
        n: number;
        archive: string;
    }, {
        ref: string;
        run: string;
        n: number;
        archive: string;
    }>;
    /**
     * This module's own material changed, for this epic or, with no epic, for no one epic in particular. The host
     * tells every container in the project through `context.content`, the caller's included. Whose material and
     * `at` are the host's facts, not params. Report AFTER the write has landed.
     */
    readonly 'content.changed': z.ZodEffects<z.ZodObject<{
        epic: z.ZodOptional<z.ZodString>;
        /**
         * 2.179.0. `facts` (`NEWS_FACTS`): not this module's material but the place or facts of one of its agent sessions
         * moved, the session `token` names; the host reads that session's place and facts again once, instead of asking
         * every session on a clock. A host before 2.179.0 drops both and records an ordinary change.
         */
        topic: z.ZodOptional<z.ZodLiteral<"facts">>;
        token: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        epic?: string | undefined;
        token?: string | undefined;
        topic?: "facts" | undefined;
    }, {
        epic?: string | undefined;
        token?: string | undefined;
        topic?: "facts" | undefined;
    }>, {
        epic?: string | undefined;
        token?: string | undefined;
        topic?: "facts" | undefined;
    }, {
        epic?: string | undefined;
        token?: string | undefined;
        topic?: "facts" | undefined;
    }>;
    /**
     * Ask the host to make ONE edit to an epic's list of parts; answered with `partsSetResult`, which carries the
     * list as it then stands. Exactly one of `add`, `rename`, `move`, `remove`. `epic` is required: the edit is
     * written down, so it names what it is for. The HOST makes a new part's id (`partIdFor`), and no edit changes one.
     */
    readonly 'parts.set': z.ZodEffects<z.ZodEffects<z.ZodObject<{
        epic: z.ZodString;
        /** A new part, called `name`, placed by `after`. The answer's `id` is the id the host gave it. */
        add: z.ZodOptional<z.ZodObject<{
            name: z.ZodString;
            after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            after?: string | null | undefined;
        }, {
            name: string;
            after?: string | null | undefined;
        }>>;
        /** Another name for the part `id`. Its id, its place and everything filed under it stay. */
        rename: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            name: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            name: string;
            id: string;
        }, {
            name: string;
            id: string;
        }>>;
        /** The part `id`, placed by `after`. */
        move: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
            after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            after?: string | null | undefined;
        }, {
            id: string;
            after?: string | null | undefined;
        }>>;
        /** The part `id` leaves the list. What modules filed under it is theirs and is not touched. */
        remove: z.ZodOptional<z.ZodObject<{
            id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
        }, {
            id: string;
        }>>;
    }, "strip", z.ZodTypeAny, {
        epic: string;
        remove?: {
            id: string;
        } | undefined;
        add?: {
            name: string;
            after?: string | null | undefined;
        } | undefined;
        rename?: {
            name: string;
            id: string;
        } | undefined;
        move?: {
            id: string;
            after?: string | null | undefined;
        } | undefined;
    }, {
        epic: string;
        remove?: {
            id: string;
        } | undefined;
        add?: {
            name: string;
            after?: string | null | undefined;
        } | undefined;
        rename?: {
            name: string;
            id: string;
        } | undefined;
        move?: {
            id: string;
            after?: string | null | undefined;
        } | undefined;
    }>, {
        epic: string;
        remove?: {
            id: string;
        } | undefined;
        add?: {
            name: string;
            after?: string | null | undefined;
        } | undefined;
        rename?: {
            name: string;
            id: string;
        } | undefined;
        move?: {
            id: string;
            after?: string | null | undefined;
        } | undefined;
    }, {
        epic: string;
        remove?: {
            id: string;
        } | undefined;
        add?: {
            name: string;
            after?: string | null | undefined;
        } | undefined;
        rename?: {
            name: string;
            id: string;
        } | undefined;
        move?: {
            id: string;
            after?: string | null | undefined;
        } | undefined;
    }>, {
        epic: string;
        remove?: {
            id: string;
        } | undefined;
        add?: {
            name: string;
            after?: string | null | undefined;
        } | undefined;
        rename?: {
            name: string;
            id: string;
        } | undefined;
        move?: {
            id: string;
            after?: string | null | undefined;
        } | undefined;
    }, {
        epic: string;
        remove?: {
            id: string;
        } | undefined;
        add?: {
            name: string;
            after?: string | null | undefined;
        } | undefined;
        rename?: {
            name: string;
            id: string;
        } | undefined;
        move?: {
            id: string;
            after?: string | null | undefined;
        } | undefined;
    }>;
    /**
     * 1.5.0. This module's COMPLETE list of activity items right now; answered with `activitySetResult`. Replaces,
     * never merges: an item absent from the list is gone, and `[]` is a real call that says nothing is going on.
     * Duplicate ids are refused. See `activity.ts`.
     */
    readonly 'activity.set': z.ZodObject<{
        items: z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodObject<{
            id: z.ZodString;
            state: z.ZodEnum<["working", "attention", "done"]>;
            label: z.ZodString;
            place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>>;
            since: z.ZodOptional<z.ZodNumber>;
            detail: z.ZodOptional<z.ZodString>;
            priority: z.ZodOptional<z.ZodEnum<["urgent", "normal", "low"]>>;
            refs: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            group: z.ZodOptional<z.ZodString>;
            project: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
            projectId: z.ZodOptional<z.ZodString>;
            event: z.ZodOptional<z.ZodString>;
            question: z.ZodCatch<z.ZodOptional<z.ZodObject<{
                text: z.ZodString;
                choices: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>;
                to: z.ZodObject<{
                    module: z.ZodString;
                    session: z.ZodString;
                }, "strip", z.ZodTypeAny, {
                    module: string;
                    session: string;
                }, {
                    module: string;
                    session: string;
                }>;
                replyTo: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                text: string;
                to: {
                    module: string;
                    session: string;
                };
                choices?: string[] | undefined;
                replyTo?: number | undefined;
            }, {
                text: string;
                to: {
                    module: string;
                    session: string;
                };
                choices?: string[] | undefined;
                replyTo?: number | undefined;
            }>>>;
            session: z.ZodCatch<z.ZodOptional<z.ZodString>>;
        }, "strip", z.ZodTypeAny, {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: string | undefined;
            question?: {
                text: string;
                to: {
                    module: string;
                    session: string;
                };
                choices?: string[] | undefined;
                replyTo?: number | undefined;
            } | undefined;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }, {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: unknown;
            question?: unknown;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }>, {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: string | undefined;
            question?: {
                text: string;
                to: {
                    module: string;
                    session: string;
                };
                choices?: string[] | undefined;
                replyTo?: number | undefined;
            } | undefined;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }, {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: unknown;
            question?: unknown;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }>, "many">, {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: string | undefined;
            question?: {
                text: string;
                to: {
                    module: string;
                    session: string;
                };
                choices?: string[] | undefined;
                replyTo?: number | undefined;
            } | undefined;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }[], {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: unknown;
            question?: unknown;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }[]>;
    }, "strip", z.ZodTypeAny, {
        items: {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: string | undefined;
            question?: {
                text: string;
                to: {
                    module: string;
                    session: string;
                };
                choices?: string[] | undefined;
                replyTo?: number | undefined;
            } | undefined;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }[];
    }, {
        items: {
            id: string;
            state: "done" | "working" | "attention";
            label: string;
            projectId?: string | undefined;
            refs?: string[] | undefined;
            session?: unknown;
            question?: unknown;
            project?: string | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
            since?: number | undefined;
            detail?: string | undefined;
            priority?: "urgent" | "normal" | "low" | undefined;
            group?: string | undefined;
            event?: string | undefined;
        }[];
    }>;
    readonly 'events.emit': z.ZodObject<{
        extension: z.ZodString;
        /**
         * Unknown here, and checked against the named extension's own schema by whoever routes it; see
         * `./extensions.js`. So this method can carry an extension this version of the package has
         * never heard of.
         */
        payload: z.ZodUnknown;
    }, "strip", z.ZodTypeAny, {
        extension: string;
        payload?: unknown;
    }, {
        extension: string;
        payload?: unknown;
    }>;
    /**
     * 2.20.0. The rows of the host's record of traffic after `since` (a `seq`; 0 for all it keeps),
     * oldest first, at most `limit`. `sample: true` also asks the host to look at its processes'
     * connections, which it does only while such reads keep coming (`processes` in the answer).
     */
    readonly 'traffic.read': z.ZodObject<{
        since: z.ZodDefault<z.ZodNumber>;
        limit: z.ZodDefault<z.ZodNumber>;
        sample: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        since: number;
        limit: number;
        sample: boolean;
    }, {
        since?: number | undefined;
        limit?: number | undefined;
        sample?: boolean | undefined;
    }>;
    /**
     * 2.20.0. Calls this module made, each with its reason, added to the host's record as its own
     * (`reported: 'module'`). Sanitize first (`trafficTarget`); the host sanitizes again.
     */
    readonly 'traffic.note': z.ZodObject<{
        calls: z.ZodArray<z.ZodObject<{
            at: z.ZodNumber;
            ms: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            reason: z.ZodDefault<z.ZodNullable<z.ZodString>>;
            kind: z.ZodString;
            host: z.ZodString;
            path: z.ZodString;
            status: z.ZodDefault<z.ZodNullable<z.ZodNumber>>;
            ok: z.ZodDefault<z.ZodNullable<z.ZodBoolean>>;
            bytesIn: z.ZodOptional<z.ZodNumber>;
            bytesOut: z.ZodOptional<z.ZodNumber>;
            cache: z.ZodOptional<z.ZodEnum<["hit", "not-modified", "refused"]>>;
        }, "strip", z.ZodTypeAny, {
            path: string;
            at: number;
            status: number | null;
            host: string;
            kind: string;
            ok: boolean | null;
            reason: string | null;
            ms: number | null;
            cache?: "refused" | "hit" | "not-modified" | undefined;
            bytesIn?: number | undefined;
            bytesOut?: number | undefined;
        }, {
            path: string;
            at: number;
            host: string;
            kind: string;
            status?: number | null | undefined;
            ok?: boolean | null | undefined;
            cache?: "refused" | "hit" | "not-modified" | undefined;
            reason?: string | null | undefined;
            ms?: number | null | undefined;
            bytesIn?: number | undefined;
            bytesOut?: number | undefined;
        }>, "many">;
    }, "strip", z.ZodTypeAny, {
        calls: {
            path: string;
            at: number;
            status: number | null;
            host: string;
            kind: string;
            ok: boolean | null;
            reason: string | null;
            ms: number | null;
            cache?: "refused" | "hit" | "not-modified" | undefined;
            bytesIn?: number | undefined;
            bytesOut?: number | undefined;
        }[];
    }, {
        calls: {
            path: string;
            at: number;
            host: string;
            kind: string;
            status?: number | null | undefined;
            ok?: boolean | null | undefined;
            cache?: "refused" | "hit" | "not-modified" | undefined;
            reason?: string | null | undefined;
            ms?: number | null | undefined;
            bytesIn?: number | undefined;
            bytesOut?: number | undefined;
        }[];
    }>;
    /**
     * 2.21.0. An epic's parts, each with what every module holds for it; answered with `partsGetResult`.
     * The same list `context.parts` carries, with `picked` false throughout: picking is a person's,
     * on one screen, and a server asking has none (a conversation's place says its picks).
     */
    readonly 'parts.get': z.ZodObject<{
        epic: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        epic: string;
    }, {
        epic: string;
    }>;
    /** 2.21.0. Every disposition in the project; answered with `dispositionsGetResult`, as `context.dispositions`. */
    readonly 'dispositions.get': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /**
     * 2.41.0. A message from the session `token` names, answered with `messageSendResult`. Asked by a
     * module's SERVER (`SERVER_METHODS`); the project is the token's, never named. See `agent-messages.ts`.
     */
    readonly 'messages.send': z.ZodEffects<z.ZodObject<{
        kind: z.ZodOptional<z.ZodEnum<["question", "report", "note"]>>;
        choices: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>;
        replyTo: z.ZodOptional<z.ZodNumber>;
        token: z.ZodString;
        body: z.ZodString;
        to: z.ZodOptional<z.ZodEffects<z.ZodObject<{
            project: z.ZodOptional<z.ZodLiteral<true>>;
            place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>>;
            module: z.ZodOptional<z.ZodString>;
            session: z.ZodOptional<z.ZodObject<{
                module: z.ZodString;
                session: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                module: string;
                session: string;
            }, {
                module: string;
                session: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>>;
        thread: z.ZodOptional<z.ZodString>;
        key: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        body: string;
        token: string;
        key?: string | undefined;
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        to?: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }, {
        body: string;
        token: string;
        key?: string | undefined;
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        to?: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }>, {
        body: string;
        token: string;
        key?: string | undefined;
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        to?: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }, {
        body: string;
        token: string;
        key?: string | undefined;
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        to?: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }>;
    /** 2.41.0. What the session `token` names may read, answered with `messageReadResult`. */
    readonly 'messages.read': z.ZodObject<{
        delivery: z.ZodOptional<z.ZodUnion<[z.ZodObject<{
            action: z.ZodLiteral<"preview">;
            after: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            action: "preview";
            after?: number | undefined;
        }, {
            action: "preview";
            after?: number | undefined;
        }>, z.ZodObject<{
            action: z.ZodLiteral<"claim">;
            filtered: z.ZodOptional<z.ZodLiteral<true>>;
            ids: z.ZodArray<z.ZodNumber, "many">;
        }, "strip", z.ZodTypeAny, {
            ids: number[];
            action: "claim";
            filtered?: true | undefined;
        }, {
            ids: number[];
            action: "claim";
            filtered?: true | undefined;
        }>, z.ZodObject<{
            action: z.ZodEnum<["submitted", "rejected", "unknown"]>;
            claim: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            action: "unknown" | "submitted" | "rejected";
            claim: string;
        }, {
            action: "unknown" | "submitted" | "rejected";
            claim: string;
        }>]>>;
        token: z.ZodString;
        unread: z.ZodDefault<z.ZodBoolean>;
        since: z.ZodOptional<z.ZodNumber>;
        thread: z.ZodOptional<z.ZodString>;
        limit: z.ZodDefault<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        token: string;
        limit: number;
        unread: boolean;
        thread?: string | undefined;
        since?: number | undefined;
        delivery?: {
            action: "preview";
            after?: number | undefined;
        } | {
            ids: number[];
            action: "claim";
            filtered?: true | undefined;
        } | {
            action: "unknown" | "submitted" | "rejected";
            claim: string;
        } | undefined;
    }, {
        token: string;
        thread?: string | undefined;
        since?: number | undefined;
        limit?: number | undefined;
        delivery?: {
            action: "preview";
            after?: number | undefined;
        } | {
            ids: number[];
            action: "claim";
            filtered?: true | undefined;
        } | {
            action: "unknown" | "submitted" | "rejected";
            claim: string;
        } | undefined;
        unread?: boolean | undefined;
    }>;
    /** 2.163.0. From a server: what each session `tokens` names may read, as `messages.read` without `unread`; answered with `messagePeekResult`. */
    readonly 'messages.peek': z.ZodObject<{
        tokens: z.ZodArray<z.ZodString, "many">;
        limit: z.ZodDefault<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        limit: number;
        tokens: string[];
    }, {
        tokens: string[];
        limit?: number | undefined;
    }>;
    /** 2.50.0. From a page: the messages to the asking module and the ones sent through it; answered with `messageMineResult`. */
    readonly 'messages.mine': z.ZodObject<{
        since: z.ZodOptional<z.ZodNumber>;
        limit: z.ZodDefault<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        limit: number;
        since?: number | undefined;
    }, {
        since?: number | undefined;
        limit?: number | undefined;
    }>;
    /** 2.50.0. From a page: the module's own message (`once` for an introduction); answered with `messageSendResult`. */
    readonly 'messages.post': z.ZodEffects<z.ZodObject<{
        kind: z.ZodOptional<z.ZodEnum<["question", "report", "note"]>>;
        choices: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>;
        replyTo: z.ZodOptional<z.ZodNumber>;
        body: z.ZodString;
        to: z.ZodEffects<z.ZodObject<{
            project: z.ZodOptional<z.ZodLiteral<true>>;
            place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>>;
            module: z.ZodOptional<z.ZodString>;
            session: z.ZodOptional<z.ZodObject<{
                module: z.ZodString;
                session: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                module: string;
                session: string;
            }, {
                module: string;
                session: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>;
        thread: z.ZodOptional<z.ZodString>;
        once: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
        once?: boolean | undefined;
    }, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
        once?: boolean | undefined;
    }>, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
        once?: boolean | undefined;
    }, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
        once?: boolean | undefined;
    }>;
    /** 2.54.0. From a module's server: its notice to the session the `token` names; answered with `messageSendResult`. */
    readonly 'messages.notify': z.ZodObject<{
        token: z.ZodString;
        body: z.ZodString;
        kind: z.ZodOptional<z.ZodEnum<["note", "report"]>>;
        thread: z.ZodOptional<z.ZodString>;
        key: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        body: string;
        token: string;
        key?: string | undefined;
        kind?: "note" | "report" | undefined;
        thread?: string | undefined;
    }, {
        body: string;
        token: string;
        key?: string | undefined;
        kind?: "note" | "report" | undefined;
        thread?: string | undefined;
    }>;
    /** 2.75.0. From a module's server: its news to every session at a place; answered with `messageSendResult`. */
    readonly 'messages.tell': z.ZodObject<{
        to: z.ZodObject<{
            place: z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>;
        }, "strip", z.ZodTypeAny, {
            place: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            };
        }, {
            place: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            };
        }>;
        body: z.ZodString;
        kind: z.ZodOptional<z.ZodEnum<["note", "report"]>>;
        thread: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        body: string;
        to: {
            place: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            };
        };
        kind?: "note" | "report" | undefined;
        thread?: string | undefined;
    }, {
        body: string;
        to: {
            place: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            };
        };
        kind?: "note" | "report" | undefined;
        thread?: string | undefined;
    }>;
    /**
     * 2.50.0. From a page only, on the person's press, under `messages:as-person`: the person's message;
     * answered with `messageSendResult`. See `messageSayParams` for every condition a host holds it to.
     */
    readonly 'messages.say': z.ZodEffects<z.ZodObject<{
        kind: z.ZodOptional<z.ZodEnum<["question", "report", "note"]>>;
        choices: z.ZodOptional<z.ZodEffects<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">, string[], string[]>>;
        replyTo: z.ZodOptional<z.ZodNumber>;
        body: z.ZodString;
        to: z.ZodEffects<z.ZodObject<{
            project: z.ZodOptional<z.ZodLiteral<true>>;
            place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>>;
            module: z.ZodOptional<z.ZodString>;
            session: z.ZodOptional<z.ZodObject<{
                module: z.ZodString;
                session: z.ZodString;
            }, "strip", z.ZodTypeAny, {
                module: string;
                session: string;
            }, {
                module: string;
                session: string;
            }>>;
        }, "strip", z.ZodTypeAny, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>;
        thread: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }>, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }, {
        body: string;
        to: {
            module?: string | undefined;
            session?: {
                module: string;
                session: string;
            } | undefined;
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        };
        kind?: "note" | "report" | "question" | undefined;
        thread?: string | undefined;
        choices?: string[] | undefined;
        replyTo?: number | undefined;
    }>;
    /**
     * 2.76.0. The person's projects in which the ASKING module keeps its folder (`moduleDir`), answered
     * with `projectsMineResult`. Takes nothing: which module asks is who the host vouched for. Asked by a
     * module's server (`SERVER_METHODS`) or its page.
     */
    readonly 'projects.mine': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /** 2.81.0. From a module's server: a notice to one session by its own id; answered with `messageSendResult`. */
    readonly 'messages.notifySession': z.ZodObject<{
        session: z.ZodString;
        body: z.ZodString;
        kind: z.ZodOptional<z.ZodEnum<["note", "report"]>>;
        thread: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        body: string;
        session: string;
        kind?: "note" | "report" | undefined;
        thread?: string | undefined;
    }, {
        body: string;
        session: string;
        kind?: "note" | "report" | undefined;
        thread?: string | undefined;
    }>;
    /** 2.81.0. From a module's server or page: who provides a service here; answered with `servicesFindResult`. See `services.ts`. */
    readonly 'services.find': z.ZodObject<{
        service: z.ZodString;
        kehikko: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        service: string;
        kehikko?: string | undefined;
    }, {
        service: string;
        kehikko?: string | undefined;
    }>;
    /** 2.116.0. From a page on the person's press, or a server for the conversation `token` names: answered with `servicesCallResult`. */
    readonly 'services.call': z.ZodObject<{
        service: z.ZodString;
        op: z.ZodString;
        body: z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodUnknown>, Record<string, unknown>, Record<string, unknown>>;
        token: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        body: Record<string, unknown>;
        service: string;
        op: string;
        token?: string | undefined;
    }, {
        body: Record<string, unknown>;
        service: string;
        op: string;
        token?: string | undefined;
    }>;
    /** 2.85.0. From a module's server about one project: the place a session is filed under; answered with `sessionsPlaceOfResult`. */
    readonly 'sessions.placeOf': z.ZodObject<{
        session: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        session: string;
    }, {
        session: string;
    }>;
    /** 2.99.0. From an agent module's server: what became of a task its `agent.tasks` start accepted; answered with `tasksReportResult`. */
    readonly 'tasks.report': z.ZodObject<{
        session: z.ZodString;
        outcome: z.ZodEnum<["started", "failed"]>;
        conversation: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        why: z.ZodDefault<z.ZodString>;
        step: z.ZodCatch<z.ZodOptional<z.ZodObject<{
            module: z.ZodString;
            epic: z.ZodString;
            id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            epic: string;
            module: string;
        }, {
            id: string;
            epic: string;
            module: string;
        }>>>;
    }, "strip", z.ZodTypeAny, {
        why: string;
        session: string;
        outcome: "failed" | "started";
        conversation: string | null;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
    }, {
        session: string;
        outcome: "failed" | "started";
        why?: string | undefined;
        step?: unknown;
        conversation?: string | null | undefined;
    }>;
    /** 2.192.0. From an agent module's server: when each session `token` names last made a tool call; answered with `sessionsToolsResult`. Send it with `toolReporter`. */
    readonly 'sessions.tools': z.ZodObject<{
        reports: z.ZodEffects<z.ZodArray<z.ZodObject<{
            token: z.ZodString;
            at: z.ZodNumber;
            phase: z.ZodEnum<["pre", "post"]>;
        }, "strip", z.ZodTypeAny, {
            at: number;
            phase: "pre" | "post";
            token: string;
        }, {
            at: number;
            phase: "pre" | "post";
            token: string;
        }>, "many">, {
            at: number;
            phase: "pre" | "post";
            token: string;
        }[], {
            at: number;
            phase: "pre" | "post";
            token: string;
        }[]>;
    }, "strip", z.ZodTypeAny, {
        reports: {
            at: number;
            phase: "pre" | "post";
            token: string;
        }[];
    }, {
        reports: {
            at: number;
            phase: "pre" | "post";
            token: string;
        }[];
    }>;
    /** 2.194.0. From a server: take back the module's own notices the session `token` names was not handed yet; answered with `messageWithdrawResult`. */
    readonly 'messages.withdraw': z.ZodObject<{
        token: z.ZodString;
        ids: z.ZodArray<z.ZodNumber, "many">;
    }, "strip", z.ZodTypeAny, {
        ids: number[];
        token: string;
    }, {
        ids: number[];
        token: string;
    }>;
    /** 2.110.0. From a work queue's server: the restart held under a token may go, or was cancelled; answered with `restartReleaseResult`. See `services.ts`. */
    readonly 'restart.release': z.ZodObject<{
        token: z.ZodString;
        go: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        token: string;
        go: boolean;
    }, {
        token: string;
        go: boolean;
    }>;
    /** 2.79.0. From a page only: the person's Inbox; answered with `inboxReadResult`. See `inbox.ts`. */
    readonly 'inbox.read': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /** 2.79.0. From a page only: a page of Earlier; answered with `inboxLogResult`. */
    readonly 'inbox.log': z.ZodObject<{
        scope: z.ZodDefault<z.ZodEnum<["here", "everywhere"]>>;
        offset: z.ZodDefault<z.ZodNumber>;
        limit: z.ZodDefault<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        offset: number;
        limit: number;
        scope: "here" | "everywhere";
    }, {
        offset?: number | undefined;
        limit?: number | undefined;
        scope?: "here" | "everywhere" | undefined;
    }>;
    /** 2.79.0. From a page only, on the person's press but for `seen`: answered with `inboxActResult`. */
    readonly 'inbox.act': z.ZodEffects<z.ZodObject<{
        do: z.ZodEnum<["seen", "dismiss", "forget", "seen-all"]>;
        keys: z.ZodOptional<z.ZodArray<z.ZodObject<{
            module: z.ZodString;
            id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            module: string;
        }, {
            id: string;
            module: string;
        }>, "many">>;
        scope: z.ZodDefault<z.ZodEnum<["here", "everywhere"]>>;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        scope: "here" | "everywhere";
        do: "seen" | "dismiss" | "forget" | "seen-all";
        keys?: {
            id: string;
            module: string;
        }[] | undefined;
        project?: number | undefined;
    }, {
        do: "seen" | "dismiss" | "forget" | "seen-all";
        keys?: {
            id: string;
            module: string;
        }[] | undefined;
        project?: number | undefined;
        scope?: "here" | "everywhere" | undefined;
    }>, {
        scope: "here" | "everywhere";
        do: "seen" | "dismiss" | "forget" | "seen-all";
        keys?: {
            id: string;
            module: string;
        }[] | undefined;
        project?: number | undefined;
    }, {
        do: "seen" | "dismiss" | "forget" | "seen-all";
        keys?: {
            id: string;
            module: string;
        }[] | undefined;
        project?: number | undefined;
        scope?: "here" | "everywhere" | undefined;
    }>;
    /** 2.79.0. From a page only, on the person's press: answered with `inboxAnswerResult`. */
    readonly 'inbox.answer': z.ZodEffects<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
        choice: z.ZodOptional<z.ZodString>;
        answer: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        answer?: string | undefined;
        project?: number | undefined;
        choice?: string | undefined;
    }, {
        id: string;
        module: string;
        answer?: string | undefined;
        project?: number | undefined;
        choice?: string | undefined;
    }>, {
        id: string;
        module: string;
        answer?: string | undefined;
        project?: number | undefined;
        choice?: string | undefined;
    }, {
        id: string;
        module: string;
        answer?: string | undefined;
        project?: number | undefined;
        choice?: string | undefined;
    }>;
    readonly 'inbox.say': z.ZodObject<{
        to: z.ZodObject<{
            module: z.ZodString;
            session: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            module: string;
            session: string;
        }, {
            module: string;
            session: string;
        }>;
        body: z.ZodString;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        body: string;
        to: {
            module: string;
            session: string;
        };
        project?: number | undefined;
    }, {
        body: string;
        to: {
            module: string;
            session: string;
        };
        project?: number | undefined;
    }>;
    /** 2.79.0. From a page only, on the person's press (or a host's `next`): answered with `inboxOpenResult`. */
    readonly 'inbox.open': z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
    } & {
        project: z.ZodOptional<z.ZodNumber>;
        target: z.ZodOptional<z.ZodLiteral<"action">>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        project?: number | undefined;
        target?: "action" | undefined;
    }, {
        id: string;
        module: string;
        project?: number | undefined;
        target?: "action" | undefined;
    }>;
    /** 2.79.0. From a page only, on the person's press: answered with `inboxUseResult`. */
    readonly 'inbox.use': z.ZodObject<{
        module: z.ZodString;
        use: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        module: string;
        use: boolean;
    }, {
        module: string;
        use: boolean;
    }>;
    /** 2.88.0. From a page only; a read: answered with `inboxAdoptionResult`. */
    readonly 'inbox.adoption': z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        project?: number | undefined;
    }, {
        id: string;
        module: string;
        project?: number | undefined;
    }>;
    /** 2.88.0. From a page only, on the person's press: answered with `inboxAdoptResult`. */
    readonly 'inbox.adopt': z.ZodEffects<z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
        project: z.ZodOptional<z.ZodNumber>;
    } & {
        epic: z.ZodString;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        epic: string;
        parts: string[];
        module: string;
        space?: string[] | undefined;
        project?: number | undefined;
    }, {
        id: string;
        epic: string;
        module: string;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        project?: number | undefined;
    }>, {
        id: string;
        epic: string;
        parts: string[];
        module: string;
        space?: string[] | undefined;
        project?: number | undefined;
    }, {
        id: string;
        epic: string;
        module: string;
        space?: string[] | undefined;
        parts?: string[] | undefined;
        project?: number | undefined;
    }>;
    /** 2.88.0. From a page only, on the person's press: answered with `inboxAdoptWithResult`. */
    readonly 'inbox.adoptWith': z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        project?: number | undefined;
    }, {
        id: string;
        module: string;
        project?: number | undefined;
    }>;
    /** 2.88.0. From a page only, on the person's press: answered with `inboxUntrackResult`. */
    readonly 'inbox.untrack': z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        project?: number | undefined;
    }, {
        id: string;
        module: string;
        project?: number | undefined;
    }>;
    /** 2.88.0. From a page only, on the person's press: answered with `inboxUndoResult`. */
    readonly 'inbox.undo': z.ZodObject<{
        module: z.ZodString;
        id: z.ZodString;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        module: string;
        project?: number | undefined;
    }, {
        id: string;
        module: string;
        project?: number | undefined;
    }>;
    /** 2.114.0. From a page only; a read: answered with `inboxNoticesResult`. */
    readonly 'inbox.notices': z.ZodObject<{
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        project?: number | undefined;
    }, {
        project?: number | undefined;
    }>;
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeActResult`. */
    readonly 'inbox.noticeAct': z.ZodEffects<z.ZodObject<{
        do: z.ZodEnum<["keep", "decline", "end"]>;
        id: z.ZodNumber;
        rev: z.ZodOptional<z.ZodNumber>;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: number;
        do: "keep" | "decline" | "end";
        project?: number | undefined;
        rev?: number | undefined;
    }, {
        id: number;
        do: "keep" | "decline" | "end";
        project?: number | undefined;
        rev?: number | undefined;
    }>, {
        id: number;
        do: "keep" | "decline" | "end";
        project?: number | undefined;
        rev?: number | undefined;
    }, {
        id: number;
        do: "keep" | "decline" | "end";
        project?: number | undefined;
        rev?: number | undefined;
    }>;
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeWriteResult`. */
    readonly 'inbox.noticeWrite': z.ZodEffects<z.ZodEffects<z.ZodObject<{
        text: z.ZodEffects<z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, string, string>;
        about: z.ZodOptional<z.ZodObject<{
            paths: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
            refs: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
            branch: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        }, {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        }>>;
        to: z.ZodOptional<z.ZodEffects<z.ZodObject<{
            project: z.ZodOptional<z.ZodLiteral<true>>;
            place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>>;
        minutes: z.ZodOptional<z.ZodNumber>;
        permanent: z.ZodDefault<z.ZodBoolean>;
        id: z.ZodOptional<z.ZodNumber>;
        rev: z.ZodOptional<z.ZodNumber>;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        text: string;
        permanent: boolean;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        project?: number | undefined;
        rev?: number | undefined;
        minutes?: number | undefined;
    }, {
        text: string;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        project?: number | undefined;
        rev?: number | undefined;
        permanent?: boolean | undefined;
        minutes?: number | undefined;
    }>, {
        text: string;
        permanent: boolean;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        project?: number | undefined;
        rev?: number | undefined;
        minutes?: number | undefined;
    }, {
        text: string;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        project?: number | undefined;
        rev?: number | undefined;
        permanent?: boolean | undefined;
        minutes?: number | undefined;
    }>, {
        text: string;
        permanent: boolean;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        project?: number | undefined;
        rev?: number | undefined;
        minutes?: number | undefined;
    }, {
        text: string;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        project?: number | undefined;
        rev?: number | undefined;
        permanent?: boolean | undefined;
        minutes?: number | undefined;
    }>;
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeReplyResult`. */
    readonly 'inbox.noticeReply': z.ZodObject<{
        id: z.ZodNumber;
        body: z.ZodString;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        id: number;
        body: string;
        project?: number | undefined;
    }, {
        id: number;
        body: string;
        project?: number | undefined;
    }>;
    /** 2.114.0. From a page only, on the person's press: answered with `inboxNoticeUseResult`. */
    readonly 'inbox.noticeUse': z.ZodObject<{
        module: z.ZodString;
        use: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        module: string;
        use: boolean;
    }, {
        module: string;
        use: boolean;
    }>;
    /** 2.114.0. From a module's server, about one project: its own notice; answered with `noticePostResult`. */
    readonly 'notices.post': z.ZodObject<{
        text: z.ZodEffects<z.ZodPipeline<z.ZodEffects<z.ZodString, string, string>, z.ZodString>, string, string>;
        about: z.ZodOptional<z.ZodObject<{
            paths: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
            refs: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
            branch: z.ZodOptional<z.ZodString>;
            space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        }, "strip", z.ZodTypeAny, {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        }, {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        }>>;
        to: z.ZodOptional<z.ZodEffects<z.ZodObject<{
            project: z.ZodOptional<z.ZodLiteral<true>>;
            place: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodObject<{
                epic: z.ZodOptional<z.ZodString>;
                parts: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
                kehikko: z.ZodOptional<z.ZodString>;
                space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
            }, "strip", z.ZodTypeAny, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }, {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }, {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        }>>;
        minutes: z.ZodOptional<z.ZodNumber>;
        wants: z.ZodOptional<z.ZodLiteral<"permanent">>;
        id: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        text: string;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        wants?: "permanent" | undefined;
        minutes?: number | undefined;
    }, {
        text: string;
        id?: number | undefined;
        about?: {
            branch?: string | undefined;
            space?: string[] | undefined;
            refs?: string[] | undefined;
            paths?: string[] | undefined;
        } | undefined;
        to?: {
            project?: true | undefined;
            place?: {
                space?: string[] | undefined;
                epic?: string | undefined;
                parts?: string[] | undefined;
                kehikko?: string | undefined;
            } | undefined;
        } | undefined;
        wants?: "permanent" | undefined;
        minutes?: number | undefined;
    }>;
    /** 2.114.0. From a module's server, about one project: one of its own taken down; answered with `noticeEndResult`. */
    readonly 'notices.end': z.ZodObject<{
        id: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        id: number;
    }, {
        id: number;
    }>;
    /** 2.114.0. From the server of the module that runs the session `token` names: its board; answered with `noticeBoardSchema`. */
    readonly 'notices.read': z.ZodObject<{
        token: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        token: string;
    }, {
        token: string;
    }>;
    /**
     * 2.90.0. Ask the host to open the asking module's own settings, scrolled to the setting `key`
     * names (one of the keys it declared in `declares.settings`) and focused there; without `key`, at
     * the top. Only the asker's own settings, so there is no module id. Honoured only on the person's
     * fresh press in the page. Answered with `settingsOpenResult`.
     */
    readonly 'settings.open': z.ZodObject<{
        key: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
    }, "strip", z.ZodTypeAny, {
        key?: string | undefined;
    }, {
        key?: string | undefined;
    }>;
    /**
     * 2.119.0. From a page or a server (`SERVER_METHODS`, naming its project): whose turn each step of the epic is;
     * answered with `stepsStatusResult`. Worked out on every ask (`stepsStatusOf`); nothing of it is stored.
     * 2.138.0: the loose steps of a space's plans at any depth (`space`); `epic` is its older spelling (`stepsSpaceParams`).
     * Whose turn a started step has is its space's, in `spaces.states`.
     */
    readonly 'steps.status': z.ZodEffects<z.ZodObject<{
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        epic: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }>, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }, {
        space?: string[] | undefined;
        epic?: string | undefined;
    }>;
    /**
     * 2.124.0. From a page or a server (`SERVER_METHODS`, naming its project): add a row to a step's record. The
     * host stamps `id`, `at` and `by.module`; with `token`, `by.session` too, and only for the token's own step.
     * Answered with `recordAddResult`.
     */
    readonly 'record.add': z.ZodIntersection<z.ZodEffects<z.ZodObject<{
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        step: z.ZodOptional<z.ZodObject<{
            module: z.ZodString;
            epic: z.ZodString;
            id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            epic: string;
            module: string;
        }, {
            id: string;
            epic: string;
            module: string;
        }>>;
        token: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        token?: string | undefined;
    }, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        token?: string | undefined;
    }>, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        token?: string | undefined;
    }, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        token?: string | undefined;
    }>, z.ZodEffects<z.ZodEffects<z.ZodObject<{
        kind: z.ZodEnum<["note" | "link" | "state" | "said" | "changed" | "did", ...("note" | "link" | "state" | "said" | "changed" | "did")[]]>;
        text: z.ZodEffects<z.ZodString, string, string>;
        more: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        ref: z.ZodOptional<z.ZodEffects<z.ZodString, string, string>>;
        takeBack: z.ZodOptional<z.ZodObject<{
            op: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            op: string;
        }, {
            op: string;
        }>>;
        session: z.ZodOptional<z.ZodString>;
        person: z.ZodOptional<z.ZodLiteral<true>>;
    }, "strip", z.ZodTypeAny, {
        kind: "note" | "link" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        person?: true | undefined;
        session?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }, {
        kind: "note" | "link" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        person?: true | undefined;
        session?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }>, {
        kind: "note" | "link" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        person?: true | undefined;
        session?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }, {
        kind: "note" | "link" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        person?: true | undefined;
        session?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }>, {
        kind: "note" | "link" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        person?: true | undefined;
        session?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }, {
        kind: "note" | "link" | "state" | "said" | "changed" | "did";
        text: string;
        ref?: string | undefined;
        person?: true | undefined;
        session?: string | undefined;
        more?: string | undefined;
        takeBack?: {
            op: string;
        } | undefined;
    }>>;
    /** 2.124.0. From a page or a server (naming its project): a step's record, after `since`; answered with `recordReadResult`. */
    readonly 'record.read': z.ZodEffects<z.ZodObject<{
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        step: z.ZodOptional<z.ZodObject<{
            module: z.ZodString;
            epic: z.ZodString;
            id: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            id: string;
            epic: string;
            module: string;
        }, {
            id: string;
            epic: string;
            module: string;
        }>>;
        since: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        since?: string | undefined;
    }, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        since?: string | undefined;
    }>, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        since?: string | undefined;
    }, {
        space?: string[] | undefined;
        step?: {
            id: string;
            epic: string;
            module: string;
        } | undefined;
        since?: string | undefined;
    }>;
    /** 2.127.0. From a server naming its project: the worktrees the host made for its spaces; answered with `checkoutsListResult`. */
    readonly 'checkouts.list': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /** 2.132.0. From a page or a server naming its project: the tree of spaces; answered with `spacesTreeResult`. */
    readonly 'spaces.tree': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /** 2.132.0. From a page or a server naming its project: the edges between spaces; answered with `spacesLinksResult`. */
    readonly 'spaces.links': z.ZodObject<{}, "strip", z.ZodTypeAny, {}, {}>;
    /** 2.132.0. From a page or a server naming its project: every space's state; answered with `spacesStatesResult`. */
    readonly 'spaces.states': z.ZodObject<{
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
    }, {
        space?: string[] | undefined;
    }>;
    /**
     * 2.132.0. From a page on the person's fresh press (theirs, no `token`), or a server for the conversation its `token`
     * names (an agent's; the project is the token's): one edit of the links (`spaceLinkCallRefusal`); answered with `spacesLinkResult`.
     */
    readonly 'spaces.link': z.ZodEffects<z.ZodObject<{
        act: z.ZodEnum<["add", "remove", "take-back", "keep", "stack", "unstack"]>;
        from: z.ZodArray<z.ZodString, "many">;
        to: z.ZodArray<z.ZodString, "many">;
        kind: z.ZodEnum<["blocks", "shares"]>;
        stacked: z.ZodOptional<z.ZodBoolean>;
        why: z.ZodOptional<z.ZodString>;
        token: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        kind: "blocks" | "shares";
        to: string[];
        act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
        from: string[];
        why?: string | undefined;
        token?: string | undefined;
        stacked?: boolean | undefined;
    }, {
        kind: "blocks" | "shares";
        to: string[];
        act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
        from: string[];
        why?: string | undefined;
        token?: string | undefined;
        stacked?: boolean | undefined;
    }>, {
        kind: "blocks" | "shares";
        to: string[];
        act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
        from: string[];
        why?: string | undefined;
        token?: string | undefined;
        stacked?: boolean | undefined;
    }, {
        kind: "blocks" | "shares";
        to: string[];
        act: "keep" | "remove" | "add" | "stack" | "take-back" | "unstack";
        from: string[];
        why?: string | undefined;
        token?: string | undefined;
        stacked?: boolean | undefined;
    }>;
    /** 2.132.0. From a page only, on the person's fresh press: a parent space's running of its sub-spaces; answered with `spacesParentResult`. */
    readonly 'spaces.parent': z.ZodObject<{
        space: z.ZodArray<z.ZodString, "many">;
        runs: z.ZodBoolean;
    }, "strip", z.ZodTypeAny, {
        space: string[];
        runs: boolean;
    }, {
        space: string[];
        runs: boolean;
    }>;
    /** 2.144.0. From a page, on the person's press: a new space in `space` (`[]`: Root), at any depth; answered with `spacesCreateResult`. */
    readonly 'spaces.create': z.ZodObject<{
        space: z.ZodArray<z.ZodString, "many">;
        name: z.ZodString;
        after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        summary: z.ZodOptional<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        space: string[];
        after?: string | null | undefined;
        summary?: string | undefined;
    }, {
        name: string;
        space: string[];
        after?: string | null | undefined;
        summary?: string | undefined;
    }>;
    /** 2.158.0. From a page or a server: one edit of a space's sections (`[]`: Root) at any depth; answered with `spacesSectionsResult`. */
    readonly 'spaces.sections': z.ZodDiscriminatedUnion<"act", [z.ZodObject<{
        act: z.ZodLiteral<"add">;
        space: z.ZodArray<z.ZodString, "many">;
        name: z.ZodString;
        after: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        space: string[];
        act: "add";
        after?: string | null | undefined;
    }, {
        name: string;
        space: string[];
        act: "add";
        after?: string | null | undefined;
    }>, z.ZodObject<{
        act: z.ZodLiteral<"rename">;
        space: z.ZodArray<z.ZodString, "many">;
        section: z.ZodString;
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        space: string[];
        act: "rename";
        section: string;
    }, {
        name: string;
        space: string[];
        act: "rename";
        section: string;
    }>, z.ZodObject<{
        act: z.ZodLiteral<"move">;
        space: z.ZodArray<z.ZodString, "many">;
        section: z.ZodString;
        after: z.ZodNullable<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        space: string[];
        after: string | null;
        act: "move";
        section: string;
    }, {
        space: string[];
        after: string | null;
        act: "move";
        section: string;
    }>, z.ZodObject<{
        act: z.ZodLiteral<"remove">;
        space: z.ZodArray<z.ZodString, "many">;
        section: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        space: string[];
        act: "remove";
        section: string;
    }, {
        space: string[];
        act: "remove";
        section: string;
    }>, z.ZodObject<{
        act: z.ZodLiteral<"place">;
        space: z.ZodArray<z.ZodString, "many">;
        child: z.ZodString;
        section: z.ZodNullable<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        space: string[];
        act: "place";
        section: string | null;
        child: string;
    }, {
        space: string[];
        act: "place";
        section: string | null;
        child: string;
    }>]>;
    /** 2.159.0. From a page or a server: a space's summary, at any depth; answered with `spacesDescribeResult`. */
    readonly 'spaces.describe': z.ZodObject<{
        space: z.ZodArray<z.ZodString, "many">;
        summary: z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>;
    }, "strip", z.ZodTypeAny, {
        space: string[];
        summary: string;
    }, {
        space: string[];
        summary: string;
    }>;
    /** 2.161.0. From a page or a server naming its project: the runs spaces started in `space` and below (`[]` or absent: Root); answered with `spacesRunsResult`. */
    readonly 'spaces.runs': z.ZodObject<{
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        everywhere: z.ZodOptional<z.ZodLiteral<true>>;
    }, "strip", z.ZodTypeAny, {
        space?: string[] | undefined;
        everywhere?: true | undefined;
    }, {
        space?: string[] | undefined;
        everywhere?: true | undefined;
    }>;
    /** 2.161.0. From a page only, on the person's fresh press (`spacePressRefusal`): cancel one waiting start; answered with `spacesUnqueueResult`. */
    readonly 'spaces.unqueue': z.ZodObject<{
        id: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
    }, {
        id: string;
    }>;
    /** 2.172.0. From a page only, on the person's press: answered with `inboxAdoptManyResult`. */
    readonly 'inbox.adoptMany': z.ZodEffects<z.ZodObject<{
        refs: z.ZodEffects<z.ZodArray<z.ZodString, "many">, string[], string[]>;
        epic: z.ZodString;
        parts: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        space: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        epic: string;
        parts: string[];
        refs: string[];
        space?: string[] | undefined;
        project?: number | undefined;
    }, {
        epic: string;
        refs: string[];
        space?: string[] | undefined;
        parts?: string[] | undefined;
        project?: number | undefined;
    }>, {
        epic: string;
        parts: string[];
        refs: string[];
        space?: string[] | undefined;
        project?: number | undefined;
    }, {
        epic: string;
        refs: string[];
        space?: string[] | undefined;
        parts?: string[] | undefined;
        project?: number | undefined;
    }>;
    /** 2.172.0. From a page only, on the person's press: answered with `inboxUntrackManyResult`. */
    readonly 'inbox.untrackMany': z.ZodObject<{
        refs: z.ZodEffects<z.ZodArray<z.ZodString, "many">, string[], string[]>;
        project: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        refs: string[];
        project?: number | undefined;
    }, {
        refs: string[];
        project?: number | undefined;
    }>;
    /** 2.205.0. From a page only: open a native view in the module's own frame; answered with `nativeOpenResult`. See `native-view.ts`. */
    readonly 'view.native.open': z.ZodObject<{
        url: z.ZodDefault<z.ZodEffects<z.ZodString, string, string>>;
        rect: z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            x: number;
            y: number;
            width: number;
            height: number;
        }, {
            x: number;
            y: number;
            width: number;
            height: number;
        }>;
    }, "strip", z.ZodTypeAny, {
        url: string;
        rect: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
    }, {
        rect: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        url?: string | undefined;
    }>;
    /** 2.205.0. From a page only: move, resize, hide or show one; answered with `nativePlaceResult`. */
    readonly 'view.native.place': z.ZodObject<{
        surface: z.ZodString;
        rect: z.ZodObject<{
            x: z.ZodNumber;
            y: z.ZodNumber;
            width: z.ZodNumber;
            height: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            x: number;
            y: number;
            width: number;
            height: number;
        }, {
            x: number;
            y: number;
            width: number;
            height: number;
        }>;
        shown: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        shown: boolean;
        rect: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        surface: string;
    }, {
        rect: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        surface: string;
        shown?: boolean | undefined;
    }>;
    /** 2.205.0. From a page only: close one; answered with `nativeCloseResult`. */
    readonly 'view.native.close': z.ZodObject<{
        surface: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        surface: string;
    }, {
        surface: string;
    }>;
};
/** The params one method takes, as a caller must construct them. */
export type MethodParams<M extends Method> = z.input<(typeof methodParams)[M]>;
/**
 * What became of a `view.goto`; all three are `ok: true`. `moved`: the reader is now looking at it. `declined`:
 * the host will not, right now. `no-such-target`: no such epic, step or ref. `navigationResult.epic` is where
 * the reader ended up, null when the host did not move or moved within the open epic.
 */
export declare const NAVIGATION_OUTCOMES: readonly ["moved", "declined", "no-such-target"];
export type NavigationOutcome = (typeof NAVIGATION_OUTCOMES)[number];
export declare const navigationResult: z.ZodObject<{
    outcome: z.ZodEnum<["moved", "declined", "no-such-target"]>;
    epic: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    epic: string | null;
    outcome: "moved" | "declined" | "no-such-target";
}, {
    outcome: "moved" | "declined" | "no-such-target";
    why?: string | undefined;
    epic?: string | null | undefined;
}>;
export type NavigationResult = z.infer<typeof navigationResult>;
/**
 * What became of a `view.fold`; all four are `ok: true`. `changed`: at least one container was folded or
 * unfolded. `unchanged`: every one was already as asked. `declined`: the host will not, right now.
 * `no-such-container`: an id is not on this kehikko, and nothing was changed.
 */
export declare const FOLD_OUTCOMES: readonly ["changed", "unchanged", "declined", "no-such-container"];
export type FoldOutcome = (typeof FOLD_OUTCOMES)[number];
/**
 * `folded` and `unfolded` are what THIS call changed, and nothing it left alone: handed back the
 * other way round (`{ fold: unfolded, unfold: folded }`) they put the canvas as it was. A caller
 * that puts things back leaves out any container whose `folded` in `context.containers` has moved
 * since, because a person moved it.
 */
export declare const foldResult: z.ZodObject<{
    outcome: z.ZodEnum<["changed", "unchanged", "declined", "no-such-container"]>;
    folded: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    unfolded: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "changed" | "unchanged" | "no-such-container";
    folded: string[];
    unfolded: string[];
}, {
    outcome: "declined" | "changed" | "unchanged" | "no-such-container";
    why?: string | undefined;
    folded?: string[] | undefined;
    unfolded?: string[] | undefined;
}>;
export type FoldResult = z.infer<typeof foldResult>;
/**
 * 2.90.0. What became of a `settings.open`. `opened`: the host shows the module's settings now, at
 * the setting named when it has one. `declined`: the host will not, right now (no press of the
 * person's, no settings declared, a `key` the module did not declare, the module not ready) and
 * `why` says so in words a person reads.
 */
export declare const SETTINGS_OPEN_OUTCOMES: readonly ["opened", "declined"];
export type SettingsOpenOutcome = (typeof SETTINGS_OPEN_OUTCOMES)[number];
export declare const settingsOpenResult: z.ZodObject<{
    outcome: z.ZodEnum<["opened", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "opened";
}, {
    outcome: "declined" | "opened";
    why?: string | undefined;
}>;
export type SettingsOpenResult = z.infer<typeof settingsOpenResult>;
/**
 * 2.58.0. What became of a `view.expand`; all four are `ok: true`. `expanded`: the container is shown
 * large now. `shrunk`: it is back in its place. `unchanged`: it already was as asked. `declined`: the
 * host will not, right now (no press of the person's, a drag in hand, the container is not on the
 * open kehikko) and `why` says so.
 */
export declare const EXPAND_OUTCOMES: readonly ["expanded", "shrunk", "unchanged", "declined"];
export type ExpandOutcome = (typeof EXPAND_OUTCOMES)[number];
export declare const expandResult: z.ZodObject<{
    outcome: z.ZodEnum<["expanded", "shrunk", "unchanged", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "unchanged" | "expanded" | "shrunk";
}, {
    outcome: "declined" | "unchanged" | "expanded" | "shrunk";
    why?: string | undefined;
}>;
export type ExpandResult = z.infer<typeof expandResult>;
/**
 * What became of a `parts.set`; all four are `ok: true`. `changed`: the list is different now. `unchanged`:
 * it already was as asked (the same name, the same place). `declined`: the host will not, and `why` says so
 * (no such epic, the list is full, not now). `no-such-part`: an `id` or an `after` names no part; nothing changed.
 */
export declare const PARTS_SET_OUTCOMES: readonly ["changed", "unchanged", "declined", "no-such-part"];
export type PartsSetOutcome = (typeof PARTS_SET_OUTCOMES)[number];
/**
 * `parts` is the epic's whole list after the call, in order, whatever the outcome (`[]` when the host
 * has no such epic to answer about). `id` is the part the call was about: for `add`, the id the host
 * made; null when nothing was. A refusal's sentence is `why`, for a person to read.
 */
export declare const partsSetResult: z.ZodObject<{
    outcome: z.ZodEnum<["changed", "unchanged", "declined", "no-such-part"]>;
    parts: z.ZodDefault<z.ZodEffects<z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        name: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        name: string;
        id: string;
    }, {
        name: string;
        id: string;
    }>, "many">, {
        name: string;
        id: string;
    }[], {
        name: string;
        id: string;
    }[]>>;
    id: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    id: string | null;
    why: string;
    parts: {
        name: string;
        id: string;
    }[];
    outcome: "declined" | "changed" | "unchanged" | "no-such-part";
}, {
    outcome: "declined" | "changed" | "unchanged" | "no-such-part";
    id?: string | null | undefined;
    why?: string | undefined;
    parts?: {
        name: string;
        id: string;
    }[] | undefined;
}>;
export type PartsSetResult = z.infer<typeof partsSetResult>;
/**
 * What became of an `activity.set`; both are `ok: true`. `taken`: the host holds the list as sent. `declined`:
 * it will not, right now (`why` says so). `taken` is how many items it holds.
 */
export declare const ACTIVITY_SET_OUTCOMES: readonly ["taken", "declined"];
export type ActivitySetOutcome = (typeof ACTIVITY_SET_OUTCOMES)[number];
export declare const activitySetResult: z.ZodObject<{
    outcome: z.ZodEnum<["taken", "declined"]>;
    taken: z.ZodDefault<z.ZodNumber>;
    why: z.ZodDefault<z.ZodString>;
    /**
     * 1.8.0. `true`: this host files each item under the project its `project` names, and holds a list that
     * carries `project` as the module's complete list across every project (an item absent from it is gone
     * wherever it was). A module may then report every project's things from one page. Absent: it does not,
     * and every item is filed under the project open now.
     */
    projects: z.ZodOptional<z.ZodBoolean>;
    /**
     * 2.142.0. `true`: this host takes a place of Root (`space: []`, `placeIsRoot`) on an item. Absent: it does not
     * (a host before 2.142.0 refuses the whole list for one), and the protocol's client leaves such a space out.
     */
    roots: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "taken";
    taken: number;
    projects?: boolean | undefined;
    roots?: boolean | undefined;
}, {
    outcome: "declined" | "taken";
    why?: string | undefined;
    projects?: boolean | undefined;
    taken?: number | undefined;
    roots?: boolean | undefined;
}>;
export type ActivitySetResult = z.infer<typeof activitySetResult>;
/**
 * 2.13.0. What became of a `location.set`; all three are `ok: true`. `taken`: `context.location` is it now
 * (or, for `null`, is cleared). `not-selected`: its change is not in `context.selection`, so the host did
 * not keep it — pick the change with `selection.set` and point again. `declined`: the host will not, right now.
 */
export declare const LOCATION_SET_OUTCOMES: readonly ["taken", "not-selected", "declined"];
export type LocationSetOutcome = (typeof LOCATION_SET_OUTCOMES)[number];
export declare const locationSetResult: z.ZodObject<{
    outcome: z.ZodEnum<["taken", "not-selected", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "taken" | "not-selected";
}, {
    outcome: "declined" | "taken" | "not-selected";
    why?: string | undefined;
}>;
export type LocationSetResult = z.infer<typeof locationSetResult>;
/**
 * 2.16.0. What became of an `address.open`; all three are `ok: true`. `shown`: a module on this kehikko
 * that shows pages has it (`context.address` is it now). `offered`: none does, and the host put the
 * address in front of the person instead — to open it in their own browser, or to add a module that
 * shows pages — so the sender does nothing more. `declined`: the host will not, right now (`why`
 * says so); the sender may fall back to what it did before, on a person's press.
 */
export declare const ADDRESS_OPEN_OUTCOMES: readonly ["shown", "offered", "declined"];
export type AddressOpenOutcome = (typeof ADDRESS_OPEN_OUTCOMES)[number];
export declare const addressOpenResult: z.ZodObject<{
    outcome: z.ZodEnum<["shown", "offered", "declined"]>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    outcome: "declined" | "shown" | "offered";
}, {
    outcome: "declined" | "shown" | "offered";
    why?: string | undefined;
}>;
export type AddressOpenResult = z.infer<typeof addressOpenResult>;
/**
 * The least an `epics.list` can answer with. `slug` is required: it is the argument to every other
 * call. `title` and `project` are optional and bounded. Every other field passes through untouched.
 * There is no bound on how many epics come back.
 */
export declare const epicSpine: z.ZodObject<{
    slug: z.ZodString;
    title: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    slug: z.ZodString;
    title: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    slug: z.ZodString;
    title: z.ZodOptional<z.ZodString>;
    project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.ZodTypeAny, "passthrough">>;
export type EpicSpine = z.infer<typeof epicSpine>;
export declare const epicsListResult: z.ZodObject<{
    epics: z.ZodArray<z.ZodObject<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.ZodTypeAny, "passthrough">>, "many">;
}, "passthrough", z.ZodTypeAny, z.objectOutputType<{
    epics: z.ZodArray<z.ZodObject<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.ZodTypeAny, "passthrough">>, "many">;
}, z.ZodTypeAny, "passthrough">, z.objectInputType<{
    epics: z.ZodArray<z.ZodObject<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, "passthrough", z.ZodTypeAny, z.objectOutputType<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.ZodTypeAny, "passthrough">, z.objectInputType<{
        slug: z.ZodString;
        title: z.ZodOptional<z.ZodString>;
        project: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.ZodTypeAny, "passthrough">>, "many">;
}, z.ZodTypeAny, "passthrough">>;
export type EpicsListResult = z.infer<typeof epicsListResult>;
/** 2.21.0. `parts.get`'s answer: the epic's parts in order, each with what the modules hold (`partsSchema`). */
export declare const partsGetResult: z.ZodObject<{
    parts: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        heading: z.ZodDefault<z.ZodString>;
        refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        picked: z.ZodDefault<z.ZodBoolean>;
        files: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
        documents: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
    }, "strip", z.ZodTypeAny, {
        id: string;
        picked: boolean;
        heading: string;
        refs: string[];
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }, {
        id: string;
        picked?: boolean | undefined;
        heading?: string | undefined;
        refs?: string[] | undefined;
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    parts: {
        id: string;
        picked: boolean;
        heading: string;
        refs: string[];
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }[];
}, {
    parts: {
        id: string;
        picked?: boolean | undefined;
        heading?: string | undefined;
        refs?: string[] | undefined;
        files?: string[] | undefined;
        documents?: string[] | undefined;
    }[];
}>;
export type PartsGetResult = z.infer<typeof partsGetResult>;
/** 2.21.0. `dispositions.get`'s answer: the project's marks, as `context.dispositions` carries them. */
export declare const dispositionsGetResult: z.ZodObject<{
    dispositions: z.ZodArray<z.ZodObject<{
        ref: z.ZodString;
        value: z.ZodEnum<["done", "wont-do", "duplicate", "superseded"]>;
        target: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        note: z.ZodDefault<z.ZodString>;
        by: z.ZodDefault<z.ZodNullable<z.ZodString>>;
        at: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, "strip", z.ZodTypeAny, {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        at: string | null;
        by: string | null;
        ref: string;
        note: string;
        target: string | null;
    }, {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        ref: string;
        at?: string | null | undefined;
        by?: string | null | undefined;
        note?: string | undefined;
        target?: string | null | undefined;
    }>, "many">;
}, "strip", z.ZodTypeAny, {
    dispositions: {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        at: string | null;
        by: string | null;
        ref: string;
        note: string;
        target: string | null;
    }[];
}, {
    dispositions: {
        value: "done" | "wont-do" | "duplicate" | "superseded";
        ref: string;
        at?: string | null | undefined;
        by?: string | null | undefined;
        note?: string | undefined;
        target?: string | null | undefined;
    }[];
}>;
export type DispositionsGetResult = z.infer<typeof dispositionsGetResult>;
/**
 * What became of a `projects.pick`; all three are `ok: true`. `picked`: `project` says which. `cancelled`: the
 * picker was closed without choosing. `declined`: the host would not ask, also its answer when it has no
 * projects. A module treats `cancelled` and `declined` alike; a host keeps its holdings out of `why`.
 */
export declare const PICK_OUTCOMES: readonly ["picked", "cancelled", "declined"];
export type PickOutcome = (typeof PICK_OUTCOMES)[number];
/**
 * One project, as a host hands it over: the same fields `context` uses for the open project.
 * `path` is absolute and resolved; `name` is what the host calls it and is never a path. `id` (2.1.0)
 * is its `PROJECT_ID`, as `context.projectId`; absent from an older host, and then the path is the key.
 */
export declare const pickedProject: z.ZodObject<{
    path: z.ZodString;
    name: z.ZodDefault<z.ZodString>;
    id: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    path: string;
    name: string;
    id?: string | undefined;
}, {
    path: string;
    name?: string | undefined;
    id?: string | undefined;
}>;
export type PickedProject = z.infer<typeof pickedProject>;
/**
 * 2.76.0. `projects.mine`'s answer: the person's projects, in the host's order, in which the asking
 * module keeps its own folder (`<project>/.kehikot/<module>/` exists). Never a project whose folder is
 * gone, never one the host only opened by itself (the unpicked home folder). Empty is a true answer:
 * the module keeps nothing in any project the person has.
 */
export declare const projectsMineResult: z.ZodObject<{
    projects: z.ZodDefault<z.ZodArray<z.ZodObject<{
        path: z.ZodString;
        name: z.ZodDefault<z.ZodString>;
        id: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        name: string;
        id?: string | undefined;
    }, {
        path: string;
        name?: string | undefined;
        id?: string | undefined;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    projects: {
        path: string;
        name: string;
        id?: string | undefined;
    }[];
}, {
    projects?: {
        path: string;
        name?: string | undefined;
        id?: string | undefined;
    }[] | undefined;
}>;
export type ProjectsMineResult = z.infer<typeof projectsMineResult>;
export declare const projectPickResult: z.ZodObject<{
    outcome: z.ZodEnum<["picked", "cancelled", "declined"]>;
    /**
     * Null unless `outcome` is `picked`, and a module should check the outcome
     * rather than the field. A host that filled this in beside `cancelled` would
     * be answering a question nobody was allowed to ask.
     */
    project: z.ZodDefault<z.ZodNullable<z.ZodObject<{
        path: z.ZodString;
        name: z.ZodDefault<z.ZodString>;
        id: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        name: string;
        id?: string | undefined;
    }, {
        path: string;
        name?: string | undefined;
        id?: string | undefined;
    }>>>;
    why: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    why: string;
    project: {
        path: string;
        name: string;
        id?: string | undefined;
    } | null;
    outcome: "picked" | "declined" | "cancelled";
}, {
    outcome: "picked" | "declined" | "cancelled";
    why?: string | undefined;
    project?: {
        path: string;
        name?: string | undefined;
        id?: string | undefined;
    } | null | undefined;
}>;
export type ProjectPickResult = z.infer<typeof projectPickResult>;
/**
 * The answers this package describes, by method. Partial: absence means UNSPECIFIED, not empty, so
 * never treat a missing schema as "expects nothing". A plain object: look up with
 * `resultSchemaFor`, never by indexing with a method name from a stranger's program.
 */
export declare const methodResults: Partial<Record<Method, z.ZodTypeAny>>;
/** The schema for one method's answer, or nothing — which means unspecified. */
export declare function resultSchemaFor(method: string): z.ZodTypeAny | undefined;
