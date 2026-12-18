import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { RECORDED_PLACE_PATH, placeIssueSchema } from '../door.js';
import { PROTOCOL } from '../constants.js';
import { MESSAGE } from '../constants.js';
import { SERVER_ASK_PATH } from '../server-ask.js';
import { AGENT_TASKS, HOST_CALLER, HOST_PASS_PATH, SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, agentTaskStartResult, agentTaskStopResult, agentTaskView, serviceDescriptor, tasksStop, tasksReportParams, } from '../services.js';
import { HOST_ENV } from '../serve/host-door.js';
import { forgetMessageHosts } from '../serve/messages.js';
/** 2.103.0. How long the idle check watches: more than two of the delivery loop's 5 s looks. */
export const IDLE_WINDOW_MS = 12_000;
/** 2.103.1. The most the idle check waits for the first looks to pass, in ms (2.104.3: 16 s). */
export const IDLE_SETTLE_MS = 16_000;
/**
 * 2.104.3. How long the host must have heard nothing before the idle check counts as steady: longer than the
 * delivery loop's 5 s between looks, so a module's own first look (five seconds after it started, whenever
 * that was) always falls inside the wait and never inside the watch. A module needs no wait of its own.
 */
export const IDLE_QUIET_MS = 6_000;
/** A conformance's record, and the `check` that writes it. */
function recorder() {
    const result = { failures: [], passed: [], checks: [] };
    const check = (ok, what, why) => {
        if (ok)
            result.passed.push(what);
        else
            result.failures.push(`${what}: ${why}`);
        result.checks.push({ what, ok, why: ok ? '' : why });
    };
    return { check, result };
}
async function bodyOf(request) {
    const chunks = [];
    for await (const chunk of request)
        chunks.push(chunk);
    try {
        const read = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        return read && typeof read === 'object' && !Array.isArray(read) ? read : null;
    }
    catch {
        return null;
    }
}
/**
 * A host of the test's own on 127.0.0.1: takes token issues (`POST /host/place`) and answers
 * `messages.send` / `messages.read` the way a host does — only for a token THIS module issued, and only
 * while the module's record (`RECORDED_PLACE_PATH`, asked through `door`) still places it.
 */
