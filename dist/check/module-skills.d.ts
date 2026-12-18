/** The skills the manifest declares: names, and each one's text filled at its slots, with nothing else left in braces. */
export declare function skillsSaid(dir: string, raw: Record<string, unknown>): Promise<{
    failures: string[];
    notes: string[];
}>;
/** Each declared service descriptor parses, and every tool it names is on the door. */
export declare function servicesSaid(raw: Record<string, unknown>, sources: readonly {
    path: string;
    text: string;
}[]): {
    failures: string[];
    notes: string[];
};
