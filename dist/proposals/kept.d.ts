/** The words and markup of `before` that `after` does not have, each stretch as written. */
export declare function removedFrom(before: string, after: string): string[];
/** What a later version of a proposal takes out of the text that the version before it left there. */
export interface Lost {
    /** Each stretch, as it is written in the text. */
    text: string[];
    /** Part of it went with less put in its place than was taken, or was markup: a deletion rather than a rewording. */
    shrinks: boolean;
}
/**
 * What `later` takes out of `base` that `earlier` left there, or null when it takes nothing. What the
 * earlier version ADDED may go: it was never in the text. What it already removed may stay removed.
 * Re-wrapping prose loses nothing; a break that ends a paragraph, an item, a row does.
 */
export declare function lostBetween(base: string, earlier: string, later: string): Lost | null;
/** How many words of `before` go in `after` with nothing in their place, how many go and come in all, and how many `before` has. */
export declare function droppedWords(before: string, after: string): {
    dropped: number;
    went: number;
    came: number;
    of: number;
};
/** A rewrite of a whole text may drop this many words, or this share of them when that is more, before it has to say it deletes. */
export declare const WHOLE_DROPS_MOST: {
    readonly words: 10;
    readonly share: 0.05;
};
/** Whether replacing `before` by `after` drops more than `WHOLE_DROPS_MOST` without saying so. */
export declare function dropsMuch(before: string, after: string, size?: {
    dropped: number;
    went: number;
    came: number;
    of: number;
}): boolean;
/** As much of a change as one answer prints; `read_proposal` has both texts whole. */
export declare const CHANGE_SAID_MOST = 12000;
/** Stretches of text named one by one, as JSON strings, so that a line break in one is a line break and not the end of it. */
export declare const stretchesSaid: (text: readonly string[]) => string;
/**
 * A change as an agent reads it back: the lines that go (`-`), the lines that come (`+`), then
 * everything removed named by itself, so that a deletion is not something to be found by comparing.
 */
export declare function changeSaid(file: string, before: string, after: string): string;
