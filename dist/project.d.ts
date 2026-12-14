/**
 * Where a module's data for one project lives, `<projectPath>/.kehikot/<module>/<file>.json`, and
 * how a project's `.gitignore` says not to commit it. Plus the one file at the top of `.kehikot/`
 * (2.1.0): `project.json`, the project's permanent id, written only by the host. Strings, one
 * schema and pure functions only: no I/O, and paths are joined POSIX-style with `/`.
 * Design notes: docs/project-data.md.
 */
import { z } from './zod.js';
import { type SpaceLike } from './spaces.js';
/**
 * The folder in a project that holds the app's data, spelled once; this is the only place it is
 * spelled. `kehikot` (the app), not `kehikko` (one canvas inside it).
 */
export declare const KEHIKOT_DIR = ".kehikot";
/**
 * The one file at the top of `.kehikot/` (2.1.0), beside the module folders rather than in one: the
 * project's permanent id. Written ONLY by the host, once, and never rewritten; read by anyone.
 * Every other file a project keeps is a module's, under `.kehikot/<module>/`.
 */
export declare const PROJECT_FILE = "project.json";
/**
 * The host's own folder inside `.kehikot/` (2.2.0): `<projectPath>/.kehikot/host/`, where a host keeps
 * what it writes for a project (its epics, their state, its record of the canvases, its tracker
 * sources). Named for its role rather than for the host program, because a kehikko is one canvas
 * and a folder named after one canvas, holding every canvas's data, read as a mistake. No module
 * may have a folder of this name: `moduleFolder` refuses an id that would derive it.
 */
export declare const HOST_FOLDER = "host";
/**
 * The host's folder before 2.2.0: `<projectPath>/.kehikot/kehikko/`. A read-only fallback, never
 * written: a host moves it to `HOST_FOLDER` when it can, and reads it in place when it cannot (a
 * read-only project), and a module that reads the host's files reads `HOST_FOLDER` first and this
 * only when the file is not there. `moduleFolder` still derives it, for a host built before 2.2.0.
 */
export declare const LEGACY_HOST_FOLDER = "kehikko";
/**
 * 2.136.0. `.kehikot/` mirrors the project's tree of spaces. Root — the project itself — is just a
 * space, and every space's folder holds exactly two folders: `modules/`, one folder per module with
 * what that module keeps for THIS space, and `spaces/`, one folder per sub-space, named by its id, in
 * the same shape at every depth:
 *
 *     .kehikot/
 *       project.json
 *       modules/<module>/…          Root's: what a module keeps for the whole project
 *       spaces/<id>/modules/<module>/…
 *       spaces/<id>/spaces/<id>/…
 *
 * `TREE_MODULES` and `TREE_SPACES` are those two names, spelled once. No module folder may take
 * either (`moduleFolder` refuses them). The host makes and moves space folders; a module never makes
 * `spaces/<id>/` (`ensureModuleDir` in `/serve` refuses to). See docs/project-data.md, "The tree".
 */
export declare const TREE_MODULES = "modules";
/** 2.136.0. The folder of a space's sub-spaces, beside its `modules/` (`TREE_MODULES`). */
export declare const TREE_SPACES = "spaces";
/**
 * 2.136.0. What `context.storage` says once a project's `.kehikot/` mirrors the tree (`STORAGE`).
 * A module writes with the space forms of `moduleDir` / `moduleFile` only when the host says so.
 */
export declare const STORAGE_TREE = "tree";
/**
 * 2.136.0. One file name with one meaning in every module folder: `moved.json`, a module's record of
 * where it moved its data from (`{ from: <old .kehikot path>, to: <new one> }[]`), written LAST when
 * it moves its own data into the tree, so it is also the module's switch. Read it with
 * `relocateKehikotPath`.
 */
export declare const MOVED_FILE = "moved";
/**
 * 2.136.0. The host's log of space folders it moved, `.kehikot/modules/host/moves.json`
 * (`kehikotMovesSchema`). Written only by the host; anybody may read it to follow a stored path.
 */
