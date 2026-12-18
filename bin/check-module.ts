#!/usr/bin/env bun
/**
 * The checks every module owes, in one command its CI runs (2.205.0).
 *
 *   bunx kehikot-check-module [--official <file or url>] [<module dir> …]
 *
 * With no directory, the one it is run in. The manifest it serves read strictly, its capabilities, icon, port, help,
 * intro, skills, services and version; that it names no other official module (the host's published modules.json,
 * or `--official`); that its page reaches nothing a browser lacks and holds one mailbox; the storage boundary; and
 * that kehikot.rows.json is what its page declares. Exits 1 on a failure. The work is in `src/check/module.ts`.
 */
import { checkWholeModule, saidModule } from '../src/check/module.ts'

const args = process.argv.slice(2)
const at = args.indexOf('--official')
const official = at >= 0 ? args.splice(at, 2)[1] : undefined
let failed = false
for (const dir of args.length ? args : ['.']) {
  const check = await checkWholeModule(dir, official ? { official } : {})
  console.log(saidModule(check))
  if (check.failures.length) failed = true
}
process.exit(failed ? 1 : 0)
