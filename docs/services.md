# Services (2.81.0, 2.83.0, 2.85.0, 2.86.0, 2.88.0, 2.116.0, 2.126.0)

One module PROVIDES a service; others CONSUME it; neither names the other. A consumer never hard-codes
a provider's id, name, program path or tool names, and a provider never knows who consumes it. What
connects them is a service NAME and the DESCRIPTOR whose shape the protocol gives for that name.

Shapes and readers: `src/services.ts`.

## The provider

At the top level of its manifest (`services`, so a host before 2.81.0 ignores it and runs the module):

```ts
services: {
  'work.queue': {
    name: 'Queue',
    run: { test: "'/…/bin/runner' run --kind verify -- {command}", build: "'/…/bin/runner' run --kind build -- {command}" },
    cli: '/…/bin/runner',
    tool: 'queue_run',
    direct: 'KEHIKOT_DIRECT=1',
    marks: ['"$@"; c=$?'],
  },
}
```

- A known service's descriptor must parse with its schema (`SERVICES[name].schema`); if one does not,
  the whole field is dropped and the module still runs. A service this package does not know is carried
  as it came.
- The provider fills in what only it knows — its own program's path, its tools — when it serves its
  manifest. Those words live only there.

## The host: `services.find`

`services.find { service, kehikko? }`, under **`services:read`**, from a module's server
(`SERVER_METHODS`, naming no project, or the project the question names) or its page:

- answers `{ providers: [{ module, name, descriptor, placed }] }` (`servicesFindResult`): the modules
  that provide the service and are **in use** — registered with this host and answering, as its last
  look at the modules found them — with the descriptor as the manifest says it;
- `placed` says whether the provider is placed on the kehikko asked about (`null` when none was asked),
  and placed ones come first. A machine-wide service such as `work.queue` is in use whatever is placed;
  a consumer that cares about the kehikko reads `placed`;
- empty when nothing provides it. A host before 2.81.0 answers `host-too-old`; the consumer does without.

## The consumer

```ts
import { askHost } from 'kehikot-module-protocol/serve'
import { WORK_QUEUE, providerOf, workQueueSaid } from 'kehikot-module-protocol'

const found = await askHost('services.find', { service: WORK_QUEUE }, { module: ID })
const queue = found.ok ? providerOf(WORK_QUEUE, found.data.providers) : null
if (queue) say(workQueueSaid(queue.descriptor, 'test', command))
```

`providerOf(service, providers)` is the first provider whose descriptor parses with the service's schema.
Every word the consumer says about the provider comes from that descriptor.

## The services

| Service | Descriptor | What it is |
| --- | --- | --- |
| `work.queue` | `workQueueSchema` | Runs heavy work — tests, typechecks, builds, big installs — in turn. |
| `document.proposals` | `documentProposalsSchema` | A document per epic that takes edits only as proposals (2.83.0). |
| `review.drafts` | `reviewDraftsSchema` | The person's draft review of a change; takes comments and a proposed review (2.83.0). |
| `checklist.holder` | `checklistHolderSchema` | The person's checklists, held against work; takes an answer to an item (2.83.0). |
| `work.status` | `workStatusSchema` | The stage of work, by its issue (2.83.0). |
| `diagram.writer` | `diagramWriterSchema` | Diagrams an agent writes, per epic, with one tool (2.83.0). |
| `page.viewer` | `pageViewerSchema` | Shows web pages on the kehikko; opens an address an agent hands it (2.85.0). |
| `cue.targets` | `cueTargetsSchema` | Tools a narrated walk-through may cue, with what each takes and the tool that checks a cue (2.85.0). |
| `module.folders` | `moduleFoldersSchema` | The folders a module owns under `.kehikot/`, each with what is in it (2.85.0). |
| `steps.brief` | `stepsBriefSchema` | What an agent asked to do one step of the module's plan is told, built from the plan alone; asked only by the host (2.123.0). |
| `checkouts.keeper` | `checkoutsKeeperSchema` | The one module that removes worktrees Kehikot made, when safe, on the host's ask or by its own rule; and says what each worktree takes (2.127.0). See [worktrees](checkouts.md). |

### `work.queue`

- `name`: what it is called where it is told about. Say this, never your own word for it.
- `run`: per kind of work it takes (`WORK_KINDS`: `test`, `typecheck`, `build`, `install`), a shell line
  with `{command}` (`WORK_COMMAND`) where the command goes, run from the command's own folder. A kind not
  listed is not taken. `workRunLine` fills one in; `workQueueSaid` says it in one sentence.
- `cli`: its program, a path a shell can run, for a session whose tools are gone (an agent module's
  restart notes).
