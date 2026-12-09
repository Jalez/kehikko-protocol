import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'

/**
 * `bun run check:copies [--kit <copies.json>] [--clone] [<module dir> …]` (2.153.0): how much code the agent
 * modules hold in more than one copy, held to a number that may only go down.
 *
 * The agent modules were copied from each other before they had a shared kit (`kehikot-agent-kit`), and
 * a copy drifts: a fix lands in one and not the others. What they share belongs in the kit; this check
 * finds what is still copied, and keeps a new copy from coming in unnoticed.
 *
 * - **A body** is a top-level statement of a source file (a function, a class, a const, a type): a line
 *   at the left margin and the lines under it, up to the next line at the left margin. The modules are
 *   formatted (Prettier), which is what makes that a statement. Comments are dropped, every line is
 *   trimmed and its spaces collapsed, blank lines go, and each module's own name (`claude` for
 *   `kehikko-claude`, any case) is one placeholder, so a copy that only says another program's name is
 *   still a copy. Imports are not bodies.
 * - **An exact copy**: the same normalized body of 8 or more lines in two or more modules. Its redundant
 *   lines are its lines times one less than the copies.
 * - **A near copy**: bodies of 30 or more lines in different modules whose distinct lines overlap by
 *   0.85 or more (Dice: twice the shared lines over both counts). The variants of one cluster are
 *   redundant but the longest.
 * - **The count** is both added up. The kit records it (`copies.json`: `count`), with the modules to
 *   look at (`modules`, `owner/repo`, the one list) and what may stay copied (`allow`, a body's `hash`
 *   or a top-level `name`, each with its `reason`). The check fails when the count is above the
 *   recorded one, and says so when it is below, so the record can come down with the change that
 *   lowered it.
 *
 * Tests count too: a test of a copy is a copy. Node-only; it reads files and writes nothing.
 */

/** What the kit records: the modules, the count they may hold at most, and what may stay copied and why. */
export interface CopiesRecord {
  modules: string[]
  count: number
  allow: CopyAllowance[]
}

/** A body that may stay copied: by its hash (exactly that body) or its top-level name (every body of that name). */
export type CopyAllowance = ({ hash: string } | { name: string }) & { reason: string }

/** A top-level statement of one file, normalized. */
export interface Body {
  module: string
  path: string
  /** Its first line in the file, from 1. */
  line: number
  /** The name it declares, when it declares one. */
  name: string | null
  lines: string[]
  hash: string
}

/** Bodies that are copies of each other, and the lines the copies cost. */
export interface CopyGroup {
  kind: 'exact' | 'near'
  bodies: Body[]
  redundant: number
}

export interface CopiesFound {
  groups: CopyGroup[]
  exact: number
  near: number
  count: number
  /** Groups the allowance kept out of the count. */
  allowed: number
}

export const EXACT_LINES = 8
export const NEAR_LINES = 30
export const NEAR_SIMILARITY = 0.85

/** A line that is in more bodies than this says nothing about which are copies (`}`, `return null`). */
const COMMON_LINE = 200

/** The program a module's repository is named for: `claude` for `Jalez/kehikko-claude`. */
export function programOf(repo: string): string {
  return basename(repo).replace(/^kehikko-/, '')
}

/** Comments out, keeping every line where it was. */
function withoutComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1')
}

const DECLARED = /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|interface|type|enum|abstract\s+class)\s+([A-Za-z_$][\w$]*)/

/** The top-level bodies of one file, normalized; `programs` are the names that read as one placeholder. Pure. */
export function bodiesOf(text: string, programs: readonly string[] = []): { line: number; name: string | null; lines: string[] }[] {
  const named = programs.length ? new RegExp(programs.map((one) => one.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi') : null
  const raw = withoutComments(text).split('\n')
  const out: { line: number; name: string | null; lines: string[] }[] = []
  let start = -1
  const close = (end: number) => {
    if (start < 0) return
    const first = raw[start]!.trim()
    if (!/^import\b/.test(first) && !/^export\s+(?:type\s+)?(?:\*|\{[^}]*\}\s*from)/.test(first)) {
      const lines = raw
        .slice(start, end)
        .map((one) => one.trim().replace(/\s+/g, ' '))
        .filter(Boolean)
        .map((one) => (named ? one.replace(named, '\u0000') : one))
      out.push({ line: start + 1, name: DECLARED.exec(first)?.[1] ?? null, lines })
    }
    start = -1
  }
  raw.forEach((line, at) => {
    if (!line.trim()) return
    if (/^[^\s})\]]/.test(line)) {
      close(at)
      start = at
    }
  })
  close(raw.length)
  return out
}

