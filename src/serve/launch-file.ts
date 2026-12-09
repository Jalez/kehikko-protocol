import { homedir } from 'node:os'
import { join } from 'node:path'

import { loopbackOrigin } from './host-door.js'

/**
 * Where a host keeps its launch secret (2.148.0, `secret.ts`) for a program that was not started
 * with it in its environment (2.153.0): one file per host port, `<machine dir>/launch/<port>`, 0600 in
 * a 0700 folder, so only this account can read it. `KEHIKOT_LAUNCH_DIR` moves the folder (tests, a
 * second host). The machine directory is `~/Library/Application Support/Kehikot` on macOS and
 * `$XDG_DATA_HOME/kehikot` (default `~/.local/share/kehikot`) elsewhere, as for `registryDir`.
 *
 * What it is for: an agent module's `/kehikot-here` skill, whose `curl` runs in a conversation Kehikot
 * did not start and so has no `KEHIKOT_LAUNCH_SECRET`, reads the key from this file into its
 * `Authorization` header (the module fills the path into the skill as it fills `{{origin}}`); a
 * module's command-line client does the same. The file is read, never printed.
 */
export function launchDir(env: Record<string, string | undefined> = process.env, platform: string = process.platform): string {
  const said = env.KEHIKOT_LAUNCH_DIR
  if (said) return said
  const home = env.HOME || homedir()
  const machine = platform === 'darwin' ? join(home, 'Library', 'Application Support', 'Kehikot') : join(env.XDG_DATA_HOME || join(home, '.local', 'share'), 'kehikot')
  return join(machine, 'launch')
}

/** The launch secret file of the host at `origin` (a loopback origin with a port), or null for anything else. */
export function launchSecretFile(origin: string | null | undefined, env: Record<string, string | undefined> = process.env, platform: string = process.platform): string | null {
  const host = loopbackOrigin(origin ?? undefined)
  if (!host) return null
  const port = new URL(host).port
  return port ? join(launchDir(env, platform), port) : null
}
