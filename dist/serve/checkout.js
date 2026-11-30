import { readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
/**
 * 2.78.0. The kind of git checkout a file is in, for an `edit` guard's `match.checkouts`
 * (`editDecision`'s `facts.checkout`): the nearest `.git` at or above the file's folder decides —
 * a directory is a repository's `main` checkout, a file is a `linked` worktree (or a submodule, which
 * is not the main checkout either), none is null. The file need not exist yet (a Write makes it): the
 * walk starts at the nearest folder that does. A relative path is resolved against `cwd`.
 */
export function checkoutOf(path, cwd = process.cwd()) {
    if (typeof path !== 'string' || !path)
        return null;
    let dir = isAbsolute(path) ? path : resolve(cwd, path);
    for (let steps = 0; steps < 256; steps++) {
        try {
            const dot = statSync(`${dir === '/' ? '' : dir}/.git`, { throwIfNoEntry: false });
            if (dot?.isDirectory())
                return 'main';
            if (dot?.isFile())
                return 'linked';
        }
        catch {
            /* unreadable: keep walking up */
        }
        const up = dirname(dir);
        if (up === dir)
            return null;
        dir = up;
    }
    return null;
}
/**
 * 2.114.0. The checkout a file is in (`projectPathOf`): the folder of the nearest `.git` at or above it, and
 * its repository's MAIN checkout — the same folder, or for a linked worktree the one its `.git` file points
 * into (`gitdir: <main>/.git/worktrees/<name>`). Null for none, and for a `.git` file that says anything
 * else (a submodule). Reads that one small file and nothing more.
 */
export function checkoutRootOf(path) {
    if (typeof path !== 'string' || !isAbsolute(path))
        return null;
    let dir = resolve(path);
    for (let steps = 0; steps < 256; steps++) {
        try {
            const at = `${dir === '/' ? '' : dir}/.git`;
            const dot = statSync(at, { throwIfNoEntry: false });
            if (dot?.isDirectory())
                return { root: dir, main: dir };
            if (dot?.isFile()) {
                if (dot.size > 4096)
                    return null;
                const said = /^gitdir: (.+?)\s*$/m.exec(readFileSync(at, 'utf8'));
                const main = said ? /^(.*)\/\.git\/worktrees\/[^/]+$/.exec(resolve(dir, said[1])) : null;
                return main ? { root: dir, main: main[1] || '/' } : null;
            }
        }
        catch {
            /* unreadable: keep walking up */
        }
        const up = dirname(dir);
        if (up === dir)
            return null;
        dir = up;
    }
    return null;
}
