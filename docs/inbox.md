# The person's Inbox, shown by a module (2.79.0)

A host keeps ONE record of what modules need, are doing and have said: the lists modules report
with `activity.set`, kept per project. Until 2.79.0 only the host drew it. From 2.79.0 a module's
page may draw it instead, and act on it for the person, under the capability `inbox:person`.

The record stays the host's. Modules keep reporting into it as before; agents read it with the
host's own tools. What moves is the display.

## Write to a conversation (2.209.0)

On `inbox.read`, the host may give an `inbox:person` page an item's `writeTo`, an
`AgentSessionRef` containing only `{ module, session }`. For a question, use a trusted
`question.to` under the [activity rules](activity.md). Only a relay with
`messages:as-person` may report another module's destination. For ordinary activity,
use the known reporter and `reportedSession`. Resolve migrations through the host's
own records. Verify that the resulting conversation is listed and addressable in
the item's project. Omit the field for unknown or ambiguous targets.
Never include a place token. The address identifies a recipient and grants no authority.

On the person's press, pass `writeTo` unchanged as `inbox.say.to` with their message
and, for an item in `elsewhere`, that project's id as `project`. The host checks the
destination again on send. Offer a separate message per distinct project, module and
session, even when there is no question. Sending neither answers nor dismisses an item.
Use `inbox.answer` for a question.

Older pages ignore the field. If it is absent (including on older hosts) or malformed,
omit the write action. Never infer an address from an item id or from `asks.thread`.
Compare thread keys only for grouping. Never parse or display them.

## The methods

All of them are page methods: asked through the frame (`ask`), answered by the host's page.

| Method | Params | Answer |
| --- | --- | --- |
| `inbox.read` | `{}` | `inboxReadResult`: `rev`, `items`, `next`, `elsewhere`, `earlier`, `muted` |
| `inbox.log` | `{ scope?, offset?, limit? }` | `inboxLogResult`: Earlier, newest first |
| `inbox.act` | `{ do: 'seen' \| 'dismiss' \| 'forget' \| 'seen-all', keys?, scope?, project? }` | `inboxActResult` |
| `inbox.answer` | `{ module, id, choice? \| answer?, project? }` | `inboxAnswerResult` for host questions and agent questions with `asks.answerHere` |
| `inbox.say` | `{ to: { module, session }, body, project? }` | `inboxSayResult` on the person's press |
| `inbox.open` | `{ module, id, project?, target?: "action" }` | `inboxOpenResult` |
| `inbox.use` | `{ module, use }` | `inboxUseResult` |
| `inbox.adoption` (2.88.0) | `{ module, id, project? }` | `inboxAdoptionResult`: the item, epics, suggestion, conversations, agent, proposal |
| `inbox.adopt` (2.88.0) | `{ module, id, epic, parts?, project? }` | `inboxAdoptResult` |
| `inbox.adoptWith` (2.88.0) | `{ module, id, project? }` | `inboxAdoptWithResult` |
| `inbox.untrack` (2.88.0) | `{ module, id, project? }` | `inboxUntrackResult` |
| `inbox.undo` (2.88.0) | `{ module, id, project? }` | `inboxUndoResult`; of a batch act's item (2.172.0), the whole act |
| `inbox.adoptMany` (2.172.0) | `{ refs, epic, parts?, space?, project? }` | `inboxBatchResult`: `changed`, `act`, `said`, `left` |
| `inbox.untrackMany` (2.172.0) | `{ refs, project? }` | `inboxBatchResult` |
| `inbox.notices`, `inbox.noticeAct`, `inbox.noticeWrite`, `inbox.noticeReply`, `inbox.noticeUse` (2.114.0) | see [notices](notices.md) | the project's notice board |

Every string in an answer is text. A page never renders a label, a place or a question as markup or
a link, and never opens a URL from one.

## Only the person's

These are the person's acts, so:

- **Never a server's.** None is in `SERVER_METHODS`; `serverAskSchema` refuses every one
  (`PERSON_METHODS`).
- **Never an agent's.** A host offers no tool that sees, dismisses, forgets or answers for them.
- **On the person's press.** A host answers every act but reading and `seen` only while the person's
  press in the frame is fresh (`actNeedsPress`), and says `declined` otherwise. The one exception is
  `inbox.open` for the item a `next` named, for `INBOX_NEXT_MS` after the host sent it: the person's
  press was the host's shortcut.

