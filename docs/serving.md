# Serving a module: ports, the registry, frame origins, and the template

The node-only half behind `/serve` — which port a module binds, where it writes down that it exists, which origins may frame it — and the generator that makes a new module from `template/`.

This is the reasoning, not the reference: the shapes themselves, with their bounds, are in the source and show on hover. The first half is the overview that used to be in the README; the second half is the note that used to stand above each symbol in the source, under that symbol's name.

Back to the [index](README.md).

## Overview

### `/serve`, which is a fourth entry point and the only one that touches the disk

```ts
// vite.config.ts
import { serves } from 'kehikot-module-protocol/serve'
import { ID } from './manifest.ts'

export default defineConfig({
  plugins: [serves({ id: ID, prefer: 7960 }), doors(), react()],
})
```

That line is a module's whole port story. `run.sh` passes no `--port` and no
`--strictPort`; `register.ts` hardcodes no number; the preference is stated once,
beside the id, in the file that already knows both.

#### What it does, and the one case where it refuses to be clever

If the preferred port is free it is taken, with no probe, no search and no
message. That case is the common one and it is deliberately untouched: somebody
who types `curl 127.0.0.1:7960` after starting a module by hand must get their
module, and a system that sometimes moved for reasons of its own would have
thrown that away to solve a collision that had not happened.

If something is listening there, it is asked
`GET /.well-known/kehikot-module.json` with a short deadline, and what happens
next depends on **who** answered.

- **The same module id.** This module is already running. It exits 0 with a
  sentence naming the address, and starts nothing. A second copy is not a
  fallback — it is two stores writing the same files, two MCP doors a client can
  be pointed at, and a host framing whichever one the registry happens to name.
  That state's symptom is data disappearing, not an error. It is also the most
  common collision here now, because the host starts modules on its own *and* a
  person runs `./run.sh` in a terminal.
- **A different module, a non-module, or silence.** It moves to the next free
  port, says so on stdout naming both numbers, and registers where it landed.

Before it drifts, it also asks the port its own registration names, when that is
somewhere else. That case was found by running the thing rather than by thinking
about it: with a squatter still on 7960, a second `./run.sh` sees a stranger on
the preferred port, never reaches the already-running check, and walks past its
own copy on 7961 to start a second one on 7962 — the exact state that check
exists to prevent, arriving through the one door it did not cover. The
registration is a hint and never an authority: it is asked the same question, and
only an answer carrying this module's own id stops the start.

The drift steps over ports other modules have *registered* even when nothing is
listening on them. Modules here sit ten apart, and most of them are not running
most of the time; a drifter that took a neighbour's number would hand that
neighbour a collision it did not cause, days later, in a module nobody changed.

#### The bound port, not the requested one

`strictPort` is turned **off**, which reads like a regression and is not.
`--strictPort` was the only honest thing to do when nothing handled a collision:
a server that silently moved was a server nobody could find. Now the move is
decided before Vite starts, said out loud, and written into the registry the host
actually reads — so Vite's own fallback is a second net under a first one,
catching only the race between releasing a probe socket and binding it.

And the number written down is read off `server.httpServer.address()` after
`listening`, not the number that was asked for. That is the whole reason this is
a plugin rather than a wrapper script: a script can claim a port and pass it to
Vite, but the registration it then writes says the port it *hoped* for, and the
gap between hoped and bound is exactly where a stale registration comes from.

#### `claim` returns; it does not exit

Including in the already-running case. A library that calls `process.exit` is a
library whose most important branch cannot be tested, and that branch has a suite
aimed at it. `serves()` is where the exit lives, because it knows it is a program
rather than a test.

#### It is node-only, and that is what the subpath is for

Everything here binds sockets, reads a port, and writes into somebody's home
directory. One line of it behind the front door would make
`import { WELL_KNOWN } from 'kehikot-module-protocol'` an import of `node:fs`, in
a browser bundle, in every module that renders a page. So it stands beside the
front door the way `/client` does and for the mirror reason: `/client` exists so
a server with no `window` can import this package, `/serve` exists so a page with
no filesystem can.

It is absent from `sideEffects` on purpose. Nothing in `src/serve/` does anything
at module scope — the side effects are all inside functions somebody calls — so
there is no bare import for a bundler to be wrong about deleting, which is the
exact thing the two client files are listed for.

#### And it is still not a decision the host imports

The rule at the top of this README is unbroken, which is worth saying because a
file that decides a port looks like a counterexample. Nothing in `/serve` that decides
anything is ever run by the host. (Two things in it ARE run by a host and decide
nothing: `readJourneys`, which opens the file an epic's steps are kept in, and
`readHoldings` (1.2.0), which opens every module's `parts.json`. They are here
because they read a disk; the shapes and the judgement are behind the front
door.) The host reads the registry and asks each address what it is,
and would reach identical conclusions about a module that had never heard of this
file. What is here is a *module's* own housekeeping — where to bind, what to
write down about itself — and both of those were already the module's to decide.
Fourteen modules were deciding them fourteen times, in two files each, with the
port literal duplicated between them.

#### What a module starts for the person: `personEnv` (2.30.0)

**Anything a module starts on the person's behalf uses `personEnv`.** A
session, a shell, a command the person typed, a hook: start it with
`env: personEnv()` (or `personEnv(base)` for an environment you built from
`process.env`), never with `process.env` as it stands.

The host starts an installed module with its own Bun first on the module's
`PATH` — a folder holding a `bun` linked to the host binary, named in
`KEHIKOT_HOST_PATH` (`HOST_PATH_ENV`) — and `BUN_BE_BUN=1`, which is what
makes that compiled binary answer as Bun. `bun run` adds a `bun-node-*` folder
of its own whose `bun` and `node` are the same binary. All of that is for the
module's own process. A program the module starts inherits the folders, but not
always the variable (Claude Code is a compiled Bun program and cannot keep
it), and then `bun …` boots a second copy of the host instead of running the
script it was given.

