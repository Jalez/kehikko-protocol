/**
 * `PACKAGE_VERSION` (src/build.ts) is `package.json`'s version, written in by the build.
 *
 *   bun dev/version.ts          # first step of `bun run build`: writes package.json's version into src/build.ts
 *   bun dev/version.ts --check  # fails when they differ (CI, before the build can write it)
 *
 * ## Why
 *
 * A host built with this package says `PACKAGE_VERSION` as ITS module protocol: to modules, in the
 * Updates menu, and to `fitOf` / `meetsProtocol` when it decides what it can run. The constant was
 * held to `package.json` by a unit test; that test went with the others in 2.198.0 (#288), the
 * constant stayed at 2.197.0 through 2.204.0, and Kehikot 0.28.2 — built with 2.202.0 — told people
 * a module "needs Kehikot 0.28.2 or later (you have 0.28.2)". The build writes it now, so a bump
 * cannot leave it behind, and CI refuses a commit where the two differ, so the committed source
 * and dist/ are never the stale one either.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '..')
const FILE = join(ROOT, 'src', 'build.ts')
const LINE = /^export const PACKAGE_VERSION = '([^']*)'$/m

const version: unknown = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version
if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`dev/version.ts: package.json's version is not X.Y.Z: ${JSON.stringify(version)}`)
  process.exit(1)
}

const source = readFileSync(FILE, 'utf8')
const said = LINE.exec(source)?.[1]
if (said === undefined) {
  console.error(`dev/version.ts: src/build.ts has no line \`export const PACKAGE_VERSION = '…'\``)
  process.exit(1)
}

if (said !== version) {
  if (process.argv.includes('--check')) {
    console.error(`dev/version.ts: PACKAGE_VERSION in src/build.ts is ${said}, package.json is ${version}. Run \`bun run build\` and commit src/ and dist/.`)
    process.exit(1)
  }
  writeFileSync(FILE, source.replace(LINE, `export const PACKAGE_VERSION = '${version}'`))
  console.log(`dev/version.ts: PACKAGE_VERSION ${said} → ${version}`)
}
