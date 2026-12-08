import { type PartHoldings } from '../holdings.js';
import { type Plan, type PlanInput } from '../plan.js';
import { type SpaceLike } from '../spaces.js';
import { type KehikotMove, type MovedEntry } from '../tree.js';
import { type Nested, type SubtreeNode } from '../subtree.js';
import { type SpaceOwn, type SpaceOwnInput } from '../space-loop.js';
import type { SpaceNode } from '../spaces.js';
/** Why a module could not have its folder in a space: the space is not there (moved, removed) or the project has not moved. */
export declare class SpaceFolderMissing extends Error {
    readonly code = "ESPACEGONE";
}
/**
 * Make (when missing) and answer ONE module's folder in ONE space: `<space>/modules/<m>`, Root's for
 * `null` / `[]`. Only that folder (and `modules/` beside the space's `spaces/`) is ever made: when the
 * space's own folder is not there — it moved or was removed, or the project's `.kehikot` has not moved
 * to the tree — this throws `SpaceFolderMissing` with a sentence, and the module reads the tree again
 * (`spaces.tree`) rather than making the folder. Null when there is no project. Throws when the folder
 * resolves outside the project.
 */
export declare function ensureModuleDir(projectPath: string | null | undefined, moduleId: string, space: SpaceLike | null): string | null;
/** One space's folder found on disk: its path of ids (`[]` for Root) and its folder. */
export interface FoundSpace {
    ids: string[];
    dir: string;
}
/**
 * 2.144.0. A name under a space's `spaces/` that the walk did not take as a space, and why: `name` — not a space id
 * (`SPACE_ID`); `not-folder` — a file or a link, not a folder; `deep` — a folder below `LIMITS.SPACE_DEPTH`; `many` — past
 * `LIMITS.SPACES` spaces. `above` is the path of ids of the space whose `spaces/` holds it, `dir` its path. A name
 * starting with `.` (`.DS_Store`, a move's staging folder) is the system's or a move's, and is not reported.
 */
export interface BadSpaceFolder {
    above: string[];
    name: string;
    dir: string;
    why: 'name' | 'not-folder' | 'deep' | 'many';
}
/**
 * 2.144.0. THE walk of the tree's folders, whole: every space folder at and under `from` (`spaceFoldersUnder`'s
 * answer) and every name under a `spaces/` it did not take (`BadSpaceFolder`), so a check of a project's `.kehikot`
 * reports what the walk skips instead of walking the folders a second way. Same bounds and order; links are never
 * followed. Read-only.
 */
export declare function walkSpaceFolders(kehikotFolder: string, from?: SpaceLike | null): {
    spaces: FoundSpace[];
    bad: BadSpaceFolder[];
};
/**
 * THE walk of the tree's folders: the space at `from` (`[]`, Root, by default) and every space folder under it,
 * depth first, by name — the one helper every subtree read is made of, at every depth, Root being a space like any
 * other. Under a `.kehikot` folder or a copy of one. Bounded by `LIMITS.SPACES` and `LIMITS.SPACE_DEPTH`; links
 * are not followed and a name that is no space id is skipped (2.144.0: `walkSpaceFolders` is the same walk and says
 * what it skipped); `[]` when `from` has no folder. The HOST's read of what is on disk: a module reads the tree from
 * `spaces.tree` and its own subtree through the protocol's subtree core (`readSubtree`), never from folders.
 */
export declare function spaceFoldersUnder(kehikotFolder: string, from?: SpaceLike | null): FoundSpace[];
/** What one module holds for one space, as `readSpaceHoldings` found it. */
export interface SpaceHoldings {
    ids: string[];
    folder: string;
    holdings: PartHoldings;
}
/**
 * What every module holds for every space of a subtree (`from`, Root's by default: the whole project, Root
 * itself included), in the tree layout: each space's `modules/<m>/parts.json` says what THAT module holds for
 * THAT space (`{ documents, refs }`). The host's reader; never throws,
 * never writes; `[]` for no project or a project that has not moved. A file over
 * `LIMITS.HOLDINGS_BYTES`, not a regular file, or resolving outside the project is skipped.
 */
