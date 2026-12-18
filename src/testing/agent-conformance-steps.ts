import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { PLACE_TOKEN_ARG } from '../agent-messages.js'
import { freshPlaceToken } from '../serve/adopt.js'
import { tasksTake } from '../services.js'
import { TELL_FINISHED_TOOL } from '../turns.js'
import { IDLE_WINDOW_MS, expectAgentStopConformance, expectAgentViewConformance, type AgentConformance, type AgentConformanceOptions } from './agent.js'
import { AgentBench } from './agent-bench.js'
import { AGENT_CHECKS, CHECK, GONE, LAYOUTS, STEP_STARTS, judgeAsking, judgeMessaging, judgeRuns, judgeTasks, type Verdict } from './agent-checks.js'
import { defineSteps, matching, parseFeature, runFeatures, type GherkinWorld, type StepDefinition } from './gherkin.js'

/**
 * 2.200.0, 2.201.0. The agent-module conformance as a Gherkin feature (Root, 2026-12-18: behaviour is tested only by
 * hand-written Gherkin scenarios, end to end, and "the agent conformance becomes agent-conformance.feature").
 *
 * `testing/agent-conformance.feature` in this package is what an agent module promises, one scenario per promise.
 * These steps drive it (2.201.0): every scenario stands up a stand-in host of its own (`AgentBench`), its Given and
 * When steps set up and act on the real module through the options it gives, and each Then judges one check of
 * `agent-checks.ts`, named there and nowhere else. The last scenario compares the checks there are (`AGENT_CHECKS`)
 * with the names the feature's Then steps give, both ways: a check with no scenario fails, and so does a row whose
 * check is gone. An agent module runs the file as it is, from its `behaviour/features.test.ts`:
 *
 *     runFeatures({
 *       features: [agentConformanceFeature()],
 *       steps: agentConformanceSteps(async () => ({ manifest: MANIFEST, door, project, adopt, launched, idle, tasks })),
 *       world: agentConformanceWorld,
 *       runner: { describe, test },
 *       timeout: 120_000,
 *     })
 *
 * The steps are the protocol's because the conformance is: the one exception to "no steps in the protocol".
 */

/** The feature, where the package keeps it. */
export const AGENT_CONFORMANCE_FEATURE = fileURLToPath(new URL('../../testing/agent-conformance.feature', import.meta.url))

/** The feature as `runFeatures` takes it. */
export function agentConformanceFeature(): { file: string; text: string } {
  return { file: 'kehikot-module-protocol/testing/agent-conformance.feature', text: readFileSync(AGENT_CONFORMANCE_FEATURE, 'utf8') }
}

/** What a scenario's outline row said, as its steps carry it to the Then that names a check. */
export interface ConformanceEnv {
  where?: string
  folder?: string
  start?: string
  gone?: string
  prepare?: string
}

/** One scenario's world: its bench, whether its Given describes the module, and what its row said. */
export interface AgentConformanceWorld extends GherkinWorld {
  applies: boolean
  env: ConformanceEnv
  bench: AgentBench | null
}

/** A world for one scenario of the feature: the Background stands up its bench. */
export async function agentConformanceWorld(): Promise<AgentConformanceWorld> {
  const world: AgentConformanceWorld = {
    applies: true,
    env: {},
    bench: null,
    end: async () => {
      await world.bench?.close()
    },
  }
  return world
}

/** The options, or what makes them when the first scenario needs them (a project, the module's runs). */
export type AgentConformanceGiven = AgentConformanceOptions | (() => AgentConformanceOptions | Promise<AgentConformanceOptions>)

type W = AgentConformanceWorld
type Args = (string | number)[]
/** A step: what it does, what it says of the row (`sets`), and for a Then, the check it names. */
type ConformanceStep = StepDefinition<W> & { sets?: (args: Args) => ConformanceEnv; names?: (env: ConformanceEnv) => string }

interface Book {
  all: ConformanceStep[]
  options(): Promise<AgentConformanceOptions>
}

const benchOf = (world: W): AgentBench => {
  if (!world.bench) throw new Error('no stand-in host: the Background stands one up')
  return world.bench
}

