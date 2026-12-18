/**
 * The protocol's build and consistency guards: what keeps the package, its tables and its docs honest with each other.
 * Not behaviour (that is `behaviour/*.feature`): each guard reads the checkout and says what is wrong, if anything.
 *
 *   bun dev/guards.ts              # every guard; exits 1 when any fails (CI, before the build)
 *   bun dev/guards.ts answers      # the guards whose name contains a word
 *
 * They hold what unit tests held until 2.198.0 (#288); each names the deleted test it took over from.
 */
import { answersGuard } from './guards/answers.ts'
import { classNameGuard } from './guards/class-names.ts'
import { constantsGuard } from './guards/constants.ts'
import type { Guard } from './guards/guard.ts'
import { manifestsGuard } from './guards/manifests.ts'
import { methodsDocGuard } from './guards/methods-doc.ts'
import { pureGuard } from './guards/pure.ts'
import { sinceChangelogGuard, sinceTablesGuard } from './guards/since.ts'
import { zodGuard } from './guards/zod.ts'

const GUARDS: Guard[] = [answersGuard, manifestsGuard, methodsDocGuard, sinceChangelogGuard, sinceTablesGuard, zodGuard, pureGuard, classNameGuard, constantsGuard]

const only = process.argv.slice(2)
let failed = 0
for (const guard of GUARDS.filter((one) => !only.length || only.some((word) => one.name.includes(word)))) {
  const wrong = await guard.check()
  if (!wrong.length) {
    console.log(`ok    ${guard.name}`)
    continue
  }
  failed += 1
  console.log(`FAIL  ${guard.name} (held by ${guard.replaces} until #288)`)
  for (const line of wrong) console.log(`      ${line}`)
}
if (failed) {
  console.log(`\n${failed} guard${failed === 1 ? '' : 's'} failed.`)
  process.exit(1)
}
