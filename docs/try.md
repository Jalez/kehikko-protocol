# Trying a branch (2.165.0)

A person reviewing a change wants to see the app as that branch has it, beside their own, without
touching their own data and without disturbing anybody else working on another branch. Two things make
that possible without any module naming any app, and without any app naming any module:

## The scratch locations

`SCRATCH_LOCATIONS` lists every environment variable that moves a place on this computer where a
Kehikot host, its modules or an agent CLI keeps state: `HOME`, the XDG folders, Claude Code's
configuration, and every `KEHIKOT_*` machine location a host has (its registry, its database, its
installs, its logs, its caches). `scratchEnv(root, from)` is the environment of a run on scratch:

- every location under `root` (`<root>/home`, `<root>/kehikot/modules`, `<root>/kehikot/frame.sqlite`, …);
- `SCRATCH_SWITCHES`: no official module list, no update feed, no app protocols read from the network;
- without what `scratchDrops` leaves behind: every `KEHIKOT_*` and `KEHIKKO_*` variable of whoever
  started it (the wiring between the person's own host and its modules — its origins, its address, a
  server pass, a place token), an agent session's id, and tracker tokens.

`scratchFolders(root)` names the folders to make first. A second Kehikot host started on scratch
registers nothing on the person's canvas, writes no row in their database and changes nothing of their
agent's setup. A location a host adds belongs in this list (and in the host's `test/setup.ts`).

## The recipe

`.kehikot/try/recipe.json` (`TRY_RECIPE_FILE`) in the app's own repository, committed, so it travels
with the branch; or, for a repository that ignores `.kehikot/` as a whole, `kehikot.try.json` at its root
(`TRY_RECIPE_FILES`, 2.169.0, read in that order): a pull request that changes how the app starts carries its own recipe. Read with
`tryRecipeSchema`:

```json
{
  "version": 1,
  "install": ["bun install --frozen-lockfile"],
  "processes": [
    { "name": "api", "start": "bun run server/server.ts", "port": "PORT", "ready": "/host/health" },
    { "name": "web", "start": "bunx vite --host 127.0.0.1 --port \"$PORT\" --strictPort", "env": { "HOST_PORT": "{port:api}" } }
  ],
  "views": [{ "name": "App", "process": "web", "path": "/" }],
  "data": []
}
```

- `install`: run in order from the root, with the person's own environment (so the package manager's
  cache is used), before anything starts; again only when the checkout moves.
- `processes`: started in order. Each takes its port from `port` (default `PORT`), which the starter
  fills with a port it leased; `env` may name earlier processes' ports and origins (`{port:api}`,
  `{origin:api}`), the run's scratch folder (`{scratch}`) and the checkout (`{root}`). `ready` is a path
  that answers once the process is up. Every process runs on scratch (`scratchEnv`).
- `views`: the pages that show the app, by process and path. None: the first process at `/`.
- `paths` on a view (2.189.0): the files that view shows the work of, as globs from the repository's root (`*` within
  one part of a path, `**` across parts, `?` one character; at most `TRY_LIMITS.VIEW_PATHS`). A starter that knows a
  change's files may open only the views one of them concerns (`tryPathMatches`). A view without `paths` concerns
  every change, and when no view's globs match any changed file the starter opens every view, never none:

```json
"views": [
  { "name": "App", "process": "web" },
  { "name": "Inbox", "process": "web", "path": "/?inbox", "paths": ["src/canvas/Inbox*.tsx", "server/inbox/**"] }
]
```
- `data`: variables naming the app's own data folders, each pointed at a folder of that name under the scratch.
- `cache` (2.169.0): variables naming a build cache (`TURBO_CACHE_DIR`), each pointed at a folder shared by every try
  of the repository, like the package manager's cache: a second try does not rebuild the first's work.
- `files` (2.169.0): files a person needs to find (first-run admin credentials), each a `name` and a `path` under
  `{scratch}/` or `{root}/`. A starter shows one only on the person's press.
- `within`: for an app only seen inside another (a Kehikot module inside a host), that app's repository and
  ref (default `main`). It is started first from its own recipe on the same scratch, and its processes are
  `within.<name>` in placeholders and views:

```json
{
  "version": 1,
  "install": ["bun install --frozen-lockfile"],
  "within": { "repo": "Jalez/kehikko", "ref": "main" },
  "processes": [
    { "name": "module", "start": "bunx vite --host 127.0.0.1 --port \"$PORT\" --strictPort", "env": { "KEHIKOT_ORIGINS": "{origin:within.web}" } }
  ],
  "views": [{ "name": "In Kehikot", "process": "within.web" }, { "name": "Page alone", "process": "module", "path": "/app" }]
}
```

## Leasing a port

A work queue that leases dev-server slots says how in its `work.queue` descriptor: `lease`, a shell line
with `{command}` (and optionally `{label}`) where the consumer puts the shell-quoted command. The command
runs with the leased port in `PORT`; the line lasts as long as the server, and ending it releases the slot.
A starter reads it with `services.find { service: 'work.queue' }` and never names the queue.

2.170.0: a line may carry `{ports}` (how many ports one lease holds; the command gets `PORT`, `PORTS` and
`PORT_1` … `PORT_<n>`) and `{person}` (filled with the descriptor's `personFlag` on the person's own press, so
the lease is theirs and not held to the provider's limit for agents). A try then takes ONE lease for all its
processes. Fill a line with `leaseLineFor`.
