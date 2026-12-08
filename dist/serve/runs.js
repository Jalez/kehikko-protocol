import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { LIMITS } from '../limits.js';
import { HOST_FOLDER, MODULE_FOLDER, MOVED_FILE, PROJECT_FILE, TREE_MODULES, TREE_SPACES, kehikotDir, moduleDir, moduleFile, within } from '../project.js';
import { RUNS_FILE, RUNS_VERSION, runResultSchema, runsIn } from '../runs.js';
/**
 * The file `runs.ts` describes, opened: anybody reads every publisher's (`readRuns`), a module writes
 * its own (`writeRuns`). Storage is only ever `<project>/.kehikot/<module>/runs.json`. No module is
 * named: every folder directly under `.kehikot/` is asked.
 */
function rootOf(projectPath) {
    if (typeof projectPath !== 'string' || !projectPath.trim() || !isAbsolute(projectPath.trim()))
        return null;
    try {
        return realpathSync(projectPath.trim());
    }
    catch {
        return null;
    }
}
/**
 * Every run any module published for a project, each with `from`, the folder it came from, by folder
 * name order. Never throws and never writes; `[]` for no project. A file over `LIMITS.RUNS_BYTES`,
 * one that is not a regular file, or one that resolves outside the project, is skipped.
 */
export function readRuns(projectPath) {
    const root = rootOf(projectPath);
    const dir = kehikotDir(projectPath);
    if (root === null || dir === null)
        return [];
    const list = (at) => {
        try {
            return readdirSync(at)
                .filter((name) => MODULE_FOLDER.test(name) && name !== PROJECT_FILE && name !== TREE_MODULES && name !== TREE_SPACES && name !== HOST_FOLDER)
                .sort()
                .slice(0, LIMITS.HOLDINGS_MODULES);
        }
        catch {
            return [];
        }
    };
    /* The flat folders, then (2.136.0) Root's in the tree: runs are the whole project's, so Root keeps them.
       2.143.0: a flat folder whose module has moved into the tree (Root's `modules/<m>/moved.json`) is the kept old
       copy, never read again: its runs are Root's now, and reading both told every run twice. */
    const moved = (folder) => {
        try {
            return lstatSync(`${dir}/${TREE_MODULES}/${folder}/${MOVED_FILE}.json`).isFile();
        }
        catch {
            return false;
        }
    };
    const files = [
        ...list(dir).filter((folder) => !moved(folder)).map((folder) => ({ folder, file: `${dir}/${folder}/${RUNS_FILE}.json` })),
        ...list(`${dir}/${TREE_MODULES}`).map((folder) => ({ folder, file: `${dir}/${TREE_MODULES}/${folder}/${RUNS_FILE}.json` })),
    ];
    const out = [];
    for (const { folder, file } of files) {
        try {
            const real = realpathSync(file);
            if (!within(root, real))
                continue;
            const found = statSync(real);
            if (!found.isFile() || found.size > LIMITS.RUNS_BYTES)
                continue;
            for (const run of runsIn(JSON.parse(readFileSync(real, 'utf8'))))
                out.push({ ...run, from: folder });
        }
        catch {
            /* No file here, or not JSON: this folder published no runs. */
        }
    }
    return out;
}
/**
 * Publish ONE module's runs for a project, whole: the file says exactly these afterwards (the newest
 * `LIMITS.RUNS` of them, by `queuedAt`). Every other key in the file is kept. Atomic (a temporary file,
 * renamed). Null when there is no project. Throws for a `.kehikot` or module folder that resolves
 * outside the project. A file of that name that is not a readable JSON object is set aside as
 * `runs.json.unreadable`, never written through.
 */
export function writeRuns(projectPath, moduleId, runs, options = {}) {
    /* 2.136.0: `{ space: null }` writes Root's file in the tree (`context.storage === 'tree'`); without it, the flat folder. */
    const file = moduleFile(projectPath, moduleId, RUNS_FILE, options.space);
    const dir = moduleDir(projectPath, moduleId, options.space);
    const root = rootOf(projectPath);
    if (file === null || dir === null || root === null)
        return null;
    let dropped = 0;
    const said = [];
    const ids = new Set();
    for (const one of runs) {
        const parsed = runResultSchema.safeParse(one);
        if (!parsed.success || ids.has(parsed.data.id)) {
            dropped++;
            continue;
        }
        ids.add(parsed.data.id);
        said.push(parsed.data);
    }
    said.sort((a, b) => a.queuedAt - b.queuedAt);
    const kept = said.slice(Math.max(0, said.length - LIMITS.RUNS));
    const outside = (at) => new Error(`${at} resolves outside ${root}. A module's runs are written inside the project they are about.`);
    const base = kehikotDir(projectPath);
    let above = null;
    try {
        above = realpathSync(base);
    }
    catch {
        /* Not there yet: made below, inside the project. */
    }
    if (above !== null && !within(root, above))
        throw outside(base);
    mkdirSync(dir, { recursive: true });
    if (!within(root, realpathSync(dir)))
        throw outside(dir);
    let before = null;
    let whole = {};
    const found = lstatSync(file, { throwIfNoEntry: false });
    if (found !== undefined) {
        try {
            if (!found.isFile())
                throw new Error('not a file');
            before = readFileSync(file, 'utf8');
            const parsed = JSON.parse(before);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
                throw new Error('not an object');
            whole = parsed;
        }
        catch {
            renameSync(file, `${file}.unreadable`);
            before = null;
            whole = {};
        }
    }
    const after = `${JSON.stringify({ ...whole, version: typeof whole.version === 'number' ? whole.version : RUNS_VERSION, runs: kept }, null, 2)}\n`;
    if (after === before)
        return { file, changed: false, dropped };
    const temporary = `${file}.${process.pid}.tmp`;
    try {
        rmSync(temporary, { force: true });
        writeFileSync(temporary, after, { flag: 'wx' });
        renameSync(temporary, file);
    }
    catch (error) {
        rmSync(temporary, { force: true });
        throw error;
    }
    return { file, changed: true, dropped };
}
