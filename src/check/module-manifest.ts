import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { HELP_LIMITS, helpSchema } from '../help.js'
import { isModuleIcon } from '../icon.js'
import { INTRO_FILE_BYTES, introFromFile } from '../intro.js'
import { CAPABILITY_NAMES } from '../methods.js'

/**
 * 2.205.0. The manifest half of `kehikot-check-module`: the manifest a module serves, read strictly, and what it
 * says held to the protocol's names and limits. A manifest schema drops a field that does not parse
 * (`.catch(undefined)`: help, intro, agentSays and absentSays, events, holds, services, guards, agentSessions) rather
 * than refuse the module, and strips a field it does not know; a host then runs the module without it, silently.
 * Here every such drop is a failure. Node-only. Design notes: docs/check-module.md.
 */

/** One manifest a module handed its protocol's `manifestSchema`, and what that made of it. */
export interface ManifestRead {
  raw: Record<string, unknown>
  parsed: Record<string, unknown> | null
  issues: string[]
}

/** What a module's protocol copy is to this check: the schema its manifest files call. */
interface SchemaCopy {
  manifestSchema: {
    parse: (data: unknown, ...rest: unknown[]) => unknown
    safeParse: (data: unknown, ...rest: unknown[]) => { success: boolean; data?: unknown; error?: { issues: { path: (string | number)[]; message: string }[] } }
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** JSON with every object's keys in order: two values the same whatever order their keys were written in. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, one: unknown) => (isRecord(one) ? Object.fromEntries(Object.entries(one).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : one))

/**
 * Every manifest the module's own files build, raw, in the order they were built: `manifest.ts`, then `doors.ts`
 * (where most modules add their skills, settings, guards and services to what is served). Read by listening on the
 * `manifestSchema` of the protocol copy the module itself imports. The last one is what the module serves.
 */
export async function manifestsBuilt(dir: string): Promise<{ reads: ManifestRead[]; notes: string[]; exported: Record<string, unknown> }> {
  const notes: string[] = []
  let copy: SchemaCopy
  try {
    copy = (await import(pathToFileURL(createRequire(join(dir, 'package.json')).resolve('kehikot-module-protocol')).href)) as SchemaCopy
  } catch {
    return { reads: [], notes: ['kehikot-module-protocol is not installed in the module: install it, then check.'], exported: {} }
  }
  const schema = copy.manifestSchema
  const raws: unknown[] = []
  const { parse, safeParse } = schema
  schema.parse = (data, ...rest) => (raws.push(data), parse.call(schema, data, ...rest))
  schema.safeParse = (data, ...rest) => (raws.push(data), safeParse.call(schema, data, ...rest))
  let exported: Record<string, unknown> = {}
  try {
    for (const name of ['manifest.ts', 'manifest.js', 'doors.ts', 'doors.js']) {
      if (!existsSync(join(dir, name))) continue
      try {
        exported = { ...exported, ...((await import(pathToFileURL(join(dir, name)).href)) as Record<string, unknown>) }
      } catch (error) {
        notes.push(`${name} could not be imported (${error instanceof Error ? error.message.split('\n')[0] : String(error)}): what it adds to the manifest is not checked.`)
      }
    }
  } finally {
    schema.parse = parse
    schema.safeParse = safeParse
  }
  const manifests = [...new Set(raws)].filter((raw): raw is Record<string, unknown> => isRecord(raw) && raw.kind !== undefined)
  const reads = manifests.map((raw) => {
    const read = safeParse.call(schema, raw)
    return {
      raw,
      parsed: read.success && isRecord(read.data) ? read.data : null,
      issues: read.success ? [] : (read.error?.issues ?? []).slice(0, 5).map((one) => `${one.path.join('.') || '(manifest)'}: ${one.message}`),
    }
  })
  return { reads, notes, exported }
}

/** Where `parsed` lacks what `raw` gave: a field dropped or stripped, or entries of a list left out. */
export function droppedFrom(raw: unknown, parsed: unknown, path = ''): string[] {
  if (Array.isArray(raw)) {
    if (!Array.isArray(parsed)) return [`${path} (a list) was dropped`]
    if (parsed.length < raw.length) return [`${path}: ${raw.length - parsed.length} of its ${raw.length} entries were dropped`]
    return raw.flatMap((one, i) => droppedFrom(one, parsed[i], `${path}[${i}]`))
  }
  if (!isRecord(raw)) return []
  if (!isRecord(parsed)) return [`${path || '(manifest)'} was dropped`]
  return Object.entries(raw).flatMap(([key, value]) => {
    if (value === undefined || typeof value === 'function') return []
    const at = path ? `${path}.${key}` : key
    if (parsed[key] === undefined) return [`${at} was dropped`]
    return droppedFrom(value, parsed[key], at)
  })
}

/** The served manifest strictly: it parses, and nothing it declares is dropped. */
export function strictFailures(reads: readonly ManifestRead[]): string[] {
  return reads.flatMap((read, i) => {
    const which = i === reads.length - 1 ? 'the manifest it serves' : `the manifest it builds first (${String(read.raw.id ?? '?')})`
    if (!read.parsed) return [`${which} does not parse: ${read.issues.join('; ')}`]
    return droppedFrom(read.raw, read.parsed).map((one) => `${which}: ${one}. The host runs the module without it; fix what does not parse, or drop it.`)
  })
}

/** `declares.uses`: every capability is one the protocol has, each once. */
export function usesFailures(raw: Record<string, unknown>): string[] {
  const declares = isRecord(raw.declares) ? raw.declares : {}
  const uses = Array.isArray(declares.uses) ? declares.uses : []
  const known = new Set<unknown>(CAPABILITY_NAMES)
  const wrong = uses.filter((one) => !known.has(one)).map((one) => `declares.uses names ${JSON.stringify(one)}, which is no capability of the protocol.`)
  const twice = uses.filter((one, i) => uses.indexOf(one) !== i)
  if (twice.length) wrong.push(`declares.uses names ${[...new Set(twice)].join(', ')} more than once.`)
  return wrong
}

/** The icon is a key of `MODULE_ICONS`; none is a note (a host draws a neutral one). */
export function iconSaid(raw: Record<string, unknown>): { failures: string[]; notes: string[] } {
  if (raw.icon === undefined) return { failures: [], notes: ['The manifest names no icon: a host draws a neutral one. Name one of MODULE_ICONS.'] }
  return isModuleIcon(raw.icon) ? { failures: [], notes: [] } : { failures: [`icon ${JSON.stringify(raw.icon)} is not a key of MODULE_ICONS (lucide:<name> or brand:<slug>).`], notes: [] }
}

/** The port the module prefers is on the ten-apart grid modules take ports on. */
export function portFailures(exported: Record<string, unknown>): { failures: string[]; notes: string[] } {
  const port = exported.PREFERRED_PORT
  if (typeof port !== 'number') return { failures: [], notes: ['manifest.ts exports no PREFERRED_PORT, so its port is not checked.'] }
  return port % 10 === 0 ? { failures: [], notes: [] } : { failures: [`PREFERRED_PORT ${port} is not on the grid: modules take ports ten apart (a multiple of 10).`], notes: [] }
}

/** Help, when there is any: within HELP_LIMITS, whole, with its sections. */
export function helpFailures(raw: Record<string, unknown>): { failures: string[]; notes: string[] } {
  if (raw.help === undefined) return { failures: [], notes: ['The manifest has no help: a host offers no "How to use".'] }
  const read = helpSchema.safeParse(raw.help)
  if (!read.success) {
    const limits = Object.entries(HELP_LIMITS).map(([name, most]) => `${name} ${most}`).join(', ')
    return { failures: [`help does not parse (${read.error.issues.slice(0, 3).map((one) => `${one.path.join('.')}: ${one.message}`).join('; ')}); HELP_LIMITS: ${limits}.`], notes: [] }
  }
  return read.data.sections.length ? { failures: [], notes: [] } : { failures: ['help has a summary and no sections: say how to use the module in at least one.'], notes: [] }
}

/** `intro.json`, when there is one: within its bytes, an introduction, and the manifest's own. */
export function introFailures(dir: string, raw: Record<string, unknown>): string[] {
  const file = join(dir, 'intro.json')
  if (!existsSync(file)) return []
  const text = readFileSync(file, 'utf8')
  if (text.length > INTRO_FILE_BYTES) return [`intro.json is ${text.length} bytes, over INTRO_FILE_BYTES (${INTRO_FILE_BYTES}).`]
  if (!introFromFile(text)) return ['intro.json is not an introduction the protocol reads (introFromFile).']
  if (raw.intro === undefined) return ['intro.json is there and the manifest does not carry it: a host never shows it.']
  return canonical(JSON.parse(text)) === canonical(raw.intro) ? [] : ['intro.json is not the intro the manifest carries.']
}

/** The manifest's version is package.json's. */
export function versionFailures(dir: string, raw: Record<string, unknown>): string[] {
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { version?: unknown }
  return raw.version === pkg.version ? [] : [`the manifest says version ${JSON.stringify(raw.version)}, package.json ${JSON.stringify(pkg.version)}.`]
}
