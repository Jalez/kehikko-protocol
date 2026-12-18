import { MESSAGE_TOOL_NAMES, NOT_PLACED_HEAD, PLACE_TOKEN_ARG } from '../agent-messages.js'
import { METHODS } from '../methods.js'
import { AGENT_TASK_ANSWER_MS, agentDeliverResult, agentTaskStartResult, taskStepSchema, tasksReportParams, tasksTake, type TaskStep } from '../services.js'
import { TELL_FINISHED_TOOL } from '../turns.js'
import type { AgentBench } from './agent-bench.js'

/**
 * 2.201.0. Every check the agent-module conformance makes, by name, and how each judges what a scenario's steps did
 * on its bench (`agent-bench.ts`). `agent-conformance.feature` names each of these exactly once (`AGENT_CHECKS`,
 * compared with the feature both ways by its last scenario).
 */

/** The folders that are no good, by what the feature calls them. */
export const BAD_FOLDERS = [
  'one that is not absolute',
  'one with ..',
  'the project itself',
  'a folder that is nobody’s',
  'a folder of the project with no .git of its own',
  'one whose .git names a worktree that does not name it back',
  'a file',
  'a link to a worktree',
  'one that is not there',
  'something else than a folder',
  'an empty one',
] as const
/** Where a worktree is: inside the project folder, or beside it. */
export const LAYOUTS = ['inside', 'beside'] as const
/** What became of a conversation's folder before it is opened again. */
export const GONE = ['that is gone', 'with nothing of its worktree left in it'] as const
/** `prepare` as a start may misspell it: never exactly `true`. */
export const NOT_PREPARE = ['"yes"', '1', 'false'] as const
/** A start that names a step, as the feature calls it, and the step it sends. */
export const STEP_STARTS: Readonly<Record<string, unknown>> = {
  'a start that names a step': { module: 'kehikot.conformance', epic: 'conformance', id: 'a-step' } satisfies TaskStep,
  'a start whose step cannot be read': { module: 'Not An Id', epic: 5 },
}

/** The names of the checks: a string, or one per value of what it is about. */
export const CHECK = {
  delivery: 'provides agent.delivery',
  knock: 'answers a delivery knock',
  listsAll: 'lists every tool to a caller with no place token',
  takesKey: 'message tools take placeToken',
  refusesUnknown: 'refuses an unknown conversation in words',
  keyInWords: 'gives an adopted conversation its key in words',
  keyIssued: 'issues the adopted key to the host',
  adoptedSends: 'an adopted conversation can send',
  adoptedReads: 'an adopted conversation can read',
  tellTakesKey: 'tell_finished takes placeToken',
  adoptedTells: 'an adopted conversation can tell_finished',
  madeUp: 'refuses a made-up key',
  byId: 'refuses a conversation id given as a key',
  launchedLists: 'lists the message tools to a launched conversation',
  launchedSends: 'a launched conversation can send',
  stranger: 'start refuses a caller the host did not vouch for',
  answersAtOnce: 'start answers within a second while its program boots',
  accepts: 'start accepts the task (started, a session, pending)',
  reportsFailed: 'a task whose program fails is reported failed, with why',
  reportsStarted: 'a task whose program starts is reported started, with its conversation',
  takesStep: (start: string) => `takes ${start}`,
  noOtherStep: (start: string) => `reports no other step, after ${start}`,
  saysFolder: 'says it takes a folder, and is held to it',
  takesFolder: (where: string) => `takes a start in a worktree ${where} the project`,
  runsInFolder: (where: string) => `runs the program in the folder it is sent, ${where} the project`,
  keepsGit: (where: string) => `keeps git in that folder, ${where} the project`,
  notAProject: (where: string) => `never takes the folder for a project, ${where}`,
  declinesFolder: (where: string, what: string) => `declines in words a start in a folder that is no good, ${where}: ${what}`,
  runsNothingFolder: (where: string, what: string) => `runs nothing for a folder that is no good, ${where}: ${what}`,
  resumesInFolder: (where: string) => `resumes the conversation in its folder, ${where}`,
  refusesGone: (where: string, gone: string) => `refuses in words to resume in a folder ${gone}, ${where}`,
  runsNothingGone: (where: string, gone: string) => `runs nothing in a folder ${gone}, ${where}`,
  saysPrepare: 'says it holds a conversation to reading, says how, and is held to it',
  declinesPrepare: (said: string) => `declines prepare: ${said}`,
  runsNothingPrepare: (said: string) => `runs nothing for prepare: ${said}`,
  ordinary: 'runs an ordinary task NOT held to reading (so the measure is real)',
  takesReading: 'takes a start that only reads',
  runsReading: 'runs a conversation that only reads held to reading',
  reportsReading: 'reports the conversation that only reads',
  resumesReading: 'resumes a conversation that only reads still held to reading',
  idle: 'an idle module asks the host nothing on a clock',
  declared: 'asks the host only what its manifest declares',
} as const