const hashOf = (lines: readonly string[]): string => createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 16)

/** Every body of every module, with its hash. Pure. */
export function moduleBodies(modules: readonly { module: string; sources: readonly { path: string; text: string }[] }[], programs: readonly string[]): Body[] {
  const out: Body[] = []
  for (const { module, sources } of modules) {
    for (const { path, text } of sources) {
      for (const one of bodiesOf(text, programs)) out.push({ module, path, ...one, hash: hashOf(one.lines) })
    }
  }
  return out
}

const allowedBy = (allow: readonly CopyAllowance[]) => {
  const hashes = new Set(allow.flatMap((one) => ('hash' in one ? [one.hash] : [])))
  const names = new Set(allow.flatMap((one) => ('name' in one ? [one.name] : [])))
  return (bodies: readonly Body[]) => bodies.some((one) => hashes.has(one.hash) || (one.name !== null && names.has(one.name)))
}

/** The copies among bodies: exact ones, then near ones, less what is allowed. Pure. */
export function findCopies(bodies: readonly Body[], allow: readonly CopyAllowance[] = []): CopiesFound {
  const isAllowed = allowedBy(allow)
  const groups: CopyGroup[] = []
  let allowed = 0

  const byHash = new Map<string, Body[]>()
  for (const one of bodies) {
    if (one.lines.length < EXACT_LINES) continue
    const same = byHash.get(one.hash)
    if (same) same.push(one)
    else byHash.set(one.hash, [one])
  }
  for (const same of byHash.values()) {
    if (new Set(same.map((one) => one.module)).size < 2) continue
    if (isAllowed(same)) {
      allowed += 1
      continue
    }
    groups.push({ kind: 'exact', bodies: same, redundant: same[0]!.lines.length * (same.length - 1) })
  }

  /* Near: one body per distinct hash, so a variant copied exactly is counted once here. */
  const variants = [...new Map(bodies.filter((one) => one.lines.length >= NEAR_LINES).map((one) => [one.hash, one])).values()]
  const sets = variants.map((one) => new Set(one.lines))
  const holders = new Map<string, number[]>()
  sets.forEach((set, at) => {
    for (const line of set) {
      const list = holders.get(line)
      if (list) list.push(at)
      else holders.set(line, [at])
    }
  })
  const parent = variants.map((_, at) => at)
  const root = (at: number): number => (parent[at] === at ? at : (parent[at] = root(parent[at]!)))
  sets.forEach((set, a) => {
    const shared = new Map<number, number>()
    for (const line of set) {
      const list = holders.get(line)!
      if (list.length > COMMON_LINE) continue
      for (const b of list) if (b > a) shared.set(b, (shared.get(b) ?? 0) + 1)
    }
    for (const [b, count] of shared) {
      if (variants[a]!.module === variants[b]!.module) continue
      if ((2 * count) / (set.size + sets[b]!.size) >= NEAR_SIMILARITY) parent[root(a)] = root(b)
    }
  })
  const clusters = new Map<number, Body[]>()
  variants.forEach((one, at) => {
    const top = root(at)
    const list = clusters.get(top)
    if (list) list.push(one)
    else clusters.set(top, [one])
  })
  for (const cluster of clusters.values()) {
    if (cluster.length < 2 || new Set(cluster.map((one) => one.module)).size < 2) continue
    const members = bodies.filter((one) => cluster.some((variant) => variant.hash === one.hash))
    if (isAllowed(members)) {
      allowed += 1
      continue
    }
    const sizes = cluster.map((one) => one.lines.length).sort((a, b) => b - a)
    groups.push({ kind: 'near', bodies: members, redundant: sizes.slice(1).reduce((sum, one) => sum + one, 0) })
  }

  groups.sort((a, b) => b.redundant - a.redundant)
  const exact = groups.filter((one) => one.kind === 'exact').reduce((sum, one) => sum + one.redundant, 0)
  const near = groups.filter((one) => one.kind === 'near').reduce((sum, one) => sum + one.redundant, 0)
  return { groups, exact, near, count: exact + near, allowed }
}

