import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

import ts from 'typescript'

/**
 * `bun run check:health [--write] [--against <ref>] [--json] [<dir>]` (2.182.0): five smells of a
 * repository's code, each a number its `health.json` records and that may only go down.
 *
 * - **files**: source files over `FILE_LINES` lines.
 * - **functions**: functions (declarations, methods, arrows, function expressions) whose body is over
 *   `FUNCTION_LINES` lines. A function inside a long one counts on its own.
 * - **cycles**: import cycles between the repository's own files (`./`, `../` and its `tsconfig.json`
 *   `paths`), each strongly connected group of two or more files once. A type-only import is no edge.
 * - **unused**: exported values (not types) that no file of the repository imports and that their own
 *   file never uses either: dead code. A package's entry points (`main`, `module`, `exports`, `bin`,
 *   read as their `src/` file) and a file anything imports whole (`*`, `import()`) are its API, never
 *   counted.
 * - **any**: the `any` keyword, written out.
 *
 * Source is `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs` and `.mts` outside `node_modules`, `dist`, `build`,
 * `coverage`, `vendor`, `fixtures` and folders whose name starts with a dot. Declarations (`.d.ts`) and
 * minified files are not source. Tests (`test/`, `tests/`, `__tests__/`, `*.test.*`, `*.spec.*`) count
 * for nothing but their imports, which keep an export alive: a test of a function is a use of it.
 *
 * The check fails when any number is above the record, naming it, and says when one is below so the
 * record comes down in the change that lowered it. With `against`, it also fails when the record itself
 * is above the record at that git ref: a pull request may lower `health.json`, never raise it.
 * Node-only; it reads files and writes nothing but `health.json` under `--write`.
 */

export const FILE_LINES = 500
export const FUNCTION_LINES = 80
export const HEALTH_FILE = 'health.json'
export const MEASURES = ['files', 'functions', 'cycles', 'unused', 'any'] as const
export type Measure = (typeof MEASURES)[number]
export type HealthCounts = Record<Measure, number>

/** One finding: where it is and what it is, for the words. */
export interface Finding {
  measure: Measure
  at: string
  what: string
}

export interface Health {
  counts: HealthCounts
  findings: Finding[]
}

const SKIP = new Set(['node_modules', 'dist', 'build', 'coverage', 'vendor', 'fixtures'])
const SOURCE = /\.(ts|tsx|js|jsx|mjs|mts)$/
const NOT_SOURCE = /\.d\.[mc]?ts$|\.min\.js$/

/** Whether a path, relative to the repository, is a test. */
export function isTestPath(path: string): boolean {
  return /(^|\/)(test|tests|__tests__)\//.test(path) || /\.(test|spec)\.[cm]?[tj]sx?$/.test(path)
}