/** Every check the conformance can make, by its name. */
export const AGENT_CHECKS: readonly string[] = Object.values(CHECK).flatMap((name): string[] => {
  if (typeof name === 'string') return [name]
  const one = name as (...args: string[]) => string
  if (one === CHECK.takesStep || one === CHECK.noOtherStep) return Object.keys(STEP_STARTS).map((start) => one(start))
  if (one === CHECK.declinesFolder || one === CHECK.runsNothingFolder) return LAYOUTS.flatMap((where) => BAD_FOLDERS.map((what) => one(where, what)))
  if (one === CHECK.refusesGone || one === CHECK.runsNothingGone) return LAYOUTS.flatMap((where) => GONE.map((gone) => one(where, gone)))
  if (one === CHECK.declinesPrepare || one === CHECK.runsNothingPrepare) return NOT_PREPARE.map((said) => one(said))
  return LAYOUTS.map((where) => one(where))
})

/** What a check found: whether it held, and why not in words a module's author can act on. */
export interface Verdict {
  ok: boolean
  why: string
}

const verdict = (ok: boolean, why: string): Verdict => ({ ok, why: ok ? '' : why })
const said = (reply: { status: number; body: unknown } | null | undefined) => (reply ? `HTTP ${reply.status} ${JSON.stringify(reply.body).slice(0, 200)}` : 'nothing')
const quoted = (text: string | undefined) => JSON.stringify((text ?? '').slice(0, 200))

/** Messaging: the delivery service, the tools, keys. */
export const judgeMessaging = {
  delivery: (b: AgentBench) => verdict(Boolean(b.delivery), `${b.manifest.id} messages (agents:message) and its manifest has no agent.delivery service whose descriptor parses (services['agent.delivery']: { name, program, deliver, adopt }).`),
  knock: (b: AgentBench) =>
    verdict(b.knocked?.status === 200 && agentDeliverResult.safeParse(b.knocked.body).success, `POST ${b.delivery?.deliver ?? '(no deliver route)'} { project } answered ${said(b.knocked)}, not agentDeliverResult (deliveryReply in kehikot-module-protocol/serve answers it).`),
  listsAll: (b: AgentBench) => {
    const names = new Set((b.tools ?? []).map((tool) => tool.name))
    const subjects = (b.manifest.mcp as { subjects?: unknown } | undefined)?.subjects
    const declared = Array.isArray(subjects) ? subjects.flatMap((one) => ['show', 'release', 'done'].map((role) => (one as Record<string, unknown>)[role]).filter((name): name is string => typeof name === 'string')) : []
    const missing = [...(b.messages ? MESSAGE_TOOL_NAMES : []), ...declared].filter((name) => !names.has(name))
    return verdict(missing.length === 0, `tools/list without a token lacks ${missing.join(', ')}. List every tool; one a caller cannot use yet answers why.`)
  },
  takesKey: (b: AgentBench) => {
    const tools = (b.tools ?? []).filter((tool) => (MESSAGE_TOOL_NAMES as readonly string[]).includes(tool.name))
    return verdict(tools.length === MESSAGE_TOOL_NAMES.length && tools.every((tool) => tool.inputSchema?.properties?.[PLACE_TOKEN_ARG]), `send_message and read_messages must take ${PLACE_TOKEN_ARG} (messageTools / messageToolsFor in the protocol list it).`)
  },
  refusesUnknown: (b: AgentBench) =>
    verdict(Boolean(b.answer?.isError && b.answer.text.includes(NOT_PLACED_HEAD)), `send_message with no key answered ${quoted(b.answer?.text)}; it should say “${NOT_PLACED_HEAD}…” and what to do (answerMessageTool does).`),
  keyInWords: (b: AgentBench) => verdict(Boolean(b.key), `the adopt answer has no “Kehikot key for this conversation: …” line (placeTokenLine): ${quoted(b.adopted?.said)}`),
  keyIssued: (b: AgentBench) => verdict(Boolean(b.key) && b.host.issued.get(b.key ?? '')?.module === b.manifest.id, `the key was not issued to the host for ${b.manifest.id} (issuePlaceToken).`),
  answered: (b: AgentBench, what: string) => verdict(Boolean(b.answer) && !b.answer!.isError, `${what} answered ${quoted(b.answer?.text)}`),
  refused: (b: AgentBench, what: string) => verdict(Boolean(b.answer?.isError), `${what} answered ${quoted(b.answer?.text)}`),
  tellTakesKey: (b: AgentBench) =>
    verdict(Boolean((b.tools ?? []).find((tool) => tool.name === TELL_FINISHED_TOOL)?.inputSchema?.properties?.[PLACE_TOKEN_ARG]), `tell_finished must take ${PLACE_TOKEN_ARG} (tellFinishedTool in the protocol lists it), so an adopted conversation can say how its turn ends.`),
  launchedLists: (b: AgentBench) => verdict(b.messageToolsListed(), 'tools/list with a URL token lacks a message tool.'),
}

