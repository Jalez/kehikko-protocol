import { describe, expect, test } from 'bun:test'

import { launchDir, launchSecretFile } from '../src/serve/index.js'

/* 2.153.0: where a host keeps its launch secret, one file per port, for a program not started with it. */

describe('launchSecretFile', () => {
  test('one file per host port under the machine directory, on each platform', () => {
    expect(launchSecretFile('http://127.0.0.1:4170', { HOME: '/Users/a' }, 'darwin')).toBe('/Users/a/Library/Application Support/Kehikot/launch/4170')
    expect(launchSecretFile('http://localhost:4180/', { HOME: '/home/a' }, 'linux')).toBe('/home/a/.local/share/kehikot/launch/4180')
    expect(launchSecretFile('http://127.0.0.1:4170', { HOME: '/home/a', XDG_DATA_HOME: '/data' }, 'linux')).toBe('/data/kehikot/launch/4170')
  })

  test('KEHIKOT_LAUNCH_DIR moves the folder', () => {
    expect(launchDir({ KEHIKOT_LAUNCH_DIR: '/scratch/launch' })).toBe('/scratch/launch')
    expect(launchSecretFile('http://127.0.0.1:4170', { KEHIKOT_LAUNCH_DIR: '/scratch/launch' })).toBe('/scratch/launch/4170')
  })

  test('nothing for an origin that is not a loopback one with a port', () => {
    for (const origin of [null, undefined, '', 'http://example.com:4170', 'http://127.0.0.1', 'not a url', 'file:///x']) {
      expect(launchSecretFile(origin, { HOME: '/h' }, 'darwin')).toBeNull()
    }
  })
})
