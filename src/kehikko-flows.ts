import { z } from 'zod'

import { KEHIKKO_KEY, MODULE_ID } from './ids.js'
import { LIMITS } from './limits.js'
import { SPACE_ID } from './spaces.js'

/**
 * 2.121.0. How the kehikot of one place work together: which kehikot a place uses, in order, and what one
 * hands on to another ("Design → Review: designs to check"). A host keeps it in ONE committed file per project,
 * beside `kehikot.json`: `.kehikot/host/kehikko-flows.json`, written only by the host. A place's kehikot are a
 * list of keys of the project's kehikot — the SAME kehikko where it is used elsewhere, never a copy; kehikot
 * already narrow to the space they are opened in. Shapes and rules only. Design notes: docs/space-links.md.
 *
 * @deprecated 2.130.0: a space has one kehikko, and the Spaces Map is the only map. A current host neither reads nor
 * writes `kehikko-flows.json` (one already on disk is left as it is) and has no `link_kehikot`; what one space hands
 * another is a link between spaces (`space-links.ts`). Kept so nothing that imports these breaks; nothing new uses them.
 */

const ID = SPACE_ID.source.replace(/^\^|\$$/g, '')

/** A place's key in the file: its space's ids joined by `/`, or `''` for no space. */
export const FLOW_PLACE = new RegExp(`^(?:|${ID}(?:/${ID})*)$`)

/** The key of a place, from its space's ids (none: `''`). */
export const flowPlaceKey = (space: readonly string[] | null | undefined): string => (space ?? []).join('/')

const instant = z.string().datetime({ offset: true })
const kehikkoKey = z.string().regex(KEHIKKO_KEY)

/** Line breaks of every kind: CR, LF, and the Unicode line and paragraph separators. */
const BREAKS = new RegExp(`[\\r\\n${String.fromCharCode(0x2028)}${String.fromCharCode(0x2029)}]`)

/** A label of a hand-on: one line of text, at most `LIMITS.FLOW_LABEL`. */
export const flowLabelSchema = z
  .string()
  .trim()
  .min(1, 'a hand-on says what is handed on')
  .max(LIMITS.FLOW_LABEL)
  .refine((label) => !BREAKS.test(label), { message: 'a label is one line' })

/** One hand-on: kehikko `from` hands `label` to kehikko `to`. `by`: the agent's module that drew it; absent, the person's. */
export const kehikkoHandSchema = z.object({
  from: kehikkoKey,
  to: kehikkoKey,
  label: flowLabelSchema,
  at: instant,
  by: z.object({ module: z.string().regex(MODULE_ID), name: z.string().max(LIMITS.TITLE).catch('') }).optional().catch(undefined),
})
export type KehikkoHand = z.infer<typeof kehikkoHandSchema>

const each = <T extends z.ZodTypeAny>(one: T, most: number) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((list) => list.flatMap((entry) => { const read = one.safeParse(entry); return read.success ? [read.data as z.infer<T>] : [] }).slice(0, most))

/** One place: its kehikot in order (each once), and the hand-ons between them. Read one entry at a time. */
export const kehikkoFlowPlaceSchema = z.object({
  kehikot: each(kehikkoKey, LIMITS.FLOW_KEHIKOT * 2).transform((keys) => [...new Set(keys)].slice(0, LIMITS.FLOW_KEHIKOT)),
  hands: each(kehikkoHandSchema, LIMITS.FLOW_HANDS),
})
export type KehikkoFlowPlace = z.infer<typeof kehikkoFlowPlaceSchema>

/** The file's version. A file of another version does not parse: a host leaves it alone and says so. */
export const KEHIKKO_FLOWS_VERSION = 1

/**
 * `.kehikot/host/kehikko-flows.json`. A place that does not read, or under a key that is no place, is left out,
 * never the file. A file that is not this shape at all does not parse: a host then shows no flows, says why,
 * and never writes over it.
 */
export const kehikkoFlowsFileSchema = z
  .object({
    version: z.literal(KEHIKKO_FLOWS_VERSION),
    places: z
      .record(z.unknown())
      .catch({})
      .transform((places) => {
        const kept: Record<string, KehikkoFlowPlace> = {}
        for (const [key, raw] of Object.entries(places).slice(0, LIMITS.FLOW_PLACES)) {
          if (!FLOW_PLACE.test(key)) continue
          const read = kehikkoFlowPlaceSchema.safeParse(raw)
          if (read.success) kept[key] = read.data
        }
        return kept
      }),
  })
  .passthrough()
export type KehikkoFlowsFile = z.infer<typeof kehikkoFlowsFileSchema>

/** A hand-on asked for. */
export type HandAsk = Pick<KehikkoHand, 'from' | 'to' | 'label'>

/**
 * THE RULE for a new hand-on at a place: why it is refused, in words, or null. `known` is every kehikko key the
 * project has. In order: a kehikko the project does not have; a kehikko handing to itself; a label that is not
 * one line of at most `LIMITS.FLOW_LABEL`; the same hand-on again; a place that would list more than
 * `LIMITS.FLOW_KEHIKOT` kehikot, or hold more than `LIMITS.FLOW_HANDS` hand-ons. Adding a kehikko a place
 * does not list yet is not refused: the host adds it and says so. Pure.
 */
export function flowRefusal(place: KehikkoFlowPlace | undefined, known: ReadonlySet<string> | readonly string[], next: HandAsk): string | null {
  const has = (key: string) => (known instanceof Set ? known.has(key) : (known as readonly string[]).includes(key))
  for (const key of [next.from, next.to]) if (!has(key)) return `There is no kehikko '${key}' in this project.`
  if (next.from === next.to) return 'A kehikko does not hand work to itself.'
  const label = flowLabelSchema.safeParse(next.label)
  if (!label.success) return `A hand-on is said in one line of at most ${LIMITS.FLOW_LABEL} characters.`
  const now = place ?? { kehikot: [], hands: [] }
  if (now.hands.some((one) => one.from === next.from && one.to === next.to && one.label === label.data)) return 'Already so; nothing changed.'
  const listed = new Set([...now.kehikot, next.from, next.to])
  if (listed.size > LIMITS.FLOW_KEHIKOT) return `A place lists at most ${LIMITS.FLOW_KEHIKOT} kehikot.`
  if (now.hands.length >= LIMITS.FLOW_HANDS) return `A place holds at most ${LIMITS.FLOW_HANDS} hand-ons; remove one first.`
  return null
}