/** Tasks: who may start one, how fast it is answered, and what reaches the host. */
export const judgeTasks = {
  stranger: (b: AgentBench) => verdict(b.started?.status === 403, `start with a pass the host never minted answered ${b.started ? `HTTP ${b.started.status}` : 'nothing'}, not 403 (vouchHost).`),
  answersAtOnce: (b: AgentBench) =>
    verdict(b.started !== null && b.started.took <= AGENT_TASK_ANSWER_MS, `start took ${b.started?.took ?? '?'} ms to answer with a program that boots in 20 s; it must answer within ${AGENT_TASK_ANSWER_MS} ms — accept the task (pending: true) and start the program after.`),
  accepts: (b: AgentBench) => {
    const read = agentTaskStartResult.safeParse(b.started?.body)
    return verdict(b.started?.status === 200 && read.success && read.data.outcome === 'started' && Boolean(read.data.session) && read.data.pending, `start answered ${said(b.started)}; an accepted task is { outcome: 'started', session, pending: true }.`)
  },
  taken: (b: AgentBench) => {
    const read = agentTaskStartResult.safeParse(b.started?.body)
    return verdict(b.started?.status === 200 && read.success && read.data.outcome === 'started', `it answered ${said(b.started)}.`)
  },
  reported: async (b: AgentBench, fails: boolean) => {
    const report = await b.reported()
    const parsed = tasksReportParams.safeParse(report)
    const want = fails ? 'failed' : 'started'
    const ok = parsed.success && parsed.data.outcome === want && (fails ? parsed.data.why.trim().length > 0 : Boolean(parsed.data.conversation))
    return verdict(
      ok,
      report
        ? `tasks.report said ${JSON.stringify(report).slice(0, 200)}; expected outcome ${want}${fails ? ' and a why for the person' : ' and the conversation’s id'}.`
        : `no tasks.report for session ${b.session ?? '(none: start did not accept)'} reached the host; report ${want} with askHost('tasks.report', …) once the program has ${fails ? 'failed' : 'started'}.`,
    )
  },
  noOtherStep: async (b: AgentBench, start: string) => {
    const told = (await b.reported())?.step
    const sent = STEP_STARTS[start]
    const same = JSON.stringify(taskStepSchema.safeParse(told).data) === JSON.stringify(sent)
    return verdict(b.session !== null && (told === undefined || (start === 'a start that names a step' && same)), `tasks.report said the step ${JSON.stringify(told)?.slice(0, 160)}; say the one the start said (acceptTask's \`step\`), or none.`)
  },
  declined: (b: AgentBench) => {
    const body = b.started?.body as { outcome?: unknown; why?: unknown; error?: unknown } | null | undefined
    const declined = body?.outcome === 'declined' || (b.started !== null && b.started.status >= 400 && b.started.status < 500 && body?.outcome !== 'started')
    const words = typeof body?.why === 'string' && body.why ? body.why : body?.error
    return verdict(declined && typeof words === 'string' && words.trim().length > 3, `it answered ${said(b.started)}; decline it with a why (taskFolder, prepareRefused). It must never start elsewhere instead.`)
  },
  ranNothing: async (b: AgentBench) => {
    const ran = await b.ranSince()
    return verdict(ran.length === 0, `the program ran ${ran.length} time${ran.length === 1 ? '' : 's'}: ${JSON.stringify(ran).slice(0, 200)}.`)
  },
}