export declare const MOVES_FILE = "moves";
/** 2.141.0. The host's record of a space, `space.json` in its `modules/host/`; Root's is the project's switch to the tree (`projectOnTree`). */
export declare const SPACE_RECORD_FILE = "space";
/**
 * What a module may call a file inside its own folder: lowercase, digits and dashes, no dot and no
 * slash, so no accepted spelling can leave the folder. A file name is a constant in the module that
 * owns it, never a string that arrived over the wire.
 */
export declare const DATA_FILE: RegExp;
/**
 * What a module's folder inside `.kehikot/` may be called, once derived. Checked by `moduleFolder()`
 * as a rule of its own rather than inherited from `MODULE_ID`; first and last characters must be a
 * letter or a digit, so neither `.` nor `..` passes.
 */
export declare const MODULE_FOLDER: RegExp;
/**
 * 2.156.0. The module folders at the top of `.kehikot/` whose `parts.json` and `steps.json` are read, out of the names
 * found there: module folders only (`PROJECT_FILE` left out), by name, at most `LIMITS.HOLDINGS_MODULES`. The one
 * rule for the readers on the disk (`readHoldings`, `readPlans`) and for a caller that keeps the files itself. Pure.
 */
export declare function flatFolders(names: Iterable<string>): string[];
/**
 * A module's folder name, from its id: `kehikot.checklist` becomes `checklist`; an id without that
 * prefix is used whole. Throws, rather than falling
 * back, when the id is not a `MODULE_ID`, the derived name is not a `MODULE_FOLDER`, or (2.1.0) it
 * is `PROJECT_FILE`, the host's file.
 */
export declare function moduleFolder(moduleId: string): string;
/**
 * The `.kehikot` folder itself for a project, or `null` when there is no project (`null`,
 * `undefined` or a blank path). A caller must never turn that `null` into a guess such as its own
 * directory or the working directory.
 */
export declare function kehikotDir(projectPath: string | null | undefined): string | null;
/**
 * 2.136.0. A space's folder in a project: `null` or `[]` (and a context with no space) is Root, which
 * is `.kehikot` itself; otherwise `.kehikot/spaces/<a>/spaces/<b>/…`, one step per id of the space's
 * path. `null` when there is no project. Throws for an id that is not a `SPACE_ID`, or a path deeper
 * than `LIMITS.SPACE_DEPTH`: a path built from data is checked, not trusted. Pure; it does not say
 * whether the folder is there (the host makes space folders, `ensureModuleDir` reads whether one is).
 */
export declare function spaceDir(projectPath: string | null | undefined, space: SpaceLike | null | undefined): string | null;
/**
 * 2.136.0. A space's folder under a given `.kehikot` folder (or a copy of one, such as a staging folder): the one
 * rule every path into the tree is made by, Root (`[]`) being that folder itself. Pure; ids are not checked here —
 * `spaceDir` checks them.
 */
export declare function spaceDirUnder(kehikotFolder: string, space: SpaceLike | null | undefined): string;
/**
 * 2.136.0. The same, relative to the project: `.kehikot` for Root, `.kehikot/spaces/<a>/…` below it.
 * What a document folder's `{space}` is filled with (`documentRoot`) and what a person is told.
 */
export declare function spaceFolder(space: SpaceLike | null | undefined): string;
/**
 * One module's own folder, or `null` when there is no project. The directory a module creates,
 * confines itself to, and is the only owner of. Throws when `moduleId` is not a legal id.
 *
 * 2.136.0, with `space`: the module's folder IN THAT SPACE, `<spaceDir>/modules/<folder>`; `null`
 * (or `[]`) is Root's, `.kehikot/modules/<folder>`. `moduleDir(p, id, context.space)` is the whole
 * idiom. Without `space` (deprecated) it is the flat folder `.kehikot/<folder>` every module used
 * before the tree: kept for reading old data and for moving it, so nothing moves on its own. Use the
 * space form only when the host says `context.storage === 'tree'`.
 */
