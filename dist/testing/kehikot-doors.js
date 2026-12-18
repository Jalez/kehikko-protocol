import { createServer } from 'node:http';
import { PLACE_PARAM } from '../door.js';
import { SERVER_ASK_PATH } from '../server-ask.js';
import { IS_PROJECT_PATH, PLACE_PATH, PROJECT_NAMED_PATH } from '../serve/host.js';
import { HOST_ENV } from '../serve/host-door.js';
import { HOST_PASS_PATH } from '../services.js';
import { FakeAnswers } from './kehikot-answers.js';
/**
 * 2.204.0, split out of `kehikot.ts`. The stand-in Kehikot (`fakeKehikot`) over HTTP on 127.0.0.1: the routes a module's
 * server reads (`/host/place`, `/host/project-named`, `/host/is-project`, `/host/server-pass`), the questions it posts
 * (`SERVER_ASK_PATH`, answered by `serverAnswer`), and the environment that points a module's server here. Node-only.
 */
const OPEN = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
export class FakeDoors extends FakeAnswers {
    server = null;
    origin = null;
    /** The routes a module's server reads, GET: a token's place, a project by name or folder, a pass this host minted. */
    hostRoute(path, query) {
        if (path === PLACE_PATH) {
            const placed = this.placed.get(query.get(PLACE_PARAM) ?? '');
            return { ok: true, place: placed?.place ?? null };
        }
        if (path === PROJECT_NAMED_PATH)
            return this.projectNamed(query.get('named') ?? '');
        if (path === IS_PROJECT_PATH)
            return this.isProject(query.get('path') ?? '');
        if (path === HOST_PASS_PATH)
            return { ok: true, minted: this.passes.delete(query.get('pass') ?? '') };
        return null;
    }
    async route(request, response) {
        const send = (status, body) => {
            response.writeHead(status, { 'content-type': 'application/json', ...OPEN });
            response.end(JSON.stringify(body));
        };
        if (request.method === 'OPTIONS') {
            response.writeHead(204, OPEN);
            return void response.end();
        }
        const url = new URL(request.url ?? '/', 'http://127.0.0.1');
        if (request.method === 'GET') {
            const said = this.hostRoute(url.pathname, url.searchParams);
            return said === null ? send(404, { ok: false, error: 'not here' }) : send(200, said);
        }
        if (url.pathname !== SERVER_ASK_PATH || request.method !== 'POST')
            return send(404, { ok: false, error: 'not here' });
        let raw = null;
        try {
            raw = JSON.parse(await textOf(request));
        }
        catch {
            return send(400, { ok: false, error: 'A question is a JSON object: module, pass, project, method, params.' });
        }
        const said = await this.serverAnswer(raw);
        if (!said)
            return void response.socket?.destroy();
        send(said.status, said.body);
    }
    /** Listen on 127.0.0.1, on any free port; answers its origin. Once: a second call answers the same. */
    async listen() {
        if (this.origin)
            return this.origin;
        const server = createServer((request, response) => void this.route(request, response).catch(() => response.socket?.destroy()));
        await new Promise((done) => server.listen(0, '127.0.0.1', done));
        const address = server.address();
        this.server = server;
        this.origin = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
        return this.origin;
    }
    /** The environment that makes a module's server ask this host and no other (`KEHIKOT_HOST`, `KEHIKOT_ORIGINS`, `KEHIKOT_ORIGIN`). */
    async env() {
        const origin = await this.listen();
        return { [HOST_ENV]: origin, KEHIKOT_ORIGINS: origin, KEHIKOT_ORIGIN: origin, ...(this.neighbours.registered ? { KEHIKOT_MODULES_DIR: this.neighbours.registry() } : {}) };
    }
    /** Put `env()` in this process's environment; answers what puts back what was there. */
    async install() {
        const env = await this.env();
        const before = Object.fromEntries(Object.keys(env).map((name) => [name, process.env[name]]));
        Object.assign(process.env, env);
        return () => {
            for (const [name, value] of Object.entries(before)) {
                if (value === undefined)
                    delete process.env[name];
                else
                    process.env[name] = value;
            }
        };
    }
    async close() {
        const server = this.server;
        this.server = null;
        this.origin = null;
        await this.neighbours.close();
        if (server)
            await new Promise((done) => server.close(() => done()));
    }
}
function textOf(request) {
    return new Promise((done, fail) => {
        let text = '';
        request.setEncoding('utf8');
        request.on('data', (chunk) => (text += chunk));
        request.on('end', () => done(text));
        request.on('error', fail);
    });
}