`personEnv(env = process.env)` gives back the environment without it:

- the folders `KEHIKOT_HOST_PATH` names come off `PATH`, one occurrence each
  (the first), so the same folder further along, which is the person's, stays;
- a folder whose `bun` or `node` resolves to this process's own runtime comes
  off when that runtime is a compiled host rather than Bun or Node, and so does
  a `bun-node-*` or `kehikot-bun-*` folder whose `bun` or `node` is this
  runtime, whatever it is;
- `BUN_BE_BUN` and `KEHIKOT_HOST_PATH` are dropped;
- `BUN_GC_TIMER_DISABLE=1`, which the host sets so an idle module sleeps, is
  dropped (2.194.1); any other value stays;
- everything else is kept, so whatever the module adds on top (a
  `TERM`, its own variables) it adds to what `personEnv` returns.

A module's own builds and installs are not the person's and keep the
environment they were given.

## Notes by symbol

### `src/serve/index.ts`

#### About `src/serve/index.ts`

The part of a module that has to touch the machine: which port it binds, and
where it says so.

##### Why this is a separate entry point, and why it is node-only

The front door of this package says shapes and nothing else — types, schemas,
constants, pure functions over them — and that rule is load-bearing rather
than tidy. Everything here breaks it: it binds sockets, it fetches a document
off a port, it writes into somebody's home directory. Putting one line of it
behind the front door would make `import { WELL_KNOWN } from
'kehikot-module-protocol'` an import of `node:fs`, in a browser bundle, in
every module that renders a page.

So it stands beside the front door the way `/client` does, and for the mirror
reason. `/client` exists so the package can be imported by a server with no
`window`; `/serve` exists so it can be imported by a page with no filesystem.
A module imports both, from two different files, and neither one drags the
other into the wrong process.

##### And it is still not a decision the host imports

The rule about decisions is unbroken here, which is worth being explicit
about, because a file that decides a port looks like a counterexample. Nothing
in this directory that DECIDES anything is ever run by the host. (Two things
here are run by a host, and decide nothing: `readJourneys` and `readHoldings`, below.) The
host reads the registry and asks each address what it is, and it would reach exactly the same conclusions
about a module that had never heard of this file. What is written here is a
MODULE's own housekeeping — where to bind, what to write down about itself —
and every one of those is a decision that was already the module's to make.
Fourteen modules were making it fourteen times, identically, in two files
each.

##### What is here

- `claim` decides the port and says who took the preferred one, if anybody.
- `registerAt` writes the file the host sweeps.
- `serves` is the Vite plugin that does both at the right moments, and is the
  only one of the three most modules will name.

- `readJourneys` and `readJourney` open the file an epic's steps are kept
  in. Here because they read a disk, and for no other reason: the shape and
  the judgement are `journey.ts` behind the front door. See `journeys.ts`.

- `personEnv` (2.30.0) is the environment for a program a module starts on
  the person's behalf, without the host's own Bun. See above.

- `writeHoldings` (1.2.0) is how a module publishes what it holds for an
  epic's parts, in `parts.json` in its own folder, and `readHoldings` is how
  a host reads every module's. See [parts.md](parts.md#what-a-module-holds-for-a-part-partsjson).

The first two are exported on their own because a module that does not use
Vite is an ordinary module, and because the plugin's timing — claim before the
server starts, register after it is listening — is the interesting part rather
than the reusable part.

### `src/serve/ports.ts`

#### About `src/serve/ports.ts`

Which port this module binds, decided rather than assumed.

##### What this replaces

`exec bunx vite --port "${PORT:-7960}" --strictPort`. On a taken port that
prints `Error: Port 7960 is already in use` and exits 1, which is a module
that does not start because of a program it has nothing to do with. `--host`
and `--strictPort` were doing the only thing they could: fail, loudly, and
leave the remedy to a person editing two files in one repository and then
remembering the registry is now stale.

##### Drift, and the argument against failing loudly

The choice made here is to MOVE rather than die, and it is a choice with a
real cost: a drifted module is not where a person expects it, so
`curl 127.0.0.1:7960` answers with somebody else. Two things pay for that.
The move is shouted on stdout naming both numbers, and the registry — which is
the only thing that decides what the host talks to — is rewritten to the port
actually bound. The address a person reads on a module's container is
therefore right even when the number in their head is not.

The common case is deliberately untouched. If the preferred port is free it is
taken, with no probe, no search and no message: somebody typing
`curl 127.0.0.1:7960` after starting a module by hand must get their module,
and a system that sometimes moved for reasons of its own would have thrown
that away to solve a collision that had not happened.

##### The one case that must NOT drift

If the program already on that port answers the manifest with THIS module's
own id, this module is already running, and a second copy is not a fallback —
it is a fault. Two copies means two stores writing the same files, two MCP
doors a client can be pointed at, two committers on one repository, and a host
framing whichever of them the registry happens to name. That state has no
symptom that reads as "you started it twice"; it reads as data disappearing.

It is also the most common collision here now, because the host starts modules
on its own AND a person runs `./run.sh` in a terminal. So it exits, cleanly,
with a sentence naming the address — the answer to "start it" when it is
already started is "it is already there", not "here is another one".

#### `verdict`

The decision, as a function of who is there and nothing else.

Split out from `claim` because everything else in that function is a socket, a
timeout or a filesystem, and a rule about WHAT TO DO tested through three of
those is a rule nobody will change with confidence later. This part is a
table; it is tested as one.

#### `search`

The first port at or after `from` that neither `taken` nor `reserved` claims.

