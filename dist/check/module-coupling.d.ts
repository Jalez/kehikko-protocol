/**
 * 2.206.0. A module names no other module (`kehikot-check-module`): not its id, its name as a module, its folder
 * under `.kehikot/`, or its door's tools (`mcp__<door>__…`). A module reaches another through what the protocol
 * offers (services, needs, provides), so any of them can be swapped out. Its code (outside comments), the manifest it
 * serves, its skills and intro fail on a naming; a comment (line, block or `#`), the README and docs only warn.
 * The others are the modules the host vouches for: its published `modules.json`, retired ones included. A line
 * that has to name one says why: `kehikot-check-module: allow <reason>` on it or the line above. Node-only.
 */
/** Where the host publishes the modules it vouches for. */
export declare const OFFICIAL_LIST_URL = "https://raw.githubusercontent.com/Jalez/kehikko/main/modules.json";
/** One module the host vouches for, as far as this check needs it. */
export interface OfficialModule {
    id: string;
    name: string;
}
/** The official modules: from `from` (a file or a URL), else the published list, cached for six hours in a temp folder. */
export declare function officialModules(from?: string): Promise<OfficialModule[] | null>;
/**
 * Every place the module names another official one: in code, the served manifest, skills or intro a failure; in a
 * comment, the README or docs a warning. Its own id, name and folder are its own.
 */
export declare function couplingSaid(dir: string, own: string, served: Record<string, unknown>, code: readonly {
    path: string;
    text: string;
}[], official: readonly OfficialModule[]): {
    failures: string[];
    warnings: string[];
};
