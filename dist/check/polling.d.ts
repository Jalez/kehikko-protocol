/**
 * `bun run check:polling <module dir>…` (2.146.0): does a module ask the host again on a timer for something the host
 * already pushes news of (`NEWS_FOR_METHOD`, `src/news.ts`)? Such a module re-reads every few seconds whether or not
 * anything moved; it should re-read on its topic instead (`newsStamp`, `NewsReader`, `useNews`).
 *
 * From the files alone, like `check:serving`: a module's own sources (not its tests) fail when a timer that repeats
 * (`setInterval`) asks one of those methods in its own callback — written there, or in a function of the same file
 * the callback calls, followed `REACH` calls deep (2.178.1). A method asked elsewhere in a file that also has a timer is
 * not the timer's (an agent module's `spaces.tree`, asked once per session start, beside its unrelated clocks). A
 * timer with a real reason keeps it with `// kehikot-polling: allow <reason>` on its line. Node-only, and it writes
 * nothing.
 */
export interface PollingCheck {
    /** The module directory. */
    module: string;
    /** Why the module fails. Empty is a pass. */
    failures: string[];
}
/** How many calls deep a timer's callback is followed through the functions of its own file. */
export declare const REACH = 3;
/** The methods with a topic a file asks for inside a repeating timer's callback with no allowance. Pure. */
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
