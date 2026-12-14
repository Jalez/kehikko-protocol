import { afterEach, describe, expect, test } from 'bun:test'
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { launchKeyOf, mintLaunchSecret } from '../src/serve/index.js'

/* 2.178.0: the key a program carries — the one it was started with, else the host's file when that is this account's alone. */

const ORIGIN = 'http://127.0.0.1:4170'
let dir = ''

function kept(secret: string, fileMode = 0o600, dirMode = 0o700): Record<string, string> {
  dir = mkdtempSync(join(tmpdir(), 'launch-key-'))
  const launch = join(dir, 'launch')
  mkdirSync(launch, { mode: dirMode })
  chmodSync(launch, dirMode)
  writeFileSync(join(launch, '4170'), `${secret}\n`, { mode: fileMode })
  chmodSync(join(launch, '4170'), fileMode)
  return { KEHIKOT_LAUNCH_DIR: launch }
}

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true })
  dir = ''
})

describe('launchKeyOf', () => {
  test('the secret the program was started with comes first', () => {
    const started = mintLaunchSecret()
    const env = { ...kept(mintLaunchSecret()), KEHIKOT_LAUNCH_SECRET: started }
    expect(launchKeyOf(ORIGIN, env)).toBe(started)
  })

  test('else the host’s file for that port, trimmed', () => {
    const secret = mintLaunchSecret()
    expect(launchKeyOf(ORIGIN, kept(secret))).toBe(secret)
    expect(launchKeyOf('http://127.0.0.1:4180', { KEHIKOT_LAUNCH_DIR: join(dir, 'launch') })).toBeNull()
  })

  test('never a file others could read or a folder others could open, nor a value that is not a secret', () => {
    expect(launchKeyOf(ORIGIN, kept(mintLaunchSecret(), 0o644))).toBeNull()
    rmSync(dir, { recursive: true, force: true })
    expect(launchKeyOf(ORIGIN, kept(mintLaunchSecret(), 0o600, 0o755))).toBeNull()
    rmSync(dir, { recursive: true, force: true })
    expect(launchKeyOf(ORIGIN, kept('short'))).toBeNull()
  })

  test('nothing without a file, and nothing for an origin that is not this machine’s', () => {
    expect(launchKeyOf(ORIGIN, { KEHIKOT_LAUNCH_DIR: '/nowhere/launch' })).toBeNull()
    expect(launchKeyOf('http://example.com:4170', kept(mintLaunchSecret()))).toBeNull()
    expect(launchKeyOf(null, {})).toBeNull()
  })
})
