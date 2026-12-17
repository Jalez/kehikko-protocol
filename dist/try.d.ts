import { z } from './zod.js';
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
/** Whether a location is a folder, or one file (its folder is made, the file is not). */
export declare const SCRATCH_KINDS: readonly ["folder", "file"];
export type ScratchKind = (typeof SCRATCH_KINDS)[number];
export interface ScratchLocation {
    /** The environment variable that moves it. */
    variable: string;
    /** Where it goes under the scratch folder: a relative path with `/`. */
    at: string;
    kind: ScratchKind;
    /** What is kept there, in one line. */
    says: string;
}
/**
 * Every place on this computer a Kehikot host, its modules or an agent CLI keeps state, by the variable
 * that moves it. A run on scratch points each one under its scratch folder, so nothing it writes lands
 * in the person's own: no registration on their canvas, no row in their database, no change to their
 * agent's configuration. `HOME` comes first: whatever an app keeps under `~` it keeps in the scratch home.
 */
export declare const SCRATCH_LOCATIONS: readonly ScratchLocation[];
/**
 * Switches a run on scratch sets, so it asks nobody outside this computer for what a host reads at
 * start: the official module list, the update feed, the protocols of app releases.
 */
export declare const SCRATCH_SWITCHES: Readonly<Record<string, string>>;
/**
 * What a run on scratch does not inherit from whoever started it, by name prefix: the wiring between
 * the person's own host and its modules (`KEHIKOT_`, `KEHIKKO_`: its origins, its address, a module's
 * server pass, a place token), which would let the run talk to the person's host as one of its own.
 */
export declare const SCRATCH_DROPPED_PREFIXES: readonly ["KEHIKOT_", "KEHIKKO_"];
/**
 * …and by exact name: an agent session's own identity, and the tracker credentials a run has no
 * business holding.
 */
export declare const SCRATCH_DROPPED: readonly ["CLAUDECODE", "CLAUDE_CODE_SESSION_ID", "CODEX_SESSION_ID", "GH_TOKEN", "GITHUB_TOKEN", "GITLAB_TOKEN", "GL_TOKEN"];
/** Whether a run on scratch leaves this variable of its starter's environment behind. */
export declare function scratchDrops(name: string): boolean;
/**
 * The environment of a run on scratch under `root` (an absolute folder): `from` (the starter's) without
 * what `scratchDrops` leaves behind, every `SCRATCH_LOCATIONS` entry under `root`, and `SCRATCH_SWITCHES`.
 * Pure: it makes no folder (`scratchFolders` says which to make). Throws on a relative `root`.
 */
export declare function scratchEnv(root: string, from?: Readonly<Record<string, string | undefined>>): Record<string, string>;
/** The folders to make before a run on scratch under `root` starts: each folder location, and each file location's folder. */
export declare function scratchFolders(root: string): string[];
/** Where an app's repository keeps its recipe, from its root. Committed, so it travels with the branch. */
export declare const TRY_RECIPE_FILE = ".kehikot/try/recipe.json";
/**
 * 2.169.0. Every place an app's repository may commit its recipe, in the order a reader looks: the module folder,
 * then `kehikot.try.json` at the root, for a repository that ignores `.kehikot/` as a whole. The first that is there
 * is the recipe; a reader does not merge them.
 */
export declare const TRY_RECIPE_FILES: readonly [".kehikot/try/recipe.json", "kehikot.try.json"];
/** The recipe's own version. A reader refuses one it does not know rather than guessing. */
export declare const TRY_RECIPE_VERSION = 1;
/** How many of each a recipe may have. */
export declare const TRY_LIMITS: {
    readonly INSTALL: 4;
    readonly PROCESSES: 6;
    readonly VIEWS: 8;
    readonly ENV: 16;
    readonly DATA: 8;
    readonly CACHE: 4;
    readonly FILES: 8;
    readonly NAME: 30;
    readonly VIEW_NAME: 40;
    readonly PATH: 200;
    /** 2.189.0. Globs on one view (`tryViewSchema.paths`). */
    readonly VIEW_PATHS: 16;
};
/** An environment variable's name, as a shell spells one. */
export declare const ENV_NAME: RegExp;
/** A process's name: a lowercase word with dashes. Another process and a view name it. */
export declare const TRY_PROCESS_NAME: RegExp;
/** Names a process of the app this one is tried inside (`within`): `within.<name>`. */
export declare const TRY_WITHIN_PREFIX = "within.";
/**
 * What a value in a process's `env` may say beside plain text, each filled in by whoever starts it:
 *
 * - `{port:NAME}`: the port process NAME was given (a process started before this one, or `within.NAME`);
 * - `{origin:NAME}`: `http://127.0.0.1:<that port>`;
 * - `{scratch}`: the run's scratch folder (`scratchEnv`), for data of the app's own;
 * - `{root}`: the app's checkout.
 */
