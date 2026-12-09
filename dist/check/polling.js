import { resolve } from 'node:path';
import { NEWS_FOR_METHOD } from '../news.js';
import { sourcesOf } from './parts.js';
const ALLOW = /kehikot-polling:\s*allow\s+\S/;
/** The methods with a topic a file asks for, when it also runs a repeating timer with no allowance. Pure. */
export function pollsForNews(text) {
    const said = text.split('\n');
    const code = withoutComments(text);
    const timers = code.split('\n').filter((line, at) => /\bsetInterval\s*\(/.test(line) && !ALLOW.test(said[at] ?? ''));
    if (!timers.length)
        return [];
    return Object.keys(NEWS_FOR_METHOD).filter((method) => new RegExp(`['"\`]${method.replace('.', '\\.')}['"\`]`).test(code));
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
