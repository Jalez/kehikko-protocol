import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { LIMITS } from '../limits.js';
import { SERVER_ASK_PATH, serverAskSchema } from '../server-ask.js';
import { callDeclined, callUnavailable, refuseRelayed, askerIn, readServiceCall, serviceAnswer, serviceRequest, openOp, STOP_SAYS, stopCannotNoRoute, stopTarget, asksPerson, SERVICE_CALL_SAYS, stepOfCall, } from '../service-calls.js';
import { HOST_CALLER, HOST_PASS_PATH, PREPARE_SAYS, SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, agentTaskStartParams, agentTaskStopParams } from '../services.js';
import { vouchHost } from '../serve/services.js';
import { relayServiceCall } from '../serve/service-call.js';
/**
 * 2.116.0. What a module that CALLS a service, and one that PROVIDES one, test against: a stand-in host that
 * relays `services.call` as a host does (`fakeServiceHost`), a stand-in provider that can answer badly
 * (`fakeServiceProvider`), and the check a provider's own route is held to (`expectServiceConformance`). All
 * on 127.0.0.1, on ports the system gives. Node-only; writes nothing.
 */
const readJson = async (request) => {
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
};
const OPEN = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
const reply = (response, status, body) => {
    response.writeHead(status, { 'content-type': 'application/json', ...OPEN });
    response.end(typeof body === 'string' ? body : JSON.stringify(body));
};
async function listening(answer) {
    const server = createServer((request, response) => {
        if (request.method === 'OPTIONS') {
            response.writeHead(204, OPEN);
            return void response.end();
        }
        void answer(request, response);
    });
    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    const address = server.address();
    return {
        origin: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`,
        close: () => new Promise((done) => {
            server.closeAllConnections?.();
            server.close(() => done());
        }),
    };
}
/** A module that provides `agent.tasks`: `hosts()` are the origins it asks about a pass (`vouchHost`); `takes` (2.117.0), what its descriptor says it takes. */
export async function fakeServiceProvider(options) {
    const started = [];
    const refused = [];
    const stopped = [];
    const tasks = { name: 'Stand-in agent', program: 'Stand-in', start: '/api/tasks/start', view: '/app?session={session}', ...(options.takes ? { takes: options.takes } : {}), ...(options.takes?.includes('prepare') ? { reads: 'The stand-in reads and writes nothing.' } : {}), ...(options.stops === false ? {} : { stop: '/api/tasks/stop' }) };
    const bring = '/api/conversations/bring';
    const provider = { origin: '', tasks, bring, behaviour: options.behaviour ?? 'accepts', started, stopped, refused, close: async () => { } };
    const accepted = { outcome: 'started', session: 'stand-in-conversation', pending: true, why: '', origin: 'http://127.0.0.1:1/never-said' };
    const at = await listening(async (request, response) => {
        const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
        const no = (status, why) => {
            refused.push({ path, why });
            reply(response, status, { ok: false, error: why });
        };
        const body = await readJson(request);
        const vouched = await vouchHost(request.headers, { env: { KEHIKOT_ORIGINS: options.hosts() } });
        if (!vouched.ok)
            return no(403, vouched.why);
        if (path === bring) {
            const why = refuseRelayed('conversations.finder', 'bring', body);
            return why ? no(403, why) : reply(response, 200, { outcome: 'brought', place: null });
        }
        if (tasks.stop && path === tasks.stop) {
            const asked = agentTaskStopParams.safeParse(body);
            if (!asked.success)
                return no(400, 'That is not a stop.');
            stopped.push({ request: body ?? {}, asker: askerIn(body) });
            return reply(response, 200, { outcome: asked.data.session === accepted.session ? 'stopped' : 'gone', why: '' });
        }
        if (path !== tasks.start)
            return no(404, 'There is nothing here by that name.');
        const read = agentTaskStartParams.safeParse(body);
        if (!read.success)
            return no(400, 'That is not a task.');
        started.push({ request: body ?? {}, asker: askerIn(body) });
        switch (provider.behaviour) {
            case 'declines':
                return reply(response, 200, { outcome: 'declined', session: null, why: 'Its program is not installed.' });
            case 'refuses':
                return reply(response, 403, { ok: false, error: 'It takes no more tasks\u202e today.\nAsk tomorrow.' });
            case 'wordless':
                return reply(response, 500, { code: 'E_TASK_17' });
            case 'late':
                return void setTimeout(() => reply(response, 200, accepted), options.lateMs ?? LIMITS.SERVICE_CALL_PROVIDER_MS * 2).unref?.();
            case 'oversized':
                return reply(response, 200, { ...accepted, more: 'x'.repeat(LIMITS.SERVICE_CALL_BYTES) });
            case 'garbled':
                return reply(response, 200, '<html>not an answer</html>');
            case 'twice':
                return reply(response, 200, `${JSON.stringify(accepted)}${JSON.stringify({ ...accepted, outcome: 'declined' })}`);
            case 'other':
                return reply(response, 200, { outcome: 'maybe' });
            case 'elsewhere':
                response.writeHead(307, { location: `${at.origin}${tasks.start}` });
                return void response.end();
            case 'silent':
                return;
            default:
                return reply(response, 200, accepted);
        }
    });
    provider.origin = at.origin;
    provider.close = at.close;
    return provider;
}
/** A host that relays `services.call` the way one does, with the pure parts (`readServiceCall`, `serviceRequest`) a real one uses. */
export async function fakeServiceHost(options = {}) {
    const passes = new Set();
    const dialogs = [];
    const relayed = [];
    const starts = [];
    let byConversations = 0;
    /* One dialog at a time. */
    let waiting = false;
    const mintPass = () => {
        const pass = randomBytes(24).toString('base64url');
        passes.add(pass);
        return pass;
    };
    const relay = async (call, host, asker) => {
        const provider = options.provider?.() ?? null;
        if (!provider)
            return callUnavailable(SERVICE_CALL_SAYS.none);
        /* 2.126.0: one that only reads goes to a provider that takes it, or nowhere. */
        if (call.spec.route !== 'stop' && call.body.prepare !== undefined && !provider.takes?.includes('prepare'))
            return callDeclined(PREPARE_SAYS.cannot('Stand-in agent'));
        const request = serviceRequest(call, { ...host, ...(options.checkout?.() ?? {}) }, asker, provider.takes);
        if (!request)
            return callUnavailable('Kehikot could not put that call together.');
        relayed.push({ module: asker.module, service: call.service, op: call.op, request });
        const path = call.spec.route === 'stop' ? provider.stop : provider.start;
        if (!path)
            return stopCannotNoRoute();
        const done = await relayServiceCall({ origin: provider.origin, path, spec: call.spec, request, pass: mintPass(), ...(options.providerMs ? { timeoutMs: options.providerMs } : {}) });
        const said = done.whole;
        if (call.spec.route !== 'stop' && said?.outcome === 'started' && typeof said.session === 'string')
            starts.push({ module: asker.module, session: said.session, step: request.step ?? null, draft: request.draft?.id ?? null });
        return done.result;
    };
    /** A stop: only a conversation this module started (`stopTarget`), and nothing is relayed for any other. */
    const stop = async (call, host, asker) => {
        const target = stopTarget(call.body, asker.module, starts);
        if (!target.ok)
            return target.result;
        return relay(call, { ...host, session: target.session, why: STOP_SAYS.reason }, asker);
    };
    const granted = (module) => options.grants?.(module) ?? true;
    const server = async (module, params, project) => {
        const known = typeof params.token === 'string' ? options.conversations?.get(params.token) : undefined;
        const call = readServiceCall(params, { kind: 'server', placed: Boolean(known?.place) });
        if (!call.ok)
            return call.result;
        if (project !== undefined && project !== known.project)
            return callDeclined('Nothing was done: that conversation is in another project.');
        const step = stepOfCall(call.body, module, options.plans?.(module));
        if (!step.ok)
            return step.result;
        if (call.op === 'stop')
            return stop(call, { project: known.project }, { module, session: known.session });
        if (byConversations >= (options.most ?? 4))
            return callDeclined('Nothing was done: conversations have started as many tasks here as they may for now. Ask the person.');
        byConversations += 1;
        return relay(call, { project: known.project, place: known.place }, { module, session: known.session });
    };
    const at = await listening(async (request, response) => {
        const url = new URL(request.url ?? '/', 'http://127.0.0.1');
        if (url.pathname === HOST_PASS_PATH)
            return reply(response, 200, { ok: true, minted: passes.delete(url.searchParams.get('pass') ?? '') });
        const body = await readJson(request);
        if (url.pathname !== SERVER_ASK_PATH || !body)
            return reply(response, 404, { ok: false, error: 'not here' });
        if (options.relays === false)
            return reply(response, 400, { ok: false, reason: 'unknown-method', error: 'This Kehikot has no such method.', declined: 'host-too-old' });
        const ask = serverAskSchema.safeParse(body);
        if (!ask.success || ask.data.method !== 'services.call')
            return reply(response, 200, { ok: false, reason: 'failed', error: 'Not answered by this test host.' });
        if (!granted(ask.data.module))
            return reply(response, 200, { ok: false, reason: 'failed', refused: 'grant', error: 'Its manifest does not declare services:call.' });
        const answer = await server(ask.data.module, ask.data.params, ask.data.project);
        return reply(response, 200, { ok: true, data: options.instead ? options.instead(answer) : answer });
    });
    return {
        origin: at.origin,
        dialogs,
        relayed,
        starts,
        mintPass,
        close: at.close,
        async page(module, params, from = {}) {
            if (!granted(module))
                return callDeclined('Its manifest does not declare services:call.');
            const call = readServiceCall(params, { kind: 'page', pressed: from.pressed ?? false });
            if (!call.ok)
                return call.result;
            const step = stepOfCall(call.body, module, options.plans?.(module));
            if (!step.ok)
                return step.result;
            if (!options.provider?.())
                return callUnavailable(SERVICE_CALL_SAYS.none);
            /* 2.126.0: closing a draft stops its conversation on the press alone (`asksPerson`). */
            if (!asksPerson(call))
                return stop(call, { project: options.project ?? '/project' }, { module });
            if (waiting)
                return callDeclined('Nothing was done: you are being asked about another one.');
            let taken = false;
            dialogs.push({
                module,
                service: call.service,
                op: call.op,
                body: call.body,
                answer: async (go) => {
                    if (taken)
                        return null;
                    taken = true;
                    waiting = false;
                    if (!go)
                        return null;
                    return call.op === 'stop' ? stop(call, { project: options.project ?? '/project' }, { module }) : relay(call, { project: options.project ?? '/project', place: null }, { module });
                },
            });
            waiting = true;
            return { outcome: 'asked', why: '', answer: null };
        },
    };
}
/**
 * A provider's route held to what a relayed call owes: it answers only the host, whatever the body says of
 * who asked; a vouched call is answered in the operation's shape, with an `asker`, without one, and with one
 * that cannot be read; and a route whose operation is closed refuses a request that says a module asked.
 */
export async function serviceConformance(options) {
    const failures = [];
    const passed = [];
    const check = (ok, what, why) => (ok ? passed : failures).push(ok ? what : `${what}: ${why}`);
    const spec = openOp(options.service, options.op);
    if (!spec)
        return { failures: [`${options.service}.${options.op} is not open to modules, so nothing relays it.`], passed };
    const json = { 'content-type': 'application/json' };
    const vouched = () => ({ ...json, [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: options.host.mintPass() });
    const asker = { module: 'kehikot.conformance', session: 'conformance' };
    const said = (got) => (got ? `HTTP ${got.status} ${JSON.stringify(got.body).slice(0, 160)}` : 'nothing');
    const refuses = (got) => got !== null && (got.status === 403 || got.body?.outcome === 'declined');
    for (const [what, headers] of [
        ['a module that says the host asked', { ...json, [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: randomBytes(24).toString('base64url') }],
        ['a module that calls it itself', { ...json, [SERVICE_CALLER_HEADER]: asker.module, [SERVICE_PASS_HEADER]: options.host.mintPass() }],
        ['a request from nobody', json],
    ]) {
        const got = await options.call({ ...options.request, asker }, headers).catch(() => null);
        check(got?.status === 403, `refuses ${what}, whatever its body says of who asked`, `answered ${said(got)}, not 403 (vouchHost; asker allows nothing).`);
    }
    const spent = vouched();
    for (const [what, body, headers] of [
        ['a call relayed for a module', { ...options.request, asker }, spent],
        ['a call the host makes itself', options.request, vouched()],
        ['one whose asker cannot be read', { ...options.request, asker: 'somebody' }, vouched()],
    ]) {
        const got = await options.call(body, headers).catch(() => null);
        check(got?.status === 200 && serviceAnswer(spec, got.body) !== null, `answers ${what}`, `answered ${said(got)}, not ${options.service}.${options.op}'s shape.`);
    }
    const again = await options.call({ ...options.request, asker }, spent).catch(() => null);
    check(again?.status === 403, 'takes a pass once', `the same request again answered ${said(again)}.`);
    for (const route of options.closed ?? []) {
        const got = await route.call({ ...route.request, asker }, vouched()).catch(() => null);
        check(refuses(got), `refuses ${route.service}.${route.op} asked for a module`, `answered ${said(got)}; that operation is closed to modules (refuseRelayed).`);
    }
    return { failures, passed };
}
/** `serviceConformance`, throwing one error that lists every failure. For a test. */
export async function expectServiceConformance(options) {
    const { failures, passed } = await serviceConformance(options);
    if (failures.length)
        throw new Error(`${options.service}.${options.op} fails the service conformance:\n- ${failures.join('\n- ')}`);
    return { passed };
}
