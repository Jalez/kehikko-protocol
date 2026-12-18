/**
 * 2.205.0. The manifest half of `kehikot-check-module`: the manifest a module serves, read strictly, and what it
 * says held to the protocol's names and limits. A manifest schema drops a field that does not parse
 * (`.catch(undefined)`: help, intro, agentSays and absentSays, events, holds, services, guards, agentSessions) rather
 * than refuse the module, and strips a field it does not know; a host then runs the module without it, silently.
 * Here every such drop is a failure. Node-only. Design notes: docs/check-module.md.
 */
/** One manifest a module handed its protocol's `manifestSchema`, and what that made of it. */
export interface ManifestRead {
    raw: Record<string, unknown>;
    parsed: Record<string, unknown> | null;
    issues: string[];
}
/**
 * Every manifest the module's own files build, raw, in the order they were built: `manifest.ts`, then `doors.ts`
 * (where most modules add their skills, settings, guards and services to what is served). Read by listening on the
 * `manifestSchema` of the protocol copy the module itself imports. The last one is what the module serves.
 */
export declare function manifestsBuilt(dir: string): Promise<{
    reads: ManifestRead[];
    notes: string[];
    exported: Record<string, unknown>;
}>;
/** Where `parsed` lacks what `raw` gave: a field dropped or stripped, or entries of a list left out. */
export declare function droppedFrom(raw: unknown, parsed: unknown, path?: string): string[];
/** The served manifest strictly: it parses, and nothing it declares is dropped. */
export declare function strictFailures(reads: readonly ManifestRead[]): string[];
/** `declares.uses`: every capability is one the protocol has, each once. */
export declare function usesFailures(raw: Record<string, unknown>): string[];
/** The icon is a key of `MODULE_ICONS`; none is a note (a host draws a neutral one). */
export declare function iconSaid(raw: Record<string, unknown>): {
    failures: string[];
    notes: string[];
};
/** The port the module prefers is on the ten-apart grid modules take ports on. */
export declare function portFailures(exported: Record<string, unknown>): {
    failures: string[];
    notes: string[];
};
/** Help, when there is any: within HELP_LIMITS, whole, with its sections. */
export declare function helpFailures(raw: Record<string, unknown>): {
    failures: string[];
    notes: string[];
};
/** `intro.json`, when there is one: within its bytes, an introduction, and the manifest's own. */
export declare function introFailures(dir: string, raw: Record<string, unknown>): string[];
/** The manifest's version is package.json's. */
export declare function versionFailures(dir: string, raw: Record<string, unknown>): string[];
