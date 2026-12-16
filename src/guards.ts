import { z } from './zod.js'

import { MODULE_ID } from './ids.js'

/**
 * 2.61.0. Guards: what a module says about the shell commands an agent session runs on a kehikko it is
 * placed on, so its rule reaches every agent process there — subagents included — and is held, not
 * only told. "Run heavy commands through the queue" is a guard: a manifest names the commands and
 * scripts it is about (`match`), and either has them run through its own command instead
 * (`action: 'rewrite'`, the command filled into `rewrite` shell-quoted) or refused with its `why`
 * (`action: 'deny'`).
 *
 * Who does what:
 *
 * - The MODULE declares `guards` in its manifest (top-level, like `agentSays`: a host before 2.61.0
 *   ignores it and runs the module).
 * - The HOST hands the guards of the modules PLACED on a session's kehikko in its answer to
 *   `POST /host/place` (`guards` in `placeDoorsSchema`), each with its module's id and name. A guard
 *   is active only there: a module that is installed but not on the kehikko guards nothing.
 * - The AGENT MODULE (the one that runs sessions) translates them into its CLI's hook system — a
 *   pre-tool hook on its shell tool — and decides with `guardDecision`, the ONE rule, so every agent
 *   CLI holds the same commands to the same guards.
 *
 * Safety: the rewritten command is the module's template with `{command}` replaced by the original
 * command as ONE single-quoted shell word (`shellQuote`), so nothing the agent wrote can break out of
 * it. A template names `{command}` exactly once and nothing else in braces, on one line.
 *
 * Escape: a command that sets `KEHIKOT_DIRECT` (`GUARD_ESCAPE_ENV`) to anything but empty or `0` — as
 * an assignment in front of any of its commands, or in the hook's own environment — passes every
 * guard. A denial says so, for when the person asks for a command to be run directly.
 */

/**
 * The tools a guard can be about. `shell`: an agent's shell tool (Claude Code's Bash, Codex's shell).
 * `edit` (2.78.0): an agent's file-editing tools (Claude Code's Edit, Write, MultiEdit and
 * NotebookEdit; Codex's apply_patch), decided on the file's path with `editDecision`. A host or agent
 * module before 2.78.0 drops an `edit` guard unread, and the module's other guards are kept.
 */
export const GUARD_TOOLS = ['shell', 'edit'] as const
export type GuardTool = (typeof GUARD_TOOLS)[number]

/** What a guard does with a command it matches. */
export const GUARD_ACTIONS = ['rewrite', 'deny'] as const
export type GuardAction = (typeof GUARD_ACTIONS)[number]

/** The variable that lets a command past every guard when set (not empty, not `0`). */
export const GUARD_ESCAPE_ENV = 'KEHIKOT_DIRECT'

/** The placeholder a rewrite template names once: the original command, shell-quoted. */
export const GUARD_PLACEHOLDER = '{command}'

export const GUARD_LIMITS = {
  /** Guards in one manifest; more are dropped. */
  GUARDS: 16,
  /** Patterns in `match.commands`, `match.scripts` or `allow`. */
  PATTERNS: 32,
  /** One pattern, in characters. */
  PATTERN: 120,
  /** A rewrite template, in characters. */
  TEMPLATE: 300,
  /** A guard's `why`, in characters. */
  WHY: 200,
  /** A command a guard decides on, in characters; a longer one is not looked into and passes. */
  COMMAND: 64 * 1024,
  /** How deep `sh -c '…'` is looked into. */
  DEPTH: 3,
  /** Guards in the host's answer for one session. */
  PLACED: 64,
  /** (2.78.0) A path pattern, in characters. */
  PATH: 240,
  /** (2.78.0) A path an edit guard decides on, in characters; a longer one is not looked into and passes. */
  EDIT_PATH: 4096,
} as const

/** A guard's id within its module: lowercase words joined by dashes. */
export const GUARD_ID = /^[a-z0-9][a-z0-9-]{0,39}$/

/**
 * A command pattern: words separated by single spaces. The first word is the program, compared with
 * the base name of what runs (`./node_modules/.bin/tsc` is `tsc`); each further word must equal the
 * command's word at that place, or be `*` for any one word. The pattern is a prefix: `bun test` matches
 * `bun test --watch`. No quotes, no shell syntax.
 */
export const GUARD_PATTERN = /^[A-Za-z0-9_@./:=+,%*-]+(?: [A-Za-z0-9_@./:=+,%*-]+)*$/

/** A package.json script name, as `match.scripts` names one. */
export const GUARD_SCRIPT = /^[A-Za-z0-9_@./:+-]{1,64}$/

const pattern = z.string().max(GUARD_LIMITS.PATTERN).regex(GUARD_PATTERN)
const patterns = z.array(pattern).max(GUARD_LIMITS.PATTERNS)

/**
 * 2.78.0. A path pattern for an `edit` guard: absolute (`/`) or under the home folder (`~/`), segments
 * separated by `/`. A segment `*` is any one name, `**` any number of them (none included), and `*`
 * inside a segment any run of characters but `/`. Spaces are kept (`~/Library/Application Support/…`).
 * No `..`, no `.` segments, no backslashes, no control characters, nothing else in braces or brackets.
 */
export const GUARD_PATH = /^(?:~\/|\/)(?:[^\u0000-\u001f\u007f\\/{}\[\]?]+(?:\/[^\u0000-\u001f\u007f\\/{}\[\]?]+)*)?\/?$/

/** Whether a path pattern is one this protocol reads: `GUARD_PATH`, and no `.` or `..` segment. */
export function pathPatternOk(text: string): boolean {
  if (text.length === 0 || text.length > GUARD_LIMITS.PATH || !GUARD_PATH.test(text)) return false
  return !text.split('/').some((segment) => segment === '.' || segment === '..')
}

