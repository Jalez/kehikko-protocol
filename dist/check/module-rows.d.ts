/** The rows file against what the page's code says, when the module says it. */
export declare function rowsDrift(dir: string): Promise<{
    failures: string[];
    notes: string[];
}>;
