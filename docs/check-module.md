# `kehikot-check-module` (2.206.0)

The checks every module owes, in one command its CI runs:

```
bunx kehikot-check-module [--official <file or url>] [<module dir> …]
```

With no directory, the one it is run in. It prints `ok` or `FAIL` for each module, a line for each failure (`!`), each
warning (`~`) and each note, and exits 1 on a failure; a warning never fails it. It runs with Bun, from the module's own `node_modules`, and imports the
module's manifest files (`manifest.ts`, then `doors.ts`) as `kehikot-check-parts` does. Shared module CI
(Jalez/kehikko-desktop `module-ci.yml`) runs it on every module pull request.

## Why one command

A module's unit tests held most of these until they were deleted for scenarios, and every module held its own copy,
some of them none. Each part below is one a module lost; held here, they hold for every module the same way, and a
module that pins a newer protocol gets the newer rules.

## The parts

| part | fails when | the work |
|---|---|---|
| manifest | a manifest the module builds does not parse, or `manifestSchema` would drop a field it declares (help, intro, agentSays and absentSays, events, holds, services, guards, agentSessions, a field this protocol does not know) or entries of a list | `module-manifest.ts` |
| uses | `declares.uses` names something not in `CAPABILITY_NAMES`, or a capability twice | `module-manifest.ts` |
| icon | the icon is not a key of `MODULE_ICONS` (no icon is a note) | `module-manifest.ts` |
| port | `PREFERRED_PORT` (exported by `manifest.ts`) is not a multiple of ten | `module-manifest.ts` |
| help | help does not parse within `HELP_LIMITS`, or has no sections (no help is a note) | `module-manifest.ts` |
| intro | `intro.json` is over `INTRO_FILE_BYTES`, is not an introduction, or is not the manifest's intro | `module-manifest.ts` |
| version | the manifest's version is not `package.json`'s | `module-manifest.ts` |
| skills | a declared skill's name is not a skill name, or its `plugin/skills/<name>/SKILL.md`, filled at `{{origin}}`, `{{version}}` and each `*_SLOT` its `skills.ts` exports, leaves a `{{…}}` (curl's own `--variable`s aside) or has a `skillTextIssue` | `module-skills.ts` |
| services | a declared descriptor does not parse, or names a tool its door does not list (a door is listed from the files that define `inputSchema`) | `module-skills.ts` |
| coupling | its code (outside comments), the manifest it serves, its skills or intro name another official module: its id (`kehikot.<x>`, `roadmap.<x>`), its folder (`.kehikot/<x>`), its door (`mcp__<x>__`) or "the <Name> module". The same in a comment (`//`, `/* */`, `#`), the README or docs is a warning (`~`) | `module-coupling.ts` |
| page | the page's import graph, from `index.html`'s module script or `src/main.tsx`, reaches a `node:` or `bun:` module or a Node built-in, or holds two copies of the protocol's mailbox | `module-page.ts` |
| storage | a line of its own files keeps data outside `<project>/.kehikot/<module>/`: a `data/` folder beside the program, a path under the home folder, a write anchored where the program is | `module-storage.ts` |
| rows | `kehikot.rows.json` is not what `dev/rows.ts` makes (its `rows`, `rowsStates()` or `rowsText()`, or its `--check`) | `module-rows.ts` |

The checker uses TypeScript from the module development install to read local bindings.
For `Object.keys(TOOLS).map(name => ({ name, inputSchema: … }))` it counts the literal keys
of that registry. For exact `#` package imports it follows browser conditions in declaration order.
Calls bound to a local `const require = process.getBuiltinModule("module").createRequire(import.meta.url)`
belong to the Node loader. An ordinary require elsewhere in that file still adds a page dependency.

## The other modules

Coupling is judged against the modules the host vouches for: its published list
(`https://raw.githubusercontent.com/Jalez/kehikko/main/modules.json`, `OFFICIAL_LIST_URL`), retired ones included,
kept six hours in a temp folder, the last good copy used when it cannot be read. `--official` reads a file or another
URL instead. A module's own id is its own. An extension's format (`kehikot.notifications@1`) is the protocol's, not a
module. Scenarios, visual fixtures and tests are not read: they stand a host up with other modules in it.

Code is held strictly: a module that spells another's id, folder or door in what it runs is coupled to it. Words
for people are not: a comment that says where a rule came from, or a README that compares the module with another,
is a warning to change, and does not fail the module.

A line that has to name another module says why, on it or the line above:

```ts
// kehikot-check-module: allow <reason>
```

Use it for a deliberate case, as the storage check's `kehikot-storage: allow` is used; a module reaches another
through what the protocol offers (services, skill needs, `provides`), so a name is almost always a coupling.

## The storage boundary

The rule of the host's `check:storage` (Jalez/kehikko `dev/storage-boundary.ts`) for one module, so it holds in the
module's CI and not only on a machine with the host: the same rules and the machine places the host allows a module
(Kehikot's Application Support and Caches folders, Claude Code's `~/.claude*`, `~/.agents/skills`, the logs folder,
temporary folders), and `kehikot-storage: allow <reason>` for a one-off.