const need = <K extends keyof ConformanceEnv>(env: ConformanceEnv, key: K): string => {
  const value = env[key]
  if (value === undefined) throw new Error(`no ${key}: a step before says it`)
  return value
}

/** A Given or When that acts on the bench, when the scenario describes the module. */
function act(book: Book, pattern: string, run: (bench: AgentBench, ...args: Args) => unknown, sets?: (args: Args) => ConformanceEnv): void {
  book.all.push({
    pattern,
    sets,
    run: async (world, ...args) => {
      if (sets) world.env = { ...world.env, ...sets(args) }
      if (world.applies) await run(benchOf(world), ...args)
    },
  })
}

/** A Given that says whether the scenario describes the module: when it does not, the scenario owes nothing. */
function given(book: Book, pattern: string, holds: (options: AgentConformanceOptions, bench: AgentBench) => boolean | Promise<boolean>): void {
  book.all.push({
    pattern,
    run: async (world) => {
      if (world.applies) world.applies = await holds(await book.options(), benchOf(world))
    },
  })
}

/** A Then: one check, by its name, judged on what the scenario did. It throws the check's why when it does not hold. */
function check(book: Book, pattern: string, names: (env: ConformanceEnv) => string, judge: (bench: AgentBench, env: ConformanceEnv) => Verdict | Promise<Verdict>): void {
  book.all.push({
    pattern,
    names,
    run: async (world) => {
      if (!world.applies) return
      const bench = benchOf(world)
      const what = names(world.env)
      const { ok, why } = await judge(bench, world.env)
      bench.checks.push({ what, ok, why })
      if (!ok) throw new Error(`${what}: ${why}`)
    },
  })
}

function messagingSteps(book: Book): void {
  given(book, 'the module messages other conversations', (options) => (options.manifest.declares?.uses ?? []).includes('agents:message'))
  given(book, 'its door lists tell_finished', async (_, bench) => (await bench.list(null)).some((tool) => tool.name === TELL_FINISHED_TOOL))
  act(book, 'a conversation the module did not launch, placed by a person', (bench) => bench.placed())
  given(book, 'a conversation the module launched, with the token on its door', async (options, bench) => {
    if (options.launched) await bench.launch()
    return Boolean(options.launched)
  })
  act(book, 'the host knocks on its delivery route with a project', (bench) => bench.knock())
  act(book, 'a conversation with no key asks the door for its tools', (bench) => bench.list(null))
  act(book, 'that conversation asks the door for its tools', (bench) => bench.list(bench.token))
  act(book, 'a conversation with no key sends a message', (bench) => bench.send(null, undefined))
  act(book, 'a person places a conversation the module did not launch', (bench) => bench.adopt())
  act(book, 'it sends a message with its key', (bench) => bench.send(null, bench.key))
  act(book, 'it reads its messages with its key', (bench) => bench.call(null, 'read_messages', { [PLACE_TOKEN_ARG]: bench.key }))
  act(book, 'it tells how its turn ended with its key', (bench) => bench.call(null, TELL_FINISHED_TOOL, { event: 'done', label: 'conformance', [PLACE_TOKEN_ARG]: bench.key }))
  act(book, 'a conversation sends a message with a key nobody issued', (bench) => bench.send(null, freshPlaceToken()))
  act(book, 'it sends a message with its own id as its key', (bench) => bench.send(null, bench.adopted?.conversation))
  act(book, 'it sends a message with the token on its door', (bench) => bench.send(bench.token, undefined))
  const m = judgeMessaging
  check(book, 'its manifest provides agent.delivery', () => CHECK.delivery, m.delivery)
  check(book, 'it answers the knock with a delivery result', () => CHECK.knock, m.knock)
  check(book, 'every tool the module has is listed, and none only for a conversation it launched', () => CHECK.listsAll, m.listsAll)
  check(book, 'send_message and read_messages each take a place key', () => CHECK.takesKey, m.takesKey)
  check(book, 'tell_finished takes a place key', () => CHECK.tellTakesKey, m.tellTakesKey)
  check(book, 'it is refused, saying it is not placed and what to do', () => CHECK.refusesUnknown, m.refusesUnknown)
  check(book, 'the conversation is told its key in words', () => CHECK.keyInWords, m.keyInWords)
  check(book, 'that key is issued to the host for this module', () => CHECK.keyIssued, m.keyIssued)
  check(book, "the placed conversation's message is sent", () => CHECK.adoptedSends, (b) => m.answered(b, 'send_message with its key'))
  check(book, "the placed conversation's messages are read", () => CHECK.adoptedReads, (b) => m.answered(b, 'read_messages with its key'))
  check(book, "the placed conversation's turn is told", () => CHECK.adoptedTells, (b) => m.answered(b, 'tell_finished with its key (resolve the conversation with callToken(urlToken, args), as the message tools do)'))
  check(book, 'the made-up key is refused', () => CHECK.madeUp, (b) => m.refused(b, 'send_message with a key nobody issued'))
  check(book, 'the id is refused as a key', () => CHECK.byId, (b) => m.refused(b, "send_message with the conversation's id as its key"))
  check(book, 'the message tools are listed to it', () => CHECK.launchedLists, m.launchedLists)
  check(book, "the launched conversation's message is sent", () => CHECK.launchedSends, (b) => m.answered(b, 'send_message with the URL token'))
}

