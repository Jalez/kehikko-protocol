/** The package says its own version (`version.feature`). */
import { join } from 'node:path'

import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

const ROOT = join(import.meta.dir, '..', '..')

/** The package's two public entries, `.` and `./serve`, from the source or from the committed build. */
const ENTRIES = {
  source: ['src/index.ts', 'src/serve/index.ts'],
  build: ['dist/index.js', 'dist/serve/index.js'],
} as const

function same(what: string, said: string | undefined, version: string): void {
  if (said !== version) throw new Error(`${what} is ${said}, package.json's version is ${version}`)
}

export const versionSteps = defineSteps<World>((define) => {
  define("the package's {word}, as a consumer imports it", async (world, copy) => {
    const paths = ENTRIES[copy as keyof typeof ENTRIES]
    if (!paths) throw new Error(`no copy of the package called ${copy}`)
    const [main, serve] = await Promise.all(paths.map((path) => import(join(ROOT, path))))
    world.said = { PACKAGE_VERSION: main.PACKAGE_VERSION, protocol: serve.establishBuild({ version: '1.0.0', commit: null }).protocol }
  })
  define("its PACKAGE_VERSION is package.json's version", (world) => same('PACKAGE_VERSION', world.said?.PACKAGE_VERSION, world.version))
  define("a module's build stamp names package.json's version as its protocol", (world) => same("the build stamp's protocol", world.said?.protocol, world.version))
})
