import { z } from './zod.js';
import { LIMITS } from './limits.js';
/**
 * Traffic (2.20.0): the record of the calls Kehikot and its modules make and receive on this
 * computer — when, what kind, to where, and for what reason — and never what they carried. Shapes
 * and the one sanitizer, so a host and a module strip a call the same way. The recording is a host's;
 * the module half is `trafficNotes` in `/serve`. Design notes: docs/traffic.md.
 */
/**
 * Which way a call went, from `by`'s side. `out`: `by` made it. `in`: the host received it from `by`
 * (its own routes, asked by a page or a module's server). `seen`: a connection the host saw open on
 * one of `by`'s processes, which nobody reported — so it has no reason.
 */
export const TRAFFIC_SIDES = ['out', 'in', 'seen'];
/** Which part of `by` it was: its server, its page (in the canvas), or a process it runs. */
export const TRAFFIC_VIA = ['server', 'page', 'process'];
/**
 * Who says a row happened. `host`: the host recorded it as it made or received it. `module`: the
 * module noted it (`traffic.note`). `sampled`: the host saw the connection on a process. Stated by the
 * recorder, never by the caller, so a module cannot file its own calls as anything else.
 */
export const TRAFFIC_REPORTERS = ['host', 'module', 'sampled'];
/**
 * A call that did not go over the network, or went and was free. `hit`: answered from a cache, so
 * nothing was sent. `not-modified`: sent with a validator and answered 304, which costs no budget.
 * `refused`: held back by a budget, so nothing was sent. Absent: an ordinary call.
 */
export const TRAFFIC_CACHE = ['hit', 'not-modified', 'refused'];
/** The id the host's own calls are filed under: the host's name on the wire. */
export const TRAFFIC_HOST_BY = 'kehikko';
const reason = /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.TRAFFIC_REASON);
const kind = /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.TRAFFIC_KIND);
const host = /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_HOST);
const path = /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_PATH);
const bytes = /*#__PURE__*/ z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
/** Milliseconds since the epoch. */
const instant = /*#__PURE__*/ z.number().int().min(0);
/** How long a call took, in ms; bounded at an hour, longer than anything worth charting. */
const took = /*#__PURE__*/ z.number().int().min(0).max(3_600_000);
/**
 * What a module says about one call it made (`traffic.note`). `host` and `path` are what
 * `trafficTarget` makes of the address — sanitize before sending; a host sanitizes again on receipt.
 * `status` is the HTTP status, or a command's exit code; `reason` a short plain phrase from the call
 * site ("release list", "compile"), or null when the module has none to give.
 */
export const trafficNoteSchema = /*#__PURE__*/ z.object({
    at: instant,
    ms: /*#__PURE__*/ took.nullable().default(null),
    reason: /*#__PURE__*/ reason.nullable().default(null),
    kind,
    host,
    path,
    status: /*#__PURE__*/ z.number().int().min(-1).max(999).nullable().default(null),
    ok: /*#__PURE__*/ z.boolean().nullable().default(null),
    bytesIn: /*#__PURE__*/ bytes.optional(),
    bytesOut: /*#__PURE__*/ bytes.optional(),
    cache: /*#__PURE__*/ z.enum(TRAFFIC_CACHE).optional(),
});
/**
 * What kind of caller sent a request the host received (2.25.0). `host`: Kehikot itself — its page or
 * its desktop app. `module`: a module's server, page or a process it runs. `session`: an agent session
 * an agent module started (a Claude Code or Codex conversation), filed under that module's `by`.
 * `program`: any other program on this computer, named by its executable and its parent's. `remote`:
 * another computer. `gone`: a program that closed before the host could look at it.
 */
export const TRAFFIC_CALLER_KINDS = ['host', 'module', 'session', 'program', 'remote', 'gone'];
/**
 * How the host told who it was (2.25.0). `route`: the route that answered knows (a module's server
 * asking with its pass). `origin`: the request carried a page's origin, the host's own or a module's.
 * `token`: an MCP call carried a conversation's place token, whose issuer the host knows. `process`:
 * the process holding the other end of the connection, and its parents. `address`: the other end was
 * not this computer. `closed`: the connection's process was gone before the host could look.
 */