export declare const TRY_PLACEHOLDER: RegExp;
/** The processes a value names through `{port:…}` and `{origin:…}`, in order, each once. */
export declare function placeholdersIn(value: string): string[];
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
export declare const tryProcessSchema: z.ZodObject<{
    name: z.ZodString;
    start: z.ZodEffects<z.ZodString, string, string>;
    port: z.ZodDefault<z.ZodString>;
    env: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodString>, Record<string, string>, Record<string, string>>>;
    ready: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    start: string;
    env: Record<string, string>;
    ready: string;
    port: string;
}, {
    name: string;
    start: string;
    env?: Record<string, string> | undefined;
    ready?: string | undefined;
    port?: string | undefined;
}>;
export type TryProcess = z.infer<typeof tryProcessSchema>;
/**
 * A page that shows the app: what to call it, which process serves it, and where on that process.
 *
 * - `paths` (2.189.0): the files this view shows the work of (`repoGlob`, `tryPathMatches`). A starter that knows a
 *   change's files may open only the views one of them concerns. Absent or empty: the view concerns every change.
 *   A starter opens every view when no view's globs match any file, so a change never opens nothing.
 */
export declare const tryViewSchema: z.ZodObject<{
    name: z.ZodString;
    process: z.ZodString;
    path: z.ZodDefault<z.ZodString>;
    paths: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>, "many">>;
}, "strip", z.ZodTypeAny, {
    path: string;
    name: string;
    process: string;
    paths?: string[] | undefined;
}, {
    name: string;
    process: string;
    path?: string | undefined;
    paths?: string[] | undefined;
}>;
export type TryView = z.infer<typeof tryViewSchema>;
/**
 * The app this one is only seen inside (a Kehikot module inside a host): its repository (`owner/repo`
 * as the tracker spells it) and the ref to start it at (default `main`). That app is started first, from
 * its own recipe, on the same scratch, and its processes are `within.<name>` here.
 */
