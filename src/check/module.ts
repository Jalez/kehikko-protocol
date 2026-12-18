import { realpathSync } from 'node:fs'
import { resolve } from 'node:path'

import { couplingSaid, officialModules } from './module-coupling.js'
import {
  helpFailures,
  iconSaid,
  introFailures,
  manifestsBuilt,
  portFailures,
  strictFailures,
  usesFailures,
  versionFailures,
} from './module-manifest.js'
import { pageSaid } from './module-page.js'
import { rowsDrift } from './module-rows.js'
import { servicesSaid, skillsSaid } from './module-skills.js'
import { storageFailures } from './module-storage.js'
import { sourcesOf } from './parts.js'

/**
 * 2.206.0. `kehikot-check-module [--official <file or url>] [<module dir> …]`: the checks every module owes, in one
 * command its CI runs. The manifest it serves read strictly (nothing it declares dropped), its capabilities, icon,
 * port, help, intro, skills, services and version; that it names no other official module; that its page reaches
 * nothing a browser lacks and holds one mailbox; that it stores nothing outside `<project>/.kehikot/<module>/`; and
 * that its rows file is what its page declares. Each part is a file of its own beside this one. Node-only, run with
 * Bun; it imports the module's manifest files, as `check:parts` does. Design notes: docs/check-module.md.
 */

/** What one module came to: by part, what fails it, and what a person might want to look at. */
export interface ModuleCheck {
  module: string
  failures: { part: string; said: string }[]
  /** What does not fail it, but a person should change (a comment or the README naming another module). */
  warnings: { part: string; said: string }[]
  notes: { part: string; said: string }[]
}

type Said = { failures: string[]; notes: string[]; warnings?: string[] }
const failing = (failures: string[]): Said => ({ failures, notes: [] })

/** Every part of the check over one module directory. */
export async function checkWholeModule(dir: string, options: { official?: string } = {}): Promise<ModuleCheck> {
  const at = realpathSync(resolve(dir))
  const check: ModuleCheck = { module: at, failures: [], warnings: [], notes: [] }
  const add = (part: string, said: Said) => {
    for (const one of new Set(said.failures)) check.failures.push({ part, said: one })
    for (const one of new Set(said.warnings ?? [])) check.warnings.push({ part, said: one })
    for (const one of new Set(said.notes)) check.notes.push({ part, said: one })
  }
  const built = await manifestsBuilt(at)
  add('manifest', { failures: [], notes: built.notes })
  const served = built.reads.at(-1)
  if (!served) {
    add('manifest', failing(['no manifest was built: manifest.ts (or doors.ts) builds none with manifestSchema.']))
    return check
  }
  check.module = typeof served.raw.id === 'string' ? served.raw.id : at
  const raw = served.raw
  add('manifest', failing(strictFailures(built.reads)))
  add('uses', failing(usesFailures(raw)))
  add('icon', iconSaid(raw))
  add('port', portFailures(built.exported))
  add('help', helpFailures(raw))
  add('intro', failing(introFailures(at, raw)))
  add('version', failing(versionFailures(at, raw)))
  add('skills', await skillsSaid(at, raw))
  const code = sourcesOf(at)
  add('services', servicesSaid(raw, code))
  const official = await officialModules(options.official)
  if (official) add('coupling', { ...couplingSaid(at, check.module, raw, code, official), notes: [] })
  else add('coupling', { failures: [], notes: ['The official module list could not be read: whether it names another module is not checked.'] })
  add('page', pageSaid(at))
  add('storage', failing(storageFailures(at)))
  add('rows', await rowsDrift(at))
  return check
}

/** What the command prints for one module. */
export function saidModule(check: ModuleCheck): string {
  return [
    `${check.failures.length ? 'FAIL' : 'ok  '}  ${check.module}`,
    ...check.failures.map((one) => `      ! ${one.part}: ${one.said}`),
    ...check.warnings.map((one) => `      ~ ${one.part} (warning): ${one.said}`),
    ...check.notes.map((one) => `        ${one.part}: ${one.said}`),
  ].join('\n')
}