export const TRAFFIC_CALLER_HOW = ['route', 'origin', 'token', 'process', 'address', 'closed'];
/**
 * Who sent a request the host received, named (2.25.0), on rows with `side: 'in'`. `name` is what a
 * person reads: "Paper", "Claude session on Wide · methods", "curl, from your terminal (zsh)",
 * "Another computer (192.168.1.20)". `process` and `parent` are executable NAMES only — never a path,
 * never an argument (a command line can hold a token). `place` is the kehikko and epic of a session,
 * as its record says ("Wide · methods"). `pid` tells two callers of one name apart (two sessions);
 * it means nothing after the process has gone.
 */
export const trafficCallerSchema = /*#__PURE__*/ z.object({
    kind: /*#__PURE__*/ z.enum(TRAFFIC_CALLER_KINDS),
    name: /*#__PURE__*/ z.string().trim().min(1).max(LIMITS.TRAFFIC_CALLER),
    how: /*#__PURE__*/ z.enum(TRAFFIC_CALLER_HOW),
    process: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_KIND).optional(),
    parent: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_KIND).optional(),
    place: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_CALLER).optional(),
    pid: /*#__PURE__*/ z.number().int().min(1).optional(),
});
/**
 * One row of the record. A note, stamped by the recorder with its place in the record (`seq`), who
 * (`by`: `TRAFFIC_HOST_BY`, a module id, or `''` when the caller is neither), which part of them
 * (`via`), which way (`side`) and who says so (`reported`). On a row the host received, `caller`
 * names who asked even when `by` is `''` (2.25.0); a module cannot set it, the recorder does.
 */
export const trafficCallSchema = /*#__PURE__*/ trafficNoteSchema.extend({
    seq: /*#__PURE__*/ z.number().int().min(1),
    by: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_BY),
    via: /*#__PURE__*/ z.enum(TRAFFIC_VIA),
    side: /*#__PURE__*/ z.enum(TRAFFIC_SIDES),
    reported: /*#__PURE__*/ z.enum(TRAFFIC_REPORTERS),
    /** Absent from a host before 2.25.0 and from rows it did not receive; dropped, not fatal, when it does not parse. */
    caller: /*#__PURE__*/ trafficCallerSchema.optional().catch(undefined),
});
/**
 * An allowance a host spends on somebody's behalf: GitHub's API for a person not signed in, say.
 * `left` of `limit` until `resets` (ms since the epoch, null when unknown).
 */