export declare function moduleDir(projectPath: string | null | undefined, moduleId: string, space?: SpaceLike | null): string | null;
/**
 * One file this module keeps for this project (`<name>.json` in its folder), or `null` when there
 * is no project. Throws, rather than returning null, when `name` is not a `DATA_FILE` or `moduleId`
 * is not a legal id. 2.136.0: with `space`, the file in that space's folder (`moduleDir`); without
 * it (deprecated), in the flat folder.
 */
export declare function moduleFile(projectPath: string | null | undefined, moduleId: string, name: string, space?: SpaceLike | null): string | null;
/**
 * The host's own folder for a project (2.2.0), `<projectPath>/.kehikot/host`, or `null` when there is
 * no project (as `kehikotDir`). Where a host reads and writes what it keeps for a project; a module
 * may read from it and never writes there. Before 2.2.0 it was `.kehikot/kehikko`
 * (`LEGACY_HOST_FOLDER`), and `hostDir(p, { legacy: true })` names that one, for reading.
 */
export declare function hostDir(projectPath: string | null | undefined, options?: {
    legacy?: boolean;
}): string | null;
/**
 * A path under the host's folder (2.2.0): `hostFile(p, 'epics', 'x.json')` is
 * `<p>/.kehikot/host/epics/x.json`, or `null` when there is no project. Every segment is checked and
 * the call throws on one that is empty, `.`, `..` or carries a slash, so no spelling leaves the
 * folder. With no segments it is `hostDir(p)`. For the pre-2.2.0 spelling, `legacyHostFile`.
 */
export declare function hostFile(projectPath: string | null | undefined, ...segments: string[]): string | null;
/** `hostFile` under `.kehikot/kehikko/` (`LEGACY_HOST_FOLDER`), for reading what a host before 2.2.0 wrote. */
export declare function legacyHostFile(projectPath: string | null | undefined, ...segments: string[]): string | null;
/**
 * Is `child` at or beneath `parent`? String comparison only: it knows nothing about symlinks,
 * uncollapsed `..` or whether either path exists. A caller confining a write must `realpath` both
 * sides first and compare the results.
 */
export declare function within(parent: string, child: string): boolean;
/**
 * `<projectPath>/.kehikot/project.json`, or `null` when there is no project (as `kehikotDir`). Its
 * contents are a `projectFileSchema`. A module reads the id from `context.projectId`, not from here.
 */
export declare function projectFile(projectPath: string | null | undefined): string | null;
/**
 * What `project.json` holds. `id` is a `PROJECT_ID`, minted by the host the first time it meets the
 * project (a lowercase random UUID). `createdAt` is when, ISO 8601, or null. Never committed: a
 * clone, copy or git worktree carrying it would be the same project twice (`PROJECT_FILE_IGNORE`).
 */
export declare const projectFileSchema: z.ZodObject<{
    id: z.ZodString;
    createdAt: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    id: string;
    createdAt: string | null;
}, {
    id: string;
    createdAt?: string | null | undefined;
}>;
export type ProjectFile = z.infer<typeof projectFileSchema>;
/** Read a `project.json` off anything, or null. Never throws: a malformed file is no id, and the host mints one. */
export declare function readProjectFile(value: unknown): ProjectFile | null;
/**
 * What a module keys MACHINE-level state for a project by (2.1.0): the host's `projectId` when it sent
 * one, else the absolute `projectPath` (an older host sends no id), else `null` (no project). `by` says
 * which, so a module can move what it kept under the path to the id the first time it is given one.
 * Project-level state needs no key: it lives in the project folder and moves with it.
 */
