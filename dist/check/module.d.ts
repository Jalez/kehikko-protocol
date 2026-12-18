/**
 * 2.206.0. `kehikot-check-module [--official <file or url>] [<module dir> …]`: the checks every module owes, in one
 * command its CI runs. The manifest it serves read strictly (nothing it declares dropped), its capabilities, icon,
 * port, help, intro, skills, services and version; that it names no other official module; that its page reaches
 * nothing a browser lacks and holds one mailbox; that it stores nothing outside `<project>/.kehikot/<module>/`; and
 * that its rows file is what its page declares. Each part is a file of its own beside this one. Node-only, run with
 * Bun; it imports the module's manifest files, as `check:parts` does. Design notes: docs/check-module.md.
 */
/** What one module came to: by part, what fails it, and what a person might want to look at. */
export interface ModuleCheck {
    module: string;
    failures: {
        part: string;
        said: string;
    }[];
    /** What does not fail it, but a person should change (a comment or the README naming another module). */
    warnings: {
        part: string;
        said: string;
    }[];
    notes: {
        part: string;
        said: string;
    }[];
}
/** Every part of the check over one module directory. */
export declare function checkWholeModule(dir: string, options?: {
    official?: string;
}): Promise<ModuleCheck>;
/** What the command prints for one module. */
export declare function saidModule(check: ModuleCheck): string;
