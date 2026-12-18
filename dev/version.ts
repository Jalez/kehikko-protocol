/**
 * `PACKAGE_VERSION` (src/build.ts) is `package.json`'s version, written in by the build.
 *
 *   bun dev/version.ts          # first step of `bun run build`: writes package.json's version into src/build.ts
 *   bun dev/version.ts --check  # fails when they differ, or PROTOCOL moved outside a breaking release (CI, before the build)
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
import { spawnSync } from 'node:child_process'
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

if (process.argv.includes('--check')) protocolMovesOnlyWhenBreaking(version)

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

/**
 * `PROTOCOL` (src/constants.ts) moves only in a breaking release (was the "PROTOCOL is still 2" of 80 version tests,
 * test/v2-1.test.ts to test/v2-118.test.ts). It is the number a module and a host refuse each other over: a module built against one
 * number is incompatible with every other, so raising it in a feature or a fix would refuse every module released.
 * Against the newest `v*` tag: when PROTOCOL there is not PROTOCOL here, the CHANGELOG entry of package.json's
 * version says `Kind: breaking`. Without the tags (a shallow clone) it cannot tell, and fails in CI.
 */
function protocolMovesOnlyWhenBreaking(version: string): void {
  const git = (...args: string[]) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', timeout: 10_000 })
  const tag = git('tag', '--list', 'v*', '--sort=-v:refname').stdout?.split('\n').find((one) => /^v\d+\.\d+\.\d+$/.test(one))
  if (!tag) {
    console.error('dev/version.ts: no v* tag in this clone, so whether PROTOCOL moved cannot be told (fetch the tags).')
    if (process.env.CI) process.exit(1)
    return
  }
  const protocolIn = (text: string) => /^export const PROTOCOL = (\d+)$/m.exec(text)?.[1]
  const was = protocolIn(git('show', `${tag}:src/constants.ts`).stdout ?? '')
  const now = protocolIn(readFileSync(join(ROOT, 'src', 'constants.ts'), 'utf8'))
  if (now === undefined) {
    console.error('dev/version.ts: src/constants.ts has no line `export const PROTOCOL = <n>`.')
    process.exit(1)
  }
  if (was === undefined || was === now) return
  const entry = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8').split(/^## /m).find((part) => part.startsWith(`${version} `))
  const kind = entry ? /^Kind: (\w+)/m.exec(entry)?.[1] : undefined
  if (kind !== 'breaking') {
    console.error(`dev/version.ts: PROTOCOL is ${now}, and was ${was} at ${tag}; it moves only in a breaking release, and ${version}'s CHANGELOG entry says ${kind ? `Kind: ${kind}` : 'no Kind'}. Put PROTOCOL back, or make the release breaking.`)
    process.exit(1)
  }
}