- `tool`: the MCP tool an agent calls instead of the shell.
- `direct`: what in front of a command runs it directly after all (a guard's words).
- `marks`: text in an ancestor's command line of one of its own runs, so a consumer watching processes
  does not flag work already in turn.
- `wants` (2.86.0, optional): which runs started outside it the provider wants flagged, per kind of
  work: `{ minCpu?, sustainedSeconds?, wholeSuiteOnly? }` (`workWantSchema`).
  - `minCpu` (percent of one core) held for `sustainedSeconds`: a short spike or a light run is not
    flagged.
  - `wholeSuiteOnly`, for tests: only a run of the whole suite (`wholeSuite`: no file arguments, only
    folders, no name filter — `bun test`, `vitest run`), never `bun test a.test.ts`.
  - A kind left out is not flagged (an install that is network-bound and quick). With no `wants` at all,
    every kind in `run` is, under `WORK_WANT_DEFAULTS` (80% for 20 s; tests as whole suites only).

  A consumer tracks each process's CPU over time and asks `wantsQueued(queue, { kind, command, cpu,
  seconds })` — `cpu` the least it used over the last `seconds` — and flags only on `true`.
  `workWant(queue, kind)` gives the rule with its defaults, for the `minCpu` to track against:

  ```ts
  const want = workWant(queue, kind)              // null: never flag this kind
  const streak = heldSince(pid, want.minCpu)      // the consumer's own samples
  if (wantsQueued(queue, { kind, command, cpu: streak.least, seconds: streak.seconds })) flag()
  ```

## Calling a provider (2.83.0)

A service whose consumers CALL the provider names, in its descriptor, the provider's tools (`serviceTool`:
a name on its MCP door) or routes (`servicePath`: `/api/…` on its own origin). The consumer calls them
through the module id `services.find` answered — never one it spells:

```ts
import { callServiceTool, findService } from 'kehikot-module-protocol/serve'
import { DOCUMENT_PROPOSALS } from 'kehikot-module-protocol'

