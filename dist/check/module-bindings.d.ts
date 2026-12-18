/** Bun's fast scanner treats even a call to a local Node loader as a CommonJS dependency.
 * Mask only the callee bound to that factory. A free require of the very same path still counts. */
export declare function pageSource(path: string, text: string): string;
/** Only the own, literal entries of the object enumerated into tool descriptors. */
export declare function mappedTools(path: string, text: string): string[];