function tasksSteps(book: Book): void {
  given(book, 'the module provides agent.tasks', (_, bench) => bench.tasksService !== null)
  act(book, 'its program takes 20 seconds to boot', (bench) => bench.program({ bootMs: 20_000 }))
  act(book, 'its program fails as it starts', (bench) => bench.program({ bootMs: 100, fails: true }))
  act(book, 'its program boots', (bench) => bench.program({ bootMs: 100 }))
  act(book, 'the host starts a task', (bench) => bench.start())
  act(book, 'a caller the host did not vouch for starts a task', (bench) => bench.start({}, false))
  act(book, 'the host starts {string}', (bench, start) => bench.start({ step: STEP_STARTS[String(start)] }), ([start]) => ({ start: String(start) }))
  const t = judgeTasks
  check(book, 'the start is refused as forbidden', () => CHECK.stranger, t.stranger)
  check(book, 'the start answers within a second', () => CHECK.answersAtOnce, t.answersAtOnce)
  check(book, 'it accepts the task, naming a session that is still pending', () => CHECK.accepts, t.accepts)
  check(book, 'the host is told the task failed, and why', () => CHECK.reportsFailed, (b) => t.reported(b, true))
  check(book, 'the host is told the task started, and its conversation', () => CHECK.reportsStarted, (b) => t.reported(b, false))
  check(book, 'it takes the start', (env) => CHECK.takesStep(need(env, 'start')), t.taken)
  check(book, 'the host is told no other step than the start said', (env) => CHECK.noOtherStep(need(env, 'start')), (b, env) => t.noOtherStep(b, need(env, 'start')))
}

