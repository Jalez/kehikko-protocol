import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WELL_KNOWN } from '../constants.js';
import { manifestSchema } from '../manifest.js';
import { SERVER_PASS_PATH, serverPassResult } from '../server-ask.js';
import { SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER } from '../services.js';
export class FakeNeighbours {
    /** The registry the scenario's modules are registered in; made on first use. */
    dir = null;
    served = new Map();
    /** The registry folder (`KEHIKOT_MODULES_DIR`), made on first use. */
    registry() {
        this.dir ??= mkdtempSync(join(tmpdir(), 'fake-kehikot-registry-'));
        return this.dir;
    }
    /** Whether a registry was made: the stand-in's `env()` then names it. */
    get registered() {
        return this.dir !== null;
    }
    /** Register a module at `origin`, as `<id>.json` (`url`, `dir`) in the scenario's registry. */
    register(id, origin) {
        const dir = this.registry();
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, `${id}.json`), `${JSON.stringify({ url: origin, dir: '' }, null, 2)}\n`);
    }
    /** Serve a neighbour on 127.0.0.1 and register it. Its manifest is held to `manifestSchema`. Answers its origin. */
    async serve(neighbour) {
        const had = this.served.get(neighbour.id);
        if (had)
            return had.origin;
        const manifest = manifestSchema.parse({
            kind: 'kehikot.module',
            protocol: 2,
            entry: '/',
            modes: [{ id: 'epic', label: 'Epic' }],
            partless: 'A stand-in neighbour: nothing in it belongs to a part.',
            ...neighbour.manifest,
            id: neighbour.id,
            name: neighbour.name ?? neighbour.manifest?.name ?? neighbour.id,
        });
        const passes = new Set();
        const server = createServer((request, response) => {
            const url = new URL(request.url ?? '/', 'http://127.0.0.1');
            const json = (status, body) => {
                response.writeHead(status, { 'content-type': 'application/json' });
                response.end(JSON.stringify(body));
            };
            if (request.method !== 'GET')
                return json(404, { ok: false, error: 'not here' });
            if (url.pathname === WELL_KNOWN)
                return json(200, manifest);
            if (url.pathname === SERVER_PASS_PATH)
                return json(200, serverPassResult.parse({ ok: true, minted: passes.delete(url.searchParams.get('pass') ?? '') }));
            json(404, { ok: false, error: 'not here' });
        });
        await new Promise((done) => server.listen(0, '127.0.0.1', done));
        const address = server.address();
        const origin = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
        this.served.set(neighbour.id, { server, origin, passes });
        this.register(neighbour.id, origin);
        return origin;
    }
    /** What the served neighbour `id`'s server sends with a call: its id and a fresh pass it minted (`vouchCaller` reads them). */
    callerHeaders(id) {
        const served = this.served.get(id);
        if (!served)
            throw new Error(`${id} is not served as a neighbour: serve it first`);
        const pass = randomBytes(24).toString('base64url');
        served.passes.add(pass);
        return { [SERVICE_CALLER_HEADER]: id, [SERVICE_PASS_HEADER]: pass };
    }
    async close() {
        const all = [...this.served.values()];
        this.served.clear();
        await Promise.all(all.map((one) => new Promise((done) => one.server.close(() => done()))));
    }
}