export declare const tryWithinSchema: z.ZodObject<{
    repo: z.ZodString;
    ref: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    ref: string;
    repo: string;
}, {
    repo: string;
    ref?: string | undefined;
}>;
export type TryWithin = z.infer<typeof tryWithinSchema>;
/** 2.169.0. A file of the app's a person may be shown: its name, and its path from `{scratch}/` or `{root}/`, no `..`. */
export declare const tryFileSchema: z.ZodObject<{
    name: z.ZodString;
    path: z.ZodEffects<z.ZodString, string, string>;
}, "strip", z.ZodTypeAny, {
    path: string;
    name: string;
}, {
    path: string;
    name: string;
}>;
export type TryFile = z.infer<typeof tryFileSchema>;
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
export declare const tryRecipeSchema: z.ZodEffects<z.ZodObject<{
    version: z.ZodLiteral<1>;
    install: z.ZodDefault<z.ZodArray<z.ZodEffects<z.ZodString, string, string>, "many">>;
    processes: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        start: z.ZodEffects<z.ZodString, string, string>;
        port: z.ZodDefault<z.ZodString>;
        env: z.ZodDefault<z.ZodEffects<z.ZodRecord<z.ZodString, z.ZodString>, Record<string, string>, Record<string, string>>>;
        ready: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        start: string;
        env: Record<string, string>;
        ready: string;
        port: string;
    }, {
        name: string;
        start: string;
        env?: Record<string, string> | undefined;
        ready?: string | undefined;
        port?: string | undefined;
    }>, "many">;
    views: z.ZodDefault<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        process: z.ZodString;
        path: z.ZodDefault<z.ZodString>;
        paths: z.ZodOptional<z.ZodArray<z.ZodEffects<z.ZodEffects<z.ZodEffects<z.ZodString, string, string>, string, string>, string, string>, "many">>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        name: string;
        process: string;
        paths?: string[] | undefined;
    }, {
        name: string;
        process: string;
        path?: string | undefined;
        paths?: string[] | undefined;
    }>, "many">>;
    data: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.169.0. Variables naming a build cache the app keeps (`TURBO_CACHE_DIR`), each pointed at a folder the starter
     * shares between every try of this repository, as the package manager's cache is shared: a second try does not
     * rebuild what the first built. Never on scratch.
     */
    cache: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    /**
     * 2.169.0. Files the app writes that a person needs to find (first-run admin credentials, a log): what to call
     * each and where it is, under `{scratch}` or `{root}`. A starter offers to show each, on the person's press only.
     */
    files: z.ZodDefault<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        path: z.ZodEffects<z.ZodString, string, string>;
    }, "strip", z.ZodTypeAny, {
        path: string;
        name: string;
    }, {
        path: string;
        name: string;
    }>, "many">>;
    within: z.ZodOptional<z.ZodObject<{
        repo: z.ZodString;
        ref: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        ref: string;
        repo: string;
    }, {
        repo: string;
        ref?: string | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    files: {
        path: string;
        name: string;
    }[];
    data: string[];
    install: string[];
    cache: string[];
    version: 1;
    processes: {
        name: string;
        start: string;
        env: Record<string, string>;
        ready: string;
        port: string;
    }[];
    views: {
        path: string;
        name: string;
        process: string;
        paths?: string[] | undefined;
    }[];
    within?: {
        ref: string;
        repo: string;
    } | undefined;
}, {
    version: 1;
    processes: {
        name: string;
        start: string;
        env?: Record<string, string> | undefined;
        ready?: string | undefined;
        port?: string | undefined;
    }[];
    files?: {
        path: string;
        name: string;
    }[] | undefined;
    data?: string[] | undefined;
    install?: string[] | undefined;
    cache?: string[] | undefined;
    views?: {
        name: string;
        process: string;
        path?: string | undefined;
        paths?: string[] | undefined;
    }[] | undefined;
    within?: {
        repo: string;
        ref?: string | undefined;
    } | undefined;
}>, {
    files: {
        path: string;
        name: string;
    }[];
    data: string[];
    install: string[];
    cache: string[];
    version: 1;
    processes: {
        name: string;
        start: string;
        env: Record<string, string>;
        ready: string;
        port: string;
    }[];
    views: {
        path: string;
        name: string;
        process: string;
        paths?: string[] | undefined;
    }[];
    within?: {
        ref: string;
        repo: string;
    } | undefined;
}, {
    version: 1;
    processes: {
        name: string;
        start: string;
        env?: Record<string, string> | undefined;
        ready?: string | undefined;
        port?: string | undefined;
    }[];
    files?: {
        path: string;
        name: string;
    }[] | undefined;
    data?: string[] | undefined;
    install?: string[] | undefined;
    cache?: string[] | undefined;
    views?: {
        name: string;
        process: string;
        path?: string | undefined;
        paths?: string[] | undefined;
    }[] | undefined;
    within?: {
        repo: string;
        ref?: string | undefined;
    } | undefined;
}>;
export type TryRecipe = z.infer<typeof tryRecipeSchema>;
/** The views of a recipe as a starter opens them: those it lists, or the first process at `/` when it lists none. */
export declare function viewsOf(recipe: Pick<TryRecipe, 'views' | 'processes'>): TryView[];
/** 2.189.0. Whether a file of a change (`src/a.ts`, from the repository's root) matches one glob of a view's `paths`. */
export declare function tryPathMatches(glob: string, file: string): boolean;
/**
 * Fill a value's placeholders. `ports` maps a process name (`within.web` too) to its port; a name not in
 * it is left as written, which a reader of the recipe has already refused (`tryRecipeSchema`).
 */
export declare function fillPlaceholders(value: string, facts: {
    ports: Readonly<Record<string, number>>;
    scratch: string;
    root: string;
}): string;
