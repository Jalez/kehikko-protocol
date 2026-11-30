/**
 * Text somebody else wrote as a person is shown it and as it is sent on: the same text. Line breaks and
 * tabs stay; what is not seen but is read (control characters, marks that turn the reading direction
 * round, tag characters, zero-width spaces, halves of characters) is taken out. The joiners that scripts
 * and emoji need stay.
 */
export declare function plainWords(text: string): string;
/** A sentence somebody else wrote, as a `why`: one line, seen as it is read, not over `LIMITS.REASON`. */
export declare function whySaid(text: unknown, otherwise: string): string;
