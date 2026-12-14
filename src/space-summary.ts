import { z } from './zod.js'

import { LIMITS } from './limits.js'
import { spaceIdsSchema } from './spaces.js'

/**
 * 2.159.0. A space's summary: what the space provides, in at most `LIMITS.SPACE_SUMMARY_WORDS` words, shown on its node
 * of a map and beside its name in a list. The same at every depth. The HOST keeps it in the space's own record, with
 * the tree, and is its one writer; `spaces.tree` carries it on each node (`summary`, null for a space that has none).
 *
 * A new space is made with one: `spaces.create` and the host's own `edit_space` create are declined without it, and
 * with one longer than the limit, in the words of `summaryRefusal`. A space made before summaries existed has none and
 * is still read; whoever works in it gives it one. Summaries have no owner: the person, any agent and any module may
 * change one through `spaces.describe` (`parts:set`, the capability of edits of the tree) from a page or a server, or
 * through `edit_space`. The host announces a change with `CONTENT_SPACES`, as any change of the tree.
 *
 * Root is the project itself, described by the project; it has no summary. Design notes: docs/space-map.md, "Summaries".
 */

/** The words of a summary: what is between runs of white space. Pure. */
export function summaryWords(text: string): string[] {
  return text.split(/\s+/u).filter((word) => word !== '')
}

/** A summary as it is kept: trimmed, its runs of white space made one space. Pure. */
export function summaryText(text: string): string {
  return summaryWords(text).join(' ')
}

/** What a summary is for, said in every refusal so the one asking can write one that is taken. */
const SUMMARY_IS = `what the space provides, in at most ${LIMITS.SPACE_SUMMARY_WORDS} words`

/**
 * Why `raw` cannot be a space's summary, in words saying the limit, or null when it can. Missing or empty: a space
 * needs one. Longer than `LIMITS.SPACE_SUMMARY_WORDS` words (or `LIMITS.SPACE_SUMMARY` characters): how many words it
 * has. The one check, for the host's every way in and for a page's form. Pure.
 */
export function summaryRefusal(raw: unknown): string | null {
  if (raw !== undefined && raw !== null && typeof raw !== 'string') return `A space’s summary is text: ${SUMMARY_IS}.`
  const text = typeof raw === 'string' ? summaryText(raw) : ''
  if (!text) return `A space needs a summary: ${SUMMARY_IS}.`
  const words = summaryWords(text).length
  if (words > LIMITS.SPACE_SUMMARY_WORDS) return `A space’s summary is ${SUMMARY_IS}; this one has ${words}.`
  if (text.length > LIMITS.SPACE_SUMMARY) return `A space’s summary is ${SUMMARY_IS} and ${LIMITS.SPACE_SUMMARY} characters; this one has ${text.length} characters.`
  return null
}

/**
 * A summary as a reader takes it, from the host or from a stored record: never fatal. Text is kept as `summaryText`
 * makes it, cut at `LIMITS.SPACE_SUMMARY` characters (a hand-edited record longer in words is still read); anything
 * else, and empty text, is null: no summary. Pure.
 */
export function summaryRead(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const text = summaryText(raw).slice(0, LIMITS.SPACE_SUMMARY).trim()
  return text || null
}

/** `summaryRead` as a schema: what `spaces.tree` parses a node's `summary` with. */
export const spaceSummarySchema = z.unknown().transform(summaryRead)

/** A summary as an edit gives it: held to `summaryRefusal`, kept as `summaryText` makes it. */
export const spaceSummaryInput = z
  .string()
  .max(LIMITS.SPACE_SUMMARY * 4)
  .superRefine((text, ctx) => {
    const why = summaryRefusal(text)
    if (why) ctx.addIssue({ code: z.ZodIssueCode.custom, message: why })
  })
  .transform(summaryText)

/**
 * The sub-spaces that have no summary yet, in one line for the conversation of their parent (`my_place`): each by
 * name and id, and how to give one. Null when every one has a summary (or there are none). Pure.
 */
export function missingSummaryLine(children: readonly { id: string; name: string; summary?: string | null }[]): string | null {
  const without = children.filter((child) => !summaryRead(child.summary))
  if (!without.length) return null
  const each = without.map((child) => `${child.name} (${child.id})`).join(', ')
  return (
    `Sub-spaces with no summary: ${each}. Give each one with edit_space describe: { path, summary }, ${SUMMARY_IS}; `
    + 'a map shows it on the space’s node.'
  )
}

/* ---------------------------------------------------------------- spaces.describe */

/** `spaces.describe`: the summary of the space `space` (a path of ids at any depth; Root has none) is `summary`. */
export const spacesDescribeParams = z.object({
  space: spaceIdsSchema,
  summary: spaceSummaryInput,
})
export type SpacesDescribeParams = z.infer<typeof spacesDescribeParams>

/**
 * What came of a `spaces.describe`. `changed`: done. `unchanged`: it said so already. `declined`: the host will not (no
 * such space, a summary over the limit, not now), and `why` says so. `summary`: the space's summary after (null with a
 * no).
 */
export const spacesDescribeResult = z
  .object({
    outcome: z.enum(['changed', 'unchanged', 'declined']),
    why: z.string().max(LIMITS.REASON).default(''),
    summary: spaceSummarySchema,
  })
  .refine((r) => r.outcome !== 'declined' || r.why.trim() !== '', { message: 'a no says why', path: ['why'] })
export type SpacesDescribeResult = z.infer<typeof spacesDescribeResult>
