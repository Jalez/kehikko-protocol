/**
 * The protocol's own scenarios (`behaviour/*.feature`), played by its own Gherkin runner (`src/testing/gherkin.ts`).
 * Run on the committed tree, before the build writes anything: `bun run test`. The steps are in `behaviour/steps/`.
 */
import { describe, test } from 'bun:test'
import { readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

import { runFeatures } from '../src/testing/gherkin.ts'
import { decisionSteps } from './steps/decision.ts'
import { createSteps } from './steps/create.ts'
import { releasedSteps } from './steps/released.ts'
import { versionSteps } from './steps/version.ts'
import { vouchSteps } from './steps/vouch.ts'
import { objectiveSteps } from './steps/objective.ts'
import { mergeSteps } from './steps/merges.ts'
import { runSteps } from './steps/runs.ts'
import { agentRoleSteps } from './steps/agent-role.ts'
import { footerMenuSteps } from './steps/footer-menu.ts'
import { smokeSteps } from './steps/smoke.ts'
import type { World } from './world.ts'

const ROOT = join(import.meta.dir, '..')

const features = readdirSync(import.meta.dir)
  .filter((name) => name.endsWith('.feature'))
  .map((name) => ({ file: `behaviour/${name}`, text: readFileSync(join(import.meta.dir, name), 'utf8') }))

runFeatures<World>({
  features,
  steps: [...decisionSteps, ...versionSteps, ...releasedSteps, ...createSteps, ...vouchSteps, ...footerMenuSteps, ...objectiveSteps, ...mergeSteps, ...runSteps, ...agentRoleSteps, ...smokeSteps],
  runner: { describe, test },
  /* Making a module installs a real dependency tree. */
  timeout: 300_000,
  world: async () => {
    const world: World = {
      version: JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).version,
      said: null,
      released: null,
      read: [],
      made: null,
      scratch: [],
      restore: [],
      end: async () => {
        for (const undo of world.restore.splice(0)) undo()
        for (const dir of world.scratch.splice(0)) rmSync(dir, { recursive: true, force: true })
      },
    }
    return world
  },
})
