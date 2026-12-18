/**
 * The frozen `answers` list (2.118.0; was test/v2-118.test.ts). Every module released before 2.118.0 reads
 * `hello.answers` strictly: one name over 64, or a name it does not know in a list it holds to 64, and it refuses
 * the whole greeting and never draws. So the 64 names of 2.117.0 are held here by the print of their names, the
 * limit is never raised, and a method added since goes at the END of METHODS and into `ANSWERS_MORE_METHODS`.
 */
import { createHash } from 'node:crypto'

import { ANSWERS_METHODS, ANSWERS_MORE_METHODS, LIMITS, METHOD_NAMES } from '../../src/index.ts'
import type { Guard } from './guard.ts'

/** sha256 of the 64 method names of 2.117.0, one to a line, in their order. */
const FROZEN = '8e0a7b78441579298a409d730a8f295c29261c32a47a44e1b73bde496a9deca6'

export const answersGuard: Guard = {
  name: 'the frozen answers list',
  replaces: 'test/v2-118.test.ts ("which list a method is in")',
  check() {
    const wrong: string[] = []
    const print = createHash('sha256').update(ANSWERS_METHODS.join('\n')).digest('hex')
    if (ANSWERS_METHODS.length !== 64 || print !== FROZEN) {
      wrong.push(`ANSWERS_METHODS changed (${ANSWERS_METHODS.length} names, print ${print}): it is frozen at the 64 methods of 2.117.0. A new method goes in ANSWERS_MORE_METHODS.`)
    }
    if (LIMITS.ANSWERS !== 64) wrong.push(`LIMITS.ANSWERS is ${LIMITS.ANSWERS}: it is never raised, since every module before 2.118.0 refuses a greeting with more.`)
    const ordered = [...ANSWERS_METHODS, ...ANSWERS_MORE_METHODS]
    const at = METHOD_NAMES.findIndex((name, i) => name !== ordered[i])
    if (at >= 0 || METHOD_NAMES.length !== ordered.length) {
      wrong.push(`METHODS is not ANSWERS_METHODS then ANSWERS_MORE_METHODS (first difference at ${at >= 0 ? at : Math.min(METHOD_NAMES.length, ordered.length)}: ${METHOD_NAMES[at] ?? '—'} / ${ordered[at] ?? '—'}). A new method goes at the end of both.`)
    }
    if (ANSWERS_MORE_METHODS.length > LIMITS.ANSWERS_MORE) wrong.push(`ANSWERS_MORE_METHODS has ${ANSWERS_MORE_METHODS.length} names, more than LIMITS.ANSWERS_MORE (${LIMITS.ANSWERS_MORE}).`)
    return wrong
  },
}
