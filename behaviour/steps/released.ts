/**
 * Modules already released read a new host's greeting (`released.feature`). A module bundles the protocol it was
 * built with and is never rebuilt for a new host, so each released copy is loaded here from its tag, as its modules
 * have it, and handed what a host built with this package says.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, realpathSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { ANSWERS_METHODS, MESSAGE, METHOD_NAMES, PROTOCOL, helloSchema, splitAnswers } from '../../src/index.ts'
import { defineSteps } from '../../src/testing/gherkin.ts'
import type { Released, ReleasedClient, ReleasedFront, World } from '../world.ts'

const ROOT = join(import.meta.dir, '..', '..')
const HELLO = { type: MESSAGE.HELLO, protocol: PROTOCOL, session: 's', context: { project: 'p', projectPath: null, epic: null, theme: 'light' }, state: null }
const laterOnes = (count: number) => Array.from({ length: count }, (_, i) => `later.method${i}`)
/** Whatever else a later version, or a fault, may put in `answersMore`. */
const ODD: unknown[] = [undefined, null, 5, 'page.window', true, {}, { length: 3 }, [], [[]], [null, 5, {}, ''], ['x'.repeat(81)], Array(5000).fill('later.method'), laterOnes(40)]

/** The package as tag `v<version>` has it: its built `dist/` when it has one, else its source. Throws when the tag is not in the clone. */
async function released(version: string, world: World): Promise<Released> {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), `kehikot-released-${version}-`)))
  world.scratch.push(dir)
  const archive = execFileSync('git', ['-C', ROOT, 'archive', `v${version}`], { maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] })
  execFileSync('tar', ['-x', '-C', dir], { input: archive })
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'))
  const built = existsSync(join(dir, 'dist', 'index.js'))
  const front = (await import(join(dir, built ? 'dist/index.js' : 'src/index.ts'))) as ReleasedFront
  const client = built ? ((await import(join(dir, 'dist/client/index.js'))) as ReleasedClient) : null
  return { version, front, client }
}

/** A page's window with a host on the other side: what the page posts, and a way to deliver a message to it. */
function frame() {
  const listeners = new Set<(event: MessageEvent) => void>()
  const said: { type: string }[] = []
  const source = { parent: {}, addEventListener: (_: string, fn: (event: MessageEvent) => void) => void listeners.add(fn), removeEventListener: (_: string, fn: (event: MessageEvent) => void) => void listeners.delete(fn) }
  const from = { postMessage: (message: unknown) => void said.push(message as { type: string }) }
  const deliver = (data: unknown) => listeners.forEach((fn) => fn({ data, origin: 'null', source: from } as unknown as MessageEvent))
  return { source, said, deliver }
}

const the = (world: World): Released => {
  if (!world.released) throw new Error('no released copy is loaded')
  return world.released
}

function readBy(world: World, greeting: Record<string, unknown>): void {
  const { front } = the(world)
  world.read = (['helloSchema', 'hostMessageSchema'] as const).map((schema) => {
    const read = front[schema].safeParse(greeting)
    return { schema, success: read.success, answers: read.data?.answers, kept: Object.keys(read.data ?? {}) }
  })
}

function expectEqual(what: string, got: unknown, want: unknown): void {
  if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: ${JSON.stringify(got)?.slice(0, 300)}, expected ${JSON.stringify(want)?.slice(0, 300)}`)
}

export const releasedSteps = defineSteps<World>((define) => {
  define('the package as released in {word}', async (world, version) => {
    world.released = await released(String(version), world)
    if (world.released.front.PACKAGE_VERSION !== undefined) expectEqual('its PACKAGE_VERSION', world.released.front.PACKAGE_VERSION, version)
  })
  define('a new host greets it with every method it answers and {int} newer ones', (world, count) => {
    readBy(world, { ...HELLO, ...splitAnswers([...METHOD_NAMES, ...laterOnes(Number(count))]) })
  })
  define('a host greets it with what it answers and whether it draws headers', (world) => readBy(world, { ...HELLO, answers: ['parts.set'], header: true }))
  define('it takes the greeting, with the 64 methods of 2.117.0 and nothing newer', (world) => {
    for (const one of world.read) {
      expectEqual(`${one.schema} took it`, one.success, true)
      expectEqual(`${one.schema}'s answers`, one.answers, [...ANSWERS_METHODS])
      if (one.kept.includes('answersMore')) throw new Error(`${one.schema} kept answersMore, which it does not know`)
    }
  })
  define('it takes the greeting, and keeps neither field it does not know', (world) => {
    for (const one of world.read) expectEqual(`${one.schema} took it`, one.success, true)
    const hello = world.read.find((one) => one.schema === 'helloSchema')!
    expectEqual('what it kept of the greeting', hello.kept.filter((key) => key === 'answers' || key === 'header'), [])
  })
  define('it takes the greeting whatever answersMore holds', (world) => {
    for (const answersMore of ODD) expectEqual(`answersMore ${JSON.stringify(answersMore)?.slice(0, 40)}`, the(world).front.hostMessageSchema.safeParse({ ...HELLO, answers: [...ANSWERS_METHODS], answersMore }).success, true)
  })
  define('a greeting with a 65th name in answers it refuses whole', (world) => {
    const front = the(world).front
    for (const schema of [front.helloSchema, front.hostMessageSchema]) expectEqual('a 65th name refused', schema.safeParse({ ...HELLO, answers: [...METHOD_NAMES.slice(0, 64), 'later.method'] }).success, false)
  })
  define('its page says it is ready once, knowing the 64', (world) => {
    const { client, front } = the(world)
    if (!client) throw new Error('this copy has no built client')
    const page = frame()
    let answers: readonly string[] | null | undefined = null
    client.connect('kehikot.x', { onHello: (_context, _state, host) => void (answers = host?.answers) }, { source: page.source }).listen()
    page.deliver({ ...HELLO, ...splitAnswers([...METHOD_NAMES, ...laterOnes(40)]) })
    expectEqual('ready said', page.said.filter((one) => one.type === front.MESSAGE.READY).length, 1)
    expectEqual('the methods its page knows', answers, [...ANSWERS_METHODS])
  })
  define('its methods are the 64 a host says in answers', (world) => expectEqual('its METHOD_NAMES', the(world).front.METHOD_NAMES, [...ANSWERS_METHODS]))
  define('this package reads the greeting that host sends', (world) => {
    if (!world.released) throw new Error('no released copy is loaded')
    expectEqual('a greeting as that host sends it', helloSchema.safeParse(HELLO).success && world.released.front.helloSchema.safeParse(HELLO).success, true)
  })
})