Pure over its two predicates so the walk itself can be tested without binding
a socket. Bounded by `span` and by the top of the port range, and it returns
`null` rather than throwing: a caller who has walked sixty-four consecutive
occupied ports is not in a situation any exception message improves, and the
one sentence worth printing belongs to whoever knows the module's name.

#### `free`

Whether a port can be bound, asked the only way that cannot be wrong.

By binding it. A connect-and-see probe answers "nothing is listening", which
is a different question — a socket held by another process in a state that
refuses connections is still a socket Vite will fail to bind — and the failure
that matters here is the bind, so the bind is what is tried.

There is a race between this closing and Vite opening, and it is not closed
here because it cannot be: the port has to be released before the thing that
wants it can take it. It is survived instead — `serves()` leaves `strictPort`
off and reads the port back off the listening server, so losing this race
costs one number in a log line and nothing else.

#### `identify`

Ask whoever holds a port what they are.

`node:http` rather than `fetch`, and deliberately. This file is imported by a
Vite config, which runs under Node and under Bun and, in this package's own
suite, under a preloaded happy-dom that installs a `fetch` of its own. A
request to loopback should not depend on which of those three provided the
global. `node:http` is the same request in all of them.

Bounded in time and in bytes for the reason the host's `fetchManifest` gives:
whoever is on that port is a stranger, and a reader with no deadline hangs on
a program that accepts a connection and then says nothing.

#### Inside `peek`

A refused connection means nothing is listening — but `free()` has already
       decided that question, and this is only ever called after it said no. So
       an error here is a program that was there a moment ago, which is a
       stranger for every purpose that follows.

#### `readManifest`

What a document on that port makes the program serving it. Pure.

The `kind` word is checked before the id, which is the whole reason that word
exists: a JSON document that does not say `kehikot.module` is not a manifest
however many of the other fields it happens to have, and a program with an
`id` field is not thereby a module. Without that check a module could be
talked out of starting by any JSON server that happened to have an `id`.

#### `claim`

Decide which port this module should bind.

It returns rather than exiting, including in the already-running case, and
that is on purpose: a library that calls `process.exit` is a library whose
most important branch cannot be tested, and this one has a whole suite aimed
at exactly that branch. The exit belongs to the caller who knows it is a
program rather than a test — see `serves()` in `plugin.ts`, and `sayClaim()`
for the sentence.

#### Inside `claim`

The common case, and it is deliberately the cheapest one: no manifest
     fetched, no registry read, no message printed. Nothing about starting a
     module on a machine where nothing is wrong should cost a round trip.

#### `claim.because`

`take === 'preferred'` cannot be reached here: `verdict` only says it for a
     free port, and this port was not free. The fallback sentence exists so that
     the rule stays a table `verdict` owns rather than a shape this function
     re-derives — if a fourth occupant is ever added, the compiler asks about it
     there and this keeps drifting rather than crashing.

#### `claim.mine`

Before drifting: is this module already answering where it last said it was?

This was found by running the thing rather than by thinking about it, and it
is the second start after a first one has already drifted. The squatter is
still on 7960, so the preferred port is occupied by a stranger, so the
already-running check above never fires — and the module walks past its own
running copy on 7961 to start a SECOND one on 7962. Two stores, two MCP
doors, two committers, which is precisely the state that check exists to
make impossible, arriving through the one door it did not cover.

So the module's own registration is consulted, and only in the drift path.
It costs one file read and one request in a case that is already going
slowly, and it costs the common case nothing at all.

The registration is a hint and never an authority. It is asked the same
question the preferred port was asked, and only an answer carrying THIS id
stops the start — a stale file naming a port somebody else now holds says
nothing about whether this module is running, and treating it as if it did
would be a module refusing to start because of a line in a file.

#### `sayClaim`

The sentence, written once so every module says it the same way.

Loud on purpose. A drift that scrolled past in the same grey as everything
else would be a module answering somewhere nobody looks, which is the cost of
drifting and the only part of it a person can act on.

### `src/serve/registry.ts`

#### `registryDir`

The one directory a host sweeps, and the one shape it finds there.

##### Why this is written here rather than copied a fourteenth time

Every module in this workspace ships a `register.ts` that spells this
directory out by hand, under a comment saying the line "must say exactly what
a host's own registry sweep says". Fourteen copies of a sentence that has to
be identical is not a convention, it is a countdown — and the failure it
produces is the worst one a module can have, because a registration written to
the wrong directory means the host finds nothing and finds it SILENTLY. No
error, no empty container, no address to go looking at. The module simply does
not exist.

So the path is spelled once, in the package both halves already import.

##### Where it is now, and where it was

`~/Library/Application Support/Kehikot/modules` on macOS — the place the
platform keeps an app's own data — and `$XDG_DATA_HOME/kehikot/modules`
(default `~/.local/share/kehikot/modules`) elsewhere. The same directory the
host reads first; see `machineDirs.ts` in the host.

What this package reads from an older registry is a FILE NAME — see
`registerAt.earlier`.

##### `KEHIKOT_MODULES_DIR` is honoured, and that is not a convenience

It is how any of this can be tested. A test that wrote into a person's real
registry would be a test that ADOPTS a module onto their canvas, and the
only way to notice is a container appearing in an app the test never
opened. The host reads the same variable, so a whole second registry is a
directory and an environment variable away.

#### `registerAt`

Say where this module answers.

The filename carries the id — `kehikot.history.json`, not a field inside the
document — because that is what makes the id unforgeable. A host takes the id
from the NAME, so two files claiming one module cannot both exist: the
filesystem already refuses that, and a uniqueness rule enforced by the
filesystem is one nobody has to re-implement. See `server/registrations.ts` in
the host, whose essay this restates deliberately rather than links to.