function folderSteps(book: Book): void {
  given(book, 'the module runs a task in the folder it is sent', (options, bench) => bench.tasksService !== null && (tasksTake(bench.tasksService, 'folder') || Boolean(options.tasks?.folder)))
  act(book, 'a worktree {string} the project', (bench, where) => bench.addWorktree(where as 'inside' | 'beside'), ([where]) => {
    if (!(LAYOUTS as readonly unknown[]).includes(where)) throw new Error(`a worktree is ${LAYOUTS.join(' or ')} the project, not ${JSON.stringify(where)}`)
    return { where: String(where) }
  })
  act(book, 'the host starts a task in that worktree', (bench) => bench.start({ folder: bench.worktree?.folder, branch: bench.worktree?.branch }))
  act(book, 'the host starts a task in {string}', (bench, folder) => bench.startInBadFolder(String(folder)), ([folder]) => ({ folder: String(folder) }))
  act(book, 'a conversation a task started in that worktree', (bench) => bench.startedConversation({ folder: bench.worktree?.folder, branch: bench.worktree?.branch }))
  act(book, 'the worktree is removed', (bench) => bench.removeWorktree(), () => ({ gone: GONE[0] }))
  act(book, 'its folder is made again, empty', (bench) => bench.emptyWorktree(), () => ({ gone: GONE[1] }))
  act(book, 'the person opens it again', (bench) => bench.resume())
  const r = judgeRuns
  const t = judgeTasks
  check(book, 'its agent.tasks says it takes a folder, and the test gives a worktree for it', () => CHECK.saysFolder, r.saysFolder)
  check(book, 'it takes the start in that worktree', (env) => CHECK.takesFolder(need(env, 'where')), t.taken)
  check(book, 'its program runs in that folder', (env) => CHECK.runsInFolder(need(env, 'where')), r.inFolder)
  check(book, 'git there cannot reach the checkout above it', (env) => CHECK.keepsGit(need(env, 'where')), r.keepsGit)
  check(book, 'the folder is never taken for a project', (env) => CHECK.notAProject(need(env, 'where')), r.notAProject)
  check(book, 'the start in that folder is declined in words', (env) => CHECK.declinesFolder(need(env, 'where'), need(env, 'folder')), t.declined)
  check(book, 'its program runs nowhere for that folder', (env) => CHECK.runsNothingFolder(need(env, 'where'), need(env, 'folder')), t.ranNothing)
  check(book, 'its program runs again in that folder, with git kept there', (env) => CHECK.resumesInFolder(need(env, 'where')), r.resumesInFolder)
  check(book, 'it refuses in words to resume there', (env) => CHECK.refusesGone(need(env, 'where'), need(env, 'gone')), r.refusesResume)
  check(book, 'its program does not run there', (env) => CHECK.runsNothingGone(need(env, 'where'), need(env, 'gone')), t.ranNothing)
}

function prepareSteps(book: Book): void {
  given(book, 'the module holds a conversation to reading', (options, bench) => {
    bench.measure = 'reading'
    const tasks = bench.tasksService
    return tasks !== null && (tasksTake(tasks, 'prepare') || Boolean(options.tasks?.prepare) || Boolean(tasks.takes?.includes('prepare')))
  })
  act(book, 'the host starts a task with prepare {word}', (bench, said) => bench.start(said === 'true' ? { prepare: true, draft: { module: 'kehikot.conformance', id: 'a-draft', epic: null } } : { prepare: JSON.parse(String(said)) as unknown }), ([said]) => ({ prepare: String(said) }))
  act(book, 'a conversation a task that only reads started', (bench) => bench.startedConversation({ prepare: true, draft: { module: 'kehikot.conformance', id: 'a-draft', epic: null } }))
  const r = judgeRuns
  const t = judgeTasks
  check(book, "its agent.tasks says it takes prepare and says how it reads, and the test reads its program's runs", () => CHECK.saysPrepare, r.savesPrepare)
  check(book, 'the start with that prepare is declined', (env) => CHECK.declinesPrepare(need(env, 'prepare')), t.declined)
  check(book, 'its program does not run for that prepare', (env) => CHECK.runsNothingPrepare(need(env, 'prepare')), t.ranNothing)
  check(book, 'its program runs not held to reading, so the measure tells the two apart', () => CHECK.ordinary, (b) => r.heldToReading(b, false))
  check(book, 'it takes the start that only reads', () => CHECK.takesReading, t.taken)
  check(book, 'its program runs held to reading', () => CHECK.runsReading, (b) => r.heldToReading(b, true))
  check(book, 'the host is told the conversation that only reads', () => CHECK.reportsReading, (b) => t.reported(b, false))
  check(book, 'its program runs again held to reading', () => CHECK.resumesReading, r.resumesReading)
}

function hostSteps(book: Book): void {
  act(book, 'the module in its normal running state, with one idle session and no message', (bench) => bench.idle())
  let windowMs = IDLE_WINDOW_MS
  act(book, 'the host is watched once the first looks have passed', async (bench) => {
    windowMs = (await book.options()).idleWindowMs ?? IDLE_WINDOW_MS
    await bench.watchIdle(windowMs)
  })
  check(book, 'the module asks it nothing more about a session it has already asked about', () => CHECK.idle, (b) => judgeAsking.idle(b, windowMs))
  check(book, 'every question it asked the host is under a capability its manifest declares', () => CHECK.declared, judgeAsking.declared)
  book.all.push({
    pattern: 'every check of agent-checks.ts is named by exactly one step of this feature, and every name it names is a check',
    run: () => {
      const wrong = namingProblems(agentConformanceFeature(), book.all)
      if (wrong.length) throw new Error(wrong.join('\n'))
    },
  })
}

