import { randomBytes } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, delimiter, dirname, join } from 'node:path';
import { MESSAGE_TOOL_NAMES, PLACE_TOKEN_ARG, placeTokenIn } from '../agent-messages.js';
import { AGENT_DELIVERY, AGENT_TASKS, HOST_CALLER, SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER, agentTaskStartResult, serviceDescriptor, tasksReportParams } from '../services.js';
import { HOST_ENV } from '../serve/host-door.js';
import { forgetMessageHosts } from '../serve/messages.js';
import { IDLE_QUIET_MS, IDLE_SETTLE_MS, clockAsks, fakeHost } from './agent.js';
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const real = (path) => {
    try {
        return realpathSync.native(path);
    }
    catch {
        return path;
    }
};
/** A folder that is no good, by what the feature calls it, made beside the worktree `folder` (`BAD_FOLDERS`). */
function badFolder(what, folder, project, made) {
    const beside = (suffix) => {
        const path = `${folder}-${suffix}`;
        made.push(path);
        return path;
    };
    switch (what) {
        case 'one that is not absolute':
            return 'worktrees/a';
        case 'one with ..':
            return `${folder}/../${basename(folder)}`;
        case 'the project itself':
            return project;
        case 'a folder that is nobody’s': {
            const scratch = mkdtempSync(join(tmpdir(), 'kehikot-conformance-'));
            made.push(scratch);
            return scratch;
        }
        case 'a folder of the project with no .git of its own': {
            const empty = beside('empty');
            mkdirSync(empty);
            return empty;
        }
        case 'one whose .git names a worktree that does not name it back': {
            const forged = beside('forged');
            mkdirSync(forged);
            copyFileSync(join(folder, '.git'), join(forged, '.git'));
            return forged;
        }
        case 'a file':
            return join(folder, '.git');
        case 'a link to a worktree': {
            const link = beside('link');
            symlinkSync(folder, link);
            return link;
        }
        case 'one that is not there':
            return `${folder}-gone`;
        case 'something else than a folder':
            return 5;
        case 'an empty one':
            return '';
        default:
            throw new Error(`"${what}" is not a folder the conformance knows (BAD_FOLDERS)`);
    }
}
export class AgentBench {
    options;
    host;
    checks = [];
    undo = [];
    tools = null;
    answer = null;
    knocked = undefined;
    adopted = null;
    key = null;
    token = null;
    started = null;
    session = null;
    report = undefined;
    worktree = null;
    conversation = null;
    runsBefore = 0;
    resumed = null;
    clockAsks = null;
    /** Which runs of the stand-in program a scenario reads: where they ran (`tasks.folder`) or whether they only read (`tasks.prepare`). */
    measure = 'folder';
    constructor(options, host) {
        this.options = options;
        this.host = host;
    }
    /** A stand-in host for one scenario; `KEHIKOT_HOST`, `KEHIKOT_ORIGINS` and `KEHIKOT_ORIGIN` name it until `close`. */
    static async open(options) {
        const host = await fakeHost(options.door);
        const bench = new AgentBench(options, host);
        const had = { KEHIKOT_ORIGINS: process.env.KEHIKOT_ORIGINS, KEHIKOT_ORIGIN: process.env.KEHIKOT_ORIGIN, [HOST_ENV]: process.env[HOST_ENV] };
        for (const name of Object.keys(had))
            process.env[name] = host.origin;
        forgetMessageHosts();
        bench.undo.push(async () => {
            for (const [name, value] of Object.entries(had)) {
                if (value === undefined)
                    delete process.env[name];
                else
                    process.env[name] = value;
            }
            forgetMessageHosts();
            await host.close();
        });
        return bench;
    }
    /** Put back everything the scenario made, the newest first. */
    async close() {
        let failed = null;
        for (const one of this.undo.splice(0).reverse()) {
            try {
                await one();
            }
            catch (error) {
                failed ??= error;
            }
        }
        if (failed)
            throw failed;
    }
    get manifest() {
        return this.options.manifest;
    }
    get delivery() {
        return serviceDescriptor(AGENT_DELIVERY, this.manifest.services?.[AGENT_DELIVERY]);
    }
    get tasksService() {
        return serviceDescriptor(AGENT_TASKS, this.manifest.services?.[AGENT_TASKS]);
    }
    get messages() {
        return (this.manifest.declares?.uses ?? []).includes('agents:message');
    }
    async rpc(token, method, params = {}) {
        const query = new URLSearchParams(token ? { 'kehikot-place': token } : {});
        const said = await this.options.door('POST', '/mcp', query, { jsonrpc: '2.0', id: 1, method, params });
        return said?.body?.result;
    }
    /** `tools/list`, as a caller with `token` on the door's URL (or none). */
    async list(token) {
        const result = (await this.rpc(token, 'tools/list'));
        this.tools = Array.isArray(result?.tools) ? result.tools : [];
        return this.tools;
    }
    /** `tools/call`; what it answered is `answer`. */
    async call(token, name, args) {
        const result = (await this.rpc(token, 'tools/call', { name, arguments: args }));
        this.answer = { text: result?.content?.map((one) => one.text ?? '').join('\n') ?? '', isError: result?.isError === true };
        return this.answer;
    }
    async knock() {
        const delivery = this.delivery;
        this.knocked = delivery ? await this.options.door('POST', delivery.deliver, new URLSearchParams(), { project: this.options.project }).catch(() => null) : null;
    }
    /** A person places a conversation the module did not launch: what it was told, and the key in it. */
    async adopt() {
        this.adopted = await this.options.adopt(this.host);
        this.key = placeTokenIn(this.adopted.said);
    }
    /** A conversation placed, with a key: a Given for what a placed conversation does. */
    async placed() {
        await this.adopt();
        if (!this.key)
            throw new Error(`the adopt answer gave no “Kehikot key for this conversation: …” line: ${JSON.stringify(this.adopted?.said.slice(0, 200))}`);
    }
    async launch() {
        if (!this.options.launched)
            throw new Error('the test gives no conversation the module launched (`launched`)');
        this.token = (await this.options.launched(this.host)).token;
    }
    get tasks() {
        if (!this.options.tasks)
            throw new Error(`${this.manifest.id} provides agent.tasks and the test gives no \`tasks\` ({ start, program })`);
        return this.options.tasks;
    }
    /** The stand-in for the module's program, behaving as said, until the scenario ends. */
    async program(behaviour) {
        this.undo.push(await this.tasks.program(behaviour));
    }
    vouched() {
        return { 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: this.host.mintPass() };
    }
    /** A start, as a request from the host reaches the module, with what it took to answer. */
    async start(more = {}, vouched = true) {
        const headers = vouched ? this.vouched() : { 'content-type': 'application/json', [SERVICE_CALLER_HEADER]: HOST_CALLER, [SERVICE_PASS_HEADER]: randomBytes(24).toString('base64url') };
        const body = { project: this.options.project, brief: 'conformance: a task for Kehikot', place: null, title: 'Conformance task', ...more };
        this.runsBefore = (await this.runs()).length;
        const began = Date.now();
        const got = await this.tasks.start(body, headers).catch((error) => ({ status: 0, body: String(error) }));
        this.started = { ...got, took: Date.now() - began };
        const read = agentTaskStartResult.safeParse(got.body);
        this.session = read.success && read.data.outcome === 'started' ? read.data.session : null;
    }
    /** The `tasks.report` about the session the last start named, once it reached the host. */
    async reported() {
        if (!this.session)
            return undefined;
        const until = Date.now() + (this.options.reportWithinMs ?? 15_000);
        for (;;) {
            this.report = this.host.asked.find((one) => one.module === this.manifest.id && one.method === 'tasks.report' && one.params.session === this.session)?.params;
            if (this.report || Date.now() >= until)
                return this.report;
            await pause(100);
        }
    }
    /** A conversation a task started: its id from the report, or a Given that cannot hold. */
    async startedConversation(more = {}) {
        await this.start(more);
        const report = tasksReportParams.safeParse(await this.reported());
        if (!report.success || !report.data.conversation)
            throw new Error(`no tasks.report started with a conversation came for the start: ${JSON.stringify(this.started?.body).slice(0, 200)}`);
        this.conversation = report.data.conversation;
    }
    /** Every run of the stand-in program so far: by the folder test, or by the reading test. */
    async runs() {
        const tasks = this.options.tasks;
        if (tasks?.prepare && (this.measure === 'reading' || !tasks.folder))
            return [...(await tasks.prepare.held())];
        if (tasks?.folder)
            return (await tasks.folder.ran()).map((one) => ({ ...one, cwd: real(one.cwd) }));
        return [];
    }
    /** The run after the first `count`, once there is one, or undefined after a while. */
    async next(count) {
        const until = Date.now() + (this.options.reportWithinMs ?? 15_000);
        while ((await this.runs()).length <= count && Date.now() < until)
            await pause(50);
        return (await this.runs()).at(count);
    }
    /** Whether a run came since the last start, after a moment for one to come. */
    async ranSince() {
        await pause(400);
        return (await this.runs()).slice(this.runsBefore);
    }
    async addWorktree(where) {
        if (!this.tasks.folder)
            throw new Error(`the test gives no \`tasks.folder\` ({ worktree, ran, resume })`);
        const made = await this.tasks.folder.worktree(where);
        this.worktree = { ...made, folder: real(made.folder), where };
        this.undo.push(() => made.remove());
    }
    /** A start in a folder that is no good, by what the feature calls it. */
    async startInBadFolder(what) {
        if (!this.worktree)
            throw new Error('no worktree: a Given makes one first');
        const made = [];
        this.undo.push(() => made.forEach((one) => rmSync(one, { recursive: true, force: true })));
        await this.start({ folder: badFolder(what, this.worktree.folder, this.options.project, made) });
    }
    async removeWorktree() {
        await this.worktree?.remove();
    }
    emptyWorktree() {
        if (this.worktree)
            mkdirSync(this.worktree.folder, { recursive: true });
        this.undo.push(() => this.worktree && rmSync(this.worktree.folder, { recursive: true, force: true }));
    }
    /** The person opens the conversation again: the module runs its program for it, or says why not. */
    async resume() {
        if (!this.conversation)
            throw new Error('no conversation a task started: a Given starts one first');
        const by = this.measure === 'reading' ? this.options.tasks?.prepare : this.options.tasks?.folder;
        if (!by)
            throw new Error('the test gives no way to resume a conversation (`tasks.folder` or `tasks.prepare`)');
        this.runsBefore = (await this.runs()).length;
        this.resumed = await by.resume(this.conversation).catch((error) => ({ ok: false, why: String(error) }));
    }
    /** Whether `run` saw git bounded at the worktree's parent. */
    bounded(run) {
        if (!this.worktree || typeof run !== 'object')
            return false;
        return (run.ceiling ?? '').split(delimiter).map(real).includes(dirname(this.worktree.folder));
    }
    /** Bring the module to its normal running state with one idle session (`idle`), until the scenario ends. */
    async idle() {
        if (!this.options.idle)
            throw new Error('the test gives no `idle`: it cannot bring the module to its normal running state');
        this.undo.push(await this.options.idle(this.host));
    }
    /**
     * Watch the host once the module's first looks have passed: quiet for longer than the delivery loop's five seconds
     * (`IDLE_QUIET_MS`, at most `IDLE_SETTLE_MS`), then `windowMs` more, counting the asks about a session it had
     * already asked about (`clockAsks`).
     */
    async watchIdle(windowMs) {
        const reads = () => this.host.asked.filter((one) => one.module === this.manifest.id && one.method === 'messages.read').length;
        let last = reads();
        let quietSince = Date.now();
        const steadyBy = Date.now() + IDLE_SETTLE_MS;
        while (Date.now() < steadyBy) {
            await pause(250);
            const now = reads();
            if (now !== last) {
                last = now;
                quietSince = Date.now();
            }
            else if (Date.now() - quietSince >= IDLE_QUIET_MS)
                break;
        }
        const first = this.host.asked.length;
        await pause(windowMs);
        this.clockAsks = clockAsks(this.host.asked, first, this.manifest.id);
    }
    async send(token, key) {
        await this.call(token, 'send_message', { body: 'conformance', ...(key === undefined ? {} : { [PLACE_TOKEN_ARG]: key }) });
    }
    messageToolsListed() {
        const names = new Set((this.tools ?? []).map((tool) => tool.name));
        return MESSAGE_TOOL_NAMES.every((name) => names.has(name));
    }
}