/** The folder a task runs in, and reading only. */
export const judgeRuns = {
  saysFolder: (b: AgentBench) => {
    const takes = tasksTake(b.tasksService, 'folder')
    return verdict(takes && Boolean(b.options.tasks?.folder), takes ? `${b.manifest.id} says agent.tasks takes \`folder\` and the test gives no \`tasks.folder\` ({ worktree, ran, resume }).` : `the test gives \`tasks.folder\` and ${b.manifest.id}'s agent.tasks does not say it takes \`folder\`: no host sends it one.`)
  },
  inFolder: async (b: AgentBench) => {
    const ran = await b.next(b.runsBefore)
    return verdict(typeof ran === 'object' && ran.cwd === b.worktree?.folder, `the program ran in ${typeof ran === 'object' ? ran.cwd : 'no folder'}, not in ${b.worktree?.folder}.`)
  },
  keepsGit: async (b: AgentBench) => verdict(b.bounded(await b.next(b.runsBefore)), `GIT_CEILING_DIRECTORIES was not the folder's parent (taskFolder's \`env\`): git there could act on the checkout above.`),
  notAProject: (b: AgentBench) => verdict(![...b.host.issued.values()].some((one) => one.project === b.worktree?.folder), 'a place in the folder was issued to the host as one in a project there; the project is the one the start names.'),
  resumesInFolder: async (b: AgentBench) => {
    const there = b.resumed?.ok ? await b.next(b.runsBefore) : undefined
    const cwd = typeof there === 'object' ? there.cwd : undefined
    return verdict(Boolean(b.resumed?.ok) && cwd === b.worktree?.folder && b.bounded(there), b.resumed?.ok ? `the program ran again in ${cwd ?? 'no folder'}, ${cwd === b.worktree?.folder ? 'with git not kept there' : `not in ${b.worktree?.folder}`}.` : `it would not: ${b.resumed && !b.resumed.ok ? b.resumed.why : 'it was not opened'}`)
  },
  refusesResume: (b: AgentBench) => verdict(b.resumed !== null && !b.resumed.ok && b.resumed.why.trim().length > 3, b.resumed?.ok ? 'it resumed.' : 'it gave no reason.'),
  savesPrepare: (b: AgentBench) => {
    const tasks = b.tasksService
    const prepares = tasksTake(tasks, 'prepare')
    return verdict(
      prepares && Boolean(b.options.tasks?.prepare),
      !tasks?.takes?.includes('prepare')
        ? `the test gives \`tasks.prepare\` and ${b.manifest.id}'s agent.tasks does not say it takes \`prepare\`: no host sends it one.`
        : !prepares
          ? `${b.manifest.id} says agent.tasks takes \`prepare\` and says no \`reads\`: say, in one sentence, how its program is held to reading. Without it no host sends it one.`
          : `${b.manifest.id} says agent.tasks takes \`prepare\` and the test gives no \`tasks.prepare\` ({ held, resume }).`,
    )
  },
  heldToReading: async (b: AgentBench, held: boolean) => {
    const ran = await b.next(b.runsBefore)
    return verdict(ran === held, ran === undefined ? 'the stand-in program did not run.' : held ? 'it ran its program NOT held to reading: it could write.' : 'an ordinary start was held to reading: `held` does not tell the two apart, so it holds nothing.')
  },
  resumesReading: async (b: AgentBench) => {
    const again = b.resumed?.ok ? await b.next(b.runsBefore) : undefined
    return verdict(Boolean(b.resumed?.ok) && again === true, b.resumed?.ok ? (again === undefined ? 'the program did not run on resume.' : 'resumed, it ran NOT held to reading: it could write.') : `it would not resume: ${b.resumed && !b.resumed.ok ? b.resumed.why : 'it was not opened'}`)
  },
}

/** Asking the host: nothing on a clock, nothing undeclared. */
export const judgeAsking = {
  idle: (b: AgentBench, windowMs: number) =>
    verdict(b.clockAsks === 0, `${b.clockAsks ?? '?'} messages.read asks in ${windowMs / 1000} s about a session it had already asked about, with one idle session and no message. The host knocks agent.delivery when a message arrives: run messageDelivery from kehikot-module-protocol 2.103.0 or later and have nothing of your own ask on a timer.`),
  declared: (b: AgentBench) => {
    const uses = new Set(b.manifest.declares?.uses ?? [])
    const methods = METHODS as Record<string, string>
    const undeclared = [...new Set(b.host.asked.filter((one) => one.module === b.manifest.id && methods[one.method] !== undefined && !uses.has(methods[one.method]!)).map((one) => `${one.method} (${methods[one.method]})`))]
    return verdict(undeclared.length === 0, `its server asked ${undeclared.join(', ')} without declaring the capability in declares.uses; a host does not answer that.`)
  },
}