/** The source files under `dir`, absolute, in a fixed order. */
export function sourceFiles(dir: string): string[] {
  const out: string[] = []
  const walk = (at: string) => {
    for (const name of readdirSync(at).sort()) {
      if (SKIP.has(name) || name.startsWith('.')) continue
      const path = join(at, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (SOURCE.test(name) && !NOT_SOURCE.test(name)) out.push(path)
    }
  }
  walk(dir)
  return out
}

/** `tsconfig.json`'s `paths`, as prefix pairs (`@/` → `<dir>/src/`). */
function aliasesOf(dir: string): [string, string][] {
  const file = join(dir, 'tsconfig.json')
  if (!existsSync(file)) return []
  const paths = ts.parseConfigFileTextToJson(file, readFileSync(file, 'utf8')).config?.compilerOptions?.paths ?? {}
  return Object.entries(paths as Record<string, string[]>).map(([from, to]) => {
    const target = String(to[0]).replace(/\*$/, '')
    return [from.replace(/\*$/, ''), resolve(dir, target) + (target.endsWith('/') ? '/' : '')]
  })
}

const CANDIDATES = ['', '.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx', '/index.js']

/**
 * The repository's own file an import names, or null for a package or a file not there. An alias is read from the
 * `tsconfig.json` nearest the importing file, up to the repository's own: a nested project (a template, an example)
 * spells `@/` against its own folder.
 */
function resolver(dir: string) {
  const near = new Map<string, [string, string][]>()
  const aliasesNear = (folder: string): [string, string][] => {
    const known = near.get(folder)
    if (known) return known
    const found = existsSync(join(folder, 'tsconfig.json')) || folder === dir || !folder.startsWith(dir + sep) ? aliasesOf(folder) : aliasesNear(dirname(folder))
    near.set(folder, found)
    return found
  }
  return (from: string, spec: string): string | null => {
    const alias = aliasesNear(dirname(from)).find(([prefix]) => prefix && spec.startsWith(prefix))
    const base = alias ? alias[1] + spec.slice(alias[0].length) : spec.startsWith('.') ? resolve(dirname(from), spec) : null
    if (!base) return null
    for (const stem of [base, base.replace(/\.js$/, '.ts'), base.replace(/\.js$/, '.tsx')]) {
      for (const end of CANDIDATES) {
        const path = stem + end
        if (existsSync(path) && statSync(path).isFile()) return path
      }
    }
    return null
  }
}

/** A package's entry points, as the source files they are built from. */
function entriesOf(dir: string): Set<string> {
  const entries = new Set<string>()
  let pkg: Record<string, unknown> = {}
  try {
    pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  } catch {}
  const add = (value: unknown) => {
    if (typeof value === 'string') {
      const path = resolve(dir, value)
      entries.add(path)
      entries.add(path.replace(/\/dist\//, '/src/').replace(/\.(m?js|d\.ts)$/, '.ts'))
      entries.add(path.replace(/\/dist\//, '/src/').replace(/\.(m?js|d\.ts)$/, '.tsx'))
    } else if (value && typeof value === 'object') Object.values(value).forEach(add)
  }
  for (const key of ['main', 'module', 'exports', 'bin']) add(pkg[key])
  return entries
}

const isExported = (node: ts.Node) => ts.canHaveModifiers(node) && (ts.getModifiers(node) ?? []).some((one) => one.kind === ts.SyntaxKind.ExportKeyword)

/** The five numbers of the repository at `dir`, with what makes them. */
export function measureHealth(dir: string): Health {
  const root = resolve(dir)
  const files = sourceFiles(root)
  const resolve_ = resolver(root)
  const findings: Finding[] = []
  const edges = new Map<string, string[]>()
  const exported = new Map<string, Map<string, number>>() // file → exported value → its line
  const imported = new Map<string, Set<string>>() // file → names other files import from it ('*': all)
  const sources = new Map<string, ts.SourceFile>()
  const importedFrom = (target: string) => imported.get(target) ?? imported.set(target, new Set()).get(target)!

  for (const file of files) {
    const at = relative(root, file)
    const text = readFileSync(file, 'utf8')
    const test = isTestPath(at)
    const lines = text.split('\n').length
    if (!test && lines > FILE_LINES) findings.push({ measure: 'files', at, what: `${lines} lines` })
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, /x$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    sources.set(file, source)
    const line = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
    const deps: string[] = []
    const visit = (node: ts.Node) => {
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        const spec = node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier) ? node.moduleSpecifier.text : null
        const target = spec ? resolve_(file, spec) : null
        if (target) {
          const names = importedFrom(target)
          const typeOnly = ts.isImportDeclaration(node) ? !!node.importClause?.isTypeOnly : node.isTypeOnly
          if (!typeOnly) deps.push(target)
          if (ts.isImportDeclaration(node)) {
            const clause = node.importClause
            if (!clause) names.add('*')
            else {
              if (clause.name) names.add('default')
              const bound = clause.namedBindings
              if (bound && ts.isNamespaceImport(bound)) names.add('*')
              else bound?.elements.forEach((one) => names.add((one.propertyName ?? one.name).text))
            }
          } else if (!node.exportClause || ts.isNamespaceExport(node.exportClause)) names.add('*')
          else node.exportClause.elements.forEach((one) => names.add((one.propertyName ?? one.name).text))
        }
      } else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const spec = node.arguments[0]
        const target = spec && ts.isStringLiteral(spec) ? resolve_(file, spec.text) : null
        if (target) importedFrom(target).add('*')
      } else if (!test && node.kind === ts.SyntaxKind.AnyKeyword) {
        findings.push({ measure: 'any', at: `${at}:${line(node)}`, what: 'any' })
      } else if (!test && (ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node)) && node.body) {
        const from = source.getLineAndCharacterOfPosition(node.body.getStart(source)).line
        const to = source.getLineAndCharacterOfPosition(node.body.getEnd()).line
        if (to - from + 1 > FUNCTION_LINES) findings.push({ measure: 'functions', at: `${at}:${line(node)}`, what: `${functionName(node)}, ${to - from + 1} lines` })
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    edges.set(file, deps)
    if (test) continue
    const values = new Map<string, number>()
    for (const statement of source.statements) {
      if (!isExported(statement)) continue
      if (ts.isVariableStatement(statement)) {
        for (const one of statement.declarationList.declarations) if (ts.isIdentifier(one.name)) values.set(one.name.text, line(one))
      } else if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement) || ts.isEnumDeclaration(statement)) && statement.name) {
        values.set(statement.name.text, line(statement))
      }
    }
    exported.set(file, values)
  }

  for (const group of cyclesOf(edges)) findings.push({ measure: 'cycles', at: relative(root, group[0] ?? ''), what: group.map((one) => relative(root, one)).join(' → ') })

  const entries = entriesOf(root)
  for (const [file, values] of exported) {
    const names = imported.get(file) ?? new Set()
    if (entries.has(file) || names.has('*')) continue
    const own = sources.get(file)!.text
    for (const [name, at] of values) {
      if (names.has(name)) continue
      const uses = own.match(new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}(?![\\w$])`, 'g'))?.length ?? 0
      if (uses <= 1) findings.push({ measure: 'unused', at: `${relative(root, file)}:${at}`, what: name })
    }
  }

  const counts = Object.fromEntries(MEASURES.map((measure) => [measure, findings.filter((one) => one.measure === measure).length])) as HealthCounts
  return { counts, findings }
}

function functionName(node: ts.FunctionLikeDeclaration): string {
  if (node.name) return node.name.getText()
  const parent = node.parent
  if (parent && (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent) || ts.isPropertyDeclaration(parent))) return parent.name.getText()
  return 'a function'
}

/** The strongly connected groups of two or more files (Tarjan), each in a fixed order. */
export function cyclesOf(edges: Map<string, string[]>): string[][] {
  let next = 0
  const index = new Map<string, number>()
  const low = new Map<string, number>()
  const stack: string[] = []
  const onStack = new Set<string>()
  const groups: string[][] = []
  const strong = (from: string) => {
    index.set(from, next)
    low.set(from, next++)
    stack.push(from)
    onStack.add(from)
    for (const to of edges.get(from) ?? []) {
      if (!edges.has(to)) continue
      if (!index.has(to)) {
        strong(to)
        low.set(from, Math.min(low.get(from)!, low.get(to)!))
      } else if (onStack.has(to)) low.set(from, Math.min(low.get(from)!, index.get(to)!))
    }
    if (low.get(from) !== index.get(from)) return
    const group: string[] = []
    let one: string
    do {
      one = stack.pop()!
      onStack.delete(one)
      group.push(one)
    } while (one !== from)
    if (group.length > 1 || (edges.get(from) ?? []).includes(from)) groups.push(group.sort())
  }
  for (const from of [...edges.keys()].sort()) if (!index.has(from)) strong(from)
  return groups.sort((a, b) => (a[0] ?? '').localeCompare(b[0] ?? ''))
}

/** A record read from `health.json` text: every measure a whole number, none missing. */
export function parseHealthRecord(text: string): HealthCounts {
  const value = JSON.parse(text) as Record<string, unknown>
  for (const measure of MEASURES) {
    if (!Number.isInteger(value[measure]) || (value[measure] as number) < 0) throw new Error(`${HEALTH_FILE}: "${measure}" is not a whole number.`)
  }
  return Object.fromEntries(MEASURES.map((measure) => [measure, value[measure]])) as HealthCounts
}

/** The record as written: the numbers, one per line, in the fixed order. */
export function healthRecordText(counts: HealthCounts): string {
  return `{\n${MEASURES.map((measure) => `  "${measure}": ${counts[measure]}`).join(',\n')}\n}\n`
}

/** Each measure that is above its limit, with both numbers. */
export function above(counts: HealthCounts, limit: HealthCounts): { measure: Measure; now: number; limit: number }[] {
  return MEASURES.filter((measure) => counts[measure] > limit[measure]).map((measure) => ({ measure, now: counts[measure], limit: limit[measure] }))
}

/** What the check says: the numbers against the record, what is above, and what can come down. */
export function saidHealth(health: Health, record: HealthCounts | null, base: HealthCounts | null): string {
  const out: string[] = []
  const word: Record<Measure, string> = {
    files: `files over ${FILE_LINES} lines`,
    functions: `functions over ${FUNCTION_LINES} lines`,
    cycles: 'import cycles',
    unused: 'exported values nothing uses',
    any: 'any written out',
  }
  for (const measure of MEASURES) out.push(`${health.counts[measure]} ${word[measure]}${record ? ` (record ${record[measure]})` : ''}.`)
  if (!record) out.push(`No ${HEALTH_FILE}: write one with --write.`)
  for (const one of record ? above(health.counts, record) : []) {
    out.push(`Above the record: ${one.measure} ${one.now} > ${one.limit}. Fix what this change added:`)
    for (const found of health.findings.filter((f) => f.measure === one.measure)) out.push(`  ${found.at}  ${found.what}`)
  }
  const lower = record ? MEASURES.filter((measure) => health.counts[measure] < record[measure]) : []
  if (lower.length) out.push(`Below the record: ${lower.join(', ')}. Lower ${HEALTH_FILE} in this change (--write).`)
  for (const one of record && base ? above(record, base) : []) out.push(`${HEALTH_FILE} raised ${one.measure} from ${one.limit} to ${one.now}: it may only go down.`)
  return out.join('\n')
}

/** Whether the check fails: a number above the record, or a record above the base's. */
export function healthFails(health: Health, record: HealthCounts | null, base: HealthCounts | null): boolean {
  if (!record) return true
  return above(health.counts, record).length > 0 || (base !== null && above(record, base).length > 0)
}
