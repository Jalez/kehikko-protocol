/**
 * `bun run check:polling <module dir>…` (2.146.0): does a module ask the host again on a timer for something the host
 * already pushes news of (`NEWS_FOR_METHOD`, `src/news.ts`)? Such a module re-reads every few seconds whether or not
 * anything moved; it should re-read on its topic instead (`newsStamp`, `NewsReader`, `useNews`).
 *
 * From the files alone, like `check:serving`: a module's own sources (not its tests) fail when one file both runs a
 * timer that repeats (`setInterval`) and asks one of those methods. A file with a real reason keeps its timer with
 * `// kehikot-polling: allow <reason>` on the timer's line. Node-only, and it writes nothing.
 */
export interface PollingCheck {
    /** The module directory. */
    module: string;
    /** Why the module fails. Empty is a pass. */
    failures: string[];
}
/** The methods with a topic a file asks for, when it also runs a repeating timer with no allowance. Pure. */
export declare function pollsForNews(text: string): string[];
/** The checks on what was read. Pure. */
export declare function checkPollingSources(module: string, sources: readonly {
    path: string;
    text: string;
}[]): PollingCheck;
/** One module directory, read and checked. */
export declare function checkModulePolling(dir: string): PollingCheck;
/** What a person is told. */
export declare function saidPolling(check: PollingCheck): string;