`dir` is here for the reason every module's `register.ts` gives: the url is
where to TALK to this program and the directory is where to START it, and the
moment a host needs the second is exactly the moment there is no manifest to
read the first from. It has to be a directory rather than a command line — a
string a host handed to a shell would make this file a place to write shell —
and what the host runs inside it is `run.sh`, no arguments.

##### The honest part: this is now written on every start

Every module's `register.ts` opens with an argument this has to answer rather
than delete: registration writes into somebody's home directory and says
"frame this", which is a decision a person makes once, and a start script that
did it quietly would be making that decision on their behalf.

That argument is about ADOPTION and it still stands whole. `bun run register`
is still the act that puts a module on somebody's canvas, still a separate
program, and nothing here is meant to be the first thing that ever writes a
module's file — the plugin that calls this is one a person added to their own
`vite.config.ts`, in their own checkout, which is the same deliberate act
wearing different clothes.

What is genuinely different is RE-STATING a url for a module already in the
registry. The person decided to be framed; they did not decide to be framed at
port 7960 in particular, and after a drift the number in that file is simply
wrong. Leaving it wrong out of respect for the earlier decision respects
nothing: the host sweeps the stale address, finds nothing there, and reports
the module as not running while it is running one port over — with a Start
button that will spawn a second copy. The decision a person made was "frame
this program". Keeping that decision TRUE is what this write is for.

##### Two checkouts, and who wins

If one id is registered from two directories, whoever started last wins — both
`url` and `dir`. That is an answer rather than a shrug: the host frames ONE
program per id, and the one worth framing is the one actually running now.
Refusing to overwrite a differing `dir` would leave the registry naming a
checkout nobody has started, and hand the Start button a directory that is not
where the running server is.

It is still a surprise, so it is never silent: `was` carries whatever the file
said before, and the caller prints it whenever it differs.

#### Inside `registerAt`

Refused here rather than joined. A filename derived from an id is a PATH
     BUILT FROM DATA, and an id can arrive from a manifest that came off a port.
     Same argument `moduleFolder` makes in `project.ts`, for the same reason.

#### `registerAt.earlier`

What this module said last time, under this id: the registration with the `keep` a
     person set.

#### `registerAt.kept`

Everything already in the file that this function does not manage.

This owns exactly two fields: where the module answers, and which checkout
to start. Every other key belongs to whoever wrote the file, and a start
script is not entitled to delete somebody's decision on its way past.

`keep: true` is the one that makes this urgent rather than tidy. It is how
a person tells the host it may NOT stop a module — see the lifecycle essay
in the host, which argues at length that stopping is not the mirror of
starting because it destroys what the program was holding. The terminal
carries it, and a terminal is holding a live shell. Rewriting `{url, dir}`
over that file would have quietly returned the host's permission to kill
it, and nothing anywhere would have said so — the module would keep working
until the day it was reaped mid-command.

So the file is merged, not replaced. Unknown keys survive by default, which
is also what makes a field added to this format later safe from every
module still running the version before it.

#### `readAll`

The whole registration object as it stands on disk, unnarrowed.

`readRegistration` answers what this package UNDERSTANDS — a url and a dir —
and that is the right shape for deciding anything. This answers what is
actually in the file, which is the only shape that can be written back
without losing what nobody here knows about. See `registerAt`.

#### Inside `readRegistration`

`dir` is optional in the host's reading of this file — a module somebody
     starts themselves is an ordinary module — so its absence is not a fault and
     must not turn a real registration into a `null` one.

#### `neighbourPorts`

The ports the OTHER registered modules have claimed.

Read before drifting, and the reason is a failure that would otherwise arrive
a week later with nothing connecting it to its cause. The modules on this
machine sit ten apart — 7820 through 7960 — and a module drifting upward from
7940 walks straight into 7950 if 7950 happens to be free at that second. It IS
free: its owner is not running, which is the normal state of most modules most
of the time. The drifter takes it and registers there. The next person to
press Start on the module that owns 7950 gets a port collision they did not
cause, in a module they did not change, and the program holding their port is
one whose registration says it lives somewhere else entirely.

So a neighbour's stated port is treated as occupied even when nothing is
listening on it. A registration is a claim, and this is the one place in the
system where reading somebody's claim is cheaper than discovering it.

#### Inside `neighbourPorts`

No registry directory yet. The first module on a clean machine is not an
         error, and a drift that refused to happen because nobody had registered
         anything would be a strange first experience.

### `src/serve/neighbours.ts`

#### `readNeighbour`

Another module's manifest, from the registry and the module's own well-known path (1.1.0).

`readRegistration` gives a URL and a directory, and until now the name, what
a module reacts to and where its MCP door is came only from fetching its
manifest by hand. This is that fetch, once: bounded, timed out, parsed with
`manifestSchema`, and refused when the answer carries another id. It writes
nothing. Why it exists, and `listTools` beside it, is in [asking](asking.md).

### `src/serve/plugin.ts`

#### `ServesOptions`

A module's whole port story, as one line in its `vite.config.ts`.

    import { serves } from 'kehikot-module-protocol/serve'
    import { ID } from './manifest.ts'

    plugins: [serves({ id: ID, prefer: 7960 }), doors(), react()]

What that replaces is a number written in three places and true in none of
them: `--port` in `run.sh`, `Number(process.env.PORT ?? 7960)` in
`register.ts`, and whatever the registry file happened to say from the last
time somebody ran the second. Changing a port meant editing two files and
remembering the third. Now the preference is stated once, beside the id, in
the file that already knows both.

##### Why this is a plugin and not a wrapper script

Because of the last step, which is the one that cannot be got right anywhere
else. `run.sh` could claim a port and pass it to Vite; the registration it
then wrote would say the port it ASKED for. Vite is free to answer somewhere
else — that is the entire reason `strictPort` is turned off here — and the gap
between the requested port and the bound one is exactly where a stale
registration comes from. Inside the process, `server.httpServer.address()`
after `listening` is the one number that cannot be wrong, and it is the number
that gets written down.

