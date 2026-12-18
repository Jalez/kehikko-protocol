import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'

import { mappedTools } from './module-bindings.js'
import { SERVICES } from '../services.js'
import { isSkillName, skillTextIssue } from '../skills.js'

/**
 * 2.206.0. What a module's manifest names besides itself, held to what the module has (`kehikot-check-module`): the
 * skills it declares have valid names and a text a host can install, every service descriptor parses, and every tool
 * a descriptor names is on its door. Node-only. Design notes: docs/check-module.md.
 */

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** A slot a skill template is filled at, by convention: `{{origin}}` and `{{version}}`, and any `*_SLOT` the module's `skills.ts` exports. */
async function slotsOf(dir: string): Promise<Set<string>> {
  const slots = new Set(['{{origin}}', '{{version}}'])
  for (const name of ['skills.ts', 'skills.js']) {
    if (!existsSync(join(dir, name))) continue
    try {
      const exported = (await import(pathToFileURL(join(dir, name)).href)) as Record<string, unknown>
      for (const value of Object.values(exported)) if (typeof value === 'string' && /^\{\{\w+\}\}$/.test(value)) slots.add(value)
    } catch {
      /* Its slots are the conventional two. */
    }
  }
  return slots
}

/** The SKILL.md of each skill under the module's `plugin/` or `skills/`, by the folder it is in. */
function skillFiles(dir: string): Map<string, string> {
  const found = new Map<string, string>()
  const walk = (at: string) => {
    if (!existsSync(at)) return
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
      const path = join(at, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.name === 'SKILL.md') found.set(relative(dir, at).split('/').at(-1)!, path)
    }
  }
  for (const root of ['plugin', 'skills']) walk(join(dir, root))
  return found
}

/** The skills the manifest declares: names, and each one's text filled at its slots, with nothing else left in braces. */
export async function skillsSaid(dir: string, raw: Record<string, unknown>): Promise<{ failures: string[]; notes: string[] }> {
  const declares = isRecord(raw.declares) ? raw.declares : {}
  const skills = Array.isArray(declares.skills) ? declares.skills.filter(isRecord) : []
  if (!skills.length) return { failures: [], notes: [] }
  const failures: string[] = []
  const notes: string[] = []
  const files = skillFiles(dir)
  const slots = await slotsOf(dir)
  for (const skill of skills) {
    const name = skill.name
    if (!isSkillName(name)) {
      failures.push(`declares.skills names ${JSON.stringify(name)}, which is not a skill name (lowercase words joined by hyphens).`)
      continue
    }
    const file = files.get(name)
    if (!file) {
      notes.push(`no plugin/skills/${name}/SKILL.md: the text of skill ${name} is not checked.`)
      continue
    }
    let text = readFileSync(file, 'utf8')
    for (const slot of slots) text = text.replaceAll(slot, slot === '{{origin}}' ? 'http://127.0.0.1:7960' : 'x')
    /* curl's own variables (`--variable 'name@…'`, then `{{name}}` or `{{name:trim}}`) are curl's to fill, not the module's. */
    const curl = new Set([...text.matchAll(/--variable\s+['"]?%?([A-Za-z_]\w*)[@=]/g)].map((one) => one[1]!))
    const left = [...new Set(text.match(/\{\{[^{}\n]*\}\}/g) ?? [])].filter((one) => !curl.has(/^\{\{\s*([A-Za-z_]\w*)/.exec(one)?.[1] ?? ''))
    if (left.length) failures.push(`${relative(dir, file)} leaves ${left.join(', ')} unfilled: the module fills only ${[...slots].join(', ')}.`)
    const issue = skillTextIssue(text, name)
    if (issue) failures.push(`${relative(dir, file)}: ${issue}`)
  }
  return { failures, notes }
}

/** Every tool a service descriptor names: its `tool`, and each of its `tools`, at any depth. */
function toolsNamed(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(toolsNamed)
  if (!isRecord(value)) return []
  return Object.entries(value).flatMap(([key, one]) => {
    if (key === 'tool' && typeof one === 'string') return [one]
    if (key === 'tools' && isRecord(one)) return Object.values(one).filter((tool): tool is string => typeof tool === 'string')
    return toolsNamed(one)
  })
}

/** The tools a door's files list, where they can be read: literal names or mapped registry keys in a file that defines `inputSchema`. */
function doorTools(sources: readonly { path: string; text: string }[]): Set<string> | null {
  const doors = sources.filter((source) => source.text.includes('inputSchema'))
  if (!doors.length) return null
  return new Set(doors.flatMap((source) => [
    ...mappedTools(source.path, source.text),
    ...[...source.text.matchAll(/\bname:\s*['"]([A-Za-z0-9_.-]{1,64})['"]/g)].map((one) => one[1]!),
  ]))
}

/** Each declared service descriptor parses, and every tool it names is on the door. */
export function servicesSaid(raw: Record<string, unknown>, sources: readonly { path: string; text: string }[]): { failures: string[]; notes: string[] } {
  if (!isRecord(raw.services)) return { failures: [], notes: [] }
  const failures: string[] = []
  const notes: string[] = []
  const known = SERVICES as Record<string, { schema: { safeParse: (data: unknown) => { success: boolean; error?: { issues: { path: (string | number)[]; message: string }[] } } } }>
  const tools = doorTools(sources)
  for (const [service, descriptor] of Object.entries(raw.services)) {
    const schema = Object.hasOwn(known, service) ? known[service]?.schema : undefined
    if (!schema) {
      notes.push(`services.${service} is a service this protocol does not know: its descriptor is not checked.`)
      continue
    }
    const read = schema.safeParse(descriptor)
    if (!read.success) failures.push(`services.${service} does not parse: ${(read.error?.issues ?? []).slice(0, 3).map((one) => `${one.path.join('.')}: ${one.message}`).join('; ')}`)
    const named = toolsNamed(descriptor)
    if (named.length && !tools) notes.push(`services.${service} names ${named.join(', ')}, and the door's tools cannot be listed from its files.`)
    for (const tool of named) if (tools && !tools.has(tool)) failures.push(`services.${service} names the tool ${tool}, which its door does not list.`)
  }
  return { failures, notes }
}
