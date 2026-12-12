import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
export const EXACT_LINES = 8;
export const NEAR_LINES = 30;
export const NEAR_SIMILARITY = 0.85;
/** A line that is in more bodies than this says nothing about which are copies (`}`, `return null`). */
const COMMON_LINE = 200;
/** The program a module's repository is named for: `claude` for `Jalez/kehikko-claude`. */
export function programOf(repo) {
    return basename(repo).replace(/^kehikko-/, '');
}
/** Comments out, keeping every line where it was. */
function withoutComments(text) {
    return text.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}
const DECLARED = /^(?:export\s+)?(?:default\s+)?(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|interface|type|enum|abstract\s+class)\s+([A-Za-z_$][\w$]*)/;
/** The top-level bodies of one file, normalized; `programs` are the names that read as one placeholder. Pure. */
export function bodiesOf(text, programs = []) {
    const named = programs.length ? new RegExp(programs.map((one) => one.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi') : null;
    const raw = withoutComments(text).split('\n');
    const out = [];
    let start = -1;
    const close = (end) => {
        if (start < 0)
            return;
        const first = raw[start].trim();
        if (!/^import\b/.test(first) && !/^export\s+(?:type\s+)?(?:\*|\{[^}]*\}\s*from)/.test(first)) {
            const lines = raw
                .slice(start, end)
                .map((one) => one.trim().replace(/\s+/g, ' '))
                .filter(Boolean)
                .map((one) => (named ? one.replace(named, '\u0000') : one));
            out.push({ line: start + 1, name: DECLARED.exec(first)?.[1] ?? null, lines });
        }
        start = -1;
    };
    raw.forEach((line, at) => {
        if (!line.trim())
            return;
        if (/^[^\s})\]]/.test(line)) {
            close(at);
            start = at;
        }
    });
    close(raw.length);
    return out;
}
const hashOf = (lines) => createHash('sha256').update(lines.join('\n')).digest('hex').slice(0, 16);
/** Every body of every module, with its hash. Pure. */
export function moduleBodies(modules, programs) {
    const out = [];
    for (const { module, sources } of modules) {
        for (const { path, text } of sources) {
            for (const one of bodiesOf(text, programs))
                out.push({ module, path, ...one, hash: hashOf(one.lines) });
        }
    }
    return out;
}
const allowedBy = (allow) => {
    const hashes = new Set(allow.flatMap((one) => ('hash' in one ? [one.hash] : [])));
    const names = new Set(allow.flatMap((one) => ('name' in one ? [one.name] : [])));
    return (bodies) => bodies.some((one) => hashes.has(one.hash) || (one.name !== null && names.has(one.name)));
};
/** The copies among bodies: exact ones, then near ones, less what is allowed. Pure. */
export function findCopies(bodies, allow = []) {
    const isAllowed = allowedBy(allow);
    const groups = [];
    let allowed = 0;
    const byHash = new Map();
    for (const one of bodies) {
        if (one.lines.length < EXACT_LINES)
            continue;
        const same = byHash.get(one.hash);
        if (same)
            same.push(one);
        else
            byHash.set(one.hash, [one]);
    }
    for (const same of byHash.values()) {
        if (new Set(same.map((one) => one.module)).size < 2)
            continue;
        if (isAllowed(same)) {
            allowed += 1;
            continue;
        }
        groups.push({ kind: 'exact', bodies: same, redundant: same[0].lines.length * (same.length - 1) });
    }
    /* Near: one body per distinct hash, so a variant copied exactly is counted once here. */
    const variants = [...new Map(bodies.filter((one) => one.lines.length >= NEAR_LINES).map((one) => [one.hash, one])).values()];
    const sets = variants.map((one) => new Set(one.lines));
    const holders = new Map();
    sets.forEach((set, at) => {
        for (const line of set) {
            const list = holders.get(line);
            if (list)
                list.push(at);
            else
                holders.set(line, [at]);
        }
    });
    const parent = variants.map((_, at) => at);
    const root = (at) => (parent[at] === at ? at : (parent[at] = root(parent[at])));
    sets.forEach((set, a) => {
        const shared = new Map();
        for (const line of set) {
            const list = holders.get(line);
            if (list.length > COMMON_LINE)
                continue;
            for (const b of list)
                if (b > a)
                    shared.set(b, (shared.get(b) ?? 0) + 1);
        }
        for (const [b, count] of shared) {
            if (variants[a].module === variants[b].module)
                continue;
            if ((2 * count) / (set.size + sets[b].size) >= NEAR_SIMILARITY)
                parent[root(a)] = root(b);
        }
    });
    const clusters = new Map();
    variants.forEach((one, at) => {
        const top = root(at);
        const list = clusters.get(top);
        if (list)
            list.push(one);
        else
            clusters.set(top, [one]);
    });
    for (const cluster of clusters.values()) {
        if (cluster.length < 2 || new Set(cluster.map((one) => one.module)).size < 2)
            continue;
        const members = bodies.filter((one) => cluster.some((variant) => variant.hash === one.hash));
        if (isAllowed(members)) {
            allowed += 1;
            continue;
        }
        const sizes = cluster.map((one) => one.lines.length).sort((a, b) => b - a);
        groups.push({ kind: 'near', bodies: members, redundant: sizes.slice(1).reduce((sum, one) => sum + one, 0) });
    }
    groups.sort((a, b) => b.redundant - a.redundant);
    const exact = groups.filter((one) => one.kind === 'exact').reduce((sum, one) => sum + one.redundant, 0);
    const near = groups.filter((one) => one.kind === 'near').reduce((sum, one) => sum + one.redundant, 0);
    return { groups, exact, near, count: exact + near, allowed };
}
/** The kit's record, checked: every module an `owner/repo`, a whole count, every allowance with a reason. Throws on a bad one. */
export function readCopiesRecord(raw) {
    const one = raw;
    if (!one || typeof one !== 'object')
        throw new Error('copies.json is not an object');
    if (!Array.isArray(one.modules) || !one.modules.length || !one.modules.every((m) => typeof m === 'string' && /^[\w.-]+\/[\w.-]+$/.test(m))) {
        throw new Error('copies.json: `modules` is a list of owner/repo');
    }
    if (!Number.isInteger(one.count) || one.count < 0)
        throw new Error('copies.json: `count` is a whole number');
    const allow = one.allow ?? [];
    if (!Array.isArray(allow))
        throw new Error('copies.json: `allow` is a list');
    for (const entry of allow) {
        const keyed = (typeof entry?.hash === 'string' && entry.hash) || (typeof entry?.name === 'string' && entry.name);
        if (!keyed || typeof entry.reason !== 'string' || !entry.reason.trim())
            throw new Error(`copies.json: every allowance has a hash or a name, and a reason (${JSON.stringify(entry)})`);
    }
    return { modules: one.modules, count: one.count, allow: allow };
}
const SKIP = /*#__PURE__*/ new Set(['node_modules', 'dist', 'build', 'coverage']);
/** A module's sources, its tests included: every script file but its dependencies and its build. */
export function copiesSourcesOf(dir) {
    const out = [];
    const walk = (at) => {
        for (const entry of readdirSync(at, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
            if (entry.name.startsWith('.') || SKIP.has(entry.name))
                continue;
            const full = join(at, entry.name);
            if (entry.isDirectory())
                walk(full);
            else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name) && !/\.d\.[cm]?ts$/.test(entry.name))
                out.push({ path: relative(dir, full), text: readFileSync(full, 'utf8') });
        }
    };
    walk(dir);
    return out;
}
/** The modules in their directories, read and checked against the record. */
export function checkCopies(record, dirs) {
    const programs = record.modules.map(programOf);
    const bodies = moduleBodies(dirs.map(({ repo, dir }) => ({ module: programOf(repo), sources: copiesSourcesOf(resolve(dir)) })), programs);
    return { ...findCopies(bodies, record.allow), recorded: record.count };
}
/** The record at a path, read and checked. */
export function readCopiesFile(file) {
    if (!existsSync(file))
        throw new Error(`no ${file}`);
    return readCopiesRecord(JSON.parse(readFileSync(file, 'utf8')));
}
/** Whether the count is within the record. */
export const copiesFail = (found) => found.count > found.recorded;
/** What a person is told: the count against the record, then the largest copies. */
export function saidCopies(found, most = 15) {
    const head = `${found.count} redundant lines in copies (${found.exact} exact, ${found.near} near), recorded ${found.recorded}${found.allowed ? `; ${found.allowed} allowed` : ''}.`;
    const verdict = copiesFail(found)
        ? `FAILS check:copies: ${found.count - found.recorded} more than recorded. Move the copy into the kit, or allow it in copies.json with a reason.`
        : found.count < found.recorded
            ? `Below the record: lower \`count\` in the kit's copies.json to ${found.count}.`
            : 'At the record.';
    const list = found.groups.slice(0, most).map((group) => {
        const where = group.bodies.map((one) => `${one.module}:${one.path}:${one.line}`).join(', ');
        const name = group.bodies.find((one) => one.name)?.name;
        return `  - ${group.redundant} lines, ${group.kind}${name ? ` ${name}` : ''} (${group.bodies[0].hash}): ${where}`;
    });
    return [head, verdict, ...list].join('\n');
}