const pathPattern = z.string().refine(pathPatternOk, 'a path pattern is absolute or starts with ~/, with no . or .. segments')
const pathPatterns = z.array(pathPattern).max(GUARD_LIMITS.PATTERNS)

/**
 * 2.78.0. The kinds of checkout an `edit` guard can name in `match.checkouts`. `main`: a file inside a
 * git repository's main checkout — the nearest `.git` above it is a directory — as opposed to a linked
 * worktree (`.git` is a file), where an agent's work belongs. Told by the agent module on its own
 * computer (`checkoutOf` in `/serve`); the rule is handed the answer.
 */
export const GUARD_CHECKOUTS = ['main'] as const
export type GuardCheckout = (typeof GUARD_CHECKOUTS)[number]

/** Whether a rewrite template is one this protocol fills: one line, `{command}` once, no other braces. */
export function templateOk(template: string): boolean {
  if (template.length === 0 || template.length > GUARD_LIMITS.TEMPLATE) return false
  if (/[\u0000-\u001f\u007f]/.test(template)) return false
  const parts = template.split(GUARD_PLACEHOLDER)
  if (parts.length !== 2) return false
  return !/[{}]/.test(parts.join(''))
}

/** One guard, as a manifest declares it. */
export const guardSchema = z
  .object({
    id: z.string().regex(GUARD_ID),
    tool: z.enum(GUARD_TOOLS),
    match: z.object({
      /** Command patterns (`GUARD_PATTERN`): `tsc`, `bun test`, `npx playwright`. A `shell` guard's. */
      commands: patterns.default([]),
      /** package.json script names, matched as `bun run <name>`, `npm run <name>`, `npm test`, `pnpm <name>`, `yarn <name>`. A `shell` guard's. */
      scripts: z.array(z.string().regex(GUARD_SCRIPT)).max(GUARD_LIMITS.PATTERNS).optional(),
      /** (2.78.0) Path patterns (`GUARD_PATH`) of the files it is about. An `edit` guard's. */
      paths: pathPatterns.optional(),
      /** (2.78.0) Kinds of checkout (`GUARD_CHECKOUTS`) whose files it is about: `main`. An `edit` guard's. */
      checkouts: z.array(z.enum(GUARD_CHECKOUTS)).max(GUARD_CHECKOUTS.length).optional(),
    }),
    /** Command patterns that pass this guard even when `match` names them: `tsc --version`, `bun test --help`. A `shell` guard's. */
    allow: patterns.optional(),
    /** (2.78.0) Path patterns that pass this guard even when `match` names them. An `edit` guard's. */
    allowPaths: pathPatterns.optional(),
    action: z.enum(GUARD_ACTIONS),
    /** For `rewrite`: the command to run instead, naming `{command}` once (`templateOk`). */
    rewrite: z.string().optional(),
    /** Why, in plain text, said to the agent whenever the guard acts. */
    why: z.string().trim().min(1).max(GUARD_LIMITS.WHY),
  })
  .refine(
    (g) => g.tool !== 'shell' || g.match.commands.length > 0 || (g.match.scripts?.length ?? 0) > 0,
    'a shell guard matches at least one command or script',
  )
  .refine(
    (g) => g.tool !== 'edit' || (g.match.paths?.length ?? 0) > 0 || (g.match.checkouts?.length ?? 0) > 0,
    'an edit guard matches at least one path or kind of checkout',
  )
  .refine((g) => g.tool !== 'edit' || g.action === 'deny', 'an edit guard denies; there is nothing to rewrite a file edit into')
  .refine((g) => g.action !== 'rewrite' || (typeof g.rewrite === 'string' && templateOk(g.rewrite)), 'a rewrite names {command} once, on one line, with no other braces')
  .refine((g) => g.action !== 'deny' || g.rewrite === undefined, 'a deny guard has no rewrite')
export type Guard = z.infer<typeof guardSchema>

/** Keep the guards that parse, first of each id, at most `most`. A list that is not one is none. */
function keepParsed<T extends { id: string }>(raw: unknown, schema: z.ZodType<T>, most: number, key: (one: T) => string = (one) => one.id): T[] {
  if (!Array.isArray(raw)) return []
  const out: T[] = []
  const seen = new Set<string>()
  for (const one of raw) {
    const parsed = schema.safeParse(one)
    if (!parsed.success || seen.has(key(parsed.data))) continue
    seen.add(key(parsed.data))
    out.push(parsed.data)
    if (out.length >= most) break
  }
  return out
}

/**
 * `guards` in a manifest: the ones that parse, first of each id, at most `GUARD_LIMITS.GUARDS`. One that
 * does not parse is dropped and the rest kept, never fatal.
 */
export const guardsSchema = z.unknown().transform((raw) => keepParsed(raw, guardSchema as unknown as z.ZodType<Guard>, GUARD_LIMITS.GUARDS))

/** A guard as the host hands it for a session: the guard, and which placed module it is from. */
export const placedGuardSchema = z
  .object({
    module: z.string().regex(MODULE_ID),
    name: z.string().max(80).catch(''),
    guard: guardSchema,
  })
export type PlacedGuard = z.infer<typeof placedGuardSchema>

/** `guards` in the host's answer: the ones that parse, first of each module and id. */
export const placedGuardsSchema = z
  .unknown()
  .transform((raw) => keepParsed(raw, placedGuardSchema as unknown as z.ZodType<PlacedGuard & { id: string }>, GUARD_LIMITS.PLACED, (one) => `${one.module}/${one.guard.id}`))

/* ------------------------------------------------------------------------ *
 * Reading a shell command
 * ------------------------------------------------------------------------ */

/** One simple command of a shell line: its words with the leading `NAME=value` assignments taken out. */
export interface ShellCommand {
  words: string[]
  env: Record<string, string>
}

