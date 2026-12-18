import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { WELL_KNOWN } from '../constants.js'
import { manifestSchema } from '../manifest.js'
import { SERVER_PASS_PATH, serverPassResult } from '../server-ask.js'
import { SERVICE_CALLER_HEADER, SERVICE_PASS_HEADER } from '../services.js'

/**
 * 2.203.0. Other modules' servers, as the stand-in Kehikot's neighbours (`fakeKehikot().neighbours`): for a module
 * under test that is called by another module and proves who called (`vouchCaller` in `/serve`), or reads another
 * module (`readNeighbour`). Each one `serve`s on 127.0.0.1 what a module's doors answer for this — its manifest at
 * `WELL_KNOWN` and, at `SERVER_PASS_PATH`, whether it minted a pass (spent by the asking) — and is registered in a
 * registry of the scenario's own (`KEHIKOT_MODULES_DIR`, in the stand-in's `env()`). `callerHeaders(id)` is what that
 * module's server sends with a call: its id and a pass it minted. So the lookup runs as in real use, over HTTP, with
 * no stand-in `fetch`.
 */

/** A neighbour a scenario serves: its id, its name, and its manifest's other fields (`manifestSchema`). */
export interface FakeNeighbour {
  id: string
  name?: string
  manifest?: Record<string, unknown>
}

interface Served {
  server: Server
  origin: string
  passes: Set<string>
}

export class FakeNeighbours {
  /** The registry the scenario's modules are registered in; made on first use. */
  private dir: string | null = null
  private readonly served = new Map<string, Served>()

  /** The registry folder (`KEHIKOT_MODULES_DIR`), made on first use. */
  registry(): string {
    this.dir ??= mkdtempSync(join(tmpdir(), 'fake-kehikot-registry-'))
    return this.dir
  }

  /** Whether a registry was made: the stand-in's `env()` then names it. */
  get registered(): boolean {
    return this.dir !== null
  }

  /** Register a module at `origin`, as `<id>.json` (`url`, `dir`) in the scenario's registry. */
  register(id: string, origin: string): void {
    const dir = this.registry()
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, `${id}.json`), `${JSON.stringify({ url: origin, dir: '' }, null, 2)}\n`)
  }

  /** Serve a neighbour on 127.0.0.1 and register it. Its manifest is held to `manifestSchema`. Answers its origin. */
  async serve(neighbour: FakeNeighbour): Promise<string> {
    const had = this.served.get(neighbour.id)
    if (had) return had.origin
    const manifest = manifestSchema.parse({
      kind: 'kehikot.module',
      protocol: 2,
      entry: '/',
      modes: [{ id: 'epic', label: 'Epic' }],
      partless: 'A stand-in neighbour: nothing in it belongs to a part.',
      ...neighbour.manifest,
      id: neighbour.id,
      name: neighbour.name ?? neighbour.manifest?.name ?? neighbour.id,
    })
    const passes = new Set<string>()
    const server = createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://127.0.0.1')
      const json = (status: number, body: unknown) => {
        response.writeHead(status, { 'content-type': 'application/json' })
        response.end(JSON.stringify(body))
      }
      if (request.method !== 'GET') return json(404, { ok: false, error: 'not here' })
      if (url.pathname === WELL_KNOWN) return json(200, manifest)
      if (url.pathname === SERVER_PASS_PATH) return json(200, serverPassResult.parse({ ok: true, minted: passes.delete(url.searchParams.get('pass') ?? '') }))
      json(404, { ok: false, error: 'not here' })
    })
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done))
    const address = server.address()
    const origin = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`
    this.served.set(neighbour.id, { server, origin, passes })
    this.register(neighbour.id, origin)
    return origin
  }

  /** What the served neighbour `id`'s server sends with a call: its id and a fresh pass it minted (`vouchCaller` reads them). */
  callerHeaders(id: string): Record<string, string> {
    const served = this.served.get(id)
    if (!served) throw new Error(`${id} is not served as a neighbour: serve it first`)
    const pass = randomBytes(24).toString('base64url')
    served.passes.add(pass)
    return { [SERVICE_CALLER_HEADER]: id, [SERVICE_PASS_HEADER]: pass }
  }

  async close(): Promise<void> {
    const all = [...this.served.values()]
    this.served.clear()
    await Promise.all(all.map((one) => new Promise<void>((done) => one.server.close(() => done()))))
  }
}
