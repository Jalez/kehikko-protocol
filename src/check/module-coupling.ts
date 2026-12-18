import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

import { MODULE_ID } from '../ids.js'

/**
 * 2.205.0. A module names no other module (`kehikot-check-module`): not its id, its name as a module, its folder
 * under `.kehikot/`, or its door's tools (`mcp__<door>__…`), in its code, manifest, skills, docs or README. A module
 * reaches another through what the protocol offers (services, needs, provides), so any of them can be swapped out.
 * The others are the modules the host vouches for: its published `modules.json`, retired ones included. A line
 * that has to name one says why: `kehikot-check-module: allow <reason>` on it or the line above. Node-only.
 */

/** Where the host publishes the modules it vouches for. */
export const OFFICIAL_LIST_URL = 'https://raw.githubusercontent.com/Jalez/kehikko/main/modules.json'
const CACHE = join(tmpdir(), 'kehikot-check-module', 'modules.json')
const FRESH_MS = 6 * 60 * 60 * 1000
const ALLOW = /kehikot-check-module:\s*allow\s+\S/

/** One module the host vouches for, as far as this check needs it. */
export interface OfficialModule {
  id: string
  name: string
}

function modulesIn(text: string): OfficialModule[] {
  const list = JSON.parse(text) as { modules?: unknown; retired?: unknown }
  const all = [...(Array.isArray(list.modules) ? list.modules : []), ...(Array.isArray(list.retired) ? list.retired : [])]
  return all.flatMap((one) => {
    const { id, name } = (one ?? {}) as { id?: unknown; name?: unknown }
    return typeof id === 'string' && MODULE_ID.test(id) && typeof name === 'string' ? [{ id, name }] : []
  })
}

/** The official modules: from `from` (a file or a URL), else the published list, cached for six hours in a temp folder. */
export async function officialModules(from?: string): Promise<OfficialModule[] | null> {
  if (from && !/^https?:\/\//.test(from)) return modulesIn(readFileSync(from, 'utf8'))
  const url = from ?? OFFICIAL_LIST_URL
  const cached = !from && existsSync(CACHE) ? readFileSync(CACHE, 'utf8') : null
  if (cached && Date.now() - statSync(CACHE).mtimeMs < FRESH_MS) return modulesIn(cached)
  try {
    const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) })
    if (!answer.ok) throw new Error(`${answer.status}`)
    const text = await answer.text()
    const modules = modulesIn(text)
    if (!from) {
      mkdirSync(join(CACHE, '..'), { recursive: true })
      writeFileSync(CACHE, text)
    }
    return modules
  } catch {
    return cached ? modulesIn(cached) : null
  }
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** What names another module: its id (and the old `roadmap.` spelling), folder, door and its name said as a module's. */
function namings(other: OfficialModule): { said: string; match: RegExp }[] {
  const short = other.id.slice(other.id.indexOf('.') + 1)
  const name = escape(other.name)
  return [
    /* Not `kehikot.<x>@<n>`: that is an extension's format (`kehikot.notifications@1`), the protocol's, not a module. */
    { said: other.id, match: new RegExp(`\\b(?:kehikot|roadmap)\\.${escape(short)}(?![\\w@-])`) },
    { said: `.kehikot/${short}`, match: new RegExp(`\\.kehikot/${escape(short)}(?![\\w-])`) },
    { said: `mcp__${short}__`, match: new RegExp(`mcp__(?:kehikko-)?${escape(short)}__`) },
    { said: `the ${other.name} module`, match: new RegExp(`\\b${name}(?:'s|’s)? (?:module|door|container)\\b|\\b(?:module|door) ${name}\\b`) },
  ]
}

/** The files a module says things in: its code, served manifest, skills, docs and README. Not its tests, scenarios, dependencies or release notes. */
function filesToRead(dir: string, code: readonly { path: string; text: string }[]): { path: string; text: string }[] {
  /* Its scenarios and visual fixtures stand a host up with other modules in it, as a test does. */
  const out = code.filter((file) => !/^(?:behaviour|features|visual|e2e)\//.test(file.path))
  const walk = (at: string, keep: RegExp) => {
    if (!existsSync(at)) return
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
      const path = join(at, entry.name)
      if (entry.isDirectory()) walk(path, keep)
      else if (keep.test(entry.name)) out.push({ path: relative(dir, path), text: readFileSync(path, 'utf8') })
    }
  }
  walk(join(dir, 'plugin'), /\.(md|json)$/)
  walk(join(dir, 'docs'), /\.md$/)
  for (const name of ['README.md', 'intro.json']) if (existsSync(join(dir, name))) out.push({ path: name, text: readFileSync(join(dir, name), 'utf8') })
  return out
}

/** Every place the module names another official one. Its own id, name and folder are its own. */
export function couplingFailures(
  dir: string,
  own: string,
  served: Record<string, unknown>,
  code: readonly { path: string; text: string }[],
  official: readonly OfficialModule[],
): string[] {
  const others = official.filter((one) => one.id !== own && one.id.slice(one.id.indexOf('.')) !== own.slice(own.indexOf('.')))
  const checks = others.flatMap((other) => namings(other))
  const files = [...filesToRead(dir, code), { path: '(the manifest it serves)', text: JSON.stringify(served, null, 1) }]
  const found: string[] = []
  for (const file of files) {
    const lines = file.text.split('\n')
    lines.forEach((line, i) => {
      if (ALLOW.test(line) || ALLOW.test(lines[i - 1] ?? '')) return
      for (const check of checks) if (check.match.test(line)) found.push(`${file.path}:${i + 1} names ${check.said}: ${line.trim().slice(0, 140)}`)
    })
  }
  return found
}