export type ProjectKey = {
    by: 'id';
    key: string;
} | {
    by: 'path';
    key: string;
};
export declare function projectKey(context: {
    projectId?: string | null;
    projectPath?: string | null;
} | null | undefined): ProjectKey | null;
/**
 * The lines that keep `project.json` out of git, ALWAYS, even when the rest of `.kehikot/` is shared:
 * a comment and `.kehikot/project.json`. Part of `KEHIKOT_IGNORE`; left behind by
 * `withoutKehikotIgnored`; added on its own by `withProjectFileIgnored`.
 */
export declare const PROJECT_FILE_IGNORE = "# The project's own id, which Kehikot keeps in .kehikot/project.json. It is never\n# committed, even when the rest of .kehikot/ is shared: a clone, a copy or a git\n# worktree carrying it would be taken for this same project. Keep this line.\n.kehikot/project.json\n";
/**
 * What a project's `.gitignore` is given, once, when that folder is first made: a comment saying
 * what the folder is and the rule `.kehikot/`, which ignores the whole folder anywhere in the tree;
 * then, after a blank line, `PROJECT_FILE_IGNORE` (2.1.0), which stays when the first block goes.
 */
export declare const KEHIKOT_IGNORE = "# Modules on a kehikot host keep this project's data here \u2014 checklists, notes,\n# journeys, questions \u2014 as plain JSON, one folder per module, so it sits beside\n# the work instead of inside somebody else's app. It is ignored because it is\n# one person's working material and not the project's. Remove these lines to\n# share it with everyone who clones this repository.\n.kehikot/\n\n# The project's own id, which Kehikot keeps in .kehikot/project.json. It is never\n# committed, even when the rest of .kehikot/ is shared: a clone, a copy or a git\n# worktree carrying it would be taken for this same project. Keep this line.\n.kehikot/project.json\n";
/**
 * Does this `.gitignore` already ignore the folder? Generous on purpose: `.kehikot`, `.kehikot/`,
 * `/.kehikot/`, `**\/.kehikot/` and a commented-out `#.kehikot` all count. Not a gitignore engine;
 * the answer is only for deciding not to append.
 */
export declare function ignoresKehikot(gitignore: string): boolean;
/**
 * Does this `.gitignore` keep `project.json` out of git (2.1.0)? Strict, unlike `ignoresKehikot`: a
 * commented-out rule does NOT count, because the file must be ignored whatever anybody decided about
 * the folder. An uncommented rule ignoring the folder (`.kehikot/`, `.kehikot/*`, …) or the file
 * itself counts; the last such line wins, so a later `!` negation reads as not ignored. Not a
 * gitignore engine: a false "no" costs one redundant line.
 */
export declare function ignoresProjectFile(gitignore: string): boolean;
/**
 * The text a `.gitignore` should have so that `project.json` is never committed (2.1.0); the same
 * text back when it already is not (`ignoresProjectFile`). Append-only: `PROJECT_FILE_IGNORE`. A host
 * runs it whenever it writes `project.json` — unlike the folder's rule, this one is nobody's choice.
 */
export declare function withProjectFileIgnored(gitignore: string): string;
/**
 * The text a `.gitignore` should have after this convention is added to it; the same text back,
 * unchanged, when it already ignores the folder and `project.json`. Append-only: `KEHIKOT_IGNORE`,
 * or only the part missing — the folder's block where the file already has its rule, or (2.1.0)
 * `PROJECT_FILE_IGNORE` under a commented-out `#.kehikot/`. Run it once, when the folder is first created.
 */
export declare function withKehikotIgnored(gitignore: string): string;
/**
 * The text a `.gitignore` should have after this convention is taken out of it. Removes every
 * uncommented rule ignoring the folder, the comment lines directly above it and a stranded blank
 * line; leaves a commented-out `#.kehikot/` and a negation (`!.kehikot/…`) alone. Idempotent. When
 * it removed anything, `project.json` stays ignored (2.1.0): its rule is kept, or added.
 */
export declare function withoutKehikotIgnored(gitignore: string): string;
