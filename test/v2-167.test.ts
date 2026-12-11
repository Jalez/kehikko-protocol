import { describe, expect, test } from 'bun:test'

import { DOOR_PROJECT_SAYS } from '../src/door.js'
import { forgetHostProjects, resolveDoorProject } from '../src/serve/index.js'

/*
 * 2.167.0: a door says when no Kehikot host answered whether a folder is a project, instead of "not a project open in
 * Kehikot" — which an agent read as the project being gone, mid-session, for one the host holds (Jalez/kehikko#769).
 */

const env = { KEHIKOT_HOST: 'http://127.0.0.1:4170' }
const down = (async () => {
  throw new Error('ECONNREFUSED')
}) as unknown as typeof fetch
const no = (async () => Response.json({ ok: true, project: false })) as unknown as typeof fetch
const busy = (async () => new Response('busy', { status: 503 })) as unknown as typeof fetch

describe('a door whose host did not answer', () => {
  test('a folder: no-host, in words that say nothing was done and to try again — never "not a project"', async () => {
    forgetHostProjects()
    for (const fetch of [down, busy]) {
      const said = await resolveDoorProject({ project: '/Users/me/work/app' }, { env, fetch })
      expect(said).toEqual({ ok: false, reason: 'no-host', why: DOOR_PROJECT_SAYS.noHost('/Users/me/work/app') })
      expect(said.ok ? '' : said.why).not.toContain('is not a project')
      expect(said.ok ? '' : said.why).toContain('Try again')
    }
  })

  test('a name: the same', async () => {
    expect(await resolveDoorProject({ project: 'app' }, { env, fetch: down })).toEqual({ ok: false, reason: 'no-host', why: DOOR_PROJECT_SAYS.noHost('app') })
  })

  test('a host that answers "no" still says not a project', async () => {
    forgetHostProjects()
    expect(await resolveDoorProject({ project: '/Users/me/elsewhere' }, { env, fetch: no })).toEqual({ ok: false, reason: 'not-project', why: DOOR_PROJECT_SAYS.notProject('/Users/me/elsewhere') })
  })
})
