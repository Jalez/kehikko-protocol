import { sourcesOf } from './parts.js';
export { sourcesOf };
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
    /**
     * 2.179.0, check:polling v2, REPORT-ONLY in this release: every repeating timer that has no reason on its line or the
     * line above, and every one that asks a method with a topic inside its callback even with one. Printed, never failed
     * on; a later release fails them.
     */
    timers: PollingTimer[];
}
/** One repeating timer v2 reports. */
export interface PollingTimer {
    path: string;
    /** 1-based. */
    line: number;
    /** `interval` (`setInterval`), `rearm` (a `setTimeout` whose callback schedules its own function again), `refetch` (`refetchInterval:`). */
    kind: 'interval' | 'rearm' | 'refetch';
    /** `unsaid`: no `// kehikot-polling: allow <reason>`. `news`: it asks these methods with a topic inside its callback (with a reason or not). */
    why: 'unsaid' | 'news';
    methods?: string[];
    /** The reason it gives, when it gives one. */
    reason?: string;
}
/** How many calls deep a timer's callback is followed through the functions of its own file. */
export declare const REACH = 3;
/** The methods with a topic a file asks for inside a repeating timer's callback with no allowance. Pure. */
export declare function pollsForNews(text: string): string[];
/**
 * 2.179.0, check:polling v2: every repeating timer in one file, judged. A timer repeats when it is a `setInterval(`, a
 * `setTimeout(` whose callback calls (`REACH` deep) the function the `setTimeout` is written in, or `refetchInterval:`
 * with a value other than `false`. Each needs `// kehikot-polling: allow <reason>` on its line or the line above; one
 * that asks a `NEWS_FOR_METHOD` method inside its callback is reported even with it. Answers only what is reported. Pure.
 */
export declare function pollingTimers(path: string, text: string): PollingTimer[];
/**
 * A built bundle, not a source: Bun's banner (after a `#!` line, as a module's `serve.ts` has it), a path comment the
 * bundler writes over each file it took from `node_modules/`, one of the bundler's own helpers near the top, or a file too
 * big to be written by hand. Neither rule reads one: what it calls is the code of everything it bundled.
 */
export declare function isBundle(text: string): boolean;
/** The checks on what was read. Pure. */
export declare function checkPollingSources(module: string, sources: readonly {
    path: string;
    text: string;
}[]): PollingCheck;
/** One module directory, read and checked. */
export declare function checkModulePolling(dir: string): PollingCheck;
/** What a person is told. The v2 report (`timers`) follows, said as report-only. */
export declare function saidPolling(check: PollingCheck): string;
/** One reported timer, on one line. */
export declare function saidTimer(timer: PollingTimer): string;
