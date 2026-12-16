import { afterEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

import { launchDir, launchKeyOf, registryDir } from '../src/serve/index.js'

/*
 * 2.181.3. A module's test preload points `HOME` at a scratch folder (every agent module's `test/setup.ts` does), and
 * still its launch-secret test read the person's REAL key file: Bun's `os.homedir()` reads `HOME` once, when the
 * process starts, so a preload that moves it later moves nothing, and a resolver called with an env of its own (no
 * `HOME` in it) fell back to `homedir()` — the real `~/Library/Application Support/Kehikot/launch/4170`. The home
 * folder now comes from the env given, else the process's `HOME` as it is now, else `homedir()`.
 */

const was = process.env.HOME
let scratch = ''

afterEach(() => {
  if (was === undefined) delete process.env.HOME
  else process.env.HOME = was
  if (scratch) rmSync(scratch, { recursive: true, force: true })
  scratch = ''
})

function homeMoved(): string {
  scratch = mkdtempSync(join(tmpdir(), 'home-follows-'))
  process.env.HOME = scratch
  return scratch
}

describe('a home moved after the process started', () => {
  test('the launch folder follows it, for an env that names no home', () => {
    const home = homeMoved()
    for (const platform of ['darwin', 'linux']) {
      const dir = launchDir({}, platform)
      expect(dir.startsWith(home)).toBe(true)
      expect(dir.startsWith(homedir())).toBe(homedir().startsWith(home))
    }
  })

  test('the registry follows it too', () => {
    const home = homeMoved()
    expect(registryDir({}).startsWith(home)).toBe(true)
  })

  test('no key is read from the real machine: an empty moved home has none', () => {
    homeMoved()
    expect(launchKeyOf('http://127.0.0.1:4170', {})).toBeNull()
  })

  test('an env that names its own home, or its own folder, still wins', () => {
    homeMoved()
    expect(launchDir({ HOME: '/elsewhere' }, 'darwin')).toBe('/elsewhere/Library/Application Support/Kehikot/launch')
    expect(launchDir({ KEHIKOT_LAUNCH_DIR: '/given' }, 'darwin')).toBe('/given')
    expect(registryDir({ KEHIKOT_MODULES_DIR: '/given-modules' })).toBe('/given-modules')
  })
})
