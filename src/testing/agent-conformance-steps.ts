import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { AGENT_TASKS, serviceDescriptor, tasksTake } from '../services.js'
import { TELL_FINISHED_TOOL } from '../turns.js'
import { agentConformance, type AgentConformance, type AgentConformanceOptions } from './agent.js'
import { defineSteps, type GherkinWorld, type StepDefinition } from './gherkin.js'

/**
 * 2.200.0. The agent-module conformance as a Gherkin feature (Root, 2026-12-18: behaviour is tested only by
 * hand-written Gherkin scenarios, end to end, and "the agent conformance becomes agent-conformance.feature").
 *
 * `testing/agent-conformance.feature` in this package is the source of what an agent module promises: one scenario
 * per promise. `agentConformanceSteps(options)` binds its sentences to the checks in `agent.ts`, which stay the
 * implementation, with the options a module passed `expectAgentConformance`. An agent module runs the file as it is,
 * from its `behaviour/features.test.ts`:
 *
 *     runFeatures({
 *       features: [agentConformanceFeature()],
 *       steps: agentConformanceSteps(async () => ({ manifest: MANIFEST, door, project, adopt, launched, idle, tasks })),
 *       world: agentConformanceWorld,
 *       runner: { describe, test },
 *       timeout: 180_000,
 *     })
 *
 * The steps are the protocol's because the conformance is: the one exception to "no steps in the protocol".
 *
 * The checks run once per `agentConformanceSteps` (the first scenario that needs them waits for the whole run), and
 * each `Then` says that one named check held. A check that was never made fails its `Then` unless the scenario's
 * `Given` does not describe the module (no agent.tasks, no launched conversation in the test): then the scenario owes
 * nothing. The last scenario fails on a check the run made that no sentence here names, so a check added to
 * `agent.ts` comes with its scenario.
 */

/** The feature, where the package keeps it. */
export const AGENT_CONFORMANCE_FEATURE = fileURLToPath(new URL('../../testing/agent-conformance.feature', import.meta.url))

/** The feature as `runFeatures` takes it. */
export function agentConformanceFeature(): { file: string; text: string } {
  return { file: 'kehikot-module-protocol/testing/agent-conformance.feature', text: readFileSync(AGENT_CONFORMANCE_FEATURE, 'utf8') }
}

/** One scenario's world: whether its Given describes the module, and what its outline row said. */
export interface AgentConformanceWorld extends GherkinWorld {
  applies: boolean
  where: string | null
  start: string | null
  said: string | null
}

/** A world for one scenario of the feature. */
export async function agentConformanceWorld(): Promise<AgentConformanceWorld> {
  return { applies: true, where: null, start: null, said: null, end: async () => {} }
}

/** The options, or what makes them when the first scenario needs them (a project, the module's runs). */
export type AgentConformanceGiven = AgentConformanceOptions | (() => AgentConformanceOptions | Promise<AgentConformanceOptions>)

type W = AgentConformanceWorld
type Define = (pattern: string, run: StepDefinition<W>['run']) => void

/** The one run of the checks behind every scenario, and the names the feature's sentences say. */
interface Run {
  options(): Promise<AgentConformanceOptions>
  result(): Promise<AgentConformance>
  said: RegExp[]
}

const once = <T>(make: () => Promise<T>): (() => Promise<T>) => {
  let made: Promise<T> | null = null
  return () => (made ??= make())
}

/** A check's name with `{where}`, `{start}`, `{said}` from the world. */
const named = (template: string, world: W): string =>
  template.replace(/\{(where|start|said)\}/g, (whole, key: 'where' | 'start' | 'said') => world[key] ?? whole)

const pattern = (template: string): RegExp =>
  new RegExp(`^${template.split(/\{(?:where|start|said)\}/).map((piece) => piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`)

/**
 * That the named check was made and held. With `failsOnly`, a check made only when it fails (a report that never
 * came): it holds when it was not made.
 */
async function held(run: Run, world: W, template: string, failsOnly = false): Promise<void> {
  if (!world.applies) return
  const what = named(template, world)
  const { checks, failures } = await run.result()
  const made = checks.filter((one) => one.what === what)
  const failed = made.find((one) => !one.ok)
  if (failed) throw new Error(`${what}: ${failed.why}`)
  if (!made.length && !failsOnly) {
    const behind = failures.length ? `\nWhat failed:\n- ${failures.join('\n- ')}` : ''
    throw new Error(`${what}: the conformance did not check this. An earlier promise failed, or the test gave it nothing to check it with.${behind}`)
  }
}

/** A `Then`: its sentence says the check `template` names. */
function then(define: Define, run: Run, sentence: string, template: string, failsOnly = false): void {
  run.said.push(pattern(template))
  define(sentence, (world) => held(run, world, template, failsOnly))
}

