import { z } from './zod.js'

import { skillPrefixSchema, type SkillPrefix } from './get-started.js'
import { LIMITS } from './limits.js'

/**
 * What a module PUBLISHES for other modules and the host to read (2.21.0): the words of
 * `declares.provides`, each with what it means. A module says what it provides so that what needs it
 * — a skill's `{ provides }` need, a reader following "any steps provider" — can find it without
 * naming it. Free strings on the wire like `reacts`: a host carries a word it does not know and
 * matches it as written. Design notes: docs/manifest.md, "What a module provides".
 */
export const PROVIDES = {
  /** Its `steps.json` (`writePlan`): an epic's steps, phases and gates. Read through `steps.list`. */
  steps: "Publishes an epic's steps — what has to become true, in what order, and what holds each — for every module to read.",
  /** Documents in its `parts.json` (`writeHoldings`): files a part of an epic has. */
  documents: "Publishes documents for the parts of an epic — the files each part has — in its parts.json.",
  /** Refs in its `parts.json`: the issues and changes a part of an epic holds. */
  refs: "Publishes references for the parts of an epic — the issues and changes each part holds — in its parts.json.",
} as const
export type Provided = keyof typeof PROVIDES
export const PROVIDED_NAMES = Object.keys(PROVIDES) as Provided[]

/** One word of `declares.provides`, and the value of a skill's `{ provides }` need. */
export const providedWord = z.string().trim().min(1).max(LIMITS.PROVIDES_WORD)

/** `declares.provides`: words, each once, at most `LIMITS.PROVIDES`. */
export const providesSchema = z
  .array(providedWord)
  .max(LIMITS.PROVIDES)
  .refine((words) => new Set(words).size === words.length, { message: 'a module says it provides each thing once' })

/**
 * Whether a module declares that it runs agent sessions and loads skills into them (2.21.0): the
 * module a host routes kehikko-bound skills to. `declares.agentSessions.loadsSkills`.
 */
export const agentSessionsSchema = z.object({
  /** It starts conversations with an agent, and loads into each the skills that can work on its kehikko. */
  loadsSkills: z.boolean().default(false),
  /**
   * It installs skills itself, where the agent it runs reads them (2.23.0): its own declared skills,
   * which are written for that agent, the skills of the modules on a session's kehikko, and the ones
   * the host keeps for every conversation (`everywhere` in the answer to `POST /host/place`). A host
   * never installs this module's own declared skills into another agent's folder (Claude Code's
   * `~/.claude/skills`, say), and lists them in a session's `everywhere` only for this module.
   * Optional; absent or false means a host installs its declared skills as any module's.
   */
  installsSkills: z.boolean().optional(),
  /**
   * 2.149.0. How the program it runs is told to run a skill: `/` (`/review-pr`) or `$` (`$review-pr`).
   * A host tells every module on a kehikko whose primary agent this is (`context.agent`), so an empty
   * module can say the command exactly (`GetStarted`). Optional; absent, or a word this package does
   * not know, means the module does not say, and a person is shown both spellings.
   */
  skillPrefix: skillPrefixSchema.optional().catch(undefined),
})
export type AgentSessions = z.infer<typeof agentSessionsSchema>

/** The least of a manifest these readers look at, so a host can pass a parsed one or an object being built. */
export interface ProvidingManifest {
  id: string
  reacts?: readonly string[]
  declares?: {
    uses?: readonly string[]
    provides?: readonly string[]
    agentSessions?: { loadsSkills?: boolean; installsSkills?: boolean; skillPrefix?: string } | null
  } | null
  mcp?: { subjects?: readonly { kind: string }[] } | null
  /** 2.85.0. The services it provides, by name (`services` in a manifest): what a `{ service }` skill need reads. */
  services?: Record<string, unknown> | null
}

/** What a module says it provides: `declares.provides` as written, `[]` when it says nothing. */
export function providesOf(manifest: Pick<ProvidingManifest, 'declares'> | null | undefined): readonly string[] {
  return manifest?.declares?.provides ?? []
}

/** Whether a module says it loads skills into the agent sessions it runs (`declares.agentSessions.loadsSkills`). */
export function loadsSkills(manifest: Pick<ProvidingManifest, 'declares'> | null | undefined): boolean {
  return manifest?.declares?.agentSessions?.loadsSkills === true
}

/**
 * Whether a module says it installs skills itself, where its agent reads them
 * (`declares.agentSessions.installsSkills`, 2.23.0): its own declared skills are for that agent, and a
 * host installs none of them into another agent's folder.
 */
export function installsSkills(manifest: Pick<ProvidingManifest, 'declares'> | null | undefined): boolean {
  return manifest?.declares?.agentSessions?.installsSkills === true
}

/**
 * 2.149.0. How an agent module's program spells a skill (`declares.agentSessions.skillPrefix`), or
 * null when it does not say or says something this package does not know. What a host puts in
 * `context.agent.skillPrefix` for the kehikko's primary agent; read off the manifest, never the id.
 */
export function skillPrefixOf(manifest: Pick<ProvidingManifest, 'declares'> | null | undefined): SkillPrefix | null {
  const said = skillPrefixSchema.safeParse(manifest?.declares?.agentSessions?.skillPrefix)
  return said.success ? said.data : null
}
