import { resolve } from 'node:path';
import { NEWS_FOR_METHOD } from '../news.js';
import { sourcesOf } from './parts.js';
const ALLOW = /kehikot-polling:\s*allow\s+\S/;
/** How many calls deep a timer's callback is followed through the functions of its own file. */
export const REACH = 3;
/** The methods with a topic a file asks for inside a repeating timer's callback with no allowance. Pure. */
export function pollsForNews(text) {
    const said = text.split('\n');
    const code = withoutComments(text);
    const asked = new Set();
    for (const callback of timerCallbacks(code, said)) {
        for (const body of reachedFrom(code, callback)) {
            for (const method of Object.keys(NEWS_FOR_METHOD))
                if (quotes(body, method))
                    asked.add(method);
        }
    }
    return Object.keys(NEWS_FOR_METHOD).filter((method) => asked.has(method));
}
/** The checks on what was read. Pure. */
export function checkPollingSources(module, sources) {
    const failures = [];
    for (const { path, text } of sources) {
        const methods = pollsForNews(text);
        if (!methods.length)
            continue;
        const topics = [...new Set(methods.map((method) => NEWS_FOR_METHOD[method]))];
        failures.push(`${path}: asks ${methods.join(', ')} on a repeating timer, but the host pushes news of it (topic ${topics.join(', ')}). `
            + 'Re-read when newsStamp moves (NewsReader, or useNews from kehikot-module-protocol/client/react), or say why on the timer’s line: // kehikot-polling: allow <reason>.');
    }
    return { module, failures };
}
/** One module directory, read and checked. */
export function checkModulePolling(dir) {
    const at = resolve(dir);
    return checkPollingSources(at, sourcesOf(at));
}
/** What a person is told. */
export function saidPolling(check) {
    if (!check.failures.length)
        return `${check.module}: re-reads on news, not on a timer.`;
    return [`${check.module}: FAILS check:polling`, ...check.failures.map((failure) => `  - ${failure}`)].join('\n');
}
/** Comments out, so a sentence about `messages.mine` is not a call. Lines are kept where they were, so a line's allowance is read beside it. */
function withoutComments(text) {
    return text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}
