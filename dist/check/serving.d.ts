/**
 * `bun run check:serving <module dir>…` (2.97.0): does a module take its port the shared way? A
 * module that picks and binds its own port bypasses every rule `/serve` keeps about ports: the
 * band outside the system's temporary range (`MODULE_PORTS`), the probe on every address a port can
 * be held on (`free`), the drift and the registration. That is how a module ends up on a port
 * another program's test server is also handed, and that program's requests reach the module.
 *
 * From the files alone, like `check:parts`: a module's own sources (not its tests, dev scripts or
 * build) must not bind a server or probe a port unless the same file takes the port from the
 * protocol (`serves`, `run`, `claim`, `claimOrLeave`, `modulePort`, `anyPortOrLeave`, `free`), and a
 * Vite config must use `serves()`. Node-only, and it writes nothing. Design notes: docs/serving.md.
 *
 * And (2.147.0) how it starts: package.json's `start` must not run a dev server (`startRunsDevServer`).
 * An installed module runs its built page over `serve.ts`; a release's ready-built bundle starts
 * nothing else, and a module whose `start` is Vite has no bundle, so it is installed from git with
 * every dev dependency and runs Node and esbuild for as long as it is open.
 */
export interface ServingCheck {
    /** The module directory. */
    module: string;
    /** Why the module fails. Empty is a pass. */
    failures: string[];
}
/** One file's verdict. Pure. */
export declare function bindsItsOwnWay(text: string): boolean;
/** The checks on what was read. Pure. */
export declare function checkServingSources(module: string, sources: readonly {
    path: string;
    text: string;
}[]): ServingCheck;
/**
 * Why a module's `start` script runs a dev server, or null when it does not. Pure. Every command of
 * the line (split at `&&`, `||`, `;`, `|`) is read, with environment assignments, a runner in front
 * (`bunx`, `npx`, `bun x`, `npm exec`) and flags stepped over. `bun --hot` and `bun --watch` count.
 * `bun run <script>` (and `npm run`, `pnpm`, `yarn`) is followed into `scripts`, each script once.
 */
export declare function startRunsDevServer(scripts: Readonly<Record<string, unknown>> | undefined, name?: string): string | null;
/** The checks on a module's package.json scripts. Pure. */
export declare function checkStartScript(scripts: Readonly<Record<string, unknown>> | undefined): string[];
/** One module directory, read and checked. */
export declare function checkModuleServing(dir: string): ServingCheck;
/** What a person is told. */
export declare function saidServing(check: ServingCheck): string;
