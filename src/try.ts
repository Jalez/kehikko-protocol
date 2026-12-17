import { z } from './zod.js'

import { LIMITS } from './limits.js'

/**
 * 2.165.0. Trying a branch: an app as another ref has it, started beside the person's own, on data
 * that is nobody's. Two contracts live here, because two parties who never meet both need them:
 *
 * - **The scratch locations** (`SCRATCH_LOCATIONS`, `scratchEnv`): every environment variable that moves
 *   a place on this computer where a Kehikot host, a module or an agent CLI keeps state, and where a
 *   run puts each under one scratch folder. A host's tests, a bundle's smoke start and a module that
 *   starts a second host all point the same list somewhere safe; a location added to a host belongs here.
 * - **The recipe** (`TRY_RECIPE_FILE`, `tryRecipeSchema`): how an app's own repository says it is
 *   installed and started, and which pages show it. It is committed in the app, so it travels with the
 *   branch: a change that moves how the app starts carries its own recipe.
 *
 * Shapes and pure functions only; nothing here starts anything. Design notes: docs/try.md.
 */

/* ---------------------------------------------------------------- scratch */

/** Whether a location is a folder, or one file (its folder is made, the file is not). */
export const SCRATCH_KINDS = ['folder', 'file'] as const
export type ScratchKind = (typeof SCRATCH_KINDS)[number]

export interface ScratchLocation {
  /** The environment variable that moves it. */
  variable: string
  /** Where it goes under the scratch folder: a relative path with `/`. */
  at: string
  kind: ScratchKind
  /** What is kept there, in one line. */
  says: string
}

/**
 * Every place on this computer a Kehikot host, its modules or an agent CLI keeps state, by the variable
 * that moves it. A run on scratch points each one under its scratch folder, so nothing it writes lands
 * in the person's own: no registration on their canvas, no row in their database, no change to their
 * agent's configuration. `HOME` comes first: whatever an app keeps under `~` it keeps in the scratch home.
 */
export const SCRATCH_LOCATIONS: readonly ScratchLocation[] = [
  { variable: 'HOME', at: 'home', kind: 'folder', says: 'The home folder: whatever an app keeps under ~.' },
  { variable: 'XDG_CONFIG_HOME', at: 'home/.config', kind: 'folder', says: 'Settings an app keeps the XDG way.' },
  { variable: 'XDG_DATA_HOME', at: 'home/.local/share', kind: 'folder', says: 'Data an app keeps the XDG way.' },
  { variable: 'CLAUDE_CONFIG_DIR', at: 'home/.claude', kind: 'folder', says: 'Claude Code’s own folder: its settings and skills.' },
  { variable: 'CLAUDE_CONFIG', at: 'home/.claude.json', kind: 'file', says: 'Claude Code’s configuration, which a host edits.' },
  { variable: 'KEHIKOT_MODULES_DIR', at: 'kehikot/modules', kind: 'folder', says: 'Which modules are registered, and where each answers.' },
  { variable: 'KEHIKOT_FRAME_DB', at: 'kehikot/frame.sqlite', kind: 'file', says: 'The host’s canvases, projects and Inbox.' },
  { variable: 'KEHIKOT_VERSIONS_DIR', at: 'kehikot/versions', kind: 'folder', says: 'Module versions a host keeps to go back to.' },
  { variable: 'KEHIKOT_INSTALLS_DIR', at: 'kehikot/installed', kind: 'folder', says: 'Modules a host installed.' },
  { variable: 'KEHIKOT_OFFICIAL_CACHE', at: 'kehikot/official-modules.json', kind: 'file', says: 'The last list of official modules read.' },
  { variable: 'KEHIKOT_UPDATE_FEED_CACHE', at: 'kehikot/update-feed.json', kind: 'file', says: 'The last update feed read.' },
  { variable: 'KEHIKOT_APP_PROTOCOLS_CACHE', at: 'kehikot/app-protocols.json', kind: 'file', says: 'Which protocol each app release shipped.' },
  { variable: 'KEHIKOT_GITHUB_CACHE', at: 'kehikot/github-cache.json', kind: 'file', says: 'What a host last read from GitHub.' },
  { variable: 'KEHIKOT_GITHUB_ACCOUNT', at: 'kehikot/github-account.json', kind: 'file', says: 'Which GitHub account a host reads as.' },
  { variable: 'KEHIKOT_MY_MODULES', at: 'kehikot/my-modules.json', kind: 'file', says: 'The person’s own list of modules.' },
  { variable: 'KEHIKOT_LOGS_DIR', at: 'kehikot/logs', kind: 'folder', says: 'The logs of a host, its page and the modules it starts.' },
  { variable: 'KEHIKOT_BROWSER_PROFILE', at: 'kehikot/browser-profile', kind: 'folder', says: 'A browser module’s profile: its logins.' },
  { variable: 'KEHIKOT_KEYS_DIR', at: 'kehikot/keys', kind: 'folder', says: 'Keys a host keeps.' },
  { variable: 'KEHIKOT_FACTORY_DIR', at: 'kehikot/factory', kind: 'folder', says: 'A build pipeline’s jobs.' },
  { variable: 'KEHIKOT_TRY_DIR', at: 'kehikot/try', kind: 'folder', says: 'Try it’s own machine-level store: step timings, shared build caches, per-person recipes.' },
  { variable: 'KEHIKOT_LAYOUTS_DIR', at: 'kehikot/layouts', kind: 'folder', says: 'Kehikko layouts a host keeps.' },
]

