# Content changes

How a container is told that the material it shows has changed, and how a module reports a change of its own.

This is the reasoning, not the reference: the shapes themselves, with their bounds, are in the source and show on hover. The first half is the overview that used to be in the README; the second half is the note that used to stand above each symbol in the source, under that symbol's name.

Back to the [index](README.md).

## Overview

### When what a container shows has changed

A step gains a ref, a journey is edited, an epic's text is rewritten — by a
person, by an agent through a module's MCP door, or by an edit to the project's
files. A container that loaded the epic when it opened would go on showing the
old material until the window was reloaded. `context.content` says what
changed, and a module that re-reads on it says `reacts: ['content']`. The shapes
are in `src/content.ts`.

```ts
// context.content: [{ source: 'host' | '<module id>', epic: '<slug>' | null, at }]
// the last change per source and epic, for the open project

// a string that moves only when material this container shows changed
const stamp = contentStamp(context.content, {
  sources: [CONTENT_HOST, CONTENT_STEPS],   // the host's epics, and any module's steps (2.21.0)
  epic: context.epic,
})
useEffect(() => { reread() }, [stamp])

// after this module's own write has landed
await request('content.changed', { epic: 'modes-are-modules' })
```

- **The signal, not the material.** The context says whose material changed
  and for which epic; the module re-reads it through the door it already reads
  by — `steps.list`, `epic.get`, its own server.
- **Sources**: `CONTENT_HOST` (`'host'`) is the epics the host keeps, which is
  what `epics.list` and `epic.get` answer from. `CONTENT_STEPS` (`'steps'`,
  2.21.0) is an epic's steps, whoever provides them: a host announces it beside
  the module's id whenever a module that provides steps (`declares.provides`)
  reports a change or rewrites its `steps.json`, so a reader of `steps.list`
  follows one source and names no provider. Anything else is the id of the
  module that keeps the material. `epic: null` means the host
  could not tell which epic — an edited file holding several — and counts for
  any.
- **A list, not the latest**: a host may fold two changes into one broadcast,
  and "the latest change" would lose the first. `contentStamp` compares only
  the entries for what a container shows.
- **Reporting**: `content.changed` (capability `content:report`) is a module
  saying its own material changed. The host names the source — it knows who is
  asking — and tells every container in the project, the caller's included. A
  host also announces its own epic writes, and edits it sees made to the
  project's files, so a write from a module's server process is heard without
  the page reporting it.
- **Re-reading well**: re-read the one epic, not everything. Keep the reader's
  scroll position, their selection and whatever they had folded open — the
  material moved, the reader did not. Let a burst land as one read: the stamp
  is one string however many broadcasts carried it, and a read still in flight
  when it moves again needs one more read after it, not one per change.

## Notes by symbol

### `src/content.ts`

#### About `src/content.ts`

Content: the material a container shows for an epic changed.

A step gains a ref, a journey is edited, an epic's text is rewritten — by a
person in a page, by an agent through a module's MCP door, or by somebody
editing the project's files. Before this, every open container kept what it
loaded when the epic was opened, and the only way to see the change was to
reload the window.

##### The signal travels, the material does not

The same split as `trackerSignalSchema`: the context says THAT something
changed, whose it was and for which epic, and the module re-reads the
material through the door it already reads it by — `steps.list`, `epic.get`,
its own server. Nothing here carries a journey or an epic's text.

##### Why a list and not the latest change

Context is broadcast whole, and a host may fold two changes into one
broadcast. A single "latest change" would then lose the first of them — an
epic edit hidden behind the journey edit that followed it — and the module
showing epics would never hear. So the host keeps the last instant per
`(source, epic)` and sends them all, and a module compares only the entries
for what it shows. `contentStamp` does that comparison.

#### `CONTENT_HOST`

Whose material changed, when it is the host's own: the epics it keeps, which
is what `epics.list`, `epic.get` and `steps.list` answer from. Every other
source is a module id, and a module id always has a dot in it by convention,
so the two do not meet.

