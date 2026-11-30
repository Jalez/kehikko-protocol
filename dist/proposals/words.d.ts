/**
 * Whether a quote stands in a text as the words it was, and not inside longer ones (2.115.2).
 *
 * A quote is found again as characters, and characters are found inside other words: "two agents want"
 * is in "two agents wanted". Those are not the words that were quoted, and what was proposed in their
 * place runs together with what is left of them ("one agent wantsed"). So a proposal keeps what of a
 * word stood beside its quote when it was filed (`Beside`; nothing, for a quote of whole words), and is
 * found again only where the same stands there.
 *
 * Words are Unicode's. Pure.
 */
/** What of a word stands beside a quote, on either side. `''` on both for a quote of whole words. */
export interface Beside {
    left: string;
    right: string;
}
/** The most of one side that is looked at, and kept. */
export declare const BESIDE_MOST = 200;
/** What of a word stands beside this stretch of a text. */
export declare function besideAt(text: string, from: number, to: number): Beside;
/** What a proposal kept, or null for one that kept nothing: filed before 2.115.2, or not a `Beside`. */
export declare function keptBeside(value: unknown): Beside | null;
/**
 * Whether what stands beside a quote now is what stood there when it was filed. With nothing kept it has
 * to stand whole, as nearly every quote does: whether it always ended inside a word cannot be told.
 */
export declare function sameBeside(now: Beside, kept: Beside | null): boolean;
/** Whether a quote begins or ends inside a word, as far as that can be told. */
export declare const insideWord: (beside: Beside) => boolean;
/** The word at the end of a quote that is the matter, as it now reads: for a sentence. */
export declare function wordAt(text: string, from: number, to: number, kept: Beside | null): string;