##### `strictPort: false`, on purpose

`--strictPort` was the only honest thing to do when nothing handled a
collision: a server that silently moved was a server nobody could find. That
is no longer true. The move is decided deliberately before Vite starts, said
out loud, and recorded in the registry the host actually reads — so Vite's own
fallback is now a second net under a first one, catching only the race between
this releasing a probe socket and Vite binding it.

##### `apply: 'serve'`

A production build has no port to claim and no address to register. A plugin
that wrote into somebody's home directory during `vite build` would be a build
with a side effect on a machine it was only compiling for.

#### `ServesOptions.dir`

The directory a host would start this module in.

Defaults to Vite's resolved `root`, which is the checkout — the same
directory `register.ts` derives from its own file location, and for the same
reason: a `dir` taken from `process.cwd()` would record where somebody
happened to be standing.

#### `HttpServerLike`

The shapes this plugin needs from Vite, stated structurally.

This package does not depend on Vite and must not: it is imported by the host,
by module servers, and by a browser bundle through a different entry, and none
of those should acquire a bundler as a transitive dependency to read a
manifest schema. Vite's own `Plugin` is a superset of what is declared here, so
the object below still satisfies `PluginOption` in a module's config with no
cast — and if it ever stops doing so, the module's `tsc` says so, which is the
right place to find out.

#### `preferred`

`PORT` still wins, because the host passes it.

When the host starts a module it spawns `run.sh` with `PORT` set to the port
in the registration — see `server/launch.ts`. Ignoring that would mean a
module the host started at its recorded address preferring a different one and
drifting away from the very place the host is about to look. So the
environment is the preference when it says anything, and the constant beside
the id is the preference when it does not.

#### `anyPort` (2.65.0)

`PORT=0` is any free port. A host that reaches its modules at stable
addresses of its own (the module's frame and program addresses on the host's
port) does not need to know a module's port in advance: it reads the port the
module registers. So with `PORT=0`, `serves` and `run` neither claim nor drift:
they take a port from `MODULE_PORTS` (2.97.0, below) and `registerBound` writes
the port bound. `preferred` still reads 0 as "not a port": a module built
before 2.65.0 that a host hands `PORT=0` takes its preference and the drift
rules, as it always did. That is the fallback.

#### Which port: `MODULE_PORTS` and `free` on every address (2.97.0)

Until 2.97.0, `PORT=0` meant port 0, and the system filled it from its
temporary range (49152–65535 on macOS). That is the same range it hands any
other program that asks for "any port" — a test runner's server, typically
bound to `[::]`. macOS (any BSD) does not count a wildcard bind (`[::]` or
`0.0.0.0`) and another socket's `127.0.0.1` bind on the same number as a
clash, and a connection to `127.0.0.1` goes to the more specific binding. So
the other program was given the module's port, its own requests to
`127.0.0.1:<port>` reached the module, and its tests failed with the module's
"not here". Reproduced with two sockets:

| The module holds | Then another binds | Allowed? | `127.0.0.1` reaches | `::1` reaches |
| --- | --- | --- | --- | --- |
| `127.0.0.1:p` | `[::]:p` | yes | the module | the other |
| `127.0.0.1:p` | `0.0.0.0:p` | yes | the module | — |
| `::1:p` | `[::]:p` | yes | the other | the module |
| `[::]:p` | `[::]:p` | no | — | — |

Nothing a loopback-only server binds keeps a later wildcard bind off its port
(holding `[::]` would, but that is a server on the network). So the rule is
about which ports, and how a port is known to be free:

- **`MODULE_PORTS`** is 20000–21999: below every system's temporary range
  (Linux starts at 32768, macOS and Windows at 49152), so no program asking the
  system for "any port" is ever given one, and clear of the ports modules
  prefer and the host's. `modulePort()` picks the first port of the band, from
  a random place in it, that is free; `PORT=0` binds that (`anyPortOrLeave`).
  A host that hands out ports itself takes them from the same band.
- **`free(port)`** binds and releases the port on `127.0.0.1`, `::1`,
  `0.0.0.0` and `[::]` (`ADDRESSES_A_PORT_IS_FREE_ON`), skipping an address the
  machine does not have. Before, it asked `127.0.0.1` alone, which calls a port
  free that another program holds on `[::]`. `claim`'s drift uses it, so a
  preferred port is held to the same test.

A program that binds `[::]` on a fixed port inside the band after a module took
it still shares the number; that is an ordinary fixed-port clash, not a random
one. Unix domain sockets between the host and its modules (the host proxying)
would remove ports altogether; not done.

#### `check:serving` (2.97.0)

```
bun run check:serving [<module dir> …]      # the bin is kehikot-check-serving
```

From the files alone: a module's own sources (not its tests, dev scripts or
build) must not bind a server or probe a port (`Bun.serve`, `.listen(…)`,
`createServer`) unless the same file takes the port from
`kehikot-module-protocol/serve` or `/run` (`serves`, `run`, `claim`,
`claimOrLeave`, `modulePort`, `anyPortOrLeave`, `free`), and a Vite config must
use `serves()`. A module that binds its own way misses every rule above.

And (2.148.0) package.json's `start` must not run a dev server: `vite` (but not
`vite build`), `next dev`, `webpack serve`, `webpack-dev-server`,
`react-scripts start`, `parcel` (but not `parcel build`), `nodemon`, or `bun`
with `--hot` or `--watch`, however it is put in front of the line (`bunx`, `npx`,
`bun x`, `npm exec`, `PORT=… `) and through any `bun run <script>` it calls
(`startRunsDevServer`). An installed module starts its built page:
`"start": "bun run serve.ts"` (`/run`) with `"build": "bun run build.ts"`
(`/build`); see [ready-built](ready-built.md). A release's ready-built bundle
starts `serve.ts` and nothing else, and a module whose `start` is Vite has none,
so it is installed from git with every dev dependency and runs Node and esbuild
for as long as it is open. `dev` may be Vite; that is what it is for.

