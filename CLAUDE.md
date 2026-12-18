# kehikot-module-protocol — notes for agents

The shapes a Kehikot host and its modules agree on. README.md says what is in
it, PACKAGING.md why `dist/` is committed (CI fails when it differs from what
the source builds), CHANGELOG.md what each version added.

## Behaviour is tested end to end

- What the protocol does is tested by end-to-end scenarios against real modules and the host (and, in an
  agent module, the shared conformance this package ships in `src/testing/`). There are no unit or
  integration tests: new behaviour comes with its scenario.
- The protocol's own scenarios are `behaviour/*.feature`, played by its own runner (`src/testing/gherkin.ts`)
  in `behaviour/behaviour.test.ts`: `bun run test`, run by CI on the committed tree before the build.
- What keeps the build and the tables honest is not behaviour: `dev/guards.ts` (each guard in `dev/guards/`, naming
  the deleted test it took over from) and `bun dev/version.ts --check`, both run by CI before the build. A new table,
  limit or frozen list gets its guard there, never a unit test. `*_FIELD_SINCE` tables `satisfies` the shapes they
  date, so the typecheck holds their field names.
- There is no `test/` here. `src/testing/` is shipped library code that modules' tests import, and
  `bin/check-*.ts` with `src/check/` are the check scripts; `template/` makes a module with no unit tests.

## Releasing

A version is an annotated `vX.Y.Z` tag on `main`; consumers install the tag
(`#vX.Y.Z`). Nobody tags by hand.

1. In the PR: bump `version` in `package.json`, add the `## X.Y.Z — <date>`
   entry at the top of CHANGELOG.md (and the row in README.md's table),
   rebuild `dist/`. The entry's first line is its kind, and the version
   follows it (semver; CI's `version-kind` step fails a mismatch):
   `Kind: breaking` (something removed or changed incompatibly; `PROTOCOL`
   moves) → next major; `Kind: feature` (additive) → next minor;
   `Kind: fix` → next patch. A CI- or docs-only change bumps nothing.
   The rule is `bumpFor` in `src/release-notes.ts`, the one every Kehikot
   release follows (while 0.x a breaking change or a feature moves the minor);
   change it there and nowhere else (docs/release-notes.md).
2. Merge. On the push to `main`, `.github/workflows/ci.yml` runs its checks and
   then the `tag` job (`Jalez/kehikko-desktop/.github/actions/tag-on-merge`,
   with `changelog: CHANGELOG.md`): when the version is newer than every `v*`
   tag and the CHANGELOG has its entry, it creates `vX.Y.Z` on the pushed
   commit. Same version: nothing. Newer without the entry, or older: the run
   fails and says so.
3. Then pin consumers to the new tag in their own PRs (the host's
   `package.json`, modules as they need it).

Runs on `main` are never cancelled by a newer push (they may be tagging). The
tag ruleset "release tags are the owner's" lets GitHub Actions (Integration
15368) through for this; only the owner (admin) may push `v*` tags otherwise.
