/**
 * The manifests real modules served (was test/v2-22.test.ts, "needsOf, on the manifests real modules serve", with its
 * fixtures): eight of them, as Claude, Monitor, Factory, Journeys, Terminal, Review, Checklist and Paper served them
 * at 2.22.0, kept in `dev/fixtures/manifests/`. A module already released keeps serving its manifest; every later
 * version of this package still has to read it, and still has to find that it fits.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { fitOf, manifestSchema } from '../../src/index.ts'
import type { Guard } from './guard.ts'

const DIR = join(import.meta.dir, '..', 'fixtures', 'manifests')
const REAL = ['checklist', 'claude', 'factory', 'journeys', 'monitor', 'paper', 'review', 'terminal']

export const manifestsGuard: Guard = {
  name: 'released manifests still parse',
  replaces: 'test/v2-22.test.ts and test/fixtures/manifests',
  check() {
    const wrong: string[] = []
    const found = readdirSync(DIR).filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).sort()
    if (found.join() !== REAL.join()) wrong.push(`dev/fixtures/manifests holds ${found.join(', ')}; it keeps the eight: ${REAL.join(', ')}.`)
    for (const name of found) {
      const raw: unknown = JSON.parse(readFileSync(join(DIR, `${name}.json`), 'utf8'))
      const parsed = manifestSchema.safeParse(raw)
      if (!parsed.success) {
        wrong.push(`${name}.json no longer parses: ${parsed.error.issues.slice(0, 3).map((one) => `${one.path.join('.')}: ${one.message}`).join('; ')}`)
        continue
      }
      const fit = fitOf(raw)
      if (fit.fit !== 'fits') wrong.push(`${name}.json no longer fits this package: ${fit.fit}.`)
    }
    return wrong
  },
}
