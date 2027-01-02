import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { bundleRunScript } from '../../src/bundle/build.ts'
import { smokeBundle } from '../../src/bundle/smoke.ts'
import { WELL_KNOWN } from '../../src/constants.ts'
import { LAUNCH_SECRET_ENV } from '../../src/serve/secret.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

export const smokeSteps = defineSteps<World>((define) => {
  define('a scratch bundle starts with only the smoke host and scratch state', async (world) => {
    let calls = 0
    const callerHost = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch() {
        calls++
        return new Response(null, { status: 401 })
      },
    })
    world.restore.push(() => void callerHost.stop(true))

    const dir = mkdtempSync(join(tmpdir(), 'kehikot-smoke-fixture-'))
    world.scratch.push(dir)
    const callerEnv = {
      KEHIKOT_HOST: callerHost.url.origin,
      KEHIKOT_ORIGIN: callerHost.url.origin,
      KEHIKOT_ORIGINS: callerHost.url.origin,
      [LAUNCH_SECRET_ENV]: 'fixture-launch-secret',
      KEHIKOT_START_TOKEN: 'fixture-start-token',
      KEHIKOT_MODULES_DIR: join(dir, 'caller-modules'),
      XDG_STATE_HOME: join(dir, 'caller-state'),
    }
    for (const [key, value] of Object.entries(callerEnv)) {
      const previous = process.env[key]
      world.restore.push(() => {
        if (previous === undefined) delete process.env[key]
        else process.env[key] = previous
      })
      process.env[key] = value
    }

    const manifest = { id: 'kehikot.smoke-fixture', version: '1.0.0' }
    const info = { ...manifest, entry: 'serve.ts', commit: 'abcdef0' }
    const file = { sha256: '0'.repeat(64), size: 0 }
    writeFileSync(join(dir, 'bundle.json'), JSON.stringify({
      ...info, format: 'kehikot.bundle', formatVersion: 1, protocol: null, builtAt: new Date().toISOString(),
      bun: null, platforms: null, native: [], files: { 'serve.ts': file, 'run.sh': { ...file, executable: true } },
    }))
    writeFileSync(join(dir, '.env'), `\n${LAUNCH_SECRET_ENV}=fixture-dotenv-secret\n`)
    writeFileSync(join(dir, 'run.sh'), bundleRunScript(info), { mode: 0o755 })
    writeFileSync(join(dir, 'serve.ts'), `
      import { dirname, join } from 'node:path'
      import { strict as assert } from 'node:assert'
      const env = process.env
      assert.match(env.KEHIKOT_HOST ?? '', /^http:\\/\\/127\\.0\\.0\\.1:\\d+$/, 'smoke must explicitly set its host')
      assert.notEqual(env.KEHIKOT_HOST, ${JSON.stringify(callerHost.url.origin)})
      assert.notEqual(env.KEHIKOT_HOST, 'http://127.0.0.1:' + env.PORT)
      assert.equal(env.KEHIKOT_ORIGIN, env.KEHIKOT_HOST)
      assert.equal(env.KEHIKOT_ORIGINS, env.KEHIKOT_HOST)
      assert.equal(env.${LAUNCH_SECRET_ENV}, undefined)
      assert.equal(env.KEHIKOT_START_TOKEN, undefined)
      assert.equal(env.KEHIKOT_MODULES_DIR, join(dirname(env.HOME), 'modules'))
      assert.notEqual(env.XDG_STATE_HOME, ${JSON.stringify(callerEnv.XDG_STATE_HOME)})
      assert.equal(env.XDG_STATE_HOME, join(env.HOME, '.local', 'state'))
      Bun.serve({
        hostname: '127.0.0.1',
        port: Number(env.PORT),
        fetch(request) {
          if (new URL(request.url).pathname === ${JSON.stringify(WELL_KNOWN)}) {
            return Response.json(${JSON.stringify(manifest)})
          }
          return new Response(null, { status: 404 })
        },
      })
    `)

    const result = await smokeBundle({ dir, withinMs: 5000, log: () => {} })
    if (!result.ok) throw new Error([result.why, result.output].filter(Boolean).join('\n'))
    if (calls !== 0) throw new Error(`The scratch bundle called the parent host ${calls} times.`)
  })
})