/**
 * Switches a run on scratch sets, so it asks nobody outside this computer for what a host reads at
 * start: the official module list, the update feed, the protocols of app releases.
 */
export const SCRATCH_SWITCHES: Readonly<Record<string, string>> = {
  KEHIKOT_OFFICIAL_LIST: 'off',
  KEHIKOT_UPDATE_FEED: 'off',
  KEHIKOT_APP_PROTOCOLS: 'off',
}

/**
 * What a run on scratch does not inherit from whoever started it, by name prefix: the wiring between
 * the person's own host and its modules (`KEHIKOT_`, `KEHIKKO_`: its origins, its address, a module's
 * server pass, a place token), which would let the run talk to the person's host as one of its own.
 */
export const SCRATCH_DROPPED_PREFIXES = ['KEHIKOT_', 'KEHIKKO_'] as const

/**
 * …and by exact name: an agent session's own identity, and the tracker credentials a run has no
 * business holding.
 */
export const SCRATCH_DROPPED = [
  'CLAUDECODE',
  'CLAUDE_CODE_SESSION_ID',
  'CODEX_SESSION_ID',
  'GH_TOKEN',
  'GITHUB_TOKEN',
  'GITLAB_TOKEN',
  'GL_TOKEN',
] as const

/** Whether a run on scratch leaves this variable of its starter's environment behind. */
export function scratchDrops(name: string): boolean {
  return SCRATCH_DROPPED_PREFIXES.some((prefix) => name.startsWith(prefix)) || (SCRATCH_DROPPED as readonly string[]).includes(name)
}

const joined = (root: string, at: string) => `${root.replace(/\/+$/, '')}/${at}`

function absolute(root: string): string {
  if (typeof root !== 'string' || !root.startsWith('/') || root.split('/').includes('..')) {
    throw new Error('A scratch folder is an absolute path with no .. in it.')
  }
  return root
}

/**
 * The environment of a run on scratch under `root` (an absolute folder): `from` (the starter's) without
 * what `scratchDrops` leaves behind, every `SCRATCH_LOCATIONS` entry under `root`, and `SCRATCH_SWITCHES`.
 * Pure: it makes no folder (`scratchFolders` says which to make). Throws on a relative `root`.
 */
export function scratchEnv(root: string, from: Readonly<Record<string, string | undefined>> = {}): Record<string, string> {
  absolute(root)
  const env: Record<string, string> = {}
  for (const [name, value] of Object.entries(from)) {
    if (value !== undefined && !scratchDrops(name)) env[name] = value
  }
  for (const location of SCRATCH_LOCATIONS) env[location.variable] = joined(root, location.at)
  return { ...env, ...SCRATCH_SWITCHES }
}

