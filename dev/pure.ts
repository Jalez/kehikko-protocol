/**
 * Mark every call a module makes at its top level as pure (`/*#__PURE__*\/`), in the built `dist/`, so a
 * page's bundler can drop the schemas the page never uses.
 *
 *   bun dev/pure.ts          # after `tsc`: rewrites dist/**\/*.js in place (part of `bun run build`)
 *   bun dev/pure.ts --check  # fails when a file in dist/ is not marked (CI's dist check covers it too)
 *
 * ## Why
 *
 * This package is shapes only: its top level builds zod schemas and tables of them, and does nothing
 * else (no I/O, no state). But a bundler cannot know that. `export const x = z.object({ … })` is a call,
 * and a call may have side effects, so Vite, Rollup and esbuild keep every schema of every file a page
 * reaches, used or not. A module's page that imports only the client's hooks carried the whole method
 * table, the services, the Inbox, the tracker and the agent messages: about 170 KB of this package and
 * 58 KB of zod in every module's page, and a module's page is parsed and run before it can answer the
 * host (Kehikot's performance benchmark, `dev/perf` in the host).
 *
 * The annotation is the bundlers' own convention (Rollup, esbuild, webpack/terser): a pure call whose
 * result is unused may be removed. Only calls evaluated at module load are marked — those inside a
 * function body run later and are left alone — and never in the files `package.json` lists under
 * `sideEffects` (the client's mailbox, its error reporter, its entry and `mount`), which do act on load.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'

const ROOT = join(import.meta.dir, '..')
/* `--dist <dir>`: mark another built copy (a module's installed protocol, to measure what this saves it). */
const distAt = process.argv.indexOf('--dist')
const DIST = distAt > 0 && process.argv[distAt + 1] ? process.argv[distAt + 1]! : join(ROOT, 'dist')
const MARK = '/*#__PURE__*/'
const check = process.argv.includes('--check')

const effectful = new Set(
  (JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).sideEffects as string[])
    .filter((path) => path.startsWith('./dist/'))
    .map((path) => path.slice('./dist/'.length)),
)

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return files(path)
    return entry.name.endsWith('.js') ? [path] : []
  })
}

/** Where each call evaluated at load starts, outside any function: the places to mark. */
export function pureAt(source: string): number[] {
  const file = ts.createSourceFile('x.js', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS)
  const at: number[] = []
  const deferred = (node: ts.Node) =>
    ts.isFunctionLike(node) || ts.isClassDeclaration(node) || ts.isClassExpression(node)
  const visit = (node: ts.Node) => {
    if (deferred(node)) return
    if (ts.isCallExpression(node) || ts.isNewExpression(node) || ts.isTaggedTemplateExpression(node)) {
      if (!ts.isTaggedTemplateExpression(node)) {
        const start = node.getStart(file)
        const already = source.slice(Math.max(0, start - MARK.length - 1), start).includes(MARK)
        if (!already) at.push(start)
      }
    }
    ts.forEachChild(node, visit)
  }
  for (const statement of file.statements) {
    if (ts.isVariableStatement(statement)) for (const one of statement.declarationList.declarations) if (one.initializer) visit(one.initializer)
    if (ts.isExportAssignment(statement)) visit(statement.expression)
  }
  return at
}

/** `source` with a mark at each place, inserted from the end so the places stay true. */
export function marked(source: string): string {
  const places = [...new Set(pureAt(source))].sort((a, b) => b - a)
  let out = source
  for (const at of places) out = `${out.slice(0, at)}${MARK} ${out.slice(at)}`
  return out
}

if (import.meta.main) {
  let unmarked = 0
  for (const path of files(DIST)) {
    const name = relative(DIST, path)
    if (effectful.has(name)) continue
    const source = readFileSync(path, 'utf8')
    const next = marked(source)
    if (next === source) continue
    if (check) {
      unmarked += 1
      console.error(`${name}: top-level calls not marked pure`)
    } else writeFileSync(path, next)
  }
  if (check && unmarked) process.exit(1)
}