export const trafficBudgetSchema = /*#__PURE__*/ z.object({
    name: /*#__PURE__*/ z.string().min(1).max(LIMITS.TITLE),
    used: /*#__PURE__*/ z.number().int().min(0),
    limit: /*#__PURE__*/ z.number().int().min(0),
    left: /*#__PURE__*/ z.number().int().min(0),
    resets: /*#__PURE__*/ instant.nullable(),
    /** A sentence: whose allowance it is, or why it is not counted. */
    note: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
const count = /*#__PURE__*/ z.number().int().min(0);
/**
 * Kehikot's own share of one of an account's limits (2.24.0): at most `limit` of it in the account's
 * window, of which it has spent `used`. A share the host keeps for itself, so the person's own use,
 * their CI and their other apps keep the rest.
 */
export const trafficShareSchema = /*#__PURE__*/ z.object({
    limit: count,
    used: count,
});
/**
 * One of an account's limits as the forge last said it (2.24.0): GitHub's `core` (REST calls) or
 * `graphql` (points), GitLab's API. `used` and `remaining` of `limit`, whoever spent them, until
 * `resets` (ms since the epoch, null when unknown). `share`: Kehikot's own part of it, null when the
 * host keeps none. `floor`: how much of `remaining` the host leaves alone — below it, it reads
 * nothing, null when it keeps no floor.
 */
export const trafficAllowanceSchema = /*#__PURE__*/ z.object({
    limit: count,
    used: count,
    remaining: count,
    resets: /*#__PURE__*/ instant.nullable(),
    share: /*#__PURE__*/ trafficShareSchema.nullable().default(null),
    floor: /*#__PURE__*/ count.nullable().default(null),
});
/**
 * What a host knows of the account it calls a forge as (2.24.0): the person's own login, signed in
 * through their `gh` or `glab`. `login`: the name, null when the host cannot say it without a call.
 * `core`: the REST limit (GitLab's only one). `graphql`: GitHub's GraphQL points; null on GitLab or
 * when not yet known. `paused`: the host is holding the calls it may hold, and `why` says so in a
 * sentence, until `until` (null when it cannot say). `at`: when the numbers were last learned, null
 * when never — a host reads them for free (`gh api rate_limit`) or from the answers it already gets.
 */
export const trafficAccountSchema = /*#__PURE__*/ z.object({
    login: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_BY).nullable().default(null),
    core: /*#__PURE__*/ trafficAllowanceSchema.nullable().default(null),
    graphql: /*#__PURE__*/ trafficAllowanceSchema.nullable().default(null),
    paused: /*#__PURE__*/ z.boolean().default(false),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
    until: /*#__PURE__*/ instant.nullable().default(null),
    at: /*#__PURE__*/ instant.nullable().default(null),
});
/**
 * Each forge's budgets, separately (2.24.0). `github.account`: the person's signed-in account, null
 * when `gh` is not signed in. `github.anonymous`: the host's own hourly budget for reading GitHub
 * without an account — the same row as in `budgets`. `gitlab.account`: the person's `glab` account,
 * when it is signed in and cheap to read. A forge the host says nothing about is absent.
 */
export const trafficLimitsSchema = /*#__PURE__*/ z.object({
    github: /*#__PURE__*/ z
        .object({
        account: /*#__PURE__*/ trafficAccountSchema.nullable().default(null),
        anonymous: /*#__PURE__*/ trafficBudgetSchema.nullable().default(null),
    })
        .optional(),
    gitlab: /*#__PURE__*/ z.object({ account: /*#__PURE__*/ trafficAccountSchema.nullable().default(null) }).optional(),
});
/**
 * One connection open on a process of `by` when the host last looked (`processes`). `remote` is the
 * other end's address (a name when the host looked it up cheaply), `bytesIn`/`bytesOut` what the
 * connection carried since it opened, absent when the host cannot see bytes.
 */
export const trafficConnectionSchema = /*#__PURE__*/ z.object({
    by: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_BY),
    pid: /*#__PURE__*/ z.number().int().min(0),
    process: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_KIND),
    proto: /*#__PURE__*/ z.enum(['tcp', 'udp']),
    remote: host,
    port: /*#__PURE__*/ z.number().int().min(0).max(65_535),
    /** Whether the other end is this computer. */
    local: /*#__PURE__*/ z.boolean(),
    bytesIn: /*#__PURE__*/ bytes.optional(),
    bytesOut: /*#__PURE__*/ bytes.optional(),
    /** When the host first saw it open. */
    since: instant,
});
/**
 * What the host can see of its processes' connections. `on`: it is looking (only while somebody
 * reads with `sample: true`). `bytes`: whether it can see what they carried. `why`: a sentence when
 * it cannot look, or cannot see bytes.
 */
export const trafficProcessesSchema = /*#__PURE__*/ z.object({
    on: /*#__PURE__*/ z.boolean(),
    bytes: /*#__PURE__*/ z.boolean(),
    at: /*#__PURE__*/ instant.nullable(),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
    connections: /*#__PURE__*/ z.array(trafficConnectionSchema).max(LIMITS.TRAFFIC_CONNECTIONS).default([]),
});
/**
 * How a Worker's `elu` was told (2.180.0). `loop`: `performance.eventLoopUtilization()` in the Worker,
 * when the runtime measures it. `cpu`: its thread's CPU over the time since the last look — what a
 * runtime that answers `eventLoopUtilization()` with zeros (Bun 1.4) leaves.
 */