const ASSIGNMENT = /^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/

/**
 * A shell line as its simple commands, quotes removed (`a && b; c | d` is three... four). Pure and
 * conservative: it reads what a POSIX shell would split on (`;` `&` `|` `&&` `||` newlines, `(` `)`,
 * `$(` and backticks, so a command substitution is a command of its own), quotes and backslashes,
 * comments, redirections (dropped with their target) and here-documents. Expansions are not expanded.
 * It never throws; something it cannot read is read as words.
 *
 * A here-document's body (`<<EOF` … `EOF`, `<<-EOF` with its tabs) is what a command READS, not
 * what the shell runs: its lines are data, so prose in a `gh issue create --body-file - <<'EOF'` that
 * mentions a loop is no loop (Jalez/kehikko#567). Two exceptions keep a real command in sight: the
 * command substitutions in an unquoted body (`$(…)`, backticks), which the shell does run, and a body
 * a shell reads as its script (`bash <<EOF`, `cat <<EOF | sh`), which is read as commands.
 */
export function shellCommands(line: string): ShellCommand[] {
  const out: ShellCommand[] = []
  /* Here-documents opened on the current line, read once its newline is reached. */
  const pending: { delimiter: string; tabs: boolean; quoted: boolean; script: boolean; at: number }[] = []
  let words: string[] = []
  let word = ''
  let inWord = false
  let dropNext = false
  const endWord = (): void => {
    if (inWord) {
      if (dropNext) dropNext = false
      else words.push(word)
    }
    word = ''
    inWord = false
  }
  const endCommand = (): void => {
    endWord()
    dropNext = false
    if (words.length) {
      const env: Record<string, string> = {}
      let at = 0
      for (; at < words.length; at++) {
        const m = ASSIGNMENT.exec(words[at]!)
        if (!m) break
        env[m[1]!] = m[2]!
      }
      out.push({ words: words.slice(at), env })
    }
    words = []
  }
  const n = line.length
  for (let i = 0; i < n; i++) {
    const c = line[i]!
    if (c === '\\') {
      if (i + 1 < n) {
        if (line[i + 1] !== '\n') {
          word += line[i + 1]
          inWord = true
        }
        i++
      }
      continue
    }
    if (c === "'") {
      const close = line.indexOf("'", i + 1)
      const end = close === -1 ? n : close
      word += line.slice(i + 1, end)
      inWord = true
      i = end
      continue
    }
    if (c === '"') {
      inWord = true
      let j = i + 1
      for (; j < n && line[j] !== '"'; j++) {
        if (line[j] === '\\' && j + 1 < n && '"\\$`\n'.includes(line[j + 1]!)) {
          if (line[j + 1] !== '\n') word += line[j + 1]
          j++
        } else word += line[j]
      }
      i = j
      continue
    }
    if (c === ' ' || c === '\t') {
      endWord()
      continue
    }
    if (c === '#' && !inWord) {
      const nl = line.indexOf('\n', i)
      i = nl === -1 ? n : nl - 1
      continue
    }
    /* `<<` inside `$(( ))` or `(( ))` is a shift, not a here-document. */
    if (c === '<' && line[i + 1] === '<' && line[i + 2] !== '<' && line.lastIndexOf('((', i) <= line.lastIndexOf('))', i)) {
      /* A here-document: its delimiter is read here, its body when this line's newline is reached. */
      endWord()
      let j = i + 2
      const tabs = line[j] === '-'
      if (tabs) j++
      while (j < n && (line[j] === ' ' || line[j] === '\t')) j++
      let delimiter = ''
      let quoted = false
      for (; j < n && !' \t\n;&|<>()'.includes(line[j]!); j++) {
        const d = line[j]!
        if (d === "'" || d === '"') {
          quoted = true
          const close = line.indexOf(d, j + 1)
          const end = close === -1 ? n : close
          delimiter += line.slice(j + 1, end)
          j = end
        } else if (d === '\\' && j + 1 < n) {
          quoted = true
          delimiter += line[++j]
        } else delimiter += d
      }
      const program = [...words, ...(inWord ? [word] : [])].find((w) => !ASSIGNMENT.test(w))
      const script = program !== undefined && (SHELLS.includes(baseName(program)) || program === 'source' || program === '.') && !words.some((w) => /^-[a-z]*c[a-z]*$/.test(w))
      if (delimiter) pending.push({ delimiter, tabs, quoted, script, at: j })
      i = j - 1
      continue
    }
    if ((c === '\n' || c === '\r') && pending.length) {
      endCommand()
      i = hereBodies(line, i, n, pending.splice(0), out)
      continue
    }
    if (c === '<' || c === '>' || (c === '&' && line[i + 1] === '>')) {
      /* A redirection: a file descriptor number before it is not a word, and its target is dropped. */
      if (inWord && /^\d+$/.test(word)) {
        word = ''
        inWord = false
      } else endWord()
      let j = i + 1
      while (j < n && '<>&|'.includes(line[j]!)) j++
      i = j - 1
      /* `>&2`, `2>&-`: the target is the digits or dash, read as the next word and dropped. */
      dropNext = true
      continue
    }
    if (c === '$' && line[i + 1] === '(') {
      endCommand()
      i++
      continue
    }
    if (c === ';' || c === '&' || c === '|' || c === '\n' || c === '\r' || c === '(' || c === ')' || c === '`') {
      endCommand()
      continue
    }
    word += c
    inWord = true
  }
  endCommand()
  return out
}

/** A shell after a pipe on the rest of a line, with no `-c`: what the pipe carries is its script (`cat <<EOF | sh`). */
const PIPED_SHELL = /\|\s*(?:\S*\/)?(?:sh|bash|zsh|dash)(?=[\s;&|)]|$)(?![^|;&\n]*\s-[a-z]*c)/

