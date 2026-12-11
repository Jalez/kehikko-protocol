# Release notes

What a person reads about a release — in Kehikot's What's new, under a module's row in the Updates menu, on the
release page — is the release's notes. The person who uses Kehikot asked for this:

> the objective is that the summary offers snappy understanding on what changed with each release of app/module,
> 2-4 words optimal … for each new feature/bug fix/refactor etc.

So every release, Kehikot's and every module's, writes its notes the same way (`src/release-notes.ts`), and the
release is refused when they do not (`kehikot-check-release-notes`).

## The format

```md
Kind: feature

#### New

- **Space runs chart.** Each space's runs, drawn over time, in its own tab.
- **Pinned places.**

#### Fixed

- **Held port on restart.** A module restarted on the port it had, not a new one.
```

- **Each change is a bullet that opens with its headline in bold.** The headline is what What's new and the Updates
  menu show first: 2 to 4 words (`HEADLINE_WORDS.aim`), at most 6 (`.most`). A full stop at its end is fine.
- **The detail is optional**: after the headline, one or two plain sentences, at most 240 characters
  (`NOTE_DETAIL_MOST`). A host shows it only when the person opens that change, wrapped in full, never cut off.
- **Each change has a kind**: the group heading it sits under — `#### Breaking`, `#### New`, `#### Fixed`
  (`NOTE_GROUPS`, in that order) — or, in a file with no group headings, the `Kind:` line, which every bullet then
  shares. A change nobody notices (tests, refactors, docs, how releases are built) is `Kind: none` and releases
  nothing.
- **A module release lists 1 to 5 changes** (`NOTE_CHANGES_MOST`): what a person notices. Kehikot's own notes
  gather one line from each pull request, and are not counted.
- The "For agents" section (docs/asking.md) is for agent sessions, not people, and is not checked here.

## Writing a headline

From the person's side, as a name for the change rather than a sentence about it: "Space runs chart", "Held port on
restart", "Fixed lost starts". No hashes, numbers of pull requests, file or function names, protocol versions, or
hype. If it needs more words, the rest belongs in the detail.

## The check

```sh
kehikot-check-release-notes notes/1.4.0.md            # a module release: 1 to 5 changes
kehikot-check-release-notes --all notes/0.1.90.md     # Kehikot's notes: any number
kehikot-check-release-notes --kind feature --line "**Space runs chart.** Each space's runs…"   # a pull request's line
```

It prints a GitHub annotation at each line it refuses (`::error file=…,line=…::`) and warns at a headline of 5 or 6
words. The release gate every module's workflow uses (Jalez/kehikko-desktop's `notes-gate`) and the host's pull
request check run it.

It also warns at a fix whose words say something new ("can now", "adds", "introduces"): a feature filed as a fix gets a
patch version instead of a minor one and is listed under Fixed instead of New.

## The version follows the kind (semver)

Every Kehikot release — the app, this protocol, every module — takes its version from the largest kind of change in
it, by one rule (`bumpFor`, `SEMVER_RULE`):

| Kind | While 0.x | From 1.0 |
|---|---|---|
| `breaking` | minor (0.7.100 → 0.8.0) | major (1.64.2 → 2.0.0) |
| `feature` | minor (0.7.100 → 0.8.0) | minor (1.64.2 → 1.65.0) |
| `fix` | patch (0.7.100 → 0.7.101) | patch (1.64.2 → 1.64.3) |
| `none` | no release | no release |

```sh
kehikot-check-release-notes --next 0.7.100 --kind feature              # 0.8.0
kehikot-check-release-notes --next 1.64.0 --kind fix --to 1.64.1      # checks a pull request's bump
```

Jalez/kehikko-desktop's version check (every module's and this protocol's CI) and the app's automatic release use
this function.

## Notes written before this format

`parseReleaseNote` still reads them: a bullet with no bold lead has no headline, and its whole text is its detail.
A host shows such a line whole, wrapped, never cut off.