const found = await findService(DOCUMENT_PROPOSALS, { module: ID, project, kehikko })
if (!found.ok) return say(`No document here takes proposals: ${found.why}`)
const { module, name, descriptor } = found.provider
const filed = await callServiceTool(module, descriptor.tools.propose, { project, epic, find, replace, why }, { from: ID })
```

What each operation is called with, and answers, is in the service's schema comment in `src/services.ts`;
the provider keeps its tools' arguments to that.

### Who calls

Both `callServiceTool` and `fetchService` send the caller's id (`SERVICE_CALLER_HEADER`) and a pass it
minted (`SERVICE_PASS_HEADER`). A provider that takes something only from another module's server — not
from an agent at its MCP door, not from a page — checks it with `vouchCaller(request.headers)`: that asks
the named module at its REGISTERED origin (`SERVER_PASS_PATH`) whether it minted the pass, the proof a
host already takes for a server's question. No secret is shared through the disk, and a provider never
needs to know which module that is. `review.drafts`'s `send` is such a route.

### The 2.83.0 services

- `document.proposals`: `name`; `root`, the document's folder for an epic relative to the project with
  `{epic}` in it (`documentRoot(d, epic)`; `documentsFolder(d)` is the folder every epic's is under);
  `main`, its main file relative to `root`; `tools.sections` (`{ project, epic }` → JSON
  `[{ path, title, level, from, to }]`, path relative to the project), `tools.source` (`{ project, epic,
  file? }` → the file's text), `tools.propose` (`{ project, epic, file?, find, replace, why, agent?,
  group? }`), `tools.proposals` (`{ project, epic }` → pending and lately answered proposals).
- `review.drafts`: `name`; `tools.comment` (`{ project, change, path, line, start_line?, side, body,
  meta? }`), `tools.propose` (`{ project, change, run, summary, verdict, door, uiux, pathToSuccess }`),
  `tools.drop` (`{ project, change, run }`); `send?`, `POST { project, change, run }` from a vouched
  module server.
- `checklist.holder`: `name`; `tools.list` (`{ project, checklist?, ref? }`), `tools.create` (`{ project,
  name, agent }`), `tools.add` (`{ project, checklist, text, agent }`), `tools.hold` (`{ project,
  checklist, ref, agent }`), `tools.check` (`{ project, checklist, item, ref, state, note, agent }`).
  The list's print is in the schema comment.
- `work.status`: `name`; `jobs`, `GET <jobs>?ref=<ref>&projectPath=<abs>` → `{ jobs }` (`workJobsIn`).
  A consumer says "<name>: <stage>".
- `diagram.writer`: `name`; `tool`, what an agent calls to write one; `kinds` (`sequence`, `graph`).

### The 2.85.0 services

- `page.viewer`: `name`; `tool`, called with `{ url }`, opens that address. A consumer that would tell an
  agent "open it in the page viewer" says "open it in <name>" and, with no provider, says nothing of the
  kind. A page opens an address through the host (`address.open`), not through this.
- `cue.targets`: `name`; `cues`, each `{ tool, says, args, reader?, stop }` — the tool a cue calls, what
  it shows, each argument's name and what it takes, the read-only tool that lists the values that hold,
  and whether calling it with no arguments takes down what the cues put up. A cue calls one as
  `<module>.<tool>(<arg>=<value>, …)`, `<module>` being the id `services.find` answered. The module that
  writes walk-throughs finds the providers placed on a kehikko and hands its agent what they take.
- `module.folders`: `name`; `folders`, each `{ folder, says, derived }` — one name directly under
  `.kehikot/` (`KEHIKOT_FOLDER`), what is in it, and whether it is a cache rebuilt from elsewhere (a data
  history leaves it out). The provider is that folder's only writer. `foldersOwned(providers)` maps
  each folder to its owner. A module that shows the project's files names a file's owner from this, and
  says "the <folder> module" for a folder nobody in use declares.
- `checklist.holder` gains `formats: ['json']`: its `list` tool then also takes `format: 'json'` and
  answers `checklistListsJson` (no `checklist`) or `checklistJson` (with one); read either with
  `checklistJsonIn(shape, text)`. A consumer asks for JSON only when `holderTakesJson(descriptor)`.

### The person's standing checklist, from another module's page (2.190.0)

`checklist.holder` gains `forRef: { read, answer }`, two routes on the provider's own origin, for a module
whose page shows one change and lets the person go through their checklist beside it.

- `GET <read>?project=<abs>&ref=<ref>&type=<issue|mr|pr>` answers `checklistForRef`: the ONE standing
  checklist the person chose for that type, each line as it stands for the ref, `working` and `blocked`
  included. `standing` is null when none is chosen; `why` says so and how to make one, in the provider's words.
- `POST <answer>` with `checklistAnswerParams` answers `checklistForRef` as it is afterwards.

**Who answered is judged by where the call came in, never by a field.** The holder records the answer as the
person's, pressed in the module `vouchCaller` proved, and takes it nowhere else: not at its MCP door, not from
a page. `vouchCaller` proves the module, not the person, so the consumer does its half: its server posts an
answer only from a route held to its own page's ticket, and it has no tool that reaches that route.

Re-read when the ref shown changes and when `context.content` says the provider moved (`contentStamp` with the
id `services.find` answered as the source); never on a timer.

### A skill that needs a service (2.85.0)

A skill's `needs` takes `{ service: '<name>' }`: met by a module on the kehikko whose manifest provides
that service (`services`). `meetsNeed` reads `ProvidingManifest.services`; `needSaid` says it from the
service's `says`. A host before 2.85.0 carries the need and never meets it, so the skill does not load
there (`skills.needs.service` in `DECLARATION_SINCE`).

### Where a session is filed: `sessions.placeOf` (2.85.0)

Not a service but a host method, under **`sessions:place`**, from a module's server about one project
(`SERVER_PROJECT_METHODS`): `sessions.placeOf { session }` answers `{ place: { epic, parts, kehikko } |
null }` for the agent session with that id, from the records the host already reads for its door (the
modules that issued place tokens in the project, at `RECORDED_PLACE_PATH`). A module whose work is
started from a session uses it instead of reading the agent module's own folder. 2.144.0: the place also
says `space`, the whole path of ids at any depth (`[]`: Root); `placeOfSpace(place)` reads it, falling back
to the epic and parts from an older host.

## Adding a service

An entry in `SERVICES` with its `says` and its `schema`, the readers it needs, a row here, and a minor
version. Nothing changes in a host: it carries the descriptor and answers `services.find` for any name.
A service whose operation a module may have called THROUGH the host gets an entry in `SERVICE_OPS` too
(below); without one it is closed.

## A call through the host: `services.call` (2.116.0)

A module asks the host for one operation of a service, by the service's name and the operation's. Only the
host answers; it relays to the provider the person has in use, and the caller never learns which module
that is, or where, unless the service's own answer says it.

`services.call { service, op, body, token? }`, under **`services:call`**, from a page or a server
(`servicesCallParams`), answered `{ outcome, why, answer }` (`servicesCallResult`):

| `outcome` | means |
| --- | --- |
| `asked` | The host's dialog is open and the person decides. This is the one answer: what they choose is not sent. |
| `answered` | The provider answered, in `answer`: the operation's own shape, whose own outcome may be a no. |
| `declined` | The host, or the provider, would not. |
| `unavailable` | Nothing in use provides it, or what does gave no answer that could be used. A call that ran out of time may have been done: ask once, never again on your own. |

A no always has a `why`: one line of words, at most 400 characters, never a code or an address. A provider's
refusal is said in the provider's words.

```ts
// a page, in the handler of the person's press
const said = serviceCalled(AGENT_TASKS, 'start', await host.request('services.call', { service: AGENT_TASKS, op: 'start', body: { brief, title } }))
// a server, for the conversation whose place token came with the request
const said = await callService(AGENT_TASKS, 'start', { brief, title }, { module: ID, token })
```

### What is open: a closed table

`SERVICE_OPS` in `src/service-calls.ts`, per service, in code. No manifest opens anything. What is not in it
is closed and refused in words: `conversations.finder.bring`, every operation of every other service, and a
service nobody knows.

| Operation | `confirm` | The caller says | The HOST says | The caller is given |
| --- | --- | --- | --- | --- |
| `agent.tasks.start` | `person` | `brief` (1 to 8000 characters), `title` (one line, at most 200), `step?` (`{ epic, id }`, 2.117.0), `prepare?` (`true`) and `draft?` (`{ id, epic? }`), 2.126.0 | `project`, `place`, `folder`, `branch`, `checkout`, `provider`, `asker` | `outcome`, `pending`, `why`; not the conversation's id |

- **What the host says, a caller can never say.** A body with one of those keys is declined, naming it, with
  any value at all: it is not overwritten in silence. `folder`, `branch` and `checkout` are among them: where a
  task works is the host's to make, from the project. Over a body that got that far the host writes its own all the same (`serviceRequest`).
  - `project`: from a page, the project its frame stands in; from a server, the one the token's
    conversation is in. A server question that names another is declined.
  - `place`: that frame's place, or the conversation's.
  - the provider: the one the person has in use. A descriptor, an id or a name in the body picks nothing.
  - `asker`: `{ module, session? }`, the module that asked as the host knows it, and the conversation the
    token names. With no `session`, the person pressed for it in that module's page.
- **`step` (2.117.0) is the caller's own.** The body names an epic and a step's id and nothing else (any other key in
  it declines). The host writes the module, the one that calls, and declines a step the plan that module publishes
  now does not have (`stepOfCall`). A body has no way to say another module's step.
- **A key the operation does not know is left out**, so a caller of a later version is read by an earlier host.
- **What is shown is what is sent.** Control characters, marks that turn the reading direction round, tag
  characters, zero-width spaces and halves of characters are taken out when the body is read
  (`plainWords`), before anybody sees it; the dialog shows the body in full, as plain text.

### `confirm: 'person'`

- **From a page:** a fresh press of the person's in that module's page (the host's own rule for one; none is
  `declined`), and then **the host's own dialog, on every call**, showing the body and what the host says of
  it. Nothing is relayed before the person's yes there. There is no "do not ask again". One dialog at a time:
  a call while one is open is `declined`.
- **From a server:** only with the place token of a conversation the host knows the place of; the token is
  the authority, never an id. The person is not asked: the host holds the limits (how many, how often, how
  deep a started conversation may start another), keeps them through a restart, and declines in words past
  them. The person's "never" is one of them.

### `agent.tasks.stop` (2.125.0)

The second open operation: a module stops a conversation **it started itself** through `agent.tasks.start`. Same
method (`services.call`), same capability (`services:call`), same `confirm: 'person'` rules as the start: from a
page a fresh press and the host's dialog every time, from a server the conversation's place token. No new method,
so `hello.answers` and `answersMore` are unchanged.

| The caller says | The HOST says | The caller is given |
| --- | --- | --- |
| exactly one of `session` (the conversation as the module knows it), `forStep` (`{ epic, id }`; the plan need not have the step any more: a dropped step is the usual case) or `forDraft` (a draft's id, 2.126.0) | `project`, `session`, `why`, `provider`, `asker` | `{ outcome, why }` as `answer` (`agentTaskStopCallAnswer`) |

- **Only its own.** The host judges the ownership against its own record of starts (`agent_starts`: the module that
  asked, the session, the step), never what the body claims (`stopTarget`, pure). Another module's conversation, one a
  person started (it has no row) and one nobody knows are all `notYours`; nothing is relayed. `forStep` is the latest
  start for that step by the asking module.
- **The answer is in words**, always `answered` (`outcome` of the call), with `answer.outcome`:
  - `stopped`: the provider stopped it, or had already forgotten it (`gone`, told as stopped: `stopTold`).
  - `cannot`: the provider in use has no `stop` route (`stopCannotNoRoute`), or answered `cannot` with its own words.
  - `notYours`: this module did not start that conversation (`stopNotYours`).
  `declined` and `unavailable` are as for every call (a person's no, nothing in use, no answer in time).
- The relay posts to the provider's `stop` route (`agentTaskStopParams`, with `asker`), as the host's own
  (`vouchHost`). `ServiceOp.route` says which descriptor route an operation goes to; `provides` and `told` say what
  the provider answers and how it is told to the caller (`serviceAnswer` provider side, `serviceGiven` caller side).
- `fakeServiceHost` keeps `starts` (the record; a relayed start adds its row, tests add rows for others), and
  `fakeServiceProvider` has a `stop` route (`stops: false` for a provider without one) and `stopped`.

### Sizes and time

| | |
| --- | --- |
| the body, the answer | 64 KB each, as JSON (`SERVICE_CALL_BYTES`) |
| the provider's answer | 3 s (`SERVICE_CALL_PROVIDER_MS`); what comes later changes nothing |
| a server's wait | 10 s (`SERVICE_CALL_MS`) |

### The host's side

`readServiceCall(params, from)` is the reading of a call (shape, size, open, who, what it may not say, fit),
pure; `serviceRequest` puts together what is sent; `relayServiceCall` (`/serve`) posts it with the host's pass,
within the bounds, following no redirect, and answers what the caller is told beside the provider's whole
answer for the host's own records (the conversation's id, for `tasks.report`). A method is held to its
capability as every other; `services:call` grants no operation by itself.

### The provider's side

Nothing new is owed. The route answers only the host (`vouchHost`), as before. The request may carry `asker`
(`agentTaskStartParams`; read with `askerIn`): data to record and to show, and **never a reason to allow
anything**, since anybody can write it in a body. A provider may hold its closed routes with
`refuseRelayed(service, op, body)`: a request there that says a module asked is refused in words, whoever
relayed it.

`kehikot-module-protocol/testing`: `expectServiceConformance` holds a provider's route to this (a stranger, a
module with its own pass, a forged `asker`, a pass used twice, a closed route); `fakeServiceHost` and
`fakeServiceProvider` stand in for the two ends in a consumer's tests, with a host that does not relay and a
provider that answers late, never, twice, too much, elsewhere or not at all.

### Older ones

- **A host before 2.116.0** answers no `services.call`: a page's request is declined `host-too-old`, and
  `callService` answers `unavailable` in those words. It also does not frame a module that DECLARES
  `services:call` (`fitOf`: "needs a newer Kehikot"), as for every new capability: release such a module
  after the app.
- **A provider before 2.116.0** reads past `asker` and starts the task as ever.
- **A module before 2.116.0** is asked nothing new.
- **A host of 2.116.0** leaves `step` out and starts the task without it.

## The host as a consumer (2.88.0)

Two services are called by the HOST, of its own accord or (2.116.0, `agent.tasks.start` only) relayed for a module: `conversations.finder` and `agent.tasks`
(and a third, `agent.setup`, is read by it: see below).
The host's server sends `x-kehikot-caller: kehikko` (`HOST_CALLER`) and a pass it minted; the provider
holds the route to `vouchHost`, which asks the host at its own origins (`HOST_PASS_PATH`) whether it
minted that pass. No page, agent or other module can pass for the host.

### `conversations.finder`

`{ name, program, find, bring }`. An agent module provides it from what it already reads of its CLI's
conversations — its session listing, and transcripts only where it already reads them; nothing new
from outside its CLI's own folders.

- `POST <find> { project, refs, url?, branch?, repo? }` → `{ conversations: [{ session, title, folder,
  lastActive, match, reason, place, running }] }`. `match` is `created` | `pushed` | `branch` |
  `mentioned` | `folder`, strongest first; `reason` says it in words ("created !4721", "pushed branch
  feat/x", "worked in this repository"). Titles and reasons only. Read with `candidatesIn`.
- `POST <bring> { project, session, to, from }`: a compare-and-set of one conversation's place — the
  record writes `/kehikot-here` does — taken only when the conversation is filed under `from` now.
  `elsewhere` otherwise, with where it is. A running conversation is not restarted: it gains the place
  now, and the module's guards and messaging when the module next resumes it, or at once when the
  module holds its terminal (`resumed`).

### `agent.tasks`

`{ name, program, start, view, takes?, stop?, reads? }`.

- `POST <start> { project, brief, place, title, asker?, step?, folder?, branch? }` (`asker` since 2.116.0; the last three since 2.117.0, see below) → `{ outcome, session, why }`: a NEW conversation fed
  `brief` on launch, filed under `place`, kept in the module's records like any other.
- `view`: the module's page for that one conversation, `/app?…{session}…` (`agentTaskView`), which the
  host frames in its dialog while the task runs.

#### `start` answers at once (2.99.0)

`start` answers within `AGENT_TASK_ANSWER_MS` (1 s), however long the program takes to boot. Check what
can be checked at once — the caller (`vouchHost`), the body, the project, that the program is
installed — and decline in words if one fails. Otherwise ACCEPT: `{ outcome: 'started', session,
pending: true }`, and do everything slow afterwards (spawning the program, waiting for it, attaching a
background session, writing its config, asking the host for doors, gathering skills). `session` is the
conversation's id when the module chooses it up front, else a handle of its own that its `view`, its
`bring` and its records follow to the conversation once the program says its id.

`acceptTask(handle, starting, { module })` in `/serve` is that shape: it answers, runs `starting` after
the answer has gone, and reports what it came to with `tasks.report` (`tasksReportParams`: `started`
with the conversation's id, or `failed` with why). The host puts a failure in the person's Inbox in
words, naming the module and the task. `tasks.report` is filed under `activity:report`.

Why: until 2.99.0 every module started its program and only then answered. The host waits a few
seconds; a program slow to boot ran past that, the person was told the agent did not answer — and the
conversation started anyway, unseen. The shared conformance (`agent-conformance.feature`, its steps given `tasks: {
start, program }`) starts a task against a stand-in program that takes 20 s to boot and fails a module
that does not answer within the second, or whose failures and starts do not reach the host;
`kehikot-check-agent` fails a module providing `agent.tasks` whose conformance gives no `tasks`.

#### A step, and the folder a task runs in (2.117.0)

`step { module, epic, id }` (`taskStepSchema`) is the step of a plan the task is for, written by the host. It is data to
record and to show. A step that cannot be read is none, and declines nothing. A module may say it back in
`tasks.report` (`acceptTask`'s `step`): a hint only, since the host knows what it started.

`folder` is where the program RUNS, instead of in `project`: a linked worktree the host made for the task, by its
real path, with `branch` checked out there. `project` stays what it was: the project its place, its records and its
doors are of.

- **A host sends `folder` and `branch` only to a module whose descriptor says `takes: ['folder']`** (`tasksTake`,
  `taskTaken`; `serviceRequest` sends none unless it is given what the provider takes). To any other, the task starts
  in the project folder and the brief says where to work: a module from before reads past a `folder`, and would
  have run the task in the project without a word. The host's dialog says which it is.
- **A folder that is no good DECLINES.** It is never read leniently, and a task never starts in the project folder
  because the folder it was sent to was no good. The shape is the schema's (absolute, no `..`, one line); whether it IS
  one is `taskFolder(project, folder)` in `/serve`, asked at every start **and at every resume**:

  | it is | |
  | --- | --- |
  | a linked git worktree: its `.git` FILE names an entry of a repository, and that entry's `gitdir` names the folder back | else `not-a-worktree` or `broken` |
  | of which the MAIN working tree is, by real path, the project folder or a repository directly in it | else `other-repository` |
  | reached through no symbolic link, in any component (the host sends its real path) | else `link` |
  | there | else `gone` |

  It may stand inside the project or beside it; where is the host's to choose. Why the both ways: in a folder
  whose `.git` is missing, git acts on the repository ABOVE it. Measured: a `commit -a` there landed on the main branch.
- **Run the program with the folder as its working folder, and with `GIT_CEILING_DIRECTORIES` set to the folder's
  parent** (`taskFolder` answers it as `env`). Git then finds that worktree or nothing, also when the worktree is
  taken away while the program runs.
- **A `.kehikot` inside the checkout is never read as a project.** A repository may have its project data
  committed, so a worktree has a copy of it. The project is the one `start` named: a module files the
  conversation, its records, its places and every read of `.kehikot` there, and issues no place token in the folder.
- **Resume in the same folder, or not at all.** Gone, it is refused in words, and not resumed in the project: "That
  folder is gone: its worktree was removed." A module knows the branch from the start and may say it.

The shared conformance holds every module that provides `agent.tasks` to the first (2.201.0; `tasks.step` is no longer needed); `tasks.folder { worktree, ran, resume }`, which a
module that says it takes `folder` must give and no other may, holds it to the rest in both layouts (the working folder and
the ceiling of every run, eleven folders that are no good, a resume, a folder that is gone and one with nothing of
its worktree left in it). A module that says neither is held to nothing new.

**Older ones.** A host before 2.117.0 sends none of the three and reads past `takes`. A module before it reads past `step`
and is sent no `folder`. A `takes` that cannot be read is none; a word in it that a host does not know means nothing to it.

#### The view (2.121.0)

A host frames `view` for more than a task's run: its Spaces Map shows the conversation that waits for the person beside
the space it is in, whatever started it. No field changes; the contract does. A view:

1. **shows ANY conversation the module keeps, by its own id** — one the person started in the module's page, one placed
   afterwards, one a task started. A page that shows only task runs shows the person nothing there.
2. **lands when greeted with `go`.** After its greeting the host sends `kehikot.opened` with a `go` token; the page calls
   `land()` from `onOpened` (`connect`), on the question (`question`) or in the conversation saying why (`conversation`,
   `why`). A program that cannot scroll to the question says so with `landed: 'conversation'` and its reason.
3. **takes typing.** What the person types in the view reaches the conversation, as it would in the module's own page.

The session goes into the view URL-encoded (`agentTaskView`). A host frames only a ready, registered origin and only a
`view` that parses, in the same sandbox as a container, with no credential of its own in the address.

`expectAgentConformance.view({ manifest, conversation, show })` (`agentViewConformance`) holds a module to the three:
`conversation()` gives the id of one that no task started, `show(path)` shows the view in the test's DOM and answers
what it shows, the `kehikot.landed` it sent and what typing reached. It is apart from `expectAgentConformance`, so a
module that runs the shared check does not start failing before it takes this on. A host whose module is older than
the contract says "<Name> can't show this conversation here yet" and goes to the place instead.

#### Stopping a run (2.122.0)

`stop`, optional: a route on the module's origin, `POST { project, session, why }` (`agentTaskStopParams`), from the
host only (`vouchHost`). `session` is what `start` answered, or the conversation's own id once `tasks.report` said it.
It answers `agentTaskStopResult`:

- `stopped` — its program no longer runs that task's turn. Stopping a stopped run says this too.
- `gone` — it started no such task, or has forgotten it.
- `cannot` — it cannot stop this run (one in a terminal it does not own, a program with no way to interrupt a turn),
  with `why` in words. The host then withholds the run's delivery and door calls itself, so the person's Stop holds.

A module that says no `stop` is never asked; a host says "<Name> can't stop a run yet" and holds the run apart the same
way. `expectAgentConformance.stop({ manifest, project, start, stop, program, running })` (`agentStopConformance`)
holds a module to it: the descriptor says `stop`, a caller the host did not vouch for gets 403, a session it never
started is `gone`, a run it started is `stopped` and its program no longer runs it (or `cannot`, saying why), and a
second stop is `stopped` or `gone`. It is apart from `expectAgentConformance`, so a module that runs the shared check
does not start failing before it takes `stop` on.

#### Preparing: a conversation that only reads (2.126.0)

A person drafting a step or an epic may have an agent help: a conversation that reads the project as much as it
needs and **changes nothing** — writes no file, runs no command that changes anything, calls no tool that changes
anything — while it fills the draft's fields through the module's own door. Nothing exists until the person makes it.

- **`start { prepare: true, draft? }`.** `prepare` is exactly `true`; anything else declines the start (a conversation is
  never started writing because the word was misspelled). `draft { module, id, epic }` (`taskDraftSchema`) is the draft it
  prepares, only with `prepare`; `epic` when it is an existing epic's next steps. A start that only reads needs no
  worktree, and is never sent `folder`.
- **A module says it takes it, and says how**: `takes: ['prepare']` AND `reads`, one sentence for the person on how its
  program is held to reading ("Claude Code runs in plan mode, with every tool that edits or runs a command refused.").
  Without `reads` it takes no `prepare` (`tasksTake`, `tasksPrepare`). It is held by the PROGRAM's own setting — its
  permission mode, its sandbox, its allowed tools — and the module says `PREPARE_SAYS.brief` to it first, so the agent
  knows why a write is refused. A program that cannot be held to reading does not say `prepare`; words alone are not
  holding it, and a module never pretends they are. **On every resume too**: a resumed conversation that only read
  still only reads; the module keeps that it was started so.
- **Never sent to a module that does not take it.** `taskTaken` leaves out what a module does not take, and a module that
  never heard of `prepare` would start a conversation that writes. So whoever sends a start asks `prepareRefused` first
  and says its sentence (`PREPARE_SAYS.cannot(name)`) instead of sending; `serviceRequest` puts nothing together for
  such a provider.
- **Through the host** (`services.call`): a module says `prepare: true` and its own draft `{ id, epic? }` in the body; the
  host writes whose draft it is (the calling module), as for `step`, and records both with the start. A `draft` without
  `prepare` declines, and so does `prepare` with `step`: it is never started for a step, and needs no worktree.
- **The host's record goes to every door.** `DoorPlace.prepare` and `DoorPlace.draft` say it for the conversation's
  token. A door lists a caller that only reads ONLY the tools that say `readOnlyHint: true` (`toolsForCaller`), and
  refuses any other it calls, in words (`preparingRefuses`, `PREPARE_SAYS.door`), whatever the arguments. The host's
  own door does the same.
- **`acts: 'caller-draft'`** marks a door tool that fills the caller's own draft (`caller-draft.ts`), as `caller-step` does
  for a step: it acts on the draft the token's start names, of THIS module (`callerDraftOf`), never one the call names
  (`CALLER_DRAFT_SAYS`), and is listed only to a caller with a draft of this module's. It says `readOnlyHint: true`:
  writing into a draft the person has not made is nothing they would have to undo ([asking.md](asking.md), "Read-only").
- **Closing the draft** stops its conversation: `agent.tasks.stop { forDraft: id }`, held to the host's record like every
  stop (`stopTarget`). From a page it is relayed on the fresh press with **no dialog** (`asksPerson`): the conversation
  read and changed nothing, and asking to confirm closing what the person just closed is clutter.
- **Showing it.** A host shows the conversation of a draft beneath the module that asked for it, framed as its `view`
  (the contract above), for as long as the draft is open.

The shared conformance: `tasks.prepare { held, resume }`, which a module that says it takes `prepare` (and says
`reads`) must give and no other may. `held()` says, per run of the stand-in program, whether the module held it to
reading by its own program's measure. It holds the module to: `prepare` that is not exactly `true` declines and runs
nothing; an ordinary start runs NOT held (so the measure is real); a start with `prepare: true` runs held; so does its
resume. A module that says neither is held to nothing new.

**Older ones.** A host before 2.126.0 sends no `prepare` and reads past `reads`. A module before it is never sent one
(it does not say `prepare`): the host says "<Name> can't hold a conversation to reading yet" and starts nothing. A
door before it lists every tool to every caller; a module that keeps a draft lists its caller-draft tool only once it
reads `DoorPlace.draft`.

### `agent.setup` (2.91.0)

`{ name, program, cli }`. An agent module whose program can use every module's MCP tools and skills
in conversations started OUTSIDE Kehikot too. The module owns the person's choice, as its own `machine`
settings: `agentSetupSettings(program)` declares the four (`AGENT_SETUP_KEYS`: tools on or off and the
modules left out, the same for skills), off by default and `personOnly`. A host reads them with
`settings.get` at the module's door (no project) and acts on them with `agentSetupChoice`; it writes
them only as the person (a pass, like any change in its Settings), and `agentSetupValues` says the
values that carry an earlier choice over: a module asks the host at `AGENT_SETUP_CARRIED_PATH` once, before
it has a choice of its own, and keeps the answer as its own.

`cli` is the program's command (`claude`): it says which of the host's ways of writing a program's
user-wide configuration applies. A host with none for that command sets nothing up for it. The host,
not the module, keeps that configuration in step — it runs while the module sleeps, and it is the one
that sees modules installed, moved and uninstalled.

### `agent.delivery` (2.96.0)

An agent module that hands the messages Kehikot keeps to the conversations its program runs. Messaging
itself is the host's (`send_message` / `read_messages` on the kehikko door); see
[agent-messages.md](agent-messages.md#messaging-comes-from-the-host-your-module-delivers-2960).

- `name`, `program`: as `agent.tasks`'s.
- `deliver`: a route on the module's origin. The host posts `{ project }` (`agentDeliverParams`) after
  a message is kept there, at most once a second per project; the module wakes its idle conversations
  in that project that have messages waiting and answers `agentDeliverResult` (`deliveryReply` in
  `/serve`). The route grants nothing, so it needs no ticket.
- `adopt`: one sentence saying how a conversation started elsewhere is placed with this module
  (`Type /kehikot-here in it.`). A host says it after `In <program>:` (`adoptWays`) to a conversation it
  does not know.

A module that messages (`agents:message`) must provide it: `kehikot-check-agent` and the conformance
harness (`kehikot-module-protocol/testing`) fail one that does not.

### `steps.brief` (2.123.0)

A module that publishes a plan (`steps.json`) says what an agent asked to do one of its steps is told: a
title and a brief built from the plan alone — the same its own Start sends. A host asks it before it
starts a step by itself (a space's own orchestrating starts each ready step of its plan), so what runs is
the plan's own words, never a brief the host made up.

- `brief`: a route on the module's origin. The host posts `{ project, epic, step }` (`stepsBriefParams`:
  the project's folder, the epic's slug, the step's id in its plan) and the module answers
  `stepsBriefResult` (`title`, and a `brief` of at most `STEPS_BRIEF_MAX`, what the host relays to
  `agent.tasks`).
- Only the host is answered: the module checks the call with `vouchHost` (behind `/serve`), and the
  project with the host too. A page, an agent or another module cannot have a brief from it, so none can
  steer a start through it. It reads, and writes nothing.
- A host asks ONLY the module that publishes the step's plan. With none, it starts nothing by itself
  and tells the person to start the step.

The route needs the request's headers, which the doors' `answer` does not see: mount it as a `before`
door (`beforeDoors` on Vite, `run({ before })` built).