/** The folders to make before a run on scratch under `root` starts: each folder location, and each file location's folder. */
export function scratchFolders(root: string): string[] {
  absolute(root)
  const folders = SCRATCH_LOCATIONS.map((location) =>
    location.kind === 'folder' ? joined(root, location.at) : joined(root, location.at).replace(/\/[^/]+$/, ''),
  )
  return [...new Set(folders)]
}

/* ---------------------------------------------------------------- the recipe */

/** Where an app's repository keeps its recipe, from its root. Committed, so it travels with the branch. */
export const TRY_RECIPE_FILE = '.kehikot/try/recipe.json'

/**
 * 2.169.0. Every place an app's repository may commit its recipe, in the order a reader looks: the module folder,
 * then `kehikot.try.json` at the root, for a repository that ignores `.kehikot/` as a whole. The first that is there
 * is the recipe; a reader does not merge them.
 */
export const TRY_RECIPE_FILES = [TRY_RECIPE_FILE, 'kehikot.try.json'] as const

/** The recipe's own version. A reader refuses one it does not know rather than guessing. */
export const TRY_RECIPE_VERSION = 1

/** How many of each a recipe may have. */
export const TRY_LIMITS = {
  INSTALL: 4,
  PROCESSES: 6,
  VIEWS: 8,
  ENV: 16,
  DATA: 8,
  CACHE: 4,
  FILES: 8,
  NAME: 30,
  VIEW_NAME: 40,
  PATH: 200,
  /** 2.189.0. Globs on one view (`tryViewSchema.paths`). */
  VIEW_PATHS: 16,
} as const

/** A shell line: one line, no control characters. Run by `sh -c` from the app's root. */
const shellLine = z
  .string()
  .trim()
  .min(1)
  .max(LIMITS.SERVICE_LINE)
  .refine((line) => !/[\u0000-\u001f\u007f]/.test(line), { message: 'one line of text' })

/** An environment variable's name, as a shell spells one. */
export const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,63}$/
const envName = z.string().regex(ENV_NAME, 'an environment variable’s name')

/** A process's name: a lowercase word with dashes. Another process and a view name it. */
export const TRY_PROCESS_NAME = new RegExp(`^[a-z][a-z0-9-]{0,${TRY_LIMITS.NAME - 1}}$`)

/** Names a process of the app this one is tried inside (`within`): `within.<name>`. */
export const TRY_WITHIN_PREFIX = 'within.'

/** A path on a process's own origin: `/` and what follows, no spaces. */
const originPath = z
  .string()
  .max(TRY_LIMITS.PATH)
  .regex(/^\/[^\s\u0000-\u001f\u007f]*$/, 'a path on the process’s own address, starting with /')

/**
 * What a value in a process's `env` may say beside plain text, each filled in by whoever starts it:
 *
 * - `{port:NAME}`: the port process NAME was given (a process started before this one, or `within.NAME`);
 * - `{origin:NAME}`: `http://127.0.0.1:<that port>`;
 * - `{scratch}`: the run's scratch folder (`scratchEnv`), for data of the app's own;
 * - `{root}`: the app's checkout.
 */
export const TRY_PLACEHOLDER = /\{(port|origin):([a-z][a-z0-9.-]{0,40})\}|\{(scratch|root)\}/g

/** The processes a value names through `{port:…}` and `{origin:…}`, in order, each once. */
export function placeholdersIn(value: string): string[] {
  const named: string[] = []
  for (const match of value.matchAll(TRY_PLACEHOLDER)) {
    if (match[2] && !named.includes(match[2])) named.push(match[2])
  }
  return named
}

/**
 * One process of the app, started in the order listed.
 *
 * - `start`: the shell line that starts it, from the app's root, in the foreground. It runs until it is
 *   stopped; the starter stops it with SIGTERM to its process group.
 * - `port`: the environment variable it takes its port from (default `PORT`). The starter leases a port
 *   and puts it there; the line reads it (`--port "$PORT"`).
 * - `env`: more variables, with placeholders (`TRY_PLACEHOLDER`). A value names only processes listed
 *   before this one, or `within.*`.
 * - `ready`: a path that answers once it is up (default `/`). The starter waits for any HTTP answer there.
 */