export declare function readSpaceHoldings(projectPath: string | null | undefined, from?: SpaceLike | null): SpaceHoldings[];
/**
 * Publish what ONE module holds for ONE space, in the tree layout: the space's `modules/<m>/parts.json`
 * becomes `{ version, documents, refs }`; nothing held removes what it said (the file says nothing
 * held). Documents are project-relative paths. Atomic. Null when there is no project; throws
 * `SpaceFolderMissing` when the space has no folder (`ensureModuleDir`).
 */
export declare function writeSpaceHoldings(projectPath: string | null | undefined, moduleId: string, space: SpaceLike, holdings: {
    documents?: readonly string[];
    refs?: readonly string[];
}): {
    file: string;
    changed: boolean;
} | null;
/** One module's plan for one space, as `readSpacePlans` found it. */
export interface SpacePlan {
    ids: string[];
    folder: string;
    /** The module the file says wrote it, when that module's folder is this folder; else null. */
    module: string | null;
    plan: Plan;
    /** 2.138.0. What the space holds of its own in this module's file (`spaceOwnSchema`): Done when, the done mark, set aside, kind. Null: none. */
    own: SpaceOwn | null;
}
/**
 * Every module's plan for every space of a subtree (`from`, Root's by default, Root included), in the tree layout (`<space>/modules/<m>/steps.json`,
 * `{ version, module, plan }`). The host's reader; never throws, never writes.
 */
export declare function readSpacePlans(projectPath: string | null | undefined, from?: SpaceLike | null): SpacePlan[];
/**
 * Publish ONE module's plan for ONE space, in the tree layout; `null` takes it out (the file is
 * removed). Held to `planSchema` and refused whole with the issue. Atomic. Null when there is no
 * project; throws `SpaceFolderMissing` when the space has no folder.
 */
export declare function writeSpacePlan(projectPath: string | null | undefined, moduleId: string, space: SpaceLike, plan: PlanInput | null): {
    file: string;
    changed: boolean;
} | null;
/**
 * 2.138.0. Publish what ONE space holds of its own in ONE module's file (`spaceOwnSchema`: Done when, the person's done
 * mark, set aside, kind), beside that module's plan for the space, which is kept as it was; `null` takes it out. The
 * same at every depth, Root included. Held to `spaceOwnSchema` and refused whole with the issue. Atomic. Null when
 * there is no project; throws `SpaceFolderMissing` when the space has no folder.
 */
export declare function writeSpaceOwn(projectPath: string | null | undefined, moduleId: string, space: SpaceLike, own: SpaceOwnInput | null): {
    file: string;
    changed: boolean;
} | null;
/**
 * 2.141.0. Whether the host has moved this project's `.kehikot` to the tree: Root's `modules/host/space.json` is there.
 * The same switch `context.storage` says, for a module's server that has no page's context (its MCP door). Never throws.
 */
export declare function projectOnTree(projectPath: string | null | undefined): boolean;
/**
 * 2.143.0. Where a project-wide module keeps its files in a project, as one call: `space` to pass to `moduleDir` /
 * `moduleFile` and the folder it names. Once the host has moved the project to the tree (`projectOnTree`) that is
 * Root's `modules/<m>/`, `space: []` — Root, a space like any other — and the module's old flat folder is moved in
 * first, once and whole (`adoptRootFolder`; idempotent, so every call may ask). Before that (an older host, a project
 * not moved) it is the flat `.kehikot/<m>/`, `space: undefined`, exactly as before. A move the protocol refuses is
 * `{ refused }` with its sentence, and the module reads and writes nothing. Null when there is no project. Throws only
 * for a module id that is not one (a constant in the module).
 */
export declare function rootModuleSpace(projectPath: string | null | undefined, moduleId: string): {
    space: [] | undefined;
    dir: string;
} | {
    refused: string;
} | null;
/** The host's moves log of a project (`MOVES_FILE` in Root's `modules/host/`), oldest first; `[]` when none. Never throws. */
export declare function readMoves(projectPath: string | null | undefined): KehikotMove[];
/** A module's `moved.json` in a project (Root's `modules/<m>/`), or `[]`: what it moved where. Never throws. */
export declare function readMoved(projectPath: string | null | undefined, moduleId: string): MovedEntry[];
/** What moving a module's old folder into the tree did. */
export interface TreeAdopted {
    /**
     * `moved`: copied, read back and switched; `already`: `moved.json` was there; `nothing`: no old folder (2.141.0: in a
     * project the host moved, `moved.json` is written all the same, with nothing in it); `refused`: see `why`.
     */
    outcome: 'moved' | 'already' | 'nothing' | 'refused';
    why: string;
    /** How many files were copied. */
    files: number;
}
/**
 * The whole of a project-wide module's old flat folder (`.kehikot/<m>/`) moved to Root's
 * `.kehikot/modules/<m>/`: copied into a staging folder beside it, read back (every file, by hash),
 * renamed into place, and switched by writing `modules/<m>/moved.json` LAST (`{ from: .kehikot/<m>,
 * to: .kehikot/modules/<m> }`). The old folder is kept untouched. Idempotent: with `moved.json` there
 * it does nothing. Refuses, with a sentence, when the project's `.kehikot` has not moved to the tree,
 * or Root already has a folder for the module that holds something and no `moved.json`. Never throws.
 */