## Items that take the person somewhere (2.87.0)

An item may carry `go: { label? }`: its primary action is to take the person to its place. A host
sets it on an agent's offer — an agent that wants to show the person something they did not ask to
see files an item ("the failing test is in the auth epic, part 3") instead of moving the view.

- A page draws it as a primary button beside dismiss: `go.label` when given (text), else
  `INBOX_GO_LABEL` ("Take me there"). A one-line view makes it the press action.
- Pressing it is `inbox.open`, on the person's fresh press as ever. No new act: the host goes there as
  an agent's `jump` would (kehikko, epic, parts, step), leaves a Go back mark that restores where the
  person was, and closes the item — an offer is done once taken.
- Dismiss works as for any item.

## Reviews and step decisions (2.212.0)

When an item advertises `action`, offer **Open review** for `review` or **Open task**
for `external`. On a fresh press call `inbox.open` with `target: 'action'`. The host
checks that the item still offers the action and resolves its destination. The
Next shortcut never authorizes this action. Omit the target to visit the owning
space, using the full `place.space` path for its label. Adoption and opening
either destination leave the requirement outstanding. Older hosts omit `action`.

A Journey decision uses `question.text` for the gate title and `detail` for context.
Use the existing `inbox.answer` on a fresh press. A saved `question.answered`
can appear without a conversation. Show `question.delivery` when supplied,
including after reload. `pending` means the agent still needs to receive the
saved answer and `delivered` means it reached the agent. Neither calls for
another reply. An absent status makes no promise about delivery.

## Answering questions in the Inbox (2.208.0)

Show the full text of each question. When `asks.answerHere` is true and there is no
answer yet, offer the indicated choices and a text field even when choices exist.
Send only on a press. A sent answer dismisses that item. Keep a declined draft
and show the reason. Older hosts omit the flag, so keep Go to it available.
The host's own questions continue to use `question`.

- After Go to it the host clears the items of that conversation that were open when the person pressed,
  once the module's page landed (`kehikot.landed`). A page on 2.120.0+ answers within `LAND_WITHIN_MS` (4 s; `none` if
  it cannot find its conversation) and the host waits `LANDED_WAIT_MS` (5 s): silence from such a page means it did not
  land (`none`), never "opened". Only a page before 2.120.0, which cannot answer, counts as opened by silence
  (`landedWaitFor`).

## Who says an item, and where it is

`by` is the module's registered name with no words added: "Queue", not "Queue says". A page adds its
own words. A host before 2.112.0 may end it with " says".

From 2.112.0 an item may also carry (`INBOX_ITEM_FIELD_SINCE`):

- `icon`: the icon of the module that says it, spelled as in its manifest (`MODULE_ICONS`, icon.ts): a
  key, never a path or a URL. A page draws a key it does not know, or none, as its own neutral icon.
- `place`: `{ space?, kehikko? }`, where it is in pieces. `space` is the path of the space, root first,
  as `[{ id, name }]` (`spacePathSchema`; a page draws the names, `spaceSaid`); `kehikko` is the
  kehikko's name. Each is absent when the item names none.

`where` is said as before, and a page falls back to it when `place` is absent. Each is dropped, not
fatal, when it does not parse. Going there is still `inbox.open`: nothing here is an address.

From 2.113.0 a row of Earlier (`inboxLogRowSchema`, `INBOX_LOG_ROW_FIELD_SINCE`) carries the same `place`
and `icon`. Each is absent from an older host, and on a row a host kept before it kept them.

## How fresh an item is (2.113.0)

An item may carry:

- `heard`: when the module that says it last reported its list for that project, ms since the epoch, as
  `entered` is.
- `quiet: true`: that module is not running or not answering now, so the item may be out of date.

A quiet item is **not closed**: a module's work can outlive its server. A host keeps it listed, and a page
keeps its state and actions. A page says it in words, never by colour alone: "last heard 14:05, not
running"; with no `heard`, "not running, may be out of date".

Neither field means the work ended, and neither does its absence: an item ends when its module says so,
when it leaves the list, or by the person's act. No `quiet` is no claim that the module is running (a host
before 2.113.0 sends neither). Each is dropped, not fatal, when it does not parse. No act changes and
nothing sets either: they are the host's reading.

## Adopting an item no epic names (2.88.0)

