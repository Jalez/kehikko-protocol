import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
export const EXACT_LINES = 8;
export const NEAR_LINES = 30;
export const NEAR_SIMILARITY = 0.85;
/** The shortest run of matching lines that is a copied line's (2.181.0). */
export const COPIED_RUN = 8;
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
/**
 * The copied lines of bodies (2.181.0): each file is its bodies' lines in order; every window of `run`
 * consecutive lines that occurs in two or more modules marks its lines copied, at every occurrence but the
 * first (modules, then files, in the order given; lines in order). A line is counted once, however many
 * windows cover it. The result per body is in `perBody` (same order as `bodies`). Pure.
 */
export function copiedLines(bodies, run = COPIED_RUN) {
    /* Files in the order their first body comes, each its bodies by line. */
    const files = new Map();
    bodies.forEach((one, at) => {
        const key = `${one.module}\u0000${one.path}`;
        const list = files.get(key);
        if (list)
            list.push(at);
        else
            files.set(key, [at]);
    });
    const ids = new Map();
    const fileLines = [];
    for (const list of files.values()) {
        list.sort((a, b) => bodies[a].line - bodies[b].line);
        const lineIds = [];
        const owner = [];
        for (const at of list) {
            for (const line of bodies[at].lines) {
                let id = ids.get(line);
                if (id === undefined)
                    ids.set(line, (id = ids.size));
                lineIds.push(id);
                owner.push(at);
            }
        }
        fileLines.push({ module: bodies[list[0]].module, ids: lineIds, owner });
    }
    /* Every window: its first occurrence and the modules it is in. */
    const windows = new Map();
    const keys = fileLines.map((file, f) => {
        const out = [];
        for (let at = 0; at + run <= file.ids.length; at++) {
            const key = file.ids.slice(at, at + run).join(',');
            out.push(key);
            const seen = windows.get(key);
            if (seen)
                seen.modules.add(file.module);
            else
                windows.set(key, { file: f, at, modules: new Set([file.module]) });
        }
        return out;
    });
    const perBody = bodies.map(() => 0);
    let copied = 0;
    fileLines.forEach((file, f) => {
        const marked = new Uint8Array(file.ids.length);
        keys[f].forEach((key, at) => {
            const first = windows.get(key);
            if (first.modules.size < 2 || (first.file === f && first.at === at))
                return;
            marked.fill(1, at, at + run);
        });
        marked.forEach((one, at) => {
            if (!one)
                return;
            copied += 1;
            perBody[file.owner[at]] += 1;
        });
    });
    return { copied, perBody };
}
/** The copies among bodies: exact ones, then near ones, less what is allowed. Pure. */
export function findCopies(bodies, allow = []) {
    const isAllowed = allowedBy(allow);
    const groups = [];
    let allowed = 0;
    const allowedBodies = new Set(bodies.filter((one) => isAllowed([one])));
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
            for (const one of same)
                allowedBodies.add(one);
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
            for (const one of members)
                allowedBodies.add(one);
            continue;
        }
        const sizes = cluster.map((one) => one.lines.length).sort((a, b) => b - a);
        groups.push({ kind: 'near', bodies: members, redundant: sizes.slice(1).reduce((sum, one) => sum + one, 0) });
    }
    /* Largest first; a tie by its first body's hash, so the same input lists the same order. */
    groups.sort((a, b) => b.redundant - a.redundant || (a.bodies[0].hash < b.bodies[0].hash ? -1 : a.bodies[0].hash > b.bodies[0].hash ? 1 : 0));
    const exact = groups.filter((one) => one.kind === 'exact').reduce((sum, one) => sum + one.redundant, 0);
    const near = groups.filter((one) => one.kind === 'near').reduce((sum, one) => sum + one.redundant, 0);
    /* The copied lines, of every body no allowance keeps out. */
    const counted = bodies.filter((one) => !allowedBodies.has(one));
    const { copied, perBody } = copiedLines(counted);
    const ofBody = new Map(counted.map((one, at) => [one, perBody[at]]));
    const byFile = new Map();
    counted.forEach((one, at) => {
        const key = `${one.module}\u0000${one.path}`;
        const file = byFile.get(key) ?? byFile.set(key, { module: one.module, path: one.path, lines: 0, copied: 0 }).get(key);
        file.lines += one.lines.length;
        file.copied += perBody[at];
    });
    const copiedFiles = [...byFile.values()].filter((one) => one.copied > 0).sort((a, b) => b.copied - a.copied);
    return {
        groups: groups.map((group) => ({ ...group, copied: group.bodies.reduce((sum, one) => sum + (ofBody.get(one) ?? 0), 0) })),
        exact,
        near,
        count: exact + near,
        copied,
        copiedFiles,
        allowed,
    };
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
    if (one.copied !== undefined && (!Number.isInteger(one.copied) || one.copied < 0))
        throw new Error('copies.json: `copied` is a whole number');
    const allow = one.allow ?? [];
    if (!Array.isArray(allow))
        throw new Error('copies.json: `allow` is a list');
    for (const entry of allow) {
        const keyed = (typeof entry?.hash === 'string' && entry.hash) || (typeof entry?.name === 'string' && entry.name);
        if (!keyed || typeof entry.reason !== 'string' || !entry.reason.trim())
            throw new Error(`copies.json: every allowance has a hash or a name, and a reason (${JSON.stringify(entry)})`);
    }
    return { modules: one.modules, count: one.count, ...(one.copied !== undefined ? { copied: one.copied } : {}), allow: allow };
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
export function checkCopies(record, dirs) {
    const programs = record.modules.map(programOf);
    const bodies = moduleBodies(dirs.map(({ repo, dir }) => ({ module: programOf(repo), sources: copiesSourcesOf(resolve(dir)) })), programs);
    return { ...findCopies(bodies, record.allow), recorded: record.count, recordedCopied: record.copied ?? null };
}
/** The record at a path, read and checked. */
export function readCopiesFile(file) {
    if (!existsSync(file))
        throw new Error(`no ${file}`);
    return readCopiesRecord(JSON.parse(readFileSync(file, 'utf8')));
}
/** Which numbers are above their record: `count`, `copied`, both or neither. A record without `copied` holds the count only. */
export function copiesAbove(found) {
    const above = [];
    if (found.count > found.recorded)
        above.push('count');
    if (found.copied !== undefined && found.recordedCopied != null && found.copied > found.recordedCopied)
        above.push('copied');
    return above;
}
/** Whether either number is above its record. */
export const copiesFail = (found) => copiesAbove(found).length > 0;
/** What a person is told: both numbers against the record, then the largest copies. */
export function saidCopies(found, most = 15) {
    const recordedCopied = found.recordedCopied ?? null;
    const head = `${found.count} redundant lines in copies (${found.exact} exact, ${found.near} near), recorded ${found.recorded}` +
        `; ${found.copied} copied lines, recorded ${recordedCopied ?? 'none'}${found.allowed ? `; ${found.allowed} allowed` : ''}.`;
    const above = copiesAbove({ ...found, recordedCopied });
    const lower = [
        found.count < found.recorded ? `\`count\` to ${found.count}` : null,
        recordedCopied !== null && found.copied < recordedCopied ? `\`copied\` to ${found.copied}` : null,
    ].filter(Boolean);
    const verdict = above.length
        ? `FAILS check:copies: ${above
            .map((one) => (one === 'count' ? `the count is ${found.count - found.recorded} more than recorded` : `the copied lines are ${found.copied - recordedCopied} more than recorded`))
            .join(', and ')}. Move the copy into the kit, or allow it in copies.json with a reason.`
        : lower.length
            ? `Below the record: lower ${lower.join(' and ')} in the kit's copies.json.`
            : 'At the record.';
    const list = found.groups.slice(0, most).map((group) => {
        const where = group.bodies.map((one) => `${one.module}:${one.path}:${one.line}`).join(', ');
        const name = group.bodies.find((one) => one.name)?.name;
        return `  - ${group.redundant} lines (${group.copied} copied), ${group.kind}${name ? ` ${name}` : ''} (${group.bodies[0].hash}): ${where}`;
    });
    const files = found.copiedFiles.slice(0, 5).map((one) => `  - ${one.copied} of ${one.lines} lines copied: ${one.module}:${one.path}`);
    return [head, verdict, ...list, ...(files.length ? ['Most copied lines:', ...files] : [])].join('\n');
}
/** The same as JSON (`--json`): both numbers, the record, the verdict, and every group. */
export function copiesJson(found) {
    return {
        count: found.count,
        exact: found.exact,
        near: found.near,
        copied: found.copied,
        recorded: found.recorded,
        recordedCopied: found.recordedCopied,
        allowed: found.allowed,
        above: copiesAbove(found),
        copiedFiles: found.copiedFiles,
        groups: found.groups.map((group) => ({
            kind: group.kind,
            name: group.bodies.find((one) => one.name)?.name ?? null,
            hash: group.bodies[0].hash,
            redundant: group.redundant,
            copied: group.copied,
            bodies: group.bodies.map((one) => ({ module: one.module, path: one.path, line: one.line, lines: one.lines.length })),
        })),
    };
}