export declare function adoptRootFolder(projectPath: string | null | undefined, moduleId: string): TreeAdopted;
/** One piece of a module's old folder and where in the tree it goes: `from` relative to `.kehikot/<m>/` (`''`: all of it), `to.path` relative to the space's `modules/<m>/`. */
export interface TreeCopy {
    from: string;
    to: {
        space: SpaceLike | null;
        path: string;
    };
    /**
     * 2.141.0. The piece's content, written instead of copying `from`: for a module whose one old file holds every
     * epic's data and is split by space (each space's part of `notes.json` as its own file). `from` still names the old
     * file it came from, for `moved.json`; one `from` may go to many spaces. Read back byte for byte like a copy.
     */
    text?: string;
}
/**
 * A module's old flat folder moved into the tree, split as the module says (`entries`: each piece of
 * `.kehikot/<m>/` and the space it belongs to; `spaceOfHeld` says where epic-keyed data goes): every
 * piece copied into a staging name beside where it goes, read back by hash, renamed into place, and the
 * move switched by writing Root's `modules/<m>/moved.json` LAST with every piece's `from` and `to`. The
 * old folder is never touched. A space with no folder refuses the whole move before anything is copied
 * (the module reads the tree again). A piece whose place already holds something refuses it too. Never
 * throws; idempotent once `moved.json` is written.
 */
export declare function copyIntoTree(projectPath: string | null | undefined, moduleId: string, entries: readonly TreeCopy[]): TreeAdopted;
/** Whether a module has moved its data into the tree in this project: its Root `moved.json` is there. */
export declare function movedIntoTree(projectPath: string | null | undefined, moduleId: string): boolean;
/**
 * 2.144.0. One file a module LEFT in its old flat folder when it moved into the tree, moved after: `rel` (relative to
 * `.kehikot/<m>/`) copied to `to` (a path in a space's `modules/<m>/`), read back byte for byte, and noted in the
 * module's `moved.json` — the same record the whole move wrote, so it happens once and `relocateKehikotPath` follows
 * it. The flat file is never touched. `waiting`: the module has not moved (no `moved.json`), and the file stays where
 * the module still reads it — it moves with the module's own move, or after it; `already`: `moved.json` covers it
 * (moved with its folder, or before); `nothing`: there is no such file (nothing is written); `moved`; `refused` with a sentence: the place it
 * goes holds something already, the space has no folder, or `moved.json` cannot be read. Never throws.
 */
export declare function moveLeftIntoTree(projectPath: string | null | undefined, moduleId: string, rel: string, to: {
    space: SpaceLike | null;
    path: string;
}): {
    outcome: 'moved' | 'already' | 'nothing' | 'waiting' | 'refused';
    why: string;
};
/**
 * 2.137.0. What a module holds for a space and every space under it, read from the tree, nested like the tree in its
 * order (`spaces.tree`, not the folders' alphabetical one): the one read behind "a space shows its whole subtree; Root
 * shows everything". `read(dir, node)` reads one space's `modules/<module>/` folder; it is not called for a space whose
 * folder is missing, and one that throws is read as holding nothing. A space holding nothing stays a node (`own: null`).
 * Null when the viewed space is not in the tree (it moved or was removed). Writing stays one space at a time
 * (`ensureModuleDir`).
 */
export declare function readSubtree<T>(projectPath: string | null | undefined, moduleId: string, tree: readonly SpaceNode[], view: SpaceLike | null, read: (dir: string, node: SubtreeNode) => T | null): Nested<T> | null;
