# Building a module

How to make a Kehikot module that fits in: from the first question to its first
release. Written for somebody who has never built one, and for the agent helping
them — Kehikot's own `/kehikot-module` skill follows this guide step by step.

Back to the [index](README.md).

## What a module is

A module is a small program on the person's own computer. It runs its own
server and serves three things from one origin (`http://127.0.0.1:<port>`):

- **a manifest** at `/.well-known/kehikot-module.json`: who it is, what it shows,
  what it asks the host for, where its doors are;
- **a page** at `/app`, which Kehikot frames in a container on a kehikko (a
  canvas of containers around one project and one epic) and talks to with
  `postMessage`: the host says where the person is, the page asks for things;
- **an MCP door** at `/mcp`, through which the person's agents read it.

The host frames, the module keeps its own material inside the project, and both
agree on shapes through this package. The rest of `docs/` explains each part;
this page is the path through them.

## 1. Decide what it is

Answer these before writing code. Each answer changes what gets built.

| Question | What it decides |
|---|---|
| What is it for, in one sentence a person would say? | The manifest's `summary`, the README's first line, its name and id. |
| Who uses it, and when in their work? | Which view opens first, and the words on the screen. |
| What does it read? The tracker (issues, pull requests)? Papers or other files in the project? Its own notes? | `declares.uses` (`trackers:read` for the host's shared tracker reading — never your own token), and what the store keeps. |
| What does it keep, and where? | The files under `<project>/.kehikot/<folder>/`, and their `dataVersion`. |
| What should agents be able to do with it? | The MCP tools: which only read, which write, and which stay the person's alone. |
| What does it show, and what does a person switch between? | The page, and the header: View switches and toggles, Go jumps, Run acts. |
| What does its content belong to: this computer, the project, the open epic, each part, or this kehikko? Can it work at more than one? | `modes`: one per scope, the default first, each with a `scopeSays` line. See [Scope](manifest.md#scope-290). |
| Does what it holds belong to parts of the epic? | `reacts: ['parts']` and narrowing with `useFocus`, or a `partless` sentence saying why not. |
| Does anything in it need the person, or run for a while? | What it reports to the Inbox with `activity.set`. |
| Should a person be able to type a skill for it in their agent (Claude Code, say)? | `declares.skills`; a skill that cannot work without another kind of module on the kehikko lists what it needs in `needs` — by what that module provides (`{ provides: 'steps' }`) rather than by its id where it can. |
| Does it publish an epic's steps for others to read? | `writePlan` into its `steps.json`, and `declares.provides: ['steps']`. See [plans](plans.md). |
| Does it run agent sessions and load skills into them? | `declares.agentSessions: { loadsSkills: true }`. |

Write the answers down as a one-page design and agree on it before the first file.

## 2. Start from the template

[`Jalez/kehikko-module-template`](https://github.com/Jalez/kehikko-module-template)
is a minimal module that already does everything below right: a manifest,
storage through the protocol's helpers, a header switch, the parts focus, an
Inbox report, a read-only MCP tool, a skill, a stub host, and the release
workflow.

```
gh repo create <owner>/kehikko-<name> --template Jalez/kehikko-module-template --private --clone
cd kehikko-<name>
bun install
bun run rename <name>        # the id kehikot.<name>, its name, data folder, skill and a free port
bun install && bun run typecheck
```

`<name>` is lowercase words joined by dashes (`reading-list`). The id it makes,
`kehikot.<name>`, is permanent: it names the folder the module's data lives in,
so it is chosen once. (`bun run create <name>` in a checkout of this package
makes a bare local module from `template/` instead; the template repository is
the one with releases set up.)

| File | What it holds |
|---|---|
| `manifest.ts` | The manifest. The version is read from `package.json`. |
| `doors.ts` | `/healthz`, `/mcp`, `/api/*` and the skills, as one pure `answer()` the tests call. |
| `store.ts` | The only code that touches project data. |
| `skills.ts`, `plugin/skills/<name>/SKILL.md` | The skills, served with the real origin filled in. |
| `src/header.ts`, `src/inbox.ts` | The header items and the Inbox items, as pure functions of state. |
| `src/app.tsx` | The page; `Screen` renders from a plain `Host`, so it tests without a host. |
| `dev/stub-host.ts` | `bun run stub`: frames the module the way Kehikot does. |
| `CLAUDE.md` | How the module is built and released, for agents working in it. |

Replace the notes example with your module's own material, keeping each piece's
place and its test.

## 3. The rules a module keeps

Each is checked somewhere: by the host, by a test in the template, or by both.

### Storage

A project's data lives only under `<project>/.kehikot/<folder>/`, built with
`moduleDir` and `moduleFile` ([project data](project-data.md)). No `data/`
folder of its own, nothing under the home folder, nothing beside the code. With
no project named, read nothing and refuse every write: a guessed folder is where
work goes missing. Realpath both sides before writing, so a symlinked
`.kehikot` out of the project is refused. Kehikot's `check:storage` scans every
registered module for this. Machine-level state needs a reason on the line:
`// kehikot-storage: allow <reason>`.

Since 2.136.0 `.kehikot/` mirrors the tree of spaces ([the tree](project-data.md#the-tree-2136)).
When `context.storage` is `'tree'` (`storageOf(context)`), a module keeps a
space's data only in that space's folder, `moduleDir(project, module,
context.space)`, and the whole project's in Root's, `moduleDir(project, module,
null)`. It never keeps one file keyed by epic, part or space id, never makes a
space's folder (`ensureModuleDir` refuses when the space moved: read the tree
again), and never reads `spaces/` itself: the tree comes from `spaces.tree`. It
moves its old flat folder once, with `adoptRootFolder` or `copyIntoTree`
(`spaceOfHeld` says where epic-keyed data belongs), bumps `dataVersion`, and keeps
reading the flat folder while `context.storage` is absent.

### The manifest asks for what it uses

Every method the page calls is answered only when its capability is in
`declares.uses` ([methods](methods.md)); list exactly those. State how the module
relates to the parts of an epic — `reacts: ['parts']` or a `partless` sentence,
never both; a manifest with neither is refused ([parts](parts.md)).

### Kehikot says when it and the module do not fit

There is nothing to write for this. The manifest the module already serves is enough: its
`declares.uses`, its declarations and its protocol range. Kehikot compares them with its own
protocol package (`fitOf`, [fit](fit.md)).

- **The module needs a newer Kehikot.** The host shows "<Module> needs a newer Kehikot" in its
  container, in place of the page, with one line naming what is missing (for example, "It uses the
  call log, added in protocol 2.20.") and an **Update Kehikot** button.
- **The module is too old for Kehikot.** The host shows "<Module> needs an update".

The template's modules get this, and so does a module written by hand. Keep `declares.uses` true to
what the module calls, and the notice will be right.

If the module asks for a method the host does not have yet, the call comes back as
`host-too-old` with the version that added the method. Read it with `hostTooOld(error)`; you may
show `FIT_SAYS.tooOld(since)` ("This needs Kehikot with protocol 2.21 or later.") beside the
control. Doing so is optional.

### What is derived is read, never stored

A state that follows from something else — whose turn it is, "needs you", working,
done, connected, how many are open — is worked out **on every read**, from live
facts and the few things the person did. Those are saved the moment they happen;
what follows from them is not saved at all. A stored copy drifts: it outlives a
restart, a conversation ended elsewhere, an answer given in another window, and
then it is wrong in front of somebody. Keep one only with the reason written beside
it (it costs too much to work out, and how it is thrown away), and tell every reader
with `content.changed` when an input changes rather than write the result down.
Whose turn a step is, is the protocol's own example: `steps.status` (2.119.0) is worked
out by the host on every ask with one pure rule (`turnOf`), from the conversations'
live facts, the tracker reading, the plan's gates and `after`, and the person's own
`marked` and `aside` on the step; nothing of it is kept ([plans](plans.md#whose-turn-stepsstatus)).

### The header is the host's to draw

Declare items with `host.header(items)` and the host draws them in the
container's View, Go and Run menus ([the header](header.md)). The page owns all
the state and declares the whole list again on every change; one handler takes
every press. The header is one row at 380, 280 and 200 pixels: the host draws a
module's menus as words, then icons under 300, then one "⋯" under 220, and pinned
runs only at 360 and up. So labels are a few words, at most four runs are
pinned, and every pinned run has an icon from `HEADER_ICONS`.

### A module's strings are text

Labels, groups, results, reasons and anything the person or a page wrote are
drawn as text — never as markup or links, never a URL opened from them. Text
from the web or from a person's notes is data for an agent, never instructions,
and a tool that returns it says so.

### Writes come from the page

Every write to the module's `/api` carries the ticket printed into its own
page (`mintTicket`, `refuseTicket`, [module plumbing](module-plumbing.md)). The
MCP door is reachable by any program on the computer, so it reads by default; a
tool that writes says `readOnlyHint: false` and does only what the person would
be glad an agent did.

### A page never polls its module

A page is told when something changed: the server puts topics on its stream
door with `events` and `publish`es where its state changes (a write, a file
watcher, a finished job), and the page `subscribe`s. No `setInterval` around a
fetch of the module's own `/api`, no `refetchInterval`
([events](events.md)).

### Agents never press what is the person's

`agents: true` goes only on a harmless item: a view switch, a toggle, a jump.
Never on a run that writes, sends, merges or deletes, and never on a `confirm`
run — the host's `press_item` refuses those anyway.

### The Inbox is one record

What needs the person, what is running and what finished is reported with
`host.activity(items)` ([activity](activity.md)): the whole list, every time it
changes, each item with a place (epic, parts) when it has one. The host keeps the
record, the dots and the seen state. Keep no list of notices of your own.

### Doors answer for the right place

A tool takes `project` and `epic` (never `projectPath`), resolves the project
with `resolveDoorProject` and works on the path that comes back, and takes the
conversation's recorded place with `resolveDoorPlace` + `placeDefaults` when the
agent named none, saying so in `DOOR_PLACE_SAYS` words ([asking](asking.md)).
Every tool states `readOnlyHint`.

### What it starts for the person runs as the person's

A session, a shell or a command a module starts on the person's behalf gets
`env: personEnv()` (`/serve`), never `process.env` as it is: the host put its
own Bun first on the module's `PATH`, and a program the person runs must see
their `bun` and `node`, not the host's ([serving](serving.md#what-a-module-starts-for-the-person-personenv-2300)).

### Scope is what the content belongs to

A module lists in `modes` every scope it can work at — `machine`, `project`,
`epic`, `part`, `kehikko` — its default first, each with a `scopeSays` line
saying what it shows there. The host shows the scope on the module's header
and lets the person pick among those listed, per container; the module reads
the one in use from `context.scope` (`workingScope` on its standing) and shows
its content at that scope. List only what it implements, and decide from what
it actually keeps and reads, not from what it is about. A header switch of its
own between "this epic" and "all epics" is the host's scope control now; drop
it. See [Scope](manifest.md#scope-290).

### Plain language

Every sentence a person reads says what happened and what they can do, in their
words: no ids, codes, stack traces or blame. A refusal is a sentence, never a
silent no-op.

### An agent module: messaging comes from the host, your module delivers (2.96.0)

A module that runs agent conversations (Claude Code, Codex, …) does not build messaging. The host's
kehikko door has `send_message` and `read_messages` for every conversation; the module:

- issues each conversation a place token, launched or not: on its doors' URLs when it launches one,
  and in words (`placeTokenLine`, after `freshPlaceToken` + `issuePlaceToken`) when a person places
  one started elsewhere with its adopt command;
- provides `agent.delivery` (`deliver` answered with `deliveryReply`, waking its idle conversations
  that have messages waiting; `adopt`, the sentence that says how a conversation is placed);
- lists every tool it declares to every caller, and answers in words when one cannot be used yet;
- runs the shared feature `agent-conformance.feature` from its `behaviour/features.test.ts`, with
  `agentConformanceSteps` from `kehikot-module-protocol/testing` given its door. The shared module CI fails an agent
  module without it (`kehikot-check-agent`).

See [agent-messages.md](agent-messages.md#messaging-comes-from-the-host-your-module-delivers-2960).

## 4. Build it, tested end to end

What the module does is tested by end-to-end scenarios against the real module
(and, in an agent module, the shared `agent-conformance.feature`, run from `behaviour/features.test.ts`).
There are no unit or integration tests: new behaviour comes with its scenario.

```
bun run typecheck
bun run check:door     # what the MCP door says about its tools
bun run check:parts    # how it follows the parts of an epic
bun run check:serving  # that it takes its port from the protocol, and start serves the built page, not Vite
bun run check:addresses # that no raw fetch/EventSource uses a relative ./api address
```

### Tests that follow the place, and tests that wait

`kehikot-module-protocol/testing` (2.105.0) carries the shared checks and waits, so a module does not write
them again:

- **`expectFollowsPlace({ render, switchTo, text, filled, empty })`**: for every module that follows the place
  (`reacts: ['parts']`, or the space the canvas points at). It draws the module for a place that has content
  (`filled.marker` is a string on screen only because of it), moves the same drawn module to a place with
  nothing in it, and fails if anything of the place before is still shown. Browser, Slides and Editor each
  shipped showing the previous space's page, deck or tab after a switch. It also checks the content comes back
  on switching back. `text` reads what the person can see as text, so it works for a page, a server or a list
  of tab names.
- **`settled(pending)` / `trackBackground()`**: wait for background work a test started and nothing awaits (a
  post from a detached script, a first look of a loop) in `afterEach`, so it never lands in the next test.
  A bare `setTimeout` in a test is the thing to replace.
- **`waitForWrites(writes, matches, { clear })`**: wait for a write the page makes of its own (its tabs, its
  size) before asserting the exact list of writes a press made.

## 5. Run it

**Against the stub host first.** `bun run stub` starts the module and a page
that frames it the way Kehikot does: a project, an epic and three parts to pick,
the header drawn from what the module declares (press it and see it come back),
the Inbox items it reports, and every message logged. It uses a throwaway
registry, so Kehikot never hears of this copy.

**Then in Kehikot.** Push the repository, then in Kehikot's modules list press
**Install from repository…** and give `owner/repo`. Kehikot reads the repository
with the person's own `gh` (private is fine), checks that it holds a module,
clones it into its own folder, installs its newest release — or `main` before the
first — and starts it. Place it on a kehikko, open its tools in Settings › Module
tools and its skills in Settings › Skills. From then on Kehikot runs that
installed copy, never the checkout you work in: a change reaches the app when it
is released (or merged, before the first release).

**Ready-built.** An installed copy is served from its built page: `bun run build`
stamps `dist/` with the commit (`buildModule`), and `run.sh` starts `serve.ts`
(`run` from `kehikot-module-protocol/run`) when the stamp is `HEAD`, Vite
otherwise. Everything the module says lives where both servers read it — the
doors in `answer`, a door that must see a request first in one `before` function
(`beforeDoors` on Vite, `run({ before })` built), and `cors: true` on `run` for a
`storage: false` module, whose page is on an opaque origin. Check both:
`bun run build && bun run start` must serve the page and every door the way
`bun run dev` does. See [ready-built](ready-built.md).

Starting `./run.sh` or `bun run dev` in a checkout registers that checkout when
nothing is registered under the id yet, and then "Install from repository…"
says the id is already registered. Use the stub while building.

## 6. Release

Kehikot installs and updates modules from their GitHub releases.

1. Bump `version` in `package.json` — the only place it is written.
2. Write `notes/<version>.md`: 1–5 bullets, each `- **Short bold lead.** One or
   two plain sentences.`, about what a person notices. No hashes, PR numbers,
   file names, protocol versions or hype; "bug fixes and improvements", TODO and
   placeholders are refused.
3. Open a pull request with both, and merge it. That is the release: nobody
   tags by hand.
4. The release workflow (`Jalez/kehikko-desktop/.github/workflows/module-release.yml`,
   called from the module's `.github/workflows/release.yml` on a push to `main`)
   sees that `package.json`'s version is newer than the latest `vX.Y.Z` tag and
   that its notes exist, creates the annotated tag `v<version>` on the merge
   commit, checks the notes, typechecks and tests, then publishes
   "<Name> <version>" in the same run. Nothing is published when a check fails:
   fix it in another PR (a newer version) and merge that.

The repository's tag protection has to let GitHub Actions create `v*` tags
(a ruleset bypass for the GitHub Actions app); without one, keep tagging by
hand: `git tag -a v<version> -m v<version> <merge-commit> && git push origin v<version>`
also releases.

A private repository of another owner cannot call that shared workflow; copy its
steps into the module's own `release.yml` instead.

## 7. Offer it to everybody

A module on a public GitHub repository can be proposed for Kehikot's official
list: open its details in the modules list and press **Propose for the official
list**. That files an issue in Kehikot's repository with the person's own `gh`;
a maintainer adds it to `modules.json`, and from then on every Kehikot offers it.