/** Sentences that set the scene. The checks do what they say; the sentence is there for the person reading. */
function scene(define: Define, sentences: readonly string[]): void {
  for (const sentence of sentences) define(sentence, () => {})
}

/** Whether a Given describes the module. */
function given(define: Define, run: Run, sentence: string, holds: (options: AgentConformanceOptions) => boolean | Promise<boolean>): void {
  define(sentence, async (world) => {
    if (world.applies) world.applies = await holds(await run.options())
  })
}

const tasksOf = (options: AgentConformanceOptions) => serviceDescriptor(AGENT_TASKS, options.manifest.services?.[AGENT_TASKS])

async function listsTellFinished(options: AgentConformanceOptions): Promise<boolean> {
  const said = await options.door('POST', '/mcp', new URLSearchParams(), { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} })
  const tools = (said?.body as { result?: { tools?: { name?: unknown }[] } } | undefined)?.result?.tools
  return Array.isArray(tools) && tools.some((tool) => tool.name === TELL_FINISHED_TOOL)
}

function messagingSteps(define: Define, run: Run): void {
  given(define, run, 'the module messages other conversations', (options) => (options.manifest.declares?.uses ?? []).includes('agents:message'))
  given(define, run, 'its door lists tell_finished', async (options) => {
    await run.result()
    return listsTellFinished(options)
  })
  given(define, run, 'the test gives a conversation the module launched', (options) => Boolean(options.launched))
  scene(define, [
    'the host knocks on its delivery route with a project',
    'a conversation with no key asks the door for its tools',
    'a conversation with no key sends a message',
    'a person places a conversation the module did not launch',
    'a conversation sends a message with a key nobody issued',
    'a conversation sends a message with its own id as its key',
    'that conversation asks the door for its tools',
  ])
  then(define, run, 'its manifest provides agent.delivery', 'provides agent.delivery')
  then(define, run, 'it answers the knock with a delivery result', 'answers a delivery knock')
  then(define, run, 'every tool the module has is listed, and none only for a conversation it launched', 'lists every tool to a caller with no place token')
  then(define, run, 'send_message and read_messages each take a place key', 'message tools take placeToken')
  then(define, run, 'it is refused, saying it is not placed and what to do', 'refuses an unknown conversation in words')
  then(define, run, 'the conversation is told its key in words', 'gives an adopted conversation its key in words')
  then(define, run, 'that key is issued to the host for this module', 'issues the adopted key to the host')
  then(define, run, 'it can send a message with its key', 'an adopted conversation can send')
  then(define, run, 'it can read its messages with its key', 'an adopted conversation can read')
  then(define, run, 'tell_finished takes a place key', 'tell_finished takes placeToken')
  then(define, run, 'the conversation can tell how its turn ended with its key', 'an adopted conversation can tell_finished')
  then(define, run, 'the made-up key is refused', 'refuses a made-up key')
  then(define, run, 'the id is refused as a key', 'refuses a conversation id given as a key')
  then(define, run, 'the message tools are listed to it', 'lists the message tools to a launched conversation')
  then(define, run, 'it can send a message with the token on its door', 'a launched conversation can send')
}

function tasksSteps(define: Define, run: Run): void {
  given(define, run, 'the module provides agent.tasks', (options) => tasksOf(options) !== null)
  given(define, run, 'the module takes a start that names a step', (options) => tasksOf(options) !== null && options.tasks?.step === true)
  scene(define, ['its program takes 20 seconds to boot', 'its program fails as it starts', 'its program boots', 'the host starts a task', 'a caller the host did not vouch for starts a task'])
  define('the host starts {string}', (world, start) => {
    world.start = String(start)
  })
  then(define, run, 'the test gives a way to start a task and a stand-in for its program', 'is given a way to start a task')
  then(define, run, 'the start is refused as forbidden', 'start refuses a caller the host did not vouch for')
  then(define, run, 'the start answers within a second', 'start answers within a second while its program boots')
  then(define, run, 'it accepts the task, naming a session that is still pending', 'start accepts the task (started, a session, pending)')
  then(define, run, 'the host is told the task failed, and why', 'a task whose program fails is reported failed, with why')
  then(define, run, 'the host is told the task started, and its conversation', 'a task whose program starts is reported started, with its conversation')
  then(define, run, 'it takes it', 'takes {start}')
  then(define, run, 'the host is told no other step than the start said', 'reports no other step, after {start}')
}