/** The command substitutions an unquoted here-document's body runs: `$(…)` (balanced) and backticks. */
function substitutions(body: string): string[] {
  const out: string[] = []
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '\\') {
      i++
      continue
    }
    if (body[i] === '`') {
      const close = body.indexOf('`', i + 1)
      if (close === -1) break
      out.push(body.slice(i + 1, close))
      i = close
    } else if (body[i] === '$' && body[i + 1] === '(') {
      let depth = 1
      let j = i + 2
      for (; j < body.length && depth; j++) {
        if (body[j] === '(') depth++
        else if (body[j] === ')') depth--
      }
      out.push(body.slice(i + 2, depth ? j : j - 1))
      i = j - 1
    }
  }
  return out
}

/**
 * The bodies of the here-documents opened on the line that ends at `newline`, in order: each runs to a
 * line that is its delimiter (tabs first taken off for `<<-`), or to the end. Data, but for what a
 * shell runs of it (see `shellCommands`), which goes in `out`. Answers where reading goes on: the
 * newline ending the last delimiter's line (or the end).
 */
function hereBodies(line: string, newline: number, n: number, docs: readonly { delimiter: string; tabs: boolean; quoted: boolean; script: boolean; at: number }[], out: ShellCommand[]): number {
  let at = newline + (line[newline] === '\r' && line[newline + 1] === '\n' ? 2 : 1)
  for (const doc of docs) {
    const piped = PIPED_SHELL.test(line.slice(doc.at, newline))
    const body: string[] = []
    let ended = false
    while (at < n) {
      const nl = line.indexOf('\n', at)
      const end = nl === -1 ? n : nl
      const raw = line.slice(at, end).replace(/\r$/, '')
      at = end + 1
      if ((doc.tabs ? raw.replace(/^\t+/, '') : raw) === doc.delimiter) {
        ended = true
        break
      }
      body.push(raw)
    }
    const text = body.join('\n')
    if (doc.script || piped) out.push(...shellCommands(text))
    else if (!doc.quoted) for (const one of substitutions(text)) out.push(...shellCommands(one))
    if (!ended) return n
  }
  return Math.min(at, n) - 1
}