export const tryProcessSchema = z.object({
  name: z.string().regex(TRY_PROCESS_NAME, 'a process’s name is a lowercase word with dashes'),
  start: shellLine,
  port: envName.default('PORT'),
  env: z
    .record(envName, z.string().max(LIMITS.SERVICE_LINE))
    .refine((env) => Object.keys(env).length <= TRY_LIMITS.ENV, { message: `at most ${TRY_LIMITS.ENV} variables` })
    .default({}),
  ready: originPath.default('/'),
})
export type TryProcess = z.infer<typeof tryProcessSchema>

/**
 * 2.189.0. A glob over the repository's files, from its root as a change's file list spells them (`src/a.ts`):
 * `*` is any run of characters within one part of a path, `**` any number of whole parts (none too), `?` one
 * character that is not `/`. Everything else is itself. No leading `/`, no `..` part, one line.
 */
const repoGlob = z
  .string()
  .trim()
  .min(1)
  .max(TRY_LIMITS.PATH)
  .refine((glob) => !/[\u0000-\u001f\u007f]/.test(glob), { message: 'one line of text' })
  .refine((glob) => !glob.startsWith('/'), { message: 'a path from the repository’s root, without a leading /' })
  .refine((glob) => !glob.split('/').includes('..'), { message: 'no .. in a path' })

/**
 * A page that shows the app: what to call it, which process serves it, and where on that process.
 *
 * - `paths` (2.189.0): the files this view shows the work of (`repoGlob`, `tryPathMatches`). A starter that knows a
 *   change's files may open only the views one of them concerns. Absent or empty: the view concerns every change.
 *   A starter opens every view when no view's globs match any file, so a change never opens nothing.
 */
export const tryViewSchema = z.object({
  name: z.string().trim().min(1).max(TRY_LIMITS.VIEW_NAME),
  process: z.string().min(1).max(TRY_LIMITS.NAME + TRY_WITHIN_PREFIX.length),
  path: originPath.default('/'),
  paths: z.array(repoGlob).max(TRY_LIMITS.VIEW_PATHS).optional(),
})
export type TryView = z.infer<typeof tryViewSchema>

/**
 * The app this one is only seen inside (a Kehikot module inside a host): its repository (`owner/repo`
 * as the tracker spells it) and the ref to start it at (default `main`). That app is started first, from
 * its own recipe, on the same scratch, and its processes are `within.<name>` here.
 */
export const tryWithinSchema = z.object({
  repo: z.string().regex(/^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)+$/, 'owner/repo'),
  ref: z.string().min(1).max(LIMITS.BRANCH).regex(/^[A-Za-z0-9._/-]+$/, 'a branch name').default('main'),
})
export type TryWithin = z.infer<typeof tryWithinSchema>

const unique = (names: string[]) => new Set(names).size === names.length

/** 2.169.0. A file of the app's a person may be shown: its name, and its path from `{scratch}/` or `{root}/`, no `..`. */
export const tryFileSchema = z.object({
  name: z.string().trim().min(1).max(TRY_LIMITS.VIEW_NAME),
  path: z
    .string()
    .max(TRY_LIMITS.PATH)
    .regex(/^\{(scratch|root)\}\/[^\u0000-\u001f\u007f]+$/, 'a path that starts {scratch}/ or {root}/')
    .refine((path) => !path.split('/').includes('..'), { message: 'no .. in a path' }),
})
export type TryFile = z.infer<typeof tryFileSchema>

/**
 * `.kehikot/try/recipe.json`: how this app is installed and started, and which pages show it.
 *
 * - `install`: shell lines run in order from the app's root before anything starts, with the person's
 *   own environment (the package manager's cache), never on scratch. Run again only when the checkout moves.
 * - `processes`: at least one (`tryProcessSchema`), every name once.
 * - `views`: the pages to open (`tryViewSchema`); each names one of `processes` or `within.*`. None: the
 *   first process at `/`.
 * - `data`: variables naming the app's OWN data folders, each pointed at a folder of its name under the
 *   scratch, beside the locations every run gets (`SCRATCH_LOCATIONS`).
 * - `within` (`tryWithinSchema`): the app this one is seen inside, when it is not seen alone.
 */
