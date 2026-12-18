/** A module asks the host about a person's pass with its launch key (`vouch.feature`). */
import { PRESS_PASS_PATH } from '../../src/press-pass.ts'
import { hostVouches } from '../../src/serve/settings.ts'
import { vouchPressPass } from '../../src/serve/press-pass.ts'
import { HOST_ENV } from '../../src/serve/host-door.ts'
import { LAUNCH_SECRET_ENV, bearerOf, mintLaunchSecret } from '../../src/serve/secret.ts'
import { SETTINGS_PASS_PATH } from '../../src/settings.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { World } from '../world.ts'

/** A pass of the shape both kinds take. */
const PASS = 'p'.repeat(32)

function host(world: World): NonNullable<World['vouch']> {
  if (!world.vouch) throw new Error('no host was started in this scenario')
  return world.vouch
}

export const vouchSteps = defineSteps<World>((define) => {
  define('a host that answers only a program carrying its launch key', (world) => {
    const secret = mintLaunchSecret()
    /* As the host holds a read under /host/ to the launch (Jalez/kehikko#1125, once its exemption is gone). */
    const server = Bun.serve({
      port: 0,
      hostname: '127.0.0.1',
      fetch(request) {
        if (bearerOf(request.headers) !== secret) return Response.json({ ok: false, reason: 'failed' }, { status: 401 })
        const path = new URL(request.url).pathname
        if (path === SETTINGS_PASS_PATH) return Response.json({ ok: true, person: true })
        if (path === PRESS_PASS_PATH) return Response.json({ person: true })
        return new Response('no such route', { status: 404 })
      },
    })
    world.restore.push(() => void server.stop(true))
    world.vouch = { origin: `http://127.0.0.1:${server.port}`, secret, env: {}, vouched: null }
  })
  define('a module server the host started, with its launch key', (world) => {
    const at = host(world)
    at.env = { [HOST_ENV]: at.origin, [LAUNCH_SECRET_ENV]: at.secret }
  })
  define('a module server started by hand, without a launch key', (world) => {
    const at = host(world)
    at.env = { [HOST_ENV]: at.origin }
  })
  define("the module asks the host to vouch for a person's {word} pass", async (world, kind) => {
    const at = host(world)
    if (kind === 'settings') at.vouched = await hostVouches(PASS, { module: 'kehikot.sample', key: 'colour' }, { env: at.env })
    else if (kind === 'press') at.vouched = (await vouchPressPass(PASS, { env: at.env }))?.person === true
    else throw new Error(`no pass of the kind ${kind}`)
  })
  define('the host vouches for the person', (world) => {
    if (host(world).vouched !== true) throw new Error('the host did not vouch for the person: the module asked without the launch key it was started with')
  })
  define('the host does not vouch for the person', (world) => {
    if (host(world).vouched !== false) throw new Error(`the host vouched (${String(host(world).vouched)}) for a module that carried no key`)
  })
})
