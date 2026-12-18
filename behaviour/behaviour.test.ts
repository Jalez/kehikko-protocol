/**
 * The protocol's own scenarios (`behaviour/*.feature`), played by its own Gherkin runner (`src/testing/gherkin.ts`).
 * Run on the committed tree, before the build writes anything: `bun run test`.
 */
import { describe, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { runFeatures, type GherkinWorld, type StepDefinition } from '../src/testing/gherkin.ts'

const ROOT = join(import.meta.dir, '..')

/** The package's two public entries, `.` and `./serve`, from the source or from the committed build. */
const ENTRIES = {
  source: ['src/index.ts', 'src/serve/index.ts'],
  build: ['dist/index.js', 'dist/serve/index.js'],
} as const

interface World extends GherkinWorld {
  version: string
  said: { PACKAGE_VERSION: string; protocol: string } | null
}

const steps: StepDefinition<World>[] = [
  {
    pattern: "the package's {word}, as a consumer imports it",
    run: async (world, copy) => {
      const paths = ENTRIES[copy as keyof typeof ENTRIES]
      if (!paths) throw new Error(`no copy of the package called ${copy}`)
      const [main, serve] = await Promise.all(paths.map((path) => import(join(ROOT, path))))
      world.said = { PACKAGE_VERSION: main.PACKAGE_VERSION, protocol: serve.establishBuild({ version: '1.0.0', commit: null }).protocol }
    },
  },
  {
    pattern: "its PACKAGE_VERSION is package.json's version",
    run: (world) => same('PACKAGE_VERSION', world.said?.PACKAGE_VERSION, world.version),
  },
  {
    pattern: "a module's build stamp names package.json's version as its protocol",
    run: (world) => same("the build stamp's protocol", world.said?.protocol, world.version),
  },
]

function same(what: string, said: string | undefined, version: string): void {
  if (said !== version) throw new Error(`${what} is ${said}, package.json's version is ${version}`)
}

const features = readdirSync(import.meta.dir)
  .filter((name) => name.endsWith('.feature'))
  .map((name) => ({ file: `behaviour/${name}`, text: readFileSync(join(import.meta.dir, name), 'utf8') }))

runFeatures<World>({
  features,
  steps,
  runner: { describe, test },
  world: async () => ({
    version: JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version,
    said: null,
    end: async () => {},
  }),
})
