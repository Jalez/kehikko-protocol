import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { sourcesOf } from './parts.js';
/** Binding a socket, or probing a port by binding one. */
const BINDS = /\bBun\.serve\s*\(|\bserve\s*\(\s*\{[^}]*\bport\s*:|\.listen\s*\(\s*[^)\s]|\bcreateServer\s*\(/;
/** Where the port comes from the protocol. */
const SHARED = /\b(?:serves|run|claim|claimOrLeave|modulePort|anyPortOrLeave|free)\s*\(/;
const FROM_PROTOCOL = /from\s+['"]kehikot-module-protocol\/(?:serve|run)['"]/;
/** The Vite configs a module's dev server is built from. */
const VITE_CONFIGS = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs'];
/** One file's verdict. Pure. */
export function bindsItsOwnWay(text) {
    const code = withoutComments(text);
    if (!BINDS.test(code))
        return false;
    return !(FROM_PROTOCOL.test(code) && SHARED.test(code));
}
/** The checks on what was read. Pure. */
export function checkServingSources(module, sources) {
    const failures = [];
    for (const { path, text } of sources) {
        const vite = VITE_CONFIGS.includes(path);
        if (vite && !/\bserves\s*\(/.test(withoutComments(text))) {
            failures.push(`${path}: the dev server does not use serves() from kehikot-module-protocol/serve, so it binds a port of its own choosing.`);
        }
        else if (!vite && bindsItsOwnWay(text)) {
            failures.push(`${path}: binds a server or probes a port without taking the port from kehikot-module-protocol (serves, run, claim, modulePort or free). `
                + 'Its own probe misses a port another program holds on [::], and a port the system hands out for "any port" can be given to another program too.');
        }
    }
    return { module, failures };
}
/**
 * Programs that serve a page from its sources while it is being written, by the word that starts
 * them and the subcommand that does (null: the program itself, unless its first word is one of
 * `not`). A `start` that runs one of these is a dev server in production.
 */
const DEV_SERVERS = [
    /* Vite's bare command is its dev server, whatever follows (`vite --port 1`, `vite .`). */
    { program: 'vite', sub: null, not: ['build', 'optimize'] },
    { program: 'next', sub: 'dev' },
    { program: 'webpack', sub: 'serve' },
    { program: 'webpack-dev-server', sub: null },
    { program: 'react-scripts', sub: 'start' },
    { program: 'parcel', sub: null, not: ['build'] },
    { program: 'nodemon', sub: null },
];
/** What may stand in front of the program: skipped to reach it. */
const RUNNERS = /*#__PURE__*/ new Set(['bunx', 'npx', 'pnpx', 'exec', 'env', 'nice', 'nohup']);
/** Package managers: `<pm> x|exec|dlx <program>` runs a program, `<pm> run <script>` another script. */
const MANAGERS = /*#__PURE__*/ new Set(['bun', 'npm', 'pnpm', 'yarn']);
/**
 * Why a module's `start` script runs a dev server, or null when it does not. Pure. Every command of
 * the line (split at `&&`, `||`, `;`, `|`) is read, with environment assignments, a runner in front
 * (`bunx`, `npx`, `bun x`, `npm exec`) and flags stepped over. `bun --hot` and `bun --watch` count.
 * `bun run <script>` (and `npm run`, `pnpm`, `yarn`) is followed into `scripts`, each script once.
 */
export function startRunsDevServer(scripts, name = 'start') {
    const seen = new Set();
    const read = (script) => {
        const line = scripts?.[script];
        if (seen.has(script) || typeof line !== 'string')
            return null;
        seen.add(script);
        for (const command of line.split(/&&|\|\||[;|]/)) {
            const words = command.trim().split(/\s+/).filter(Boolean);
            /* `PORT=1`, `bunx`, and a runner's own flags (`bunx --bun`): none of them is the program. */
            while (words.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(words[0]) || RUNNERS.has(words[0]) || words[0].startsWith('-')))
                words.shift();
            const [program, ...rest] = words;
            if (!program)
                continue;
            if (MANAGERS.has(program)) {
                if (program === 'bun' && rest.some((word) => word === '--hot' || word === '--watch'))
                    return `"${script}" runs bun with --hot or --watch, which reloads from the sources: ${line}`;
                const at = rest.findIndex((word) => !word.startsWith('-'));
                const verb = at < 0 ? undefined : rest[at];
                if (verb === 'x' || verb === 'exec' || verb === 'dlx') {
                    const server = devServerOf(rest.slice(at + 1));
                    if (server)
                        return `"${script}" runs ${server}, a dev server: ${line}`;
                    continue;
                }
                const next = verb === 'run' ? rest.slice(at + 1).find((word) => !word.startsWith('-')) : program === 'pnpm' || program === 'yarn' ? verb : undefined;
                const found = next ? read(next) : null;
                if (found)
                    return found;
                continue;
            }
            const server = devServerOf(words);
            if (server)
                return `"${script}" runs ${server}, a dev server: ${line}`;
        }
        return null;
    };
    return read(name);
}
/** The dev server a command's words start (`vite`, `next dev`), or null. */
function devServerOf(words) {
    const [first, ...rest] = words;
    if (!first)
        return null;
    /* `./node_modules/.bin/vite` and `vite@7` are Vite. */
    const program = first.replace(/^.*\//, '').replace(/(.)@.*$/, '$1');
    const sub = rest.find((word) => !word.startsWith('-'));
    for (const server of DEV_SERVERS) {
        if (server.program !== program)
            continue;
        if (server.sub === null ? !(sub && server.not?.includes(sub)) : sub === server.sub)
            return server.sub ? `${program} ${server.sub}` : program;
    }
    return null;
}
/** The checks on a module's package.json scripts. Pure. */
export function checkStartScript(scripts) {
    const why = startRunsDevServer(scripts);
    return why
        ? [`package.json: ${why}. Start the built page instead: "start": "bun run serve.ts" (kehikot-module-protocol/run), with "build": "bun run build.ts" (kehikot-module-protocol/build). See docs/ready-built.md.`]
        : [];
}
/** One module directory, read and checked. */
export function checkModuleServing(dir) {
    const at = resolve(dir);
    /* 2.155.0: with the code of the packages built for modules it runs: a server there binds the module's port. */
    const sources = sourcesOf(at, { follow: true });
    for (const name of VITE_CONFIGS) {
        const file = join(at, name);
        if (existsSync(file) && !sources.some((source) => source.path === name))
            sources.push({ path: name, text: readFileSync(file, 'utf8') });
    }
    const check = checkServingSources(at, sources);
    return { module: check.module, failures: [...check.failures, ...checkStartScript(scriptsOf(at))] };
}
/** package.json's scripts, or undefined when there is none to read. */
function scriptsOf(dir) {
    try {
        const json = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
        return json?.scripts && typeof json.scripts === 'object' ? json.scripts : undefined;
    }
    catch {
        return undefined;
    }
}
/** What a person is told. */
export function saidServing(check) {
    if (!check.failures.length)
        return `${check.module}: takes its port the shared way.`;
    return [`${check.module}: FAILS check:serving`, ...check.failures.map((failure) => `  - ${failure}`)].join('\n');
}
/** Comments out, so a sentence about `listen()` is not a call. */
function withoutComments(text) {
    return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}