/** A word as one single-quoted shell word: `it's` → `'it'\''s'`. The only quoting a rewrite uses. */
export function shellQuote(text: string): string {
  return `'${text.replace(/'/g, `'\\''`)}'`
}

/** The base name of a program: `./node_modules/.bin/tsc` → `tsc`. */
const baseName = (word: string): string => word.slice(word.lastIndexOf('/') + 1)

/** Programs that run the program after them (with their own flags first). */
const WRAPPERS: Record<string, { flagsWithValue: readonly string[] }> = {
  env: { flagsWithValue: ['-u', '--unset', '-C', '--chdir', '-S'] },
  time: { flagsWithValue: ['-f', '-o'] },
  nice: { flagsWithValue: ['-n'] },
  nohup: { flagsWithValue: [] },
  exec: { flagsWithValue: ['-a'] },
  command: { flagsWithValue: [] },
  builtin: { flagsWithValue: [] },
  timeout: { flagsWithValue: ['-s', '--signal', '-k', '--kill-after'] },
  caffeinate: { flagsWithValue: ['-t', '-w'] },
  npx: { flagsWithValue: ['-p', '--package'] },
  bunx: { flagsWithValue: ['-p', '--package'] },
  pnpx: { flagsWithValue: [] },
}

/** Subcommands of package managers that run the package after them: `bun x tsc`, `pnpm exec tsc`. */
const RUNS_PACKAGE: Record<string, readonly string[]> = { bun: ['x'], pnpm: ['exec', 'dlx'], yarn: ['exec', 'dlx'], npm: ['exec'] }

/**
 * A command's words with what runs it taken off: `env`, `time`, `nice -n 5`, `timeout 60`, `npx`,
 * `bun x`, `pnpm exec` … and the assignments `env` takes. Its env gathers those assignments too.
 */
export function unwrapped(command: ShellCommand): ShellCommand {
  let words = command.words
  const env = { ...command.env }
  for (let guard = 0; guard < 8 && words.length; guard++) {
    const program = baseName(words[0]!)
    const wrapper = Object.hasOwn(WRAPPERS, program) ? WRAPPERS[program] : undefined
    if (wrapper) {
      let at = 1
      let duration = program === 'timeout'
      while (at < words.length) {
        const w = words[at]!
        const m = program === 'env' ? ASSIGNMENT.exec(w) : null
        if (m) {
          env[m[1]!] = m[2]!
          at++
        } else if (w === '--') {
          at++
          break
        } else if (w.startsWith('-')) at += wrapper.flagsWithValue.includes(w) ? 2 : 1
        else if (duration && /^\d+(\.\d+)?[smhd]?$/.test(w)) {
          duration = false
          at++
        }
        else if (program === 'nice' && /^-?\d+$/.test(w)) at++
        else break
      }
      words = words.slice(at)
      continue
    }
    const runs = Object.hasOwn(RUNS_PACKAGE, program) ? RUNS_PACKAGE[program]! : []
    if (words.length > 1 && runs.includes(words[1]!)) {
      words = words.slice(2)
      while (words.length && words[0]!.startsWith('-')) words = words.slice(1)
      continue
    }
    break
  }
  return { words, env }
}

const SHELLS = ['sh', 'bash', 'zsh', 'dash']

/** Every simple command a line runs, looking into `sh -c '…'` (to `GUARD_LIMITS.DEPTH`), each unwrapped. */
export function commandsRun(line: string, depth = 0): ShellCommand[] {
  const out: ShellCommand[] = []
  for (const raw of shellCommands(line)) {
    const one = unwrapped(raw)
    out.push(one)
    if (depth < GUARD_LIMITS.DEPTH && one.words.length >= 3 && SHELLS.includes(baseName(one.words[0]!))) {
      const c = one.words.findIndex((w, i) => i > 0 && /^-[a-z]*c[a-z]*$/.test(w))
      const inner = c > 0 ? one.words[c + 1] : undefined
      if (inner !== undefined) out.push(...commandsRun(inner, depth + 1).map((cmd) => ({ words: cmd.words, env: { ...one.env, ...cmd.env } })))
    }
  }
  return out
}

/* ------------------------------------------------------------------------ *
 * Matching
 * ------------------------------------------------------------------------ */

/** Whether a command pattern (`GUARD_PATTERN`) matches a command's words. */
export function patternMatches(pattern: string, words: readonly string[]): boolean {
  const want = pattern.split(' ')
  if (want.length > words.length || !words.length) return false
  if (want[0] !== '*' && want[0] !== baseName(words[0]!)) return false
  for (let i = 1; i < want.length; i++) if (want[i] !== '*' && want[i] !== words[i]) return false
  return true
}

const MANAGERS = ['npm', 'pnpm', 'yarn', 'bun']
/** Flags of a package manager, before its subcommand, that take the next word. */
const MANAGER_FLAGS_WITH_VALUE = ['--cwd', '--prefix', '-C', '--dir', '--filter', '-F', '--workspace', '-w']
/** Subcommands that are the manager's own, not a script, when said without `run`. */
const BUILTIN: Record<string, readonly string[]> = {
  bun: ['test', 'build', 'install', 'i', 'add', 'a', 'remove', 'rm', 'x', 'init', 'create', 'upgrade', 'link', 'unlink', 'pm', 'run', 'exec', 'repl', 'outdated', 'update', 'publish', 'patch', 'audit', 'info', 'why', 'help'],
  pnpm: ['install', 'i', 'add', 'remove', 'rm', 'update', 'up', 'exec', 'dlx', 'run', 'create', 'init', 'link', 'publish', 'outdated', 'list', 'ls', 'why', 'audit', 'store', 'help'],
  yarn: ['install', 'add', 'remove', 'upgrade', 'up', 'exec', 'dlx', 'run', 'create', 'init', 'link', 'publish', 'outdated', 'list', 'why', 'audit', 'cache', 'config', 'workspace', 'workspaces', 'help'],
}
/** `npm <name>` that runs a script of that name. */
const NPM_SCRIPTS: Record<string, string> = { test: 'test', t: 'test', tst: 'test', start: 'start', stop: 'stop', restart: 'restart' }

/** The package.json script a command runs (`bun run test`, `npm test`, `pnpm lint`), or null. */
export function scriptRun(words: readonly string[]): string | null {
  if (!words.length) return null
  const manager = baseName(words[0]!)
  if (!MANAGERS.includes(manager)) return null
  let at = 1
  while (at < words.length && words[at]!.startsWith('-')) at += MANAGER_FLAGS_WITH_VALUE.includes(words[at]!) ? 2 : 1
  const sub = words[at]
  if (sub === undefined) return null
  if (sub === 'run' || sub === 'run-script') {
    at++
    while (at < words.length && words[at]!.startsWith('-')) at += MANAGER_FLAGS_WITH_VALUE.includes(words[at]!) ? 2 : 1
    return words[at] ?? null
  }
  if (manager === 'npm') return Object.hasOwn(NPM_SCRIPTS, sub) ? NPM_SCRIPTS[sub]! : null
  const builtin = Object.hasOwn(BUILTIN, manager) ? BUILTIN[manager]! : []
  /* `pnpm test` and `yarn test` run the script; `bun test` is bun's own runner. */
  if ((manager === 'pnpm' || manager === 'yarn') && sub === 'test') return 'test'
  return builtin.includes(sub) ? null : sub
}

/** Whether one simple command is what a guard is about, and not something its `allow` lets past. */
export function guardMatches(guard: Guard, command: ShellCommand): boolean {
  if (guard.tool !== 'shell' || !command.words.length) return false
  const allowed = (guard.allow ?? []).some((p) => patternMatches(p, command.words))
  if (allowed) return false
  if (guard.match.commands.some((p) => patternMatches(p, command.words))) return true
  const script = guard.match.scripts?.length ? scriptRun(command.words) : null
  return script !== null && guard.match.scripts!.includes(script)
}

const escapes = (value: string | undefined): boolean => value !== undefined && value !== '' && value !== '0'

/** Whether a line, or the environment it runs in, asks to pass every guard (`GUARD_ESCAPE_ENV`). */
export function escaped(commands: readonly ShellCommand[], env: Record<string, string | undefined> = {}): boolean {
  if (escapes(env[GUARD_ESCAPE_ENV])) return true
  return commands.some((one) => escapes(one.env[GUARD_ESCAPE_ENV]))
}

/** What becomes of a command a session is about to run. */
export type GuardDecision =
  | { action: 'pass' }
  | { action: 'rewrite'; module: string; name: string; guard: Guard; command: string; why: string }
  | { action: 'deny'; module: string; name: string; guard: Guard; why: string }

/** A rewrite template filled with the original command, shell-quoted. Null for a template this protocol does not fill. */
export function fillTemplate(template: string, command: string): string | null {
  if (!templateOk(template)) return null
  return template.replace(GUARD_PLACEHOLDER, () => shellQuote(command))
}

/**
 * THE RULE (2.61.0): what becomes of `command`, run with `tool`, under the guards of the modules placed
 * on the session's kehikko. Pure.
 *
 * - `pass` for another tool, an empty or overlong command, an escaped one (`escaped`), or one no guard
 *   matches.
 * - Of the guards that match any simple command in it, a `deny` wins over a `rewrite` (it says the
 *   command must not run); otherwise the first rewrite in order, its template filled with the WHOLE
 *   original command, quoted (`fillTemplate`).
 */
export function guardDecision(
  guards: readonly PlacedGuard[],
  command: string,
  options: { tool?: GuardTool; env?: Record<string, string | undefined> } = {},
): GuardDecision {
  const tool = options.tool ?? 'shell'
  if (typeof command !== 'string' || !command.trim() || command.length > GUARD_LIMITS.COMMAND) return { action: 'pass' }
  const relevant = guards.filter((one) => one.guard.tool === tool)
  if (!relevant.length) return { action: 'pass' }
  const commands = commandsRun(command)
  if (escaped(commands, options.env)) return { action: 'pass' }
  const hits = relevant.filter((one) => commands.some((cmd) => guardMatches(one.guard, cmd)))
  const deny = hits.find((one) => one.guard.action === 'deny')
  if (deny) return { action: 'deny', module: deny.module, name: deny.name || deny.module, guard: deny.guard, why: deny.guard.why }
  for (const one of hits) {
    const filled = one.guard.rewrite === undefined ? null : fillTemplate(one.guard.rewrite, command)
    if (filled !== null) return { action: 'rewrite', module: one.module, name: one.name || one.module, guard: one.guard, command: filled, why: one.guard.why }
  }
  return { action: 'pass' }
}

const flat = (text: string, max = 300): string => {
  const one = text.replace(/[\s\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim()
  return one.length > max ? `${one.slice(0, max - 1)}…` : one
}

/**
 * The words an agent is told when a guard acts, in one wording for every agent module: for a deny, the
 * reason the tool call is refused; for a rewrite, the note beside the result. The module's `why` is
 * quoted, as text to read.
 */
export function guardSays(decision: Exclude<GuardDecision, { action: 'pass' }>): string {
  const who = `${flat(decision.name, 80)} (a module on this kehikko)`
  const why = JSON.stringify(flat(decision.why))
  if (decision.action === 'deny' && decision.guard.tool === 'edit') {
    return `Refused by ${who}, guard ${decision.guard.id}: ${why}. Only if the person asks for this file to be edited here directly, they can start the session with ${GUARD_ESCAPE_ENV}=1.`
  }
  if (decision.action === 'deny') {
    return `Refused by ${who}, guard ${decision.guard.id}: ${why}. Use that module instead. Only if the person asks for this command to run directly, put ${GUARD_ESCAPE_ENV}=1 in front of it.`
  }
  /* 2.181.4: the agent wrote the command, so it is not said back to it; only what was put around it. */
  const around = decision.guard.rewrite === undefined ? null : wrapped(decision.guard.rewrite, decision.command)
  return `${who} ran this command through its own instead (guard ${decision.guard.id}): ${why}. The command run was: ${around ?? flat(decision.command, 600)}`
}

/** A rewrite as its template, with "your command" where the original went; null when the command run is not that template filled. */
function wrapped(template: string, command: string): string | null {
  const at = template.indexOf(GUARD_PLACEHOLDER)
  if (at < 0) return null
  const before = template.slice(0, at)
  const after = template.slice(at + GUARD_PLACEHOLDER.length)
  if (!command.startsWith(before) || !command.endsWith(after) || command.length < before.length + after.length) return null
  return flat(`${before}(your command, as you wrote it, quoted)${after}`, 600)
}

/* ------------------------------------------------------------------------ *
 * Edits (2.78.0)
 * ------------------------------------------------------------------------ */

/** A path made plain for matching: repeated and trailing slashes go, `.` segments go, `..` steps up. Absolute in, absolute out; anything else is null. */
export function plainPath(path: string): string | null {
  if (typeof path !== 'string' || !path.startsWith('/') || path.length > GUARD_LIMITS.EDIT_PATH) return null
  if (/[\u0000]/.test(path)) return null
  const out: string[] = []
  for (const segment of path.split('/')) {
    if (segment === '' || segment === '.') continue
    if (segment === '..') out.pop()
    else out.push(segment)
  }
  return `/${out.join('/')}`
}

/** One segment of a path pattern as a regular expression: `*` is any run of characters but `/`. */
const REGEX_SPECIAL = /[.*+?^$()|[\]\\{}]/g
const segmentRe = (segment: string): RegExp => {
  const pieces = segment.split('*').map((piece) => piece.replace(REGEX_SPECIAL, (c) => `\\${c}`))
  return new RegExp(`^${pieces.join('[^/]*')}$`)
}

/**
 * Whether a path pattern (`GUARD_PATH`) matches an absolute path. `~/` is `home`; a pattern ending in
 * `/` or `/**` matches everything under that folder (the folder itself included). Pure.
 */
export function pathMatches(pattern: string, path: string, home: string | null): boolean {
  if (!pathPatternOk(pattern)) return false
  const plain = plainPath(path)
  if (plain === null) return false
  let absolute = pattern
  if (pattern.startsWith('~/')) {
    const root = home === null ? null : plainPath(home)
    if (root === null) return false
    absolute = `${root === '/' ? '' : root}/${pattern.slice(2)}`
  }
  if (absolute.endsWith('/')) absolute = `${absolute}**`
  const want = absolute.split('/').filter(Boolean)
  const have = plain.split('/').filter(Boolean)
  const walk = (w: number, h: number): boolean => {
    if (w === want.length) return h === have.length
    if (want[w] === '**') {
      for (let at = h; at <= have.length; at++) if (walk(w + 1, at)) return true
      return false
    }
    return h < have.length && segmentRe(want[w]!).test(have[h]!) && walk(w + 1, h + 1)
  }
  return walk(0, 0)
}

/** What the agent module knows about the file an edit is for, from its own computer. */
export interface EditFacts {
  /** The person's home folder, for `~/` patterns. Null: such patterns match nothing. */
  home?: string | null
  /** The kind of checkout the file is in (`checkoutOf` in `/serve`): `main`, `linked`, or null for none. */
  checkout?: GuardCheckout | 'linked' | null
  /** The hook's environment: `KEHIKOT_DIRECT` there passes every guard. */
  env?: Record<string, string | undefined>
}

/** Whether an `edit` guard is about a file, and its `allowPaths` do not let it past. Pure. */
export function editGuardMatches(guard: Guard, path: string, facts: EditFacts = {}): boolean {
  if (guard.tool !== 'edit') return false
  const home = facts.home ?? null
  if ((guard.allowPaths ?? []).some((p) => pathMatches(p, path, home))) return false
  if ((guard.match.paths ?? []).some((p) => pathMatches(p, path, home))) return true
  return facts.checkout === 'main' && (guard.match.checkouts ?? []).includes('main')
}

/**
 * THE RULE for edits (2.78.0): what becomes of a file edit at `path` (absolute: the agent module
 * resolves a relative one against the session's folder first) under the `edit` guards of the modules
 * placed on the session's kehikko. `pass` or `deny`, the first matching guard in order; never a
 * rewrite. An empty, relative or overlong path, or `KEHIKOT_DIRECT` in the hook's environment, passes.
 * Pure: the file's checkout is told in `facts`.
 */
export function editDecision(guards: readonly PlacedGuard[], path: string, facts: EditFacts = {}): GuardDecision {
  if (plainPath(path) === null) return { action: 'pass' }
  if (escapes(facts.env?.[GUARD_ESCAPE_ENV])) return { action: 'pass' }
  const hit = guards.find((one) => one.guard.tool === 'edit' && one.guard.action === 'deny' && editGuardMatches(one.guard, path, facts))
  if (!hit) return { action: 'pass' }
  return { action: 'deny', module: hit.module, name: hit.name || hit.module, guard: hit.guard, why: hit.guard.why }
}

/** The tool names of the agent CLIs whose calls edit a file, and where each says which file. */
export const EDIT_TOOL_PATHS: Readonly<Record<string, readonly string[]>> = {
  /* Claude Code */
  Edit: ['file_path'],
  Write: ['file_path'],
  MultiEdit: ['file_path'],
  NotebookEdit: ['notebook_path'],
}

/** The files a tool call edits, from its name and input (`EDIT_TOOL_PATHS`); empty for any other tool. */
export function editedPaths(tool: unknown, input: unknown): string[] {
  if (typeof tool !== 'string' || !Object.hasOwn(EDIT_TOOL_PATHS, tool)) return []
  if (typeof input !== 'object' || input === null) return []
  const out: string[] = []
  for (const key of EDIT_TOOL_PATHS[tool]!) {
    const value = (input as Record<string, unknown>)[key]
    if (typeof value === 'string' && value) out.push(value)
  }
  return out
}

/* ------------------------------------------------------------------------ *
 * Every tool call, every guard kind (2.80.0)
 * ------------------------------------------------------------------------ */

/**
 * 2.80.0. The agent CLIs whose tool names this protocol knows (`CLI_TOOLS`). An agent module names its
 * own when it asks `toolCallDecision` (or `checkToolCall` in `/serve`) about a call.
 */
export const AGENT_CLIS = ['claude', 'codex', 'vibe', 'antigravity', 'opencode'] as const
export type AgentCli = (typeof AGENT_CLIS)[number]

/**
 * How one tool of a CLI is read for its guards: a `shell` tool's command is the input's `command` key
 * (and `env`, when the tool takes one, its own environment); an `edit` tool's files are the input's
 * `paths` keys, or the files a patch in its `patch` key adds, updates, deletes or moves to
 * (`patchPaths`).
 */
export type ToolReading =
  | { kind: 'shell'; command: string; env?: string }
  | { kind: 'edit'; paths: readonly string[] }
  | { kind: 'edit'; patch: string }

const shell = (command = 'command', env?: string): ToolReading => (env ? { kind: 'shell', command, env } : { kind: 'shell', command })
const files = (...paths: string[]): ToolReading => ({ kind: 'edit', paths })
const patch = (key: string): ToolReading => ({ kind: 'edit', patch: key })

/**
 * THE TABLE (2.80.0): each agent CLI's tools, by the name its pre-tool hook (or plugin) is given, and
 * what kind of guard holds them. A tool not here is held by no guard. A new tool, or a new CLI, is a
 * row here and a protocol release: every agent module that routes its calls through
 * `toolCallDecision` holds it on its next pin.
 */
export const CLI_TOOLS: Readonly<Record<AgentCli, Readonly<Record<string, ToolReading>>>> = {
  /* Claude Code: PreToolUse `tool_name` / `tool_input`. */
  claude: {
    Bash: shell(),
    Edit: files('file_path'),
    Write: files('file_path'),
    MultiEdit: files('file_path'),
    NotebookEdit: files('notebook_path'),
  },
  /* Codex: PreToolUse names its shell tools `Bash` and its file edits `apply_patch`, both with the text in `tool_input.command`. */
  codex: {
    Bash: shell(),
    apply_patch: patch('command'),
  },
  /* Mistral Vibe: `pre_tool` with qualified names; `process.start` takes its own `env`. */
  vibe: {
    'file_system.bash': shell(),
    'process.start': shell('command', 'env'),
    'file_system.write_file': files('file_path', 'path'),
    'file_system.edit': files('file_path', 'path'),
    'file_system.search_replace': files('file_path', 'path'),
  },
  /* Antigravity (`agy`): PreToolUse `toolCall: { name, args }`. */
  antigravity: {
    run_command: shell('CommandLine'),
    write_to_file: files('TargetFile'),
    replace_file_content: files('TargetFile'),
    multi_replace_file_content: files('TargetFile'),
  },
  /* OpenCode: a plugin's `tool.execute.before` (`tool`, `args`); `path` in newer releases, `filePath` before. */
  opencode: {
    bash: shell(),
    edit: files('filePath', 'path'),
    write: files('filePath', 'path'),
    multiedit: files('filePath', 'path'),
    patch: patch('patchText'),
    apply_patch: patch('patchText'),
  },
}

/** How a CLI's tool is read (`CLI_TOOLS`), or null for a CLI or tool this protocol does not know. */
export function toolReading(cli: unknown, tool: unknown): ToolReading | null {
  if (typeof cli !== 'string' || typeof tool !== 'string' || !Object.hasOwn(CLI_TOOLS, cli)) return null
  const tools = CLI_TOOLS[cli as AgentCli]
  return Object.hasOwn(tools, tool) ? tools[tool]! : null
}

const PATCH_FILE = /^\*\*\* (?:(?:Add|Update|Delete) File|Move to): (.+?)\s*$/

/** The files a patch in Codex's (and OpenCode's) `*** Begin Patch` format adds, updates, deletes or moves to, in order, each once. */
export function patchPaths(text: unknown): string[] {
  if (typeof text !== 'string') return []
  const out: string[] = []
  for (const line of text.split(/\r?\n/)) {
    const hit = PATCH_FILE.exec(line)
    if (hit && hit[1] && !out.includes(hit[1])) out.push(hit[1])
  }
  return out
}

/** One tool call as an agent module's hook is given it. `cwd`: the session's folder, against which a relative path is read. */
export interface ToolCall {
  cli: AgentCli | string
  tool: unknown
  input: unknown
  cwd?: string | null
}

/** What the agent module knows from its own computer, for `toolCallDecision`. */
export interface ToolFacts {
  /** The person's home folder, for `~/` path patterns. */
  home?: string | null
  /** The kind of checkout a file is in (`checkoutOf` in `/serve`). Asked only when an edit guard is placed. */
  checkoutOf?: (path: string) => GuardCheckout | 'linked' | null
  /** The hook's environment: `KEHIKOT_DIRECT` there passes every guard. */
  env?: Record<string, string | undefined>
}

/** What becomes of a tool call: as it is, refused, or (a shell command) run as `command` instead, written into the input's `field`. */
export type ToolCallDecision =
  | { action: 'pass' }
  | Extract<GuardDecision, { action: 'deny' }>
  | (Extract<GuardDecision, { action: 'rewrite' }> & { field: string })

const record = (value: unknown): Record<string, unknown> | null => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null)