#### `CONTENT_STEPS`

2.21.0. Before it, a module showing an epic's steps followed `'kehikot.journeys'`
by name, because that was the one module whose file a host read steps from. Steps
are now published by any module (`steps.json`, see [plans](plans.md)), and a
reader cannot list every module that might provide them. So the host says it
once: a change by any steps provider is also a change of `CONTENT_STEPS` for the
same epic (or for none, when the host saw a file move and cannot tell which
epic). An older host never sends it; a module that must also work there keeps
the provider's id beside it in `sources` until it can drop it.

#### `CONTENT_STEP_STATUS`

2.119.0. `'step-status'`: what `steps.status` answers for an epic may have
changed. Nothing of a step's status is stored, so there is no file to watch:
the host moves this source when any of its inputs moves — a plan, a start of a
conversation for a step, what an agent module reports of a conversation, the
tracker reading — at most once a second for a project, with `epic: null` when
it cannot tell which epic. A reader re-reads `steps.status` on a change.

#### `CONTENT_STEP_RECORD`

2.124.0. `'step-record'`: a step's record has new rows. The host moves it with
the step's `epic` whenever it adds a row (a module's `record.add`, or its own
`state` rows), at most once a second for a project. A reader re-reads
`record.read` with `since` its last row's `at`. See [a step's record](step-record.md).

#### `CONTENT_MESSAGES`

2.146.0. `'messages'`: a project's messages between agent sessions changed —
one was sent, or the person cleared them — so what `messages.mine` answers may
be different. `epic` is null. The host moves it wherever it tells its own page
the same, at most once a second for a project, and says only that there is
something to re-read, never what a message says. A reader of `messages.mine`
re-reads on a different `contentStamp(content, { sources: [CONTENT_MESSAGES] })`
instead of polling. An older host never sends it.

### News

2.146.0. Re-read on a push, never on a timer. The host already pushes every
module one stream of news over the connection that carries its context: a
topic and when it last moved (its revision), never the data. A topic is a
`context.content` source — the host's own (`CONTENT_HOST`, `CONTENT_MESSAGES`,
`CONTENT_SPACES`, `CONTENT_STEPS`, `CONTENT_STEP_STATUS`,
`CONTENT_STEP_RECORD`), or a module's id for what that module said changed
with `content.changed` — or `NEWS_TRACKER`, the tracker reading
(`context.tracker.at`). A module subscribes with `reacts: ['content']` (and
`'tracker'`).

- The host moves a topic where the write happens: its one writer of each
  thing, or a module's own `content.changed`. It is never discovered by
  re-reading on a timer.
- Revisions live in the host's memory only. They start fresh when the host
  starts, and nothing is written per event: no log, no file, no row. A module
  re-reads once when it (re)connects, which its own first read already is.
- `newsStamp(context, { topics, epic? })` is the print of the topics a module
  shows; `NewsReader` (framework-free) or `useNews(stamp, visible, read)`
  (`kehikot-module-protocol/client/react`) calls `read` when that print
  moved, at most once per burst (`NEWS_COALESCE_MS`, 50 ms), and not while
  the page is hidden: a hidden page reads once when it is shown, if anything
  moved meanwhile.
- **A module's server (2.179.0)** follows the same news on `GET /host/news`
  with `followNews` (`kehikot-module-protocol/serve`): one SSE stream from the
  module to the host, opened with the module's id and a pass it minted (the
  host asks the module whether it minted it, as for `/host/server-ask`), each
  topic held to the methods of it the module declares (`newsTopicMethods`).
  The host's own topics join the content sources: `inbox`, `notices`,
  `orchestration`, and, for every project at once, `projects` and `registry`.
- **The wire.** `event: hello` once (`boot`, `seq`, each topic's revision
  `<boot>.<n>`), then `event: moved` (`topic`, `rev`, `epic?`, `seq`, `after`)
  gathered over 50 ms, and `: beat` every 25 s. `after` is the `seq` of the
  event before it on the same feed: a follower that sees another one missed
  something and opens the feed again with `since` and `boot`.
