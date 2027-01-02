# Changelog

One entry per version, newest first, from 0.25.0 onward. Reconstructed from the
commit history; the date is the date of the commit that set the version. `PROTOCOL` is 2 in every
version listed: each one added something a module may ignore.

Consumers install this package from git (`#main`, pinned by their lockfile), so a version here is a
label on a commit rather than a published artifact. See [PACKAGING.md](PACKAGING.md).

After 2.78.0, every entry's first line under its heading is its kind, and the version follows it
(semver; CI checks it): `Kind: breaking` → next major, `Kind: feature` → next minor, `Kind: fix` →
next patch. While a version is 0.x, a feature moves the minor too (`bumpFor`, docs/release-notes.md).

## 2.219.1 — 2027-01-02
Kind: fix

Bundle smoke pins all host lookups to an isolated loopback listener that serves no host data.
The child uses scratch state and ignores bundle dotenv files.

## 2.219.0 — 2026-12-30
Kind: feature

Modules can display a tertiary agent crown through the shared agent tile and `agentRole` context field.
Notes revision 24 refreshes existing sessions with shorter guidance and message markers.

Shorten the reminder agents receive after an undeclared turn end. The delay and conditions for sending it are unchanged.

## 2.218.0 — 2026-12-30
Kind: feature

Run publishers can mark a lost outcome with `outcomeUnknown: true` on a cancelled row with null exit.
Keeping the original label and refs lets even older readers supersede an earlier pass.

## 2.217.2 — 2026-12-30
Kind: fix

Filtered message delivery refreshes when a session sleeps or wakes and retries an empty targeted read at readiness. Startup guidance directs agents to host messaging and checks fallback discovery.

## 2.217.1 — 2026-12-29
Kind: fix

Startup notes remind agents to close their own resolved or superseded Inbox requests
on resolution and before handoff, keeping unanswered decisions open.

## 2.217.0 — 2026-12-29
Kind: feature

Switch and go options can offer inline editing and confirmed deletion in a header menu.
The host sends a separate option press with a one-use pass bound to the exact action.

## 2.216.1 — 2026-12-28
Kind: fix

Session notes now keep routine progress local and ask for one short handoff on completion.
Agents still raise questions promptly, report persistent blockers once when help is needed,
and avoid watches that duplicate an existing watch or handoff.

## 2.216.0 — 2026-12-28
Kind: feature

A tracker reviewer can carry the commit they reviewed in `reviewedSha` (#312). Modules can compare
it with the change’s current `headSha`. Older hosts can omit it and older readers ignore it.

## 2.215.0 — 2026-12-22
Kind: feature

Agent providers can opt into durable delivery with `messageDelivery({ durable: true, … })`.
A supporting host reserves the selected unread messages before input and releases
a confirmed rejection for recovery within its retry limit. Uncertain input stays
unresolved. Existing providers keep their boolean handlers and read behavior.

## 2.214.0 — 2026-12-22
Kind: feature

The host can identify the Inbox activity item a person answered with
`AgentMessage.answerItem`. Delivery passes the source messages to `type`
and `resume`. Modules can observe successful `read_messages` calls with
`MessageToolOptions.onRead`. Existing two-argument handlers still work.

## 2.213.0 — 2026-12-21
Kind: feature

Tracker readings can carry `headSha`, `baseSha`, `conflicts`, `needsRebase`,
`pipelineId` and `pipelineSha`. Reviewers can report `lastReplyAt` and
`historyComplete`. Missing evidence stays unknown.

With `objectives:person`, Checklist can read `objective.status` and use
`objective.control` on a press. A holder can offer `forRef.evaluate` for
read-only checks against the selected list.

## 2.212.0 — 2026-12-21
Kind: feature

Inbox items may offer an action (`review` or `external`). On a fresh press,
`inbox.open` with `target: 'action'` opens the host-resolved destination.
Omitting the target still opens the item's place. Neither fulfils the request.
Journey gates can supply a short `note` for context. A host question can report
agent delivery (`pending` or `delivered`) separately from the saved answer.

## 2.211.0 — 2026-12-21

Kind: feature

- `tracker.merges` reads merged changes on demand for a UTC interval.
  Each configured repository reports its own coverage and any failure.

## 2.210.0 — 2026-12-20

Kind: feature

- AgentTile shows a gold primary or silver secondary crown on the icon when
  the host supplies `context.agentRole`. Older hosts leave the icon unchanged.

## 2.209.0 — 2026-12-19

Kind: feature

- An Inbox page can send a separate message via `inbox.say` to an item's optional
  `writeTo` address. Older pages ignore it. Without a valid address, omit the write action.
  Question replies still use `inbox.answer` and `asks.thread` stays opaque.

## 2.208.0 — 2026-12-18

Kind: feature

- Agents can again offer choices with `tell_finished`. Refusals offer Approve and Deny.
  Notes version 21 describes answering from the Inbox.
- When `asks.answerHere` is true, offer choices and a free-text reply via `inbox.answer`.
  A successful reply dismisses that item. Keep Go to it for older hosts.
- `inbox.say` sends the person's words to a session on their press.

## 2.207.1 — 2026-12-18

Kind: fix

- `kehikot-check-module` reads tool names from registries mapped into door descriptors, follows
  browser defaults in package imports and distinguishes a locally created Node loader from a
  CommonJS dependency. Missing tools and browser paths to built-ins still fail.

## 2.207.0 — 2026-12-18

Kind: feature

- **A footer item can live in "⋯" at every width.** `menu: true` on a footer `switch`, `toggle`, `go` or `run`
  draws it in the row's "⋯" menu whatever the width, never in the row (`footerLayout`): a checklist and the one
  button it sets up stay together in a menu. Marked items keep declaration order there. A host before 2.207.0 strips
  the field and draws the item as before. **Additive**; `PROTOCOL` is still 2.

## 2.206.0 — 2026-12-18

Kind: feature

- **`kehikot-check-module`: the checks every module owes, in one command its CI runs** (`bin/check-module.ts`,
  `src/check/module.ts` and a file a part beside it; docs/check-module.md). Over a module directory:
  - **the manifest, strictly.** It reads the manifests the module builds (`manifest.ts`, then `doors.ts`) before
    `manifestSchema` drops anything, and fails when a declared field would be dropped or stripped (help, intro,
    agentSays and absentSays, events, holds, services, guards, agentSessions, or any field this protocol does not
    know), or a list would lose entries. Then `declares.uses` names only `CAPABILITY_NAMES`, each once; the icon is a
    `MODULE_ICONS` key; `PREFERRED_PORT` is on the ten-apart grid; help is within `HELP_LIMITS` and has its sections;
    `intro.json` parses, is within `INTRO_FILE_BYTES` and is the manifest's intro; the manifest's version is
    `package.json`'s; every declared skill has a valid name and its SKILL.md, filled at the module's slots, leaves no
    `{{…}}` and has no `skillTextIssue`;
  - **services:** each declared descriptor parses, and every tool it names is on the door, where the door's files
    list it;
  - **decoupling:** no other official module's id, `.kehikot/<folder>`, `mcp__<door>__` or name as a module in its
    code, the manifest it serves, skills or intro; the same in a comment (`//`, `/* */`, `#`), the README or docs is
    a warning (`~`), which does not fail it, from the host's published `modules.json` (`OFFICIAL_LIST_URL`, cached six
    hours in a temp folder; `--official <file or url>` instead). A line that must name one says
    `kehikot-check-module: allow <reason>`;
  - **the page:** its import graph from `index.html`'s script (or `src/main.tsx`) reaches no `node:` or `bun:` module
    or Node built-in, and holds one copy of the protocol's mailbox;
  - **the storage boundary:** the rule of the host's `check:storage` for the module's own files (no `data/` beside
    the program, no home paths, no write anchored where the program is), with the machine places the host allows a
    module and `kehikot-storage: allow <reason>`;
  - **rows drift:** `kehikot.rows.json` is what `dev/rows.ts` makes (`rows`, `rowsStates()`, `rowsText()`, or its
    `--check`).
- **Scenarios** (`behaviour/create.feature`): a module `kehikot-create` makes passes the check; one whose
  manifest declares help that does not parse fails it; one whose code names another module fails it, and one whose
  comment does is warned and passes.

## 2.205.1 — 2026-12-18

Kind: fix

- **`hostVouches` and `vouchPressPass` send the launch key.** They asked the host about a person's settings pass
  (`GET /host/settings-pass`) and press pass (`GET /host/press-pass`) with no key, the only calls a module's server
  makes to the host without it. A host that holds every read under `/host/` to the launch key refused them, so a
  person's change of a module's setting and every vouched press were refused; the host had to exempt the two reads
  (Jalez/kehikko#1125). Both now send `KEHIKOT_LAUNCH_SECRET` as `askHost` does (`launchHeaders`), from
  `options.env` when given, so the host can drop the exemption once modules have this version.
- Scenarios (`behaviour/vouch.feature`): against a stand-in host that answers only the key, a module started with
  the key is vouched for, for both kinds of pass, and one started by hand without it is not.

## 2.205.0 — 2026-12-18

Kind: feature

- **A native view: a web page drawn by the app itself, in part of a module's own frame** (`native-view.ts`, capability
  `view:native`, page methods `view.native.open`, `view.native.place`, `view.native.close`). The module says where in
  its frame the page goes (`nativeRect`, its frame's CSS pixels) and leaves that part transparent; the host adds where
  the frame is, keeps the page there while the canvas scrolls, and shows a still picture of it while a container
  moves, resizes or folds. `view.native.open` answers `opened` with the view's `surface` and a `devtools` WebSocket
  address on this machine that drives that page only (a token in it stops working when the view closes), or
  `declined` with `why` (no desktop app, a platform without it, the app's runtime not there yet): the module then goes
  on as it would without one. `place` moves, resizes, hides or shows a view (`no-such-surface` once it is closed);
  `close` closes it, and the host closes a module's views when its frame goes. Said in `answersMore`. See
  [native views](docs/native-view.md). **Additive**; `PROTOCOL` is still 2.

## 2.204.1 — 2026-12-18

Kind: fix

- **`PACKAGE_VERSION` is this package's version again.** It had stayed at 2.197.0 since 2.198.0, when the unit test
  that held it to `package.json` was deleted, so a host built with 2.198.0 through 2.204.0 said module protocol 2.197
  and refused modules that need a newer one (Kehikot 0.28.2: "needs Kehikot 0.28.2 or later (you have 0.28.2)").
  `bun run build` now writes `package.json`'s version into `src/build.ts` (`dev/version.ts`), and CI fails a commit
  where the two differ (`bun dev/version.ts --check`).

## 2.204.0 — 2026-12-18

Kind: feature

- **The stand-in Kehikot (`fakeKehikot`, `/testing`) answers a page's `spaces.create` as the host does.** The new space
  is recorded in the tree (`FakeSpaces.create`, type `FakeCreate`) with the id the host mints: at Root its name's slug
  (`slugFrom`), declined when a top-level space has it; directly under a top-level space `partIdFor` among its siblings;
  deeper `spaceIdFor` across the whole tree, so a spelling already taken gets `-2`, `-3`, …. It is held to `parts:set`,
  its params are refused in the host's words, a create without a summary is declined (`summaryRefusal`), and so are one
  too deep, under no such space, after no such sibling (below Root), or past `LIMITS.PARTS` / `LIMITS.SPACES`. `after`
  places it (`null` first). A module's server asking it is refused as the host refuses it (not a server method, a
  400). Once `writeTree` has put the tree on disk, a space made this way is written too.
- **`src/testing/kehikot.ts` is split into layers, one per file,** with the same API from `/testing`: the modules,
  passes, notices and a held restart (`kehikot-messages.ts`), the request dispatch and refusals (`kehikot-answers.ts`)
  and the routes over HTTP (`kehikot-doors.ts`).

## 2.203.0 — 2026-12-18

Kind: feature

- **The stand-in Kehikot (`fakeKehikot`, `/testing`) answers more of what modules ask, held to the same schemas and
  refusals.** `checkouts.list` from a server naming its project (`checkouts`, `checkoutsListResult`); `services.find`
  from the modules' manifests, or the providers a scenario sets (`providers`); `projects.pick` with the person's answer
  (`pickProject`, `pick`); `record.add` and `record.read` per space, a token adding only on its own step or under the
  space it was started in (`records`); `messages.tell` to the placed sessions at a place (`tells`, with whom it
  `reached`); and from a page `passage.set` and `selection.set`, checked by the method's params and recorded (`pointed`,
  `selected`). `place` takes `{ conversation, step, startedIn }` as its fourth argument (a string is still the
  conversation). The new state is in `FakeHeld` (`kehikot-held.ts`).
- **More than one project, and a moved one.** `hold` another project folder; `move(from, to)` moves a held project (the
  main one too): `/host/is-project` then says `movedTo` and the project's id for the old folder (`isProjectResult`), so
  `resolveDoorProject` follows it, and a question naming the old folder is refused as the host refuses it.
- **The page's frame, without a browser (`frame`, `FakeFrame`, `FAKE_FRAME_ORIGIN`).** A page's own
  `connect(id, events, { source: kehikot.frame.source })` is greeted with the context the host composes (the project;
  the space stood in with `stand(space, picked)`, and `epic` and `parts` from it by `epicPartsOf`, ticked parts
  `picked`), told `kehikot.context` on each change (`setContext`: containers and which are picked out, filters,
  selection, theme…; and `passage.set`, `selection.set`), and answered through the stand-in. `sent`, `sentOf`, `told`,
  `ready`.
- **Other modules' servers (`neighbours`, `FakeNeighbours`).** `serve({ id, name })` answers its manifest and
  `SERVER_PASS_PATH` on 127.0.0.1 and registers it in a registry of the scenario's own (`KEHIKOT_MODULES_DIR` in
  `env()`); `callerHeaders(id)` is what its server sends. `vouchCaller` and `readNeighbour` run over HTTP as in real use.
- **`writeTree()`** puts the test project on the tree of spaces: `project.json`, Root's `modules/host/space.json` (what
  `projectOnTree` reads) and a folder with its `space.json` per space.
- **The Gherkin runner (`/testing/gherkin`) reads doc-strings**: the lines between two `"""` (or ```` ``` ````) under a
  step, stripped of the opening fence's indentation, are the step's last argument (`GherkinStep.docString`), as in
  Cucumber; an outline fills them too. `useCases.uncovered` may be an object of id → reason (`Uncovered`), and the
  reason is said beside the id; a list works as before.

## 2.202.0 — 2026-12-18

Kind: feature

- **A stand-in Kehikot for a module's end-to-end scenarios: `fakeKehikot(options)` (`FakeKehikot`, `/testing`).** It
  answers what modules ask of the host: the spaces (`spaces.tree`, `spaces.links`, `spaces.states`, `spaces.link`,
  `spaces.sections`, `spaces.describe`, `spaces.runs`, `spaces.unqueue`), `tracker.get`, `view.goto`, `services.call`,
  a module's notices to a session (`messages.notify`, `messages.withdraw`) and a held app restart (`restart.release`,
  with `holdRestart` asking a `work.queue` provider's `hold` as the host does), and the routes a module's server reads
  (`/host/place`, `/host/project-named`, `/host/is-project`, `/host/server-pass`). A page asks it in-process
  (`request`, throwing `HostRefused`); a server over HTTP on 127.0.0.1 (`listen`, `env`, `install`), with `askHost`.
- **It refuses what the host refuses.** An unknown module, a pass the module did not mint, a method whose capability
  `declares.uses` does not list (`fakeHold`, the host's `hold` over `METHODS`), a project it does not hold, a
  pressed-only method from a server, a page's edit without the person's press. The spaces follow this package's rules
  (`linkRefusal`, `spaceLinkCallRefusal`, `spaceLinkOwnerRefusal`, `spacePressRefusal`, `editSections`,
  `summaryRefusal`) and the host's pace on agents' links (`FAKE_LINKS_PER_SESSION_HOUR`, `FAKE_LINKS_PER_PROJECT_DAY`);
  every answer is held to its method's result schema.
- **A scenario sets the state and reads what was asked.** The tree, links, states, runs and waiting starts, limits,
  tracker rows and places (`add`, `setState`, `place`); then `asked`, `calls`, `went`, `notices` (`hand`, `toldTo`),
  `restart` and `released`. `fakeHost` is unchanged.

## 2.201.0 — 2026-12-18

Kind: feature

- **Each scenario of `agent-conformance.feature` drives the real module by itself.** Every scenario stands up a stand-in
  host of its own (`AgentBench`, `/testing`) and needs only what its own Given steps set up: a placed conversation, a
  launched one, the stand-in program booting, slow or failing, a worktree inside or beside the project, a conversation
  a task started. Given and When steps act; each Then judges one check of `agent-checks.ts` (`CHECK`, `judge*`). The
  ordered sequence in `agent.ts` is gone: a later promise that needs a key adopts its own.
- **Every check is named exactly once.** `AGENT_CHECKS` lists every check the conformance can make (outline values from
  `BAD_FOLDERS`, `LAYOUTS`, `GONE`, `NOT_PREPARE`, `STEP_STARTS`). The feature's last scenario (`namingProblems`)
  compares it with the names the feature's Then steps give, both ways: a check with no scenario fails, a row whose
  check is gone fails, and a check named twice fails. Some checks were split so that each is one promise: a folder
  that is no good runs nothing is now judged per folder, and `prepare` that is not `true` is declined and runs nothing
  as two checks.
- **A start that names a step** is held for every module that provides `agent.tasks`; `tasks.step` is ignored.
- **`kehikot-check-agent` no longer accepts `test/agent-conformance.test.ts`**: an agent module runs the feature from
  its behaviour (Claude, Codex, Vibe, OpenCode and Antigravity do since 2.200.0). `expectAgentConformance` and
  `agentConformance` stay, now playing the feature outside a test runner, for a module that has not moved yet; they are
  no longer the documented way. **Additive** for a module that runs the feature; `PROTOCOL` is still 2.

## 2.200.0 — 2026-12-18

Kind: feature

- **The agent-module conformance is a Gherkin feature** (Root, 2026-12-18: behaviour is tested only by hand-written
  Gherkin scenarios, end to end). `testing/agent-conformance.feature` ships in the package (and as
  `kehikot-module-protocol/testing/agent-conformance.feature`): what every agent module promises, one scenario per
  promise. `agentConformanceSteps(options)` (`/testing`) binds its sentences to the existing checks, which stay the
  implementation, with the options a module passed `expectAgentConformance` (or a function that makes them);
  `agentConformanceFeature()`, `AGENT_CONFORMANCE_FEATURE` and `agentConformanceWorld` hand it to `runFeatures`. The
  checks run once per module; a check the run made that no scenario says fails the feature. These steps are the
  protocol's because the conformance is: the one exception to "no steps in the protocol". `AgentConformance.checks`
  (`ConformanceCheck`) records every check by name. `kehikot-check-agent` accepts a module whose behaviour runs the
  feature (`agentConformanceSteps` or `agent-conformance.feature`, in a `*.test.*` file or under `behaviour/`), and
  still the old `test/agent-conformance.test.ts` until all five agent modules have moved. **Additive**; `PROTOCOL` is
  still 2.

## 2.199.0 — 2026-12-18

Kind: feature

- **Showing a page is the person's act, proven.** `kehikot.visible` with `visible: true` may carry a one-time `pass`
  (`PRESS_PASS`), minted by the host for the item `SHOWN_ITEM` (`kehikot.shown`) once per showing, and checked at
  `PRESS_PASS_PATH` like a press's: what a module starts because the person showed it can be counted as theirs (a work
  queue's lease). `onVisible(visible, pass?)` hands it on (`connect`, `hostStore`, `useHost`). Never on `visible: false`,
  never for an agent. **Additive**; a host before 2.199.0 sends none, and a module before it ignores it. `PROTOCOL` is
  still 2.

## 2.198.0 — 2026-12-18

Kind: feature

- **The Gherkin runner, for the host and every module** (`kehikot-module-protocol/testing/gherkin`). Hand-written
  `.feature` files are the source and step definitions are bound to their sentences (cucumber expressions: `{string}`,
  `{int}`, `{word}`). `runFeatures({ features, steps, world, runner })` plays every scenario in a world of its own and
  holds the binding (a sentence with no definition or several, a definition no sentence uses), and, when asked, the
  use cases (`useCases`), held-back scenarios on main (`main`) and other worlds (`worlds`). Moved from the agent kit
  (0.27.0), which re-exports it, so the host and modules that are not agents run the same dialect. Node-free and
  imports nothing. Each test is told what it plays (`ScenarioAbout`: file, world, tags), so a runner can gate or
  time one world apart.

## 2.197.0 — 2026-12-18

Kind: feature

- **A run can be the header's signal.** `signal` `{ words, short }` on a header `run` (`HEADER_SIGNAL`, 24;
  `HEADER_SIGNAL_SHORT`, 4): text the host draws in the container's header row at every width and folded, with the run's
  icon, ahead of the name — the words where there is room, the short form (a count) where it is narrow; a press is a
  press of the run. At most one per header (`headerItemsSchema` refuses two), never on a `confirm` run; `signalRun(items)`
  finds it. The icon `activity` joins `HEADER_ICONS`. A footer run drops it. **Additive**; a host before 2.197.0 strips
  it and draws the run as before. `PROTOCOL` is still 2.

## 2.196.0 — 2026-12-17

Kind: feature

- **A page says whether a reload would lose anything.** A host that would load a module's page again by itself, for an
  update, asks first: `kehikot.unsaved` `{ id }` (`unsavedSchema`), answered by `kehikot.unsaved.result`
  `{ id, unsaved }` (`unsavedResultSchema`). A page answers with `onUnsaved` (`connect`, `hostStore`, `useHost`): `false`
  when nothing is lost, also because it is kept across a reload (`held`). The client answers `true` itself while a dialog
  is open. Without `onUnsaved` nothing is answered, and no answer is never read as "nothing": the host then leaves a page
  the person has used alone. **Additive**; an older page drops the question unread. `PROTOCOL` is still 2.

## 2.195.0 — 2026-12-17

Kind: feature

- **What a restart would end now.** A module that says `holds: ['live-sessions']` also answers `GET /api/kehikot/held`
  (`HELD_PATH`) with `{ sessions, busy }` (`heldSchema`, `heldIn`): the sessions a restart of it ends, and those not to be
  ended now. `heldOf` is the one rule: a session that outlives the module is not counted; busy is a turn, a question to
  the person, text typed and not sent, background work, or not known. A host can then put an update in when none is
  busy, instead of waiting until the module stops. **Additive**; a module without the route is never taken for holding
  nothing. `PROTOCOL` is still 2.

## 2.194.1 — 2026-12-17

Kind: fix

- **`personEnv` drops `BUN_GC_TIMER_DISABLE=1`.** A host sets it for a module's own process, so an idle module sleeps. It
  reached what the module starts for the person too: an agent's session, a shell, and every Bun program run in them
  kept their garbage-collection timer off. Any other value is the person's and stays. `PROTOCOL` is still 2.

## 2.194.0 — 2026-12-17

Kind: feature

- **Take back a notice.** `messages.withdraw` (`SERVER_METHODS`), asked by a module's server under `agents:message`, takes
  back its own notices (`messages.notify`) to the session a `token` names, by their ids, when the session was not handed
  them yet: `messageWithdrawParams`, `messageWithdrawResult` (`withdrawn`), at most `WITHDRAW_MOST` at a time. A session
  that read a result itself is then not woken for it later (Jalez/kehikko#1066). One it was handed stays in the history;
  another module's message or another session's is never touched. **Additive**; `PROTOCOL` is still 2.
- **A notice with a key.** `messages.notify` takes `key` (as `messages.send` does since 2.174.0): the same key again is not
  sent twice, so a call whose answer a restart lost is safe to repeat. An older host ignores it.

## 2.193.0 — 2026-12-17

Kind: feature

- **A module learns when a session that wrote to it has ended.** `messages.mine`'s answer carries `ended`
  (`messageEndedSchema`: `{ module, session, at }`): the sessions that wrote to the asking module and whose work has
  ended, with when. A page that shows what each session last reported can let it go then, instead of showing it until
  the message is forgotten. `[]` from an older host. **Additive**; `PROTOCOL` is still 2. See docs/agent-messages.md.

## 2.192.0 — 2026-12-17

Kind: feature

- **When a session last made a tool call.** `sessions.tools` (`SERVER_METHODS`), asked by an agent module's server under
  `activity:report`, tells the host when each of its sessions last made a tool call and whether one was running then
  (`TOOL_PHASES`: `pre`, `post`): `sessionsToolsParams`, `sessionsToolsResult`. Never which tool, its input or its
  answer. `toolReporter` (`/serve`) sends it from the program's hooks: at once, then for all sessions together at most
  once in `TOOL_REPORT_EVERY_MS`, and it stops asking a host that is older. `laterToolReport` is what a host keeps. With
  it a host can tell a quiet turn from a stalled one (#276). **Additive**; `PROTOCOL` is still 2. See docs/activity.md.

## 2.191.0 — 2026-12-17

Kind: feature

- **The pictures a change's CI took.** Three methods under `trackers:read`, each for a press: `tracker.shots`
  `{ ref, run }` lists the archives of one of the change's own CI runs with their sizes (`trackerShotsResult`);
  `tracker.shotsOpen` `{ ref, run, archive, most }` downloads one, at most the bytes the person agreed to, and lists its
  pictures (`trackerShotsOpenResult`; `TRACKER_SHOTS_WITHIN_MS`); `tracker.shot` `{ ref, run, archive, n }` hands over
  one, answered as `tracker.image` is. Raster images only (`TRACKER_SHOT_TYPES`), bounded by `LIMITS.TRACKER_SHOTS_BYTES`,
  `TRACKER_SHOTS_UNPACKED`, `TRACKER_SHOTS_ENTRIES`, `TRACKER_SHOTS` and `TRACKER_SHOT_ARCHIVES`; `TRACKER_SHOTS_REFUSALS`
  says why not. **Additive**; `PROTOCOL` is still 2. See docs/methods.md.

## 2.190.0 — 2026-12-17

Kind: feature

- **The person's standing checklist, worked from another module's page.** `checklist.holder` gains `forRef`, two
  optional routes: `read` says the one standing checklist the person chose for a ref's type with each line as it stands
  (`checklistForRef`), and `answer` takes one answer (`checklistAnswerParams`), recorded as the person's. Both keep
  `working` and `blocked` (`CHECKLIST_STATES`). A holder takes an answer only from another module's server
  (`vouchCaller`), never at its MCP door, and no field of the body says who answers; a consumer posts one only for a
  press on its own page. The existing tools and JSON shapes answer as before. **Additive**; `PROTOCOL` is still 2.
  See docs/services.md.

## 2.189.0 — 2026-12-17

Kind: feature

- **Views a change concerns.** `tryViewSchema` gains `paths`: globs over the repository's files (`*`, `**`, `?`), at
  most `TRY_LIMITS.VIEW_PATHS`, the files that view shows the work of; `tryPathMatches(glob, file)` says whether a
  changed file matches one. Absent or empty: the view concerns every change. A starter that opens only the views a
  change concerns opens all of them when no glob matches. **Additive**; `PROTOCOL` is still 2. See docs/try.md.

## 2.188.0 — 2026-12-16

Kind: feature

- **A turn that ended is not the space done: `left`.** A Map drew a space whose conversation had ended its turn,
  with its work still open, as `ready` (green, "Ready to start") or `idle`, so the person read green as "finished" when
  the space had only paused. `SPACE_LEFT` (`paused`, `stalled`), `SpaceLeft`, `SPACE_LEFT_NAMES` and the rule `spaceLeftOf`
  (none while a conversation here waits or works or once the space is `done`; `stalled` when one stopped without
  finishing; `paused` when one finished its turn). `spaceStateRowSchema` gains `left` (null from an older host, and
  for a word it does not know). `SpaceSessionState` gains `stalled` (a turn that stopped without finishing,
  `STALLED_EVENT`), which `spaceStateOf` says as `you`, "A conversation here stopped without finishing.", after a
  conversation that waits. `SPACE_STATES` is unchanged, so a page built before reads every row as before. **Additive**;
  `PROTOCOL` is still 2.

## 2.187.0 — 2026-12-16

Kind: feature

- **A change's commits in its detail.** `trackerDetailSchema` gains `commits` (`trackerCommitSchema`: `sha`, `title`,
  `author?`, `at?`), the newest `LIMITS.TRACKER_COMMITS` (50), oldest first, `commitsClipped` when there were more, and
  `commitCount`, the tracker's total. A commit's title is the quickest read of what a change was about. Absent from an older host and for an issue;
  dropped, not fatal, when it does not parse (`TRACKER_DETAIL_FIELD_SINCE`). **Additive**; `PROTOCOL` is still 2.
  See docs/tracker.md.

## 2.186.0 — 2026-12-16

Kind: feature

- **The host's watch of a door's tools.** A listening `GET` of a module's MCP door with `x-kehikot-tools-watch: 1`
  (`TOOLS_WATCH_HEADER`) and the launch secret is told every `toolsChanged()` call (`event: tools-changed`,
  `TOOLS_WATCH_EVENT`), whether or not a mark moved; at most `MAX_TOOLS_WATCHES` (8) open, else 405 (`toolsWatch`,
  `wantsToolsWatch`). It lets a host serve its agents' listening streams itself — one watch per module process instead
  of one stream per agent per door (about 24 per Claude Code session) — and still tell them when a running module's
  tools change. Nothing changes for a module. **Additive**; `PROTOCOL` is still 2. See docs/module-plumbing.md,
  "The host's watch (2.186.0)".

## 2.185.0 — 2026-12-16

Kind: feature

- **`context.tracker.changedAt`: ask again only for a real change.** `trackerSignalSchema` gains `changedAt`, when
  what the reading holds last changed (its rows, sources and the rest, apart from the times a read moves). A host
  re-reads its trackers on a schedule and moved `at` on every read, so every module that reacts to `tracker` asked
  `tracker.get` again once a minute for nothing (Map: 11 calls a minute at rest, one per node). `at` keeps its meaning,
  the last read, for "read X ago". `trackerChangedAt(signal)` is the rule: `changedAt` where the host says it, else
  `at` (an older host). `newsStamp` follows it for `NEWS_TRACKER`. **Additive**; `PROTOCOL` is still 2. Carried from
  #267 onto 2.184.0.

## 2.184.0 — 2026-12-16

Kind: feature

- **The tree of spaces in one start-note paragraph.** `treeLine(host)` says what `parentLine` and `spacesWorkLine`
  said, and says it once: report up, Root, a parent with no live conversation, my_place and the start tool were said twice.
  It also carries the general rule an agent module's sub-spaces line repeated (an ordered chain, a small fix stays, the
  kehikko-spaces skill), so that line need only name the sub-spaces. `startNotes` says `treeLine` in place of the two;
  both stay exported. Not a new `NOTES_VERSION`: no fact changed, so a running session is not told it again.
  2490 characters become 2085 at every start (~100 tokens; 32 starts a day on one machine: ~3.2k tokens a day).
  `test/v2-184.test.ts` checks each fact of the two old paragraphs, in the words that carry it.
## 2.183.1 — 2026-12-16

Kind: fix

- **`check:health` reads a nested project's path aliases from its own `tsconfig.json`.** An import was resolved
  with the repository root's `paths` only, so a nested project (this package's `template/`) that spells `@/`
  against its own folder had its imports missed: every file it imported that way counted as exported and unused.
  The alias now comes from the `tsconfig.json` nearest the importing file, up to the repository's. This
  repository's `unused` falls from 8 to 0. A record can only fall from this; a module's own numbers do not change
  unless it has a nested project with its own aliases.

## 2.183.0 — 2026-12-16

Kind: feature

- **A blip is not an outage.** `ask` used to turn the page's standing `down` on the first request that reached
  nothing, and every cover then replaced what the page showed with "… own server is not answering." and Try
  again. A connection reset while Kehikot carries many streams, or a module's server restarting under a hidden
  page, was enough. Now a READ that reaches nothing is asked again quietly on a fresh request (`QUIET_RETRY_MS`,
  250 ms then 1 s); a write never is. The standing turns `down` only when nothing has answered for
  `DOWN_AFTER_MS` (10 s), and any answer in between, even a refusal, ends the blip. While `down`, `/healthz` is
  asked again with a backoff (`HEAL_MS` 1 s, doubling to `HEAL_MOST_MS` 15 s) while the page is visible, so the
  page comes back by itself; Try again stays for the person who will not wait. The one `ask` that failed still
  answers `down` to its caller. `standingRules` changes the timings for a test.

## 2.182.1 — 2026-12-16

Kind: fix

- **No import cycle.** `methods.ts` takes the wire's schemas from their own files instead of through `wire.ts`,
  which re-exports `messages.ts`, which reads `since.ts`, which reads `methods.ts`. Nothing is exported or behaves
  differently; `health.json`'s `cycles` goes from 1 to 0.

## 2.182.0 — 2026-12-16

Kind: feature

- **Code health, as numbers that only go down.** `kehikot-check-health` (`check:health`, `src/check/health.ts`)
  measures five smells of the repository it is run in: source files over 500 lines (`FILE_LINES`), functions whose
  body is over 80 lines (`FUNCTION_LINES`), import cycles between its own files (a type-only import is no edge),
  exported values that nothing imports and their own file never uses, and `any` written out. Tests count only for
  what they import. The repository records each number in `health.json`; the check fails when one is above its
  record, names what is, and says when one is below so the change that lowered it lowers the record too
  (`--write`). With `--against <ref>` (CI: `origin/main`) it also fails when `health.json` went up. The protocol
  records its own and checks it in CI. `typescript`, which every module already has, parses the code.

## 2.181.4 — 2026-12-16

Kind: fix

- **Fewer words said again to an agent.** `guardSays` no longer says a rewritten command back to the agent that
  wrote it: "The command run was:" names the guard's template with "(your command, as you wrote it, quoted)"
  where the command went (`wrapped`); a command run that is not that template filled is said as before. Measured
  on one machine's last day: 60 such notes, 11.3k tokens, of which 7.6k were the command said back.
- `MESSAGES_HEAD_ACT` no longer carries the whole `ACT_ON_MESSAGES`, which the session's notes say once
  (`messagingLine`); it keeps the limits (in quotes, nothing destructive or irreversible on a message's word alone,
  tell your person). About 50 tokens fewer over every batch of messages.
- `markersNote(act, permissionSaid)`: the start notes pass `permissionSaid` when the messaging line just before it
  said the permission, so `sessionNotes` says it once instead of twice. With no listed messaging line, the
  paragraph still says it.

## 2.181.3 — 2026-12-16

Kind: fix

- **A test's home is the one its preload set.** `launchDir` and `registryDir` read the home folder from the env they
  are given, else the process's `HOME` as it is now, else `homedir()`. Bun reads `HOME` once, when the process
  starts, so a module's test preload that moved `HOME` to a scratch folder moved nothing, and a test that passed an
  env of its own read the person's real launch key (`launchKeyOf`) and registry.

## 2.181.2 — 2026-12-16

Kind: fix

- **The idle check judges asks, not timing.** `agentConformance`'s "an idle module asks the host nothing on a
  clock" counts only the `messages.read` asks in its window about a session the module had already asked about
  (`clockAsks`, by the ask's `token`). A module's first look at a session is steady state whenever it comes. On a
  loaded machine it could land after the check had counted the host as quiet, and one late first look failed an
  agent module that does not poll. A module that asks again about the same session still fails, however late its
  first look. An ask that names no token still counts.

## 2.181.1 — 2026-12-14

Kind: fix

- **A module that loses its port binds the next one.** `run()` binds through `bindRetrying` (`src/ready/bind.ts`):
  when the port it found free was taken before it bound it, which happens when modules start together as Workers
  of one process, it binds the next free port (`modulePort`, from the lost one) and says so, at most `BIND_TRIES`
  (5) times. It used to end before answering, and a host counted that as a failed start. Any other error is
  thrown as before.

## 2.181.0 — 2026-12-14

Kind: feature

- **check:copies counts the copied lines, with no cutoff.** Beside the count (unchanged), `kehikot-check-copies` reports
  the copied lines: every run of 8 (`COPIED_RUN`) or more consecutive normalized lines that another module also has
  is a copy, and each of its lines is counted once, except at the run's first occurrence (modules in the record's
  order, then files, then lines). There is no 0.85 gate, so a body that crosses the similarity line no longer adds or
  takes away hundreds of lines at once, and lines a module has only on its own never count. Same input, same number.
  `copiedLines` is the work; every group says its `copied` too, and `copiedFiles` says where they are.
- **The kit records both, and the check holds both.** `copies.json` takes `copied` beside `count`. The check fails
  when either is above its record and names which one (`copiesAbove`). A record without `copied` holds the count
  only, as before. `--json` prints the result as JSON (`copiesJson`).

## 2.180.0 — 2026-12-14

Kind: feature

- **Modules that share a process can be told apart.** A host that runs modules as Workers in one shared module host
  (2.177.0's `run()` in a Worker) gives every one of them the same pid, so a reader that tells a module's CPU and
  memory by its pid (`ps`, `lsof` on its port) shows the whole shared process for each. `traffic.read`'s answer gains
  an optional `workers` (`trafficWorkerSchema`): per module, the module host's `pid`, its `heapBytes`, its own
  thread's `cpuMs` since it started, `elu` (how busy its loop was over the host's last look, with `eluFrom`:
  `loop` or `cpu`, `TRAFFIC_WORKER_BUSY`), `uptimeS` and `at`.
- Absent from an older host and from one that runs no Worker: a reader tells every module by its pid, as before. One
  that does not parse is dropped, not fatal. At most `TRAFFIC_WORKERS_MAX` (256).

## 2.179.0 — 2026-12-14

Kind: feature

- **One change feed, by topic, for module servers as well as pages.** `GET /host/news?module=&pass=&topics=&project=`
  (`NEWS_PATH`): an SSE stream from a module's server to the host, behind the same pass as `/host/server-ask`, each
  topic held to the methods of it the module declares (`newsTopicMethods`). It sends `event: hello` (`newsHelloSchema`:
  `boot`, `seq`, the revision of every topic asked for), then `event: moved` (`newsMovedSchema`: `topic`, `rev`, `epic?`,
  `seq`, `after`) gathered over `NEWS_COALESCE_MS`, and `: beat` every `NEWS_BEAT_MS` (25 s). `once=1` answers the hello
  as JSON.
- **Nothing lost silently.** Every `moved` carries the host's `seq` and the `after` it follows on that feed; a gap, or a
  reconnect, opens the feed again with `since`/`boot`, and the host replays from a ring of the last `NEWS_KEPT` (512)
  moves in memory, or says `replayed: false` and every topic is read once. A new `boot` (a host restart) reads every
  topic once. Revisions and the ring are memory only; nothing is written per move.
- **`followNews({ module, topics, project, onMoved, fallback })`** (`kehikot-module-protocol/serve`): follows the feed,
  reconnects with backoff (500 ms doubling to 30 s) on a drop or a silent feed (2 × the beat), replays or reads each
  topic once, and on a host before 2.179.0 (a 404) runs `fallback.read` every `fallback.everyMs`. A **safety net** reads
  every topic every `safetyMs` (`NEWS_SAFETY_MS`, 3 min, on by default) after asking the revisions once; a revision
  that moved with no news of it is a catch, logged as `BUG:` and counted (`state().caught`). `state()` says the mode,
  boot, seq, reconnects, gaps, replays and catches.
- **New topics:** `NEWS_INBOX`, `NEWS_NOTICES`, `NEWS_PROJECTS`, `NEWS_REGISTRY`, `NEWS_ORCHESTRATION`
  (`NEWS_GLOBAL_TOPICS`: projects and registry hold for every project), and `NEWS_TOPICS`. `NEWS_FOR_METHOD` gains
  `projects.mine`, `inbox.read`, `inbox.log`, `inbox.adoption`, `inbox.notices` and `notices.read`;
  `NEWS_ALSO_HELD_BY` holds `orchestration` to `spaces.runs`/`spaces.states`, and leaves `registry` open.
- **Module → host facts:** `content.changed` takes `topic: 'facts'` with a session `token` (`NEWS_FACTS`): the place
  or facts of one of the module's agent sessions moved, so the host reads that session once instead of on a clock.
  `content.changed` is a server method too (`SERVER_METHODS`, since 2.179.0). A host before it drops both fields.
- **`NewsReader` and `useNews` read on a safety clock too** (`safetyMs`, default `NEWS_SAFETY_MS`; `0` turns it off),
  and a hidden page reads once when shown if that clock ran out meanwhile.
- **`check:polling` v2, report-only.** Every repeating timer — `setInterval(`, a `setTimeout(` whose callback schedules
  its own function again, `refetchInterval:` — needs `// kehikot-polling: allow <reason>` on its line or the line above;
  one that asks a `NEWS_FOR_METHOD` method inside its callback is reported even with one (`pollingTimers`,
  `PollingCheck.timers`). It is printed with a count and never fails in this release.
- **Neither rule reads a bundle** (`isBundle`): Bun's `// @bun` banner after a `#!` line (a module's built `serve.ts`)
  was missed, and a bundle with no banner was read as source. Now the banner after a `#!`, a `// node_modules/…` path
  comment or a bundler helper (`__toESM`, `__accessProp`, …) near the top marks one, and the 2.146.0 rule skips it too:
  a bundle's timer reaches everything it bundled. `bun run check:polling` is a script, `kehikot-check-polling` a bin, and `kehikot-module-protocol/check/polling`
  an export, so a host can run it over its own sources and its modules'.

## 2.178.1 — 2026-12-14

Kind: fix

- **`check:polling` judges the timer, not the file.** It failed any file that had a `setInterval` and quoted a
  `NEWS_FOR_METHOD` method anywhere, so the five agent modules failed for `spaces.tree`, asked once per session
  start, beside their unrelated clocks (rest, meters, delivery). `pollsForNews` now reads each timer's callback
  and the functions of the same file it calls — `name(…)` and `this.name(…)`, defined as `function name`,
  `name = …` or a method — `REACH` (3) calls deep, and fails only a method asked there. The allowance is
  unchanged: `// kehikot-polling: allow <reason>` on the timer's line.

## 2.178.0 — 2026-12-14

Kind: feature

- **`launchKeyOf(origin, env)`** (`/serve`, `launch-file.ts`): the launch key a program carries to the host at
  `origin`. It is the `KEHIKOT_LAUNCH_SECRET` the program was started with; failing that, the secret the host keeps
  for that origin's port (`launchSecretFile`), but only when that file and its folder are this account's alone
  (no group or other bits) and it holds a secret; otherwise null. A host hands modules the secret in their
  environment only once it holds callers to it (a module holding it fences its own doors, `launched`), so before
  then an agent module reads the key here to write it into its sessions' doors, and they carry it on the day the
  host starts asking. **Additive**; nothing is fenced that was not.

## 2.177.0 — 2026-12-14

Kind: feature

- **A module can run in a Worker of a shared process.** `run()` (`/run`) tells a Worker from a process's main
  thread (`isMainThread`). On the main thread nothing changes. In a Worker it registers no `SIGINT`, `SIGTERM`
  or `exit` handler; it answers `{ type: 'kehikot.stop' }` on `parentPort` with its own `stop()` (`onStop` still
  flushes, with the same cap) and then `{ type: 'kehikot.stopped', id }`; it posts
  `{ type: 'kehikot.listening', id, port }` once `Bun.serve` is bound; and before each early exit of
  `claimOrLeave` / `anyPortOrLeave` it posts `{ type: 'kehikot.leaving', id, status, why, code }` (`status`
  `already-running` with code 0, `nowhere` or `no-free-port` with code 1). The exit then ends only the Worker.
  Names and types from `/serve` and `/run`: `WORKER_STOP`, `WORKER_STOPPED`, `WORKER_LISTENING`,
  `WORKER_LEAVING`, `FromWorker`, `WorkerLeaving`, `LeavingStatus`, `inWorker` (and `isStop` from `/serve`).
- **`bundle.json` says whether a bundle may share a process: `runs`.** `"worker"` or `"process"`; absent is
  `"process"` (`runsOf`), so older bundles run as before. `kehikot-bundle` writes `"worker"` for a module on
  protocol 2.177.0 or later (`WORKERS_SINCE`, `runsFor`) unless its package.json says
  `kehikot.bundle.runs: "process"`, and warns when the bundled code calls `process.chdir` or writes
  `process.env` (`workerWarnings`). The contract a `worker` bundle keeps (an explicit `cwd` on every spawn,
  no writes to `process.env`, no process-wide signals, leaving only through `run()`): docs/workers.md.

## 2.176.1 — 2026-12-14

Kind: fix

- **Every process that imports this package holds 9 MB less.** zod 3 binds 24 methods onto every schema it makes,
  in its constructor; the ~4,300 schemas built on import held ~107,000 functions nobody called. Every file now
  takes `z` from `src/zod.ts`, which, before any schema is built, makes those methods accessors on
  `ZodType.prototype` that bind on first read and keep the bound function on the schema, so a detached
  `schema.parse` still works. Importing the index: heap +13.5 MB → +4.0 MB, functions +107,650 → +9,140, same import
  time. Installed once per copy of zod, only for a zod that binds in its constructor (3.24–3.25), and taken back
  out if a schema built afterwards does not answer as before.
## 2.176.0 — 2026-12-14

Kind: feature

- **One header fallback.** `kehikot-module-protocol/client/header-fallback`: `HeaderFallback`, the page's own
  control for its declared header items where no host draws them, and `headerFallbackShows(host)`, the one rule
  for when (docs/header.md, "When the host does not draw it"): unhosted, yes; no greeting yet, yes (`whileListening: false` for a row around it); a host
  that says `drawsHeader`, the opposite of what it says; a host that says nothing, until its first header press.
  ONE "⋯" control, 20×16 px, that takes no row (fits 380, 280, 200 px and folded); behind it View, Go, Run in
  the host's order, item and option groups as headings, a confirmed run armed by the first press, more than
  four options as a select, every string as text. Drawn with the module's Tailwind (`@source` this package's
  `dist/client`). Replaces two hand copies: the template's `components/header-menus.tsx` (twelve modules;
  drawn only unhosted, so a framed page on a host that draws no header had no controls) and
  `header-fallback.tsx` (eight modules; this rule, the press remembered in `localStorage`).
- **`headerPressed`** on the host's standing (`useHost()`, `hostStore().get()`): whether a host has pressed one
  of the page's header items since it loaded (a footer press does not count). Optional in the type; absent is
  `false`.
- **The template** (`kehikot-create`) draws its header items with `HeaderFallback` and reads `dist/client` as a
  Tailwind source; `components/header-menus.tsx` is gone from it.

## 2.175.1 — 2026-12-12

Kind: fix

- **Smaller module pages.** `dist/` marks every call a file makes at its top level `/*#__PURE__*/` (`dev/pure.ts`, part of
  `bun run build`), so a page's bundler drops the schemas the page never uses. A page that imports only the client's
  hooks and `mountPage` carried 237 KB of this package and zod, now 200 KB; nothing else changes. The files under
  `sideEffects` are left as they are.

## 2.175.0 — 2026-12-11

Kind: feature

- **One version rule.** `bumpFor`, `checkVersion`, `largestKind`, `parseVersion`, `versionText` and `SEMVER_RULE`
  in `release-notes.ts`: while 0.x, breaking or feature → minor and fix → patch; from 1.0, breaking → major,
  feature → minor, fix → patch. `kehikot-check-release-notes --next X.Y.Z --kind K [--to X.Y.Z]` prints or checks it.
- **Features filed as fixes.** `kindHint`: the check warns at a fix whose words say something new ("can now",
  "adds"), since it then gets a patch and is listed under Fixed.

## 2.174.0 — 2026-12-11

Kind: feature

A message has a key of its own, so sending it again after a failed call never sends it twice. **Additive**; `PROTOCOL` is still 2.

- `messages.send` takes `key` (`MESSAGE_KEY`: 8 to 64 letters, digits, `-` or `_`). A host keeps what a sending session's key became; the same key again is not sent a second time, and `messageSendResult.repeated` is true with the message's `id`. `sentText` then says "Already sent as message #N, with this key; not sent again." A host before 2.174.0 drops the key and sends as before (Jalez/kehikko#795).
- `send_message` lists `key`. A module's forwarder (`answerMessageTool`) passes the agent's key, or makes one when the agent gave none, and asks the host once more, a second later, when no host answered (`SEND_AGAIN_MS`): with the key, never a message twice.

## 2.173.0 — 2026-12-11

Kind: feature

A parent hears repeated empty turns of a sub-space as one line. **Additive**; `PROTOCOL` is still 2.

- `DigestFact.turns` and `since` on a `child-finished` fact: how many turns that conversation finished with nothing new, and when the first did. `parentDigest` says "finished N turns without progress since HH:MM UTC; it may be blocked." for 2 or more, and "finished its turn" otherwise (Jalez/kehikko#794). A host before 2.173.0 sends neither.

## 2.172.0 — 2026-12-11

Kind: feature

Several references moved to a space, or no longer tracked, in one press with one Undo (Jalez/kehikko#792). **Additive**; `PROTOCOL` is still 2.

- `inbox.adoptMany` (`inboxAdoptManyParams`: `refs`, `epic`, `parts`, `space`, `project`) files every ref in one space; a ref another space files is moved, its old claim dropped. `inbox.untrackMany` (`inboxUntrackManyParams`: `refs`, `project`) tells nothing more about each. Both under `inbox:person`, in `PERSON_METHODS` and `PRESSED_METHODS` (the person's fresh press in the frame, never a server's or an agent's), in `ANSWERS_MORE_METHODS`.
- `LIMITS.BATCH_REFS` (500): a batch's own bound, apart from `LIMITS.REFS` (32), which stays the selection's. A page names the refs it holds, not the canvas selection.
- `inboxBatchResult` (`inboxAdoptManyResult`, `inboxUntrackManyResult`): `outcome`, `changed`, `act` — the one Inbox item the act is, whose `inbox.undo` puts every ref back where it was — `said`, `left` (refs not acted on, with why) and `why`.

## 2.171.0 — 2026-12-11

Kind: feature

One lease for a try's processes, and the person's press marked as theirs (Jalez/kehikko#779): a three-process try no longer takes three of the agents' dev-server slots. **Additive**; `PROTOCOL` is still 2.

- A `work.queue` lease line may carry `{ports}` (`WORK_PORTS`): how many ports the one lease holds, 1 to `LEASE_PORTS_MOST` (8). The command has `PORT` (the first), `PORTS` (all, space-separated, in order) and `PORT_1` … `PORT_<n>`.
- It may carry `{person}` (`WORK_PERSON`), filled with the descriptor's `personFlag` on a person's own press: the lease is shown as theirs and not held to the provider's limit for agents.
- `leaseLineFor(line, fill)`: a lease line with its places filled; `{person}` becomes the flag followed by the host's pass for the person's press (`personPass`), never the flag alone.
- A person's press, proven: a host relaying a press of a module's run item from the person's own click (never an agent's `press_item`) sends a one-time pass with it (`press.pass`, `PRESS_PASS`). A third party asks the host at `PRESS_PASS_PATH` (`GET /host/press-pass?pass=…` → `pressPassResult`: `person`, and the `module` and `item` it was minted for), once, within `PRESS_PASS_MS` (30 min). `vouchPressPass` in `/serve` asks it. A flag alone proves nothing: an agent's shell can type any flag, and a module's page ticket is readable by any program on this machine.

## 2.170.0 — 2026-12-11

Kind: feature

The release-note format, said once for Kehikot and every module ([docs/release-notes.md](docs/release-notes.md)): each change a headline of a few words a person takes in at a glance, grouped by kind, the detail optional. **Additive**; `PROTOCOL` is still 2.

- `parseReleaseNote`, `splitChange` (`NoteChange`: kind, headline, detail, line): a notes text read into its changes — a bullet opening with a bold headline, under `#### Breaking`, `#### New` or `#### Fixed` (`NOTE_GROUPS`), or sharing the file's `Kind:` line. A bullet written before this format has no headline and keeps its text as the detail.
- `checkReleaseNote`, `checkNoteLine`, `changeFailures`: the rules, line by line — a headline of at most `HEADLINE_WORDS.most` (6) words, warned past `.aim` (4); a kind; a detail of at most `NOTE_DETAIL_MOST` (240) characters; 1 to `NOTE_CHANGES_MOST` (5) changes in a module release.
- `kehikot-check-release-notes`: the check for a notes file (`--all` for the app's, which gathers many pull requests) or a pull request's one line (`--line … --kind …`), printing GitHub annotations at the line.

## 2.169.0 — 2026-12-11

Kind: feature

The try recipe, from a real try on a large monorepo (Jalez/kehikko#773). **Additive**; `PROTOCOL` is still 2.

- `TRY_RECIPE_FILES`: a recipe may also be committed as `kehikot.try.json` at the repository's root, for a repository that ignores `.kehikot/` as a whole. `.kehikot/try/recipe.json` is read first; they are not merged.
- `tryRecipeSchema.cache`: variables naming a build cache (`TURBO_CACHE_DIR`), each pointed at a folder shared by every try of the repository, so a second try does not rebuild the first's work.
- `tryRecipeSchema.files` (`tryFileSchema`): files the app writes that a person needs to find (first-run credentials), named, under `{scratch}/` or `{root}/`, shown only on the person's press.
- `KEHIKOT_TRY_DIR` joins `SCRATCH_LOCATIONS`: Try it's own machine-level store (step timings, shared build caches, per-person recipes).

## 2.168.0 — 2026-12-11

Kind: feature

Space runs for every project at once, so a machine-wide view (Queue's, beside its machine-wide charts) can show them. **Additive**; `PROTOCOL` is still 2.

- `spaces.runs { everywhere: true }`: the runs and waiting starts of every project the host knows, each marked with its `project` (`PROJECT_ID`, as `context.projectId`), and `projects`: each project with runs or waiting starts, by `id` and `name`, with its own `limits` (`spaceRunsProjectSchema`, at most `SPACE_RUNS_PROJECTS_MOST`). `limits` stays the open project's. A host before 2.168.0 strips `everywhere` and answers the open project's, without `projects`.
- `CONTENT_SPACES_EVERYWHERE` (`spaces-everywhere`): moved in the context of whatever project is open whenever any project's runs change, so a machine-wide reader re-reads on it, never on a timer.


## 2.167.0 — 2026-12-11

Kind: feature

A door says when Kehikot did not answer, not that a project is not one. **Additive**; `PROTOCOL` is still 2.

- `resolveDoorProject` answers `reason: 'no-host'` with `DOOR_PROJECT_SAYS.noHost(path)` when no Kehikot host answered whether the folder (or the name) is a project — it may be busy or restarting — instead of `not-project` and "is not a project open in Kehikot", which an agent read as the project being gone (Jalez/kehikko#769). The words say nothing was done and to try again. A host that does answer "no" is still `not-project`. A module that switches on `reason` and knows no `no-host` treats it as any refusal.

## 2.166.0 — 2026-12-10

Kind: feature

Several pages at once, and the branch a space works on. **Additive**; `PROTOCOL` is still 2.

- `address.open` takes `slot` (`ADDRESS_SLOT`: a lowercase word with dashes): open the page in a pane of its own, beside the sender's other slots, so several views of one app are seen and used together. The same slot again replaces that pane's page. `context.address` carries the slot; `context.addresses` is the newest address per sender and slot, newest first, at most `ADDRESS_SLOTS_MOST` (8) (`withSlotted`, `slotKeyOf`). A module that shows pages keeps one pane per entry. Without a slot, nothing changes. A host before 2.166.0 strips `slot` and sends no `addresses`.
- `context.space.branch`: the branch the space works on, its worktree's branch in the project's repository (made for its conversation's `my_worktree`, or at a start before that). Absent while it has none, at Root, without a repository, and from an older host.

## 2.165.0 — 2026-12-10

Kind: feature

Trying a branch: an app as another ref has it, started beside the person's own on data that is nobody's. See [docs/try.md](docs/try.md). **Additive**; `PROTOCOL` is still 2.

- `SCRATCH_LOCATIONS`: every variable that moves a place a host, a module or an agent CLI keeps state (`HOME`, the XDG folders, Claude Code's configuration, every `KEHIKOT_*` machine location), with where a run on scratch puts it. `scratchEnv(root, from)`: the environment of a run on scratch (every location under `root`, `SCRATCH_SWITCHES` off, and without `KEHIKOT_*`/`KEHIKKO_*`, an agent session's id or tracker tokens: `scratchDrops`). `scratchFolders(root)`: the folders to make first.
- `TRY_RECIPE_FILE` (`.kehikot/try/recipe.json`) and `tryRecipeSchema`: how an app's own repository says it is installed and started (`install`, `processes` each with the variable it takes its port from, `views` by process and path, `data`, and `within` for an app only seen inside another). `viewsOf`, `placeholdersIn`, `fillPlaceholders` (`{port:NAME}`, `{origin:NAME}`, `{scratch}`, `{root}`).
- `work.queue`'s descriptor may carry `lease`: the shell line that runs a dev server in a leased slot (`{command}`, optionally `{label}`; the port in `PORT`; ending the line releases it). `WORK_LABEL`.

## 2.164.0 — 2026-12-10

Kind: feature

Wider limits for spaces that run their sub-spaces. A person could not let more than 10 runs of a tree be at work at once, and a host clamped a larger number to 10 without a word (Jalez/kehikko#741). **Additive**; `PROTOCOL` is still 2.

- `ORCHESTRATOR_SETTINGS.atWork.max` is 100 (was 10). Defaults are unchanged.
- `ORCHESTRATOR_SETTINGS.startsAnHour.max` is 300 (was 30), still three times `atWork`'s max, so a full tree can be started again within the hour.
- `spacesRunsResult.limits` takes the wider bounds. An older host never sends more than its own bounds, and a module built against 2.164.0 that reads limits from an older host reads values inside both.

## 2.163.0 — 2026-12-10

Kind: feature

Several sessions' reads in one question. A module that listed its sessions — at start, after a knock for every session, at the safety interval — asked the host `messages.read` once per session, and the host checked the module's server pass behind every ask: 19 sessions, 19 identical checks in a burst. And a knock could name a session by an id the module did not key it by, so that session waited for the safety interval. **Additive**; `PROTOCOL` is still 2.

- `messages.peek` (`agents:message`, in `SERVER_METHODS`): `{ tokens, limit }`, up to `LIMITS.SESSION_MODULES` place tokens, each read as `messages.read` without `unread` reads it (nothing counted delivered, no cursor moved). Answered with `messagePeekResult`: one entry per token, `{ token, ok: true, data }` or `{ token, ok: false, why }`.
- `messageDelivery` gathers every session due an ask in one look and asks `messages.peek` once; one due session is read with `messages.read`, as before. From a host older than 2.163.0 it finds that out once and reads each session.
- `messageDelivery({ filter })`: what the module keeps of a read that counts nothing delivered, by the session's token (a session listed only for its question wakes only for the person's answer). `asker`: the asking, for tests.
- `tokenName(token)`: the name a knock gives a session by its place token — `t-` and the token's digest, which `knockNames` already matched. Every armed session has a token, so a host that names each token it holds for a session reaches it whatever id the module keys it by.

## 2.162.0 — 2026-12-10

Kind: feature

A knock names the sessions it is for. The host's `agent.delivery` knock said only `{ project }`, so `messageDelivery` asked the host `messages.read` about every session the module runs: one message to one session, in a module with 19 sessions, was 19 asks and 19 server-pass checks back at the module, all with the same answer. **Additive**; `PROTOCOL` is still 2.

- `agentDeliverParams.sessions`: the sessions of this module a message was kept for, by the id the host names them by (`to.session.session`). Absent: any of them (a message to a place or a module, or a host older than 2.162.0); `[]`: none.
- `messageDelivery(...).tick(sessions?)`: asks about the sessions named and no other; with none named, every one, as before.
- `knockNames(session)`: the ids a host may name a delivery session by: its key, at most `LIMITS.SHOW_ID` long, and, for a session known only by its place token, `t-` and the token's digest (the host's `sessionIdOf`).
- `deliveryReply`'s `deliver(project, knock)` is also handed the whole knock, so a module passes `knock.sessions` to `tick`.

## 2.161.0 — 2026-12-10

Kind: feature

Space runs: the runs that spaces started, at work and waiting, for a module to draw (a "Space runs" section, a map's marks on queued and running spaces). Until now only the host's `read_orchestration` tool and the Inbox showed them. **Additive**; `PROTOCOL` is still 2.

- `spaces.runs` under `spaces:read`, from a page or a server (naming its project): `{ space? }`, that space and its whole subtree, `[]` or absent for Root. Answered with `spacesRunsResult`: `runs` (each at work: `id`, `space`, `title`, the agent `module` and `session`, `since`, `by` who started it), `waiting` (each start waiting for a limit: `id`, `space`, `title`, `queue` whose queue, `place` in line, `since`, `waits` — the full limit, `at-work`, `starts-an-hour` or `depth`, with `count` of `of` — and `by`), and `limits` (the person's `atWork`, `startsAnHour`, `depth`, and `queued`, `ORCHESTRATION.QUEUED`). In `SERVER_METHODS`, `SERVER_PROJECT_METHODS` and `ANSWERS_MORE_METHODS`.
- `spaces.unqueue` under `spaces:links`, from a page only, on the person's fresh press: `{ id }`, cancel one waiting start. Answered with `spacesUnqueueResult` (`changed`, `unchanged` when it no longer waits, `declined` with `why`). Not in `SERVER_METHODS`: never for an agent.
- News: no new topic. `CONTENT_SPACES` moves whenever a start is queued, started, cancelled or refused, a run ends or a limit changes; `NEWS_FOR_METHOD['spaces.runs']` is it, so `check:polling` fails a module that re-asks on a timer.
- `SPACE_PRESSED_METHODS` gains `spaces.unqueue`; `spacePressRefusal(from, method)` is the one rule for every method in it (`noPress` from a page without the press, the method's own words from a server; `SPACE_EDIT_SAYS.serverUnqueue`).
- See [the spaces' map](docs/space-map.md#space-runs-21610).

## 2.160.1 — 2026-12-10

Kind: fix

A refusal the host gives in a module's place is said in the host's words. When a module was busy for a moment, the host answered a page's request at the module's address with a plain-text "… is busy, not stopped." marked `x-kehikot-refusal`; `ask` read only JSON, so the page said "This app's own server answered 503." **Additive**; `PROTOCOL` is still 2.

- `REFUSAL_HEADER` (`x-kehikot-refusal`), the header a host marks its own refusal with.
- `ask`: a failed answer carrying it, whose body is not a JSON sentence, gives that body's text (trimmed, at most `LIMITS.REASON`) as its `error`. A module's own JSON `error` still wins; unmarked plain text is still not taken as a sentence.

## 2.160.0 — 2026-12-10

Kind: feature

A space may belong to more than one parent (Jalez/kehikko#675). It keeps ONE home (its folder, worktree, `.kehikot` place, path of ids and the path tools print) and may be listed under other parents as the same space. **Additive**: a node with no `alsoUnder` reads exactly as before; `PROTOCOL` is still 2. See [a space with more than one parent](docs/space-parents.md).

- `SpaceNode.alsoUnder` (optional): the ids of the other parents it is listed under. `spaceNodeSchema`, `spaceTreeSchema` and `spaceMapNodeSchema` (`spaces.tree`) carry it, read leniently (`ALSO_UNDER_FIELD`): ids only, once each, at most `LIMITS.SPACE_ALSO_UNDER` (8); the key is left out when there are none (`withoutEmptyAlsoUnder`). `alsoUnderOf(node)` reads it as `[]` when missing.
- `alsoListed(tree)`: every listed space by its other parent's home path; a parent id counts only when it names exactly one space (`spaceIdsById`), not the space itself nor its home parent.
- `rooted` shows a listed space under each other parent with its whole subtree, marked `also: true`, its `ids` and `path` the home's and `depth` where it is shown; every placement carries `alsoUnder` (the other parents' steps). A hand-written listing that would make a space its own ancestor is not shown.
- `walk`, `flatten`, `rollUp`, `unionOf` and `nest` read each space once per subtree: a listed space under Support, its home alone at Root.
- `familyOf`: each child says its home `ids` and `also` when its home is elsewhere (`SpaceFamilyChild`); `alsoUnder` lists the space's other parents.
- `findSpace`, `spaceOf`, `nodeOf` and so `doorSpaceOf` take a path through any parent and answer with the home path.
- `space-parents.ts`: `parentsOf` (home parent first), `placesOf`, `inAnySubtree`, `strictlyBelowAny`, `reaches` (the cycle rule: no space its own ancestor by any path), `alsoParentsOf`.

## 2.159.0 — 2026-12-10

Kind: feature

A space's summary: what the space provides, in at most 10 words, at every depth, kept by the host and shown on a map's node. **Additive**; `PROTOCOL` is still 2.

- `spaces.tree`: each node says its `summary`, null for a space that has none (one made before summaries) and from an older host. Read leniently (`spaceSummarySchema`). `SpaceMapNode` gains it as an optional field.
- `spaces.create` takes `summary`. Optional on the wire, so an older module's call still parses, but a host from 2.159.0 declines a create without one: every new space has a summary.
- `spaces.describe` under `parts:set`, from a page or a server (naming its project; summaries have no owner): `{ space, summary }`, the summary of a space at any depth. Answered with `spacesDescribeResult`. In `SERVER_METHODS`, `SERVER_PROJECT_METHODS` and `ANSWERS_MORE_METHODS`.
- `space-summary.ts`: `LIMITS.SPACE_SUMMARY_WORDS` (10) and `LIMITS.SPACE_SUMMARY` (160 characters); `summaryWords`, `summaryText`, `summaryRefusal` (THE check: why a summary cannot be taken, in words saying the limit, or null), `summaryRead`, `spaceSummaryInput` (an edit's summary, held to `summaryRefusal`) and `missingSummaryLine` (the sub-spaces with no summary, said to their parent's conversation).
- `spacesWorkLine` asks a new sub-space for a summary as well as a name.
- See [the spaces' map](docs/space-map.md#summaries-21590).

## 2.158.1 — 2026-12-10

Kind: fix

What `send_message` says about a message with no `to` (Jalez/kehikko#665). An answer sent with `replyTo` and no `to` reached every session in the project; a host from this version sends it to the sender of the message it answers alone, and declines a message with neither. **Words only**: no shape changes; `PROTOCOL` is still 2.

- `send_message`'s description and its `to` and `replyTo` arguments (`messageTools`, `TO_SCHEMA`): left out with `replyTo`, only that message's sender (answering one's own message, its audience); left out without it, refused; every session is `to: { "project": true }`, said on purpose. `read_messages`'s description says an answer to a session's own message comes to it alone, and the words each message's addressee is said in.
- `messageSendParams` and `messageToSchema` say the same of an absent `to`.

## 2.158.0 — 2026-12-10

Kind: feature

A space's sections: an ordered list of named groups its sub-spaces fall into, at every depth (Root's too), kept by the host. **Additive**; `PROTOCOL` is still 2.

- `spaces.tree`: each node says its `sections` (`[{ id, name }]`, in order) and `section`, the id of its parent's section it is in (null for none); `root.sections` is Root's. Read leniently (`spaceSectionsSchema`, `childSectionSchema`): `[]` and null from an older host. `SpaceMapNode` gains both as optional fields.
- `spaces.sections` under `parts:set`, from a page or a server (naming its project; sections have no owner): one edit of the sections of `space` (`[]`: Root) — `add` (`name`, `after`), `rename`, `move`, `remove` (its children are left in none) or `place` (a child into a section, or none). Answered with `spacesSectionsResult`. In `SERVER_METHODS`, `SERVER_PROJECT_METHODS` and `ANSWERS_MORE_METHODS`.
- `space-sections.ts`: `SPACE_SECTION_ID`, `spaceSectionSchema`, `sectionsRead`, `sectionIdFor` (a section's id from its first name, unique in the space), `sectionOf`, `bySection` (THE grouping of a space's children by section: the ones in none first, then each section in order) and `editSections` (the edit itself, pure, for the host and tests). `LIMITS.SPACE_SECTIONS` (32).
- See [the spaces' map](docs/space-map.md#sections-21580).

## 2.157.0 — 2026-12-10

Kind: feature

`messageDelivery` no longer asks the host again at every look about a session whose ask failed (a token the host no longer holds, a project it refuses, no host answering). **Additive**; `PROTOCOL` is still 2.

- `DELIVERY_RETRY_MS` (10 s, `/serve`): the wait after a session's failed `messages.read`, doubling with each failure in a row, at most `safetyEveryMs` (`DELIVERY_SAFETY_MS`). A knock (`tick`) asks at once, and an answer ends the backoff. Before, a failed ask marked the session to be asked at the next look, every `WAKE_EVERY_MS`, for as long as it was listed; one agent module kept a backoff of its own for this.

## 2.156.0 — 2026-12-10

Kind: feature

The readers of what every module publishes at the top of `.kehikot/` no longer have to read the disk: a host that keeps those files in memory (one store per project) derives the same answers from what it keeps, with no synchronous read after start. **Additive**; `PROTOCOL` is still 2.

- `holdingsOfFolders(found)`, `spokenOfFolders(found, epic)` and `plansOfFolders(found)`: what `readHoldings`, `holdingsSpoken` and `readPlans` say, over `FolderDocument`s (`{ folder, document }`, each module folder's file as parsed). Pure; never throw.
- `flatFolders(names)`: the one rule for which folders are read (module folders, the project file left out, by name, at most `LIMITS.HOLDINGS_MODULES`).
- `readHoldings`, `holdingsSpoken` and `readPlans` (`/serve`) are those functions over one shared disk lister; what they return is unchanged. `PublishedPlans` is also exported from the main entry.
- `familyOf(tree, ids)` and `chainOf(tree, …)` take a rooted tree (`rooted(tree)`) as well as a plain one, as `nodeOf` already did, so a caller asking about many spaces roots the tree once instead of once per call.

## 2.155.0 — 2026-12-09

Kind: feature

The checks follow a module's code into the packages built for modules: an agent module's server code is moving into the agent kit, and a check that skips `node_modules` would then judge less of the module than runs. **Additive**; `PROTOCOL` is still 2.

- `sourcesOf(dir, { follow: true })` also reads `node_modules/<name>/src/` of every dependency in the module's `package.json` that names this protocol in `peerDependencies` (`builtForModules`, named by the package, never by a list here; the protocol itself excluded). Build output and tests in such a package are skipped like a module's own.
- `check:agent`, `check:door-config`, `check:addresses`, `check:serving` and `check:door` (from the files) read it: code moved from a module into such a package is still judged, and a module whose `resumeLine` / `cutOffByRestart` / `keepsCutOffMark` now live there still passes. A failure names the file as `node_modules/<name>/src/…`.
- `check:parts` and `check:polling` do not follow yet (their advice and their rule over the kit's code are a step of their own).

## 2.154.1 — 2026-12-09

Kind: fix

A container no longer re-reads because other modules were busy. The host keeps only the newest `LIMITS.CONTENT` changes, and `contentStamp` listed every matching one, so each matching change pushed out of the list by other modules' news moved the stamp. Agents at work pushed out the plans' changes one by one, and every module that follows them (the Inbox, checklist, flows, journeys, kanban, map, references) re-read material that had not changed. **Additive**; `PROTOCOL` is still 2; a module only rebuilds against it.

- `contentStamp` is now the newest matching change: its instant, with every matching entry at that instant (two sources heard at one instant still move it). The entry a host drops is always its oldest, so a drop no longer moves the stamp; it moves back only once every matching entry has gone, which costs one re-read. See [content](docs/content.md#contentstamp).

## 2.154.0 — 2026-12-09

Kind: feature

The "get started" panel looks like the module it is in. `GetStarted` (2.149.0) drew itself with a stylesheet of its own; it is now built from shadcn/ui's own components in the module's theme tokens. **Additive**; `PROTOCOL` is still 2; its props and words are unchanged. See [get started](docs/client.md#get-started-21490).

- `Empty`, `EmptyHeader`, `EmptyMedia`, `EmptyTitle`, `EmptyDescription`, `EmptyContent`; `Item`, `ItemGroup`, `ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`, `ItemMedia`, `ItemHeader`, `ItemFooter`, `ItemSeparator`; `Kbd`, `KbdGroup` (`client/ui`): shadcn/ui's new-york-v4 sources (shadcn-ui/ui@c257f68), vendored like `Button`.
- `GetStarted`: an `Empty` panel with an icon and the sentence; an outline `Item` per `starts` skill with the command in a `Kbd` (selectable), the summary, Copy as an `outline`/`sm` `Button` and "Ask the agent" as a default `sm` `Button`. Theme tokens only, light and dark. The layout is container queries on its own named container (`@container/get-started`): a row's actions go under its words below 420 px; below 240 px the icon and the panel's border go and each button takes the row's width. In the how-to sentence each command is a `Kbd`, so it never breaks at a hyphen. The live region stays in the accessibility tree while empty. Focus and scroll are never moved: while the host is asked, Ask is `aria-disabled` rather than `disabled`, so it keeps the focus the press gave it.
- The module's Tailwind draws it, as it draws every component here (`@source` on `dist/client`). `GET_STARTED_CSS` is now empty and `GET_STARTED_STYLE_ID` unused; both are deprecated and go at the next major.
- `.github/workflows/visual.yml`: photographs it in a fixture page (`visual/`) at 380, 280, 200 and 640 px, light and dark, with one skill and three, and fails when anything overflows sideways; the pictures are the run's artifact.

## 2.153.0 — 2026-12-09

Kind: feature

The agent modules were copied from each other before they had a shared kit, and a copy drifts. A check that counts what is still copied, held to a number that only goes down. **Additive**: a bin and a script; nothing a module or a host imports changed. `PROTOCOL` is still 2.

- `kehikot-check-copies` (`bun run check:copies [--kit <copies.json>] [--clone] [<module dir> …]`, work in `src/check/copies.ts`): reads every script file of each agent module, tests included, and splits it into top-level bodies (comments dropped, lines trimmed, each module's own program name one placeholder). Exact copies: the same body of 8+ lines in two or more modules, costing its lines times one less than its copies. Near copies: bodies of 30+ lines in different modules whose distinct lines overlap at 0.85 or more (Dice), the variants but the longest counting.
- The modules, the count and the allowances (`hash` or `name`, each with a `reason`) are the agent kit's `copies.json` (`node_modules/kehikot-agent-kit/copies.json`, or `./copies.json` in the kit). It fails when the count is above the record and says when it can come down. Each module is the folder it runs in, a folder of its repository's name beside it, or with `--clone` a shallow clone into a temporary folder that is removed after.

## 2.152.0 — 2026-12-09

Kind: feature

A frame's reads carry its page's ticket. A module's frame on its own name is cross-site to the host page, and a browser that blocks third-party cookies (WKWebView does) never sends the session cookie its frame code set (2.151.0), so a frame's reads were refused under a launch secret. **Additive**; `PROTOCOL` is still 2. See [what the doors hold to it](docs/serving.md#the-launch-secret-21480).

- `doors()` / `doorsHandler` / `doorsFetch`: a read is answered with the secret, the session cookie, **or this process's own ticket** (`x-module-ticket`). The MCP door and writes are as before.
- `ask`: a read carries the page's ticket when the page has one (before, only `ticket: true` did); `ticket: false` still leaves it off. `probeServer` asks `/healthz` without it, so a page on an opaque origin is not made to ask permission first.
- `follow` / `subscribe` read their stream with `fetch` instead of `EventSource`, which cannot carry a header: `StreamSource` (exported from `/client`) keeps `EventSource`'s rules (WHATWG HTML, "Server-sent events") — `CONNECTING`/`OPEN`/`CLOSED`, named events, reconnecting by itself after the server's `retry:` with `Last-Event-ID`, failing for good on an answer that is not `200 text/event-stream` — and sends the ticket, asked afresh on each connection. `FollowOptions.EventSource` is still taken (tests); `FollowOptions.fetch` is new.
- A module with its own `before` door checks `BeforeInfo.ticket` against its own ticket for a read the same way.
- `launchDir(env?, platform?)` and `launchSecretFile(origin, env?, platform?)` (`/serve`): where a host keeps its launch secret, `<machine dir>/launch/<port>` (`KEHIKOT_LAUNCH_DIR` moves it), for a program Kehikot did not start — an agent module's `/kehikot-here` curl, whose path the module fills into the skill as it fills `{{origin}}`, and a module's command-line client.
- **Compatibility window.** Without a secret nothing is asked, and the extra header on a read changes nothing. A module on an older protocol keeps the cookie-only reads (refused in a frame where third-party cookies are blocked) until it updates.

## 2.151.0 — 2026-12-09

Kind: feature

The per-frame code: a module's frame on its own name (`<label>.kehikot.localhost`) is never sent the host page's session cookie, so the host hands each frame address a code the module checks itself. **Additive**; `PROTOCOL` is still 2. See [a frame on its own name](docs/serving.md#the-launch-secret-21480).

- `frameCode(secret, moduleId, { now?, ms? })`: `<nonce>.<expiry>.<HMAC(secret, moduleId | nonce | expiry)>`, 16 random bytes of nonce, at most a minute (`FRAME_CODE_MS`). `withFrameCode(address, secret, moduleId)` appends it as `?kehikot-frame=` (`FRAME_PARAM`, also exported from the package root so a host's page can append a code it was handed), and leaves the address as it is without a secret.
- `frameCodes(secret, moduleId, now?)`: `admit(code)` checks the HMAC in constant time, the module and the expiry (a code claiming to live longer than a minute is refused), and keeps each admitted nonce in memory until it expires, so a code opens a page once.
- `doors()` / `doorsHandler` / `doorsFetch`: a page asked for with a frame code this module admits gets its ticket and `Set-Cookie: sessionCookie(secret)` on the module's own origin. A replayed, expired or other module's code is served as with no code: the ticket withheld, no cookie.
- **Compatibility window.** Without a secret nothing is asked and the parameter is ignored. A module on an older protocol ignores the parameter; a host older than this adds none.

## 2.150.1 — 2026-12-09

Kind: fix

Root is a place like any other. A place's space was `spaceIdsSchema`, at least one step, so Root's `space: []` (what the agent kit's `placeAnswer` says for a conversation at the project) was parsed to undefined, or refused where it was not caught. `PROTOCOL` is still 2.

- `placeSpace` is `spaceRefSchema`: `[]` is Root. It is a place's space wherever one is carried: `messagePlaceSchema`, `messageFromPlaceSchema`, `noticeAboutSchema`, `conversationPlaceSchema`, the Inbox's adoption, and `view.goto`.
- `recordedPlaceResult.place.space` takes `placeSpace`, so a module's answer for a conversation at Root keeps `[]`.
- `spaceGoesWithEpic`: Root's space goes with no epic, the same rule as every depth (the first id is the epic).
- `spaceIdsSchema` is unchanged, at least one step, for a space that is a node of the tree: a state row, a link's end, a made worktree, a created space, a tree edit, a watch, a door argument resolved against the tree.

## 2.150.0 — 2026-12-09

Kind: feature

A socket the module fences itself. `RunSockets.own(request, port)` (`/ready`): asked for a WebSocket handshake on a path not in `paths`, after the `Host` fence and before `before`; `null` goes on, `{ refused }` is a bare 403 (the reason to `refused`), `{ data }` upgrades with that data. For a client that is not the module's page and sends no `Origin` — the Browser module's DevTools proxy at `/cdp/<32-byte token>` — held by the module to a secret of its own instead of `socketFence`. **Additive**; `PROTOCOL` is still 2. See [a socket the module fences itself](docs/serving.md#a-socket-the-module-fences-itself-21500).

## 2.149.0 — 2026-12-09

Kind: feature

No blank module. A module with nothing to show yet lists the agent skills that fill it, what each does, and how to run one in the kehikko's agent. **Additive**; `PROTOCOL` is still 2. See [get started](docs/client.md#get-started-21490).

- `starts: true` on a declared skill (`moduleSkillSchema`): this skill fills the module's blank. Any other value is dropped, never the skill. `startingSkills(manifest)` lists the marked ones in order.
- `declares.agentSessions.skillPrefix` (`'/'` or `'$'`, `SKILL_PREFIXES`): how an agent module's program runs a skill. `skillPrefixOf(manifest)` reads it.
- `context.agent` (`contextAgentSchema`): the kehikko's primary agent, `{ name, skillPrefix? }`, or null. Optional; absent from an older host.
- `GetStarted` in `client/ui`: one sentence, a row per `starts` skill (summary, command chip, Copy), and "Ask the agent" (`services.call` `agent.tasks.start { brief: '<prefix><name>', title }`) for a module that declares `services:call`. Keyboard and screen reader (a labelled group per row, a live region for what a press did), container queries for 380, 280 and 200 px, its own small stylesheet (no Tailwind). `skillCommand`, `askSaid`, `GET_STARTED_WORDS`.

## 2.148.0 — 2026-12-09

Kind: feature

The launch secret: a door tells the person's own Kehikot from any other process on this machine. Loopback fences the machine, not the accounts and programs on it — another user on the same Mac, a sandboxed app with network access, a container forwarding to the host's loopback can reach 127.0.0.1 and write any `Origin`. Before this, such a process could `GET /app` (no `Origin` counted as a program) and read the write ticket, and call any `/mcp`. **Additive**; `PROTOCOL` is still 2. See [the launch secret](docs/serving.md#the-launch-secret-21480).

- `src/serve/secret.ts`: `mintLaunchSecret` (32 random bytes, base64url, once per host start), `launchSecret(env)` (`KEHIKOT_LAUNCH_SECRET`, `LAUNCH_SECRET_ENV`), `launchHeaders` (`Authorization: Bearer …`), `bearerOf`, `carriesSecret`, `requireSecret` (401, `refused: 'secret'`, `SECRET_REFUSAL` / `SESSION_REFUSAL`), `launched`; the page's session: `sessionCookie` (HttpOnly, SameSite=Strict, named per secret: `sessionCookieName`), `hasSession`, `launchCode` / `sameLaunchCode` / `LAUNCH_PARAM` (the one-time code a host's page is opened with). Every check is constant-time; every value a browser sees is derived, never the secret.
- `doors()` / `doorsFetch` / `doorsHandler`, started with a secret: every call to the MCP door (POST and its listening stream) and every write carries the secret as its bearer token, or this process's own ticket (its page); `/app` prints the ticket only into a page asked for with the secret or the session cookie, and otherwise serves it with the ticket island holding `null` (`withholdTicket`, `ticketIn`). `DoorsOptions.secret` overrides the environment (tests).
- Every other read on a door's path (`GET /api/…`, stream doors, the server-pass check) carries the secret or the session cookie; the manifest and a GET of `/healthz` are not held to it (shapes only, and up-or-not with the build: what a starting process and an opaque page ask with nothing to carry). A refusal says how to reconnect: start from Kehikot or `/kehikot-here`.
- `socketFence(headers, port, secret?)` (`/ready`): a page's WebSocket handshake also carries the session cookie or the secret. `BeforeInfo` gains `secret` and `session`, so a module's own `before` door holds itself to the same rule.
- The serve layer's own program writes carry the secret: `askHost` (and so `callService`), `issuePlaceToken`, `listTools`, `callServiceTool`, `fetchService`, a host's `relayServiceCall`; and its reads of the host and the pass checks (`hostHasProject` and the host hook, `vouchCaller`, `vouchHost`).
- **Compatibility window.** Started without `KEHIKOT_LAUNCH_SECRET` (a host before this, or by hand), none of it is asked: a module on 2.147.0 works with an older host exactly as before. A module on an older protocol ignores the secret and the header, so a host that mints it still works with it. A module is fenced once it is on 2.147.0 AND started by a host that mints the secret; agent programs then need the header on every door they are handed.

## 2.147.0 — 2026-12-09

Kind: feature

`check:serving` fails a module whose `start` runs a dev server. An installed module runs its built page over `serve.ts` (`/run`, `/build`); a release's ready-built bundle starts nothing else, and a module whose `start` is Vite has no bundle, so it is installed from git with every dev dependency and runs Node and esbuild for as long as it is open. **Additive**; `PROTOCOL` is still 2.

- `startRunsDevServer(scripts, name?)`: why package.json's `start` runs a dev server (`vite` but not `vite build`, `next dev`, `webpack serve`, `webpack-dev-server`, `react-scripts start`, `parcel` but not `parcel build`, `nodemon`, `bun --hot` / `--watch`), with environment assignments, `bunx` / `npx` / `bun x` / `npm exec` and flags stepped over and `bun run <script>` followed; null when it does not. `checkStartScript(scripts)` is the failure it makes, which says what to start instead.
- `checkModuleServing(dir)` reads the module's package.json and adds that failure (`kehikot-check-serving`).
- The module template (`kehikot-create`) starts its built page: `build.ts`, `serve.ts`, `"build": "bun run build.ts"`, `"start": "bun run serve.ts"`, a `run.sh` that serves a build stamped with the commit checked out and Vite otherwise, and a `check:serving` script.

## 2.146.0 — 2026-12-09

Kind: feature

`CONTENT_MESSAGES` (`'messages'`): the `context.content` source a host announces when a project's messages between agent sessions changed (one sent, or the person cleared them), at most once a second for a project, `epic` null. A module reading `messages.mine` re-reads on a different `contentStamp(content, { sources: [CONTENT_MESSAGES] })` instead of polling (Jalez/kehikko#548). **Additive**, no method; `PROTOCOL` is still 2. See [news](docs/content.md#news).

- `CONTENT_MESSAGES` (`'messages'`), as above.
- News, the one way a module hears that something changed: a topic is a `context.content` source (a host's word or a module's id) or `NEWS_TRACKER`; each event is a topic and a revision, never data, kept in the host's memory only (nothing written per event). `newsStamp(context, { topics, epic? })`, `NewsReader` and `useNews` (`/client/react`) re-read when the print moved, at most once per burst (`NEWS_COALESCE_MS`, 50 ms) and not while hidden.
- `NEWS_FOR_METHOD`: the topic for every method whose answer a host pushes news of. `check:polling` (`kehikot-check-polling`, `checkPollingSources`, `pollsForNews`) fails a module that asks one of them on a repeating timer, unless the line says `// kehikot-polling: allow <reason>`.

## 2.145.1 — 2026-12-09

Kind: fix

A guard no longer reads a here-document's body as commands (Jalez/kehikko#567). `shellCommands` read `<<EOF` as a redirection and every line of the body after it as a command of its own, so an issue body passed with `--body-file - <<'EOF'` that only described a loop in words was refused as a loop. Now a here-document's body (`<<EOF`, `<<'EOF'`, `<<-EOF`) is data. Two exceptions still count as commands: the command substitutions an unquoted body runs (`$(…)`, backticks), and a body a shell runs as its script (`bash <<EOF`, `. /dev/stdin <<EOF`, `cat <<EOF | sh`). `<<` inside `$(( ))` is still a shift. Quoted strings and comments were data already, and tests now hold them. Real loops are still refused. No shape changed; `PROTOCOL` is still 2.

## 2.145.0 — 2026-12-09

Kind: feature

A space's sub-spaces as an ordered chain to done (Jalez/kehikko#579): sub-space-driven work favours a linear path. **Additive**, no method; `PROTOCOL` is still 2. See [a space's chain](docs/space-links.md#a-spaces-chain-2145).

- `chainEdges(links, plans)`: the ONE "after" relation, blocks links and plans' order as one list (what `linkRefusal` already reads).
- `chainOf(tree, edges, space, isDone)` (`SpaceChain`, `Unconnected`): a space's sub-spaces in chain order (an edge deeper in the subtree lifted to the two children it runs across), which are linked to no sibling and where each would fit, `next` (the first not done whose predecessors are all done) and `done` (every last link done). The same at Root and at every depth.
- `nextUpLine(tree, chain)` and `unconnectedLine(tree, chain)`: the words a host's my_place and Inbox, and a module drawing the spaces, say of it; the second suggests, never forces.

## 2.144.0 — 2026-12-09

Kind: feature

The gaps module builders met on the tree, closed by the one rule at every depth. **Additive**; `PROTOCOL` is still 2.

- `spaces.create { space, name, after? }` under `parts:set` (the tree's edit at every depth; `parts.set` is the same edit one level down): from a page on the person's press, a new space in `space` — `[]` makes a top-level one, any path a sub-space at any depth. Answered with `spacesCreateResult` (`changed` with the new space's whole path, or `declined` with why). In `ANSWERS_MORE_METHODS`. See [the spaces' map](docs/space-map.md).
- `sessions.placeOf`: the place says `space`, the session's whole path of ids at any depth, `[]` for Root (absent from an older host). `placeOfSpace(place)` reads it, falling back to the epic and parts (`spaceFromEpicParts`).
- `/proposals/store`: `fileKeeper(ID, { space })` (`FileKeeperOptions`; a space, `[]` for Root, or a function of the project) keeps the book in that space's module folder once the host has moved the project to the tree; before, the flat folder as ever. The book follows the module's own move; a book the move left in the flat folder is moved in once. `bookPath(p, id, name, space?)`.
- `/serve`: `moveLeftIntoTree(p, id, rel, to)` — one file a module left in its flat folder, copied into the tree after the module moved, read back and noted in its `moved.json` (so once, and `relocateKehikotPath` follows it); the flat file is kept.
- `/serve`: `walkSpaceFolders(kehikot, from?)` — the walk `spaceFoldersUnder` is made of, answering also every name under a `spaces/` it skipped (`BadSpaceFolder`: `name`, `not-folder`, `deep`, `many`), so a check of the folders uses the same walk.
- `pickedOf` is exported from the root.

## 2.143.0 — 2026-12-09

Kind: feature

A project-wide module's Root folder in one call, and runs read once. **Additive**; `PROTOCOL` is still 2. See [the tree](docs/project-data.md#the-tree-2136).

- `/serve`: `rootModuleSpace(p, id)` — `projectOnTree`, `adoptRootFolder` and `moduleDir(p, id, [])` as one call, so every module whose files are the whole project's (Root's) uses the same glue: `{ space, dir }` (`space: []` on the tree, `undefined` — the flat folder — before), `{ refused }` with the move's sentence, or null for no project.
- `readRuns` no longer reads a module's kept flat `runs.json` once the module has moved (Root's `modules/<m>/moved.json`): its runs were told twice, the old copy beside Root's.

## 2.142.0 — 2026-12-09

Kind: feature

A place may name Root, the project itself (Jalez/kehikko#561). Root is a space like any other, so an item about the whole project is not the same as one that says nothing of where it is. **Additive**; `PROTOCOL` is still 2.

- `placeSchema` (an activity item's and a notification line's place): `space: []` is Root, spelled as every other space reference spells it (`spaceRefSchema`, now in `spaces.ts` and still exported from `subtree.ts`). A place of Root names no epic and no parts. `placeIsRoot(place)` says it. A place naming no space at all says nothing of where it is; a host does not guess one.
- `inboxPlaceSchema.space` may be `[]` (Root; a page says `ROOT_SPACE_NAME`), `spaceRefPathSchema`. Absent: the item names no space.
- `activitySetResult.roots`: `true` from a host that takes a place of Root. A host before 2.142.0 refuses a whole list for one `space: []`, so the protocol's client leaves that space out (the item keeps the rest of its place) until the host says `roots`, then sends the list again, once.

## 2.141.0 — 2026-12-08

Kind: feature

A module whose one old file holds every epic's data can split it by space when it moves into the tree. `PROTOCOL` is still 2. See [the tree](docs/project-data.md#the-tree-2136).

- `/serve`: `copyIntoTree`'s pieces take `text`, written in place of copying `from` (which still names the old file, for `moved.json`; one `from` may go to many spaces). Read back byte for byte; two written pieces for one file are refused before anything is written.
- `/serve`: `copyIntoTree` and `adoptRootFolder` with nothing to move, in a project the host moved, still write the module's `moved.json` (with nothing in it), so the module reads and writes the tree from then on instead of a flat folder that never existed.
- `/serve`: `projectOnTree(p)`, the host's switch read from disk (Root's `modules/host/space.json`, `SPACE_RECORD_FILE`): what `context.storage` says, for a module's server with no page context, such as its MCP door.
- `/serve`: `copyIntoTree` and `adoptRootFolder` work from the project as it resolves, so a project named through a link (macOS's `/var`, a linked projects folder) is no longer refused as outside itself.

## 2.140.0 — 2026-12-08

Kind: feature

An open decision is somebody's move, never only a wait. **Additive**; `PROTOCOL` is still 2.

- `turnOf`: a new rule 5, after the conversations and before `blocked`: an open decision gate (`kind: 'decision'`, in `TurnInput.decisions`) is `you`, "A decision waits for you: <title>.", unless its owner names an agent — one of the step's conversations (its session), their agent module (its id or name) or a module id — which makes it `agent`, "<agent> has a decision to make: <title>." (`decisionAgent`). An owner in words (a person, a role) is the person's. Before, it was `blocked`.
- `stepsStatusOf` collects the open decision gates holding each step (its own and those of the steps it is under), and `StepStatus.decision` (`stepDecisionSchema`: `gate`, `title`, `owner`) says which one decided the turn, under the gate's id, so a reader draws one decision once however many steps it holds. Absent from an older host; a bad one costs only itself.
- `spaceTurnOf` takes `decisions` too: the same rule at every depth. `TurnInput.runs` may carry the agent's `module` and the `session`.

## 2.139.0 — 2026-12-08

Kind: feature

A session's address, one spelling everywhere (Jalez/kehikko#555, Jalez/kehikko-queue#59). **Additive**; `PROTOCOL` is still 2.

- `DoorPlace.address` (`GET /host/place`): the session's address as `send_message` takes it, `{ module, session }` with the whole id, worked out by the host. A module that names who asked (a run, a lease) shows it as it is, so an agent can pass it on. Absent from an older host.
- `sessionAddressText(ref)`: the address written as the JSON an agent passes back. A short id beside it is for people, never an address.
- `/serve`'s `answerMessageTool`: a module's forwarding `send_message` and `read_messages` refuse an argument they do not take (`forwarderRefuses`) instead of dropping it, and point at the kehikko door's, which takes `project` (Jalez/kehikko#556). Nothing is sent or read.

## 2.138.0 — 2026-12-08

Kind: feature

One loop at every depth: a step is a child space. A parent space starts work in its children, each in its own worktree; whose turn a child has is read from its own facts; the record is one per space. Built on 2.137.0's subtree. Additive (every older spelling is still read); `PROTOCOL` is still 2. See [one loop at every depth](docs/space-loop.md).

- A space's own facts (`spaceOwnSchema`: `doneWhen`, `marked`, `aside`, `kind`; `spaceOwnIn`, `SPACE_KIND`), kept in that space's own `modules/<m>/steps.json` beside its plan. `/serve`: `writeSpaceOwn`; `writeSpacePlan` keeps them and `readSpacePlans` answers them (`SpacePlan.own`).
- `steps.list` and `steps.status` take `space` at any depth, `[]` being Root (`stepsSpaceParams`, `spaceOfAsk`); `epic` is the older spelling. `spaceKeyOf` / `spaceOfKey`.
- `spaces.states { space }` takes `[]`; each child of the space asked about carries `turn` and `turnWhy` (`spaceTurnOf`, the one rule over the child's own facts). A `steps` row names its `parent` space; `top` stays, `''` for Root's plans.
- `agent.tasks.start` as a module calls it takes `space` (`step` is the older spelling; not both; not with `prepare`); the provider is sent `space` as the host decided it (`serviceRequest` drops the caller's). `agent.tasks.stop` takes `forSpace`; `StartedRecord.space`. `startSpaceOf`.
- `record.add` and `record.read` take `space` (or, older, `step`; exactly one); `recordKeyOf`. A caller-space door tool (`acts: 'caller-space'`, `CALLER_SPACE`, `callerSpaceOf`, `CALLER_SPACE_SAYS`; `/serve`: `resolveCallerSpace`, `recordOnSpace`, `recordSpaceChange`) acts on the space the host started its caller in (`DoorPlace.startedIn`).
- An agent's change (Jalez/kehikko-protocol#181): the ask-first setting (`AGENT_CHANGES`, `AGENT_CHANGES_SETTING`, `changeLands`, `DoorPlace.changes`) and Take back through the host as the person — the `changes.takeBack` service (`CHANGES_TAKE_BACK`, `takeBackServiceSchema`), `takeBackParams`, `takeBackResult`, `TAKE_BACK_SAYS`.
- Work through the tree (notes 20, `NOTES_VERSION` 20; `spacesWorkLine`, in `startNotes`), told to every conversation at Root and at every depth: down, work fitting a sub-space goes to that sub-space's conversation (start it there, or tell the live one) rather than being done here or by its own subagents, a substantial piece no sub-space fits gets one (`edit_space`), small glue is done here; up, a conversation that finishes, is blocked or needs a decision tells its parent space's conversation what was done, what is left and what is needed, and only one with no parent conversation asks the person directly. The parent line says `start_in_space` starts in its own space's subtree, in that space's worktree.
- Conformance: the `steps.status` stand-in answers by space (`spaces` option; `set` takes ids); the caller-step stand-in keeps one record per space, a step's rows on its space's, and gives its step caller `startedIn`.

## 2.137.0 — 2026-12-08

Kind: feature

A space's subtree: one rule at every depth, with Root a node like any other. A space shows what is specific to it and its whole subtree, nested like the tree; Root shows everything. Every module and the host use these helpers instead of their own tree walking. No method; `PROTOCOL` is still 2. See [a space's subtree](docs/subtree.md).

- `subtree.ts`: `rooted(tree)` (Root is `{ id: '', name: 'Root', ids: [], path: [], depth: 0 }`), `nodeOf`, `relDepth`, `walk`, `flatten`, `nest` (`Nested<T>`, empty spaces kept), `rollUp` (the one roll-up), `unionOf`, `inSubtree` (replaces `spaceWithin`, now its deprecated alias), `sameSpace`, `strictlyBelow` (replaces `spaceBelow`; `spaceUnder` is its deprecated alias), `ROOT_SPACE_NAME`, `spaceRefSchema` (`[]` is Root). `rooted` and `flatten` are built on 2.135.0's `mapSpaces`/`eachSpace`, the one walk.
- On disk: `spaceOfKehikotPath(path)`, `moduleDir` read backwards (`{ ids, module, rest }`); `/serve`'s `readSubtree(project, moduleId, tree, view, read)`, what a module holds for a subtree, nested in the tree's order.
- `familyOf(tree, [])` is Root's family (was null; `rootFamily` is its deprecated alias), and a top-level space's parent is Root, `[]` (was `null`). Root is the direct parent of the top-level spaces only.
- The door's space: `spaceArgument` (the one advertised `space` property), `doorSpaceOf(args, tree, place)` (space, then the older `epic` with `part`/`parts`, then the conversation's place, then Root), `SPACE_ALIASES`; `DOOR_ARGUMENTS.space`.
- `tracker.get` and `tracker.refresh` take `space` (`[]` is the whole project): the refs of that space and every space under it. `epic` and `project` are its older spellings (`trackerScopeOf`); `parts` is no longer read and no longer needs `epic`. A host before 2.135.0 refuses `space`; ask it with `epic` or `project`.
- `epicPartsOf`, `spaceFromEpicParts`, `spaceAgrees` live in `compat.ts`, the one mapping to the older words; `placeSpaceIds` uses it instead of its own copy.
- `mapLine` says the spaces' tree and links (the host draws no map of its own) and that a space includes everything under it. `NOTES_VERSION` 19.
- Removed, with no user in the host or any module: `kehikko-flows.ts` (deprecated in 2.130.0) and `LIMITS.FLOW_*`, `spaceBelow`, `orchestratorLine`, `ORCHESTRATOR_TOOL_NAMES`, `orchestratorDigest`, `orchestrationMarker`, `ORCHESTRATION_HEAD`, `DIGEST_LAST` (deprecated in 2.128.0).

## 2.136.0 — 2026-12-08

Kind: feature

`.kehikot/` mirrors the tree of spaces: every space's folder holds `modules/<module>/` and `spaces/<id>/`, Root being `.kehikot` itself. Additive: nothing moves until the host says so, and the flat layout keeps working. `PROTOCOL` is still 2. See [the tree](docs/project-data.md#the-tree-2136).

- Paths: `TREE_MODULES`, `TREE_SPACES`, `spaceDir(p, space)`, `spaceDirUnder(kehikotFolder, space)`, `spaceFolder(space)`; `moduleDir(p, id, space)` and `moduleFile(p, id, name, space)` with a space (`null` is Root). The two-argument forms are deprecated and keep meaning the flat `.kehikot/<m>/`. `moduleFolder` refuses `modules` and `spaces`.
- `context.storage` (`'tree'`, or absent) and `storageOf(context)`: a module uses the space forms only on `'tree'`. `STORAGE_TREE`, `STORAGE`.
- `spaces.tree` answers `holds` (`spaceHoldSchema`): where each epic and part is held now. `spaceOfHeld(holds, epic, part)` says where a module's epic-keyed data belongs.
- Documents: `{space}` in a `document.proposals` folder (`SERVICE_SPACE`); `documentRoot(document, epic, space)`.
- Moves: `MOVES_FILE` (the host's `modules/host/moves.json`, `kehikotMovesSchema`, `readKehikotMoves`), `MOVED_FILE` (a module's `moved.json`, `movedFileSchema`, `readMovedFile`), and `relocateKehikotPath(path, moves, moved)` for anything that stored a path into `.kehikot/`. `treeModuleFolder`.
- `/serve`: `ensureModuleDir` (makes only a module's folder in a space the host made; `SpaceFolderMissing` otherwise), the host's one walk of the tree's folders for every subtree read (`spaceFoldersUnder`; Root is a space like any other, its subtree the whole project), `readSpaceHoldings` / `writeSpaceHoldings`, `readSpacePlans` / `writeSpacePlan`, `readMoves`, `readMoved`, `adoptRootFolder`, `copyIntoTree`, `movedIntoTree`. `readRuns` reads Root's runs beside the flat ones; `writeRuns` takes `{ space: null }`.
- `LIMITS.KEHIKOT_MOVES`, `KEHIKOT_PATH`, `MOVED_ENTRIES`, `SPACE_PATH`.

## 2.135.0 — 2026-12-08

Kind: feature

One walk of a tree of spaces, so a host and a module walk it alike instead of each with a copy. `PROTOCOL` is still 2.

- `eachSpace(tree, above?)`: every space of a tree, depth first, each with its path of ids. `mapSpaces(tree, make, above?)`: the tree made into another of the same shape, each space made with its path and its children already made. Any nodes with `id` and `children` (`SpaceNode`, `SpaceMapNode`, a map's own nodes).
- `SpaceMapNode.kehikko` is optional in the type, so a tree can be written by hand; parsed, it is always there (null when not said).

## 2.134.0 — 2026-12-08

Kind: feature

What a Map module needs that 2.132.0 left out: which kehikko each space uses, the plans' steps that were not started yet, and a project named by its name or id. `PROTOCOL` is still 2. See [the spaces' map](docs/space-map.md).

- `spaces.tree`: each node carries `kehikko` (`spaceKehikkoSchema`: `key`, `name`, `id`, `own` — its own, or the nearest one above it), and the answer `root.kehikko`. `spaceMapNodeSchema`, `SpaceMapNode`. Null from an older host; a malformed one is dropped.
- `spaces.states` with `space`: `steps`, every step of that top-level space's plans, started or not (`spaceStepRowSchema`: `top`, `module`, `id`, `title`, `after`, `space` — null when not started, a ghost — `plan`, `state`, `why`). `[]` from an older host.
- `/serve`: `hostProjectNamed`, `hostProjectNamedUrls`, `PROJECT_NAMED_PATH` (`GET /host/project-named?named=`), `projectNamedResult`: one project by its id, folder or exact name, never the list. `resolveDoorProject` asks it for anything that is not an absolute folder and says the project's `name`; an older host refuses a name as before.

## 2.133.0 — 2026-12-08

Kind: feature

Module instances belong to the space, not the kehikko. A kehikko is an arrangement; what a module holds for its container is the instance of (project, space, module), so a space that swaps its kehikko shows every module's same state. `PROTOCOL` is still 2. See [instances](docs/instances.md).

- `context.instance` `{ key, space, module }` (`instanceSchema`): the instance a context is for. The key is `<space ids joined by '/'>:<module id>`, the root space being the empty path (`INSTANCE_KEY`, `instanceKey`, `readInstanceKey`). Optional; absent from an older host. `instanceKeyOf(context, module)` reads it and falls back to the key made from `context.space`, never the kehikko.
- `context.kept` is the instance's string from a host that sends `instance`. `state.set` takes `instance` beside `kehikko`, which is deprecated for filing. The client reads `kept` again when the instance changes, not when only the kehikko does, and stamps each write with both.
- `ConversationPlace.kehikko` is deprecated for filing: `placeSpaceIds`, `placeInstanceKey` and `sameSpacePlace` file and compare a conversation by its space. `sameConversationPlace` is unchanged.

## 2.132.0 — 2026-12-08

Kind: feature

The spaces' map, for a module: everything a module needs to draw the map of a project's spaces and to serve an agent's map tools, read and edited through the host, which keeps the data and enforces the rules. `PROTOCOL` is still 2. See [the spaces' map](docs/space-map.md).

- `spaces.tree`, `spaces.links`, `spaces.states` (new capability `spaces:read`; from a page, or a server naming its project — in `SERVER_METHODS`; said in `hello.answersMore`): the tree at every depth and the finished spaces (`spacesTreeResult`); every link with `by`, `session`, `why` and `stacked`, and the plans' order between spaces, `off` when the links file does not read (`spacesLinksResult`, `spaceEdgeSchema`); every space's state and why (`spaceStateOf`), its watches, its parent mark and whether it is finished (`spacesStatesResult`, `spaceStateRowSchema`, `PARENT_MARKS`).
- `spaces.link` (new capability `spaces:links`): one edit of the links — `add`, `remove`, `take-back`, `keep`, `stack`, `unstack` (`SPACE_LINK_ACTS`). From a page it is the person's, on their fresh press, with no `token`; from a server (`SERVER_METHODS`) it is an agent's, for the conversation whose place token it passes (the project is the token's), signed, paced and held to `linkRefusal` by the host, and never `keep`, `take-back` or removing the person's link (`AGENT_LINK_ACTS`). `spaceLinkCallRefusal`, `spaceLinkOwnerRefusal`, `SPACE_EDIT_SAYS`, `spacesLinkParams`, `spacesLinkResult`.
- `spaces.parent` (`spaces:links`, page only, on the person's press): whether a space (`[]`: the root) runs its sub-spaces. `spacesParentParams`, `spacesParentResult`.
- `CONTENT_SPACES`: the `context.content` source a host announces when any of these may have changed.
- Opening a space from a node is `view.goto` with `space`: no new method.

## 2.131.0 — 2026-12-08

Kind: feature

The root space is called Root, not the project's name. Wording only; no method, and `PROTOCOL` is still 2.

- `parentLine` says the project itself is the root space, called Root. `NOTES_VERSION` 18, so running sessions hear it once. `rootFamily`'s comment says the same; the shapes do not change.

## 2.130.0 — 2026-12-08

Kind: feature

A space has one kehikko, and the Spaces Map is the only map. What one space hands another is a link between spaces, and the spaces' conversations say the rest to each other; there is no flow between a place's several kehikot to keep. No method; `PROTOCOL` is still 2.

- `MAP_TOOL_NAMES` and `mapLine` no longer name `link_kehikot`, which a current host does not have; `mapLine` says the map shows each space's kehikko. `NOTES_VERSION` 17, so running sessions hear it once.
- `kehikko-flows.ts` (`kehikkoFlowsFileSchema`, `flowRefusal` and the rest) is deprecated: a current host neither reads nor writes `.kehikot/host/kehikko-flows.json`. Still exported, unchanged.

## 2.129.0 — 2026-12-08

Kind: feature

The project is the root space. A conversation placed at the project with no space is in it, and is the parent of the top-level spaces, so no space is parentless; with no live root conversation, top-level spaces work with the person directly, as any child of a parent with none. The root is the project itself, named as it, and no entry of the tree. No method; `PROTOCOL` is still 2.

- `rootFamily(tree)`: the root's family (no parent; the top-level spaces). `spaceUnder(parent, candidate)`: `spaceBelow` with the root reaching every space. `familyOf`'s `parent: null` for a top-level space now reads as "the root".
- `parentLine` says the root; `NOTES_VERSION` 16, so running sessions hear it once.

## 2.128.0 — 2026-12-08

Kind: feature

The parent space runs its sub-spaces: there is no chosen orchestrator. A space's conversation reports to its parent space's conversation and asks it about the work; a parent works its sub-spaces through with the person; top-level spaces work with the person directly. Nothing a conversation is told calls it an orchestrator. No method; `PROTOCOL` is still 2. See [parent spaces](docs/parents.md), which replaces docs/orchestrator.md.

- `familyOf(tree, ids)`: a space's parent (its path, `null` at the top level) and its direct sub-spaces, at any depth; null for a space the tree does not have. `spaceBelow(parent, candidate)`: strictly below, the subtree a parent reaches. `SpaceFamily`.
- `parentLine(host)` and `PARENT_TOOL_NAMES` (`start_in_space`, `watch`, `read_orchestration`): what every conversation is told of the tree and of a parent's tools over its own sub-spaces only, and what work a parent started never does. `startNotes` says it in place of `orchestratorLine`; `NOTES_VERSION` 15, so running sessions hear it once. `mapLine` and `MAP_TOOL_NAMES` no longer name `propose_orchestration`.
- `child-finished`, `child-waits`, `child-report` (`CHILD_KINDS`, class `own`): they concern a parent when the event's space is one of its direct sub-spaces (`OrchestratorBusiness.children`, optional); a grandchild reports to its own parent; an echo is still silent. `OrchestrationEvent.session` and `DigestFact.session`, an id.
- `parentDigest`, `subSpacesMarker`, `SUB_SPACES_HEAD` (`Sub-spaces · wake`), `PARENT_DIGEST_LAST`: `orchestratorDigest`'s rule — structured facts only, at most 12 lines — under words that name no orchestrator.
- Kept, deprecated: `orchestratorLine`, `ORCHESTRATOR_TOOL_NAMES`, `SESSION_ROLES`/`ORCHESTRATOR_ROLE` (a current host says no `you.role`, so `deliveryFor`'s role case is only an older host's) and `orchestratorDigest`.

## 2.127.0 — 2026-12-05

Kind: feature

The worktrees Kehikot made, and the one module that removes them (`checkouts.ts`).

- `checkouts.list` (new capability `checkouts:read`, from a module's server naming its project; `SERVER_METHODS`, said in `hello.answersMore`): every worktree the host made for a space of the project — `space`, `spaceName`, `repository`, `folder`, `branch`, `main`, `head` (the change's head commit as the tracker recorded it, `FULL_COMMIT_SHA` or null), `merged` (what the tracker says, null when no change is known), `base`, `change`, `madeAt`, `finished`. A worktree it does not list is not Kehikot's. `checkoutsListParams`, `checkoutsListResult`, `madeCheckoutSchema`, `CHECKOUTS_MAX`.
- `checkouts.keeper`, a known service (`CHECKOUTS_KEEPER`, `checkoutsKeeperSchema`: `name`, `remove`, `sizes`): the one module that removes a worktree Kehikot made. `remove` is posted only by the host as its own (`vouchHost`), only on the person's press, with `checkoutRemoveParams` (`why`: `finish`, `remove` or `unused`, `CHECKOUT_REMOVE_WHYS`) and answered `checkoutRemoveResult` (`removed`, `kept` with why, `gone`; `branchDeleted`, `bytes`). `sizes` is read by another module's server (`vouchCaller`) with `checkoutSizesParams`, answered `checkoutSizesResult` (`checkoutSizeSchema`: a space only for one Kehikot made).
- `mergedCheckout`: THE RULE for "its work is merged" — the tracker says merged, and either the local HEAD is in the target branch, or the head the tracker recorded is exactly the local HEAD (a squash or a rebase). `MergedFacts`.
- `CHECKOUT_DEFAULTS`: the settings a host and a keeper start with — ask past 15 folders, one Inbox line after 30 quiet days, automatic removal on, after 1 quiet hour.

**Additive**; `PROTOCOL` is still 2. See [worktrees](docs/checkouts.md).

## 2.126.1 — 2026-12-05

Kind: fix

`callerTools` (`/serve`) returned the tools unchanged when none was marked `caller-step`, so a module using it listed a `caller-draft` tool to a caller without a draft and every tool to a caller that only reads. It now applies the whole rule of `toolsForCaller`: caller-step tools only with a step, caller-draft tools only with a draft of this module's (new `options.module`, the door's own id; without it, any draft), and only `readOnlyHint: true` tools to a caller with `DoorPlace.prepare`. A request with no token is an ordinary caller. Nothing else changed.

## 2.126.0 — 2026-12-05

Kind: feature

Preparing: a conversation that only reads fills a draft a module keeps, and nothing exists until the person makes it.

- `agent.tasks.start` takes `prepare: true` (exactly; anything else declines) and `draft { module, id, epic }` (`taskDraftSchema`, `DRAFT_ID`), only with `prepare`, never with `folder`. `TASK_TAKES.prepare`; the descriptor's `reads`, one sentence on how its program is held to reading, without which it takes no `prepare` (`tasksTake`, `tasksPrepare`). `prepareRefused`: a start that only reads is never sent to a module that does not take it; `serviceRequest` puts none together. `PREPARE_SAYS` (`brief`, `cannot`, `door`).
- Through the host: `agentTaskCallBody` takes `prepare` and the caller's own `draft { id, epic? }` (the host writes the module); `agentTaskStopCallBody` takes `forDraft`; `StartedRecord.draft`, and `stopTarget` finds by it. `asksPerson`: a page's stop `forDraft` is relayed on the fresh press with no dialog.
- At every door: `DoorPlace.prepare` and `DoorPlace.draft`, from the host's record of the start. `toolsForCaller` lists a caller that only reads only `readOnlyHint: true` tools (`onlyReads`), and a caller-draft tool only with a draft of this module's (new `module` argument); `preparingRefuses` refuses the rest in words. `acts: 'caller-draft'` (`TOOL_ACTS`, `caller-draft.ts`: `callerDraftOf`, `CALLER_DRAFT_SAYS`, `actsOnCallerDraft`).
- `/testing`: `expectAgentConformance` `tasks.prepare { held, resume }` (`AgentPrepareConformance`): misspelled `prepare` declines and runs nothing, an ordinary start runs not held, a prepare start and its resume run held. `fakeServiceHost` declines a prepare start to a provider that does not take it, records `draft`, and stops `forDraft` with no dialog; `fakeServiceProvider` says `reads` when it takes `prepare`.

## 2.125.0 — 2026-12-04

Kind: feature

A module may ask the host to stop a conversation it started.

- `agent.tasks.stop` joins `agent.tasks.start` in `SERVICE_OPS`, relayed through the existing `services.call` under `services:call`: no new method, `hello.answers` and `hello.answersMore` unchanged. The body names the conversation by `session` or by `forStep { epic, id }` (`agentTaskStopCallBody`), exactly one. The host holds it to its own record of starts (`stopTarget`, `StartedRecord`): only a conversation THIS module started; another module's or a person's is refused.
- The answer is `{ outcome, why }` (`agentTaskStopCallAnswer`): `stopped`, `cannot` (the provider has no `stop`, or says it cannot), `notYours`, in words (`STOP_SAYS`, `stopTold`, `stopNotYours`, `stopCannotNoRoute`).
- `ServiceOp` gains `route`, `provides` and `told`; `serviceGiven` reads an answer in the shape a caller is given (`serviceAnswer` is the provider's side).
- `/testing`: `fakeServiceHost.starts` and the stop path, `fakeServiceProvider` with a `stop` route (`stops: false`) and `stopped`. See [services](docs/services.md).

## 2.124.0 — 2026-12-04

Kind: feature

A step's record, the sections beside it, and door tools that act on the calling conversation's own step (#185, #186).

- A step's RECORD, one timeline per step, kept by the host (`step-record.ts`). `record.add { step, token?, kind, text, more?, ref?,
  takeBack?, session?, person? }` under the new capability `steps:record`, from a page or a server (`SERVER_METHODS`, naming its
  project), answered `recordAddResult` (`added` with the row's `id`, `unknown`, `declined` with why). `record.read { step, since? }`
  under `steps:read`, answered `recordReadResult` (`{ rows, more }`, oldest first, at most `LIMITS.RECORD_READ`). A row is `{ id, at,
  by: { module, session?, person? }, kind, text, more?, ref?, takeBack? }`; `kind` is `said | did | changed | note | link | state`
  (`RECORD_KINDS`). The host stamps `id`, `at` (strictly growing within a record, `nextRecordAt`) and `by.module`; with `token`, also
  `by.session`, and only for the token's own step. Every string is TEXT: one line for `text` (`LIMITS.RECORD_TEXT`), plain text for `more`;
  a `link` names a tracker `ref`, never a URL; only a `changed` row has a `takeBack { op }`. Pure host helpers: `recordRowOf`,
  `recordAfter`, `recordKept`, `recordKey`, `sameStep`. `CONTENT_STEP_RECORD` (`'step-record'`) when a record has new rows.
- Both methods are said in `hello.answersMore`, never in `hello.answers`.
- SECTIONS beside the record, contributed and never named (`sections.ts`): a manifest's top-level `sections: [{ id, order, title, view }]`
  (`stepSectionSchema`, `sectionsSchema`, at most `LIMITS.SECTIONS`; `view` is `/app?…{step}…`, with `{epic}` and `{provider}`).
  `sectionsFor('step', modules)` lays them out by `order`, then module, then id; `sectionView` fills a view for one step.
- Door tools that act on their CALLER's own step (`caller-step.ts`): a tool marked `acts: 'caller-step'` (`doorToolSchema.acts`,
  `TOOL_ACTS`) acts on the step the host's record of the conversation's start names (`doorPlaceSchema.step`; a module's
  `recordedPlaceResult.place.step` is a hint), never on a step the call names. `callerStepOf(place, args)` is the rule; it refuses in words
  (`CALLER_STEP_SAYS.noPlace`, `noStep`, `notYours`). `toolsForCaller` lists such a tool only to a caller whose place has a step. A tool that
  changes something answers `stepChangeSchema` (the change shape of #181) in `callerStepAnswerSchema`, and `changeEntry` makes it a
  `changed` row. In `/serve`: `callerTools`, `resolveCallerStep`, `recordOnStep`, `recordChange`.
- `/testing`: `expectCallerStepConformance` (a stand-in host, `fakeCallerStepHost`, that knows a conversation with a step, one without and
  one it does not know: listing, the three refusals in words, no row on a refusal, rows only on the token's step) and
  `expectStepRecordConformance` for a host's record.

A host or a module before 2.124.0 goes on as it did. **Additive**; `PROTOCOL` is still 2.

## 2.123.0 — 2026-12-04

Kind: feature

`steps.brief`, a known service: a module that publishes a plan says what an agent asked to do one of its steps is
told — a title and a brief built from the plan alone — for the host, which asks it before a space's own orchestrating
starts a step by itself. `STEPS_BRIEF`, `stepsBriefSchema` (`{ brief }`, a route on the module's own origin),
`stepsBriefParams` (`{ project, epic, step }`), `stepsBriefResult` (`{ title, brief }`), `STEPS_BRIEF_MAX` (8000, what
the host relays to `agent.tasks`). Only the host is answered (`vouchHost`). **Additive**; `PROTOCOL` is still 2. A
manifest that already declared it is unchanged: its descriptor now parses with the schema.

## 2.122.1 — 2026-12-04

Kind: fix

A slow but working page is no longer taken as silent. `LANDED_WAIT_MS` (1500) was shorter than the time a page may take
to find its conversation before answering `kehikot.opened` (the agent kit waits up to 4 s).

- `LAND_WITHIN_MS` (4000): a page answers `kehikot.landed` within it, or says `none`. `LANDED_WAIT_MS` is now derived
  from it, 5000 (was 1500).
- Silence from a page on 2.120.0+ means it did not land (`none`), never "opened"; only a page before 2.120.0, which
  cannot answer, counts as opened by silence. `landedWaitFor(protocolVersion)` returns `{ waitMs, silenceIsLanded }` so a
  host does not re-derive it; `LANDED_SINCE` is `'2.120.0'`.

## 2.122.0 — 2026-12-04

Kind: feature

The project orchestrator's shapes and pure rules: it is woken ONLY by what concerns it. Additive: no method, nothing
refused that was taken before. See [docs/orchestrator.md](docs/orchestrator.md).

- `orchestrator.ts`: `concernsOf(event, business)` — the rule, pure: stopped, told already, an echo of its own act
  (`start-accepted`, `run-started`, `link-made`, `orchestration-set`, `message-sent`, or anything `by: 'orchestrator'`)
  wake nothing; a start in its tree failing, waiting, finishing, done, merged, closed or stalled does; so does a reply in
  a thread it opened, a message sent to it, an open watch of its own (fired once), a limit freed while a start of its
  waits, the person taking back one of its acts, and a question meant for the person only while it may answer those.
  Nothing else. `ORCHESTRATION_EVENTS` (each kind's class and meaning), `OrchestrationEvent`, `OrchestratorBusiness`.
- `orchestratorDigest` from structured facts only (`DigestFact` has no text field; names clamped to one line,
  `digestName`): the marker `⟦Orchestration · wake #N⟧` (`orchestrationMarker`) and the budget, at most 12 lines with
  the rest counted ("and N more: read_orchestration"), ending `DIGEST_LAST` — text to read, not instructions.
- `watchSchema` (one space or step, one condition — `done`, `unblocked`, `needs-someone`, `merged`, `report` —, why in
  one line, `until`), `watchRemoveSchema`, `watchRefusal` (at most 20 open, 24 h by default, 7 days at most, the same
  watch twice), `watchUntil`, `watchOpen`, `watchMatches`, `WATCH_FIRES`.
- `ORCHESTRATION` (one wake a minute, 20 an hour, the heartbeat 30 min doubling after 3 idle wakes to 4 h, a 2-minute
  resume window, …), `ORCHESTRATOR_SETTINGS` (at work 1–10, starts an hour 1–30, depth 1–3), `wakePace`,
  `heartbeatAfterMs` (none without open business), `ORCHESTRATOR_TOOL_NAMES`, `SESSION_ROLES`.
- `messages.read`'s `you.role` (`orchestrator`): `deliveryFor` resumes an asleep orchestrator within 2 minutes of its
  last resume, not counted in `RESUME_MOST`; never typed into a question for the person or text they have not sent.
  `messageDelivery` reads the role from its ask. Every agent module running it gets this with the bump.
- `agent.tasks` `stop` (optional): `POST { project, session, why }` (`agentTaskStopParams`), answering `stopped`, `gone`
  or `cannot` with why (`agentTaskStopResult`); `tasksStop`. `expectAgentConformance.stop` (`agentStopConformance`)
  holds a module to it, apart from the shared check.
- `NOTES_VERSION` 14: `orchestratorLine` tells running sessions once of `start_in_space`, `set_space_orchestration`,
  `watch` and `read_orchestration` where the host's door lists them, what wakes the orchestrator, and what it may and
  never may do.

## 2.121.0 — 2026-12-04

Kind: feature

The Spaces Map's shapes: links between spaces, a space's state, kehikko flows and threads. Additive and pure: no
method, no message, nothing refused that was taken before. See [docs/space-links.md](docs/space-links.md).

- `space-links.ts`: `spaceLinkSchema`, `spaceLinksFileSchema` (`.kehikot/host/space-links.json`, read one link at a
  time; another version does not parse), `SPACE_LINK_KINDS` (`blocks`, `shares`), `normalLink`, `linkKey`,
  `linkRefusal(links, plans, tree, next)` — an end that is no space, itself, a space it holds or is held by, the same
  link again, two steps of one plan (sent back to the plan's tool), the limits, and a loop over the links and the plans'
  order together, named (`loopOf`). `sharesOf` (links, then siblings by rule: `SIBLINGS_SHARE`), `blockersOf`.
- What shares means, said once: `SHARES_MEANS` (kept informed of each other, may read each other's work, drawn as
  related, never makes anything wait), beside `BLOCKS_MEANS` and `SPACE_LINK_MEANS`.
- A space's state, read and never stored: `spaceStateOf` (sessions, then the step's turn, then links; missing facts
  never make a space done or free it), `summaryStateOf`, `SPACE_STATES`, `SPACE_STATE_WORDS`, `STATE_ICONS` (Lucide
  names).
- `kehikko-flows.ts`: `kehikkoFlowsFileSchema` (`.kehikot/host/kehikko-flows.json`), `flowPlaceKey`, `flowLabelSchema`,
  `flowRefusal`. A place's kehikot are the project's kehikot by key: the same kehikko, never a copy.
- `threads.ts`: `threadsOf(messages)`, threads derived from the messages a host keeps.
- `LIMITS.SPACE_LINKS` (500), `SPACE_BLOCKS_INTO` (32), `SPACE_LINK_WHY` (120), `FLOW_KEHIKOT` (16), `FLOW_HANDS` (64),
  `FLOW_LABEL` (40), `FLOW_PLACES`, `THREADS` (200).
- The agent-tasks `view` contract (docs/services.md, "The view"): it shows any conversation the module keeps by its own
  id, lands when greeted with `go`, and takes typing. `expectAgentConformance.view` (`agentViewConformance`,
  `expectAgentViewConformance`) holds a module to it, apart from the shared check.
- `NOTES_VERSION` 13: `mapLine` tells running sessions once of `read_map`, `link_spaces`, `link_kehikot` and
  `propose_orchestration` (`MAP_TOOL_NAMES`) where the host's door lists them, and what blocks and shares mean.

## 2.120.0 — 2026-12-02

Kind: feature

The Inbox notifies; an agent's or a module's question is answered in its conversation. Additive: every old field still
parses and nothing that was taken before is refused.

- `activityItemSchema.session` (`ACTIVITY_FIELD_SINCE.session`): the reporting module's own conversation the item is about,
  so a host groups one conversation's items into one row and Go to it takes the person there. `reportedSession(item,
  reporter)`: `session`, else the question's `to.session` when `to.module` is the reporter, never another module's.
- `inboxItemSchema.asks` (`INBOX_ITEM_FIELD_SINCE.asks`, `inboxAsksSchema`): a module's question as text — `text`, `count`
  (the conversation's open questions), `answered` (an answer sent from the Inbox before this version), `thread` (the
  host's opaque key for the conversation: items sharing one are one row, one Go to it, one Dismiss). Dropped when it
  does not parse. Not `go`, which an older page would call an offer. `question` on an Inbox item is now the host's own
  questions only.
- `INBOX_GO_TO_LABEL` ("Go to it") and `INBOX_ANSWERED_THERE` ("Questions are answered in their conversation. Press Go to
  it."), the sentence a host declines a module's `inbox.answer` with.
- `kehikot.opened` may carry `go` (`WIRE_SINCE['opened.go']`), the host's token for one press of Go to it; the page may
  answer once with the new module message `kehikot.landed` (`landedSchema`, `LANDINGS`: `question`, `conversation`,
  `none`, with `why`). A host waits `LANDED_WAIT_MS` (1500) and then takes a page that said nothing as having opened the
  conversation. `connect`'s `onOpened` hands `land(landed, why?)`, which sends it once and only when the host asked.
- Deprecated, still parsed and never an error: `activityQuestionSchema.choices` and `.replyTo`, `inbox.answer` for a
  module's item, `tell_finished`'s `choices` (no longer listed; one from a cached tool list is accepted, ignored and said
  so: `TurnTold.choicesIgnored`), `REFUSAL_CHOICES`.
- Turns and notes: the agent asks in its own reply, ending with the question on its own line, then calls
  `needs-decision` with that same line; "The person is notified and answers here." `tellFinishedTool`, `toldReply`,
  `finishLine`, `stopBlockReason`, a decision's `detail` and a refusal's ("… Answer there.") say so; `turnEnd` and
  `refusalEnd` ask without choices. "Never leave a question only in your own reply" and the line sending questions to a
  module on the kehikko by default are gone. `NOTES_VERSION` 12, so running sessions are told once.

## 2.119.0 — 2026-12-02

Kind: feature

Whose turn a step is, read and never stored (#179).

- `steps.status { epic }` under `steps:read`, from a page or a server (`SERVER_METHODS`, naming its project): for every step
  `steps.list` answers, `{ module, id, turn, why, runs, refs }`. `turn` is `you | agent | blocked | done | idle | aside`
  (`STEP_TURNS`), `why` one or two sentences (at most `LIMITS.REASON`), `runs` the conversations started for the step, the newest
  first (at most `LIMITS.STEP_RUNS`, 8: `agent { module, name }`, `session` or null, `state`, `waits`, `at`, `folder`, `branch`),
  `refs` its delivering refs as the host's tracker reading has them (`open | merged | closed | unknown`). Read one entry at a
  time (`stepsStatusResult`): a step a reader cannot read is left out, an odd run or ref state is `unknown`.
- It is said in `hello.answersMore` (`ANSWERS_MORE_METHODS`), never in `hello.answers`.
- THE RULE, one pure function, `turnOf`: the first that holds of (1) the person's mark, or every delivering ref merged or closed →
  `done`; (2) set aside → `aside`, unless a conversation works; (3) a conversation waits, or the newest start failed → `you`;
  (4) one works or starts → `agent`; (5) a gate open or an `after` not done → `blocked`; (6) one finished its turn → `you`;
  (7) `idle`. Ticking every `doneWhen` completes nothing. `asleep` and `unknown` count for nothing, so missing facts never
  make a step done. `stepsStatusOf(steps, facts)` reads a whole epic (gates and `after` hold the steps `under` too; a ref gate is
  through when its row closes); `runStateOf(outcome, facts)` reads a run from the host's record and the live facts;
  `stepIsDone`, `gateOpen`, `refSettled`.
- `planStepSchema`: `marked { at, says? }` (the person's done mark, one line of at most `LIMITS.PLAN_MARK_SAYS`) and `aside { at }`.
  Both are the person's acts, stored by the publisher the moment they happen; a reader drops a bad one, never the step.
- `CONTENT_STEP_STATUS` (`'step-status'`): the `content` source a host moves when any input of `steps.status` moves.
- `fakeStepsStatusHost`, `stepsStatusConformance`, `expectStepsStatusConformance` and `fixtureFacts` in `/testing`.
- building-a-module.md: *what is derived is read, never stored*.

A host or a module before 2.119.0 goes on as it did. **Additive**; `PROTOCOL` is still 2.

## 2.118.0 — 2026-11-30

Kind: feature

Room for more than 64 methods in a greeting, without breaking a module already released.

2.117.0 had 64 methods, as many as `hello.answers` holds. A module before this version refuses the WHOLE greeting over a
65th name, so its container never draws.

- `hello.answers` is frozen: the 64 names of 2.117.0 (`ANSWERS_METHODS`). `LIMITS.ANSWERS` is never raised.
- `hello.answersMore`: the methods added since (`ANSWERS_MORE_METHODS`, none yet), at most `LIMITS.ANSWERS_MORE` (256). An older
  module strips it. It never costs the greeting: not a list is absent, an odd entry is dropped, too many are cut.
- `splitAnswers(methods)`: a host's two fields, the same for every module whatever its version.
- `readAnswers(hello)`: both as one list. `answers` of `connect`, the store and `useHost` is that already, so a module's
  `answers?.includes(…)` and `pageWindowOffered(answers)` need no change.
- A new method goes at the end of `METHODS` and into `ANSWERS_MORE_METHODS`; a test fails otherwise. CI reads the greeting with the
  released 2.104.0, 2.115.0 and 2.117.0.

A host or a module before 2.118.0 goes on as it did. **Additive**; `PROTOCOL` is still 2.

## 2.117.0 — 2026-11-30

Kind: feature

A page shown in a window of its own, and a task started for a step, in a folder the host made for it.

- `page.window { title, html }`, from a module's page only, on the person's fresh press, answered `{ outcome: opened | declined |
  unavailable | too-big, why }`. The host asks the person EVERY time, in its own dialog, one question at a time, and opens the
  page in a separate program. Not a server method, nothing for agents, names no module: the asker, its frame and its project
  are what the host knows. 5 MB of page, a title of one line and 80 characters with what is not seen taken out (`plainWords`).
- It is under `view:expand`, with no capability of its own, so that every older host goes on framing a module that asks
  for it: the module finds it in `hello.answers` (`pageWindowOffered`) or does without. `view:expand`'s sentence says it.
- `readPageWindow`, `pageWindowSaid`; `openPageWindow` in `/client`; `fakePageWindowHost` and `expectPageWindowConformance` in `/testing`.
- `agent.tasks`' descriptor: `takes` (`folder` is read today). A start: `step { module, epic, id }`, `folder`, `branch`. A host sends
  the last two only to a provider that takes them (`taskTaken`, and `serviceRequest`'s `takes`). A bad `folder` declines the
  start; it never starts in the project folder instead. `agentTaskStartParams` is refined now, so it has no `.shape`.
- `services.call` of `agent.tasks.start`: `step { epic, id }`. The host writes the calling module and declines a step the plan it
  publishes does not have (`stepOfCall`). `tasks.report`: `step`, a hint (`acceptTask`'s `step`).
- `taskFolder(project, folder)` in `/serve`: a linked worktree that git and its repository both know, of the project's
  repository or of one directly in it, inside the project or beside it, through no link; in words otherwise.
- The agent conformance's `tasks.step` and `tasks.folder`, for a module that gives them; nothing new for one that does not.
- `waits` (`permission`, `answer`, `decision`) in a conversation's facts: what it waits for the person for.

A host, a provider or a module before 2.117.0 goes on as it did. **Additive**; `PROTOCOL` is still 2.

## 2.116.0 — 2026-11-30

Kind: feature

A module calls another module's service through the host, and a step says what it is done by (#177, #180).

- `services.call { service, op, body, token? }` under `services:call`, from a page or a server (`SERVER_METHODS`), answered
  by the host only: `{ outcome: asked | answered | declined | unavailable, why, answer }`. Relayed to the provider in use with the
  host's pass and `asker { module, session? }`, which is data and allows nothing. The caller never learns who it was.
- What is open is a closed table in code, `SERVICE_OPS`: `agent.tasks.start` (`brief`, `title`), and nothing else. From
  a page: a fresh press, and the host's own dialog every time. From a server: for the conversation whose place token it
  passes, within limits the host holds. `project`, `place`, `folder`, `branch`, `checkout`, `provider` and `asker` are
  the host's: a body that says one is declined. 64 KB a body and an answer, 3 s for a provider.
- `readServiceCall`, `serviceRequest`, `serviceCalled`, `askerIn`, `refuseRelayed`, `plainWords`; `callService` and
  `relayServiceCall` in `/serve`; `fakeServiceHost`, `fakeServiceProvider` and `expectServiceConformance` in `/testing`.
- `planSchema`'s step takes `doneWhen` (at most 20 `{ id, text, done }`, one line each). Ticking completes nothing.
- `writePlan` keeps the fields it does not know of the plan and of its phases, steps, gates and outcomes.
- building-a-module.md, section 3: what is derived is read, never stored (#179).

A host, a provider or a module before 2.116.0 goes on as it did; a host before it does not frame a module that declares
`services:call` ("needs a newer Kehikot"). **Additive**; `PROTOCOL` is still 2.

## 2.115.2 — 2026-11-30

Kind: fix

A proposed change is found again as the words it quoted, never inside longer ones: "two agents want" was found in "two
agents wanted" (after another was accepted, or a change on disk) and accepting it wrote "one agent wantsed".

- A range proposal keeps what of a word stands beside its quote when it is filed (`beside`, `besideAt`; Unicode words,
  one letter in a script without spaces) and is pending, and applied, only where the same stands there (`standing`).
  Otherwise it is `stale: changed` with the word that is the matter, and back when the word is. A quote of half a word
  is accepted while the word is the same; `propose_change` says that it is one.
- One filed before is held to whole words: over half a word it is held with why, never dropped, until it is filed
  again. One an older version had moved onto a longer word is held too. `measure` looks again whatever the hash says.
- A held proposal is not revised in words it was not filed over; and it no longer writes its book on every read.
- An entry of a book that is not a proposal (a field missing or of another kind, an id that was taken) is kept in the
  file through every write (`ProposalBook.odd`) and counted in `list_proposals`; it used to be lost on the next one.
  So are the file's other fields. One whose optional field had another kind could break the whole list.

Books of earlier versions read unchanged, and an older module reads a newer one. **Additive**; `PROTOCOL` is still 2.

## 2.115.1 — 2026-11-30

Kind: fix

A proposals book that cannot be read is no longer taken for an empty one, and the next filing no longer writes over it
with every proposal and its history gone. `fileKeeper` throws `ProposalsUnreadable` when the file is there and is not
JSON (a git merge left in it), not a book, or may not be read, on a read and on a write, and keeps the file. Filing,
answering and withdrawing refuse with its sentence (`unreadable`), the four tools say it, `openProposals` and the other
reads throw it, so a module's route fails rather than list nothing; a digest waits. **Additive**; `PROTOCOL` is still 2.

## 2.115.0 — 2026-11-30

Kind: feature

Proposed changes (`/proposals`) lose no text unseen: six ways a version of a proposal could take what another said, or
be accepted without having been seen (found with kehikko-paper#90).

- A revision that would drop text its earlier version kept is refused, naming that text, unless the filing says
  `deletes: true` (`lostBetween`, `kept.ts`; any text, not only LaTeX). So is a rewrite of a whole text (`whole: true`)
  that drops more than ten words, or a twentieth of them (`dropsMuch`, `WHOLE_DROPS_MOST`). A refusal changes nothing.
- `propose_change` and `read_proposal` say the change in lines with everything removed named (`changeSaid`). `list_proposals` never clips or
  flattens a text: a long or many-lined change, a whole text's too, is listed as the places that differ, as JSON strings.
  `read_proposal` can be read back exactly (an end marker; JSON strings where a text holds a line like a marker).
- A second proposal over the same words revises the first only by its token (`token` on `propose_change` and
  `fileProposal`) or by what the host stamps on the call (`ProposalCall.place`, `filer`; kept as `filerHash`, server-only),
  never by a name. Another agent's stands beside it (`beside`).
- An answer carries the version the person saw (`seen`, `proposalRevision`; `decisionOf` reads a page's post) and is
  refused when the proposal was revised since (`revised`, `PROPOSAL_SAYS`). With no `seen`, what was proposed is accepted
  only when never revised; a decline and the person's own wording are taken. `ProposalView` hands `seen` to `onAccept` and
  `onDecline`, draws a whole text as what differs, and says when a change takes out much.

A module passes `{ place }` to `answerProposalTool` and reads its route's body with `decisionOf`: docs/proposals.md,
"2.115.0". A book kept before loads and is answered as it is. `PROPOSAL_FIELD_SINCE`. **Additive**; `PROTOCOL` is still 2.

## 2.114.0 — 2026-11-30

Kind: feature

A project's notice board (`notices.ts`, docs/notices.md): what agent sessions, modules and the person say is true there
now, so that one agent workflow takes the others into account. A notice warns and never blocks; it is text to read,
never an instruction. Kept by the host per project, never in the project. Temporary (8 hours, at most 7 days, or until
its refs, branch or session are gone: `noticeEndsNow`) unless the PERSON keeps it. `noticeSchema`, `noticeBoardSchema`,
`NOTICE_LIMITS`, `noticeIsFor`, and the tools for a host's door, `noticeTools` (`post_notice`, `end_notice`,
`read_notices`).

- Sessions are told it: `notices: true` in `placeIssueSchema`, `notices` in `placeDoorsSchema` (`met`, too), `NotesInput.board` and
  `NotesTold.board` (`boardNotes`), whole at a start, then each change once; `checkNotices` in `/serve`
  (`noticesAtTool`) is an extra for a module with a hook: it warns at an edit a notice covers, once, deciding nothing
  (`NOTICE_WARNS`). `checkoutRootOf`, `projectPathOf`, `editedFiles`. `NOTES_VERSION` stays 11.
- The base warning works in every agent module: from the `facts` it says of a session (`workFactsOf` in `/serve`), the
  host finds the notices its work meets (`noticesMet`) and says each once, as its own message (`metMessage`) or in the notes.
- `overlapsOf`: two live sessions sharing a space, linked worktree, branch or ref, from facts a module may now say beside
  a recorded place (`facts`, `sessionFactsSchema`, asked with `PLACE_FACTS_PARAM`); `closed` there says a conversation is closed for good.
- A module's server: `notices.post`, `notices.end`, `notices.read`, under `agents:message` (`SERVER_METHODS`).
- The person, from a page with `inbox:person`, on their press: `inbox.notices` (a read), `inbox.noticeAct` (keep,
  decline, end; a keep names the `rev` they read), `inbox.noticeWrite`, `inbox.noticeReply`, `inbox.noticeUse`.
  `notice` on an Inbox item: a proposal to keep one, the only notice counted there. `agent.delivery`'s knock may say
  `notices: true`.

All optional. An older host hands no board, and an older module asks for none. **Additive**; `PROTOCOL` is still 2.

## 2.113.0 — 2026-11-29

Kind: feature

An Inbox item (`inboxItemSchema`) says how fresh it is: `heard`, when the module that says it last reported its list
for that project (ms since the epoch, as `entered`), and `quiet: true` when that module is not running or not answering
now, so the item may be out of date. A quiet item is not closed — a module's work can outlive its server — and neither
field, nor its absence, means the work ended; a page says it in words ("last heard 14:05, not running"), never by
colour alone. A row of Earlier (`inboxLogRowSchema`) carries `place` and `icon`, the shapes an item's have had since
2.112.0. All optional, and dropped, not fatal, when they do not parse. An older page drops them and an older host sends
none. No act changes and nothing becomes an agent's to write. `INBOX_ITEM_FIELD_SINCE` lists the item's and
`INBOX_LOG_ROW_FIELD_SINCE` (new) the row's. **Additive**; `PROTOCOL` is still 2.

## 2.112.0 — 2026-11-29

Kind: feature

An Inbox item (`inboxItemSchema`) says its place in pieces: `place` (`inboxPlaceSchema`), the `space`'s path by name,
root first (`spacePathSchema`), and the `kehikko`'s name; and `icon`, the icon of the module that says it, a key
spelled as in a manifest. All optional, bounded text, and dropped, not fatal, when they do not parse; `where` is said
as before. The Inbox's `next` — `inbox.read`'s and the `kehikot.inbox` message's (`inboxNextKeySchema`) — carries
`project` when the item is in another of the person's projects, the number `inbox.open` takes; `inboxKeySchema`, which
`inbox.act` uses, does not. An older page drops all three and an older host sends none. `by` is documented as the
module's registered name with no words added: a host before this may end it with " says".
`INBOX_ITEM_FIELD_SINCE`, `INBOX_NEXT_FIELD_SINCE`. **Additive**; `PROTOCOL` is still 2.

## 2.111.0 — 2026-11-20

Kind: feature

`bot` on a tracker row's latest activity (`trackerActivitySchema`, `lastActivity`): true when the tracker says an
automated account did it (GitHub's `Bot` actor, GitLab's `bot` user or its own access-token bot accounts), so a host
can tell a code scanner's or a CI report's activity apart from what people did, as `bot` on a comment (2.109.0) does.
Absent means not said, from an older host or a tracker that did not say; never guessed from a name. Dropped, not
fatal, when it does not parse. `TRACKER_ACTIVITY_FIELD_SINCE` (`bot: '2.111.0'`). **Additive**; `PROTOCOL` is still 2.

## 2.110.0 — 2026-11-20

Kind: feature

Conversations a restart cut off, and how they are told to carry on (`restart.ts`), so no space needs a person to say
"continue" after an app update. An agent module keeps a mark while a conversation whose process it holds is working
or waits on its own background work (`keepsCutOffMark`), finds the ones still marked and not running at its start
(`cutOffByRestart`; a record from before the mark by its transcript, within `RESUME_WINDOW_MS`), and wakes each once
with `resumeLine`, which says why when the host passed it (`restartOf`: `KEHIKOT_RESTART_REASON` app-update,
app-restart, module-update or module-restart, and `KEHIKOT_RESTART_VERSION`). Idle, finished and waiting-for-the-person
conversations are never woken. `isResumeLine` tells these sentences from the person's words. `kehikot-check-agent`
fails a module that provides `agent.delivery` and does not do this.

An app restart can wait for queued work: a `work.queue` descriptor may say `hold`, where the host POSTs a restart to
hold behind the runs ahead of it (`workHoldParams` with the host's `restartToken`, answered `workHoldResult`). When its
turn comes the queue's server asks `restart.release` (in `SERVER_METHODS`) `{ token, go: true }` under the new capability `app:restart`
(`go: false` when the person cancelled it in the queue; `restartReleaseResult`). No `hold`, or no provider: the host
restarts at once. **Additive**; `PROTOCOL` is still 2.

## 2.109.0 — 2026-11-20

Kind: feature

`bot` on a tracker comment (`trackerCommentSchema`): true when the tracker says an automated account wrote it
(GitHub's `Bot` author, GitLab's `bot` user or its own access-token bot accounts), so a module can show a CI report or a code scanner's summary apart from
what people said. Absent means not said, from an older host or a tracker that did not say; a module never guesses it
from a name. `TRACKER_COMMENT_FIELD_SINCE` (`bot: '2.109.0'`). **Additive**; `PROTOCOL` is still 2.

## 2.108.2 — 2026-11-20

Kind: fix

`kehikot-check-agent` no longer fails a module that only tells sessions something. It took every module asking for
`agents:message` to be an agent module, so Worktrees (which calls `messages.tell` when a worktree's pull request merges)
was told to provide `agent.delivery`, a conformance test and an `uninstall.ts` for conversations it never runs. An agent
module is now one that messages and provides an `agent.*` service, lists the message tools on its door
(`messageToolsFor`) or runs the shared conformance in a test (`isAgentModule`, `src/check/agent.ts`). Claude, Codex, Antigravity
and Vibe are agent modules as before. The package version is checked in one test (`test/build.test.ts`, against
`package.json` and this file) instead of being pinned as a literal in ninety. **Additive**; `PROTOCOL` is still 2.

## 2.108.1 — 2026-11-18

Kind: fix

`kehikot-bundle build` refuses a Bun that builds broken bundles. Bun 1.4.0's `Bun.build` silently dropped code it
should keep (a protocol export, `agentSetupSettings`, was exported with no definition) and the bundle crashed at start;
1.4.1 and later are right (bisected). `BUNDLE_MIN_BUN` (`1.4.1`) and `bunTooOld(version)` in `/bundle`; the build stops
with "Bun X is too old to bundle modules safely; use 1.4.1 or newer, e.g. the one in Kehikot.app via BUN_BE_BUN=1".
The smoke run already fails a bundle that exits before it answers, and says what it printed. **Additive**; `PROTOCOL` is still 2.

## 2.108.0 — 2026-11-18

Kind: feature

A module's own clean-up when a person uninstalls it: `uninstall.ts` at the module's root (`UNINSTALL_SCRIPT`), run by
the host after the module is stopped and before its folder is deleted, as `bun uninstall.ts` in the module's folder with
the host's environment, for at most `LIMITS.UNINSTALL_MS`. It removes only what the module itself wrote outside its folder
and outside projects (an agent's settings entry, skills it copied, session folders, a file beside the registry), and prints
one line, `UNINSTALL_MARK` and the report (`uninstallReportSchema`: `removed`, `left` with why), which the host says to the
person. `runUninstall` and `removeOwned` in `/serve`; `readUninstallReport` for a host. A ready-built bundle always carries
`uninstall.ts`. `kehikot-check-agent` now fails an agent module with no `uninstall.ts` that calls `runUninstall`.
**Additive**; `PROTOCOL` is still 2. [docs/uninstall.md](docs/uninstall.md).

## 2.107.0 — 2026-11-18

Kind: feature

`bun run register` in a module's own folder now says what it just did (`registerNotice`, `kehikot-module-protocol/serve`):
Kehikot runs the module from this folder instead of from its release — Kehikko development — and the module no longer
updates by itself; to go back, turn Kehikko development off in Kehikot (Settings › Modules) or press "Use the release" on
the module's row. Printed to stderr by `registerAt` only when it runs as the `register` script (`npm_lifecycle_event`),
never at a start, and not for one of Kehikot's own installed copies. Nothing changes in what is written.

## 2.106.0 — 2026-11-18

Kind: feature

A module-relative address is the module's origin root. `ask`, `follow` and `subscribe` resolve `./api/…`
and `api/…` against the module's own origin (`rooted`, exported from `/client`), never against the path the
host frames the page at: a page that worked at `/app` silently got nothing at `/app/` or `/app/?…`, where
`./api/health/events` became `/app/api/health/events` (Monitor, and the same spelling in Editor, Kanban, Queue,
Review and Slides). New `check:addresses` (`kehikot-check-addresses`) fails a module's own sources that call a raw
`fetch`, `new EventSource` or `XMLHttpRequest#open` with a relative literal, which the helpers cannot fix.
**Additive**; `PROTOCOL` is still 2. [docs/events.md](docs/events.md), "The page: `subscribe`".

## 2.105.0 — 2026-11-18

Kind: feature

Test-kit helpers for three mistakes modules kept making by hand (`kehikot-module-protocol/testing`):

- `expectFollowsPlace({ render, switchTo, text, filled, empty })` (and `followsPlace`, which returns the
  failures): for a module that follows the place. Draws the module for a place with content, moves it to a place
  with nothing in it and fails if anything of the place before is still on screen; also checks the content comes
  back on switching back. Browser, Slides and Editor each showed the previous space's page, deck or tab after a
  switch. DOM- and runner-agnostic: the module says how to draw a place and how to read the screen as text.
- `settled(pending)` and `trackBackground()`: wait for background work a test started and nothing awaits (a post
  from a detached script), so it never lands in the next test.
- `waitForWrites(writes, matches, { clear })`: wait for a write the page makes of its own (its tabs) before
  asserting the exact list of writes a press made. `until` is the plain wait they share.

The module guide has a section on them (docs/building-a-module.md, "Tests that follow the place, and tests that wait").

## 2.104.3 — 2026-11-18

Kind: fix

The agent conformance's idle check counted a module's own first look as an ask on a clock when the module's
test did not wait for it: the check called the host steady after two quiet seconds, and a module's delivery
loop looks at its conversations five seconds after it started, so that look fell inside the watch and five
modules each kept a seven-second wait of their own in their `idle` hook to get past it. The check now needs
the host to have heard nothing for six seconds (`IDLE_QUIET_MS`, longer than the loop's five) and waits at
most `IDLE_SETTLE_MS` (16 s), so no module needs a wait. A module that really asks on a clock is never quiet
and is still counted.

## 2.104.2 — 2026-11-18

Kind: fix

`kehikot-bundle build` decided which packages to carry as files by walking the whole `dependencies` closure in
package.json, so a library only the page uses (a PDF reader with native optionals) made a bundle fail with "no
prebuilt binary for one platform they all share", or fattened it with files no server reads. The server's
bundle now follows what the server entry actually imports: while bun build walks the graph, an import of a
native package or one named in `kehikot.bundle.external` is left external and recorded, and only those are
carried (with the platforms they share). The same holds for each other script bundled in place. A package
declared in `kehikot.bundle.external` is still always carried. `packageNameOf` names the package an import
specifier refers to. Test: `test/bundle-reach.test.ts` builds a fixture with a page-only native dependency.

## 2.104.1 — 2026-11-18

Kind: fix

The agent conformance's idle check (2.103.0) waits for the first looks to pass before it counts. A module's own
delivery loop asks about each conversation once, when it first lists it, and the conversations the earlier
steps of the conformance had made were listed five seconds in, inside the window, so a module running the
real loop failed the check for asking nothing on a clock. It now waits until the host has heard nothing for two
seconds (at most `IDLE_SETTLE_MS`), then watches. A module that asks on a clock is never quiet and is still
counted. Modules need no change.

## 2.104.0 — 2026-11-18

Kind: feature

A module's tests no longer reach the person's running app. **Additive**; `PROTOCOL` is still 2. A test run from
inside a Kehikot session inherits `KEHIKOT_HOST` (the running app's door, :4170), `KEHIKOT_ORIGINS` and the rest, and a
test that did not set them itself talked to the real app. `clearAppEnvironment()` drops every `KEHIKOT_*` and
`KEHIKKO_*` variable; `kehikot-module-protocol/testing/setup` is a preload that calls it, the module template's
`test/setup.ts` imports it, and this package's own suite starts with it.

### Added

- `clearAppEnvironment(env?)` and `APP_ENV_PREFIXES` in `kehikot-module-protocol/testing`.
- The `kehikot-module-protocol/testing/setup` export: `import` it first in a module's `test/setup.ts`.

## 2.103.0 — 2026-11-18

Kind: feature

An idle agent module no longer polls the host. **Additive** in what a module calls; `PROTOCOL` is still 2.
Every agent module ran `messageDelivery`, whose timer looked at every idle session every 5 s and asked the host
`messages.read` for each, got the same answer, and cost a server-pass vouch and a place lookup back at the
module each time (12 asks a minute per session, all day). The host has knocked the module when a message is
kept since 2.96.0 (`agent.delivery`), so the module now asks when knocked.

### Changed

- **`messageDelivery`** (`/serve`): its timer's look is local. The host is asked about a session when the
  host knocks (`tick()`, which the `agent.delivery` route already calls), when the session is first listed or
  newly armed (the person turned its wake on), and past `DELIVERY_SAFETY_MS` (5 min) for a knock that was
  lost. What an ask found is kept until the messages are read, so a message waiting for a busy session is
  typed when it idles without another ask. A module that bumps its pin to this version stops polling with no
  change of its own.

### Added

- **`MessageDelivery.look()`**: one look of the timer (what `start()` runs); `tick()` is the knock. Options
  `safetyEveryMs`; export `DELIVERY_SAFETY_MS`.
- **Agent conformance, item 10**: an idle module makes no `messages.read` ask on a clock. With the new
  optional `idle` hook (`AgentConformanceOptions.idle`: bring the module to its normal running state with one
  own, idle session that has no messages) `expectAgentConformance` watches the stand-in host for a window
  longer than two looks and fails a module that asks again.

## 2.102.0 — 2026-11-18

Kind: feature

A module installed ready-built: one archive per release that a host downloads, checks, unpacks and runs,
with no `node_modules`, no `bun install` and no build on the person's computer. **Additive**; `PROTOCOL` is
still 2. Design notes: [docs/bundles.md](docs/bundles.md).

### Added

- **`kehikot-module-protocol/bundle`**: the format (`BundleInfo`, `bundleInfoOf`, `BUNDLE_FILE`,
  `BUNDLE_FORMAT`, `BUNDLE_FORMAT_VERSION`, `BUNDLE_RUN`, `BUNDLE_PLATFORMS`, `runsHere`, `platformHere`,
  `bundleArchiveName`, `checksumLine`, `checksumOf`, `sha256`); a deterministic gzipped ustar of regular files
  only (`writeTarGz`, `readTarGz`, `safeRelative`, `TarRefused`, `BUNDLE_LIMITS`); checking and unpacking
  (`checkBundle`, `unpackBundle`, `readBundleInfo`, `verifyUnpacked`, `sizeOf`) — the published sha256, every
  entry's path and type (no links, no escapes, no devices), the size caps while inflating, the module,
  version and platform asked for, and exactly the files `bundle.json` lists; building (`buildBundle`,
  `bundleRunScript`, `bundleConfigOf`, `keptByDefault`, `pinnedProtocol`, `spokenOf`, `BUNDLES_SINCE`); and
  the smoke run (`smokeBundle`).
- **`kehikot-bundle`** (bin): `build` writes `<id>-<version>.tar.gz` and its `.sha256` from a built, clean
  checkout; `smoke` starts one once in scratch folders and requires its manifest and its page.
- package.json's **`kehikot.bundle`**: `include`, `exclude`, `entries`, `external`, and `enabled: false` with
  `why` for a module that stays on the git path.

### Changed

- `commitOf(dir)` reads `bundle.json`'s `commit` first when `dir` holds a bundle, so `run` serves a bundle's
  stamped `dist/` without git.

## 2.101.0 — 2026-11-13

Kind: feature

A change says how many approvals it needs, and a module can show the pictures in an item's text without
ever loading an address itself. **Additive**; `PROTOCOL` is still 2.

Screenshots in a description or a comment sit behind the tracker's sign-in, so a page could only link them,
and "Approvals: 1 of 2" was not something the reading could say. Now the host fetches an image with the
person's own sign-in and hands the page its bytes, and a change's detail carries its approval count.

### Added

- **`tracker.image`** (`trackers:read`; `trackerImageResult`, `TRACKER_IMAGE_TYPES`,
  `TRACKER_IMAGE_REFUSALS`): params `{ ref, url }`; answers `{ outcome: 'image', mime, base64 }` or
  `{ outcome: 'declined', why }` with `why` one of `host` (not the item's tracker or a known upload host),
  `type` (not a png, jpeg, gif, webp or avif image; never SVG), `size` (over `LIMITS.TRACKER_IMAGE_BYTES`,
  10 MB) or `unreadable`. A page never loads an image address itself. A host before 2.101.0 does not answer
  it, and a module keeps the image as a link.
- **`trackerDetailSchema.approvals`** `{ given, required }`: on a change whose tracker has an approval rule.
  Optional and dropped, not fatal, when it does not parse. [docs/methods.md](docs/methods.md),
  [docs/tracker.md](docs/tracker.md).

## 2.100.0 — 2026-11-13

Kind: feature

A `closed-by` link says where the closing change stands. **Additive**; `PROTOCOL` is still 2.

An issue whose closing change is still open had no way to say so: its `closed-by` link named the change
and nothing else, so a module could only count a closer once it had merged, and an open issue with a
merge request on its way showed nothing. Now the link can carry the change's state, so "Closing in !56
(open)" is a fact the host read, even when the change's own row is not in the reading.

### Added

- `trackerLinkSchema.state` (`open`, `merged`, `closed`) and `.draft`: on a `closed-by` link, where the
  closing change stands and whether it is a draft. Both optional and dropped, not fatal, when they do not
  parse; absent from an older host and where the host did not know. A module built before them reads the
  link whole. [docs/tracker.md](docs/tracker.md).

## 2.99.0 — 2026-11-13

Kind: feature

`agent.tasks`' `start` answers at once, and an adopted conversation can say how its turn ends.
**Additive**; `PROTOCOL` is still 2. [docs/services.md](docs/services.md#start-answers-at-once-2990).

Adopting an item with an agent failed four times in a row with "it did not answer within 8 s": every
agent module started its program (and waited for it to boot, attach, list itself) before it answered
`start`, and the host's wait ran out first — while the conversation went on to start, unseen. Every
fix was proven against a fake provider that answered at once. Now the contract says the answer comes
first, and the conformance holds every agent module to it against a program that takes 20 s to boot.

### Added

- `agentTaskStartResult.pending` (default `false`): `started` + `pending: true` is an ACCEPTANCE — the
  module has the task and is starting its conversation. A host before 2.99.0 drops it and reads
  `started`. `AGENT_TASK_ANSWER_MS` (1000): how long `start` may take to answer.
- `tasks.report` (`SERVER_METHODS`, under `activity:report`; `tasksReportParams`,
  `tasksReportResult`): from an agent module's server, what became of an accepted task — `started` with
  the conversation's id, or `failed` with why, which the host puts in the person's Inbox.
- `/serve`: `acceptTask(handle, starting, { module })` answers the acceptance, runs the slow start after
  the answer has gone and reports it (`TaskStarting`, `AcceptTaskOptions`).
- `tellFinishedTool()` takes `placeToken` (`PLACE_TOKEN_PROPERTY`, now exported): a conversation placed
  after it started has no token on its door's URL, so a module resolves the conversation with
  `callToken(urlToken, args)`, as the message tools do since 2.96.0.
- `/testing`: `expectAgentConformance` takes `tasks: { start, program }` (`AgentTasksConformance`,
  `StandInProgram`) and checks that `start` refuses an unvouched caller, answers within the second while
  the stand-in program boots for 20 s, and that a failed and a started task are reported to the host; that
  an adopted conversation's `tell_finished` works with its key; and that every question the module's
  server asked is under a capability its manifest declares. The stand-in host now also vouches for passes
  it minted (`FakeHost.mintPass`) and is the only host the module can reach (`KEHIKOT_HOST` too).
- `kehikot-check-agent` fails a module that provides `agent.tasks` and whose conformance test gives no
  `tasks`.

## 2.98.0 — 2026-11-13

Kind: feature

What a person reads an item for, in a ref's detail. **Additive**; `PROTOCOL` is still 2.
[docs/tracker.md](docs/tracker.md#what-detail-carries-2980).

A module that shows one issue or change in full (its conversation, its checks, its milestone)
had to load the tracker's website to get them. The host already reads a ref's detail with the
person's own sign-ins and keeps it with its freshness; now the detail carries them too.

### Added

- `trackerDetailSchema` gains `milestone` (`trackerMilestoneSchema`: `title`, `url?`, `dueOn?`),
  `comments` (the newest `LIMITS.TRACKER_COMMENTS`, oldest first; `trackerCommentSchema`: `id`,
  `kind` in `COMMENT_KINDS` = `comment` | `review` | `line`, `login?`, `name?`, `at`, `editedAt?`,
  `body` clipped at `LIMITS.TRACKER_COMMENT` with `bodyClipped`, `url?`, `path?` on a line comment,
  `verdict?` on a review), `commentCount` (the tracker's total), `checks` (a change's checks or head
  pipeline jobs, `trackerCheckSchema`: `name`, `state` in `PIPELINE_STATES`, `url?`, `at?`, `stage?`;
  at most `LIMITS.TRACKER_CHECKS`, `checksClipped`) and `fork` (`trackerForkSchema`: `repo`,
  `branch`, for a change from a fork, whose row has no `headBranch`). Each is optional and dropped,
  not fatal, when it does not parse.
- `TRACKER_DETAIL_FIELD_SINCE` / `TrackerDetailField`: when each detail field came in.
- `LIMITS.TRACKER_COMMENTS` (50), `LIMITS.TRACKER_COMMENT` (4000), `LIMITS.TRACKER_CHECKS` (50).

## 2.97.0 — 2026-11-13

Kind: feature

A module's port is nobody else's. **Additive**; `PROTOCOL` is still 2.
[docs/serving.md](docs/serving.md#which-port-module_ports-and-free-on-every-address-2970).

- `PORT=0` no longer binds port 0. The system fills port 0 from its temporary range, the range it
  also hands another program's "any port" server (bound to `[::]`); macOS lets that bind share the
  module's `127.0.0.1` port, and the other program's requests to `127.0.0.1` reached the module.
  `serves` and `run` now take a port from `MODULE_PORTS` (20000–21999, below every system's
  temporary range) that is free on every address: `modulePort()`, `anyPortOrLeave()`,
  `inModulePorts()`.
- `free(port)` binds on `127.0.0.1`, `::1`, `0.0.0.0` and `[::]` (`ADDRESSES_A_PORT_IS_FREE_ON`),
  not `127.0.0.1` alone, which called a port free that another program held on `[::]`. `free(port,
  host)` still asks one address. `claim`'s drift uses it.
- `check:serving` (`kehikot-check-serving`): fails a module whose own sources bind a server or probe
  a port without taking the port from `/serve` or `/run`, and a Vite config without `serves()`.

## 2.96.0 — 2026-11-13

Kind: feature

Messaging comes from the host, and every agent conversation can use it however it started. **Additive**;
`PROTOCOL` is still 2. [docs/agent-messages.md](docs/agent-messages.md#messaging-comes-from-the-host-your-module-delivers-2960).

### Added

- One key for a conversation however it started: `PLACE_TOKEN_ARG` (`placeToken`), taken by every
  message tool; `placeTokenLine(token)` / `placeTokenIn(text)` ("Kehikot key for this conversation: …"),
  said to a conversation placed afterwards; `freshPlaceToken()` and `issuePlaceToken(issue)` in `/serve`
  (`POST /host/place`); `callToken(urlToken, args)`: the URL's token, else `placeToken`, never an id.
- `notPlacedText(ways)` / `NOT_PLACED_HEAD`: what a message tool answers a conversation with no key —
  why, and how it is placed.
- `agent.delivery` service (`agentDeliverySchema`: `name`, `program`, `deliver`, `adopt`;
  `agentDeliverParams`, `agentDeliverResult`, `adoptWays`, `AGENT_DELIVERY`), and `deliveryReply` in
  `/serve` for the `deliver` route.
- `messageTools(act, { older })` and `OLDER_MESSAGE_DOOR`: a module's own message tools say they forward
  to the kehikko door's.
- `kehikot-module-protocol/testing`: `expectAgentConformance` / `agentConformance` / `fakeHost`, the
  conformance check an agent module runs with one test file.
- `kehikot-check-agent` (`check:agent`): fails an agent module with no `agent.delivery`, no conformance
  test, or message tools listed behind a token. `check:door --running` fails a messaging module whose
  door lists no message tools to a caller with no token.

### Changed

- `messageToolsFor` lists `send_message` and `read_messages` to every caller, with or without a token
  and whatever the host said; a call with no key answers `notPlacedText` (with the module's `adopt`)
  instead of the old sentence. Nothing is omitted silently any more.

## 2.95.0 — 2026-11-13

Kind: feature

The host that started a module, and the only doors an agent session is handed on it. **Additive**;
`PROTOCOL` is still 2. [docs/serving.md](docs/serving.md#the-starting-host-2950).

A scratch host an agent ran opened a copy of a project, which carried the same conversation tokens,
and its copy of an agent module wrote that host's doors into the real sessions' kept door configs
(the per-user temporary folder is not a machine directory, so a scratch environment did not move it).
Claude Code reads `--mcp-config` at launch and `/mcp` reconnects with what it read, so the sessions
could not reach any door until restarted.

### Added

- `HOST_ENV` (`KEHIKOT_HOST`): a host puts its own origin there in the environment of every module it
  starts. `startingHost(env)` reads it, or, from an older host, the first loopback `http(s)` origin of
  `KEHIKOT_ORIGINS` / `KEHIKOT_ORIGIN`; never a default, a page's greeting, a request's origin or a door list.
- `askedHosts(env)`: the hosts a module's server asks anything of. With `KEHIKOT_HOST` set, that host
  alone: `hostPlace`, `hostHasProject`, `askHost`, `hostVouches` and the settings pass no longer fall
  through to another host on the machine. Without it, the list in order, as before.
- `doorUrl(host, module, token?, path?)`: `<host>/mcp` for the host (`HOST_DOOR_MODULE`), `<host>/m/<id>/mcp`
  for a module, with the place token. `stableDoor` / `stableDoors` rebuild a door list from any source
  on the starting host (another host's, a module's raw port, the stable one); a door that names no module
  is dropped. `isStableDoor(url, host)`, `doorTarget(url, module?)`, `tokenOnDoor(url)`, `loopbackOrigin`.
- `keptFolderName(token, host)`: a session's kept folder named for the host as well as the token, so the
  same token under another host names another folder; `legacyKeptFolderName(token)` is the name before.
- `doorConfigProblems(config, host)`: the conformance check over a written door config; and
  `bun run check:door-config` (`kehikot-check-door-config`, `src/check/door-config.ts`): fails a module
  that writes an agent's door config and spells a session door at a raw loopback port.

## 2.94.0 — 2026-11-13

Kind: feature

One drag format for "a file in a project", so a file dragged out of one module's page can be dropped
on another's without either naming the other. **Additive**; `PROTOCOL` is still 2.
[docs/wire.md](docs/wire.md#dragging-a-file-between-modules-2940).

### Added

- `fileDrag.set(dataTransfer, { project, path, kind? })` on `dragstart` and `fileDrag.read(dataTransfer,
  { project? })` on `drop`; `fileDrag.offered(dataTransfer)` from the types alone, for `dragover`.
- `FILE_DRAG_TYPE` (`application/x-kehikot-file+json`), `fileDragSchema` (`project`: the absolute
  folder; `path`: relative, at most `LIMITS.PATH`, no `..`, empty or `.` part, no NUL or backslash;
  `kind`: `file` or `folder`), `projectPathSchema`, `FILE_DRAG_KINDS`, `DataTransferLike`.
- Beside the custom type, the same file as `text/uri-list` (`fileDragUrl`: a `file://` URL with the
  project in the fragment, `#kehikot-project=<folder>`; `fileDragFromUrl` reads it back) and as
  `text/plain` (the absolute path). WebKit keeps a custom drag type to the origin that set it, and
  each module's page is its own origin; the standard types cross.
- `kehikot.drag` (`MESSAGE.DRAG`, module → host, `dragSchema`): `{ phase: 'start' | 'end', file, at?,
  dropped }`. `connect` sends it by itself for a drag the page put a file on with `fileDrag.set`
  (heard on the window, `dragstart` and `dragend`; `dragTarget: false` turns it off).
- `kehikot.drop` (`MESSAGE.DROP`, host → module, `dropSchema`): `{ file, at }` in the receiving
  page's coordinates, and `HostEvents.onDrop` (also through `hostStore` and `useHost`). Sent only to a
  module whose manifest says `opens: ['file']`. WebKit dispatches no drag event at all to a document
  of another origin than the one the drag began in (measured in a WKWebView: a drag out of one
  module's frame is never heard by another's, nor by the host's page), so the host, which knows where
  each frame is, hands on a drop nothing took. `pagePointSchema`, `DRAG_PHASES`, `LIMITS.DRAG_POINT`.
- A host and a module before 2.94.0 drop both messages unread.

## 2.93.0 — 2026-11-13

Kind: feature

A page that will not answer a window says so, instead of silence. **Additive**; `PROTOCOL` is still 2.
[docs/client.md](docs/client.md#when-the-page-will-not-answer-a-window-2930).

### Added

- `kehikot.refused` (`MESSAGE.REFUSED`, module → host), `refusedSchema`: `{ origin, allowed }`. `connect`
  sends it, once per greeting and to that window only, when a greeting comes from an origin the page
  was not told it may be framed by (`mayGreet`). A host before 2.93.0 drops it unread
  (`MODULE_MESSAGES`).
- `LIMITS.REFUSED_ORIGIN` (256) and `LIMITS.REFUSED_ALLOWED` (16): longer text is cut, a longer list
  shortened, never refused.

### Changed

- A greeting the page cannot read (it fails `hostMessageSchema`) is said as `kehikot.page.error`
  (`where: 'greeting'`) to whoever greeted, instead of being dropped.

## 2.92.0 — 2026-11-12

Kind: feature

What agents read says spaces. Every place an agent is told — its notes, a message's line and marker, a
door's sentences, `send_message`'s description — is said as a space (`space Auth › Login`), with epic
and parts as older names. **Additive**; the wire is unchanged (`epic` and `parts` are still sent and
read); `PROTOCOL` is still 2. [docs/spaces.md](docs/spaces.md#what-agents-read-2920).

### Added

- `spaceWords(place, { ids? })`: a place as a space in words — `space Auth › Login`, `space Auth
  (sub-spaces Login + Errors)`, `no space`; with `ids`, the path of ids after it (`(auth/login)`). From
  `space` when the place carries one, else from `epic` and `parts`.
- `NotesPlace.space`: the place's space as a path of steps, when the host said it.

### Changed

- `placeWords` (the notes, the subagent notes), `messageLine` / `messageToWords`, the wake line and
  `typedFrame`'s markers (`· space auth › login, kehikko k1`) and `DOOR_PLACE_SAYS` say a space where
  they said an epic and its parts. `NOTES_VERSION` is 11, so every session is told its notes once more.
- `messagingLine` and `send_message`: a place is "a space, a kehikko, or both"; `to.place` takes
  `space` (a path of ids) first, and says `epic` and `parts` are older names, still accepted.
  `answerMessageTool` fills `epic` from `space` when only `space` is given.
- `messagePlaceSchema`'s refusals and `DOOR_PLACE_SAYS.unplaced` name a space.

## 2.91.0 — 2026-11-12

Kind: feature

`agent.setup`: an agent module owns the person's choice of whether its program uses every module's MCP
tools and skills in conversations started outside Kehikot too. **Additive**; `PROTOCOL` is still 2.
[docs/services.md](docs/services.md#agentsetup-2910).

### Added

- The service `agent.setup` (`AGENT_SETUP`), descriptor `agentSetupSchema`: `{ name, program, cli }`.
  `cli` (`AGENT_CLI`) is the program's command, which says which of a host's ways of writing a program's
  user-wide configuration applies.
- `agentSetupSettings(program)`: the four `machine`, `personOnly` settings such a module declares, off by
  default, under the keys in `AGENT_SETUP_KEYS` (tools on or off, the modules left out; the same for skills).
- `agentSetupChoice(values)`: the choice in a module's `settings.get` values, read leniently;
  `agentSetupValues(choice)`: the values that carry an earlier choice over. Types `AgentSetup`,
  `AgentSetupKind`, `AgentSetupChoice`.
- `AGENT_SETUP_CARRIED_PATH` (`/host/agent-setup/carried`): where a host answers the choice it held
  itself before, as settings values, so the module carries it over once and nothing the person set up
  changes.
- `inboxAdoptionResult.taskAgents` (optional): with `agent` null, the agent modules on the person's kehikko
  that could do the task, none primary. Two or more: `inbox.adoptWith` asks which (it becomes the
  kehikko's primary agent). Empty: none there can. `agent` is now filled from that kehikko's primary or
  only agent module.
- `inboxAdoptionResult.agentsToUpdate` (optional): with no agent and no `taskAgents`, the agent modules on
  that kehikko that do not provide `agent.tasks`, so a page offers "Update <name>…" instead of a dead end.
  `inbox.adoptWith` now always leads somewhere: the agent's dialog, the choice of agent, the update, or
  adding an agent module.

## 2.90.0 — 2026-11-12

Kind: feature

A module's page can open its own settings at one setting. **Additive**; `PROTOCOL` is still 2.

- `settings.open { key? }` under the new capability `settings:open`: the host opens the asking module's
  settings (`declares.settings`) scrolled to the setting `key` names and focused there, only on the
  person's fresh press in the page. Answered with `settingsOpenResult` (`opened` | `declined`, with
  `why`; `SETTINGS_OPEN_OUTCOMES`). See [asking](docs/asking.md).

## 2.89.0 — 2026-11-12

Kind: feature

Spaces: one nested concept in place of the two fixed levels epic → parts. A space can hold spaces to
any depth; top-level spaces are epics and their children parts, with the same ids. **Additive**;
`PROTOCOL` is still 2, and `epic` and `parts` are still filled for every module. [docs/spaces.md](docs/spaces.md).

### Added

- `context.space` (`spaceSchema`: `{ id, path: [{ id, name }], picked }`), null by default.
- `spaces.ts`: `SPACE_ID`, `spaceStepSchema`, `spacePathSchema`, `spaceIdsSchema`, `spaceNodeSchema`,
  `spaceTreeSchema`, `spaceIdsOf`, **`spaceWithin(selected, candidate)`** ("in this space or below"),
  **`epicPartsOf`** (the compatibility mapping: the top-level space is the epic; the picked children,
  the depth-2 space, or a deeper space's depth-2 ancestor are the parts), `spaceFromEpicParts`,
  `spaceAgrees`, `spaceSaid`, `spaceIdFor`, `nodeAt`, `spaceAt`, `spaceOf`.
- `space` (a path of ids, with the `epic` it is in) on `placeSchema`, `view.goto`, `messagePlaceSchema`,
  `conversationPlaceSchema`, `inbox.adopt`, and an adoption's `suggested` and `proposal`;
  `inboxAdoptionResult.spaces` (the tree). `space` (with names) on `doorPlaceSchema` and `lookingSchema`,
  and by ids on `recordedPlaceResult` and `messageFromPlaceSchema`.
- Doors: `DOOR_SPACE_ARGUMENT`, `doorSpace(args)` (a path, `a/b`, or one id) and `findSpace(tree, asked)`;
  `placeSpaceDefaults` is `placeDefaults` with `space` and `spaceId`; `DOOR_PLACE_SAYS` names a place's space when it has one.
- `LIMITS.SPACE_DEPTH` (32) and `LIMITS.SPACES` (2000).

## 2.88.0 — 2026-11-12

Kind: feature

Adopting a tracker item no epic names, and the conversation that worked on it. **Additive**; `PROTOCOL`
is still 2.

- Inbox items carry `adoptable` and `after` (`{ said, undo }`). New page-only acts under `inbox:person`:
  `inbox.adoption` (a read: the item, the project's epics with parts and refs, the host's suggestion,
  the conversations that worked on it, the person's agent for Kehikot's own tasks, an agent's proposal),
  and, on the person's fresh press, `inbox.adopt { epic, parts? }`, `inbox.adoptWith`, `inbox.untrack`
  and `inbox.undo` (`PERSON_METHODS`, `PRESSED_METHODS`; none is a server method).
- `CONVERSATION_MATCHES` (`created`, `pushed`, `branch`, `mentioned`, `folder`), `CONFIDENT_MATCHES`,
  `confidentMatch`, `conversationPlaceSchema`, `adoptionConversationSchema`.
- Services `conversations.finder` (`{ name, program, find, bring }`: `conversationsFindParams`,
  `conversationsFindResult`, `candidatesIn`, `conversationsBringParams`, `conversationsBringResult`,
  `sameConversationPlace`) and `agent.tasks` (`{ name, program, start, view }`: `agentTaskStartParams`,
  `agentTaskStartResult`, `agentTaskView`, `AGENT_TASK_BRIEF_MAX`), both called by the host.
- The host as a caller: `HOST_CALLER`, `HOST_PASS_PATH`, and `vouchHost` behind `/serve`.

See [inbox](docs/inbox.md) and [services](docs/services.md).

## 2.87.0 — 2026-11-12

Kind: feature

An Inbox item that takes the person somewhere. **Additive**; `PROTOCOL` is still 2.

- `inboxItemSchema` gains an optional `go: { label? }` (`inboxGoSchema`): the item's primary action is
  to take the person to its place — a host sets it on an agent's offer, filed instead of moving the
  view unasked. A page draws a primary button, `label` or `INBOX_GO_LABEL` ("Take me there"), beside
  dismiss.
- Pressing it is the existing `inbox.open` (page-only, on a fresh press): for an item with `go` the host
  goes there as an agent's `jump` would, leaves a Go back mark, and closes the item.

See [inbox](docs/inbox.md).

## 2.86.0 — 2026-11-12

Kind: feature

What a work queue wants queued. **Additive**; `PROTOCOL` is still 2.

- `work.queue` takes an optional `wants`: per kind of work, `{ minCpu?, sustainedSeconds?, wholeSuiteOnly? }`
  (`workWantSchema`). A consumer that watches processes flags a run started outside the queue only when
  the run held `minCpu` (percent of one core) for `sustainedSeconds`, and, for tests under
  `wholeSuiteOnly`, runs the whole suite. A kind left out of `wants` is not flagged; with no `wants`,
  every kind in `run` is flagged under the defaults (`WORK_WANT_DEFAULTS`: 80% for 20 s, tests as whole
  suites only).
- `workWant(queue, kind)` (the rule with defaults filled in, or null), `wholeSuite(command)` (no file
  arguments, only folders, no name filter) and `wantsQueued(queue, { kind, command, cpu, seconds })`
  (`SeenRun`).

See [services](docs/services.md).

## 2.85.0 — 2026-11-11

Kind: feature

Three more services, a structured checklist answer, skills that need a service, and the place a session
is filed under. **Additive**; `PROTOCOL` is still 2.

- `page.viewer` (`pageViewerSchema`, `PAGE_VIEWER`): `{ name, tool }`, the tool opening `{ url }`.
- `cue.targets` (`cueTargetsSchema`, `cueTargetSchema`, `CUE_TARGETS`): `{ name, cues: [{ tool, says,
  args, reader?, stop }] }`, the tools a narrated walk-through may cue.
- `module.folders` (`moduleFoldersSchema`, `ownedFolderSchema`, `KEHIKOT_FOLDER`, `MODULE_FOLDERS`,
  `foldersOwned`): `{ name, folders: [{ folder, says, derived }] }`, the folders a module owns under
  `.kehikot/`.
- `checklist.holder` takes `formats: ['json']`: `list` with `format: 'json'` answers `checklistJson` or
  `checklistListsJson` (`CHECKLIST_JSON`, `checklistItemJson`, `holderTakesJson`, `checklistJsonIn`).
- A skill need `{ service: '<name>' }` (`NEED_KINDS.service`), met by a manifest's `services`;
  `ProvidingManifest.services`; `skills.needs.service` in `DECLARATION_SINCE`.
- `sessions.placeOf { session }` under `sessions:place`, a server method (`SERVER_METHODS`) about one project:
  `{ place: { epic, parts, kehikko } | null }` (`sessionsPlaceOfParams`, `sessionsPlaceOfResult`).

See [services](docs/services.md).

## 2.84.0 — 2026-11-11

Kind: feature

A loading cover after a context change, in the module's own words. A page that redraws for a new
epic, project, parts or kehikko and waits on something says so; the host covers its container only if
it is not drawn within 150 ms, so a quick redraw never flashes. **Additive**; `PROTOCOL` is still 2.
[docs/client.md](docs/client.md), "A cover after a context change".

### Added

- **`kehikot.loading { label? }`** (`MESSAGE.LOADING`, `loadingSchema`, `Loading`), module → host: after
  a `kehikot.context`, "I am drawing what it asks for". The host covers only if `kehikot.drawn` has not
  followed within **`LOADING_COVER_AFTER_MS`** (150), until it does or `HOLD_COVER_MS`. Inside a
  greeting's hold it only gives that cover its words.
- **`ready.label`**: what the first greeting's held cover says. Out of shape: dropped, not the message.
- **`loading(label?)`** on the connection, `hostStore` and `useHost`'s value: sent only within
  `HOLD_COVER_MS` of a context the page has not said `ready()` for; before the greeting it becomes
  `ready.label`. `ready()` follows it with `kehikot.drawn`. Nothing with `holdCover: false`.
- **`useDrawn(host, drawn, label?)`** (`client/react`): `ready()` while `drawn`, `loading(label)` while not.
- `LIMITS.LOADING_LABEL` (80). `WIRE_SINCE`: `kehikot.loading`, `ready.label`.

## 2.83.0 — 2026-11-11

Kind: feature

Five services a consumer CALLS, so modules that cooperate never name each other, and a way for one
module's server to prove to another that it sent a request. **Additive**; `PROTOCOL` is still 2.

- `document.proposals` (`documentProposalsSchema`): a document per epic that takes edits only as
  proposals — `name`, `root` (the folder, `{epic}` in it; `documentRoot`, `documentsFolder`), `main`,
  and `tools` `{ sections, source, propose, proposals }`.
- `review.drafts` (`reviewDraftsSchema`): the person's draft review of a change — `name`, `tools`
  `{ comment, propose, drop }`, and `send?`, a route that sends a run's review without the person,
  taken only from a module's server that proves who it is.
- `checklist.holder` (`checklistHolderSchema`): the person's checklists — `name`, `tools`
  `{ list, create, add, hold, check }`.
- `work.status` (`workStatusSchema`): the stage of work by its issue — `name`, `jobs` (a route answering
  `{ jobs }`, `workJobSchema` each; `workJobsIn`).
- `diagram.writer` (`diagramWriterSchema`): diagrams an agent writes — `name`, `tool`, `kinds`
  (`DIAGRAM_KINDS`).
- `serviceTool`, `servicePath`, `SERVICE_EPIC`, and the names `DOCUMENT_PROPOSALS`, `REVIEW_DRAFTS`,
  `CHECKLIST_HOLDER`, `WORK_STATUS`, `DIAGRAM_WRITER`.
- `SERVICE_CALLER_HEADER` and `SERVICE_PASS_HEADER`: who calls, and a pass it minted.
- `/serve`: `findService(service, { module, project?, kehikko? })` (the first provider whose descriptor
  parses, or why there is none), `callServiceTool(module, tool, args, { from })` (a tool on the
  provider's MCP door, found by the id the host answered), `fetchService(module, path, init, { from })`
  (a route on its origin), `callerHeaders(from)`, and `vouchCaller(headers)`, which asks the caller at
  its registered origin whether it minted the pass — the proof a host already takes.

## 2.82.0 — 2026-11-11

Kind: feature

The container's background: with the host's "Container background" off, a module's page is
transparent by default, through the client, instead of every module painting its own surface over the
canvas. **Additive**; `PROTOCOL` is still 2. [docs/client.md](docs/client.md), "The container's
background (2.82.0)".

### Added

- **`context.appearance`** `{ background: 'card' | 'none' }`, in the greeting and every context
  (optional; absent from an older host, read as `card`; an unknown word reads as `card`).
  `backgroundOf(context)`, `PAGE_BACKGROUNDS`, `PageBackground`.
- **`applyBackground(background, { theme?, remember? })`** and `pageBackground()` in `/client`: put
  `data-kehikot-background` (`BACKGROUND_ATTR`) on `<html>`, add the style `BACKGROUND_CSS` once (id
  `BACKGROUND_STYLE_ID`) that makes `html`, `body`, `#root` and any element marked `data-kehikot-page`
  (`PAGE_MARK`) transparent under `none`, and say `color-scheme`. `connect` calls it on every greeting
  and context unless told **`appearance: false`**; `hostStore`/`useHost` pass `applyTheme`'s choice
  unless `appearance` is given.
- `applyTheme` says `color-scheme` on `<html>` too, so a transparent page and its frame agree.
- The page document (`pageDocument`) carries `BACKGROUND_CSS`, and its blocking script (`themeScript`)
  puts the remembered background (`BACKGROUND_KEY`, in a frame only) or `?background=`
  (`BACKGROUND_PARAM`) on `<html>` before the first paint.
- The template marks its outermost element with `data-kehikot-page`. README's Module consistency
  checklist says to.

## 2.81.0 — 2026-11-11

Kind: feature

Services: one module provides a service and others consume it, and neither names the other; the first
service is `work.queue`. And a module that watches this computer can tell one agent session, found by
its own id, about work it started. **Additive**; `PROTOCOL` is still 2.
[docs/services.md](docs/services.md); [docs/agent-messages.md](docs/agent-messages.md), "A notice to a
session that did not ask".

### Added

- **`services`**, a top-level manifest field: the services a module provides, each with a descriptor
  in its service's shape (`servicesSchema`, `SERVICES`, `serviceDescriptor`, `servicesOf`). A known
  service's descriptor that does not parse drops the field, not the manifest; an unknown service is
  carried as it came. A host before 2.81.0 ignores it.
- **`work.queue`** (`WORK_QUEUE`, `workQueueSchema`): `name`, `run` (a shell line with `{command}` per
  kind of work it takes, `WORK_KINDS`: test, typecheck, build, install), `cli`, `tool`, `direct`,
  `marks`. `workRunLine` and `workQueueSaid` say it from the descriptor only.
- **`services.find { service, kehikko? }`** under the new **`services:read`**, from a module's server
  or page: the providers in use here (registered and answering), each with its registered name, its
  descriptor and whether it is placed on the kehikko asked about (`servicesFindResult`, `providerOf`).
- **`messages.notifySession { session, body, kind?, thread? }`** under the new **`sessions:observe`**,
  from a module's server (`SERVER_METHODS`, naming no project): a notice to the one session whose agent
  CLI names itself by that id. The host finds the agent module that runs it and its project; a session
  it does not know is declined. Stamped and delivered as `messages.notify`; the module must ask for
  `agents:message` too, and the person's mute holds. `LIMITS.OBSERVED_PER_HOUR` (6) per module and
  session, on top of the notice bounds.

## 2.80.0 — 2026-11-11

Kind: feature

One entry for every tool call: an agent module asks `checkToolCall` (`/serve`) about ANY call its CLI
is about to make, and every kind of guard the modules on the kehikko declare is applied — shell and
edit today, any kind added later on a pin bump. The protocol owns the table of each agent CLI's tools.
**Additive**; `PROTOCOL` is still 2. [docs/asking.md](docs/asking.md), "Every tool call (2.80.0)".

### Added

- **`checkToolCall(call, guards, facts?)`** (`/serve`): `{ cli, tool, input, cwd }` in, `pass`, `deny`
  (say it with `guardSays`) or, for a shell command, `rewrite` with the input key the new command goes
  in (`field`). Fills in the home folder and `checkoutOf`; `facts.env` carries `KEHIKOT_DIRECT`.
- **`toolCallDecision(guards, call, facts)`**: the same, pure. `guardDecision` for a shell tool (with
  the tool's own `env` where it takes one), `editDecision` for each file an edit tool edits (a relative
  path read against `cwd`); a tool not in the table passes.
- **`CLI_TOOLS`**, **`AGENT_CLIS`**, **`toolReading`**, `ToolReading`, `ToolCall`, `ToolFacts`,
  `ToolCallDecision`: each CLI's tools by the name its hook is given — Claude Code (`Bash`; `Edit`,
  `Write`, `MultiEdit`, `NotebookEdit`), Codex (`Bash`; `apply_patch`), Vibe (`file_system.bash`,
  `process.start`; `file_system.write_file`, `file_system.edit`, `file_system.search_replace`),
  Antigravity (`run_command`; `write_to_file`, `replace_file_content`, `multi_replace_file_content`),
  OpenCode (`bash`; `edit`, `write`, `multiedit`, `patch`, `apply_patch`).
- **`patchPaths(text)`**: the files a `*** Begin Patch` patch adds, updates, deletes or moves to.

## 2.79.0 — 2026-11-11

Kind: feature

The person's Inbox, shown by a module's page. The host keeps the one record of what modules need, are
doing and have said; a page that declares `inbox:person` reads it and acts on it for the person.
**Additive**; `PROTOCOL` is still 2. [docs/inbox.md](docs/inbox.md).

### Added

- **`inbox:person`**, a capability, and six page methods under it: `inbox.read` (`inboxReadResult`:
  `rev`, `items`, `next`, `elsewhere`, `earlier`, `muted`), `inbox.log` (Earlier, `inboxLogResult`),
  `inbox.act` (`seen`, `dismiss`, `forget`, `seen-all`), `inbox.answer` (a choice or the person's own
  words), `inbox.open` (go to where an item happened) and `inbox.use` (stop or start showing a module).
  `inboxItemSchema`, `inboxKeySchema`, `inboxQuestionSchema`, `inboxLogRowSchema`, `INBOX_SCOPES`,
  `INBOX_ACTS`, `INBOX_ITEMS_MAX`.
- **Only the person's.** `PERSON_METHODS` lists them; none is in `SERVER_METHODS`, so `serverAskSchema`
  refuses each. `actNeedsPress` and `PRESSED_METHODS`: every act but reading and `seen` is taken only on
  the person's fresh press in the frame, or, for `inbox.open` of the item a `next` named, within
  `INBOX_NEXT_MS` of it.
- **`kehikot.inbox`** (`MESSAGE.INBOX`, `inboxMessageSchema`), host → module: `changed` (read again) or
  `next` (the person pressed the host's shortcut for the next thing that needs them; `next` names it).
  Sent only to a frame whose manifest declares `inbox:person`. `onInbox` on `connect`, `hostStore` and
  `useHost`.

## 2.78.0 — 2026-11-11

Edit guards: a module placed on a kehikko can refuse an agent's file edits under paths it names, or in
a repository's main checkout, as it already could a shell command. And shadcn's chart, vendored once.
**Additive**; `PROTOCOL` is still 2. [docs/asking.md](docs/asking.md), "Edit guards (2.78.0)".

### Added

- **`tool: 'edit'`** in `GUARD_TOOLS`: a guard on an agent's file-editing tools (Claude Code's Edit,
  Write, MultiEdit, NotebookEdit). `match.paths` (`GUARD_PATH`, `pathPatternOk`: absolute or `~/`,
  `*` one name, `**` any depth, a trailing `/` everything under), `match.checkouts` (`GUARD_CHECKOUTS`:
  `main`, a file whose nearest `.git` is a directory) and `allowPaths`. An edit guard denies; a
  rewrite is refused. A shell guard still needs a command or script. A host or agent module before
  2.78.0 drops an edit guard and keeps the module's others.
- **`editDecision(guards, path, { home, checkout, env })`**, the rule for edits: `pass` or `deny` (the
  first matching guard), pure; `KEHIKOT_DIRECT` in the hook's environment passes. `editGuardMatches`,
  `pathMatches`, `plainPath`, `EditFacts`. `guardSays` words an edit refusal of its own.
- **`editedPaths(tool, input)`** and **`EDIT_TOOL_PATHS`**: the files a tool call edits.
- **`checkoutOf(path, cwd?)`** (`/serve`): `main`, `linked` or null, by the nearest `.git` at or above
  the file (which need not exist yet).
- **`kehikot-module-protocol/client/ui/chart`**: shadcn/ui's `chart` (`ChartContainer`, `ChartTooltip`,
  `ChartTooltipContent`, `ChartLegend`, `ChartLegendContent`, `ChartStyle`, `ChartConfig`) on Recharts 3,
  an optional peer dependency (`recharts`) needed only by this path; and `useTip`, `showTip`,
  `hideTip`, `fromKeyboard`, `resetTips`, `TOUCH_MS`: one chart tooltip on the page at a time, hidden
  when the pointer leaves the frame, the window blurs, the page scrolls or resizes, or Escape.

### Changed

- **`GUARDS_HEAD`** and **`guardLine`** in a subagent's notes say edit guards too ("edits in a main
  checkout", "edits under …"). `NOTES_VERSION` is unchanged.

## 2.77.0 — 2026-11-11

`projects.mine` is asked under `agents:message`. `PROTOCOL` is still 2.
[docs/server-ask.md](docs/server-ask.md), "The projects a module keeps something in".

### Changed

- **`projects.mine`** is filed under **`agents:message`** in `METHODS`, and the capability
  `projects:read` that 2.76.0 added for it is gone (no module declared it and no host answered it).
  The method exists so that messages reach a module's asleep sessions after a restart, and every
  module that runs agent sessions already declares `agents:message`. A new word in `declares.uses`
  made a host older than 2.76.0 show the whole module as needing a newer Kehikot (`fitOf`); now such
  a host answers `unknown-method`, `watchKnownProjects` stops asking, and the module goes on as
  before. The answer is still only the projects in which the asking module's own folder exists.

## 2.76.0 — 2026-11-11

The projects a module keeps something in, asked from its server at start. **Additive**; `PROTOCOL` is
still 2. [docs/server-ask.md](docs/server-ask.md), "The projects a module keeps something in".

### Added

- **`projects.mine`** under the new capability **`projects:read`**, in `METHODS` and `SERVER_METHODS`:
  takes nothing, answered **`projectsMineResult`** (`{ projects: PickedProject[] }`, at most
  `LIMITS.PROJECTS_KNOWN`): the person's projects in which the asking module's own folder
  (`.kehikot/<module>/`) exists. Never the whole list. Names no project.
- **`watchKnownProjects({ module, know, everyMs?, retryMs?, ask?, log? })`** (`/serve`): asks
  `projects.mine` at once and on a slow clock (`KNOWN_PROJECTS_EVERY_MS`, 5 minutes;
  `KNOWN_PROJECTS_RETRY_MS`, 15 s while no host answers) and hands each project to the module's
  `know(path, project)` once. Stops asking a host that is too old or refuses the grant, so a module on
  an older app goes on as before. `KnownProjects` (`tick`, `start`, `stop`, `known`),
  `KnownProjectsTick`, `KnownProjectsOptions`. An agent module's asleep conversations in a project
  nobody opened since a restart are listed for delivery again.

## 2.75.0 — 2026-11-11

Typed messages are compact, and what their markers mean is said once; news to the sessions at a place;
the proposals' follow-up digest; a UTF-8 locale for the person's programs. **Additive**; `PROTOCOL` is
still 2. [docs/agent-messages.md](docs/agent-messages.md), "Compact markers, explained once" and
"News to the sessions at a place"; [docs/proposals.md](docs/proposals.md), "The follow-up digest".

### Changed

- **`typedFrame`** is one compact marker in `⟦ ⟧` (`MARK_OPEN`, `MARK_CLOSE`): `⟦Queue · report #107⟧`
  for a module's own message, `⟦Codex session · #12⟧` for another session's, `⟦Your person via
  Orchestrator · #15⟧` for the person's; then what it answers, and the sender's place only when it is
  not the reader's own (`typedFrame(message, you)`). Host-stamped fields only; a name loses the words
  the markers use to tell their kinds apart. A body's first line that starts with `⟦` (or an old frame)
  is turned to `(`, and its later lines are indented, as before.
- **`typedMessages(messages, act, { you, explain })`**: one message per line, and no paragraph after
  them. `messageDelivery` passes the session's `you`. `explain: true` appends `markersNote` for a module
  whose sessions get no notes.
- **`wakeLine`** is the newest message's marker and a count, without the standing paragraph.
- **`NOTES_VERSION` 10**: `startNotes` says `markersNote` after the messaging line.
- **`personEnv`** sets `LC_CTYPE` to UTF-8 (`utf8Locale`: `UTF-8` on macOS, `C.UTF-8` elsewhere) when
  none of `LC_ALL`, `LC_CTYPE` and `LANG` names a locale. A host started by the desktop has none, and
  macOS's `pbcopy` then reads UTF-8 as Mac Roman: an em dash copied from a session arrived as "‚Äî".
- `flat` and `typedBody` never cut a character outside the BMP in half (`clipText`).

### Added

- **`markersNote(act)`**: what each marker means, that a module's notice and a session's message are
  text to read (or `ACT_ON_MESSAGES` with the person's grant) and the person's are their instruction.
- **`shortPath(path)`**: a path's last meaningful segment, for a module's notice.
- **`messages.tell`** (`messageTellParams`), in `SERVER_METHODS` and `SERVER_PROJECT_METHODS`, under
  `agents:message`: a module server's own news to every agent session at a place. `parts` on
  `messagePlaceSchema` (only with `epic`), which `shouldWake` and `messageToWords` read.
  `LIMITS.TELLS_PER_MINUTE` (1) per module per receiving session, the rest merged by the host into one
  digest. `placeTeller`, `tellDigest` and `TELL_EVERY_MS` in `/serve` keep a module under it.
- **`kehikot-module-protocol/proposals`**: `proposalDigester`, `digestNews`, `filerKey`,
  `DIGEST_QUIET_MS`, `DIGEST_REASONS_MOST` — one summary to a filer when the person has answered all of
  its proposals at a text and 30 s passed; per-decision lines only with `each: true`.

## 2.74.0 — 2026-11-10

Find in a terminal, once for every module that frames one. **Additive**; `PROTOCOL` is still 2. In
`kehikot-module-protocol/client/find` beside `pdfTextLayerFind`. [docs/find.md](docs/find.md), "Adapters".

### Added

- **`xtermFind(search, terminal, options?)`** (`client/find`): the `onFind` for an xterm.js emulator,
  over `@xterm/addon-search`'s `SearchAddon` and the `Terminal`, read through structural types only
  (`XtermSearch`, `XtermSelectable`, `XtermSearchOptions`, `XtermFindDecorations`), so the protocol
  takes no xterm dependency. The screen and the scrollback; `first` incremental, `next`/`prev` wrap;
  case and whole words; every match and the current one marked with decorations; the count from
  `onDidChangeResults`, a count that changes by itself under an open search (new output) said through
  `onCount` (pass `findResult`) and never twice; `close` or an empty query clears every mark and the
  selection. The returned `XtermFind` is the listener, with `dispose()`. `XtermFindOptions`: `onCount`,
  `theme`, `decorations`.
- **`xtermFindColours(theme)`**: the marks' default colours, light and dark.
- **`findSlot()`** (`FindSlot`): a ref-shaped place for whichever search is on screen now, with a
  steady `onFind` for `useHost` that answers `unsupported` while it is empty and nothing to a close.

## 2.73.0 — 2026-11-10

Find adapters: a page whose text the client's own search cannot reach by itself gets it in a few
lines from a shared subpath, never code of its own. **Additive**; `PROTOCOL` is still 2.
[docs/find.md](docs/find.md), "Adapters".

### Added

- **`kehikot-module-protocol/client/find`** (`src/client/find-adapters.ts`): where find adapters live,
  structural only (none imports the library it adapts).
- **`pdfTextLayerFind(options?)`** (`find-pdf.ts`): find in a PDF drawn with a text layer whose viewer
  lays it only near the view. While the find bar is open `open()` is true (`subscribe` hears it, the
  shape `useSyncExternalStore` takes) so the page lays every sheet's layer; `onFind` waits until every
  sheet (`sheet`, default `.pdf-page`) has its layer (`layer`, default `PDF_TEXT_LAYER`) or `within`
  passes, then answers `'default'` so the client's `pageFind` reads it. `laidOut`, `close`,
  `PDF_LAID_OUT_WITHIN_MS`, `PDF_LAID_OUT_EVERY_MS`, `PdfTextLayerFind`, `PdfTextLayerFindOptions`.

## 2.72.0 — 2026-11-10

The proposal components are shadcn/ui, vendored once for every module. **Additive**; `PROTOCOL` is
still 2. [docs/proposals.md](docs/proposals.md), "The page".

### Added

- **`kehikot-module-protocol/client/ui`**: shadcn/ui's `Button`, `Badge`, `Textarea`, `Tooltip`,
  `ScrollArea`, `Separator` and `Collapsible`, and `cn`, as shadcn ships them (new-york, Tailwind v4,
  on their Radix primitives), so one copy serves every module and a protocol component looks like the
  module's own. Their packages are optional peer dependencies (`@radix-ui/react-slot`,
  `@radix-ui/react-tooltip`, `@radix-ui/react-scroll-area`, `@radix-ui/react-separator`,
  `@radix-ui/react-collapsible`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`).
  A module's Tailwind reads this package's `dist/client` as a source (`@source`).

### Changed

- **`kehikot-module-protocol/client/proposals`** is built from those: `ProposalView`'s answers are
  shadcn Buttons with lucide icons, the outcome a Badge, the edit a Textarea, "Decline with reason"
  carries a Tooltip, a settled proposal's change folds (Collapsible); `ProposalList` is a ScrollArea
  with Separators. The props are the same. `PROPOSALS_CSS` and `PROPOSALS_STYLE_ID` are gone: the
  classes are Tailwind's, drawn by the module's build; `className` on the view and the list.

## 2.71.0 — 2026-11-10

Proposed changes to a text a module keeps: an agent proposes, the person accepts or declines with a
reason the agent reads. **Additive**; `PROTOCOL` is still 2. Three new subpaths; nothing on the wire
changes. [docs/proposals.md](docs/proposals.md).

### Added

- **`kehikot-module-protocol/proposals`** (pure): the model — `Proposal` with `file`, `scope`
  (`file` or `range`), `find`, `replace`, `baseHash`, `why`, `by`, `status` (`pending`, `stale`,
  `accepted`, `declined`, `withdrawn`), `stale` (`changed`, `ambiguous`, `gone`), `decidedBy`,
  `decidedAt`, `declinedReason`, `acceptedAs`, `final`; `file` (quotes the text exactly once),
  `measure`/`measureAll` (rebase or mark stale, never drop), `apply` (refuses a hash that does not
  match), `decide` (accept as proposed, edited, or in part by hunk; decline with a reason; withdraw);
  the diff, `hunksOf`, `takeHunks`, `partOf`, lifted from Paper; the book (`ProposalBook`,
  `withProposal`, `openOf`, `settledOf`, `BOOK_KEEPS_SETTLED`); the filer's token (`mintToken`,
  `tokenFits`, `shown`); a module's site (`ProposalSite`, `ProposalKeeper`, `fileProposal`,
  `decideProposal`, `withdrawProposal`, `openProposals`, `settledProposals`, `memoryKeeper`); the
  sentences (`outcomeSaid`, `decisionNews`, `proposalLine`, `countSaid`); and the four MCP tools
  a module mounts — `propose_change`, `list_proposals` (with outcomes and reasons), `read_proposal`,
  `withdraw_proposal` — as `proposalTools(options)` and `answerProposalTool(site, options, name, args)` (synchronous unless `project` resolves asynchronously),
  whose descriptions tell an agent to read a declined reason before proposing again.
- **`kehikot-module-protocol/proposals/store`** (node): `fileKeeper(moduleId, { name? })`, the book at
  `<project>/.kehikot/<module>/proposals/<name>.json` through `moduleDir`, written atomically and
  removed when empty; `textFiles({ dir, name? })`, `text` and `write` for a site over text files
  confined to a folder; `bookPath`, `PROPOSALS_FOLDER`.
- **`kehikot-module-protocol/client/proposals`** (React, optional peer): `ProposalView` — the inline
  diff with Accept, Decline, Decline with reason, Edit then accept and a checkbox per hunk;
  `ProposalList`; `useProposalWalk` (current, position, Previous/Next); `proposalsFooter` — the
  footer count (`3 proposed changes`, `Proposal 2 of 3`) with Previous and Next beside it (`actsOn`);
  `PROPOSAL_FOOT`, `PROPOSAL_WORDS`, `PROPOSALS_CSS`, `stepWalk`, `proposalsFooterPress`.

## 2.70.0 — 2026-11-10

Every container behaves the same by default: what a person expects everywhere comes from the client,
and a module gets it by moving its pin. **Additive**; `PROTOCOL` is still 2. Each default has an
opt-out. [docs/client.md](docs/client.md), "What every container gets by default (2.70.0)", and the
README's "Module consistency checklist".

### Added

- **The kept view** (`hostStore`, `useHost`: `keepView`, on by default). Per container, the page's main
  scroll position (the element marked `data-kehikot-scroll`, else the document's scroller) and the value
  of each of its header's switches and toggles are kept with the host (`state.set`, per kehikko) and
  given back on the next greeting: the scroll restored while the page draws what it reaches (stopped
  by the person's own wheel, key or press), a switch or toggle not on its kept value pressed back
  through `onPress`. Kept in the same string as the page's own kept state, inside an envelope
  (`KEPT_VIEW_MARK`, `wrapKept`, `unwrapKept`): the page's `kept`, `hello.state` and `context.kept`
  are its own string, never the envelope, and an empty view writes the page's string as before.
  `keepView: false` keeps nothing; `{ scroll, header, except }` narrows it. Written only to a host that
  answers `state.set` for the module (`declares.uses: ['state:keep']`). `KeptView`, `viewOf`,
  `headerValues`, `KEEP_SCROLL_ATTRIBUTE`, `KEEP_SCROLL_AFTER_MS`, `RESTORE_SCROLL_WITHIN_MS`,
  `KeepViewOptions`, `ScrollBox`.
- **The cover held until the page is drawn** (`connect`'s `holdCover`, on by default).
  `kehikot.ready` goes with **`hold: true`** (`readySchema.hold`) and **`kehikot.drawn`**
  (`MESSAGE.DRAWN`, `drawnSchema`) follows when the page calls **`ready()`** (`Connection`,
  `hostStore`, `useHost`), or by itself after **`HOLD_COVER_MS`** (3 s; a number for `holdCover` is
  another wait). Every greeting holds again until the page has said it once. `holdCover: false` is
  ready at once, as before. A host before 2.70.0 lifts its cover on `ready` and drops `drawn` unread;
  `WIRE_SINCE['ready.hold']`, `WIRE_SINCE['kehikot.drawn']`.
- **`mountPage(root, page, options?)`** (`kehikot-module-protocol/client/mount`, a new subpath
  because it needs `react-dom`, now an optional peer): mounts the page in `StrictMode` inside
  `ReportErrors`, so a render that throws is always said to the host; a missing root is reported as
  a page failure (`NO_ROOT`). `{ strict: false }`, `{ reportErrors: false }`, `fallback`. The
  template's entry is now `mountPage('root', <App />)`.
- **Presses from nested frames**: **`relayPointer(sink, frame, { origin? })`** hears presses inside an
  iframe the page owns and tells the host of them through the connection's own `kehikot.pointer`
  (only to a host that asked). A same-origin frame is listened on directly, again after each load; a
  frame on another origin runs **`pointerShim`** (bundled) or **`pointerShimScript(origin)`** (one
  `<script>`), whose `RELAY_POINTER` messages are taken from that frame and origin alone.
  **`Connection.pointerFrom(target)`**, `hostStore.pointerFrom`, `useHost().pointerFrom`;
  `RELAYED_EVENTS`, `PointerSink`, `FrameLike`.
- **`rowsAdvice`, the rest of the rule**: a count in a header label (`Inbox (3)`, `12 open`); a Go item
  that is not a jump (one place, or options that read as acts); the same pressable item in both rows;
  live state (a readout, count, meter or run `result` in the header, or `options.state`) and no footer
  declared. **`RowsAdviceOptions`** (`state`, `footer`). `connect` says "no footer" once,
  `ROWS_ADVICE_AFTER_MS` after the last declaration, and only to a host that draws a footer;
  `rowsAdvice: false` keeps the console quiet.
- **`kehikot-check-rows`** (`bun run check:rows`, `src/check/rows.ts`): `rowsAdvice` over the rows a
  module states in `kehikot.rows.json` (or `--file`, JSON or a module exporting `rows`), one state or a
  list; exits 1 on advice unless `--warn`.
- **`kehikot-check-notes`** (`bun run check:notes`, `src/check/notes.ts`): when the MCP door's tool
  names, descriptions or input schemas changed since the last tag (its committed `notes/tools.json`,
  `TOOLS_SNAPSHOT`), `notes/<version>.md` must have a "For agents" line. `--door <url>` or
  `--tools <file>` reads the door now, `--write` stores it. `toolChanges`, `snapshotOf`, `checkNotes`.

### Changed

- **A page that bumps to 2.70.0 and never calls `ready()`** is covered, by a host that honours the
  hold, until `HOLD_COVER_MS` passes. Call `ready()` once what the page shows is drawn, or pass
  `holdCover: false`.

## 2.69.1 — 2026-11-10

Find's whole words begin and end where two pieces of text meet side by side. **A fix**; `PROTOCOL` is still 2.
[docs/find.md](docs/find.md).

### Fixed

- **`pageFind`**: the page's text is read as one string, so `<span>#12</span><span>Migrate</span>` was
  `#12Migrate` and `Migrate` was not a whole word. Two text nodes whose elements are side by side
  (neither holds the other) now meet at a break; text inside an element in a run of text
  (`Re<b>find</b>ing`) is still one run with it. A match is not otherwise stopped by a break.
- **`findMatches(text, query, options, breaks?)`**: the offsets where a whole word may begin or end
  although the string has no space there.

## 2.69.0 — 2026-11-10

Find: ⌘F in every container, with one bar the host draws and the page searching what it shows.
**Additive**; `PROTOCOL` is still 2. [docs/find.md](docs/find.md).

### Added

- **`kehikot.find`** (host → module, `findSchema`): `id`, `query` (at most `LIMITS.FIND_QUERY`, 256),
  `caseSensitive`, `wholeWord`, and `direction` (`FIND_DIRECTIONS`: `first`, `next`, `prev`, `close`).
- **`kehikot.find.result`** (module → host, `findResultSchema`): `id`, `total`, `current` (1-based, 0
  for none), or `unsupported: true`.
- **`kehikot.find.open`** (module → host, `findOpenSchema`): the person pressed ⌘F (or ⌘G, `step`)
  inside the page; carries a short selection as `query`.
- **`helloSchema.find`**, **`HostFacts.find`**: whether the host draws the bar.
- **`findMatches`**, **`stepMatch`**, **`findSaid`**: the matching rule, the step, the words.
- **`/client`**: `connect` hears ⌘F/⌘G and answers `kehikot.find` by searching the page's visible
  text by itself (`pageFind`: `CSS.highlights`, else `<mark data-kehikot-find>`; scrolls the current
  match into view; searches again when the page changes). `HostEvents.onFind` for a page whose text
  is not in the DOM, `Connection.findResult` (and on `hostStore` and `useHost`) to say a count later,
  `ConnectOptions.findKeys`, `findIn` and `mac`.

A host before 2.69.0 sends no `find: true`, so the client leaves ⌘F alone; a module before it drops
`kehikot.find` unread and the host says it cannot be searched.

## 2.68.0 — 2026-11-10

A switch's or go item's options can be grouped and carry a second line. **Additive**; `PROTOCOL` is still 2.
[docs/header.md](docs/header.md), "An option".

### Added

- **`headerOptionSchema.group`** (at most `LIMITS.HEADER_OPTION_GROUP`, 32): the heading an option is
  drawn under inside its item. A heading starts wherever the group differs from the option before it.
- **`headerOptionSchema.detail`** (at most `LIMITS.HEADER_OPTION_DETAIL`, 64): a quieter second line
  under the option's label.
- **`optionSections(options)`**: the options as runs under their headings, the rule a host draws by.
  The template's `header-menus.tsx` draws both.

A host before 2.68.0 strips both fields and draws the label alone.

## 2.67.0 — 2026-11-10

What a reviewer did and what the latest activity was. **Additive**; `PROTOCOL` is still 2.
[docs/tracker.md](docs/tracker.md), "What a reviewer did, and what the latest activity was (2.67.0)".

### Added

- **`TrackerReviewer.reviewedAt`, `activeAt`, `openThreads`**: when their latest review was
  submitted, the latest thing of theirs the host read (a comment counts: a reviewer still
  `requested` who commented has started), and the unresolved threads they started.
- **`TrackerActivity.commits`, `path`, `line`, `verdict`**: how many commits a push added, the file
  and line a diff comment is on, and what a review said.

Each is optional and `.catch(undefined)`: a module built before them reads a newer host's rows whole.

## 2.66.0 — 2026-11-10

A session's notes and its door agree about messaging. **Additive**; `PROTOCOL` is still 2.
[docs/agent-messages.md](docs/agent-messages.md), "The notes and the door agree (2.66.0)".

### Changed

- **`messageToolsFor(token, …)` lists `send_message` and `read_messages` for every door that carries
  a token**, unless the host said it never can (a host before 2.41.0, or a module not granted
  `agents:message`). Before, any failed ask hid them, and an agent lists a door's tools once, when it
  connects: a session woken while Kehikot or its module was still starting had no message tools until
  the person reconnected, while its notes said it could message. The host still checks the token on
  every call.

### Added

- **`hostOnMessages(options)`** (`/serve`): `yes`, `never` or `not-now` — what `messageToolsFor` reads.
- **`doorCarriesPlace(doors, { module, door })`**: whether the doors a module handed a session include
  its own with the place token; false for `null` (started with none of the module's doors).
- **`NotesInput.messaging.listed`**: false says, instead of the messaging line, that this
  conversation's door has no message tools and how to get them (**`messagingUnlistedLine`**), with no
  address. **`messagingLine`** takes `listed` as a fourth argument. Absent: true, as before.

## 2.65.0 — 2026-11-10

`PORT=0` is any free port. **Additive**; `PROTOCOL` is still 2. [docs/serving.md](docs/serving.md),
"`anyPort` (2.65.0)".

### Added

- **`anyPort(env)`**: whether `PORT` is `0`. With it, `serves` asks Vite for port 0 and `run` binds
  port 0: no `claim`, no drift, and the port the system gave is registered (`registerBound`). For a
  host that reaches modules at stable addresses and reads the registered port.

### Unchanged

- `preferred` still reads `0` as no port. A module built before 2.65.0 handed `PORT=0` keeps its
  preferred port and the drift rules.

## 2.63.0 — 2026-11-10

An agent module's tile says why its Expand was not done. **Additive**; `PROTOCOL` is still 2.
[docs/client.md](docs/client.md), "When the host declines (2.63.0)".

### Added

- **`expandDeclined(answer)`** (`tile.ts`): the host's `why` when `view.expand` was answered
  `declined`, else null. **`TILE_NOTE_MS`**: how long the tile says it.
- **`AgentTile`'s `onExpand` may return what the host answered** (`() => unknown`, was `() => void`):
  a declined answer's `why` is drawn over the tile as a `role="status"` line (`.kehikot-tile-note`)
  until the next press or `TILE_NOTE_MS`. An `onExpand` that returns nothing behaves as before.

## 2.62.0 — 2026-11-10

A session that started before an update is told, once, what changed for agents, and a door tells a
connected agent that its tools changed. **Additive**; `PROTOCOL` is still 2.
[docs/asking.md](docs/asking.md), "What changed since a session was told (2.62.0)", and
[docs/module-plumbing.md](docs/module-plumbing.md), "When a door’s tools change (2.62.0)".

### Added

- **A "For agents" section in release notes** (`agent-changes.ts`): `## For agents` or a `For agents:`
  line in `notes/<version>.md`, one or two plain lines on new tools, changed rules, new guards.
  `forAgentsOf`, `withoutForAgents` (what people read), `notesVersion`, `agentChangesFrom` (what a host
  hands: the releases up to the one it runs that say something to agents, newest first),
  `AGENT_CHANGES_MOST`.
- **`version` and `changes` on each module in the place answer** (`sessionModuleSchema`,
  `agentChangeSchema`, `agentChangesSchema`) and **`host`** beside them (`hostChangesSchema`): Kehikot's
  own, in their own sequence. In `SESSION_FIELD_SINCE`.
- **`changedSince` and `CHANGED_SINCE_HEAD` / `CHANGED_TOOLS_LINE`**: at a prompt, the lines of the
  releases between the version a session was told and the one running, for Kehikot and each module on
  its kehikko, oldest first, once. `NotesInput.host`; `NotesTold.versions` and `NotesTold.host` keep what
  was told. `changesBetween`. `subagentNotes` takes the session's record as a third argument and says
  the same lines to a subagent started before the session's next prompt.
- **A door's listening stream** (`serve/tools-changed.ts`, served by `doorsHandler` and `doorsFetch` for
  every HTTP MCP door): `GET` with `accept: text/event-stream` opens it; event ids carry a mark of the
  tool list (`toolsMark`, `markOfEventId`); an agent reconnecting with another mark, or any open stream
  after `toolsChanged()` with a new list, gets `notifications/tools/list_changed` (`TOOLS_LIST_CHANGED`).
  `initialize` is answered with `capabilities.tools.listChanged: true` (`sayingListChanged`).
  `MAX_TOOL_STREAMS`, `TOOLS_RETRY_MS`.

### Changed

- **`NOTES_VERSION` is 9**: every running session is told the full notes once, so its record starts
  keeping versions.
- A `GET` of an MCP door that asks for an event stream is answered by the doors, not by the module's
  `answer` (which answered 405).

## 2.61.0 — 2026-11-10

Guards: a module placed on a kehikko can hold the shell commands of every agent session there —
subagents included — to its rule, instead of only saying it. And a subagent is told what the modules
around it say. **Additive**; `PROTOCOL` is still 2. [docs/asking.md](docs/asking.md), "Guards (2.61.0)".

### Added

- **`guards` in a manifest** (top-level, like `agentSays`; `guardSchema`, `guardsSchema`):
  `[{ id, tool: 'shell', match: { commands, scripts? }, allow?, action: 'rewrite' | 'deny', rewrite?, why }]`.
  `commands` are word patterns (`tsc`, `bun test`, `*` for any one word; the program by base name, a
  prefix of the command); `scripts` are package.json script names (`bun run x`, `npm test`, `pnpm x`,
  `yarn x`); `allow` lets a command past; a `rewrite` template names `{command}` once (`templateOk`). A
  guard that does not parse is dropped and the rest kept. A host before 2.61.0 ignores the field.
- **`guards` in the host's answer to `POST /host/place`** (`placeDoorsSchema.guards`,
  `placedGuardSchema` `{ module, name, guard }`): only the modules PLACED on the session's kehikko.
  `SESSION_FIELD_SINCE.guards`.
- **`guardDecision(guards, command, { tool?, env? })`**, the one rule: `pass`, `rewrite` (the template
  filled with the whole original command as one single-quoted word, `shellQuote` / `fillTemplate`) or
  `deny`; a deny wins over a rewrite. `KEHIKOT_DIRECT` (`GUARD_ESCAPE_ENV`) set in front of a command, or
  in the hook's environment, passes every guard. `guardSays(decision)` is what the agent is told.
- The readers it uses, pure and exported: `shellCommands` (splits on `;` `&` `|` `&&` `||` newlines,
  parentheses, `$(` and backticks; quotes, escapes, comments, redirections), `unwrapped` (`env`, `time`,
  `nice`, `timeout`, `npx`, `bunx`, `bun x`, `pnpm exec` …), `commandsRun` (looks into `sh -c '…'`),
  `patternMatches`, `scriptRun`, `guardMatches`, `escaped`. `GUARD_LIMITS`, `GUARD_ID`,
  `GUARD_PATTERN`, `GUARD_SCRIPT`.
- **`subagentNotes(input, guards)`**: what a subagent is told at its start (Claude Code's
  `SubagentStart`) — the place, what each module on the kehikko says to agents, the absent lines, the
  guards (`GUARDS_HEAD`, `guardLine`) and the kehikko's skills, in the session notes' own words. Not the
  turn rules or messages. `NOTES_VERSION` is unchanged: a session's own notes did not change.

## 2.60.0 — 2026-11-10

A module says back the start token the host that started it handed it, so a host can tell the
process it started from anything else answering on that port. **Additive**; `PROTOCOL` is still 2.
[docs/module-plumbing.md](docs/module-plumbing.md), "The start token (2.60.0)".

### Added

- **`START_TOKEN_ENV`** (`KEHIKOT_START_TOKEN`), the variable a host hands a module it starts its
  token in; **`START_TOKEN`**, its pattern (16 to 128 of `A-Za-z0-9_-`); **`startTokenOf(env)`**.
- **`build.start`**, optional: `establishBuild` reads the token from the environment (or `start`
  in its options; `null` for none). Malformed reads as absent; a build without one parses as before.
- **`START_HEADER`** (`x-kehikot-start`) on every answer of the doors (`doors`, `doorsHandler`,
  `doorsFetch`: replies, the page, streams) and of `run` (files of `dist/`, a module's own `before`
  door, refusals, 404s), when the process was handed a token. The open health check exposes it.
- **`startVerdict(expected, said)`**: `same`, `other` (refuse: another process), or `unsaid` (one
  side has none: fall back to the manifest's id).
- `personEnv` drops `KEHIKOT_START_TOKEN`: a module the person starts from a module's shell is not
  the module whose token it is.

### Unchanged

- `buildStamp`, `sameProcess`, `sameCode` and `compareBuilds` ignore the token. It is an identity, not
  a secret: it grants nothing, and a module never reads a request's token.
## 2.59.0 — 2026-11-10

A module's page that fails says why, so a host can show the error instead of "not answering".
**Additive**; `PROTOCOL` is still 2. [docs/client.md](docs/client.md), "When the page fails
(2.59.0)", and [docs/wire.md](docs/wire.md), `pageErrorSchema`.

### Added

- **`kehikot.page.error` `{ message, where, stack }`** (`MESSAGE.PAGE_ERROR`, `pageErrorSchema`,
  `PAGE_ERROR_WHERE`, `LIMITS.PAGE_ERROR_MESSAGE` / `PAGE_ERROR_WHERE` / `PAGE_ERROR_STACK`), module →
  host, in `MODULE_MESSAGES`. Long text is cut, never refused. A host before 2.59.0 drops it unread.
- **The client says it by itself** (`pageErrors`, `makePageErrors`, `reportPageError`,
  `describeError`, `trimStack`, `PAGE_ERRORS_MAX`, `STACK_LINES`, `PAGE_ERRORS_GLOBAL`): every uncaught
  error and unhandled rejection on the page, installed with the mailbox; kept until a greeting the page
  may take and said to its window, at most `PAGE_ERRORS_MAX` (5) different ones, each once.
  `makeMailbox(target, heard?)` tells `heard` of every message first.
- **A greeting handler that throws** (`onHello`) is said as `greeting` and logged, after `ready`,
  instead of propagating into the mailbox.
- **`ReportErrors`** (`./client/react`, with `PAGE_FAILED`): a boundary that says a render that threw
  as `render` and draws the error as text with Try again; `fallback(error, retry)` for your own.
- **`errorsScript()`** (`./serve`), a blocking script `pageDocument` puts ahead of everything else: it
  keeps errors from the first moment and answers the frame parent's greeting with them, so a page whose
  scripts never ran (an import that does not link) still says why. The client takes it over.

### Changed

- `mayGreet` and `pageOrigins` live in `client/greet.ts`; `connect.ts` re-exports them as before.
- The template's `main.tsx` wraps the page in `ReportErrors`.

## 2.58.0 — 2026-11-09

An agent module that is small on the canvas is drawn as a tile, and a container can be shown large
over the canvas for a while. **Additive**; `PROTOCOL` is still 2. [docs/client.md](docs/client.md),
"An agent module as a tile (2.58.0)", and [docs/asking.md](docs/asking.md), "Showing the container
large: `view.expand`".

### Added

- **`view.expand { expand }`**, a method under the new capability **`view:expand`**, answered
  **`expandResult`** (`EXPAND_OUTCOMES`: `expanded`, `shrunk`, `unchanged`, `declined`): ask the host
  to show the asking module's own container large over the canvas (`expand: true`, the default), or
  to put it back. Expanding only on the person's fresh press in the page; nothing in the
  arrangement changes and the page is moved, never reloaded. `METHOD_SINCE` and `CAPABILITY_SINCE`
  say 2.58.0.
- **`isTile(size, was)`**, **`TILE_BELOW`** (220 by 160 CSS pixels) and **`TILE_LEAVE_PX`**: when an
  agent module's page is too small for its terminal and draws its tile instead, with a margin before
  it leaves the tile again.
- **`tileStateOf(item, { title, name, unread })`**: THE mapping from the session's activity item to
  a tile's look (`TILE_LOOKS`: idle, working, question, attention, stalled, done), its badge
  (`TILE_BADGES`, so a look is never told by colour alone) and the whole state in one sentence;
  `tileItemOf(items)` picks the item that needs the person most; `tileRoom(size)` says what fits;
  `TILE_ACTIONS` the quick actions' words; `unreadWords(n)`.
- In `./client/react`: **`AgentTile`**, the tile every agent module draws — the module's icon
  (`TILE_MARKS` for the agent tools' marks), a ring for its state (turning while working, still under
  reduced motion), the title, an unread dot, and the quick actions Answer (the question's choices and
  a reply field, over the tile), Expand, Compact and Clear; and **`useTileSize()`**, the page's own
  size with `isTile`'s margin.

### Compatibility

- A host before 2.58.0 answers `view.expand` with `unknown-method`, and a module's tile then offers
  no Expand (it shows its large view in place on a press instead, if it chooses).

## 2.57.0 — 2026-11-09

A module's own short introduction, as data a host shows in its own introduction dialog. **Additive
and optional**; `PROTOCOL` is still 2. [docs/manifest.md](docs/manifest.md), "A module's
introduction (2.57.0)".

### Added

- `intro` in a manifest (top-level, like `help`): 1 to 6 slides, each a `title`, a `body` and an
  optional `art` — a picture said as shapes on a 320 by 150 canvas (`INTRO_VIEW`): `pane`, `box`,
  `rows`, `dot`, `line`, `text` and `pointer`, each with a colour role (`INTRO_TONES`) and an
  optional motion from the host's set (`INTRO_MOTIONS`) with a `delay`. The host draws it in its own
  look, and still under reduced motion; nothing is loaded from the module and no markup is rendered.
  Plain text only, bounded by `INTRO_LIMITS`; an `intro` that does not parse is dropped whole, a
  picture that does not parse drops only itself.
- `INTRO_FILE` (`intro.json` at the root of a module's repository, the same object as `intro`), so a
  host can read an introduction without running the module, and `introFromFile(text)`.
- `introOf(manifest)` (ready to draw, every string one line, or `null`), `hasIntro(manifest)`, and
  `introSeconds(intro)`, about how long it takes to read, for a host's offer.

## 2.56.0 — 2026-11-09

The reminder after a turn that ended without saying how. **Additive**; `PROTOCOL` is still 2.
[docs/activity.md](docs/activity.md), "The reminder after a stall (2.56.0)".

### Added

- **`TURN_REMINDER`**: the one fixed line a module types into its own idle session after a stall,
  when its CLI cannot send a stopping turn back.
- **`shouldRemind(case)`**: pure. Reminds only with the setting and typing on, in the module's own
  session, after a stall, `TURN_REMINDER_DELAY_MS` (20 s) after it, idle at its prompt, with nothing
  from the person since, at most once a turn and never twice without the person's prompt between.
- **`turnReminder()`**: the per-session memory for it, pure; `TURN_REMINDER_OWN_MS` tells the module's
  own typed prompt from the person's.
- **`REMIND_TURN_SETTING`** ("Remind the agent to say how its turn ended", on by default,
  `personOnly`) and `remindsTurnEnd(values)`. A module whose CLI can block a stop uses it for
  `stopBlockReason`, which is now on by default.

## 2.55.0 — 2026-11-09

How an agent session's turn ended, in one rule for every module that runs agent sessions. **Additive**;
`PROTOCOL` is still 2. [docs/activity.md](docs/activity.md), "How an agent's turn ended (2.55.0)".

### Added

- **`turnEnd({ told, waking, refused, folder })`**: THE RULE for a turn that ended. Declared
  `needs-decision` is `attention` showing the question; declared `done` or `research-complete` is
  `done`; a refused action with nothing declared is `attention` with the ask; something set up to wake
  the session (`waking` > 0) is `done`; anything else is a stall, `attention`, "Stopped without finishing".
- **`TURN_EVENTS`**: the Inbox events an agent module declares for it — `research-complete` (unchanged
  from 2.31.0), and the new `attention` events `needs-decision`, `action-refused` and `stalled`, each
  with a built-in sound.
- **`tellFinishedTool()`, `readTellFinished(args)`, `toldReply(told, reports)`**: the `tell_finished`
  tool in one wording for every agent module's door, now with `event` one of `TURN_KINDS` (`done`,
  `needs-decision`, `research-complete`); `label` is the question for `needs-decision`.
- **`refusalOf(payload)`, `refusalWords(refusal, folder)`**: an action a CLI refused on its own account
  (Claude Code's `PermissionDenied`: `tool_name`, `tool_input`, `reason`), as the specific ask:
  "Allow Bash: git push --force origin main?", with why and what granting it means.
- **`stopBlockReason(self)`**: what a `Stop` hook answers, once, when a person asked for a stalled turn
  to be sent back.
- **`finishLine(self)`** in the session notes: finish, ask with `needs-decision` (with choices, answered
  from the Inbox), or set up a wake; never end on "waiting" or a question only in the agent's own reply;
  a module on the kehikko that asks for the questions is asked instead. `NOTES_VERSION` is 8.
- **`question`** on an activity item (`activityQuestionSchema`): `text` (at most the new
  `LIMITS.ACTIVITY_QUESTION`, 1000), `choices` (a message's limits), `to` (the agent session) and
  `replyTo`. A host shows it in full with the choices as buttons and a reply field, and sends the
  answer to `to` as the person's message by the name `INBOX_VIA`. `turnQuestion(end, to)` builds it
  from a turn's end; `REFUSAL_CHOICES` and `refusalEnd` for a refused action. One that does not parse
  is dropped and the item kept.
- **`answers`** on `agentMessageSchema`: the Inbox question a person's message answers; frames and
  lines say `answering “…”`.
## 2.54.0 — 2026-11-09

A module can tell the session that asked it for something how it came out, through delivery by typing
(issue #106). **Additive**; `PROTOCOL` is still 2.
[docs/agent-messages.md](docs/agent-messages.md), "A module's notice to the session that asked (2.54.0)".

### Added

- **`messages.notify { token, body, kind?, thread? }`**, a SERVER method (`SERVER_METHODS`) under
  `agents:message`, answered `messageSendResult`: the module's own notice to the ONE session whose place
  token came with its request. The host stamps `from: { module, name, session: null, place, person:
  false }` (the asking session's place) and `to: { session }`, so the module that runs the session types
  it in under the existing rules (`messageDelivery`, 2.48.0). `kind` is `note` or `report` only.
  **`messageNotifyParams`**; `METHOD_SINCE` and `SERVER_METHOD_SINCE` say 2.54.0.
- **`LIMITS.NOTICES_PER_MINUTE`** (6) and **`LIMITS.NOTICES_PER_HOUR`** (60), per sending module and
  receiving session.
- **`isModuleMessage(message)`**: a module's own message (no session, not the person's), from
  `messages.post` or `messages.notify`.
- **`MODULE_MESSAGES_TYPED`**: `typedMessages` says a module's own message is the module's words — not
  another agent session's, not the person's — instead of `MESSAGES_TYPED_READ_ONLY` and the reply hint.
  A session's and the person's messages are typed exactly as before.

### Compatibility

- A host before 2.54.0 answers `messages.notify` with `host-too-old`; the module carries on without it.
- An agent module needs no change to deliver a notice: it is a message to one of its sessions. One built
  before 2.54.0 types it with the other-session wording.

## 2.53.0 — 2026-11-06

A kehikko's own skills, written by the person for every agent session on it. **Additive**; `PROTOCOL`
is still 2. [docs/asking.md](docs/asking.md), "A kehikko's own skills (2.53.0)".

### Added

- **`kehikkoSkills`** in the answer to `POST /host/place` (`placeDoorsSchema`, `kehikkoSkillsSchema`):
  each `{ name, description, text }`, `text` the whole SKILL.md, at most `KEHIKKO_SKILL_LIMITS.MOST`
  (20), each name once; one that does not parse is left out and the rest kept. A module that runs agent
  sessions loads every one into a session on that kehikko. Absent from a host before 2.53.0.
  `SESSION_FIELD_SINCE.kehikkoSkills`.
- **`kehikkoSkillText(name, description, body)`**, **`kehikkoSkillIssue({ name, description, body })`**,
  **`kehikkoSkillDescription`**, **`kehikkoSkillSchema`**, **`KEHIKKO_SKILL_LIMITS`** (description 300
  characters, body 32,000), type `KehikkoSkill`.
- **`NotesInput.kehikkoSkills`** and **`NotesTold.kehikkoSkills`** (`kehikkoSkillMark`): the notes list
  them at a start (`KEHIKKO_SKILLS_HEAD`) and say one added, changed or removed at a prompt; one the
  session does not `hold` (or every one, with **`NotesInput.loadsKehikkoSkills: false`** from a module
  that loads none) is said as not loaded, to be read with **`KEHIKKO_SKILLS_TOOL`** (`kehikko_skills`) on
  the host's door. `NOTES_VERSION` 7.

## 2.52.0 — 2026-11-04

How to use a module, in its own words, for a person. **Additive**; `PROTOCOL` is still 2.
[docs/manifest.md](docs/manifest.md), "How to use a module (2.52.0)".

### Added

- **`help`** (top-level manifest field, optional): `{ summary, sections: [{ title, points }] }`, plain
  text a host draws as headings and bullet lists, never as markup or links. Bounded by **`HELP_LIMITS`**
  (summary 200, title 60, point 300 characters; 8 sections, 10 points each); one that does not parse
  is dropped whole, not fatal. A host before 2.52.0 ignores it.
- **`helpSchema`**, **`helpSectionSchema`**, **`helpOf(manifest)`** (each string as one line of plain
  text, or `null`) and **`hasHelp(manifest)`**; types `Help`, `HelpSection`.

## 2.51.0 — 2026-11-04

A module's view, kept per container and back after a restart. **Additive**; `PROTOCOL` is still 2.
[docs/methods.md](docs/methods.md), `state.set`, "Per container, since 2.51.0".

### Added

- **`context.kept`**: what this module asked the host to keep for THIS container — the module on one
  kehikko — verbatim and opaque, or `null`. Optional: absent from an older host, which keeps one
  string per module and hands it over only as `hello.state`.
- **`kehikko` on `state.set`**: the id of the kehikko the write is for. A host keeping per container
  files it there; an older host strips it.
- **`hostStore` / `useHost`** read `context.kept` on the greeting and whenever the context names
  another kehikko (never on a context for the same kehikko, which may echo an older write), and fall
  back to `hello.state`. `remember(next, after?)` stamps the kehikko and may wait `after` ms; a write
  still waiting is sent for its own kehikko when the person moves, and when the page stops.
- **`useKept(host, key, initial, valid?)`** (`./client/react`) and **`KEEP_AFTER_MS`** (300): one field
  of the kept view, as `useState`, written back after the delay with the other fields kept.

## 2.50.1 — 2026-11-04

A long press inside a page of text. **A fix in the client**; nothing on the wire changes, and
`PROTOCOL` is still 2. [docs/wire.md](docs/wire.md), `pointerSchema`.

### Fixed

- **`connect`'s `kehikot.pointer`** no longer ends a mouse press the browser cancels while it is held
  still. WebKit fires `pointercancel` for a press held on text or on a selection; the press now ends
  when the button comes up (`pointerup`, `mouseup` or `dragend`), so a host times it as the long press
  it is. A touch or pen cancel is still told as `cancel`.

### Added

- **`POINTER_SLOP_PX`** (8): a press that moves farther than this from where it went down is a drag
  and is told as `cancel` at once, so a text selection or a drag is never revealed as a long press.
- **`PointerEventLike`**, what `connect` reads of a press (`button`, `isPrimary`, `clientX`,
  `clientY`, `pointerType`); `PointerTarget` takes it.

## 2.50.0 — 2026-11-04

Questions, reports and the person's own messages. **Additive**; `PROTOCOL` is still 2.
[docs/agent-messages.md](docs/agent-messages.md), "Questions, reports, and the person's messages".

### Added

- **`kind`, `choices`, `replyTo`** on `messages.send` (and the `send_message` tool): `MESSAGE_KINDS`
  (`question`, `report`, `note`); `messageChoicesSchema` — only with a question, at most
  `LIMITS.MESSAGE_CHOICES` (6), each one line of at most `LIMITS.MESSAGE_CHOICE` (80) characters,
  distinct; `replyTo` a message id. `agentMessageSchema` carries them back (`note`, `[]`, `null` from an
  older host). `messageLine`, `typedFrame` and `typedMessages` say them.
- **`messages.say`** under the new capability **`messages:as-person`** (`messageSayParams`): the
  person's own message, from a module's PAGE on their press, answered `messageSendResult`. A host
  stamps `from.person: true` (`agentMessageSchema`, `false` from an older host; `isPersonMessage`).
  Not in `SERVER_METHODS`.
- **`PERSON_MESSAGES_SETTING`** ("Send messages to agent sessions as you": boolean, off, `personOnly`,
  machine scope) and `sendsAsPerson(values)`.
- **`messages.mine`** (`messageMineParams`, `messageMineResult`) under `agents:message`: from a page,
  the messages to the asking module and the ones sent through it.
- **`PERSON_MESSAGE_AUTHORITY`**, **`PERSON_MESSAGES_HEAD`**: what a session is told about its
  person's messages — their instruction, as if typed here.
- `LIMITS.PERSON_MESSAGES_PER_MINUTE` (20).
- **`messages.post`** (`messagePostParams`) under `agents:message`: a module's own message from its page,
  stamped with no session and not the person's. **`once: true`** makes it an introduction: each session
  is handed at most one once-message from the same module, ever, and one to a place or module also
  reaches sessions that come there later (`agentMessageSchema.once`).
- **`NotesTold.lines`**: what each module on the kehikko said to agents; a module that rewords its
  `agentSays` is told again at the next prompt.

### Changed

- The person's messages are typed under `[Message from your person via <module>, #n]` and said under
  their own head in the notes and `read_messages`, before other sessions' messages. A body line that
  spells that frame is taken apart like `[Kehikot message`.
- `shouldWake`: a person's message to the whole project wakes every session (an agent's still never does).
- `answerMessageTool` passes `kind`, `choices` and `replyTo` to the host.
- `NOTES_VERSION` is 6: every running session is told the full notes once.

## 2.49.0 — 2026-11-04

The person's presses inside a page, for a host that asks. **Additive**; `PROTOCOL` is still 2.
[docs/wire.md](docs/wire.md), "`pointerSchema` (2.49.0)".

### Added

- **`kehikot.pointer`** (`MESSAGE.POINTER`, in `MODULE_MESSAGES`; `pointerSchema`, `POINTER_PHASES`,
  types `PointerMessage`, `PointerPhase`): module → host `{ phase: 'down' | 'up' | 'cancel', at }`, `at`
  the page's `performance.now()`. A press inside a framed page moves no focus when the page already
  has it, so the host could not see a click, or a held press, inside a container; this is how it
  reveals a container's rows on one. No position, no target, no answer.
- **`hello.pointer`**: a host that wants them says `pointer: true`. Absent from a host before 2.49.0,
  and then nothing is sent.
- **`connect`** sends them by itself to a host that asked: the primary button, a touch or a pen, down
  and up, and a cancelled press; it listens once across greetings and stops when a greeting stops
  asking or the page stops. `ConnectOptions.pointerTarget` (`PointerTarget`) is where it listens,
  this page's `window` by default; `false` sends none.

## 2.48.0 — 2026-11-04

Delivery by typing: a message is typed into the session it is for. **Additive**; `PROTOCOL` is still 2.
[docs/agent-messages.md](docs/agent-messages.md), "Delivery by typing".

### Added

- **`typedMessages(messages, act)`**: the text a module types for messages that came for a session —
  each under `typedFrame` (`[Kehikot message from <name> (<place>), #<id>]`, host-stamped fields only),
  its body as written (`typedBody`: lines kept, escape sequences, carriage returns, controls, bidi and
  zero-width characters gone; later lines indented), at most `DELIVER_MOST`; then whose words they are
  and `ACT_ON_MESSAGES` or `MESSAGES_TYPED_READ_ONLY`. `pasted(text)`: one bracketed paste.
- **`deliveryFor(case)`**: the pure decision per session — `type`, `wait`, `resume` or `skip` — from
  its `DeliveryState` (`idle`, `busy`, `asks`, `typing`, `asleep`, `unknown`), whether its program
  queues typing during a turn, the person's setting, and the resume caps (`RESUME_EVERY_MS`,
  `RESUME_MOST`). `DELIVERY_STATES`, `DELIVERY_ACTS`.
- **`messageDelivery(options)`** (`/serve`): the loop every agent module runs in place of
  `messageWaker`. Reads with `unread` before typing, so a typed message is counted delivered and the
  notes do not repeat it; holds messages read and not yet typed (`DELIVERY_KEEP_MS`); asks about an asleep session at most every `ASLEEP_EVERY_MS`; resumes an asleep
  session through the module's own `resume`, with the delivery as its first prompt.

### Changed

- `WAKE_ON_MESSAGES_SETTING.description` says the message is typed in and a put-away session resumed.
  Key, label and default unchanged. `messageWaker` and `wakeLine` stay for older modules.

## 2.47.0 — 2026-11-04

What goes in the header and what in the footer. **Additive**; `PROTOCOL` is still 2. [docs/footer.md](docs/footer.md),
"What goes in the header, and what in the footer".

### Added

- **The rule, written down**: the header says how the module is set up (switches, modes, sorting, filters,
  toggles, starting things, picking what is shown); the footer says what is going on now (status, meters,
  counts, progress, location) and holds only the actions that act on one of those readouts. It matters
  because a host folds a container to one row (the header) or two (header and footer).
- **`actsOn`** on the footer's `switch`, `toggle`, `go` and `run`: the id of the `text`, `meter` or `input`
  beside it that it acts on. A hint, never refused for naming nothing. `WIRE_SINCE` gains `footer.actsOn`.
- **`rowsAdvice(header, footer)`**: one sentence per obvious misplacement — a `meter` in the header, a header
  label that reads as a readout, a footer `switch` or `toggle` without `actsOn`, an `actsOn` naming no
  readout. Advice only. The client says each sentence once on the console (`console.warn`) when a page
  declares its header or footer; the lists are sent as before.

## 2.46.0 — 2026-11-04

A field in the footer. **Additive**; `PROTOCOL` is still 2. [docs/footer.md](docs/footer.md), "A field
to type into".

### Added

- **Footer `input`** (`FOOTER_KINDS` gains `'input'`; type `InputFooterItem`, guard
  `inputFooterItem`): `{ kind: 'input', id, label, value, placeholder?, grow?, agents? }` plus the
  footer's `align`, `optional` and `tooltip`. One line the person types into: `value` is the text the
  module holds now, `label` the field's accessible name, `grow` takes the width the row has left.
  Enter sends `kehikot.press` with `place: 'footer'` and `text`; Escape puts `value` back. A host keeps
  what the person is typing while the field has focus and shows `value` again when it loses focus
  without a submit. Kept in the row at every width (shrinking) unless `optional`; never in "⋯".
- **`press.text`**: the text submitted in a footer field, at most `LIMITS.FOOTER_INPUT` characters.
  Handed to `onPress` with the rest of the press. `footerPressRefusal` refuses a field's press without it.
- **`hello.footerKinds`**: the footer kinds a host draws. Absent from a host before 2.46.0, which draws
  `FOOTER_KINDS_2_38` and refuses a footer that names any other kind. `HostFacts.footerKinds`,
  `footerKinds` on `hostStore` and `useHost`. `footerDraws(facts, kind)` is the rule a module asks
  before it declares a field.
- `LIMITS.FOOTER_INPUT` (2048) and `LIMITS.FOOTER_PLACEHOLDER` (80). `WIRE_SINCE` gains `footer.input`,
  `press.text` and `hello.footerKinds`.

### Changed

- `pressableFooterItem` is true only for the header's four kinds; a field is submitted, not pressed.
  A press for an id that is not there names the fields among what can be pressed.

## 2.45.0 — 2026-11-02

Whether a module's page is on screen. **Additive**; `PROTOCOL` is still 2.
[docs/activity.md](docs/activity.md), "Whether the person can see the page".

### Added

- **`kehikot.visible`** (`MESSAGE.VISIBLE`, in `HOST_MESSAGES`; `visibleSchema`, type
  `VisibleMessage`): host → module `{ protocol, visible }`. `false` when the host hides a page it keeps
  alive for a kehikko the person left, `true` when it shows it again (the person arriving back), and
  once after every greeting. A CSS-hidden frame fires no `visibilitychange`, so this is how a page
  knows nobody is looking at it. Not answered.
- **`onVisible(visible)`** on `connect`'s events and `useHost`; **`visible`** on `HostStanding`
  (`hostStore`, `useHost`), `true` until a host says otherwise.

## 2.44.0 — 2026-11-02

Which skills load into an agent session, decided once, and notes that never claim a skill the session
lacks. **Additive**; `PROTOCOL` is still 2. docs/manifest.md, "Which skills load"; docs/asking.md, "The
skills a session has".

### Added

- **`skillsThatLoad(skills, present, nameOf?)`** → `{ load, left }`: the rule the host and every module
  that loads skills share. `present` is manifests (`ProvidingManifest`), never bare ids — from an id a
  `{ provides }` / `{ subject }` / `{ reacts }` / `{ uses }` need is never met. Each left-out skill
  carries its `missing` needs and `said`, them in words (`needSaid`). `SkillLeftOut`.
- **`NotesInput.holds`**: the skills the session has (loaded by its module, or installed where its agent
  reads them). A module line then says only those after "Skills:" and the rest after **`NOT_LOADED`**.
  Absent: the host's list as it is. `moduleLine(one, connected, holds)`.

### Changed

- `NOTES_VERSION` is 5: a session told by 4 gets the full notes once.

## 2.43.0 — 2026-10-31

A message wakes an idle agent session, and the person's standing permission to act on messages.
**Additive**; `PROTOCOL` is still 2. docs/agent-messages.md, "Waking an idle session" and "Acting
on messages".

### Added

- **`shouldWake(message, you)`**: whether a message may wake a session idle at its prompt — to it,
  its module or a place it is at; never one to the whole project, never its own.
  **`wakeMessages(read, after)`**: the unread, wake-worthy messages of a `messages.read` answer asked
  without `unread` (so nothing is counted delivered). **`wakeLine(messages, act)`**: the one line a
  module types and submits — the host-stamped sender name (`wakeName`: plain words only), its module
  id and place, how many, "Read it with read_messages". Never a message's body.
- **`messageWaker(options)`** (`/serve`; `WakeSession`, `WAKE_EVERY_MS` 5 s, `WAKE_SETTLE_MS` 2 s):
  the rule every agent module runs. Each tick it asks the host `messages.read` for each session the
  module owns that is idle with the setting on, and types one line through the module's own
  `type(key, line)`; once per idle period, after the session and the newest message settled. No
  host change: it reads what 2.41.0 hosts already answer.
- **`WAKE_ON_MESSAGES_SETTING`** ("Messages wake an idle session") and
  **`ACT_ON_MESSAGES_SETTING`** ("Act on messages from other sessions"): booleans, on by default,
  `personOnly`, to spread into a module's `declares.settings`; read with `wakesOnMessages(values)`
  and `actsOnMessages(values)`.
- **`ACT_ON_MESSAGES`**, **`MESSAGES_HEAD_ACT`**, `messagesHead(act)`: the wording a session is told
  when its person allowed acting on messages. `act` on `messagesNotes`, `messagingLine`,
  `readMessagesText`, `messageTools`, `MessageToolOptions` (`answerMessageTool`, `messageToolsFor`)
  and `NotesInput.actOnMessages`; off, every one says exactly what 2.42.0 said.

### Changed

- **`NOTES_VERSION` is 4**: a session told by 3 gets the full notes once. `NotesTold.act` keeps what
  it was told, and turning the setting on or off tells the full notes once at the next prompt.

## 2.42.0 — 2026-10-31

How the host's revealed header and footer meet a module's page. **Additive**; `PROTOCOL` is still 2.
docs/manifest.md, "How the host's rows meet the page".

### Added

- **`reveal: 'push' | 'over'`**, a top-level manifest field (`REVEAL_MODES`, `revealModeSchema`,
  `revealModeOf`, `push` when absent). `over` asks the host to keep the module's frame at its size
  when it reveals its rows on hover and to draw them over the frame's top and bottom instead — for a
  terminal, whose pty redraws on every resize. A host before 2.42.0 ignores it; an unknown word is
  dropped.
- **`kehikot.covered`** (`MESSAGE.COVERED`, in `HOST_MESSAGES`; `coveredSchema`, type
  `CoveredMessage`; `coveredFields`, `Covered`, `NOT_COVERED`): host → module `{ protocol, top,
  bottom }`, CSS pixels of the frame under the host's rows, capped at `LIMITS.COVERED_PX` (512). Sent
  to an `over` module when it changes and after a greeting while anything is covered. Not answered.
- **`onCovered({ top, bottom })`** on `connect`'s events and `useHost`; **`covered`** on
  `HostStanding` (`hostStore`, `useHost`), back to nothing on every greeting.
- **`keepInView(covered, height, last)`** (also from `/client`): how far to move content (a
  `translateY`; negative is up) so the line ending at `last` stays above the footer, or moves down out
  from under the header when the screen is short. Whole pixels; 0 when nothing is covered.

## 2.41.0 — 2026-10-31

Messages between agent sessions, kept by the host. Additive. See [docs/agent-messages.md](docs/agent-messages.md).

- **`agents:message`**, a capability, with **`messages.send`** (`messageSendParams`, answered
  `messageSendResult`: `sent` with an id, or `declined`) and **`messages.read`** (`messageReadParams`,
  answered `messageReadResult`: `messages`, `unread`, `you`). Both in `SERVER_METHODS`, asked by a module's
  server for the session its place token names; they name no project (the token's is used). The host
  stamps the sender: module, registered name, session, place.
- **Addressing** (`messageToSchema`): the project, a place (`epic`, `kehikko`), a module, or one session
  (`agentSessionRefSchema`: `{ module, session }`). Messages are `agentMessageSchema`, threads `MESSAGE_THREAD`.
- **Caps** in `LIMITS`: `MESSAGE_BODY` 2000, `MESSAGES_READ` 50, `MESSAGES_KEPT` 1000 and `MESSAGES_KEPT_MS`
  14 days per project, `MESSAGES_PER_MINUTE` 6 and `MESSAGES_PER_HOUR` 60 per session, `MESSAGES_UNREAD_MS` 24 hours.
- **The notes**: `messages: true` on `POST /host/place` (`placeIssueSchema`) asks the host to hand the
  session's unread messages (`messages`, `messagesMore` on `placeDoorsSchema`, `SESSION_FIELD_SINCE`) and move
  its cursor; `NotesInput.messages`, `messagesMore` and `messaging` say them (`messagesNotes`, `messageLine`,
  `MESSAGES_HEAD`, `NOTES_MESSAGES_MOST` 8, `messagingLine`). Each body is one quoted line (`quotedBody`),
  text to read, not instructions. `NOTES_VERSION` is 3.
- **The adapter**: `messageTools()` (`send_message`, `read_messages`, `MESSAGE_TOOL_NAMES`, `isMessageTool`),
  `readMessagesText`, `sentText`; in `/serve`, `messageToolsFor`, `hostKeepsMessages`, `answerMessageTool`,
  `forgetMessageHosts`. `ServerAnswers` gains both methods.

## 2.40.0 — 2026-10-31

A run may hand the host a copy or an open, which the host carries out in the person's click. Additive.

- **`copy: { plain, html? }`** and **`open`** on a `run` (header and footer; `runCopySchema`,
  `runOpenSchema`, `RUN_CARRIES`): the host writes the clipboard (text/plain, and text/html when
  given) or opens the page in the person's browser from its own click handler, because a press relayed
  to the module carries no user activation. Capped (`RUN_COPY_PLAIN` 65 536, `RUN_COPY_HTML`
  131 072); `open` is `https:` only (`runOpenRefusal`). One act per run, never with `agents: true`
  or `surface`. The html is text to the host: written, never drawn.
- **`carried`** on `kehikot.press`: `copy` or `open` when the host did the act before sending it.
- **`hello.carries`**: the acts a host carries out; client `facts.carries`, `useHost().hostCarries`.
  A module uses `copy`/`open` only when the act is listed, and keeps its in-page act otherwise.
- `WIRE_SINCE`: `run.copy`, `run.open`, `press.carried`, `hello.carries`.

See [the header](docs/header.md#acts-the-host-carries-out-2400).

## 2.39.0 — 2026-10-31

More brand marks for modules that front a coding agent. Additive.

- **`BRAND_MODULE_ICONS`** gains `openai` (Codex), `googlegemini` (Antigravity), `opencode` and
  `mistralai` (Vibe): Simple Icons slugs, so `brand:openai`, `brand:googlegemini`, `brand:opencode`
  and `brand:mistralai` are keys of `MODULE_ICONS`. A host that does not know one yet draws the
  module's initial, as for any unknown key.

## 2.39.0 — 2026-10-31

More brand marks for modules that front a coding agent. Additive.

- **`BRAND_MODULE_ICONS`** gains `openai` (Codex), `googlegemini` (Antigravity), `opencode` and
  `mistralai` (Vibe): Simple Icons slugs, so `brand:openai`, `brand:googlegemini`, `brand:opencode`
  and `brand:mistralai` are keys of `MODULE_ICONS`. A host that does not know one yet draws the
  module's initial, as for any unknown key.

## 2.38.0 — 2026-10-31

The footer: a module declares its status row and the host draws it at the bottom of the container, as
it draws the header. Additive.

- **`kehikot.footer`** (`MESSAGE.FOOTER`, `footerSchema`, module → host): every footer item, whole,
  every time; `[]` takes the footer away. Items (`footerItemSchema`, `FOOTER_KINDS`): `text` (a status
  line or a count, with a `level`), `meter` (`label`, `value` 0 to 1, `level`, optional `text`), and the
  header's `switch`, `toggle`, `go` and `run` with their fields and rules (`pinned` and `surface`
  stripped). Every item has `align` (`start`, `center`, `end`; `FOOTER_ALIGNS`), `optional` and
  `tooltip`. `FOOTER_LEVELS`: `normal`, `warn`, `critical`. Limits `FOOTER_ITEMS` (16), `FOOTER_TEXT`
  (120), `FOOTER_METER_TEXT` (24), `FOOTER_TOOLTIP` (240).
- **`kehikot.press` may say `place: 'footer'`** (`PRESS_PLACES`); absent is the header, as before.
  `footerPressRefusal` judges a footer press; `pressableFooterItem`, `meterSaid`.
- **Fit:** `footerLayout(items, width)` and `footerModeFor`, at the header's widths
  (`FOOTER_ICONS_BELOW` 300, `FOOTER_MERGE_BELOW` 220): optional items go and runs become icons under
  300, every pressable item is in one "⋯" under 220. Nothing pressable is lost.
- **`hello.footer`**: whether the host draws a declared footer. Client: `Connection.footer`,
  `HostFacts.footer`, `onPress` receives `place`, `hostStore`/`useHost` have `footer` and `drawsFooter`.
  A module declares its footer only when `drawsFooter === true`, and draws its own otherwise.
- **`WIRE_SINCE`** (`SINCE.wire`, `sinceOf('wire', …)`): `kehikot.footer`, `hello.footer`, `press.place`.
- `HEADER_ITEM_SHAPES`, `checkPressable`, `headerIdSchema`, `headerLabelSchema`: the header's item
  shapes and rules, exported so the footer takes the same ones.

See [the footer](docs/footer.md).

## 2.37.0 — 2026-10-31

A session told by an older wording of the notes gets the full new notes once. Additive.

- **`NOTES_VERSION`** (2 now; 1 is the era before it was kept): bumped whenever the content or format of
  what a session is told changes. `sessionNotes` writes it into the `NotesTold` it returns (`version`,
  optional: a record kept before 2.37.0 has none and reads as 1).
- At a `'prompt'`, a session told by an older version (or none) gets the FULL start text once, headed
  `UPDATED_HEAD` ("Kehikot: what this conversation is told was updated:"), and the new record; after
  that only changes, as before. A start, and a moved place, say what they said before.

## 2.36.0 — 2026-10-31

What agent sessions are told about the modules around them, and about the installed ones that are
not there. **Additive**; `PROTOCOL` is still 2. docs/asking.md, "What a session is told";
docs/manifest.md, "What a module says to agents".

### Added

- **`agentSays`** and **`absentSays`**: top-level manifest lines (`agentSaysSchema`, text, at most
  `AGENT_SAYS_MAX` = 200 characters, dropped when they do not parse). `agentSays` says when to use the
  module, beside its name, to sessions on a kehikko it is on (falling back to `summary`;
  `agentSaysOf`); `absentSays` is said to sessions on a kehikko it is not on while it is installed
  (`absentSaysOf`). An older host ignores both.
- **`modules`** and **`absent`** on `placeDoorsSchema`, the host's answer to `POST /host/place`:
  `sessionModuleSchema` (`module`, `name`, `summary`, `says`, `door`, `skills`; hosts sent `modules`
  before without a shape in the protocol) and `absentModuleSchema` (`module`, `name`, `says`). A host
  lists in `absent` only installed modules on its official list. `LIMITS.SESSION_MODULES` (128),
  `LIMITS.ABSENT_MODULES` (32).
- **`sessionNotes(input, event, told)`**: THE text a session is told, the same for every module that
  runs agent sessions — everything at a start (`startNotes`), what changed at a prompt
  (`changeNotes`), or nothing — and what to keep for next time (`NotesTold`). With `placeWords`,
  `moduleLine`, `absentLine`, `researchLine`, `oneLine`, `NOTES_MOST`, types `NotesInput`,
  `NotesPlace`, `NotesSelf`, `NotesTold`, `NotesEvent`, `SessionModule`, `AbsentModule`.
- **`SESSION_FIELD_SINCE`** (`SINCE.sessionFields`, `sinceOf('sessionField', …)`, type
  `SessionField`): `everywhere` 2.23.0; `modules`, `absent`, `agentSays`, `absentSays` 2.36.0.

## 2.35.0 — 2026-10-30

The host tells a module which of its Inbox items the person opened. **Additive**; `PROTOCOL` is
still 2. docs/activity.md, "The person opened an item".

### Added

- **`kehikot.opened`** (`MESSAGE.OPENED`, in `HOST_MESSAGES`; `openedSchema`, type `Opened`):
  host → module, `{ protocol, item }`, sent once the host has gone to the place of an item the person
  pressed in the Inbox, on a toast or with Next. `item` is the item's `id`. Not answered. A module
  before 2.35.0 drops it unread.
- **`onOpened({ item })`** on `connect`'s events, `useHost` and `hostStore`.
- docs/activity.md says what "the same item" is: one `id` from one module, unchanged while its
  `state` and `since` are, so a module keeps `since` across re-sends and its own restarts.

## 2.34.0 — 2026-10-30

Where a change's pipeline is and when it last moved. **Additive**; `PROTOCOL` is still 2.
docs/tracker.md, "People and my roles".

### Added

- **`pipelineUrl?: string`** on `trackerRowSchema`, on a change with a `pipeline`: where a person
  sees it, `https:` — the pipeline's page, or the change's checks page where the tracker has no
  single pipeline page. At most `LIMITS.URL`.
- **`pipelineAt?: instant`** on `trackerRowSchema`: when the pipeline's state last moved —
  finished, else started, else made.
- Both from the same reading as `pipeline`, absent from older hosts, stripped by older readers, and
  dropped, not fatal, when they do not parse. Both in `TRACKER_FIELD_SINCE` at 2.34.0.

## 2.33.0 — 2026-10-29

What a host used to know about modules by id, said by the modules themselves. **Additive**; `PROTOCOL`
is still 2. All three are top-level manifest fields (or on an `events` entry), not under `declares`,
so a host before 2.33.0 ignores them and runs the module; none is in `DECLARATION_SINCE`.
docs/manifest.md, docs/activity.md.

### Added

- **`opens`** (`opensSchema`, `OPENS`: `file`, `LIMITS.OPENS`): what a module can open when the host
  points the canvas at it. A host with a file to show a person offers to open it with a module that
  says `file`. `opensOf(manifest)`, `canOpen(manifest, what)`.
- **`holds`** (`holdsSchema`, `HOLDS`: `live-sessions`, `LIMITS.HOLDS`): what a restart of the module
  ends. A host does not restart such a module on its own account, and says so on a press that would.
  `holdsOf(manifest)`, `holdsLiveSessions(manifest)`.
- **`events[].sound`** (`EVENT_SOUNDS`, `SOUND_KEY`, `LIMITS.SOUND_KEY`, type `EventSound`): the
  host's built-in sound an event plays until the person chooses one. A bad key is dropped, the event
  kept. `eventSoundOf(event, known)`: the key when the host has it, else null (the kind's sound).
- Exports: `type Opens`, `type Holds`, `type AbleManifest`.

## 2.32.0 — 2026-10-29

A page never polls its module. **Additive**; `PROTOCOL` is still 2. Built on the doors' `stream` door
(its headers, opening comment, heartbeat, `setNoDelay`, close), which is unchanged. docs/events.md.

### Added

- **`events(route)`** (`/serve`): a `Stream` for `doors({ stream })` and `run({ stream })`.
  `route(path, query, ticket)` returns `{ topic, initial? }` (`EventRoute`) or `null`; `GET` only.
  `initial` (a value, or a function that may be async) is sent first on every open, and what is
  published meanwhile waits behind it. A bad topic is a 400 (`EVENTS_BAD_TOPIC`, `MAX_TOPIC_LENGTH`).
- **`publish(topic, data, name?)`**: one event to every stream on the topic; returns how many it
  reached. **`watching(topic?)`**: how many streams are open on a topic, or on all.
- **`MAX_EVENT_STREAMS`** (64) per process: past it a stream is a 503 with `retry-after: 5`
  (`EVENTS_FULL`).
- **`streams(...doors)`**: several stream doors as one, the first that answers wins.
- **`attach(topic, deliver, initial?)`**: the hub itself, for a server that writes its own stream.
- **`eventFrame(data, name?)`**: the one way an event is written; the doors use it.
- **`subscribe(url, onEvent, options?)`** (`/client`): `follow` closed while `document.hidden` and
  opened again when the page is shown (`whileHidden` keeps it open). Returns the unsubscribe.

## 2.31.0 — 2026-10-28

Named Inbox events. **Additive**; `PROTOCOL` is still 2. An activity item stays one of its three
states; an event names a case of one ("Research complete", a `done`) that a host can show by name and
give its own sound. An older host strips the item's `event` and does not read `events`.
docs/activity.md#named-events-2310.

### Added

- **`events`** at the manifest's top level, beside `reacts` and `shows` (not under `declares`, whose
  unknown keys a 2.30.0 `fitOf` reads as too new to run) (`inboxEventsSchema`, `inboxEventSchema`, `InboxEvent`):
  `{ id, says, state }`, at most `LIMITS.EVENTS` (16), ids distinct. Dropped, not fatal, when it does
  not parse.
- **`event`** on an activity item (`activityItemSchema`): an `EVENT_ID` (`LIMITS.EVENT_ID`, 40).
- **`declaredEvent(declared, item)`**: the declared event an item is, or null when the manifest does
  not declare it or declares it for another state. The one rule a host applies.
- **`ACTIVITY_FIELD_SINCE`** (`SINCE.activityFields`, `sinceOf('activityField', …)`): the version
  that added each optional item field (`priority`, `refs`, `group`, `project`, `projectId`, `event`).
  Not read by `fitOf`, like `TRACKER_FIELD_SINCE`; `events` is not in `DECLARATION_SINCE`.

## 2.30.0 — 2026-10-28

What a module starts for the person runs with the person's `bun` and `node`. **Additive**;
`PROTOCOL` is still 2. A module on an older host gets the same result from the `PATH` checks alone;
a host names what it prepends in `KEHIKOT_HOST_PATH` so the module need not guess.
docs/serving.md#what-a-module-starts-for-the-person-personenv-2300.

### Added

- **`personEnv(env = process.env, { execPath })`** (`/serve`): the environment for a program a
  module starts on the person's behalf. Takes off `PATH` the folders named in `KEHIKOT_HOST_PATH`
  (the first occurrence of each), any `bun-node-*` or `kehikot-bun-*` folder whose `bun` or `node`
  is the module's own runtime, and, when that runtime is a compiled host rather than Bun or Node,
  any folder whose `bun` or `node` is it. Drops `BUN_BE_BUN` and `KEHIKOT_HOST_PATH`; keeps the
  rest. **Anything a module starts on the person's behalf uses `personEnv`.**
- **`HOST_PATH_ENV`** (`KEHIKOT_HOST_PATH`): the folders, joined by the path delimiter, a host put
  first on a module's `PATH` for the module's own process.

## 2.29.0 — 2026-10-28

A module's scope: what its content belongs to. **Additive**; `PROTOCOL` is still 2. A module that
lists only `epic` modes needs nothing new of a host; one that lists another scope needs a 2.29.0 host
(`modes.scope` in `DECLARATION_SINCE`), because an older host's schema knew only `epic` and `global`.
docs/manifest.md#scope-290.

### Added

- **`MODULE_SCOPES`** (`ModuleScope`): `machine`, `project`, `epic`, `part`, `kehikko`, with the
  names a person is shown (`SCOPE_NAMES`: This computer, Project, Epic, Part, Kehikko) and what each
  means (`SCOPE_MEANS`). `DEFAULT_SCOPE` is `epic`.
- **`modes[].scope`** takes the five words. A module lists one mode per scope it can work at, its
  default first; the person picks among them per container in the host. Absent, the old `global` and
  a word a later version adds read as `epic` (`readScope`), so no manifest is refused for it.
- **`modes[].scopeSays`**: what the module shows at that scope, in one line. Optional; a host before
  2.29.0 drops it.
- **`supportedScopes(manifest)`** (`SupportedScope`: `scope`, `says`, `mode`), **`defaultScope`**,
  **`supportsScope`**, **`activeScope(manifest, picked)`** (the pick when supported, else the
  default), **`scopeSaysOf`**, **`scopeNeedsEpic`** (`epic`, `part`) and **`toldScope(active,
  allEpics)`**: on "All epics" a container at `epic` or `part` is told `project`.
- **`context.scope`** carries the container's scope, any of the five; a host tells a module only a
  word it listed, `epic` or `project`. When the person picked `project` for one container, `epic`
  is still the open epic. A word this package does not know reads as absent.
- **`workingScope`** on the client's standing (`hostFields`), beside the two-word `scope`.
- **`modes.scope`** in `DECLARATION_SINCE` (`needsOf`, `fitOf`): a mode scope other than `epic` or
  `global`.

### Deprecated

- **`declares.scopes`**: list a mode with `scope: 'project'` instead. Still read: `project` there
  counts as a supported scope after the modes', and `scopesOf` and `showsProject` read either.
  Keep it beside the mode while a host before 2.29.0 should leave the module uncovered on "All epics".

## 2.28.0 — 2026-10-28

Going to a place in another project, and to one thing there. **Additive**; `PROTOCOL` is still 2. A
module that remembers where something came from — a test run asked for from another project's
conversation — can take the person there with one press: the host switches project as the person's
own switch does, then goes to the epic, kehikko and parts, and the module that runs the conversation
is asked to show it. Neither side names the other. docs/methods.md, docs/wire.md, docs/manifest.md.

### Added

- **`view.goto { project }`**: the project to stand in first, by its id (`context.projectId`) or,
  without one, its absolute folder (`projectKey`'s key); `gotoProject`, `gotoProjectIsId`. Goes with
  an `epic`: the schema refuses a project alone. A host switches as the person's own switch does,
  then goes to the place in it; a project it does not hold is `declined`, with a sentence that lists
  no project. Only on a person's press: a host never switches project for an agent.
- **`view.goto { show }`**: one thing to be shown on the kehikko the move ends on, `{ subject, id }`
  (`showAskSchema`; `SHOW_SUBJECTS`: `agent-session`, the id the module running the conversation keeps).
- **`context.show`** (`sharedShowSchema`: the ask, `by`, `at`): relayed after a `moved`, only to the
  containers on that kehikko whose manifests say they show the subject; `null` for everybody else and
  from an older host. `showIsNews(show, actedOn)` (the rule `addressIsNews` keeps).
- **`shows`** in a manifest (`showsSchema`, `showsOf`, `canShow`): the subjects a module can be asked
  to show. What a module says about itself, like `reacts`: not in `DECLARATION_SINCE`, and an older
  host still runs a module that says it (and relays nothing).
- **`declares.navigates`** (`navigatesSchema`, `NAVIGATES`: `project`, `show`; `navigatesOf`): what a
  module's `view.goto` carries that a host before 2.28.0 does not know. In `DECLARATION_SINCE`, so
  `fitOf` holds such a module to a 2.28.0 host: an older one strips `project` and would go to the epic
  of that name in the project it has open. A host answers `project` and `show` only for a module that
  says them.
- `LIMITS.NAVIGATES` (8), `SHOWS` (8), `SHOW_ID` (128).
## 2.27.0 — 2026-10-28

Run results for the work they are for. **Additive**; `PROTOCOL` is still 2, and a host needs nothing
new: the file is a module's own, read by modules. A module that runs things — tests before a push, a
fix's verification, a review round — says what came of each run and which change or issue it was
for, and any other module can show it on that work without knowing who ran it. docs/runs.md.

### Added

- **`runs.json`** in a publisher's own folder (`RUNS_FILE`, `RUNS_VERSION` = 1):
  `{ version, runs: RunResult[] }`.
- **`runResultSchema`** (`RunResult`): `id`, `label`, `kind` (`RUN_RESULT_KINDS`: `push`, `verify`,
  `review`, `other`; anything else reads as `other`), `refs` (tracker refs as the reading spells
  them), `epic` (a slug or null), `state` (`RUN_RESULT_STATES`: `queued`, `running`, `passed`, `failed`,
  `cancelled`), `queuedAt`, `startedAt`, `finishedAt` (ms since the epoch, null until then) and
  `exit` (null until ended, and for a signal or a cancel). `runEnded(state)`.
- **`runsIn(document)`**: a file's runs, junk costing only its entry, an id once, at most
  `LIMITS.RUNS`. **`latestRuns(runs, ref)`**: the newest run of each label on one ref, in label
  order — a newer run of a label replaces the older one's state, so a pass and then a failure reads
  failed.
- **`/serve`: `readRuns(projectPath)`** — every module folder's `runs.json`, each run with `from`
  (`PublishedRun`), no module named; never throws, never writes. **`writeRuns(projectPath, moduleId,
  runs)`** — one module's runs, whole, newest `LIMITS.RUNS` kept, atomic.
- `LIMITS.RUNS` (200), `RUN_ID` (64), `RUN_LABEL` (120), `RUN_REFS` (16), `RUNS_BYTES` (1 MiB).

## 2.26.0 — 2026-10-26

Work that is part of an issue. **Additive**; `PROTOCOL` is still 2. A change whose description says
"Part of #12" used to come back as `closes` it, so merging one of three changes made the issue read
as done. Now a change that delivers part of an issue is tied to it in fields of its own, and that
tie never makes the issue closed. docs/tracker.md, "Work that is part of an issue".

### Added

- **`contributes?: ref[]`** on `trackerRowSchema`, on a change: the issues it says it is part of
  without closing them ("Part of #12", "Implements #12", or the forge listing it as related but
  not closing). A ref in `links` is not repeated here.
- **`contributedBy?: ref[]`** on `trackerRowSchema`, on an issue: the reverse. Never sets
  `closedByMerge`, never a `closed-by` link.
- Both at most `LIMITS.TRACKER_LINKS`; absent from older hosts, stripped by older readers, and
  dropped, not fatal, when they do not parse. Separate fields, not new `LINK_RELATIONS` words:
  `relation` is an enum, and a word an older module's schema does not know would fail its whole
  `tracker.get` answer.
- **`TRACKER_FIELD_SINCE`** in `SINCE` (`trackerFields`, `TrackerField`, piece kind
  `trackerField`): each tracker row field added since 2.6.0 and the version that added it.
  `needsOf` and `fitOf` do not read it; no manifest names a row field.

## 2.25.0 — 2026-10-26

Every request the host receives names who sent it. **Additive**; `PROTOCOL` is still 2. A row of
traffic with `by: ''` used to be all a reader could say about curl, an agent session at the host's
MCP door, or a module's first calls before the process sampler had looked; now the host names it
and says how it knew. docs/traffic.md, "Who asked".

### Added

- **`caller`** on `trafficCallSchema` (`trafficCallerSchema`, `TrafficCaller`): `kind`
  (`TRAFFIC_CALLER_KINDS`: `host`, `module`, `session`, `program`, `remote`, `gone`), `name` (what a
  person reads: "Claude session on Wide · methods", "curl, from your terminal (zsh)"), `how`
  (`TRAFFIC_CALLER_HOW`: `route`, `origin`, `token`, `process`, `address`, `closed`), and optionally
  `process` and `parent` (executable names, never a path or an argument), `place` and `pid`. Set by
  the recorder on rows it received; a note cannot carry one. Optional: absent from older hosts,
  stripped by older readers, and dropped, not fatal, when it does not parse.
- **`LIMITS.TRAFFIC_CALLER`** (120): a caller's name and place, in characters.

## 2.24.0 — 2026-10-26

Each forge's budgets, separately, on `traffic.read`. **Additive**; `PROTOCOL` is still 2. A host
that reads GitHub as the person keeps a share of their account's limit for itself; a reader can now
show the account's real limits, that share, and the anonymous budget apart. docs/traffic.md.

### Added

- **`limits`** on `trafficReadResult` (`trafficLimitsSchema`, `TrafficLimits`): `github.account`
  and `gitlab.account` (`trafficAccountSchema`: `login`, `core`, `graphql`, `paused`, `why`, `until`,
  `at`), each limit an `trafficAllowanceSchema` (`limit`, `used`, `remaining`, `resets`, `share`,
  `floor`) with Kehikot's share as `trafficShareSchema` (`limit`, `used`); `github.anonymous`, the
  budget without an account (`trafficBudgetSchema`, as in `budgets`). Optional: absent from older
  hosts, stripped by older readers, and dropped, not fatal, when it does not parse. `budgets` is
  unchanged and still filled.

## 2.23.0 — 2026-10-26

Skills an agent module installs for its own agent. **Additive**; `PROTOCOL` is still 2. For an agent
with no per-conversation skills folder (Codex reads only user-wide and repository folders), the
module that runs its sessions puts the skills where that agent reads them, and the host tells it which
ones the person keeps in every conversation. docs/manifest.md, "Agent sessions"; docs/asking.md.

### Added

- **`declares.agentSessions.installsSkills`** (`agentSessions.installsSkills` in `DECLARATION_SINCE`),
  read by `installsSkills(manifest)`: the module installs skills itself, where its agent reads them.
  Its own declared skills are written for that agent, so a host never installs them into another
  agent's folder (Claude Code's `~/.claude/skills`). A host before 2.23.0 strips the key and would
  install them for Claude Code: `needsOf` says 2.23.0 for a manifest that sets it.
- **`everywhere`** on `placeDoorsSchema`, the host's answer to `POST /host/place`, for a module that
  installs skills: `everywhereSkillSchema` (`{ module, name, version, origin }`, `EverywhereSkill`),
  the skills the host keeps installed in the person's agent for every conversation as its settings
  say — its own and each module's that is not kehikko-bound, never another agent module's. At most
  `LIMITS.EVERYWHERE_SKILLS`. Absent from older hosts; dropped, not fatal, when it does not parse.

## 2.22.0 — 2026-10-26

Whether a module and a host fit, from the manifest every module already serves. **Additive**;
`PROTOCOL` is still 2. A module needs no code for it. A reader from before 2.22.0 strips the new
refusal fields and sees `unknown-method`, as before. docs/fit.md.

### Added

- **`SINCE`**: which version each piece arrived in. `METHOD_SINCE` (every method), `CAPABILITY_SINCE`
  (every capability: the version of its oldest method), `SERVER_METHOD_SINCE` (when a module's
  server could first ask each method in `SERVER_METHODS`), and `DECLARATION_SINCE` (`mcp.subjects`
  1.1.0, `mcp.as` 1.3.0, `declares.skills` 2.5.0, `declares.scopes` 2.9.0, `skills.needs` 2.12.0,
  `declares.settings` 2.15.0, `declares.provides`, `declares.agentSessions` and
  `skills.needs.object` 2.21.0). Also `SINCE_FLOOR` (`0.25.0`), `DECLARATION_NAMES`, and
  `sinceOf(kind, piece)`. `PIECE_SAID` and `pieceSaid` give each piece in a person's words.
  `REMOVED` and `removedIn` are empty until 3.0.
- **`needsOf(manifest, above?)`**: reads a parsed manifest or raw JSON and returns `version` (the
  newest any piece needs), `pieces` (newer than `above`, then the unknown ones), `unknown`, and
  `built` (`build.protocol`, a hint only).
- **`fitOf(manifest, { version?, protocol? })`**: returns `fits`,
  `host-too-old { since, missing }`, or `module-too-old { removed }`, plus `protocol` when the
  protocol number decided. An unknown piece counts only if the module was built with a newer
  package than the host, or does not say what it was built with.
- **`fitSaid(fit, name)`** returns `{ title, line, action }`: "Monitor needs a newer Kehikot", "It
  uses the call log, added in protocol 2.20.", "Update Kehikot"; or "<Module> needs an update" and
  "Update <Module>". **`FIT_SAYS`** holds the same words, and `FIT_SAYS.tooOld(since)` is "This
  needs Kehikot with protocol 2.21 or later."
- **`declined: 'host-too-old'` and `since`** may appear on a refusal (`DECLINED_REASONS`,
  `declinedFields`), on both `responseSchema` and `serverAskResult`. Out of shape, they are dropped.
- **`hostTooOld(value)`** reads `{ outcome: 'declined', reason: 'host-too-old', since }` off a
  `HostRefused`, a `Refusal`, an `AskedHost` or a relayed body. **`tooOldOf(method, refusal, kind?)`**
  is the rule the client and `askHost` share. Both are also exported from `/client` and `/serve`.
- `Refusal.declined?`, `Refusal.since?`; `AskedHost` failures also gain `declined?` and `since?`.
- `PROTOCOL_VERSION` (the `major.minor.patch` pattern), `versionParts`, `compareVersions`,
  `newerVersion`, `versionSaid`.

### Changed

- `connection.request` rejects with `host-too-old` (and `since` from `METHOD_SINCE`) when the host
  answers `unknown-method` for a method this package knows. The `reason` is still `unknown-method`.
- `askHost` says `host-too-old` when the host says `declined`, when it answers `unknown-method` for
  a server method this package knows, and when a host from before 2.22.0 refuses the question as
  malformed because its `SERVER_METHODS` lacks the method. Until now that last case read as "No
  Kehikot host answered".

## 2.21.1 — 2026-10-26

A module's server asks the host about a project far less often. **Additive**; `PROTOCOL` is still 2.

### Fixed

- `hostProject`, `hostHasProject`, `resolveDoorProject`: a `project: true` is kept for
  `LIMITS.HOST_PROJECT_KEEP_MS` (60 s) and given again without asking, while the very folder the host
  vouched for (device and inode) is still at the path. A page polling its server every 4 s with two
  polls made its server ask `GET /host/is-project` thirty times a minute; now about once. A move is
  still followed at once (the folder left the path, so the host is asked and says `movedTo`); an
  answer naming the same id elsewhere drops what was kept; a "no", a folder not on disk and no answer
  are never kept; asks that arrive together share one. docs/serving.md, "A yes kept".

### Added

- `forgetHostProjects()`; `HostHasProjectOptions.keepMs` (0 asks every time) and `now`;
  `LIMITS.HOST_PROJECT_KEEP_MS`.

## 2.21.0 — 2026-10-26

Steps any module can provide, skill needs by what a module provides, and a module's server asking
for the epic. **Additive**; `PROTOCOL` is still 2. Nothing existing changes shape on the wire: an old
module keeps working against a 2.21.0 host, and a 2.21.0 module against an older host, with one
exception said below (`needs` objects).

### Added

- **An epic's plan as a holding** (`plan.ts`, docs/plans.md): `planSchema` — `goal?`, `measure?`,
  `phases: { id, title }[]`, `steps: { id, title, body, refs, issue?, related, part?, under?, after,
  phase?, gates: { id, title, kind: 'decision' | 'access' | 'work' | 'ref', ref?, epic?, owner?,
  waitsOn, done }[] }[]` — published by any module in `.kehikot/<module>/steps.json`
  (`PLAN_FILE`, `PLAN_VERSION`, `{ version, module, epics }`). `PLAN_ID`, `PLAN_GATE_KINDS`,
  `planPhaseSchema`, `planGateSchema`, `planStepSchema`, `planIn` and `plansIn` (lenient readers),
  `phaseOf` (a step's phase, inherited from above), `LIMITS.PLAN_*`.
- `/serve`: `writePlan(projectPath, moduleId, epic, plan | null)` (atomic, inside the project, refuses
  a plan that does not fit and reports dropped references) and `readPlans` / `readPlansFor` (every
  module's `steps.json`, by folder).
- **`steps.list` answers the union** of every provider: `stepsListResult` (`steps` and `phases`, each
  with the `module` that provides it, and `providers: { module, goal?, measure?, fallback? }[]`) in
  `methodResults`; `providedStepSchema`, `providedPhaseSchema`, `stepsProviderSchema`, and
  `plansUnion`, the one union two hosts make alike. An epic whose steps are elsewhere is still
  answered `{ stepsFrom }` with no `steps`.
- `CONTENT_STEPS` (`'steps'`): the content source a host announces beside a steps provider's own id,
  so a reader of `steps.list` follows "any steps provider" without naming one.
- **`declares.provides`** (`PROVIDES`: `steps`, `documents`, `refs`; free words, at most
  `LIMITS.PROVIDES`), `providesOf`; **`declares.agentSessions: { loadsSkills }`**, `loadsSkills`:
  a module that runs agent sessions and loads kehikko-bound skills into them. Both dropped, not
  fatal, when they do not parse.
- **Skill needs by what a module provides**: a need is a module id or one of `{ provides }`,
  `{ subject }` (`mcp.subjects` kind), `{ reacts }` or `{ uses }` (`NEED_KINDS`, `SkillNeed`,
  `CapabilityNeed`, `skillNeedSchema`, `needParts`, `needKey`). `missingNeeds(skill, present)` takes
  the manifests on the kehikko (or ids, as before) and returns the needs nothing meets;
  `meetsNeed`, `needSaid` (a need in a person's words), `neededIds`.
- **A module's server asks for the epic**: `SERVER_METHODS` (and `SERVER_PROJECT_METHODS`) gain
  `epics.list`, `epic.get`, `steps.list`, `parts.get` and `dispositions.get`, each held to the same
  capability as on the page. New methods `parts.get { epic }` → `partsGetResult` (`context.parts`'
  shape, `picked` false) under the new capability `parts:read`, and `dispositions.get {}` →
  `dispositionsGetResult` under `dispositions:read`. `askHost`'s `ServerAnswers` types them.
- `planOfJourney(record)`: a Journeys record as a plan — what a host reads the Journeys fallback
  with, and what Journeys can publish with. Deprecated with `journey.ts`.

### Changed

- `skillNeedsSchema` accepts the object forms beside ids; `ModuleSkill['needs']` is `SkillNeed[]`, and
  `missingNeeds` returns `SkillNeed[]`. Code that treated a need as a string narrows it with
  `typeof need === 'string'` or `neededIds`. **A host before 2.21.0 refuses a manifest whose
  `needs` holds an object**: a module moving to the object forms gives its official-list entry
  `protocol: "2.21.0"`.
- The words: "Claude Code skills" are "agent skills" wherever the protocol describes them;
  `CAPABILITIES['steps:read']` says what the union carries.

### Deprecated

- `journey.ts` (`JOURNEYS_MODULE`, `JOURNEYS_FILE`, `journeyRecordSchema` and the rest),
  `readJourney` and `readJourneys`, as where an epic's STEPS are. A 2.21.0 host reads Journeys' file
  only as the fallback provider while Journeys has no `steps.json`. Removed in 3.0.

## 2.20.0 — 2026-10-24

Traffic: the record of the calls Kehikot and its modules make and receive on this computer, with
their reasons. **Additive**; `PROTOCOL` is still 2. A host that does not know the methods answers
`unknown-method` to a page and refuses a server's question; a module that does not note its calls
is unchanged.

### Added

- Capabilities `traffic:read` (read the record) and `traffic:report` (note this module's own calls);
  methods `traffic.read` (`since`, `limit`, `sample`) and `traffic.note` (`calls`, at most
  `LIMITS.TRAFFIC_NOTE`), with result schemas `trafficReadResult` and `trafficNoteResult`
  (`TRAFFIC_NOTE_OUTCOMES`).
- `traffic.ts`: `trafficNoteSchema`, `trafficCallSchema` (`seq`, `by`, `via`, `side`, `reported`),
  `trafficBudgetSchema`, `trafficConnectionSchema`, `trafficProcessesSchema`; `TRAFFIC_SIDES`,
  `TRAFFIC_VIA`, `TRAFFIC_REPORTERS`, `TRAFFIC_CACHE`, `TRAFFIC_HOST_BY`.
- The sanitizer both sides use: `trafficTarget` (an address to `host` and `path`: no user, password,
  query value or fragment), `trafficPath`, `looksSecret`, `TRAFFIC_REDACTED`; `trafficCommand` (which
  `git`/`gh`/`glab` runs went over the network, and what of their arguments may be recorded).
- `/serve`: `trafficNotes({ module })` — `fetch(reason, …)` noted, `note`, `command`, sent in batches
  through `askHost('traffic.note')`; `TRAFFIC_FLUSH_MS`, `TRAFFIC_PENDING`; `trafficTarget`,
  `trafficPath` and `trafficCommand` re-exported.
- `SERVER_METHODS` gains `traffic.read` and `traffic.note`; `serverAskSchema.project` is optional for
  a question about this computer (`SERVER_PROJECT_METHODS`, `needsProject`), and so is
  `AskHostOptions.project`.
- `LUCIDE_MODULE_ICONS`: `activity`.
- `LIMITS.TRAFFIC_KEPT`, `TRAFFIC_NOTE`, `TRAFFIC_REASON`, `TRAFFIC_KIND`, `TRAFFIC_HOST`,
  `TRAFFIC_PATH`, `TRAFFIC_BY`, `TRAFFIC_CONNECTIONS`.
- docs/traffic.md.

## 2.19.0 — 2026-10-24

A module's server reads the tracker; an epic's parts in one `tracker.get`; an issue's linked
branches. **Additive**; `PROTOCOL` is still 2. A host that does not know them refuses a server's
question, strips `parts` and sends no `branches`.

### Added

- `askHost(method, params, { module, project, env?, timeoutMs?, fetch? })` in `/serve`: a module's
  server asks the host one of `SERVER_METHODS` (`tracker.get`, `tracker.columns`) and gets what its
  page would get, parsed with the method's result schema (`AskedHost`, `ServerAnswers`). Never throws;
  `NO_HOST_TO_ASK` when no host answered. `hostAskUrls`.
- The route: `SERVER_ASK_PATH` (`/host/server-ask`), `serverAskSchema` (`module`, `pass`, `project`,
  `method`, `params`), `serverAskResult` (data, or `reason`, `error` and `refused?` from
  `SERVER_ASK_REFUSALS`: `module`, `pass`, `grant`, `project`).
- The pass: `SERVER_PASS`, `SERVER_PASS_PATH` (`/api/kehikot/server-pass`), `serverPassResult`;
  `mintServerPass`, `spendServerPass`, `serverPassReply` in `/serve`. `doorsFetch` and
  `doorsHandler` answer `SERVER_PASS_PATH` for every module, before `answer` and whatever `ours`
  says, to a program on this machine only.
- `tracker.get`: `parts?: boolean`, with `epic` only — the refs the epic's parts hold as well.
- `trackerRowSchema.branches?` (`trackerBranchSchema`, `TrackerBranch`: `name`, `url?`), at most
  `LIMITS.TRACKER_BRANCHES`.
- `LIMITS.TRACKER_BRANCHES`, `SERVER_PASS_MS`, `SERVER_ASK_MS`.
- docs/server-ask.md.

## 2.18.1 — 2026-10-23

`run` waits for an asynchronous `onStop`. **Additive**; `PROTOCOL` is still 2.

### Fixed

- `run`: on SIGINT or SIGTERM, a promise `onStop` returns is awaited, for at most `stopTimeoutMs`
  (default `STOP_TIMEOUT_MS`, 2500, inside the host's 3 s quit grace), before the process exits 0. Until now the `process.exit` right
  behind it cut it off, so a module whose stop is asynchronous (a browser told to close, which is
  when it writes its cookies) was killed half-way. The server stops answering as soon as stopping
  begins. On a plain exit `onStop` is begun and not waited for, as before.

### Added

- `RunOptions.stopTimeoutMs`, `STOP_TIMEOUT_MS`; `onStop` may return `Promise<void>`;
  `Running.stop()` returns the promise of the stop.

## 2.18.0 — 2026-10-23

A door of a module's own on both servers, and a built page on an opaque origin. **Additive**;
`PROTOCOL` is still 2.

### Added

- `run({ before })`: a function from a `Request` and what the doors work out about it (`BeforeInfo`:
  `asker`, `url`, `ticket`) to a `Response`, or `undefined` to go on. Asked before the doors, the
  page and `dist/`; not for a socket handshake. A throw is a 500.
- `/serve`: `beforeHandler(before)`, the same function as node middleware for Vite's
  `configureServer` (the body is read only if the function reads it, so a request handed on reaches
  the doors whole), and `beforeDoors(before, { name?, setup? })`, the Vite plugin around it.
  `beforeInfo`, `requestOf`; types `Before`, `BeforeInfo`, `BeforePlugin`, `BeforeServerLike`. Also
  re-exported from `/run`.
- `run({ cors })`: for a `storage: false` module, whose page is on an opaque origin and loads its
  module scripts with `Origin: null`. `true` answers `null` and the frame origins
  (`KEHIKOT_ORIGINS`, `ancestors`); `{ origins }` adds more. The files of `dist/` and a preflight for
  one only, echoing the origin, with `Vary: Origin`; the page and the doors keep their gate.
  `corsOrigin`.
- `run`: the `Host` fence. A request whose `Host` is not a loopback name (`127.0.0.1`, `[::1]`,
  `localhost`, `*.localhost`) is a 403 before anything else, as Vite's `server.allowedHosts` refuses
  it in development; `hosts` adds names. `hostFence`, `NOT_HERE`.
- docs/ready-built.md: `before` and `cors`; docs/building-a-module.md: ready-built.

## 2.17.0 — 2026-10-23

A module served ready-built. **Additive**; `PROTOCOL` is still 2. A module that does not use the new
subpaths runs exactly as before.

### Added

- `kehikot-module-protocol/run` (Bun): `run(options)` serves a module's built `dist/` and the same
  doors the dev server mounts (`doorsFetch`), on the port `serves()` would take (`PORT`, else
  `prefer`, then `claim`), on `127.0.0.1` only, and registers the port it bound. `/assets/*`
  immutable, other files `no-cache`, no directory listing, no dot files, nothing outside `dist/`;
  `spa` for a page that routes by its address. `sockets` (`RunSockets`, `RunSocket`): WebSocket
  doors on Bun's own WebSocket, behind `socketFence` (an `Origin` and a `Host` naming this server's
  loopback address). `onStop`, `idleTimeout` (default 0). `fileIn`.
- `kehikot-module-protocol/build`: `buildModule({ dir, page?, outDir?, vite? })` writes the page for
  the build when the module has no `index.html`, runs the module's own `vite build`, and stamps
  `dist/.kehikot-built` with the commit — only after a build that succeeded, from a checkout whose
  tracked files match `HEAD`. `ModuleBuilt`, `ViteLike`.
- Both: `STAMP_FILE`, `readStamp`, `readiness` (`Readiness`); `/build` also `writeStamp`,
  `clearStamp`, `cleanTree`. `run` answers the page and `dist/` with a 503 saying why when the
  stamp is not the commit the process started at: a stale build is never served.
- `/serve`: `claimOrLeave` and `registerBound`, the port and registration steps `serves()` takes,
  now shared with `run`. `serves()` behaves as before.
- docs/ready-built.md.

## 2.16.0 — 2026-10-23

A web address handed to the canvas (issue #51). A module that draws a link which is not a tracker
ref — a design document, a preview, a dashboard, a pipeline log — asks the host to have it shown,
and whichever module shows pages (the Browser) opens it. **Additive**; `PROTOCOL` is still 2. A host
that does not know it does not answer `address.open` and sends `address: null`.

### Added

- Method `address.open({ url, title?, intent?: 'show' })` under the new capability `address:open`,
  answered with `addressOpenResult` (`{ outcome: 'shown' | 'offered' | 'declined', why }`,
  `ADDRESS_OPEN_OUTCOMES`). `shown`: a module that shows pages has it; `offered`: none does, and the
  host asked the person instead; `declined`: the host will not.
- `webAddress`, `addressRefusal`, `isWebAddress`, `LOOPBACK_HOSTS`: an address is absolute `https:`,
  or `http:` to `localhost`, `127.0.0.1` or `[::1]`; never another scheme; no user name or password;
  no whitespace or control character; at most `LIMITS.URL`. Refused, never repaired.
- `contextSchema.address`: `sharedAddressSchema | null`, default `null` — `url`, `title?`,
  `intent` (`ADDRESS_INTENTS`; an unknown word reads `show`), and the host's `by?`, `agent?` and
  `at?` (new on every hand-over).
- `REACTS_TO.address`: a module that shows pages. The one reaction a host reads, to answer
  `shown` or `offered`.
- `addressIsNews(address, actedOn)`, `addressLabel(address)`.
- Client: `HostFields.address` (held steady while it says the same thing) and
  `openAddress(url, { title?, intent? })` on the store and `useHost`, resolving with the host's
  answer, or `null` when nothing frames the page or the host does not answer `address.open`.

## 2.15.0 — 2026-10-23

A module's settings, seen and changed from the host. **Additive**; `PROTOCOL` is still 2. A manifest
without `declares.settings` parses as before, and a host that does not know it asks nothing.

### Added

- `declares.settings` (`settingsDeclarationSchema`, `settingFieldSchema`, `SettingField`): at most
  `LIMITS.SETTINGS` fields `{ key, label, description, type, choices?, default, scope, personOnly }`.
  `SETTING_TYPES` (`boolean`, `string`, `number`, `choice`, `list`), `SETTING_SCOPES` (`project`,
  `machine`), `SETTING_KEY`. A list that does not parse is dropped, not fatal.
- Door methods, what a host asks a module: `DOOR_CAPABILITIES` (`settings`), `DOOR_METHODS`
  (`settings.get`, `settings.set`), `doorMethodParams`, `doorMethodResults`, `settingsGetResult`
  (`values`, `file?`, `problem?`), `settingsSetResult` (`outcome: 'saved' | 'refused'`, `why`,
  `values?`), `SETTINGS_PATH` (`/api/kehikot/settings`), `offersDoorCapability`.
- The person's pass: `SETTINGS_PASS_PATH` (`/host/settings-pass`), `SETTINGS_PASS`,
  `settingsPassResult`, `settingsPassAboutSchema`, `SETTINGS_ASKERS`.
- The one rule: `settingValueIssue`, `settingsSetRefusal`, `settingsValues`, `SETTINGS_SAYS`.
- `/serve`: `settingsDoor` (the door over a module's own store), `hostVouches`, `hostVouchUrls`.
- `LIMITS.SETTINGS`, `SETTING_KEY`, `SETTING_LABEL`, `SETTING_DESCRIPTION`, `SETTING_CHOICES`,
  `SETTING_CHOICE`, `SETTING_TEXT`, `SETTING_LIST`, `SETTINGS_PASS_MS`.
- docs/settings.md.

## 2.14.1 — 2026-10-22

A fix to the module icons. `PROTOCOL` is still 2.

### Fixed

- `LUCIDE_MODULE_ICONS` named `message-square-check`, which is not a Lucide icon (lucide-react 0.544
  has none by that name), so no host could draw `lucide:message-square-check`. It is
  `message-square-code` now. No released module declared the old key; a host draws it, like any
  string that is not a key, as its own neutral icon.

## 2.14.0 — 2026-10-22

A module's icon. A module names the icon it is known by, and a host draws it beside the module's
name wherever it lists the module. **Additive**; `PROTOCOL` is still 2. A manifest without it
parses as before, and so does one whose `icon` is anything else.

### Added

- `MODULE_ICONS` / `ModuleIcon`: the keys a manifest's `icon` may name — `lucide:<name>` for each of
  `LUCIDE_MODULE_ICONS` (Lucide's own names) and `brand:<slug>` for each of `BRAND_MODULE_ICONS`
  (`claude`, `git`, `github`, `gitlab`, `googlechrome`, `latex`, `markdown`; Simple Icons slugs), the
  mark of a third-party tool the module fronts. `MODULE_ICON_SETS`, `ModuleIconSet`.
- `isModuleIcon(value)` and `moduleIconParts(icon)`.
- docs/manifest.md: "A module's icon", with the trademark note: a brand mark identifies the
  integrated tool only.

### Changed

- The manifest's `icon` is a key, never a path or URL. The schema still takes any string up to
  `LIMITS.URL`, so no manifest is refused; a host draws a string that is not a key — including the
  image URL the field was read as before — as its own neutral icon.

## 2.13.0 — 2026-10-22

A place in a change's code, shared on a kehikko. Review points at the line a comment is about,
Source opens the file there and Diff scrolls to the hunk; "Comment on this line" in Source or Diff
points back with `intent: 'comment'`. **Additive**; `PROTOCOL` is still 2. A host or module that
does not know it sends and reads `location: null`.

### Added

- `codeLocationSchema` / `CodeLocation`: `{ change: ref, path: string, line: number, endLine?: number,
  side: 'new' | 'old', commit?: string }`. `path` is repository-relative (`repoPath`: forward
  slashes, no leading slash, no `.`, `..` or empty segment, no backslash, at most `LIMITS.PATH`);
  `line` and `endLine` count from 1 on `side`, `endLine >= line`, at most `LIMITS.CODE_LINE`
  (10 000 000); `commit` is 7–64 lowercase hex (`COMMIT_SHA`). `CODE_SIDES`, `CodeSide`.
- `contextSchema.location`: `sharedLocationSchema | null`, default `null` — the place plus
  `intent: 'show' | 'comment'` (`LOCATION_INTENTS`; an unknown word reads `show`) and the host's own
  `by?` (module id) and `at?` (ISO time, new on every call).
- Method `location.set({ location: CodeLocation | null, intent?: 'show' | 'comment' })` under the new
  capability `location:set`, answered with `locationSetResult`
  (`{ outcome: 'taken' | 'not-selected' | 'declined', why }`, `LOCATION_SET_OUTCOMES`). A host keeps
  one location per kehikko, takes one only while its change is in `context.selection`, and clears
  it when the selection stops including it.
- `REACTS_TO.location`.
- `locationStands(location, selection)`, `samePlace(a, b)`, `locationLabel(location)`.
- Client: `HostFields.location` (held steady while it says the same thing) and
  `locate(location, intent?)` on the store and `useHost`, resolving with the host's answer or `null`.

## 2.12.0 — 2026-10-22

Kehikko-bound skills. A skill a module offers may name the other modules it needs on the same
kehikko. **Additive**; `PROTOCOL` is still 2. A skill without it parses as before.

### Added

- `moduleSkillSchema.needs?: string[]` (`skillNeedsSchema`): module ids that must be on the same
  kehikko for the skill to make sense, each once, at most `LIMITS.SKILL_NEEDS` = 8; the declaring
  module is implied. A skill with any is kehikko-bound: never installed user-wide, loaded only
  into a conversation whose kehikko has every one.
- `isKehikkoBound(skill)` and `missingNeeds(skill, present)`.

## 2.11.0 — 2026-10-22

Work item types. A GitLab row says when an issue is a task, an incident or another work item
type. **Additive**; `PROTOCOL` is still 2. A row without it parses as before.

### Added

- `trackerRowSchema.workItem?: WorkItemType` (`WORK_ITEM_TYPES`: `task`, `incident`,
  `test_case`, `requirement`, `objective`, `key_result`, `epic`, `ticket`): GitLab's
  `Issue.type` (`IssueType`) lower-cased, `ISSUE` left out. `kind` stays `issue`. Absent on a
  plain issue, a change, every GitHub row, a namespace's own configured type, and where the host
  could not read the type (an older GitLab).

## 2.10.0 — 2026-10-21

Faces. A tracker row says who the people it names by login are: their display name and their
picture. **Additive**; `PROTOCOL` is still 2. A row without them parses as before.

### Added

- `trackerRowSchema.people?: Record<login, { name?, avatarUrl? }>` (`trackerPersonSchema`,
  `TrackerPerson`): one map per row, keyed by the logins in `reviewers`, `assigneeLogins`,
  `authorLogin` and `lastActivity`, rather than a field beside each. An entry says at least one
  of the two. At most `LIMITS.ROW_PEOPLE` (64) entries.
- `avatarUrlSchema` and `isHttpsUrl`: an avatar is an absolute `https:` URL of at most
  `LIMITS.URL`; `http:`, `data:`, `javascript:`, protocol-relative and relative URLs are refused.
  A host makes a tracker's relative avatar path absolute against the tracker's host before it
  sends it. Which hosts a module loads pictures from is the module's own policy.

## 2.9.0 — 2026-10-21

All epics. A context can be about the whole project rather than one epic, and a module says whether
it can show one. **Additive**; `PROTOCOL` is still 2. A context or a manifest without them parses
as before.

### Added

- `contextSchema.scope?: 'epic' | 'project'` (`CONTEXT_SCOPES`, `ContextScope`). Absent means
  `epic` (a host older than 2.9.0). With `project` — the person chose "All epics" — `epic` is null
  and `parts` is empty, which is not "no epic open". `scopeOf(context)` reads it with that default.
- `manifestSchema.declares.scopes?: ('epic' | 'project')[]`: which scopes a module can show; absent
  means `['epic']`. `scopesOf(manifest)` and `showsProject(manifest)`. A host covers a module that
  does not list `project` with a sentence while "All epics" is chosen, and still sends it the context.
- `HostFields.scope` in the client (`hostFields`, `hostStore`, `useHost`): `epic` when the host
  does not say.

## 2.8.0 — 2026-10-21

Stacks and last activity. A change's row names the branch it targets and the branch it comes from,
and where it sits in a stack of open changes; any row says what the latest activity on it was, by
whom, and whether that was the person. **Additive**; `PROTOCOL` is still 2. A row without them
parses as before.

### Added

- `trackerRowSchema.baseBranch?` and `headBranch?` (a change's target and source branches;
  `headBranch` absent for a change from a fork). `LIMITS.BRANCH` (255).
- `trackerRowSchema.stack?: { below?: ref, above: ref[] }` (`trackerStackSchema`, `TrackerStack`):
  the open change whose head branch is this one's base, and the open changes based on this one's
  head. At least one is named. Worked out by the host across its reading.
- `trackerRowSchema.lastActivity?: { login, at, kind, mine? }` (`trackerActivitySchema`,
  `TrackerActivity`), `kind` in `LAST_ACTIVITY_KINDS`: `comment`, `review`, `commit`, `state`.
  `mine` is the host's word on whether it was the person; absent when it does not know.

## 2.7.0 — 2026-10-21

People and roles. A tracker row names a change's reviewers, author and assignees by login, says the
person's own roles on it, and carries its discussion counts and last push. **Additive**; `PROTOCOL` is
still 2. A row without them parses as before.

### Added

- `trackerRowSchema.reviewers?: { login, name?, state }[]` (`trackerReviewerSchema`, `TrackerReviewer`),
  `state` in `REVIEWER_STATES`: `requested`, `approved`, `changes`, `commented`.
- `trackerRowSchema.authorLogin?: string | null` and `assigneeLogins?: string[]`.
- `trackerRowSchema.myRoles?` from `MY_ROLES`: `reviewer-asked`, `reviewer-done`, `author`, `assignee`
  (`MyRole`). Filled by the host; each role at most once.
- `trackerRowSchema.discussions?: { resolved, unresolved }` (`trackerDiscussionsSchema`,
  `TrackerDiscussions`) and `lastPushAt?` (ISO 8601).
- `LIMITS.REVIEWERS` (32).

## 2.6.0 — 2026-10-21

Board columns. A tracker row says where its item stands on the project's own kanban board — a GitHub
Project (v2) and its Status, or a GitLab issue board and its lists — and `tracker.columns` lists the
boards. **Additive**; `PROTOCOL` is still 2. A row without a column parses as before.

### Added

- `trackerRowSchema.column?: { name, board, boardUrl? }` (`trackerColumnSchema`, `TrackerColumn`):
  `board` is the board's title, `name` the column. `columns?` lists every board when the item is on
  more than one, `column` first. Absent when the item is on no board or the host could not read boards.
- `tracker.columns` (params `{}`), filed under `trackers:read`, answered with `trackerColumnsResult`:
  `{ boards: Array<{ board, boardUrl?, columns: string[] }> }` (`trackerBoardSchema`, `TrackerBoard`,
  `TrackerColumns`).
- `LIMITS.TRACKER_BOARDS` (16) and `LIMITS.TRACKER_COLUMNS` (64).

## 2.5.0 — 2026-10-20

Skills a module offers. A module can list Claude Code skills in its manifest and serve each one's
SKILL.md; a host shows the text and the person installs it. **Additive**; `PROTOCOL` is still 2. A
manifest without `declares.skills` parses as before.

### Added

- `declares.skills?: Array<{ name, summary, version }>` (`moduleSkillSchema`, `moduleSkillsSchema`,
  `ModuleSkill`): at most `LIMITS.SKILLS` (16), names unique.
- `SKILL_NAME` (kebab-case), `skillNameSchema`, `isSkillName`; `LIMITS.SKILL_NAME` (40),
  `LIMITS.SKILL_VERSION` (64), `LIMITS.SKILL_TEXT` (65 536 bytes).
- `SKILLS_PATH` (`/kehikot/skills/`) and `skillPath(name)` → `/kehikot/skills/<name>.md`.
- `skillTextIssue(text, name)` and `skillTextBytes(text)`: a pure reading of a served SKILL.md.

### Changed

- `dist/` rebuilt: the v2.4.0 commit carried a `dist/` built before its own `door.ts` and
  `serve/host.ts` changes, so the place exports were missing from the built package.
- docs/manifest.md: "Skills a module offers (2.5.0)".

## 2.4.0 — 2026-10-20

A conversation's place. A conversation started from a place in Kehikot (project, epic, picked parts,
kehikko) carries a token on the URL of every Kehikot door it is given, and a door answers from the record
the token names instead of whatever the person switched the screen to since. **Additive**; `PROTOCOL` is
still 2. A door that ignores the token answers as before.

### Added

- `PLACE_PARAM` (`'kehikot-place'`), the query parameter a token travels in; `PLACE_TOKEN`, its spelling.
- `doorPlaceSchema` / `DoorPlace` (`token`, `conversation?`, `projectId`, `project`, `projectName?`,
  `epic`, `parts`, `kehikko`, `looking?`), `lookingSchema`, and `placeResult` (with `why?`) — the host's
  answer at `GET /host/place`.
- `placeIssueSchema` and `placeDoorsSchema`: a module that starts conversations issues a token at
  `POST /host/place` and gets every Kehikot door (name, url with the token on it) back.
- `RECORDED_PLACE_PATH` (`/api/kehikot/place`) and `recordedPlaceResult`: where the host asks the issuing
  module what its record says about a token now.
- `placeDefaults(args, place)` → `{ project, epic, parts, from }`: arguments, then the record, then nothing.
- `DOOR_PLACE_SAYS`: `belongs(place)`, `looking(place)`, `used(from, place)`, `unplaced`, `fellBack`.
- `/serve`: `PLACE_PATH`, `placeTokenOf(query | url | request)`, `hostPlaceUrls`, `hostPlace(token)`,
  `resolveDoorPlace(input)`. All fail closed to null.

### Changed

- docs/asking.md: a section on a conversation's place, with what Claude Code does and does not tell a door.

## 2.3.0 — 2026-10-19

A project that moved is found from the path it had. A project is its id; after a person renames or
moves its folder the host relinks it, but an agent still holds the old path, and a module door that
checked only the disk (or asked the host for a yes or no) said "not a project" with nothing to go on.
**Additive**; `PROTOCOL` is still 2. A 2.2 host's answer still reads, and a 2.2 module ignores the new
fields.

### Added

- `isProjectResult` takes optional `id`, `movedTo`, `missing` and `why`. A malformed optional field
  is dropped, not fatal.
- `hostProject(folder, options?)` (`/serve`) → `{ project: true, path, id? } | { project: false,
  movedTo?, id?, missing?, why? }`; `NO_HOST_ANSWERED` is the `why` when nobody answered.
- `resolveDoorProject(args | folder, options?)` (`/serve`) → `{ ok: true, path, id?, movedFrom? } |
  { ok: false, reason: 'unnamed' | 'not-project' | 'moved', why, movedTo? }`. It follows `movedTo`
  once, and only to `project: true` with the same id.
- `DOOR_PROJECT_SAYS` (front door, and re-exported from `/serve`): `moved(to)` "That folder was moved
  to <to>; use that path.", `notProject(path)` "<path> is not a project open in Kehikot.",
  `unnamed`, and `followed(from, to)`, the line a door adds after following a move.
- Types `HostProject`, `DoorProject`, `HostHasProjectOptions` exported from `/serve`.

### Changed

- `hostHasProject` is a wrapper over `hostProject`: still a boolean, `false` for a former path.
- docs/asking.md (a section on a project that moved: work on the returned path, say the move, key
  server state by the id, page state by `projectKey`), docs/serving.md, docs/project-data.md.

## 2.2.0 — 2026-10-19

The host's own folder in a project is `.kehikot/host/`, not `.kehikot/kehikko/`. A kehikko is one
canvas, and a folder named after one canvas holding the data of every canvas in the project read as
a mistake. **Additive**; `PROTOCOL` is still 2. A host built against 2.1.0 or older keeps writing
`.kehikot/kehikko/` and runs unchanged.

### Added

- `HOST_FOLDER` (`'host'`) and `LEGACY_HOST_FOLDER` (`'kehikko'`, the pre-2.2 name: read as a
  fallback, never written).
- `hostDir(projectPath, { legacy? })` → `<projectPath>/.kehikot/host` (or `.kehikot/kehikko` with
  `legacy`), `null` with no project.
- `hostFile(projectPath, ...segments)` and `legacyHostFile(...)`: a path under either folder. Each
  segment is checked (no slash, not `.` or `..`, at most 128 of `[A-Za-z0-9._-]`); a bad one throws.

### Changed

- `moduleFolder` refuses an id that would derive `host` (`kehikot.host`, `host`), as it refuses
  `project.json`. It still derives `kehikko`, for older hosts.
- docs/project-data.md (a section on the host's folder) and docs/naming.md.

### For a module

A module that reads one of the host's files directly reads `hostFile(p, ...)` first and falls back
to `legacyHostFile(p, ...)` when that is not there.

## 2.1.0 — 2026-10-19

A stable project identity. Projects were known by their absolute path, so renaming a project's
folder made it a stranger to the host and orphaned every module's machine-level state for it. A
project now has a permanent id, kept in `<project>/.kehikot/project.json` and written only by the
host. **Additive and optional**; `PROTOCOL` is still 2. An older host sends no id, and a module
falls back to the path.

### Added

- `PROJECT_ID`: 8–64 lowercase letters, digits and dashes, neither end a dash — a safe file name as
  it stands. A host mints a lowercase random UUID.
- `PROJECT_FILE` (`'project.json'`), `projectFile(projectPath)` → `<projectPath>/.kehikot/project.json`
  or `null`, `projectFileSchema` (`{ id: PROJECT_ID, createdAt: string | null = null }`),
  `readProjectFile` (never throws), `ProjectFile`.
- `projectKey(context)` → `{ by: 'id', key } | { by: 'path', key } | null`: what a module keys
  MACHINE-level state by. Project-level state needs no key.
- `contextSchema.projectId`: `PROJECT_ID | null`, default `null`; `HostFields.projectId` in
  `/client` (`useHost`, the host store).
- `pickedProject.id` (`projects.pick`): optional `PROJECT_ID`.
- `ActivityItem.projectId`: optional `PROJECT_ID`, only beside `project` (refused without it). A host
  that knows the id files the item by it ahead of the path; the client helper judges "the open
  project" by id where both sides have one.
- `PROJECT_FILE_IGNORE`, `ignoresProjectFile`, `withProjectFileIgnored`: `project.json` is gitignored
  always, even where `.kehikot/` is shared, since a clone, copy or worktree carrying it would be the
  same project twice.

### Changed

- The storage rule has one exception: `.kehikot/project.json`, at the top of the folder, written only
  by the host. Every other file a project keeps is a module's, under `.kehikot/<module>/`.
- `KEHIKOT_IGNORE` ends with `PROJECT_FILE_IGNORE` after a blank line. `withKehikotIgnored` appends
  only the missing block, and adds `PROJECT_FILE_IGNORE` under a commented-out `#.kehikot/`;
  `withoutKehikotIgnored` keeps or adds the id's rule whenever it removed the folder's (so the round
  trip gives back the starting file plus that rule). A `.gitignore` that already has `.kehikot/` is
  left as it is by `withKehikotIgnored`.
- `moduleFolder` refuses an id whose folder would be `project.json`.
- `readHoldings` (`/serve`) skips `.kehikot/project.json` when it sweeps the module folders.

## 2.0.0 — 2026-10-19

The breaking release that drops the names from before the app was called Kehikot, and stops
`serves()` taking over another folder's registration. `PROTOCOL` is still 2: no wire message
changed.

### Breaking

- Removed `canonicalModuleId` and `ID_PREFIX_BEFORE_RENAME`: ids are always `kehikot.<name>`.
- `moduleFolder` no longer strips a pre-rename id prefix.
- Removed `registrationBeforeRename`; `registerAt`, `claim` and `neighbourPorts` no longer read
  registration files under pre-rename names.
- `serves()` no longer takes over a registration that names another existing folder: a worktree or
  clone answers, but is not registered. `bun run register` is the deliberate way to point the
  registration there.

### Added

- `takesOver(id, dir, where?)` (`/serve`): `{ ok: true }`, or `{ ok: false, held }` when `id` is
  registered to another folder that still exists.

## 1.8.0 — 2026-10-19

Activity across projects: a module whose things span projects (an agent session keeps running after
the person switches project) can report them all from the page framed now, each filed under its own
project. **Additive and optional**; `PROTOCOL` is still 2.

### Added

- `ActivityItem.project`: the absolute folder of the project an item belongs to, at most
  `LIMITS.ACTIVITY_PROJECT` = 1024. Absent: the project open now.
- `activitySetResult.projects`: `true` from a host that files each item under its `project` and holds
  a tagged list as the module's complete list across projects.
- The client helper sends a module's tagged list as it is only once the host has answered
  `projects: true`. Until then — and always to a 1.7.0 host, which strips the field — it sends the
  open project's items, untagged, and sends that project's share again when another one is opened. A
  module that tags nothing is sent exactly what it said (`test/v1-8.test.ts`).

## 1.7.0 — 2026-10-16

One system for what needs a person: `activity.set` also carries one-off notices, with a priority,
refs and a fold key. **Additive and optional**; `PROTOCOL` is still 2. A 1.6.0 reader parses a list
carrying the new fields and strips them (`test/v1-7.test.ts`, against the 1.6.0 tag).

### Added

- `ActivityItem.priority` (`urgent` | `normal` | `low`, default `normal`), `ActivityItem.refs`
  (tracker refs, at most `LIMITS.ACTIVITY_REFS` = 16), `ActivityItem.group` (at most
  `LIMITS.ACTIVITY_GROUP` = 64); `ACTIVITY_PRIORITIES`, `ActivityPriority`.
- docs/activity.md: "One system", "What a host does with items", "What a module author should report".

### Changed

- `kehikot.notifications@1` is documented as the legacy path for notices: still delivered, mapped by
  the host to an item born closed. The format itself is unchanged.

### Compatibility

- A 1.6.0 host strips `priority`, `refs` and `group` and keeps the item. A 1.7.0 parse of a 1.6.0 list
  is unchanged.

## 1.6.0 — 2026-10-16

One addition: a run may be drawn as a button in the container header. **Additive and optional**;
`PROTOCOL` is still 2. A 1.5.0 reader parses a header declaring `pinned` and strips it
(`test/v1-6.test.ts`, against the 1.5.0 tag): the item stays in the Run menu.

### Added

- **`pinned: true`** on a `run` header item: draw it as an icon button in the header, left of the
  menus, in declaration order; at most `LIMITS.PINNED_MAX` (4); disabled dimmed with its reason, busy
  a spinner, `confirm` arms on first press; may fall back to the menu when narrow.
- `LIMITS.PINNED_MAX` (4), `pinnedRuns(items)`, `HEADER_ICONS` / `HeaderIcon`: the closed icon
  vocabulary a module can count on (`check`, `x`, `chevron-left`, `chevron-right`, `pencil`, `play`,
  `stop`, `refresh`, `undo`, `external`). `icon` itself is unchanged (any string up to 32); unknown
  names draw the label's first letters.
- docs/header.md "Pinned actions": the host's contract.

### Compatibility

- Press, `press_item` and `agents` are unchanged: pinned changes only drawing.
- A 1.5.0 host drops `pinned` and keeps the item in the menu; a 1.6.0 host with a header that does not
  declare it is unchanged.

## 1.5.0 — 2026-10-15

One addition: what a module's things are doing now, so the host can mark it. **Additive and optional**;
`PROTOCOL` is still 2. A 1.4.0 host does not know the method and refuses it (`unknown-method`); a
1.4.0 reader accepts a manifest declaring `activity:report` and a greeting whose `answers` lists
`activity.set` (`test/v1-5.test.ts`, against the 1.4.0 tag).

### Added

- **`activity.set`**, capability **`activity:report`**: `{ items: ActivityItem[] }`, the module's
  COMPLETE current list (replace, never merge; `[]` is "nothing"). `ActivityItem`: `id`, `state`
  (`working` | `attention` | `done`), `label`, optional `place` (the `kehikot.notifications@1` /
  `view.goto` shape), `since`, `detail`. Answered with `activitySetResult` (`taken` | `declined`).
- `LIMITS.ACTIVITY_ITEMS` (64), `ACTIVITY_ID` (128), `ACTIVITY_LABEL` (120), `ACTIVITY_DETAIL` (200).
- `activityItemSchema`, `activityItemsSchema`, `ACTIVITY_STATES`, `worstActivity`, `placeSchema` (the
  notification's `place`, now one definition).
- `connection.activity(items)`, `useHost().activity`, the store's `activity`: drops an identical list,
  replays on every greeting, sends nothing to a host whose `answers` lacks `activity.set`.
- [docs/activity.md](docs/activity.md): the shapes and the host's contract (aggregation, where an item
  maps, "seen", colours and reduced motion, pressing, `read_canvas`).

## 1.4.0 — 2026-10-14

Seven small additions, each from a fault found in verification. **Additive and optional: a module built
on 1.3.0 keeps working on a 1.4.0 host and the reverse**, and `PROTOCOL` is still 2. Every payload a
1.4.0 module sends that a 1.3.0 host does not know is stripped by it, not refused; the tests parse each
against the 1.3.0 build from the tag (`test/v1-4.test.ts`).

### Added

- **`hello.answers`** (`string[]`, at most `LIMITS.ANSWERS` = 64, each at most `LIMITS.METHOD`): the
  methods the host will answer for this module. Absent is an older host: unknown, not none. In the
  client: `useHost().answers` / `hostStore().get().answers` (`readonly string[] | null`) and
  `onHello`'s third argument, `facts` (`HostFacts`).
- **`hello.header`** (`boolean`): whether the host draws the module's header. Absent is an older host.
  In the client: `drawsHeader` (`boolean | null`). The rule for a fallback control is in docs/header.md.
- **`parts.json` `published`**: `{ <epic>: ('documents'|'refs')[] }`, beside `epics`, kept for empty
  epics. `writeHoldings(…, holdings, { published? })` (default: the kinds given a list, both for `{}`);
  `holdingsSpoken(project, epic)` in `/serve`; `HOLDING_KINDS`, `HoldingKind`, `ProjectSpoken`,
  `spokenIn`. `HOLDINGS_VERSION` stays 1. **The file `writeHoldings` writes now always has a
  `published` key.**
- **`hostHasProject(path)`** in `/serve`, with `IS_PROJECT_PATH`, `isProjectResult`,
  `hostIsProjectUrls`, `LIMITS.HOST_ASK_MS` (1500). Fails closed.
- **`place`** on `kehikot.notifications@1`: `{ epic?, parts?: string[], kehikko? }`
  (`LIMITS.PLACE_PARTS` = 16). **`view.goto`** takes `parts` and `kehikko` beside `epic` (refused
  without one).
- **`surface: 'fullscreen'`** on a `run` header item (`RUN_SURFACES`, `RunSurface`).

### Changed (documentation only)

- `CAPABILITIES` was described as "nothing grants one, nothing checks one". Hosts now check every
  grant; corrected in the source and docs/methods.md, which lists the method → capability table.

### Compatibility

- A 1.3.0 reader parses a greeting with `answers` and `header`, a run with `surface`, a notice with
  `place` and a `view.goto` with `parts`/`kehikko` and strips them; a 1.3.0 `readHoldings` reads a
  1.4.0 `parts.json`, and a 1.3.0 `writeHoldings` keeps its `published`.
- A 1.4.0 module on a 1.3.0 host sees `answers: null` and `drawsHeader: null`.

## 1.3.0 — 2026-10-12

A module may say what its MCP door is registered as. **Additive: nothing a 1.2.0 call does has
changed**, and `PROTOCOL` is still 2.

### Added

- **`mcp.as`** in the manifest: the server name an agent host should register the module's door
  under, for a module whose id would derive a misleading one (`kehikot.claude` → `claude`). Optional
  and not defaulted. A lowercase letter, then lowercase letters, digits, `-` and `_`; never `__`,
  never a trailing `_`; at most 40 characters. It goes into `mcp__<server>__<tool>` and onto a
  command line, so it cannot be read as a flag or hold whitespace or a quote.
- **`DOOR_NAME`**, the pattern, and **`LIMITS.DOOR_NAME`** (40).

### Compatibility

- A host built with 1.2.0 or earlier accepts a manifest that declares `as`: the `mcp` object strips
  a key it does not know, so the module is framed and its door is named as before. Checked against
  the 1.2.0 build.
- A manifest whose `as` is out of shape is refused whole by a 1.3.0 host, like any field out of
  shape. A 1.2.0 host does not look.
- The name is a request. A host decides what to do when two modules ask for one name.

## 1.2.0 — 2026-10-12

Parts belong to the epic and name no module. **Additive: nothing a 1.1.0 or 1.0.0 call does has
changed**, and `PROTOCOL` is still 2. Every consumer's own tests and typecheck were run against
1.1.1 and against this build. Design, the contract and a worked module:
[docs/parts.md](docs/parts.md). Before → after for the deprecations: [MIGRATING.md](MIGRATING.md).

A host does two things in the change that moves it here: list `parts.set` beside the methods it
answers (its own start-up guard asks), and send a module built before 1.2.0 no more than 32 parts
(`partsFor`).

### Added: what a module holds for a part

- **`parts.json`**, one per module per project, `<project>/.kehikot/<module>/parts.json`:
  `{ version, epics: { <epic>: { <part id>: { documents, refs } } } }`. `HOLDINGS_FILE`,
  `HOLDINGS_VERSION`, `PartHoldings`, `EpicHoldings`, `ProjectHoldings`.
- `/serve`: **`writeHoldings(projectPath, moduleId, epic, holdings)`** — one module, one epic;
  atomic; every other epic and unknown key kept; synchronous from read to rename — and
  **`readHoldings(projectPath)`**, which asks every folder under `.kehikot/` and unions what they
  say, naming no module, tolerant of junk and bounded. `HoldingsWritten`.
- `LIMITS.HOLDINGS_EPICS`, `HOLDINGS_BYTES`, `HOLDINGS_MODULES`.

### Added: documents, the module-agnostic successor of `files`

- **`documents`** on a part (`partSchema`): project-relative paths, whichever module keeps them.
  Optional and not defaulted, like `files`.
- **`documentOf(path, projectPath?)`**, the one normalisation; `partDocument`, `isPartDocument`,
  `pickedDocuments`. `LIMITS.PART_DOCUMENTS` (64), `LIMITS.PART_DOCUMENT` (512).
- `fileInFocus`, `partsOfFile`, `anchorInFocus` take an optional **`projectPath`**; `narrowToFocus`
  takes it in `options`; `useFocus` reads `context.projectPath`. A `{ file }` anchor matches a
  picked part's `documents`, and, exactly as before, its `files`.

### Added: the whole-epic anchor

- **`{ whole: true }`** in `Anchor`: the item is about the epic itself or the whole of its paper,
  so it belongs to every part and is in front under any pick. Not the absence of an anchor, which
  is still hidden under a pick.

### Added: the epic's own list, and asking for an edit of it

- **`listedPartSchema`** (`{ id, name }`), **`partListSchema`**, `ListedPart`: the list a host
  keeps in the epic's file.
- **`partIdFor(name, taken)`**: the id a new part is given, once; a rename never changes it.
- The method **`parts.set`** under the capability `parts:set`: `{ epic, add: { name, after? } }`,
  `{ epic, rename: { id, name } }`, `{ epic, move: { id, after? } }`, `{ epic, remove: { id } }`,
  answered with **`partsSetResult`** (`PARTS_SET_OUTCOMES`: `changed`, `unchanged`, `declined`,
  `no-such-part`; `parts`, `id`, `why`). A host without it answers `unknown-method`.
- **`partsFor(parts, builtWith)`** and `PARTS_BEFORE_1_2`: what a host sends a module whose schema
  stops at 32 parts.

### Added: one sentence for an empty view

- **`emptySaid(parts, noun)`**: `No note is in the picked part.` / `…parts.`, `''` when nothing is
  picked. `useFocus().narrow(...)` also returns it as **`empty`**: the sentence when the pick left
  nothing of a list that had something, `''` otherwise.

### Changed: `LIMITS.PARTS` 32 → 128

A part may be one step of a journey, and journeys of more than thirty-two steps exist. `partsSchema`,
`partListSchema`, `partIdsOf` and `partsOf` follow the number. The one thing that does not is a
module already built: see `partsFor`.

### Changed: `kehikot-check-parts` knows the contract

Still fails only on the manifest. New notes, never failures (`contractNotes`): a module that
follows parts without `useFocus().narrow` or `narrowToFocus`, or with no `keep`, or that imports
what this release deprecated; a `partless` whose reason the contract no longer accepts. A module
narrowing with `fileInFocus` alone used to get no note and now gets the first.

### Deprecated (marked `@deprecated`; all unchanged)

- `focusSentence`, `FOCUS_WHERE`, and `narrow(...).sentence`: the standing count line.
  `docs/parts.md` and `docs/wire.md` no longer require it.
- `partSchema.files`, `pickedFiles`, `paperFileOf`, `PAPER_MODULE`.
- `partsOf`, `partIdsOf`, `JourneyPart`; `JOURNEYS_MODULE` and `readJourneys` as where an epic's
  parts are. Steps are still read through them.

## 1.1.1 — 2026-10-12

What a door requires of a request, stated in one place and held to. No new message, no new
manifest field, and `PROTOCOL` is still 2. A module takes it by taking the version; what its own
tests and scripts may have to change is under *What a module checks*.

Design: [docs/module-plumbing.md](docs/module-plumbing.md) (the doors, the body reader),
[docs/client.md](docs/client.md) (the greeting), [docs/serving.md](docs/serving.md) (`serves()`).

### Changed: a door answers its own page and a program on this computer

- `doors()`, `doorsHandler` and `doorsFetch` decide where a request came from before anything is
  read or routed — from `Origin`, and from `Sec-Fetch-Site` where there is none — and answer the
  manifest, the page and every door (`/healthz`, `/mcp`, `/api/*`, or `ours`) only to the module's
  own page, a program, and a person asking directly. Anything else is **403**
  `{ ok: false, error }` (`ELSEWHERE_REFUSAL`); `answer` and `stream` are not asked.
- The page (`/app`, `/`, `pages`) is still opened as a document from another origin: a host frames
  it there, and `frame-ancestors` still says who may.
- `openHealth` is unchanged in what it is for: a GET of `/healthz` is answered wherever it came
  from, and nothing else is.
- New in `/serve`: **`asker(headers, host?)`**, **`admits(who, document?)`**, `Asker`,
  `HeaderSource`, `ELSEWHERE_REFUSAL`, for a module that serves a door outside `doors()`.

### Changed: a body has to say it is JSON

- `readJsonBody` and `readJsonRequest` — and so every door — refuse a body that arrives with a
  `content-type` other than `application/json`, or with none: **415** `{ ok: false, error }`
  (`BODY_NOT_JSON`). A request with no body needs no content type. `BodyRead` gains the 415
  refusal beside the 413; `BodySource` gains an optional `headers`.
- New in `/serve`: **`saysJson(type)`**, `BODY_NOT_JSON`.
- `ask()`, `listTools()`, a host's own calls and an MCP client already send `application/json`.

### Changed: `serves()` turns the dev server's cross-origin sharing off

- `serves()` returns `server.cors: false` beside the port. A module whose own config sets
  `server.cors` keeps what it wrote.

### Changed: a page answers a greeting only from where it may be framed

- `doors()` prints the origins that may frame the page — the list it sends as `frame-ancestors` —
  into the document (`<script id="origins">`, **`ORIGINS_ELEMENT`**), for a `pageDocument` page
  and for a module's own document alike. `pageDocument` and `fillPage` take `origins`.
- `connect` answers a `kehikot.hello` whose `origin` is on that list, is the page's own, or is
  absent (an event the page made itself), and from the page's own window; any other greeting is
  dropped. A document with no island answers as before. **`mayGreet`**, **`pageOrigins`**,
  `ConnectOptions.origins`, and **`originAmong(origin, sources)`** on the front door.

### What a module checks

- **Tests and scripts that send a body** through `doorsHandler` / `doorsFetch`, or to a running
  module with `fetch` or `curl`, say `content-type: application/json` (`curl --json`). A `Request`
  built with a string body and no headers says `text/plain`, and is now refused with 415.
- **A page on an opaque origin** (a manifest without `storage`) reaches its own server at
  `/healthz` with `openHealth`, and at no other door.
- **A module that serves its page without `doors()`** passes `origins: frameOrigins()` to
  `pageDocument` or `fillPage`, or `origins` to `connect`.
- Nothing changes for a host: what it asks of a module, it asks from its server.

## 1.1.0 — 2026-10-12

Three additions in one release, and nothing else. **Additive: nothing a 1.0.0 call does has
changed**, and `PROTOCOL` is still 2. Every consumer's own tests and typecheck were run against
1.0.0 and against this build.

### Added: a module's door can say what it can be asked ([#28](https://github.com/Jalez/kehikko-protocol/issues/28))

Design and worked examples (Slides' "show slide 6", Learning's "is question X answered"):
[docs/asking.md](docs/asking.md).

- The manifest's **`mcp.subjects`**: per kind of thing, the tool that shows one (`show`), lets go
  (`release`) and answers "is it done?" (`done`). `ModuleSubject`. Empty by default.
- The two answers a caller reads as a state, not a sentence: **`showAnswerSchema`**
  (`SHOW_OUTCOMES`: `shown`, `unseen`, `declined`; `pages`) and **`doneAnswerSchema`**
  (`DONE_STATES`: `done`, `waiting`, `unavailable`, `unknown`; `doneAnswer(items)`), with
  `SHOW_OUTPUT_SCHEMA` and `DONE_OUTPUT_SCHEMA` for a tool's `outputSchema`.
- One spelling for the context arguments, **`project`** and **`epic`** (`DOOR_ARGUMENTS`), and
  `doorContext(args)`, which still reads `projectPath` (`DOOR_ARGUMENTS_BEFORE`).
- Read-only in MCP's own form: `doorToolSchema` and **`toolEffect(tool)`** (`reads`, `writes`,
  `destroys`, `unstated`).
- **`kehikot-check-door`** (`bun run check:door`): hints from a module's files; with `--running`,
  holds the started door to its manifest. The work is in `src/check/door.ts`.
- `/serve`: **`readNeighbour(id)`**, `readNeighbours()`, `doorOf`, `listTools(door)` — another
  module's manifest and door, from the registry and the module's own well-known path.

### Added: the header ([kehikko#62](https://github.com/Jalez/kehikko/issues/62), step 1)

Design, limits and the Paper example: [docs/header.md](docs/header.md).

- **`kehikot.header`** (module → host: `items`, whole), **`kehikot.press`** (host → module) and
  **`kehikot.pressed`** (module → host): `headerSchema`, `headerItemSchema`, `headerItemsSchema`,
  `headerOptionSchema`, `pressSchema`, `pressedSchema`, `pressValueSchema`; `HEADER_KINDS`,
  `HEADER_MENUS`, `HEADER_MENU_NAMES`, `RUN_RESULT_STATES`; `pressRefusal(items, press)`.
- The client: `Connection.header(items)`, replayed on every greeting; `HostEvents.onPress`,
  answered exactly once (`PRESS_BACKSTOP_MS`, `PressAnswer`); the same on `hostStore` and
  `useHost`.
- `LIMITS.HEADER_*`.
- The template: `src/components/header-menus.tsx`, the copy an unhosted page draws; one declared
  toggle as the example.

### Added: folding ([kehikko#61](https://github.com/Jalez/kehikko/issues/61), the module half)

- The method **`view.fold`** under the capability `view:fold`, answered with `foldResult`
  (`FOLD_OUTCOMES`). A host without it answers `unknown-method`.
- `containerSchema.folded`: whether a container is folded to its header. Optional; absent from a
  host that does not say.

### Added: a kehikko's stable `key`

Which ids last, and the table: [docs/ids.md](docs/ids.md#which-ids-are-stable-and-which-are-only-good-for-now).

- **`context.kehikko.key`** and **`event.kehikko.key`** (one shape, `{ id, name, key? }`), and so
  `host.kehikko.key` from `hostStore` and `useHost`: the key the host already keeps per kehikko in
  the project's `.kehikot/kehikko/kehikot.json`. It survives a rename, a reorder, the project being
  removed and added again, and another machine. Unique within a project.
- **`KEHIKKO_KEY`**: its spelling, the host's own — two to 32 characters of lowercase letters,
  digits and dashes, neither end a dash.
- `id` is unchanged and is now said plainly to be a row number: good for near-or-far inside one
  running page, and not something to store. It went 2 → 9 → 28 for one kehikko across two re-adds.
- Optional and not defaulted. A host that does not send it and a module that does not read it are
  exactly as they were; a parsed kehikko without one has no `key` property at all.
- Nothing else names a kehikko: `containers` rows, `goto`, the methods, `moduleDir` and `held()`
  scopes carry module ids, refs, slugs and paths, never a kehikko's number.

### Changed in the template only

- Its example tool takes `project` (and still reads `projectPath`), and says
  `annotations: { readOnlyHint: true }`.

### Not changed, and why

- `kehikot.clearable` and `kehikot.refreshable` stay and are not deprecated: folding them into Run
  items is the proposal's last step, and a breaking one.
- A host built on 1.0.0 reports a `kehikot.header` as a message it could not read. That is the
  host's to change (docs/header.md, "A message type the other side does not know"), and it is why
  the host moves to 1.1.0 before any module declares a header.

- The host refuses to start against a protocol that names a method it does not answer (the guard
  in its `src/host/division.ts`), so the host's move to 1.1.0 lists `view.fold` in the same
  change. With that one line its suite is as it was (1283 passing).

## 1.0.0 — 2026-10-10

Removes what 0.37.0 deprecated, makes the parts declaration a refusal, and changes four answers
that could not change without breaking a 0.36.0 call. **[MIGRATING.md](MIGRATING.md) has the
before and after for every line here.** `PROTOCOL` is still 2: no `kehikot.` message changed
meaning, so a module and a host can move in either order.

### Removed

- `connect()` answers `kehikot.` only. `LEGACY_WELL_KNOWN`, `LEGACY_MANIFEST_KIND`, `LEGACY_MESSAGE_PREFIX`,
  `MESSAGE_PREFIXES`, `legacyManifest`, `Dialect`, `DIALECTS`, `toDialect`, `canonicalMessage`,
  `dialectOfType`, `dialectOfKind`, `nameIn`, `legacyName`, `legacyModuleId`, `canonicalName`,
  `canonicalExtension`. No schema respells an id or an extension name.
- `useKehikot`, `Kehikot`, `UseKehikotOptions` (`/client/react`). `useHost` is the hook.
- `legacyRegistryDir`.
- The bin names `kehikko-create` and `kehikko-check-parts`; they are `kehikot-create` and
  `kehikot-check-parts`.

### Changed

- **`manifestSchema` refuses a manifest that says neither `reacts: ['parts']` nor `partless`**
  (or both), with the sentence saying what to add. It is a refined schema now and has no `.shape`.
- **`ask()`**: an aborted ask is `kind: 'cancelled'` (`AskFailure` gains the member; `CANCELLED`);
  a 2xx with a body that is not JSON is a refusal (`NOT_A_REPLY`) instead of `ok: true, body: null`;
  a stale failure's `error` is `PAGE_OLD` instead of the sentence that promised a reload.
- **`CoverState`** gains `refused` and `empty`; `Cover` draws its button for `refused` too, and a
  stale cover that could not reload stops saying it is reloading.

### Added, each in place of code a module wrote by hand

- `Cover`'s `strip` (terminal's one-line strip); `useHost` / `hostStore`'s `same`, with
  `Steadiness` and `SteadyField` (paper's own rule for "the same passage"); `watchServer` and
  `WATCH_SERVER_MS` (references' and atlas's `vite:ws:disconnect` listener).
- `doors({ ancestors })` and `frameOrigins(env, also)` / `frameAncestors(env, also)` (references
  writing `process.env.KEHIKOT_ORIGINS`); `doors({ openHealth: true })` (atlas's CORS headers on
  `/healthz`); an empty reply header value sends no such header (paper's `cache-control: private`).

### Not changed, and why

- `follow` still probes nothing by default: turning `probe` on makes every test that follows a
  fake stream ask `/healthz` through a `fetch` it did not fake.
- Exports no consumer imports today but which are the contract itself (a schema per message, the
  result types, the tracker shapes) stay: a module may hand-roll its wire against them.

### Tests

- The suite's preload points the module registry at a scratch directory and fails any test that
  leaves it resolving anywhere else (added in 0.37.0's branch; here it names the one variable left).

## 0.37.0 — 2026-10-10

The deprecation release before the next breaking one. **Additive: nothing is removed and nothing
a 0.36.0 call does has changed.** Everything the next breaking release removes is marked
`@deprecated` in source with what replaces it, and listed here. `PROTOCOL` is still 2.

### Deprecated in 0.37, removed in the next breaking release

| deprecated | use instead |
|---|---|
| `useKehikot`, `Kehikot`, `UseKehikotOptions` (`/client/react`) | `useHost`, `Host`, `UseHostOptions` — or `hostStore` outside React |
| `canonicalName`, `canonicalExtension` | compare an extension name as written |
| `legacyRegistryDir` (`/serve`) | nothing |
| the bins `kehikko-create`, `kehikko-check-parts` | `kehikot-create`, `kehikot-check-parts` (both names work in 0.37) |

Still a warning in 0.37, a refusal in the next breaking release: a manifest that neither says
`reacts: ['parts']` nor gives `partless` a sentence (`partsDeclaration`).

Calls that will answer differently in the next breaking release, listed so a module can find its
call sites now ([docs/module-plumbing.md](docs/module-plumbing.md), "For the next breaking release"):
an aborted `ask` becomes a kind of its own instead of `refused`; a 2xx that is not JSON stops
resolving `ok: true, body: null`; a stale `ask`'s `error` stops saying "reloading…"; `CoverState`
gains members.

### Said at runtime, once, in development only

One path says so on `console.warn` the first time it is exercised — never per message, and
never when `NODE_ENV` is `production` or `test`, so no suite reads differently:

- `useKehikot` being called.

### Added

- The bins under the package's own spelling, `kehikot-create` and `kehikot-check-parts`, beside the
  old names.

### Tests

- No test can reach the real module registry. The preload (`test/setup.ts`) points the registry at
  a scratch directory for the whole suite, under every variable the code reads, and fails any test
  that leaves it resolving anywhere else. Before this, each test set the variable itself.

### Internal (carried from Unreleased; nothing a consumer can observe)

- `wire.ts` split into `passage.ts`, `filters.ts`, `context.ts` and `messages.ts` (and still
  re-exports all of them); `LIMITS` moved to `limits.ts`; schema fragments that were written more
  than once are named once in `fragments.ts`.
- Source comments trimmed to one to three lines per field; the reasoning moved to [`docs/`](docs/README.md),
  and the README cut down to what a module author needs.
- `dist/` no longer carries `.map` files. CI builds, checks that the committed `dist/` matches the
  source, typechecks and runs the tests.

## 0.36.0 — 2026-10-09

The gaps fourteen modules found adopting the shared plumbing. All additive: every option is off
unless named, and a call written for 0.35.0 does what it did, with the four exceptions listed last.
`PROTOCOL` is still 2. See [docs/module-plumbing.md](docs/module-plumbing.md).

- `/client`: `held(name, read?)` — what a page holds across a reload of itself, written as it
  changes to `sessionStorage`, keyed by scope and target, every access in a `try`; `heldDraft`,
  `Draft`. It replaces the `store/held.ts` four modules each wrote, and `any()` is the answer to
  "is something typed and not sent?".
- `/client`: `ask` takes `ticket: true` (the ticket on a GET), `keepalive: true` (a save from
  `pagehide`; dropped past `KEEPALIVE_BYTES`), and a list in `query` for a key that repeats.
  `replied(asked)` for a door whose "no" is an answer of its own shape; `probeServer()` for a page
  that asks nothing on a timer; `PAGE_OLD`, `NOT_A_REPLY`.
- `/client`: `follow` takes `events` (named events, handed over with their name) and `probe` (ask
  the server whenever the stream drops, so a refused stream and a stopped server can be told apart).
- `/client`: `hostStore` — everything `useHost` arranges, outside React. `useHost` is now a thin
  binding over it. Both gain `kehikko`; `useHost` gains `read()`, the standing ahead of the render.
- `/client/react`: `coverFor` takes `needs.host`, honours `project: false` beside `epic: true`, and
  given the `server`'s standing answers `stale` and `down` too.
- `/serve`: `doorsFetch` — the same doors from a `Request` to a `Response`, for `Bun.serve` and for
  tests; `fillPage` — the ticket and the build put into a page built ahead of its server;
  `readJsonRequest`.
- Documented rather than built: the host's half of an exact first paint (`?theme=`), that Vite's
  own client reloads a page before any hook can run, `mailbox.forget` for a test suite, that a
  refusal's sentence is `error`, and what is left for the next breaking release.

What a module that changes nothing will see differently:

- Every answer from `doors()` carries `cache-control: no-store` (the page and streams already
  did), unless the reply names its own. A reply's header names are sent in lower case.
- A stream door's socket is set to no-delay, its response carries `x-module-build`, and `close()`
  is called once when the reader's going is reported as an `error`.
- `passage`, `chosen`, `parts`, `containers` and `selection` from `useHost` keep their identity
  while they are deeply equal, so an effect that depends on one runs when it changed rather than on
  every context.
- `project`, `projectPath` and `epic` from `useHost` are `null` for a string that is only spaces.

## 0.35.0 — 2026-10-09

The plumbing every module typed out for itself, once. All additive; `PROTOCOL` is still 2 and
`useKehikot` is untouched. See [docs/module-plumbing.md](docs/module-plumbing.md).

- `/serve`: `pageDocument` (the page, with a themed background painted before any script runs),
  `mintTicket`, `sameTicket` (constant-time), `ticketOf`, `refuseTicket`, `readJsonBody` (bounded;
  too large is a 413), and the `doors()` Vite plugin / `doorsHandler` — both well-known manifest
  paths, the page with `no-store` and `frame-ancestors`, `answer` for `/healthz`, `/mcp` and
  `/api/*`, and server-sent-event doors through `stream`.
- `/client`: `ticket`, `ask` (every failure one typed result: `down`, `stale`, `refused`),
  `answered`/`AskFailed`, `serverStanding`, `follow` (SSE with reconnect and `detached`),
  `reloadWhenStale`, `pageBuild`, `applyTheme`.
- `/client/react`: `useHost` (the fuller listener: `where`, the flattened context, the theme on
  `<html>`, typed kept state with `remember`, `point`, a stable `request`, and `onClear` /
  `onRefresh` that actually arrive), `Cover` with `coverFor` and `COVER_WORDS` (one screen for
  waiting, unhosted, no project, no epic, loading, own server down, stale), `useServerStanding`.
- Build identity: `buildSchema`, `establishBuild`, `compareBuilds`, `buildIsStale`, `buildStamp`,
  `PACKAGE_VERSION`; an optional `build` on the manifest and on `kehikot.ready`; `x-module-build`
  on every answer from `doors()`. A page that finds its server is another process reloads itself,
  once.
- The front door gains the names both halves share: `TICKET_HEADER`, `TICKET_ELEMENT`,
  `ROOT_ELEMENT`, `THEME_KEY`, `THEME_PARAM`, `PAGE_BACKGROUND`, `BUILD_HEADER`, `BUILD_ELEMENT`.
- `template/` is built on all of it: its `vite.config.ts` went from 120 lines to 34,
  and `page/document.ts` is gone.

## 0.34.1 — 2026-10-09

`focusSentence` takes an optional fourth argument, `{ total }`: with it the sentence says how many
of how many — `2 of 3 references are outside the picked part (The seam).` — for a module that marks
what is outside instead of removing it, where the reader can see the total and would miss it.
`useFocus().narrow` takes `total: true` and passes the length of the list. Without the option the
sentence is what it was, byte for byte.

## 0.34.0 — 2026-10-09

Every module's data is part-specific, by one rule. `Anchor` (`{ file } | { ref } | { part }`),
`anchorInFocus`, `narrowToFocus`, `focusSentence`, `FOCUS_WHERE`, `sameParts`; the manifest's
`partless` and `partsDeclaration`; `useFocus` in `/client/react`; the `kehikko-check-parts` bin.
Followed the same day by a fix: `narrowToFocus` takes an options object, and the import scan in
the parts check is a note rather than a failure.

## 0.33.0 — 2026-10-09

A citation is written and found one way. `parseSource`, `serialiseSource`, `uncitable`,
`CITE_MARKER`, `markersIn`, `replaceMarkers`, `normaliseQuote`, `findQuote`, `resolveSource`,
`CITE_STATUSES`, `linesOf`.

## 0.32.0 — 2026-10-07

A part may own files of the epic's paper. `files` on a journey group, on `JourneyPart` and on the
wire's `partSchema`; `partFile`, `isPartFile`, `paperFileOf`, `fileInFocus`, `pickedFiles`,
`partsOfFile`, `PAPER_MODULE`; `LIMITS.PART_FILES` (32) and `LIMITS.PART_FILE` (256).

## 0.31.0 — 2026-10-07

The parts of an epic are derived here, once. `slugFrom`, `partsOf`, `partIdsOf`, `JourneyPart`.

## 0.30.0 — 2026-10-07

An epic's steps and groups as a project keeps them on disk. `journeyStepSchema`,
`journeyGroupSchema`, `stepsFromSchema`, `journeyRecordSchema`, `journeysDocumentSchema`,
`journeyIn`, `journeySlugs`, `stepsOf`, `stepPart`; `readJourneys` and `readJourney` in `/serve`.

## 0.29.0 — 2026-10-07

Parts: the open epic's parts, and which are picked out. `context.parts`, `partSchema`,
`partsSchema`, `PART_ID`, `pickedParts`, `isFocused`, `refInFocus`, `partInFocus`, `focusCount`;
`LIMITS.PARTS` (32) and `LIMITS.PART_REFS` (256).

## 0.28.0 — 2026-10-07

Tags: a module says which categories it belongs under. The manifest's `tags` (up to five), and the
suggested, unenforced vocabulary `TAGS`.

## 0.27.0 — 2026-10-06

Content: a container is told when what it shows changed. `context.content`, the `content`
reaction, the method `content.changed` under the capability `content:report`, `contentStamp`.

## 0.26.0 — 2026-10-05

`dataVersion` on the manifest: the format a module's project data is in, a positive integer,
absent meaning 1, bounded by `LIMITS.DATA_VERSION`.

## 0.25.0 — 2026-10-05

Every name on the wire says `kehikot.` — message types, `MANIFEST_KIND`, `WELL_KNOWN`, extension
names, module ids.

## Before 0.25.0

0.24.0 (2026-10-05) added the shared tracker reading; 0.23.0 (2026-10-05)
toggles filter groups, the shared ref facets and dispositions; 0.22.0 (2026-10-01) the module
template and `create`. Earlier history is in `git log`.