export async function fakeHost(door) {
    const issued = new Map();
    const asked = [];
    const passes = new Set();
    let sent = 0;
    const send = (response, status, body) => {
        response.writeHead(status, { 'content-type': 'application/json', ...OPEN });
        response.end(JSON.stringify(body));
    };
    const refuse = (error) => ({ ok: false, reason: 'failed', error });
    const server = createServer(async (request, response) => {
        /* A test run with a DOM preloaded fetches like a browser: preflights are let through. */
        if (request.method === 'OPTIONS') {
            response.writeHead(204, OPEN);
            return response.end();
        }
        const url = new URL(request.url ?? '/', 'http://127.0.0.1');
        const body = await bodyOf(request);
        if (url.pathname === '/host/place' && request.method === 'POST') {
            const read = placeIssueSchema.safeParse(body);
            if (!read.success)
                return send(response, 400, { ok: false, error: 'not an issue' });
            issued.set(read.data.token, { module: read.data.module, project: read.data.project });
            return send(response, 200, { ok: true, token: read.data.token, doors: [] });
        }
        if (url.pathname === HOST_PASS_PATH && request.method === 'GET') {
            const pass = url.searchParams.get('pass') ?? '';
            const minted = passes.delete(pass);
            return send(response, 200, { ok: true, minted });
        }
        if (url.pathname === SERVER_ASK_PATH && request.method === 'POST' && body) {
            const module = String(body.module ?? '');
            const method = String(body.method ?? '');
            const params = (body.params && typeof body.params === 'object' ? body.params : {});
            asked.push({ module, method, params });
            if (method === 'tasks.report') {
                const read = tasksReportParams.safeParse(params);
                return send(response, 200, read.success ? { ok: true, data: { outcome: 'told', why: '' } } : refuse('That is not a task report: { session, outcome, conversation?, why? }.'));
            }
            if (method !== 'messages.send' && method !== 'messages.read')
                return send(response, 200, refuse(`${method} is not answered by this test host.`));
            const token = typeof params.token === 'string' ? params.token : '';
            const issue = issued.get(token);
            if (!issue)
                return send(response, 200, refuse('This host holds no session behind that token, so it keeps no messages for it.'));
            if (issue.module !== module)
                return send(response, 200, refuse('That token was issued by another module.'));
            const said = await door('GET', RECORDED_PLACE_PATH, new URLSearchParams({ 'kehikot-place': token, project: issue.project }), null).catch(() => null);
            const place = said?.body?.place;
            if (!place)
                return send(response, 200, refuse('The module that issued that token has no record of its session just now. Nothing was done.'));
            if (method === 'messages.send')
                return send(response, 200, { ok: true, data: { outcome: 'sent', id: ++sent, why: '' } });
            return send(response, 200, {
                ok: true,
                data: { messages: [], unread: 0, you: { module, session: place.conversation ?? null, place: { epic: place.epic ?? null, parts: place.parts ?? [], kehikko: place.kehikko ?? null } } },
            });
        }
        send(response, 404, { ok: false, error: 'not here' });
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    return {
        origin: `http://127.0.0.1:${port}`,
        issued,
        asked,
        mintPass: () => {
            const pass = randomBytes(24).toString('base64url');
            passes.add(pass);
            return pass;
        },
        close: () => new Promise((done) => server.close(() => done())),
    };
}
const OPEN = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
/**
 * 2.181.2. The `messages.read` asks from `from` on that are a clock: each one about a session (its `token`) the
 * module had already asked about, before the window or in it. A module's first look at a session is steady state
 * whenever it comes; on a loaded machine it can come after the settle counted the host as quiet, so it is judged by
 * what it asks about and not by when. An ask that names no token cannot be told apart and counts.
 */
export function clockAsks(asked, from, module) {
    const reads = (one) => one.module === module && one.method === 'messages.read';
    const tokenOf = (one) => (typeof one.params.token === 'string' ? one.params.token : null);
    const seen = new Set(asked.slice(0, from).filter(reads).map(tokenOf).filter((token) => token !== null));
    let clock = 0;
    for (const one of asked.slice(from).filter(reads)) {
        const token = tokenOf(one);
        if (token === null || seen.has(token))
            clock += 1;
        else
            seen.add(token);
    }
    return clock;
}
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
/** The `tasks.report` about a session, once it has reached the host. */
async function reported(options, host, session) {
    const until = Date.now() + (options.reportWithinMs ?? 15_000);
    for (;;) {
        const report = host.asked.find((one) => one.module === options.manifest.id && one.method === 'tasks.report' && one.params.session === session)?.params;
        if (report || Date.now() >= until)
            return report;
        await pause(100);
    }
}
/**
 * 2.121.0. THE CONTRACT of an `agent.tasks` view (docs/services.md, "The view"):
 *
 * 1. the module provides `agent.tasks`, and its descriptor parses;
 * 2. the view shows ANY conversation the module keeps, by its own id — not only one a task started;
 * 3. when the host greets the framed view and sends `kehikot.opened` with `go`, the view lands with `land()`:
 *    `kehikot.landed` carrying that `go`, on the `question` or in the `conversation` (then saying why);
 * 4. typing in the view reaches the conversation.
 */
export async function agentViewConformance(options) {
    const { check, result } = recorder();
    const tasks = serviceDescriptor(AGENT_TASKS, options.manifest.services?.[AGENT_TASKS]);
    check(Boolean(tasks), 'provides agent.tasks with a view', `${options.manifest.id} has no agent.tasks service whose descriptor parses (services['agent.tasks']: { name, program, start, view }).`);
    if (!tasks)
        return result;
    const conversation = await options.conversation();
    const path = agentTaskView(tasks, conversation);
    check(path.includes(encodeURIComponent(conversation)), 'puts the conversation in its view encoded', `the view ${tasks.view} does not carry the conversation where {session} is.`);
    const shown = await options.show(path);
    try {
        const showing = await shown.showing();
        check(showing === conversation, 'shows a conversation no task started', `the view at ${path} shows ${showing === null ? 'no conversation' : JSON.stringify(showing)}; it must show any conversation the module keeps, by its own id.`);
        const go = randomBytes(12).toString('base64url');
        const item = `conformance-${randomBytes(4).toString('hex')}`;
        const landed = await shown.opened({ type: MESSAGE.OPENED, protocol: PROTOCOL, item, go });
        const where = landed?.landed;
        check(landed !== null && landed.go === go && landed.item === item && (where === 'question' || where === 'conversation'), 'lands when greeted with go', landed === null ? 'kehikot.opened with go got no kehikot.landed; call land() from onOpened.' : `it answered ${JSON.stringify({ go: landed.go === go, item: landed.item === item, landed: where })}; land on the question, or in the conversation saying why.`);
        if (where === 'conversation')
            check(Boolean(landed?.why?.trim()), 'says why it landed in the conversation', 'landed: conversation without why; say in words why the question could not be brought into view.');
        const typed = 'conformance: typed in the view';
        const received = await shown.type(typed);
        check(received !== null && received.includes(typed), 'takes what is typed in the view', `typing in the view ${received === null ? 'reached nothing' : `reached ${JSON.stringify(received.slice(0, 120))}`}.`);
    }
    finally {
        await shown.close();
    }
    return result;
}
/** 2.121.0. `agentViewConformance`, throwing one error that lists every failure. */
export async function expectAgentViewConformance(options) {
    const said = await agentViewConformance(options);
    if (said.failures.length)
        throw new Error(`${options.manifest.id} fails the agent-tasks view contract:\n- ${said.failures.join('\n- ')}`);
    return said;
}
/**
 * 2.122.0. THE CONTRACT of `agent.tasks`' `stop` (docs/services.md, "Stopping a run"):
 *
 * 1. the module's `agent.tasks` descriptor says `stop`;
 * 2. `stop` refuses a caller the host did not vouch for (403);
 * 3. a session it never started is `gone`;
 * 4. a run it started is `stopped`, and its program no longer runs it — or `cannot`, saying why in words;
 * 5. stopping it again is `stopped` or `gone`, never an error.
 */
export async function agentStopConformance(options) {
    const { check, result } = recorder();
    const { manifest } = options;
    const tasks = serviceDescriptor(AGENT_TASKS, manifest.services?.[AGENT_TASKS]);
    const route = tasksStop(tasks);
    check(Boolean(route), 'says how a task’s run is stopped', `${manifest.id} has no agent.tasks service whose descriptor parses with a stop route (services['agent.tasks'].stop: '/api/…').`);
    if (!route)
        return result;
    const host = await fakeHost(options.door ?? (async () => null));
    const had = { origins: process.env.KEHIKOT_ORIGINS, origin: process.env.KEHIKOT_ORIGIN, host: process.env[HOST_ENV] };
    process.env.KEHIKOT_ORIGINS = host.origin;
    process.env.KEHIKOT_ORIGIN = host.origin;
    process.env[HOST_ENV] = host.origin;
    forgetMessageHosts();
    const vouched = () => ({ 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: host.mintPass() });
    const asked = (session) => ({ project: options.project, session, why: 'conformance: the person pressed Stop' });
    const within = options.reportWithinMs ?? 15_000;
    const undo = await options.program({ bootMs: 100 });
    try {
        const stranger = await options.stop(asked('conformance-none'), { 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: randomBytes(24).toString('base64url') }).catch(() => null);
        check(stranger?.status === 403, 'stop refuses a caller the host did not vouch for', `stop with a pass the host never minted answered ${stranger ? `HTTP ${stranger.status}` : 'nothing'}, not 403 (vouchHost).`);
        const none = await options.stop(asked(`conformance-${randomBytes(6).toString('hex')}`), vouched()).catch(() => null);
        const noneRead = agentTaskStopResult.safeParse(none?.body);
        check(none?.status === 200 && noneRead.success && noneRead.data.outcome === 'gone', 'says gone for a run it never started', `it answered ${none ? `HTTP ${none.status} ${JSON.stringify(none.body).slice(0, 160)}` : 'nothing'}; a session it did not start is { outcome: 'gone' }.`);
        const body = { project: options.project, brief: 'conformance: a task to stop', place: null, title: 'Conformance stop' };
        const got = await options.start(body, vouched()).catch(() => null);
        const started = agentTaskStartResult.safeParse(got?.body);
        const session = started.success && started.data.outcome === 'started' ? started.data.session : null;
        check(Boolean(session), 'starts a task to stop', `start answered ${got ? `HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 160)}` : 'nothing'}.`);
        if (!session)
            return result;
        await reported({ manifest, reportWithinMs: within }, host, session);
        const first = await options.stop(asked(session), vouched()).catch(() => null);
        const read = agentTaskStopResult.safeParse(first?.body);
        const outcome = read.success ? read.data.outcome : null;
        if (outcome === 'cannot') {
            check(read.success && read.data.why.trim().length > 3, 'says in words why it cannot stop a run', 'outcome cannot with no why; say why in a sentence for the person.');
        }
        else {
            check(first?.status === 200 && outcome === 'stopped', 'stops a run it started', `it answered ${first ? `HTTP ${first.status} ${JSON.stringify(first.body).slice(0, 160)}` : 'nothing'}; a run it stopped is { outcome: 'stopped' }, one it cannot stop { outcome: 'cannot', why }.`);
            const until = Date.now() + within;
            let still = await options.running(session);
            while (still && Date.now() < until) {
                await pause(100);
                still = await options.running(session);
            }
            check(!still, 'its program no longer runs a stopped run', `the program still ran ${session} ${within / 1000} s after stop answered stopped.`);
            const again = await options.stop(asked(session), vouched()).catch(() => null);
            const second = agentTaskStopResult.safeParse(again?.body);
            check(again?.status === 200 && second.success && (second.data.outcome === 'stopped' || second.data.outcome === 'gone'), 'takes a second stop of the same run', `it answered ${again ? `HTTP ${again.status} ${JSON.stringify(again.body).slice(0, 160)}` : 'nothing'}; stopping a stopped run is stopped or gone.`);
        }
        return result;
    }
    finally {
        await undo();
        if (had.origins === undefined)
            delete process.env.KEHIKOT_ORIGINS;
        else
            process.env.KEHIKOT_ORIGINS = had.origins;
        if (had.origin === undefined)
            delete process.env.KEHIKOT_ORIGIN;
        else
            process.env.KEHIKOT_ORIGIN = had.origin;
        if (had.host === undefined)
            delete process.env[HOST_ENV];
        else
            process.env[HOST_ENV] = had.host;
        forgetMessageHosts();
        await host.close();
    }
}
/** 2.122.0. `agentStopConformance`, throwing one error that lists every failure. */
export async function expectAgentStopConformance(options) {
    const said = await agentStopConformance(options);
    if (said.failures.length)
        throw new Error(`${options.manifest.id} fails the agent-tasks stop contract:\n- ${said.failures.join('\n- ')}`);
    return said;
}
/** 2.122.0. The stop contract, beside the shared check and apart from it. */