- **Nothing lost silently.** On `since` of the same boot, the host replays the
  moves after it from a ring of the last `NEWS_KEPT` (512) moves and says
  `replayed: true`; past the ring, or on a new boot, it says `replayed: false`
  and the follower reads each topic once. The ring, like the revisions, is in
  memory only and bounded: nothing is written per move, and a host restart
  starts a new boot with nothing kept. That is still "no log".
- **Push is never the only way.** `followNews`, `NewsReader` and `useNews`
  read on a slow safety clock (`NEWS_SAFETY_MS`, 3 min, on by default). The
  server follower asks the revisions first (`once=1`, one request): a topic
  that moved with no news of it reaching the feed is a catch, logged `BUG:`
  and counted in `state().caught`. A healthy run has none.
- **An older host** answers `/host/news` with 404; `followNews` then runs
  `fallback.read` every `fallback.everyMs`, the module's interval from before,
  on a line with `// kehikot-polling: allow fallback for hosts before 2.179.0`.
- **Facts go the other way.** A module tells the host that one of its agent
  sessions' place or facts moved with `content.changed` `{ topic: 'facts',
  token }`; the host reads that session once, and otherwise only on its
  10-minute safety net, instead of every minute.
- `NEWS_FOR_METHOD` names the topic of every method whose answer the host
  pushes news of. `bun run check:polling <module dir>` fails a module whose
  own sources ask one of them on a repeating timer (`setInterval`); a timer
  with a real reason says it on its line: `// kehikot-polling: allow <reason>`.
- **`check:polling` v2 (2.179.0), report-only.** Every repeating timer —
  `setInterval(`, a `setTimeout(` whose callback schedules its own function
  again, `refetchInterval:` — needs `// kehikot-polling: allow <reason>` on its
  line or the line above, the reason naming the outside source (git, gh, lsof,
  a transcript, a fallback, a safety net). One that asks a `NEWS_FOR_METHOD`
  method inside its callback is reported even with a reason. Sources only, not
  bundles: a file with Bun's `// @bun` banner (after a `#!` line too), a
  `// node_modules/…` path comment or a bundler helper (`__toESM`,
  `__accessProp`, …) near its top is read by neither this report nor the rule
  above. It prints and counts in this release; a later release fails.

#### `contentChangeSchema`

One source's last change for one epic.

`source` is `CONTENT_HOST` or the id of the module whose material it is —
the module that keeps it, not the one that happened to notice. `epic` is the
epic it changed for, or null when the host cannot tell: an outside edit to a
file holding every epic's journeys says which module's folder moved and
nothing finer. A reader takes null as "any epic of this source".

#### `contentSignalSchema`

What travels in the context: the last change per `(source, epic)` for the
open project, newest kept when there are more than `LIMITS.CONTENT`.

`[]` is the honest default — nothing has changed since the host began
keeping count — and is also what a host that has never heard of content
changes says. An entry dropped for the bound is the oldest, and does not
move a module's stamp (2.154.1) until every entry it follows has been
dropped; that, or a host starting again with an empty list, costs one
re-read it did not need, never a change.

#### `contentStamp`

A string that moves when, and only when, material this container shows has
changed: compare it with the one from the last context and re-read on a
difference. In React it is an effect dependency.

`sources` are whose material the container shows — a page drawing an epic's
steps under a journey names `[CONTENT_HOST, 'kehikot.journeys']` — and
`epic` is the one it has open, or null for a container that shows every
epic's. An entry with `epic: null` counts for any epic.

It is the newest matching change — its instant, with every matching entry
at that instant — not the list of them (2.154.1). Other modules' news
pushing an older matching change out of the bounded list leaves it where it
is; before, every such drop moved it and re-read material that had not
changed.

Re-read the one epic, keep the reader's scroll, selection and whatever they
had folded open, and let a burst land as one read: the stamp is the same
string however many broadcasts carried it.