const quotes = (code, method) => new RegExp(`['"\`]${method.replace('.', '\\.')}['"\`]`).test(code);
/** The first argument of each `setInterval(` whose line carries no allowance. */
function timerCallbacks(code, said) {
    const callbacks = [];
    for (const found of code.matchAll(/\bsetInterval\s*\(/g)) {
        const at = found.index ?? 0;
        const line = code.slice(0, at).split('\n').length - 1;
        if (ALLOW.test(said[line] ?? ''))
            continue;
        const start = at + found[0].length;
        callbacks.push(code.slice(start, argumentEnd(code, start)));
    }
    return callbacks;
}
/** The callback and the bodies of the functions of this file it reaches, `REACH` calls deep. */
function reachedFrom(code, callback) {
    const bodies = [callback];
    const seen = new Set();
    let edge = [callback];
    for (let depth = 0; depth < REACH && edge.length; depth++) {
        const next = [];
        for (const body of edge) {
            for (const name of calledNames(body)) {
                if (seen.has(name))
                    continue;
                seen.add(name);
                for (const found of definitionsOf(code, name))
                    next.push(found);
            }
        }
        bodies.push(...next);
        edge = next;
    }
    return bodies;
}
const NOT_NAMES = /*#__PURE__*/ new Set(['if', 'for', 'while', 'switch', 'catch', 'return', 'typeof', 'void', 'await', 'new', 'function', 'setInterval', 'setTimeout', 'clearInterval', 'clearTimeout']);
/** The names a piece of code calls: `name(` and `this.name(`, never `other.name(`. */
function calledNames(code) {
    const names = new Set();
    /* A callback handed by name: `setInterval(poll, …)`, `setInterval(this.tick.bind(this), …)`. */
    const named = code.match(/^\s*(?:this\.)?([A-Za-z_$][\w$]*)\s*(?:\.bind\s*\(|$)/);
    if (named && !NOT_NAMES.has(named[1]))
        names.add(named[1]);
    for (const found of code.matchAll(/(?:\bthis\.|(?<![.\w$]))([A-Za-z_$][\w$]*)\s*\(/g)) {
        if (!NOT_NAMES.has(found[1]))
            names.add(found[1]);
    }
    return [...names];
}
/** What the file defines under a name: `function name(…) {…}`, `name = …` (const, let, var or a class field), or a method `name(…) {…}`. */
function definitionsOf(code, name) {
    const bodies = [];
    const escaped = name.replace(/\$/g, '\\$');
    for (const found of code.matchAll(new RegExp(`\\bfunction\\b\\s*\\*?\\s*${escaped}\\s*\\(`, 'g'))) {
        const open = code.indexOf('{', argumentEnd(code, (found.index ?? 0) + found[0].length));
        if (open >= 0)
            bodies.push(code.slice(open, blockEnd(code, open)));
    }
    for (const found of code.matchAll(new RegExp(`(?<![.\\w$])${escaped}\\s*(?::[^=\\n]+)?=(?![=>])`, 'g'))) {
        const start = (found.index ?? 0) + found[0].length;
        bodies.push(code.slice(start, expressionEnd(code, start)));
    }
    for (const found of code.matchAll(new RegExp(`^[ \\t]*(?:(?:public|private|protected|static|async|override|get)\\s+)*${escaped}\\s*\\(`, 'gm'))) {
        const close = argumentEnd(code, (found.index ?? 0) + found[0].length);
        const after = code.slice(close + 1).match(/^\s*(?::[^{;\n]*)?\{/);
        if (!after)
            continue;
        const open = close + 1 + after[0].length - 1;
        bodies.push(code.slice(open, blockEnd(code, open)));
    }
    return bodies;
}
/** Skips a string or template that starts at `at`; returns the index after it. */
function pastString(code, at) {
    const quote = code[at];
    let i = at + 1;
    while (i < code.length && code[i] !== quote) {
        if (code[i] === '\\')
            i++;
        i++;
    }
    return i + 1;
}
/** From inside an argument list: the index of the `,` or `)` that ends the current argument. */
function argumentEnd(code, start) {
    let depth = 0;
    for (let i = start; i < code.length; i++) {
        const c = code[i];
        if (c === "'" || c === '"' || c === '`') {
            i = pastString(code, i) - 1;
            continue;
        }
        if (c === '(' || c === '[' || c === '{')
            depth++;
        else if (c === ')' || c === ']' || c === '}') {
            if (depth === 0)
                return i;
            depth--;
        }
        else if (c === ',' && depth === 0)
            return i;
    }
    return code.length;
}
/** From a `{`: the index after its matching `}`. */
function blockEnd(code, open) {
    let depth = 0;
    for (let i = open; i < code.length; i++) {
        const c = code[i];
        if (c === "'" || c === '"' || c === '`') {
            i = pastString(code, i) - 1;
            continue;
        }
        if (c === '(' || c === '[' || c === '{')
            depth++;
        else if (c === ')' || c === ']' || c === '}') {
            depth--;
            if (depth === 0)
                return i + 1;
        }
    }
    return code.length;
}
/** From after an `=`: where the expression ends — a `;`, a `,` or a closing bracket at its own depth, or a line end that does not continue it. */
function expressionEnd(code, start) {
    let depth = 0;
    let last = '';
    for (let i = start; i < code.length; i++) {
        const c = code[i];
        if (c === "'" || c === '"' || c === '`') {
            i = pastString(code, i) - 1;
            last = c;
            continue;
        }
        if (c === '(' || c === '[' || c === '{')
            depth++;
        else if (c === ')' || c === ']' || c === '}') {
            if (depth === 0)
                return i;
            depth--;
        }
        else if (depth === 0 && (c === ';' || c === ','))
            return i;
        else if (depth === 0 && c === '\n' && last && !/[=>,(+\-?:&|]/.test(last))
            return i;
        if (!/\s/.test(c))
            last = c;
    }
    return code.length;
}