export const TRAFFIC_WORKER_BUSY = ['loop', 'cpu'];
/**
 * A module the host runs as a Worker in its shared module host, rather than as a process of its own
 * (2.180.0). Its `pid` is the module host's, shared with every other Worker there: a reader that tells
 * a module's CPU and memory by its pid (`ps`, `lsof` on its port) tells them by this row instead.
 * `heapBytes`: its heap. `cpuMs`: CPU its own thread has used since it started, null when the runtime
 * cannot say it per thread; a reader's CPU over a window is the difference of two rows of the same run
 * (`uptimeS` did not go back). `elu`: how busy its event loop was over the host's last look, 0 to 1.
 * `at`: when the host last looked, at most a few seconds old.
 */
export const trafficWorkerSchema = /*#__PURE__*/ z.object({
    id: /*#__PURE__*/ z.string().max(LIMITS.TRAFFIC_BY),
    pid: /*#__PURE__*/ z.number().int().min(0),
    heapBytes: /*#__PURE__*/ z.number().min(0),
    cpuMs: /*#__PURE__*/ z.number().min(0).nullable().default(null),
    elu: /*#__PURE__*/ z.number().min(0).max(1).nullable().default(null),
    eluFrom: /*#__PURE__*/ z.enum(TRAFFIC_WORKER_BUSY).nullable().default(null),
    uptimeS: /*#__PURE__*/ z.number().min(0),
    at: instant,
});
/** At most this many Workers in one answer. */
export const TRAFFIC_WORKERS_MAX = 256;
/**
 * `traffic.read`'s answer. `calls`: the rows after `since`, oldest first, at most `limit`. `newest`:
 * the last `seq` written (ask again with it as `since`). `oldest`: the first still kept; a `since`
 * older than it lost rows, and `gap` says so. `kept`: how many rows the host keeps at most.
 * `started`: when this host started recording; a host that restarted starts `seq` again, so a reader
 * whose `since` is past `newest` starts over.
 */
export const trafficReadResult = /*#__PURE__*/ z.object({
    calls: /*#__PURE__*/ z.array(trafficCallSchema).max(LIMITS.TRAFFIC_KEPT),
    newest: /*#__PURE__*/ z.number().int().min(0),
    oldest: /*#__PURE__*/ z.number().int().min(0),
    gap: /*#__PURE__*/ z.boolean().default(false),
    kept: /*#__PURE__*/ z.number().int().min(0),
    started: instant,
    budgets: /*#__PURE__*/ z.array(trafficBudgetSchema).max(16).default([]),
    processes: /*#__PURE__*/ trafficProcessesSchema.nullable().default(null),
    /**
     * Each forge's budgets, separately (2.24.0; `trafficLimitsSchema`). Absent from a host before
     * 2.24.0, which says only `budgets`; a host that has it still fills `budgets`, so an older reader
     * keeps working. One that does not parse is dropped, not fatal.
     */
    limits: /*#__PURE__*/ trafficLimitsSchema.optional().catch(undefined),
    /**
     * The modules run as Workers in the host's shared module host, one row each (2.180.0;
     * `trafficWorkerSchema`). Absent from a host before 2.180.0 and from one that runs none; a reader
     * then tells every module by its pid, as before. One that does not parse is dropped, not fatal.
     */
    workers: /*#__PURE__*/ z.array(trafficWorkerSchema).max(TRAFFIC_WORKERS_MAX).optional().catch(undefined),
});
/** `traffic.note`'s answer: `taken` with how many rows were written, or `declined` with a sentence. */
export const TRAFFIC_NOTE_OUTCOMES = ['taken', 'declined'];
export const trafficNoteResult = /*#__PURE__*/ z.object({
    outcome: /*#__PURE__*/ z.enum(TRAFFIC_NOTE_OUTCOMES),
    taken: /*#__PURE__*/ z.number().int().min(0).default(0),
    why: /*#__PURE__*/ z.string().max(LIMITS.REASON).default(''),
});
/* ------------------------------------------------------------------------ *
 * Sanitizing: what of an address may be recorded.
 * ------------------------------------------------------------------------ */