#### Inside `serves.config`

Exit 0, not 1. Nothing failed: the thing being asked for exists. A
           non-zero exit here would make `./run.sh` look broken to a person who
           has simply started their module twice, and would make a host's own
           start attempt report a module that cannot run while that module is
           answering on the port named in the sentence below.

           And it EXITS rather than drifting, which is the one place drift is
           refused. A second copy of one module is two stores writing the same
           files, two MCP doors, two committers on one repository, and a host
           framing whichever the registry names. That is not a fallback.

#### Inside `serves.config`

Loud, on stdout, naming both numbers — the port that was wanted and the
         one taken. A drift a person cannot see is a module answering somewhere
         nobody will think to look.

#### Inside `serves.configureServer`

Said every time, and short. It is the answer to "where is this thing"
           for anybody reading the terminal it started in, and after a drift it
           is the only place both numbers appear together.

#### Inside `serves.configureServer`

Whoever started last wins, and the losing entry is named rather than
             overwritten in silence. Two checkouts of one module is the case this
             is for: the registry can only describe one program, and a person who
             sees their other checkout's path scroll past knows immediately which
             one the host is about to frame.

#### `serves.config` and `server.cors`

`serves()` returns `server.cors: false` with the port. A module's page asks
its own origin and needs no cross-origin sharing, and the dev server's own
default answers other origins on this machine. A module whose config sets
`server.cors` itself keeps what it wrote: one framed on an opaque origin has
to say `cors: true`, because its scripts are then fetched in CORS mode with
`Origin: null`. What the doors themselves require of a request is in
[module-plumbing.md](module-plumbing.md#what-a-door-requires-of-a-request-111).

### `src/serve/host.ts` (1.4.0)

#### `hostHasProject`

A module's server is told a folder by its page, and a page's word is not the host's. Before reading
the folder (a file tree, a source listing), the server asks the host: `hostHasProject(path)` is
`GET /host/is-project?path=<absolute>` (`IS_PROJECT_PATH`), whose answer is `{ ok: true, project:
boolean }` (`isProjectResult`). It resolves the host the way every other `/serve` helper does: from
`KEHIKOT_ORIGINS` (then `KEHIKOT_ORIGIN`, then the defaults), keeping the `http(s)` loopback origins and
skipping `tauri:` and the rest. Each origin gets `LIMITS.HOST_ASK_MS` (1500) and the first that says
`project: true` ends it.

It **fails closed**: a relative path, no host answering, a slow one, a refusal (the host answers only its
own page and programs on this machine) and an answer of another shape are all `false`. Never throws. The
route answers a module's server and not a module's page, so call it from the server and nowhere else.
Use it as the gate: `if (!(await hostHasProject(path))) return 403`. It tells whether the host holds the
folder, not whether this module may read inside it; the module still keeps its reads inside the folder.

#### `hostProject` and `resolveDoorProject` (2.3.0)

Since 2.3.0 the host's answer may also carry `id` (the project's `PROJECT_ID`), `movedTo` (the folder is
not a project but is a path a project had; the project is now at this absolute folder), `missing` (the
host holds the project but its folder is not on disk) and `why` (a sentence). `isProjectResult` reads
them; a malformed optional field is dropped rather than failing the answer, and a 2.2 host's answer
still reads.

`hostProject(folder)` returns what was said:

```ts
type HostProject =
  | { project: true; path: string; id?: string }
  | { project: false; movedTo?: string; id?: string; missing?: boolean; why?: string }
```

It asks the same origins in the same order; the first `project: true` ends it, and a `project: false`
naming `movedTo` is kept over a bare one. With no host answering it is `{ project: false, why:
NO_HOST_ANSWERED }`. `hostHasProject(folder)` is `(await hostProject(folder)).project`: a former path is
`false`.