/**
 * THE ONE ENTRY (2.80.0): what becomes of ANY tool call an agent session makes, under every kind of
 * guard the modules placed on its kehikko declare. Every agent module routes every pre-tool call
 * through this (or `checkToolCall` in `/serve`, which tells it the computer's facts), so a guard kind
 * added later is held everywhere on a pin bump. Pure.
 *
 * - The tool is read by the CLI's table (`CLI_TOOLS`); a tool not there passes.
 * - A shell tool: `guardDecision` on its command (with its own `env`, if it takes one, and the hook's).
 *   A rewrite names the input key the new command goes in (`field`).
 * - An edit tool: `editDecision` on each file it edits, a relative path read against `cwd` (none: that
 *   file is not looked into); the first refusal wins.
 */
export function toolCallDecision(guards: readonly PlacedGuard[], call: ToolCall, facts: ToolFacts = {}): ToolCallDecision {
  const reading = toolReading(call?.cli, call?.tool)
  const input = record(call?.input)
  if (!reading || !input) return { action: 'pass' }
  if (reading.kind === 'shell') {
    const command = input[reading.command]
    if (typeof command !== 'string') return { action: 'pass' }
    const env: Record<string, string | undefined> = {}
    const own = reading.env ? record(input[reading.env]) : null
    if (own) for (const [name, value] of Object.entries(own)) if (typeof value === 'string') env[name] = value
    Object.assign(env, facts.env ?? {})
    const decision = guardDecision(guards, command, { tool: 'shell', env })
    if (decision.action === 'rewrite') return { ...decision, field: reading.command }
    return decision as ToolCallDecision
  }
  if (!guards.some((one) => one.guard.tool === 'edit')) return { action: 'pass' }
  for (const path of editedFiles(call)) {
    const decision = editDecision(guards, path, { home: facts.home ?? null, checkout: facts.checkoutOf ? facts.checkoutOf(path) : null, env: facts.env })
    if (decision.action === 'deny') return decision as ToolCallDecision
  }
  return { action: 'pass' }
}

/**
 * 2.114.0. The files a tool call edits, absolute and plain, in order: an edit tool's paths, or a patch's
 * files (`CLI_TOOLS`), a relative one read against `cwd` (none: left out). Empty for any other tool — a
 * shell command that writes a file is not read for it. What `toolCallDecision` holds and
 * `noticesAtTool` warns about. Pure.
 */
export function editedFiles(call: ToolCall): string[] {
  const reading = toolReading(call?.cli, call?.tool)
  const input = record(call?.input)
  if (!reading || reading.kind !== 'edit' || !input) return []
  const raws = 'patch' in reading ? patchPaths(input[reading.patch]) : reading.paths.map((key) => input[key]).filter((v): v is string => typeof v === 'string' && v !== '')
  const cwd = typeof call.cwd === 'string' ? plainPath(call.cwd) : null
  return raws.map((raw) => (raw.startsWith('/') ? plainPath(raw) : cwd ? plainPath(`${cwd}/${raw}`) : null)).filter((path): path is string => path !== null)
}