/**
 * The checks the feature names, by walking each scenario's steps as they run (outline rows filled in), against the
 * checks there are: each named exactly once, and no name that is not a check.
 */
export function namingProblems(feature: { file: string; text: string }, steps: readonly ConformanceStep[]): string[] {
  const named = new Map<string, string[]>()
  const wrong: string[] = []
  for (const scenario of parseFeature(feature.file, feature.text).scenarios) {
    let env: ConformanceEnv = {}
    for (const step of scenario.steps) {
      const found = matching(steps, step.text)
      if (found.length !== 1) continue
      const { definition, args } = found[0]! as { definition: ConformanceStep; args: Args }
      if (definition.sets) env = { ...env, ...definition.sets(args) }
      if (!definition.names) continue
      try {
        const what = definition.names(env)
        named.set(what, [...(named.get(what) ?? []), `${feature.file}:${step.line}`])
      } catch (error) {
        wrong.push(`${feature.file}:${step.line}: ${step.text}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  }
  const checks = new Set(AGENT_CHECKS)
  for (const what of AGENT_CHECKS) if (!named.has(what)) wrong.push(`no scenario names the check "${what}": write its scenario`)
  for (const [what, at] of named) {
    if (!checks.has(what)) wrong.push(`${at.join(', ')}: "${what}" is no check of agent-checks.ts (any more): take the row or the step out`)
    else if (at.length > 1) wrong.push(`"${what}" is named ${at.length} times (${at.join(', ')}): name each check once`)
  }
  return wrong
}

/**
 * The step definitions of `agent-conformance.feature`, driving the module through the options a module passes (or
 * what makes them, once).
 */
export function agentConformanceSteps(given: AgentConformanceGiven): StepDefinition<AgentConformanceWorld>[] {
  let made: Promise<AgentConformanceOptions> | null = null
  const book: Book = { all: [], options: () => (made ??= Promise.resolve(typeof given === 'function' ? given() : given)) }
  book.all.push({
    pattern: 'a stand-in host that is the only host the module can reach',
    run: async (world) => {
      world.bench = await AgentBench.open(await book.options())
    },
  })
  messagingSteps(book)
  tasksSteps(book)
  folderSteps(book)
  prepareSteps(book)
  hostSteps(book)
  return defineSteps<W>((define) => book.all.forEach((one) => define(one.pattern, one.run))).map((one, index) => ({ ...book.all[index]!, ...one }))
}

/**
 * The feature played outside a test runner, scenario after scenario: what failed and what passed, by scenario, and
 * every check made. For a module that has not moved its conformance into its behaviour yet.
 */
export async function agentConformance(options: AgentConformanceOptions): Promise<AgentConformance> {
  const tests: { name: string; run: () => Promise<void> | void }[] = []
  const worlds: AgentConformanceWorld[] = []
  const world = async () => {
    const one = await agentConformanceWorld()
    worlds.push(one)
    return one
  }
  runFeatures({ features: [agentConformanceFeature()], steps: agentConformanceSteps(options), world, runner: { describe: (_, body) => body(), test: (name, run) => tests.push({ name, run }) } })
  const result: AgentConformance = { failures: [], passed: [], checks: [] }
  for (const test of tests) {
    try {
      await test.run()
      result.passed.push(test.name)
    } catch (error) {
      result.failures.push(`${test.name}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  result.checks = worlds.flatMap((one) => one.bench?.checks ?? [])
  return result
}

/** `agentConformance`, throwing one error that lists every failure. */
export async function expectAgentConformance(options: AgentConformanceOptions): Promise<AgentConformance> {
  const said = await agentConformance(options)
  if (said.failures.length) throw new Error(`${options.manifest.id} fails the agent-module conformance:\n- ${said.failures.join('\n- ')}`)
  return said
}

/** 2.121.0, 2.122.0. The view and stop contracts, beside the shared feature and apart from it. */
expectAgentConformance.view = expectAgentViewConformance
expectAgentConformance.stop = expectAgentStopConformance
