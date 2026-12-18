/**
 * The constants agree with each other (was test/v2-52.test.ts, "the limits hold together under the manifest size",
 * and test/v1-6.test.ts, "the icon vocabulary is names within the icon limit"). A limit that cannot be met is a
 * field nobody can fill: the most help a manifest may carry fits in the bytes a manifest may have, and every icon
 * the protocol names is one its own schema takes.
 */
import { HEADER_ICONS, HELP_LIMITS, LIMITS, MODULE_ICONS, PROTOCOL, headerItemsSchema, helpSchema, manifestSchema } from '../../src/index.ts'
import type { Guard } from './guard.ts'

function helpFits(): string[] {
  const most = HELP_LIMITS.SUMMARY + HELP_LIMITS.SECTIONS * (HELP_LIMITS.TITLE + HELP_LIMITS.POINTS * HELP_LIMITS.POINT)
  const wrong: string[] = []
  if (most >= LIMITS.MANIFEST_BYTES) wrong.push(`the most help HELP_LIMITS allows (${most} characters) does not fit in a manifest (LIMITS.MANIFEST_BYTES, ${LIMITS.MANIFEST_BYTES}).`)
  const fullest = {
    summary: 'x'.repeat(HELP_LIMITS.SUMMARY),
    sections: Array(HELP_LIMITS.SECTIONS).fill({ title: 't'.repeat(HELP_LIMITS.TITLE), points: Array(HELP_LIMITS.POINTS).fill('p'.repeat(HELP_LIMITS.POINT)) }),
  }
  if (!helpSchema.safeParse(fullest).success) wrong.push('help filled to every HELP_LIMITS limit does not parse: a limit and the schema disagree.')
  return wrong
}

function iconsFit(): string[] {
  const wrong: string[] = []
  for (const name of HEADER_ICONS) {
    if (name.length > LIMITS.HEADER_ICON) wrong.push(`HEADER_ICONS names ${name}, longer than LIMITS.HEADER_ICON (${LIMITS.HEADER_ICON}).`)
    else if (!headerItemsSchema.safeParse([{ kind: 'run', id: 'a', label: 'A', icon: name }]).success) wrong.push(`a header item with HEADER_ICONS' ${name} does not parse.`)
  }
  if (new Set(HEADER_ICONS).size !== HEADER_ICONS.length) wrong.push('HEADER_ICONS names an icon twice.')
  if (new Set(MODULE_ICONS).size !== MODULE_ICONS.length) wrong.push('MODULE_ICONS names an icon twice.')
  const manifest = { kind: 'kehikot.module', protocol: PROTOCOL, id: 'kehikot.example', name: 'Example', version: '1.0.0', entry: '/', partless: 'Nothing to narrow.', modes: [{ id: 'main', label: 'Main' }] }
  if (!manifestSchema.safeParse(manifest).success) wrong.push('the plain manifest this guard gives an icon no longer parses: update it here.')
  for (const icon of MODULE_ICONS) {
    if (manifestSchema.safeParse({ ...manifest, icon }).data?.icon !== icon) wrong.push(`MODULE_ICONS names ${icon}, which a manifest's icon field does not keep.`)
  }
  return wrong
}

export const constantsGuard: Guard = {
  name: 'the constants agree with each other',
  replaces: 'test/v2-52.test.ts and test/v1-6.test.ts (the limits and the icon vocabulary)',
  check: () => [...helpFits(), ...iconsFit()],
}
