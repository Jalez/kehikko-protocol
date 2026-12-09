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
export declare function launchDir(env?: Record<string, string | undefined>, platform?: string): string;
/** The launch secret file of the host at `origin` (a loopback origin with a port), or null for anything else. */
export declare function launchSecretFile(origin: string | null | undefined, env?: Record<string, string | undefined>, platform?: string): string | null;