/** The kit's record, checked: every module an `owner/repo`, a whole count, every allowance with a reason. Throws on a bad one. */
export function readCopiesRecord(raw: unknown): CopiesRecord {
  const one = raw as Partial<CopiesRecord> | null
  if (!one || typeof one !== 'object') throw new Error('copies.json is not an object')
  if (!Array.isArray(one.modules) || !one.modules.length || !one.modules.every((m) => typeof m === 'string' && /^[\w.-]+\/[\w.-]+$/.test(m))) {
    throw new Error('copies.json: `modules` is a list of owner/repo')
  }
  if (!Number.isInteger(one.count) || (one.count as number) < 0) throw new Error('copies.json: `count` is a whole number')
  const allow = one.allow ?? []
  if (!Array.isArray(allow)) throw new Error('copies.json: `allow` is a list')
  for (const entry of allow as Record<string, unknown>[]) {
    const keyed = (typeof entry?.hash === 'string' && entry.hash) || (typeof entry?.name === 'string' && entry.name)
    if (!keyed || typeof entry.reason !== 'string' || !entry.reason.trim()) throw new Error(`copies.json: every allowance has a hash or a name, and a reason (${JSON.stringify(entry)})`)
  }
  return { modules: one.modules, count: one.count as number, allow: allow as CopyAllowance[] }
}

const SKIP = new Set(['node_modules', 'dist', 'build', 'coverage'])

/** A module's sources, its tests included: every script file but its dependencies and its build. */
export function copiesSourcesOf(dir: string): { path: string; text: string }[] {
  const out: { path: string; text: string }[] = []
  const walk = (at: string) => {
    for (const entry of readdirSync(at, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue
      const full = join(at, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name) && !/\.d\.[cm]?ts$/.test(entry.name)) out.push({ path: relative(dir, full), text: readFileSync(full, 'utf8') })
    }
  }
  walk(dir)
  return out
}

/** The modules in their directories, read and checked against the record. */
export function checkCopies(record: CopiesRecord, dirs: readonly { repo: string; dir: string }[]): CopiesFound & { recorded: number } {
  const programs = record.modules.map(programOf)
  const bodies = moduleBodies(
    dirs.map(({ repo, dir }) => ({ module: programOf(repo), sources: copiesSourcesOf(resolve(dir)) })),
    programs,
  )
  return { ...findCopies(bodies, record.allow), recorded: record.count }
}

/** The record at a path, read and checked. */
export function readCopiesFile(file: string): CopiesRecord {
  if (!existsSync(file)) throw new Error(`no ${file}`)
  return readCopiesRecord(JSON.parse(readFileSync(file, 'utf8')))
}

/** Whether the count is within the record. */
export const copiesFail = (found: { count: number; recorded: number }): boolean => found.count > found.recorded

/** What a person is told: the count against the record, then the largest copies. */
export function saidCopies(found: CopiesFound & { recorded: number }, most = 15): string {
  const head = `${found.count} redundant lines in copies (${found.exact} exact, ${found.near} near), recorded ${found.recorded}${found.allowed ? `; ${found.allowed} allowed` : ''}.`
  const verdict = copiesFail(found)
    ? `FAILS check:copies: ${found.count - found.recorded} more than recorded. Move the copy into the kit, or allow it in copies.json with a reason.`
    : found.count < found.recorded
      ? `Below the record: lower \`count\` in the kit's copies.json to ${found.count}.`
      : 'At the record.'
  const list = found.groups.slice(0, most).map((group) => {
    const where = group.bodies.map((one) => `${one.module}:${one.path}:${one.line}`).join(', ')
    const name = group.bodies.find((one) => one.name)?.name
    return `  - ${group.redundant} lines, ${group.kind}${name ? ` ${name}` : ''} (${group.bodies[0]!.hash}): ${where}`
  })
  return [head, verdict, ...list].join('\n')
}
