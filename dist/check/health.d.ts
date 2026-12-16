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
export declare const FILE_LINES = 500;
export declare const FUNCTION_LINES = 80;
export declare const HEALTH_FILE = "health.json";
export declare const MEASURES: readonly ["files", "functions", "cycles", "unused", "any"];
export type Measure = (typeof MEASURES)[number];
export type HealthCounts = Record<Measure, number>;
/** One finding: where it is and what it is, for the words. */
export interface Finding {
    measure: Measure;
    at: string;
    what: string;
}
export interface Health {
    counts: HealthCounts;
    findings: Finding[];
}
/** Whether a path, relative to the repository, is a test. */
export declare function isTestPath(path: string): boolean;
/** The source files under `dir`, absolute, in a fixed order. */
export declare function sourceFiles(dir: string): string[];
/** The five numbers of the repository at `dir`, with what makes them. */
export declare function measureHealth(dir: string): Health;
/** The strongly connected groups of two or more files (Tarjan), each in a fixed order. */
export declare function cyclesOf(edges: Map<string, string[]>): string[][];
/** A record read from `health.json` text: every measure a whole number, none missing. */
export declare function parseHealthRecord(text: string): HealthCounts;
/** The record as written: the numbers, one per line, in the fixed order. */
export declare function healthRecordText(counts: HealthCounts): string;
/** Each measure that is above its limit, with both numbers. */
export declare function above(counts: HealthCounts, limit: HealthCounts): {
    measure: Measure;
    now: number;
    limit: number;
}[];
/** What the check says: the numbers against the record, what is above, and what can come down. */
export declare function saidHealth(health: Health, record: HealthCounts | null, base: HealthCounts | null): string;
/** Whether the check fails: a number above the record, or a record above the base's. */
export declare function healthFails(health: Health, record: HealthCounts | null, base: HealthCounts | null): boolean;