export const tryRecipeSchema = z
  .object({
    version: z.literal(TRY_RECIPE_VERSION),
    install: z.array(shellLine).max(TRY_LIMITS.INSTALL).default([]),
    processes: z.array(tryProcessSchema).min(1).max(TRY_LIMITS.PROCESSES),
    views: z.array(tryViewSchema).max(TRY_LIMITS.VIEWS).default([]),
    data: z.array(envName).max(TRY_LIMITS.DATA).default([]),
    /**
     * 2.169.0. Variables naming a build cache the app keeps (`TURBO_CACHE_DIR`), each pointed at a folder the starter
     * shares between every try of this repository, as the package manager's cache is shared: a second try does not
     * rebuild what the first built. Never on scratch.
     */
    cache: z.array(envName).max(TRY_LIMITS.CACHE).default([]),
    /**
     * 2.169.0. Files the app writes that a person needs to find (first-run admin credentials, a log): what to call
     * each and where it is, under `{scratch}` or `{root}`. A starter offers to show each, on the person's press only.
     */
    files: z.array(tryFileSchema).max(TRY_LIMITS.FILES).default([]),
    within: tryWithinSchema.optional(),
  })
  .superRefine((recipe, ctx) => {
    const names = recipe.processes.map((one) => one.name)
    if (!unique(names)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['processes'], message: 'every process has a name of its own' })
    const known = (name: string, before: string[]) =>
      before.includes(name) || (recipe.within !== undefined && name.startsWith(TRY_WITHIN_PREFIX) && TRY_PROCESS_NAME.test(name.slice(TRY_WITHIN_PREFIX.length)))
    recipe.processes.forEach((process, at) => {
      const before = names.slice(0, at)
      for (const [variable, value] of Object.entries(process.env)) {
        for (const named of placeholdersIn(value)) {
          if (!known(named, before)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['processes', at, 'env', variable],
              message: `${named} is not a process started before ${process.name}`,
            })
          }
        }
      }
    })
    recipe.views.forEach((view, at) => {
      if (!known(view.process, names)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['views', at, 'process'], message: `${view.process} is not one of the processes` })
      }
    })
    if (!unique(recipe.views.map((view) => view.name))) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['views'], message: 'every view has a name of its own' })
    }
  })
export type TryRecipe = z.infer<typeof tryRecipeSchema>

/** The views of a recipe as a starter opens them: those it lists, or the first process at `/` when it lists none. */
export function viewsOf(recipe: Pick<TryRecipe, 'views' | 'processes'>): TryView[] {
  if (recipe.views.length > 0) return recipe.views
  const first = recipe.processes[0]
  return first ? [{ name: 'App', process: first.name, path: '/' }] : []
}

/** 2.189.0. Whether a file of a change (`src/a.ts`, from the repository's root) matches one glob of a view's `paths`. */
export function tryPathMatches(glob: string, file: string): boolean {
  let pattern = ''
  for (let at = 0; at < glob.length; at++) {
    const char = glob[at]!
    if (char === '*' && glob[at + 1] === '*') {
      const whole = (at === 0 || glob[at - 1] === '/') && (at + 2 === glob.length || glob[at + 2] === '/')
      if (whole && glob[at + 2] === '/') {
        pattern += '(?:[^/]*/)*'
        at += 2
      } else {
        pattern += '.*'
        at += 1
      }
    } else if (char === '*') pattern += '[^/]*'
    else if (char === '?') pattern += '[^/]'
    else pattern += char.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${pattern}$`).test(file)
}

/**
 * Fill a value's placeholders. `ports` maps a process name (`within.web` too) to its port; a name not in
 * it is left as written, which a reader of the recipe has already refused (`tryRecipeSchema`).
 */
export function fillPlaceholders(value: string, facts: { ports: Readonly<Record<string, number>>; scratch: string; root: string }): string {
  return value.replace(TRY_PLACEHOLDER, (whole, kind: string | undefined, name: string | undefined, plain: string | undefined) => {
    if (plain === 'scratch') return facts.scratch
    if (plain === 'root') return facts.root
    const port = name !== undefined && Object.hasOwn(facts.ports, name) ? facts.ports[name] : undefined
    if (port === undefined) return whole
    return kind === 'port' ? String(port) : `http://127.0.0.1:${port}`
  })
}
