/* `run` as a supervisor would start it in a Worker, or as a process (2.177.0). Told by its env:
   FIXTURE_DIR (checkout), FIXTURE_PREFER, FIXTURE_SPAN, FIXTURE_MARKER (what onStop writes). It says
   how many SIGINT/SIGTERM/exit listeners `run` added: posted in a Worker, printed as a process. */
import { writeFileSync } from 'node:fs'
import { isMainThread, parentPort } from 'node:worker_threads'

import { MANIFEST_KIND, manifestSchema } from '../../../src/index.js'
import { run } from '../../../src/ready/run.js'

const env = process.env
const ID = 'kehikot.workerexample'
const manifest = manifestSchema.parse({
  kind: MANIFEST_KIND,
  protocol: 2,
  id: ID,
  name: 'Worker example',
  entry: '/app',
  modes: [{ id: 'one', label: 'One' }],
  partless: 'It shows a page.',
})
const count = () => ({ SIGINT: process.listenerCount('SIGINT'), SIGTERM: process.listenerCount('SIGTERM'), exit: process.listenerCount('exit') })
const before = count()
let calls = 0
await run({
  id: ID,
  prefer: Number(env.FIXTURE_PREFER),
  span: Number(env.FIXTURE_SPAN ?? 20),
  timeoutMs: 300,
  dir: env.FIXTURE_DIR!,
  manifest,
  answer: (method, path) => (path === '/healthz' && method === 'GET' ? { status: 200, body: { ok: true } } : null),
  onStop: async () => {
    calls += 1
    await new Promise((resolve) => setTimeout(resolve, 150))
    writeFileSync(env.FIXTURE_MARKER!, `flushed, called ${calls} time(s)`)
  },
})
const after = count()
const added = { SIGINT: after.SIGINT - before.SIGINT, SIGTERM: after.SIGTERM - before.SIGTERM, exit: after.exit - before.exit }
if (isMainThread) console.log(`ADDED ${JSON.stringify(added)}`)
else parentPort!.postMessage({ type: 'fixture.added', added })