A tracker item about a ref the person is author, assignee or reviewer of, which no epic of the project
names — a change made by hand or by an agent outside Kehikot — comes with `adoptable: true`. A page may
offer:

- **Add to <epic>** in one press when `inbox.adoption`'s `suggested.sure` (the only epic whose other refs
  or tracker source match its repository or branch), and **Another epic…** — a picker of `epics` and
  their parts — otherwise. Either is `inbox.adopt`. A host never adopts by itself.
- **Adopt with <agent>…** when `agent` is set — the primary action whenever it is: `inbox.adoptWith`
  opens the host's dialog, where that agent is started on the item (`agent.tasks`, services.md) and
  proposes a place; the person confirms there in one press. Since 2.91.0 `agent` is the primary agent
  of the person's kehikko, or its only agent module. With `agent` null and two or more `taskAgents`
  (none primary): **Adopt with an agent…** — the host asks which first, and that one becomes the
  kehikko's primary agent. With `agentsToUpdate`: **Update <name>…** — `inbox.adoptWith` takes the
  person to that module's update. With `taskAgents` empty and nothing to update: **Add an agent
  module…** — `inbox.adoptWith` opens the host's module list. The picker stays a secondary choice.
- **Don't track this**: `inbox.untrack`. The host tells nothing more about that ref in this project.
- **Undo**: `inbox.undo`, after either, while the item's `after.undo` says it can.

### Several at once (2.172.0)

A page that holds a list — every reference a filtered list shows — acts on all of it in one press:
**Move to <space>** is `inbox.adoptMany`, **Don't track these** is `inbox.untrackMany`. Each names its own
refs, up to `LIMITS.BATCH_REFS` (500), never through the canvas selection, whose `LIMITS.REFS` (32) is
for what is picked out, not for what is acted on.

- `inbox.adoptMany` files every ref in one space. A ref another space files is **moved**: that space's
  claim is dropped and the ref is filed in the new one. A ref already filed there is left as it is.
- `inbox.untrackMany` tells nothing more about each ref, as `inbox.untrack` does one.
- The act is **one** Inbox item, named in the answer (`act`); its `inbox.undo` puts every ref back where
  it was before — in its old space, unfiled, or tracked again. One press is one act: a press already spent
  on an act does not back a second one.
- A host that cannot do it declines it whole and changes nothing; a ref it could not act on is in `left`
  with why, and the rest are done.

On `inbox.adopt` the host writes the ref into the epic (and parts) through its one writer of epics, and
brings along every conversation that confidently worked on it (`created`, `pushed`, `branch`:
`confidentMatch`) and is filed under no place — through the agent module that runs it
(`conversations.finder`). A weak match (`mentioned`, `folder`) is never brought; one filed under another
place is never moved and is said instead. The item then carries `after.said` ("Added to Auth · its
Claude Code conversation came along"), and Undo takes back the ref and those conversations' places.

The page is shown titles and reasons only, never a conversation's content.

## The notice board (2.114.0)

A page may show the project's notice board in a Notices section ([notices](notices.md)). A notice is not an
Inbox item: no sound, not counted. The one exception is an item with `notice: { id, rev }`: its author
proposes to make that notice permanent. A page draws the notice's whole text with Keep and Decline
(`inbox.noticeAct` with that `rev`).

## `kehikot.inbox`

Host → module, only to a frame whose manifest declares `inbox:person`:

- `{ kind: 'changed', rev }`: the record is not what the page last read. Read it again.
- `{ kind: 'next', rev, next }`: the person pressed the host's shortcut for the next thing that needs
  them. Go to `next` with `inbox.open` and show it; `next: null` means nothing needs them.

`next`, here and in `inbox.read`, is `{ module, id, project? }` (`inboxNextKeySchema`). `project`
(2.112.0, `INBOX_NEXT_FIELD_SINCE`) is the number of another of the person's projects when the item is
in one: hand it to `inbox.open` as it is. Absent is the project the frame stands in, and what a host
before 2.112.0 always says; a page before it drops it. The keys `inbox.act` takes carry none: its own
`project` says it.

`onInbox` on `connect`, `hostStore` and `useHost` hands both to the page.

## An older host

A host before 2.79.0 answers none of these (`host-too-old` where it knows to say so) and draws the
Inbox itself. A module that shows the Inbox should say so plainly and draw nothing it cannot read.