/** What stands in for anything taken out of an address: a query value, a token in the path. */
export const TRAFFIC_REDACTED = '…';
/** Prefixes of credentials that are recognised whatever their length. */
const TOKEN_PREFIX = /^(gh[pousr]_|github_pat_|glpat-|gldt-|glrt-|xox[abprs]-|sk-|sk_|pk_|AKIA|ASIA|ya29\.|Bearer)/i;
/**
 * Whether one path segment (or a value) looks like a secret: a known credential prefix, a JWT, or a
 * long run of token characters that mixes letters and digits. A commit sha (40 hex) is a secret by
 * this rule too: it is cheap to lose, and telling the two apart is not worth a leak.
 */
export function looksSecret(segment) {
    if (!segment)
        return false;
    if (TOKEN_PREFIX.test(segment))
        return true;
    if (/^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/.test(segment))
        return true;
    if (segment.length >= 24 && /^[A-Za-z0-9_\-+/=.~%]+$/.test(segment) && /[0-9]/.test(segment) && /[A-Za-z]/.test(segment))
        return true;
    return false;
}
const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}${TRAFFIC_REDACTED}` : text);
/** A query string with every value taken out and keys that look like secrets dropped: `?page=…&per_page=…`. */
function query(search) {
    if (!search || search === '?')
        return '';
    const keys = [];
    for (const part of search.replace(/^\?/, '').split('&')) {
        if (!part)
            continue;
        const key = part.split('=')[0] ?? '';
        let named = key;
        try {
            named = decodeURIComponent(key);
        }
        catch {
            /* Kept as written. */
        }
        if (!named || looksSecret(named))
            continue;
        keys.push(`${encodeURIComponent(named).slice(0, 40)}=${TRAFFIC_REDACTED}`);
    }
    return keys.length ? `?${keys.join('&')}` : '';
}
/** A path with each segment that looks like a secret replaced: `/repos/x/y/git/…`. */
function segments(pathname) {
    return pathname
        .split('/')
        .map((segment) => {
        let plain = segment;
        try {
            plain = decodeURIComponent(segment);
        }
        catch {
            /* Kept as written. */
        }
        return looksSecret(plain) ? TRAFFIC_REDACTED : segment;
    })
        .join('/');
}
/**
 * The path and query of a request as it may be recorded: segments that look like secrets replaced,
 * every query value taken out (keys kept, `?page=…`), the fragment dropped, and bounded at
 * `LIMITS.TRAFFIC_PATH`. For a path a host received; `trafficTarget` for a whole address.
 */
export function trafficPath(pathAndQuery) {
    const raw = String(pathAndQuery ?? '').split('#')[0] ?? '';
    const at = raw.indexOf('?');
    const pathname = at < 0 ? raw : raw.slice(0, at);
    const search = at < 0 ? '' : raw.slice(at);
    return clip(`${segments(pathname || '/')}${query(search)}`, LIMITS.TRAFFIC_PATH);
}
/**
 * Where a call went, as it may be recorded: `host` (the name, and the port when it is not the
 * scheme's) and `path` (`trafficPath`). Never the user, the password, a query value or the fragment.
 * Takes a URL, a git remote in scp form (`git@github.com:owner/repo.git`) or a bare host name;
 * anything else is `{ host: '', path: '' }`. Pure; never throws.
 */
export function trafficTarget(address) {
    const text = typeof address === 'string' ? address.trim() : String(address);
    if (!text)
        return { host: '', path: '' };
    let url = null;
    try {
        url = new URL(text);
    }
    catch {
        url = null;
    }
    if (url && url.host) {
        return { host: clip(url.host.toLowerCase(), LIMITS.TRAFFIC_HOST), path: trafficPath(`${url.pathname}${url.search}`) };
    }
    /* git's scp form: [user@]host:path, where host has no slash before the colon. */
    const scp = /^(?:[^@/\s]+@)?([A-Za-z0-9.-]+):(?!\/\/)(.*)$/.exec(text);
    if (scp && scp[1])
        return { host: clip(scp[1].toLowerCase(), LIMITS.TRAFFIC_HOST), path: trafficPath(`/${(scp[2] ?? '').replace(/^\/+/, '')}`) };
    if (/^[A-Za-z0-9.-]+(?::\d{1,5})?$/.test(text))
        return { host: clip(text.toLowerCase(), LIMITS.TRAFFIC_HOST), path: '' };
    return { host: '', path: '' };
}
const GIT_NETWORK = /*#__PURE__*/ new Set(['fetch', 'clone', 'ls-remote', 'pull', 'push', 'remote-update']);
/** The first argument after `skip` options, past any `-C <dir>` / `-c <k=v>` pairs git takes before its subcommand. */
function gitSubcommand(argv) {
    for (let i = 1; i < argv.length; i++) {
        const arg = argv[i] ?? '';
        if (arg === '-C' || arg === '-c' || arg === '--git-dir' || arg === '--work-tree') {
            i++;
            continue;
        }
        if (arg.startsWith('-'))
            continue;
        return { at: i, name: arg };
    }
    return null;
}
/**
 * Whether a program run went over the network, and how it is recorded: `git fetch`/`clone`/
 * `ls-remote`/`pull`/`push` (`host` and `path` from the remote when it is an address; a remote NAME
 * is recorded as written, with no host), `gh <command>` (`gh api <path>`, `api.github.com` or
 * `--hostname`), `glab <command>`. Null for anything else — `git rev-parse` reads a disk, not a
 * network. Arguments that are not the remote or the API path are never recorded. Pure.
 */
export function trafficCommand(argv) {
    const program = (argv[0] ?? '').split('/').pop() ?? '';
    if (program === 'git') {
        const sub = gitSubcommand(argv);
        if (!sub || !GIT_NETWORK.has(sub.name))
            return null;
        const rest = argv.slice(sub.at + 1).filter((arg) => !arg.startsWith('-'));
        const remote = rest[0] ?? '';
        /* An address (`https://…`, `git@host:path`) is a host and a path; anything else is a remote's NAME. */
        const addressed = remote.includes('://') || /^(?:[^@/\s]+@)?[A-Za-z0-9.-]+:(?!\/\/)/.test(remote);
        const target = addressed ? trafficTarget(remote) : { host: '', path: '' };
        return { kind: `git ${sub.name}`, host: target.host, path: target.host ? target.path : clip(looksSecret(remote) ? TRAFFIC_REDACTED : remote, LIMITS.TRAFFIC_PATH) };
    }
    if (program === 'gh' || program === 'glab') {
        const args = argv.slice(1);
        let hostname = program === 'gh' ? 'api.github.com' : 'gitlab.com';
        const words = [];
        for (let i = 0; i < args.length; i++) {
            const arg = args[i] ?? '';
            if (arg === '--hostname') {
                const named = args[i + 1] ?? '';
                if (/^[A-Za-z0-9.-]+(?::\d{1,5})?$/.test(named))
                    hostname = named.toLowerCase();
                i++;
                continue;
            }
            if (arg === '-H' || arg === '--header' || arg === '-f' || arg === '-F' || arg === '--field' || arg === '--raw-field' || arg === '--jq' || arg === '-q' || arg === '--template' || arg === '-t' || arg === '--body' || arg === '-b' || arg === '--title' || arg === '--repo' || arg === '-R' || arg === '--json' || arg === '--input' || arg === '--method' || arg === '-X' || arg === '--search' || arg === '--state' || arg === '--limit' || arg === '-L' || arg === '--label' || arg === '--body-file') {
                i++;
                continue;
            }
            if (arg.startsWith('-'))
                continue;
            words.push(arg);
        }
        if (!words.length)
            return null;
        if (words[0] === 'api') {
            const target = words[1] ?? '';
            return { kind: `${program} api`, host: hostname, path: trafficPath(target.startsWith('/') ? target : `/${target}`) };
        }
        if (words[0] === 'auth' || words[0] === 'config' || words[0] === 'version' || words[0] === 'help' || words[0] === 'completion' || words[0] === 'alias')
            return null;
        /* `gh issue list`, `gh repo view`: the command, never its other arguments. */
        const command = words.slice(0, 2).filter((word) => /^[a-z][a-z-]{0,20}$/.test(word));
        return { kind: clip(`${program} ${command.join(' ')}`, LIMITS.TRAFFIC_KIND), host: hostname, path: '' };
    }
    return null;
}
