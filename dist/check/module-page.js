import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, relative } from 'node:path';
/**
 * 2.205.0. A module's page as a browser gets it (`kehikot-check-module`): its import graph, from the script
 * `index.html` loads, through the module's files and the packages it imports, reaches no `node:` or `bun:` module
 * and no Node built-in (a bundler stubs one and the page breaks where it is called), and holds one copy of the
 * protocol's mailbox (`client/mailbox`): with two, half the page's listeners hear the host and half do not.
 * Node-only, run with Bun (it reads imports with Bun's transpiler).
 */
const BUILTIN = /*#__PURE__*/ new Set(/*#__PURE__*/ builtinModules.flatMap((name) => [name, `node:${name}`]));
const CODE = /\.[cm]?[jt]sx?$/;
const MAILBOX = /kehikot-module-protocol\/(?:dist|src)\/client\/mailbox\.[jt]s$/;
/** The page's entry: the module script `index.html` loads, or `src/main.tsx`, which the protocol's `doors()` page loads. */
function pageEntry(dir) {
    const html = join(dir, 'index.html');
    const src = existsSync(html) ? /<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["']/.exec(readFileSync(html, 'utf8'))?.[1] : undefined;
    const entry = join(dir, src ? src.replace(/^\//, '') : 'src/main.tsx');
    return existsSync(entry) ? entry : null;
}
/** The page's import graph: every file it reaches, how it got there, and what it could not follow. */
function graphOf(entry) {
    const reached = new Map([[entry, [entry]]]);
    const forbidden = [];
    const unresolved = new Set();
    const queue = [entry];
    while (queue.length) {
        const file = queue.shift();
        const chain = reached.get(file);
        const loader = /x$/.test(file) ? 'tsx' : /\.[cm]?js$/.test(file) ? 'js' : 'ts';
        let imports = [];
        try {
            imports = new Bun.Transpiler({ loader }).scanImports(readFileSync(file, 'utf8'));
        }
        catch {
            continue;
        }
        for (const { path } of imports) {
            if (path.startsWith('bun:') || BUILTIN.has(path)) {
                forbidden.push([...chain, path].join(' → '));
                continue;
            }
            let target;
            try {
                target = realpathSync(Bun.resolveSync(path, dirname(file)));
            }
            catch {
                unresolved.add(`${path} (from ${file})`);
                continue;
            }
            if (!CODE.test(target) || reached.has(target))
                continue;
            reached.set(target, [...chain, target]);
            queue.push(target);
        }
    }
    return { reached, forbidden, unresolved: [...unresolved] };
}
/** The page reaches no server-side module, and one mailbox. */
export function pageSaid(dir) {
    const entry = pageEntry(dir);
    if (!entry)
        return { failures: [], notes: ['No index.html with a module script, and no src/main.tsx: the page is not checked.'] };
    const { reached, forbidden, unresolved } = graphOf(realpathSync(entry));
    const short = (chain) => chain.split(' → ').map((one) => (one.startsWith('/') ? relative(dir, one) : one)).join(' → ');
    const failures = forbidden.map((chain) => `the page reaches a module a browser has not: ${short(chain)}`);
    const mailboxes = [...reached.keys()].filter((file) => MAILBOX.test(file));
    if (mailboxes.length > 1)
        failures.push(`the page holds ${mailboxes.length} copies of the protocol's mailbox, so it hears the host in only one: ${mailboxes.map((one) => relative(dir, one)).join(', ')}. Import the protocol's client from one place (dedupe the package).`);
    const notes = unresolved.length ? [`the page imports ${unresolved.length} thing(s) this check could not follow (a bundler alias?): ${unresolved.slice(0, 3).map((one) => one.replace(`${dir}/`, '')).join('; ')}`] : [];
    return { failures, notes };
}