function folderSteps(define: Define, run: Run): void {
  given(define, run, 'the module runs a task in the folder it is sent', (options) => {
    const tasks = tasksOf(options)
    return tasks !== null && Boolean(options.tasks) && (tasksTake(tasks, 'folder') || Boolean(options.tasks?.folder))
  })
  define('a worktree {string} the project', (world, where) => {
    if (where !== 'inside' && where !== 'beside') throw new Error(`a worktree is "inside" or "beside" the project, not ${JSON.stringify(where)}`)
    world.where = where
  })
  define('the host starts a task in {string}', (world, folder) => {
    world.said = String(folder)
  })
  scene(define, [
    'the host starts a task in that worktree',
    'a conversation a task started in that worktree, asleep',
    'the person opens it',
    'the worktree is removed and the person opens it again',
    'the folder is made again, empty, and the person opens it again',
  ])
  then(define, run, 'its agent.tasks says it takes a folder, and the test gives a worktree for it', 'says it takes a folder, and is held to it')
  then(define, run, 'it takes the start', 'takes a start in a worktree {where} the project')
  then(define, run, 'its program runs in that folder', 'runs the program in the folder it is sent, {where} the project')
  then(define, run, 'git there cannot reach the checkout above it', 'keeps git in that folder, {where} the project')
  then(define, run, 'the folder is never taken for a project', 'never takes the folder for a project, {where}')
  then(define, run, 'the start is declined in words', 'declines in words a start in a folder that is no good, {where}: {said}')
  then(define, run, 'its program runs nowhere', 'runs nothing for a folder that is no good, {where}')
  then(define, run, 'its program runs again in that folder, with git kept there', 'resumes the conversation in its folder, {where}')
  define('it refuses in words to resume in {string}', (world, folder) => held(run, world, `refuses in words to resume in ${String(folder)}, {where}`))
  define('its program runs nowhere for {string}', (world, folder) => held(run, world, `runs nothing in ${String(folder)}, {where}`))
  run.said.push(pattern('refuses in words to resume in {said}, {where}'), pattern('runs nothing in {said}, {where}'))
}

function prepareSteps(define: Define, run: Run): void {
  given(define, run, 'the module holds a conversation to reading', (options) => {
    const tasks = tasksOf(options)
    return tasks !== null && Boolean(options.tasks) && (tasksTake(tasks, 'prepare') || Boolean(options.tasks?.prepare) || Boolean(tasks.takes?.includes('prepare')))
  })
  define('the host starts a task with prepare {word}', (world, said) => {
    world.said = String(said)
  })
  scene(define, ['the host starts an ordinary task', 'the person opens that conversation again'])
  then(define, run, 'its agent.tasks says it takes prepare and says how it reads, and the test reads its program\'s runs', 'says it holds a conversation to reading, says how, and is held to it')
  then(define, run, 'the start is declined, and its program does not run', 'declines prepare: {said}, and runs nothing')
  then(define, run, 'its program runs not held to reading, so the measure tells the two apart', 'runs an ordinary task NOT held to reading (so the measure is real)')
  then(define, run, 'it takes the start that only reads', 'takes a start that only reads')
  then(define, run, 'its program runs held to reading', 'runs a conversation that only reads held to reading')
  then(define, run, 'the host is told its conversation', 'reports the conversation that only reads', true)
  then(define, run, 'its program runs again held to reading', 'resumes a conversation that only reads still held to reading')
}

function hostSteps(define: Define, run: Run): void {
  given(define, run, 'the test brings the module to its normal running state, with one idle session and no message', (options) => Boolean(options.idle))
  scene(define, ['the host is watched once the first looks have passed', 'the module has done all of the above'])
  then(define, run, 'the module asks it nothing more about a session it has already asked about', 'an idle module asks the host nothing on a clock')
  then(define, run, 'every question it asked the host is under a capability its manifest declares', 'asks the host only what its manifest declares')
  define('every check the conformance made was said by a scenario here', async () => {
    const { checks } = await run.result()
    const unsaid = [...new Set(checks.map((one) => one.what).filter((what) => !run.said.some((said) => said.test(what))))]
    if (unsaid.length) throw new Error(`the conformance checked what no scenario of agent-conformance.feature says:\n- ${unsaid.join('\n- ')}\nWrite its scenario, and bind its sentence in agent-conformance-steps.ts.`)
  })
}

/**
 * The step definitions of `agent-conformance.feature`, bound to the shared checks with the options a module passes
 * `expectAgentConformance` (or what makes them). The checks run once, when the first scenario needs them.
 */
export function agentConformanceSteps(given: AgentConformanceGiven): StepDefinition<AgentConformanceWorld>[] {
  const options = once(async () => (typeof given === 'function' ? given() : given))
  const run: Run = { options, result: once(async () => agentConformance(await options())), said: [] }
  return defineSteps<W>((define) => {
    define('the module, a stand-in host and a stand-in for its program', async () => {
      await run.options()
    })
    messagingSteps(define, run)
    tasksSteps(define, run)
    folderSteps(define, run)
    prepareSteps(define, run)
    hostSteps(define, run)
  })
}