`resolveDoorProject(args | folder)` is the door's helper: it reads `project` through `doorContext`,
follows `movedTo` once to the same id, and answers `{ ok: true, path, id?, movedFrom? }` or `{ ok: false,
reason, why, movedTo? }` with `DOOR_PROJECT_SAYS`'s sentences. What a door does with it is in
[asking.md](asking.md#a-project-that-moved-230).

#### A yes kept (2.21.1)

A door asks for every request it is handed, and a page that polls its server hands it one every few
seconds — two polls every 4 s was thirty asks a minute of the host for one unchanged answer. So
`hostProject` (and with it `hostHasProject` and `resolveDoorProject`) keeps a `project: true` for
`keepMs` (default `LIMITS.HOST_PROJECT_KEEP_MS`, 60 000) and answers it again without asking. It still
follows moves, because what it keeps is tied to the FOLDER the host vouched for, by device and inode:

- **A move is noticed at once.** Renaming or moving a project takes its folder with it, so the path
  then holds nothing, or a different folder: the kept answer does not apply, the host is asked, and it
  says `movedTo`. No minute passes first.
- **The same id named elsewhere drops it.** An answer that puts the project's id at another path, or
  says that id moved, drops what was kept for it.
- **A "no" is never kept**, nor a folder that is not on disk, nor anything when no host answered: a
  project added a moment ago is a project at once, and failing closed stays failing closed.
- **Asks that arrive together share one ask.**
- What can be out of date is a "yes" for a project the person REMOVED from the host while its folder
  stayed put, for at most `keepMs`. A module that hears of that its own way calls
  `forgetHostProjects()`; `keepMs: 0` asks every time.

Kept answers are per `fetch` and per origin list, so a test's fake host starts empty.

#### A project by its name or id (2.134.0)

The host's own door takes a project by its folder, its name or its id; since 2.134.0 a module's door can
too. `hostProjectNamed(named)` is `GET /host/project-named?named=<it>` (`PROJECT_NAMED_PATH`), answered
`{ ok: true, project: true, path, id, name }` or `{ ok: true, project: false, why }`
(`projectNamedResult`). The host is strict — an id, a folder, or a name only one project has, case aside;
never a prefix or a guess — and names one project at most, never the list. It fails closed like
`hostProject`: no answer, an answer of another shape, or a "yes" without an absolute folder is no.

`resolveDoorProject` asks it for anything that is not an absolute folder, and hands back the folder the
host gave (`path`, with `name`): work on that, never on the argument. An absolute folder goes to
`/host/is-project` as before. A host older than 2.134.0 has no such route, so a name is refused as it
was (`DOOR_PROJECT_SAYS.notProject`).

### `src/serve/origins.ts`

#### About `src/serve/origins.ts`

Who may frame a module: the `frame-ancestors` a module's page should send.

##### Why a list

A module used to read one origin and fall back to the
development page at `http://127.0.0.1:4181`. One host, one origin. But the
same module is framed by more than one host on one machine: the development
page on 4181, the desktop app's page on 4170, and the desktop app's own
window, whose origin is `tauri://localhost` (or `http(s)://tauri.localhost`
on some platforms). A module that allows one of them draws blank in the
others, and the only trace is a line in a console nobody has open.

So a host passes every origin it may be framed from, space-separated, in
`KEHIKOT_ORIGINS`, to every module it starts. A module started by hand gets
`DEFAULT_FRAME_ORIGINS`, which is every origin a host on this machine serves
its page from by default.

##### The order things are read in

`KEHIKOT_ORIGINS` (a list), then `KEHIKOT_ORIGIN` (one), then the defaults.
A single origin is honoured as the whole answer rather than added to the
defaults, because somebody who set it meant exactly that host.

##### The same list, told to the page

`doors()` prints `frameOrigins(env, ancestors)` into the page it serves, read
per request like the header, so the page's `connect` answers a greeting from
one of those origins and from nowhere else ([client.md](client.md)). Whoever
may frame the page is whoever may greet it, by construction.

##### `also`: an origin the module itself names

`frameOrigins(env, also)` and `frameAncestors(env, also)` take a second
argument: origins added to whatever the environment said, deduplicated. It is
what `doors({ ancestors })` passes. The call site is a development harness on
a port of its own (references' stub host on 7821), which used to be said by
writing `process.env.KEHIKOT_ORIGINS` from `vite.config.ts`.

### `src/create/index.ts`

#### About `src/create/index.ts`

`bun run create <name>`: a new module, generated from `template/`.

Node-only, like `/serve`, and deliberately not behind any entry point in
`exports`: it is run from a checkout (`bin/create.ts`), never imported by a
module. Every step is its own function so the tests can take them apart.

#### `namesFor`

Everything a module is called, from the one word a person typed.

Narrower than `MODULE_ID` on purpose: the name also becomes a package name,
a directory, a header name and a folder, and a dot in any of those is a
question nobody needs to answer. The id is still checked against the
protocol's own rule, so the two can never disagree.

#### `takenPorts`

The ports already spoken for: every registered module's url, and the
`PREFERRED_PORT` in each registered checkout's `manifest.ts` where one can be
read. A module that is not registered is not visible here, and that is
accepted — the plugin moves a module off a taken port when it starts.

#### `CreateOptions.protocolSource`

What the new module's `kehikot-module-protocol` dependency says, instead of
the GitHub source — e.g. `file:/path/to/this/checkout`. The protocol's own
test uses it so a generated module is tested against the protocol as it is
now, offline.

## The launch secret (2.148.0)

`src/serve/secret.ts`. Loopback fences the machine, not the accounts and programs on it. Another user on the
same Mac, a sandboxed app with network access, a dev container forwarding to the host's loopback: each can
reach `127.0.0.1` and send any header it likes, an `Origin` included. `gate.ts` reads where a request came
from; it cannot tell who sent it. What such a process cannot do is read a file only this account may read, or
the environment of a process this account started. The launch secret is built on exactly that.

**Who holds what.**

| who | holds | how it is sent |
|---|---|---|
| the host | the secret: 32 random bytes per start (`mintLaunchSecret`), in a 0600 file under its machine directory | — |
| a module the host starts | the secret, in `KEHIKOT_LAUNCH_SECRET` (`launchSecret()`) | `Authorization: Bearer …` (`launchHeaders()`) on every program write and MCP call |
| an agent program | the secret, as a header on each door the host hands its session | its MCP client's configured header |
| the person's page | a session cookie derived from the secret (`sessionCookie`): HttpOnly, SameSite=Strict, named per secret | the browser, on every request to 127.0.0.1 (cookies are not kept per port, so every module's frame gets it) |
| a module's page | its process's ticket, printed into `/app` only for a request with the cookie or the secret | `x-module-ticket` on a write, as before |

The page is given the cookie once: whoever started the host and can read its file (the desktop shell, or the
address the host prints) opens the page at `?kehikot-launch=<launchCode(secret)>`; the host checks it
(`sameLaunchCode`), sets the cookie and sends the page to the same address without the code. A page never
holds the secret itself, and nothing a browser sees opens an agent's door.

**A frame on its own name (2.151.0).** A frame on its stable address, `<label>.kehikot.localhost`, is
another host name than the page's `127.0.0.1`, so the page's cookie is never sent to it. Its address
carries a code instead: the host's page, which has the session, is handed each frame address with
`?kehikot-frame=<frameCode(secret, moduleId)>` appended (`withFrameCode`). The code is
`<nonce>.<expiry>.<HMAC(secret, moduleId | nonce | expiry)>`, lives at most a minute (`FRAME_CODE_MS`) and
names the module, so it opens no other module's frame. The doors check it with the module's own copy of
the secret (`frameCodes`: constant-time, each nonce kept in memory until its code expires, so a code is
admitted once), print the ticket into that one page and set the session cookie on the module's own origin
for what the page asks next. A replayed, expired or other module's code is a page without its ticket, as
with no code at all. The code is never logged. No new round trip: it rides on the address the frame loads.

**What the doors hold to it**, when a secret is in force:

- every call to the MCP door — its POSTs and its listening stream — carries the secret, or this process's
  own ticket (a page asking its own `/mcp`); otherwise 401, `refused: 'secret'`, `www-authenticate: Bearer`;
- every write (anything but GET, HEAD, OPTIONS) to a door's path carries the same;
- `/app` is served to anyone, as before, but with the ticket island holding `null` unless the request carried
  the secret or the session cookie (`withholdTicket`). The page then reads no ticket; a write from it is
  refused with `SESSION_REFUSAL` ("Open it from Kehikot"), never with the stale-ticket mark, so it does not
  reload in a loop;
- a page's WebSocket handshake (`socketFence`) carries the cookie or the secret, on top of its `Origin`;
- a module's own `before` door is told `secret` and `session` in `BeforeInfo`, and holds itself to the same.

- every other read (`GET /api/…`, a stream door, the server-pass check) carries the secret, the session
  cookie, or this process's own ticket (2.152.0). The ticket is what a frame's reads carry: the frame is on
  another site than the host page, and a browser that blocks third-party cookies (WKWebView does) never
  sends the cookie its frame code set. `ask` sends the page's ticket on every request it has one for, and
  `follow`/`subscribe` read their stream with `fetch` (`StreamSource`, `EventSource`'s rules: reconnect,
  `retry:`, `Last-Event-ID`) so it carries the ticket too; a module's own `before` door checks
  `BeforeInfo.ticket` against its ticket for a read the same way. Two are not held to any of it, each for a reason: the manifest (shapes only; what a host and a starting
  process read to learn a module is there, before any session exists), and a GET of `/healthz` (says only
  that the process is up and which build; asked by a starting process and by a page on an opaque origin,
  `openHealth`, which have nothing to carry).

A refusal is never a bare 401: a program is told that a door from a saved MCP config is not connected
through Kehikot, and to start the conversation from Kehikot or place it with the agent module's
`/kehikot-here`, whose doors carry the key; a page is told to open it from Kehikot.

**The compatibility window.** Without `KEHIKOT_LAUNCH_SECRET` — a host older than 2.148.0, or a module
started by hand — `launchSecret()` is null and nothing above is asked: a module on 2.148.0 works with an
older host exactly as it did. A module on an older protocol reads neither the variable nor the header, so a
host that mints the secret still works with it, unfenced. Either side can move first; a module is fenced
once it is on 2.148.0 and started by a host that mints the secret. From then, an agent program whose door
registration lacks the header is refused — so the agent modules hand the header on before a host that mints
the secret is released.

## A socket the module fences itself (2.150.0)

`run`'s `sockets.paths` are the page's sockets: `socketFence` holds each handshake to the page's own
`Origin` (and, with the launch secret, its session). A program that is not a page — one speaking the
DevTools protocol, say — sends no `Origin` and is refused there, rightly. For such a client a module
names `sockets.own(request, port)`: asked for a WebSocket handshake on a path NOT in `paths`, after
the `Host` fence (`hostFence`) and before `before`. It answers `null` (not mine: the request goes on),
`{ refused: why }` (a bare 403, `why` to `refused`, never to the caller), or `{ data }` (upgraded; the
same handlers get the socket, told apart by `data`).

It is never a looser `socketFence`. A module that uses it holds the handshake to a secret of its own at
least as strong as the launch secret — 32 random bytes in the path, compared in constant time after a
length check, never logged — and to its own loopback `Host`. The Browser module's DevTools proxy
(`/cdp/<token>`) is the case it was made for. On Vite the same module answers the same handshake on the
HTTP server's `upgrade` event, which a plugin already owns.

## The starting host (2.95.0)

A module a host started belongs to that host. The host says which by putting its own origin in
`KEHIKOT_HOST` when it spawns the module; `startingHost(env)` reads it (from an older host, the first
loopback origin of `KEHIKOT_ORIGINS`). Three rules follow, all in `kehikot-module-protocol/serve`:

- **Ask only that host.** `askedHosts(env)` is the starting host alone when `KEHIKOT_HOST` is set; every
  host question the package asks (`hostPlace`, `hostHasProject`, `askHost`, the passes) goes there. A
  scratch host an agent runs on the same machine is never asked by the person's modules, and a scratch
  module never asks the person's host.
- **Hand only its stable doors.** An agent module writes each session door as `doorUrl(host, id, token)`
  (`<host>/mcp`, `<host>/m/<id>/mcp`), rebuilding whatever it was handed with `stableDoors`. A module's
  own port changes when it restarts onto a taken one; the host's stable address does not, and the host
  holds a request there while the module comes back up. The host's own port can move (the desktop app
  takes 4170, or the next free one up to 4199, when 4170 is taken), so an agent module rewrites its live
  sessions' kept configs at start onto the host that started it.
- **Keep its own files.** Kept files are named with `keptFolderName(token, host)`: a copy of a project
  carries the same conversation tokens, and a scratch host's copy of the module must write beside the
  person's files, never over them.

`doorConfigProblems(config, host)` is the check over a written config; `bun run check:door-config` the
check over a module's sources, run by the shared module CI.
