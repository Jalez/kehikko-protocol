import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { MODULE_ID } from '../ids.js';
/**
 * 2.206.0. A module names no other module (`kehikot-check-module`): not its id, its name as a module, its folder
 * under `.kehikot/`, or its door's tools (`mcp__<door>__…`). A module reaches another through what the protocol
 * offers (services, needs, provides), so any of them can be swapped out. Its code (outside comments), the manifest it
 * serves, its skills and intro fail on a naming; a comment (line, block or `#`), the README and docs only warn.
 * The others are the modules the host vouches for: its published `modules.json`, retired ones included. A line
 * that has to name one says why: `kehikot-check-module: allow <reason>` on it or the line above. Node-only.
 */
/** Where the host publishes the modules it vouches for. */
export const OFFICIAL_LIST_URL = 'https://raw.githubusercontent.com/Jalez/kehikko/main/modules.json';
const CACHE = /*#__PURE__*/ join(/*#__PURE__*/ tmpdir(), 'kehikot-check-module', 'modules.json');
const FRESH_MS = 6 * 60 * 60 * 1000;
const ALLOW = /kehikot-check-module:\s*allow\s+\S/;
function modulesIn(text) {
    const list = JSON.parse(text);
    const all = [...(Array.isArray(list.modules) ? list.modules : []), ...(Array.isArray(list.retired) ? list.retired : [])];
    return all.flatMap((one) => {
        const { id, name } = (one ?? {});
        return typeof id === 'string' && MODULE_ID.test(id) && typeof name === 'string' ? [{ id, name }] : [];
    });
}
/** The official modules: from `from` (a file or a URL), else the published list, cached for six hours in a temp folder. */
export async function officialModules(from) {
    if (from && !/^https?:\/\//.test(from))
        return modulesIn(readFileSync(from, 'utf8'));
    const url = from ?? OFFICIAL_LIST_URL;
    const cached = !from && existsSync(CACHE) ? readFileSync(CACHE, 'utf8') : null;
    if (cached && Date.now() - statSync(CACHE).mtimeMs < FRESH_MS)
        return modulesIn(cached);
    try {
        const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        if (!answer.ok)
            throw new Error(`${answer.status}`);
        const text = await answer.text();
        const modules = modulesIn(text);
        if (!from) {
            mkdirSync(join(CACHE, '..'), { recursive: true });
            writeFileSync(CACHE, text);
        }
        return modules;
    }
    catch {
        return cached ? modulesIn(cached) : null;
    }
}
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** What names another module: its id (and the old `roadmap.` spelling), folder, door and its name said as a module's. */
function namings(other) {
    const short = other.id.slice(other.id.indexOf('.') + 1);
    const name = escape(other.name);
    return [
        /* Not `kehikot.<x>@<n>`: that is an extension's format (`kehikot.notifications@1`), the protocol's, not a module. */
        { said: other.id, match: new RegExp(`\\b(?:kehikot|roadmap)\\.${escape(short)}(?![\\w@-])`) },
        { said: `.kehikot/${short}`, match: new RegExp(`\\.kehikot/${escape(short)}(?![\\w-])`) },
        { said: `mcp__${short}__`, match: new RegExp(`mcp__(?:kehikko-)?${escape(short)}__`) },
        { said: `the ${other.name} module`, match: new RegExp(`\\b${name}(?:'s|’s)? (?:module|door|container)\\b|\\b(?:module|door) ${name}\\b`) },
    ];
}
/** A code file with its comments blanked (line and block comments, and `#` in a shell, Python or YAML file), lines kept in place. */
function withoutComments(path, text) {
    const hash = /\.(?:sh|bash|py|ya?ml|toml)$|(?:^|\/)(?:Dockerfile|Makefile)$/.test(path);
    const out = [...text];
    const blank = (from, to) => {
        for (let k = from; k < to; k += 1)
            if (out[k] !== '\n')
                out[k] = ' ';
    };
    /* Each open template literal's `${` depth, innermost last: code inside `${…}` is code again. */
    const templates = [];
    let depth = 0;
    let last = '';
    let i = 0;
    const skipQuote = (quote) => {
        for (i += 1; i < text.length && text[i] !== quote && text[i] !== '\n'; i += 1)
            if (text[i] === '\\')
                i += 1;
    };
    /* Inside a template: to its end (back to code) or to a `${` (code, one deeper). */
    const inTemplate = () => {
        for (i += 1; i < text.length; i += 1) {
            if (text[i] === '\\')
                i += 1;
            else if (text[i] === '`')
                return;
            else if (text[i] === '$' && text[i + 1] === '{') {
                i += 1;
                depth += 1;
                templates.push(depth);
                return;
            }
        }
    };
    for (; i < text.length; i += 1) {
        const c = text[i];
        const next = text[i + 1];
        if (hash && c === '#') {
            const end = text.indexOf('\n', i);
            blank(i, end < 0 ? text.length : end);
            i = end < 0 ? text.length : end;
        }
        else if (!hash && c === '/' && next === '/') {
            const end = text.indexOf('\n', i);
            blank(i, end < 0 ? text.length : end);
            i = end < 0 ? text.length : end;
        }
        else if (!hash && c === '/' && next === '*') {
            const end = text.indexOf('*/', i + 2);
            blank(i, end < 0 ? text.length : end + 2);
            i = end < 0 ? text.length : end + 1;
        }
        else if (!hash && c === '/' && (last === '' || /[(,=:[!&|?{};+\-*%<>~^]/.test(last))) {
            /* A regular expression: to its closing slash, past a class and escapes. */
            let inClass = false;
            for (i += 1; i < text.length && text[i] !== '\n'; i += 1) {
                if (text[i] === '\\')
                    i += 1;
                else if (text[i] === '[')
                    inClass = true;
                else if (text[i] === ']')
                    inClass = false;
                else if (text[i] === '/' && !inClass)
                    break;
            }
            last = 'x';
        }
        else if (c === '"' || c === "'") {
            skipQuote(c);
            last = 'x';
        }
        else if (!hash && c === '`') {
            inTemplate();
            last = 'x';
        }
        else if (c === '{') {
            depth += 1;
            last = c;
        }
        else if (c === '}') {
            if (templates.at(-1) === depth) {
                templates.pop();
                depth -= 1;
                inTemplate();
                last = 'x';
            }
            else {
                depth -= 1;
                last = c;
            }
        }
        else if (!/\s/.test(c))
            last = /[\w$)\]]/.test(c) ? 'x' : c;
    }
    return out.join('');
}
/** The files a module says things in: its code, served manifest, skills, intro, docs and README. Not its tests, scenarios, dependencies or release notes. */
function filesToRead(dir, code) {
    /* Its scenarios and visual fixtures stand a host up with other modules in it, as a test does. */
    const out = code.filter((file) => !/^(?:behaviour|features|visual|e2e)\//.test(file.path)).map((file) => ({ ...file, strict: withoutComments(file.path, file.text) }));
    const walk = (at, keep, strict) => {
        if (!existsSync(at))
            return;
        for (const entry of readdirSync(at, { withFileTypes: true })) {
            if (entry.name === 'node_modules' || entry.name.startsWith('.'))
                continue;
            const path = join(at, entry.name);
            if (entry.isDirectory())
                walk(path, keep, strict);
            else if (keep.test(entry.name)) {
                const text = readFileSync(path, 'utf8');
                out.push({ path: relative(dir, path), text, ...(strict ? { strict: text } : {}) });
            }
        }
    };
    walk(join(dir, 'plugin'), /\.(md|json)$/, true);
    walk(join(dir, 'docs'), /\.md$/, false);
    if (existsSync(join(dir, 'README.md')))
        out.push({ path: 'README.md', text: readFileSync(join(dir, 'README.md'), 'utf8') });
    if (existsSync(join(dir, 'intro.json'))) {
        const text = readFileSync(join(dir, 'intro.json'), 'utf8');
        out.push({ path: 'intro.json', text, strict: text });
    }
    return out;
}
/**
 * Every place the module names another official one: in code, the served manifest, skills or intro a failure; in a
 * comment, the README or docs a warning. Its own id, name and folder are its own.
 */
export function couplingSaid(dir, own, served, code, official) {
    const others = official.filter((one) => one.id !== own && one.id.slice(one.id.indexOf('.')) !== own.slice(own.indexOf('.')));
    const checks = others.flatMap((other) => namings(other));
    const manifest = JSON.stringify(served, null, 1);
    const files = [...filesToRead(dir, code), { path: '(the manifest it serves)', text: manifest, strict: manifest }];
    const said = { failures: [], warnings: [] };
    for (const file of files) {
        const lines = file.text.split('\n');
        const strict = file.strict?.split('\n');
        lines.forEach((line, i) => {
            if (ALLOW.test(line) || ALLOW.test(lines[i - 1] ?? ''))
                return;
            for (const check of checks) {
                if (!check.match.test(line))
                    continue;
                const where = strict?.[i] !== undefined && check.match.test(strict[i]) ? said.failures : said.warnings;
                const how = where === said.failures ? 'names' : strict ? 'names, in a comment,' : 'names';
                where.push(`${file.path}:${i + 1} ${how} ${check.said}: ${line.trim().slice(0, 140)}`);
            }
        });
    }
    return said;
}
