import { readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

import { loopbackOrigin } from './host-door.js'
import { launchSecret, LAUNCH_SECRET_ENV } from './secret.js'

/**
 * Where a host keeps its launch secret (2.148.0, `secret.ts`) for a program that was not started
 * with it in its environment (2.152.0): one file per host port, `<machine dir>/launch/<port>`, 0600 in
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
  /* The process's HOME as it is now before `homedir()`: Bun reads HOME once, at start, so a test preload that moves it would move nothing (2.181.3). */
  const home = env.HOME || process.env.HOME || homedir()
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

/** Whether `path` is this account's and no one else may read or open it (`mode` bits for group and others clear). */
function ownOnly(path: string): boolean {
  const found = statSync(path)
  const uid = typeof process.getuid === 'function' ? process.getuid() : null
  return (found.mode & 0o077) === 0 && (uid === null || found.uid === uid)
}

/**
 * The launch key a program carries to the host at `origin` (2.178.0): the secret it was started with
 * (`KEHIKOT_LAUNCH_SECRET`) when it has one, else the one the host keeps for that origin's port
 * (`launchSecretFile`) when that file and its folder are this account's alone and it holds a secret;
 * otherwise null, and the program carries nothing — the compatibility window, as before.
 *
 * Why both: a host hands modules the secret in their environment only once it holds callers to it, because a
 * module holding it fences its own doors (`launched`). Before that, a module that writes its agents' doors
 * (an agent module) still has to put the key in them, so the doors carry it on the day the host starts asking.
 * The file is read, never printed; a file someone else could have written is never taken as the key.
 */
export function launchKeyOf(origin: string | null | undefined, env: Record<string, string | undefined> = process.env, platform: string = process.platform): string | null {
  const started = launchSecret(env)
  if (started) return started
  const file = launchSecretFile(origin, env, platform)
  if (!file) return null
  try {
    if (!ownOnly(dirname(file)) || !ownOnly(file)) return null
    return launchSecret({ [LAUNCH_SECRET_ENV]: readFileSync(file, 'utf8') })
  } catch {
    return null
  }
}
