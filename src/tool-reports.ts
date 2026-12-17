import { z } from './zod.js'

import { LIMITS } from './limits.js'

/**
 * 2.192.0. When a session last made a tool call, as its agent module heard it from its program's hooks
 * (Jalez/kehikko-protocol#276): `sessions.tools`, asked by the module's SERVER. With it a host can tell a turn that is
 * quiet (one long call running) from one that is stalled, and say "no tool call since 14:01" because it is so.
 *
 * It says WHEN, never WHAT: no tool's name, input or answer, and no count. Shapes only; `toolReporter` in `/serve` is
 * how a module sends it, at most once in `TOOL_REPORT_EVERY_MS` however many calls its sessions make. Design notes:
 * docs/activity.md, "Tool calls (2.192.0)".
 */

/** `PLACE_TOKEN` (`door.ts`), which this file cannot import without a cycle. A test holds the two to each other. */
const PLACE_TOKEN = /^[A-Za-z0-9_-]{22,64}$/

/**
 * Where a session stood after the moment reported: `pre`, at least one tool call is running; `post`, none is known to be.
 * A program whose hooks say only that a call ended gives `post` alone, so `post` never proves that nothing is running.
 */
export const TOOL_PHASES = ['pre', 'post'] as const
export type ToolPhase = (typeof TOOL_PHASES)[number]

/** How often a module reports, at most, for all its sessions together, in ms. A host's quiet rule is in minutes. */
export const TOOL_REPORT_EVERY_MS = 60_000

/** One session's latest: the place token its module issued, when it was heard (ms since the epoch), and where it stood then. */
export const toolReportSchema = z.object({
  token: z.string().regex(PLACE_TOKEN),
  at: z.number().int().positive(),
  phase: z.enum(TOOL_PHASES),
})
export type ToolReport = z.infer<typeof toolReportSchema>

/** `sessions.tools`' params: the latest of each session that made a call since the last report, each session once. */
export const sessionsToolsParams = z.object({
  reports: z
    .array(toolReportSchema)
    .min(1)
    .max(LIMITS.SESSION_MODULES)
    .refine((all) => new Set(all.map((one) => one.token)).size === all.length, { message: 'each session is reported once, with its latest' }),
})
export type SessionsToolsParams = z.infer<typeof sessionsToolsParams>

/** Its answer. `unknown`: the tokens the host does not hold as this module's, so nothing was kept for them; the others were. */
export const sessionsToolsResult = z.object({
  unknown: z.array(z.string().regex(PLACE_TOKEN)).max(LIMITS.SESSION_MODULES).default([]),
})
export type SessionsToolsResult = z.infer<typeof sessionsToolsResult>

/**
 * What a host keeps of a session after a report: the later of the two, and never a time after `now`, so a module whose
 * clock runs ahead cannot keep a session from ever being called stalled. Reports may arrive late or twice. Pure.
 */
export function laterToolReport<T extends Pick<ToolReport, 'at' | 'phase'>>(kept: T | null, said: T, now: number): T {
  const read = said.at > now ? { ...said, at: now } : said
  return kept && kept.at > read.at ? kept : read
}
