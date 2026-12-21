import { z } from './zod.js'

import { LIMITS } from './limits.js'
import { EPIC_SLUG, KEHIKKO_KEY, MODULE_ID } from './ids.js'
import { plainWords } from './plain.js'
import { PLAN_ID } from './plan.js'
import { KEHIKOT_DIR, spaceFolder } from './project.js'
import type { SpaceLike } from './spaces.js'
import { spaceRefSchema } from './subtree.js'
import { spaceFromEpicParts } from './compat.js'
import { CONVERSATION_MATCHES, conversationPlaceSchema, type ConversationMatch, type ConversationPlace } from './inbox.js'

/**
 * 2.81.0. SERVICES: one module provides a service, others consume it, and neither names the other.
 *
 * - **The provider** says, at the top level of its manifest, which services it provides and, for each,
 *   a DESCRIPTOR in the shape that service's schema gives (`services: { 'work.queue': {...} }`). Its own
 *   program paths, tool names and words live only there.
 * - **The host** answers a consumer's `services.find { service }` (under `services:read`) with the
 *   modules that provide it and are in use, each with its descriptor, and whether it is placed on the
 *   kehikko asked about. It names no module of its own accord.
 * - **The consumer** reads a descriptor with the service's schema (`serviceDescriptor`), and with no
 *   provider, or none whose descriptor parses, does without. It never hard-codes the provider's id,
 *   name, program or tools.
 *
 * A new service is an entry in `SERVICES` with its schema: nothing else changes, in the host or in the
 * wire. A host carries a service it does not know as it came. Design notes: docs/services.md.
 */

/** A service's name: lowercase words joined by dots (`work.queue`). */
export const SERVICE_NAME = /^[a-z][a-z0-9-]{0,30}(?:\.[a-z][a-z0-9-]{0,30}){0,3}$/
export const serviceName = z.string().regex(SERVICE_NAME, 'a service name is lowercase words joined by dots')

/* ---------------------------------------------------------------- work.queue */

/** The kinds of heavy work, each one word. A consumer classifies what it sees into one; a provider says which it takes. */
export const WORK_KINDS = ['test', 'typecheck', 'build', 'install'] as const
export type WorkKind = (typeof WORK_KINDS)[number]

/** Where the command goes in a run line. */
export const WORK_COMMAND = '{command}'

const oneLine = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .refine((line) => !/[\u0000-\u001f\u007f]/.test(line), { message: 'one line of text' })

/** A run line: a shell line that hands a command to the provider, with `{command}` where the command goes. */
const runLine = oneLine(LIMITS.SERVICE_LINE).refine((line) => line.includes(WORK_COMMAND), { message: 'a run line says where the command goes: {command}' })

/** Where what a leased dev server is goes in a lease line, shell-quoted: optional (`{label}`). */
export const WORK_LABEL = '{label}'

/**
 * 2.171.0. Where how many ports one lease holds goes in a lease line (`{ports}`, a number from 1 to
 * `LEASE_PORTS_MOST`): a consumer that runs several processes for one thing (a try's processes) takes ONE lease with
 * all their ports. The command then has them all: `PORT` the first, `PORTS` every one, space-separated, in order, and
 * `PORT_1` … `PORT_<n>`. A line without it leases one port.
 */
export const WORK_PORTS = '{ports}'

/** 2.171.0. How many ports one lease may hold. */
export const LEASE_PORTS_MOST = 8

/**
 * 2.171.0. Where a lease line says the lease is a person's own press (`{person}`), filled with the provider's flag
 * and the host's pass for that press (`press.pass`, `press-pass.ts`), or with nothing: a lease the person asked for (a
 * module's button they pressed) is shown as theirs and not held to the limit the provider keeps for agents. The
 * provider asks the host whether the pass is the person's (`vouchPressPass`) and refuses the flag without one: a
 * flag alone proves nothing.
 */
export const WORK_PERSON = '{person}'

/**
 * 2.171.0. A lease line with its places filled: the command and label shell-quoted by the caller (`quote`), the ports
 * as a number, and `{person}` as the provider's `personFlag` followed by the host's pass for the person's press, else
 * nothing. Pure.
 */
export function leaseLineFor(
  line: string,
  fill: { command: string; label: string; ports?: number; personPass?: string | null; personFlag?: string; quote: (word: string) => string },
): string {
  const ports = Math.max(1, Math.min(LEASE_PORTS_MOST, Math.floor(fill.ports ?? 1)))
  return line
    .replace(WORK_PORTS, String(ports))
    .replace(WORK_PERSON, fill.personPass && fill.personFlag ? `${fill.personFlag} ${fill.quote(fill.personPass)}` : '')
    .replace(WORK_LABEL, fill.quote(fill.label))
    .replace(WORK_COMMAND, fill.quote(fill.command))
}

/**
 * 2.165.0. A lease line: a shell line that runs a dev server in one of the provider's leased slots, `{command}`
 * where the command goes and, when it takes one, `{label}` where a person's words for it go (both shell-quoted
 * by the consumer). Started from the folder the server runs in; the command runs with the leased port in `PORT`
 * and the rest of the environment the line was started with. It runs for as long as the server does, and
 * ending it (SIGTERM) releases the slot.
 */
const leaseLine = oneLine(LIMITS.SERVICE_LINE).refine((line) => line.includes(WORK_COMMAND), { message: 'a lease line says where the command goes: {command}' })

/**
 * 2.86.0. What a work queue wants handed to it, for one kind of work: a consumer that watches processes
 * flags a run of that kind started outside the queue only when the rule holds (`wantsQueued`).
 *
 * - `minCpu`: CPU, in percent of one core (so above 100 on several cores), the run has to use…
 * - `sustainedSeconds`: …for at least this long without dropping below it. A short spike is not flagged.
 * - `wholeSuiteOnly`: for tests, flag only a run of the whole suite — a test command with no file
 *   arguments, or only folders (`bun test`, `vitest run`, `bun test test/`), not `bun test a.test.ts`
 *   or one filtered by name (`wholeSuite`). Ignored for other kinds.
 *
 * A field left out takes its default (`WORK_WANT_DEFAULTS`).
 */
export const workWantSchema = z.object({
  minCpu: z.number().min(0).max(6400).optional(),
  sustainedSeconds: z.number().min(0).max(3600).optional(),
  wholeSuiteOnly: z.boolean().optional(),
})
export type WorkWantRule = z.infer<typeof workWantSchema>

/** What a field of a `wants` rule is when the provider leaves it out: 80% of a core for 20 s; tests only as whole suites. */
export const WORK_WANT_DEFAULTS = { minCpu: 80, sustainedSeconds: 20, wholeSuiteOnly: true } as const

/** A rule with every field filled in. */
export interface WorkWant {
  minCpu: number
  sustainedSeconds: number
  wholeSuiteOnly: boolean
}

/**
 * `work.queue`: a module that runs heavy work — test suites, typechecks, builds, big installs — in turn,
 * so that sessions on this computer do not collide.
 *
 * - `name`: what it is called where it is told about (`Queue`). A consumer says this, never its own word.
 * - `run`: for each kind of work it takes (`WORK_KINDS`), the shell line that hands it a command of that
 *   kind, `{command}` where the command goes, run from the folder the command was started in. A kind not
 *   listed is not taken.
 * - `cli`: its command-line program, as a path a shell can run, for a session whose tools are gone.
 * - `tool`: the MCP tool an agent calls instead of the shell, when it has one.
 * - `direct`: what in front of a command makes it run directly after all (`KEHIKOT_DIRECT=1`), for a
 *   guard's words.
 * - `marks`: text an ancestor's command line contains when a process is one of its own runs (its runner's
 *   wrapper line, its program's name), so a consumer that watches processes does not flag work in turn.
 * - `wants` (2.86.0): which work started outside it the provider wants handed to it, per kind of work
 *   (`workWantSchema`). A kind not listed is not wanted: a consumer does not flag it. With no `wants` at
 *   all, every kind in `run` is wanted under the defaults (`WORK_WANT_DEFAULTS`). Read it with
 *   `workWant` and judge a run with `wantsQueued`; never by your own numbers.
 * - `lease` (2.165.0): the shell line that runs a dev server in one of its leased slots (`leaseLine`): `{command}`
 *   where the command goes, `{label}` where what it is goes; the port is in `PORT`; ending the line releases
 *   the slot. With no `lease`, it leases nothing to a consumer. 2.171.0: `{ports}` (`WORK_PORTS`) where how many
 *   ports the one lease holds goes, and `{person}` (`WORK_PERSON`) where `personFlag` goes on a person's own press;
 *   fill it with `leaseLineFor`. A line without `{ports}` leases one port per line.
 * - `hold` (2.110.0): where the host asks it to hold an app restart behind the runs ahead of it
 *   (`workHoldParams`, POST, answered with `workHoldResult`). When the hold's turn comes it tells the host
 *   with `restart.release` `{ token, go: true }`, or `go: false` when the person cancelled it in the queue.
 *   With no `hold`, or no provider, the host restarts at once.
 */
export const workQueueSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  run: z
    .object(Object.fromEntries(WORK_KINDS.map((kind) => [kind, runLine.optional()])) as Record<WorkKind, z.ZodOptional<typeof runLine>>)
    .refine((run) => Object.values(run).some(Boolean), { message: 'a work queue takes at least one kind of work' }),
  cli: oneLine(LIMITS.SERVICE_LINE).optional(),
  tool: z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/).optional(),
  direct: oneLine(80).optional(),
  marks: z.array(z.string().min(3).max(LIMITS.SERVICE_LINE)).max(LIMITS.SERVICE_MARKS).default([]),
  wants: z.object(Object.fromEntries(WORK_KINDS.map((kind) => [kind, workWantSchema.optional()])) as Record<WorkKind, z.ZodOptional<typeof workWantSchema>>).optional(),
  hold: z.lazy(() => servicePath).optional(),
  lease: leaseLine.optional(),
  /**
   * 2.171.0. With `{person}` in `lease`: what fills it on a person's own press (`--person`). Absent: the line has no
   * place for it, and every lease counts as an agent's.
   */
  personFlag: oneLine(40).refine((flag) => /^--?[a-z][a-z-]*$/.test(flag), { message: 'a flag, like --person' }).optional(),
})
export type WorkQueue = z.infer<typeof workQueueSchema>

/** 2.110.0. The host's own word for one held restart: what `restart.release` gives back. */
export const restartToken = z.string().regex(/^[A-Za-z0-9_-]{16,128}$/, 'a restart token is 16 to 128 letters, digits, - or _')

/**
 * 2.110.0. What the host POSTs to a work queue's `hold`: hold an app restart behind the runs ahead of
 * it. `reason` is why (an update or a plain restart, `RESTART_REASONS`' app ones), `label` what the queue
 * shows the person ("Restart Kehikot to update to 0.7.36"), `token` the host's word for this hold.
 */
export const workHoldParams = z.object({
  token: restartToken,
  reason: z.enum(['app-update', 'app-restart']),
  label: z.string().trim().min(1).max(LIMITS.TITLE),
})
export type WorkHoldParams = z.infer<typeof workHoldParams>

/**
 * 2.110.0. A work queue's answer to a hold: `held` with how many runs are `ahead` of it, or not held
 * (nothing is running or waiting: the host restarts now) with `why` when it would not take it.
 */
export const workHoldResult = z.object({
  held: z.boolean(),
  ahead: z.number().int().min(0).max(10_000).default(0),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type WorkHoldResult = z.infer<typeof workHoldResult>

/**
 * 2.110.0. `restart.release`'s params, from the work queue's server: the restart held under `token` may
 * go now (`go: true`), or the person cancelled it in the queue (`go: false`).
 */
export const restartReleaseParams = z.object({ token: restartToken, go: z.boolean() })
export type RestartReleaseParams = z.infer<typeof restartReleaseParams>

/** `restarting` or `cancelled` as asked; `unknown` when the host holds no restart under that token (it went another way). */
export const restartReleaseResult = z.object({
  outcome: z.enum(['restarting', 'cancelled', 'unknown']),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type RestartReleaseResult = z.infer<typeof restartReleaseResult>

/* ---------------------------------------------------------------- services a consumer CALLS (2.83.0) */

/**
 * A tool on the provider's MCP door: the name only. A consumer reaches the door through the module id
 * `services.find` answered (`callServiceTool` behind `/serve`), and calls the tool by the name the
 * descriptor gives, with the arguments this file gives for that operation. It never spells the name.
 */
export const serviceTool = z.string().regex(/^[A-Za-z0-9_.-]{1,64}$/, 'a tool name')

/** A route on the provider's own origin, `/api/…`: a path, never a URL, so it cannot point elsewhere. */
export const servicePath = z
  .string()
  .max(200)
  .regex(/^\/api\/[A-Za-z0-9_\-/.]*$/, 'a route on the provider\'s own origin, /api/…')
  .refine((path) => !path.split('/').includes('..'), { message: 'no .. in a route' })

/** Where the epic goes in a folder template (`document.proposals`'s `root`). */
export const SERVICE_EPIC = '{epic}'

/**
 * 2.136.0. Where the space's folder goes in a folder template: `.kehikot/spaces/<a>/…` (`spaceFolder`), so a
 * document kept in the tree says `{space}/modules/paper`. A template may name `{epic}`, `{space}` or both.
 */
export const SERVICE_SPACE = '{space}'

/** A folder relative to the project, with `{epic}` or `{space}` in it: no leading `/`, no `..`. */
const folderTemplate = z
  .string()
  .min(1)
  .max(LIMITS.SERVICE_LINE)
  .refine((path) => !path.startsWith('/') && !/^[A-Za-z]:/.test(path) && !path.replace(/\\/g, '/').split('/').includes('..'), { message: 'a folder relative to the project' })
  .refine((path) => path.includes(SERVICE_EPIC) || path.includes(SERVICE_SPACE), { message: 'the folder says where the epic or the space goes: {epic} or {space}' })

/**
 * `document.proposals` (2.83.0): a module that keeps a document per epic — its source files under one
 * folder — and takes edits to it only as PROPOSALS the person accepts or rejects.
 *
 * - `name`: what it is called where it is told about. Say this, never your own word for it.
 * - `root`: the document's folder for an epic, relative to the project, with `{epic}` where the epic
 *   goes (`documentRoot`). Files of the document are named relative to the PROJECT by `sections`, and
 *   relative to this folder by `source` and `propose`.
 * - `main`: the document's main file, relative to `root`.
 * - `tools`, each called with `{ project, epic }` and:
 *   - `sections`: nothing more. Answers JSON `[{ path, title, level, from, to }]`, `path` relative to
 *     the project, `from`/`to` the section's byte span.
 *   - `source`: `file?` (relative to `root`, default `main`). Answers the file's text exactly as on disk.
 *   - `propose`: `file?`, `find` (exact text, once in the file), `replace`, `why` (one sentence),
 *     `agent?` (the filer's name, the same on every call), `group?` (taken together, all or none).
 *     Answers a sentence; an error result when it was not filed.
 *   - `proposals`: nothing more. Answers one line per proposal not yet answered, then the latest
 *     answered ones with their outcome.
 */
export const documentProposalsSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  root: folderTemplate,
  main: z.string().min(1).max(200).refine((path) => !path.startsWith('/') && !path.split('/').includes('..'), { message: 'a file relative to the document\'s folder' }),
  tools: z.object({ sections: serviceTool, source: serviceTool, propose: serviceTool, proposals: serviceTool }),
})
export type DocumentProposals = z.infer<typeof documentProposalsSchema>

/**
 * `review.drafts` (2.83.0): a module that keeps the person's draft review of a pull or merge request,
 * and takes other modules' comments and a proposed review into it, beside the person's, never over.
 *
 * - `name`: what it is called where it is told about.
 * - `tools`, each called with `{ project, change }` (`change`: the pull or merge request's URL) and:
 *   - `comment`: `path`, `line`, `start_line?`, `side` (`LEFT` | `RIGHT`), `body`, `meta?` (`{ run, … }`:
 *     the run that raised it). Adds one comment to the draft.
 *   - `propose`: `run`, `summary`, `verdict` (`approve` | `comment` | `request-changes`), `door`
 *     (`one-way` | `two-way`), `uiux` (boolean), `pathToSuccess` (string[]). Proposes a review beside
 *     the person's.
 *   - `drop`: `run`. Drops that run's unsent comments, never the person's or a sent one.
 * - `send`: optional. A route on the provider's origin that sends a run's review without the person,
 *   `POST { project, change, run }`, taken only from another module's SERVER that proves who it is
 *   (`SERVICE_CALLER_HEADER` and `SERVICE_PASS_HEADER`, checked with `vouchCaller` behind `/serve`).
 *   No agent and no page can reach it. Answers 200 `{ ok: true, report }`, or a refusal with `error`.
 */
export const reviewDraftsSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  tools: z.object({ comment: serviceTool, propose: serviceTool, drop: serviceTool }),
  send: servicePath.optional(),
})
export type ReviewDrafts = z.infer<typeof reviewDraftsSchema>

/**
 * `checklist.holder` (2.83.0): a module that keeps the person's checklists, holds them against work
 * (a ref), and takes another module's answer to an item — never over the person's own tick.
 *
 * - `name`: what it is called where it is told about.
 * - `tools`, each called with `{ project }` and:
 *   - `list`: `checklist?`, `ref?`. With neither: one line per list, `  <id> — "<name>" (… held against
 *     <refs>)`. With `checklist`: that list, `"<name>" (<id>)` then `<n>. [<x|!|-| >] <item id> — <text>`;
 *     with `ref` too, as answered for that ref.
 *   - `create`: `name`, `agent`. Answers `"<name>" (<id>)`.
 *   - `add`: `checklist`, `text`, `agent`.
 *   - `hold`: `checklist`, `ref`, `agent`.
 *   - `check`: `checklist`, `item`, `ref`, `state` (`passed` | `failed` | `na`), `note`, `agent`.
 */
export const checklistHolderSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  tools: z.object({ list: serviceTool, create: serviceTool, add: serviceTool, hold: serviceTool, check: serviceTool }),
  /**
   * 2.85.0. `json`: its `list` tool also takes `format: 'json'` and then answers JSON instead of the
   * print — `{ lists: [{ id, name, held }] }` with no `checklist`, `{ id, name, held, items }` with one
   * (`checklistListsJson`, `checklistJson`; read with `checklistJsonIn`). Absent: the print only.
   */
  formats: z.array(z.enum(['json'])).max(1).optional(),
  /**
   * 2.190.0. The two routes another module's PAGE works the person's standing checklist through, for one
   * ref (`fetchService`). Absent: the holder has none, and a consumer shows nothing.
   *
   * - `read`: `GET <read>?project=<abs>&ref=<ref>&type=<issue|mr|pr>` answers `checklistForRef`. Read-only.
   * - `answer`: `POST` `checklistAnswerParams` answers `checklistForRef` as it is afterwards. The answer is
   *   recorded as the PERSON's, so a holder takes it only from another module's server (`vouchCaller`),
   *   never at its MCP door, and records which module it was pressed in from that proof: no field of the
   *   body says who answers. `vouchCaller` proves the module and not the person, so a consumer posts it
   *   only for a press on its own page (its ticket), and offers no tool that does.
   */
  forRef: z.object({
    read: servicePath,
    answer: servicePath,
    /** 2.213.0. Read-only host POST of checklistEvaluateParams returning checklistEvaluation. */
    evaluate: servicePath.optional(),
  }).optional(),
})
export type ChecklistHolder = z.infer<typeof checklistHolderSchema>

/** What `format: 'json'` asks a `checklist.holder`'s `list` tool for (2.85.0). */
export const CHECKLIST_JSON = 'json'

/** One item as `format: 'json'` answers it: `state` null when unanswered; `by` who answered and `byPerson` whether it was the person's own tick. */
export const checklistItemJson = z.object({
  id: z.string().min(1).max(80),
  text: z.string().max(LIMITS.SERVICE_LINE * 5),
  state: z.enum(['passed', 'failed', 'na']).nullable(),
  byPerson: z.boolean().default(false),
  by: z.string().max(LIMITS.TITLE).optional(),
  note: z.string().max(LIMITS.SERVICE_LINE * 5).optional(),
})
export type ChecklistItemJson = z.infer<typeof checklistItemJson>

/** One list with `checklist` (and its items as answered for `ref` when one was given). `held`: the refs it is held against. */
export const checklistJson = z.object({
  id: z.string().min(1).max(80),
  name: z.string().max(LIMITS.TITLE),
  held: z.array(z.string().max(LIMITS.SERVICE_LINE)).default([]),
  items: z.array(checklistItemJson).default([]),
})
export type ChecklistJson = z.infer<typeof checklistJson>

/** Every list, with no `checklist`. */
export const checklistListsJson = z.object({
  lists: z.array(z.object({ id: z.string().min(1).max(80), name: z.string().max(LIMITS.TITLE), held: z.array(z.string().max(LIMITS.SERVICE_LINE)).default([]) })),
})
export type ChecklistListsJson = z.infer<typeof checklistListsJson>

/** What a checklist line may be answered with (2.190.0). `working` and `blocked` are no answer yet, and said as what they are. */
export const CHECKLIST_STATES = ['working', 'passed', 'failed', 'na', 'blocked'] as const
export type ChecklistState = (typeof CHECKLIST_STATES)[number]

/** The kinds of item a ref may be, as `checklist.holder`'s `forRef` routes are told (2.190.0). */
export const CHECKLIST_REF_TYPES = ['issue', 'mr', 'pr'] as const

/**
 * What `forRef.read` answers (2.190.0): the ONE standing checklist the person chose for this ref's type,
 * each line as it stands for the ref. `standing` null: there is none, and `why` says so and how the person
 * makes or chooses one, in the holder's words. A consumer never offers a list of its own.
 */
export const checklistForRef = z.object({
  ref: z.string().min(1).max(LIMITS.GOTO_REF),
  standing: z
    .object({
      id: z.string().min(1).max(80),
      name: z.string().max(LIMITS.TITLE),
      items: z.array(checklistItemJson.extend({ state: z.enum(CHECKLIST_STATES).nullable() })).default([]),
    })
    .nullable(),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type ChecklistForRef = z.infer<typeof checklistForRef>

/** What `forRef.answer` is posted (2.190.0): one line of one list for one ref. `state` null takes the answer back. */
export const checklistAnswerParams = z.object({
  project: z.string().min(1).max(LIMITS.PATH),
  ref: z.string().min(1).max(LIMITS.GOTO_REF),
  type: z.enum(CHECKLIST_REF_TYPES).optional(),
  checklist: z.string().min(1).max(80),
  item: z.string().min(1).max(80),
  state: z.enum(CHECKLIST_STATES).nullable(),
  note: z.string().max(LIMITS.SERVICE_LINE * 5).optional(),
})
export type ChecklistAnswerParams = z.infer<typeof checklistAnswerParams>

/** Whether a holder's `list` answers JSON when asked (`formats` has `json`). */
export const holderTakesJson = (holder: Pick<ChecklistHolder, 'formats'>): boolean => holder.formats?.includes('json') === true

/** A `format: 'json'` answer read with one of the two shapes; null when it is not JSON or does not parse. */
export function checklistJsonIn<T extends z.ZodTypeAny>(shape: T, text: string): z.infer<T> | null {
  try {
    const parsed = shape.safeParse(JSON.parse(text))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

/**
 * `work.status` (2.83.0): a module that runs work per issue and says where each piece is.
 *
 * - `name`: what it is called where it is told about. A consumer says "<name>: <stage>".
 * - `jobs`: a route on its origin, `GET <jobs>?ref=<ref>&projectPath=<abs>`, answering `{ jobs }`
 *   (`workJobSchema` each) for that issue. Read-only, no ticket.
 */
export const workStatusSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  jobs: servicePath,
})
export type WorkStatus = z.infer<typeof workStatusSchema>

/** One piece of work as `work.status` answers it: its id, the issue, its stage in the provider's words. */
export const workJobSchema = z.object({
  id: z.string().trim().min(1).max(80),
  ref: z.string().max(LIMITS.SERVICE_LINE).nullable().catch(null).default(null),
  stage: z.string().trim().min(1).max(80),
  title: z.string().max(LIMITS.TITLE).optional().catch(undefined),
  column: z.string().max(80).nullable().optional().catch(undefined),
  updatedAt: z.string().max(40).optional().catch(undefined),
})
export type WorkJob = z.infer<typeof workJobSchema>

/** The jobs in a `work.status` answer, each that parses; `[]` for anything else. */
export function workJobsIn(body: unknown): WorkJob[] {
  const list = body && typeof body === 'object' && Array.isArray((body as { jobs?: unknown }).jobs) ? (body as { jobs: unknown[] }).jobs : []
  const out: WorkJob[] = []
  for (const one of list.slice(0, 50)) {
    const parsed = workJobSchema.safeParse(one)
    if (parsed.success) out.push(parsed.data)
  }
  return out
}

/** The kinds of diagram a `diagram.writer` may draw. */
export const DIAGRAM_KINDS = ['sequence', 'graph'] as const

/**
 * `diagram.writer` (2.83.0): a module an agent writes diagrams into, per epic, with one tool.
 *
 * - `name`: what it is called where it is told about.
 * - `tool`: the MCP tool an agent calls to write one (`{ project, epic, … }` as that tool says).
 * - `kinds`: the kinds it draws (`DIAGRAM_KINDS`).
 */
export const diagramWriterSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  tool: serviceTool,
  kinds: z.array(z.enum(DIAGRAM_KINDS)).min(1).max(DIAGRAM_KINDS.length),
})
export type DiagramWriter = z.infer<typeof diagramWriterSchema>

/**
 * How a module's server proves who it is to another module's server it calls for a service: its id in
 * `SERVICE_CALLER_HEADER` and a pass it minted in `SERVICE_PASS_HEADER`. The called module asks the
 * caller at its REGISTERED origin (`SERVER_PASS_PATH`) whether it minted that pass — the same proof a
 * host takes (`server-ask.ts`) — so no secret is shared and no agent or page can pass for a module.
 */
export const SERVICE_CALLER_HEADER = 'x-kehikot-caller'
export const SERVICE_PASS_HEADER = 'x-kehikot-pass'

/* ---------------------------------------------------------------- 2.85.0 */

/**
 * `page.viewer` (2.85.0): a module that shows web pages on the kehikko, and opens an address an agent
 * hands it.
 *
 * - `name`: what it is called where it is told about. A consumer that would say "open it in the page
 *   viewer" says "open it in <name>", and with no provider says nothing of the kind.
 * - `tool`: the MCP tool on its door that opens an address, called with `{ url }` (an `http:` or
 *   `https:` address). A page opens one through the host's `address.open` instead; this is for an agent.
 */
export const pageViewerSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  tool: serviceTool,
})
export type PageViewer = z.infer<typeof pageViewerSchema>

/** An argument's name in a cue: a word an agent writes as `name=value`. */
const cueArgName = z.string().regex(/^[a-z][a-z0-9_]{0,31}$/, 'an argument name is a lowercase word')

/**
 * One tool a cue may call: the tool, what it shows, the arguments it takes and what each one is, and
 * the read-only tool that lists what can be cued (the values that hold), so a cue can be checked
 * before it is written. `stop`: calling the tool with no arguments takes down what the cues put up.
 */
export const cueTargetSchema = z.object({
  tool: serviceTool,
  says: oneLine(LIMITS.SERVICE_LINE),
  args: z.record(cueArgName, oneLine(LIMITS.SERVICE_LINE)).refine((args) => Object.keys(args).length <= 8, { message: 'at most 8 arguments' }).default({}),
  reader: serviceTool.optional(),
  stop: z.boolean().default(false),
})
export type CueTarget = z.infer<typeof cueTargetSchema>

/**
 * `cue.targets` (2.85.0): a module whose tools a narrated walk-through may cue, so that its page
 * shows what a line is about. A module that writes walk-throughs finds every provider placed on a
 * kehikko and tells its agent the cues each one takes, never naming one of its own accord.
 *
 * - `name`: what it is called where it is told about.
 * - `cues`: the tools that can be cued (`cueTargetSchema`), at least one, at most 8. A cue calls one as
 *   `<module id>.<tool>(<arg>=<value>, …)`, the module id being the one `services.find` answered.
 */
export const cueTargetsSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  cues: z.array(cueTargetSchema).min(1).max(8),
})
export type CueTargets = z.infer<typeof cueTargetsSchema>

/** A folder's name directly under `.kehikot/`: one path segment. */
export const KEHIKOT_FOLDER = /^[a-z0-9][a-z0-9._-]{0,62}$/

/**
 * One folder a module owns: its name directly under `.kehikot/`, what is in it in one line, and whether
 * it is DERIVED (a cache rebuilt from elsewhere, which a data history leaves out) rather than authored.
 */
export const ownedFolderSchema = z.object({
  folder: z.string().regex(KEHIKOT_FOLDER, 'one folder name directly under .kehikot/').refine((name) => name !== '.' && name !== '..', { message: 'a folder name' }),
  says: oneLine(LIMITS.SERVICE_LINE),
  derived: z.boolean().default(false),
})
export type OwnedFolder = z.infer<typeof ownedFolderSchema>

/**
 * `module.folders` (2.85.0): the folders a module owns under `<project>/.kehikot/`, each with what is
 * in it. The module is that folder's only writer. A module that shows or records the project's files
 * (an editor, a data history) reads every provider to say whose a file is and what it holds, instead of
 * a table of other modules' folders.
 *
 * - `name`: what the owner is called where it is told about ("This file belongs to <name>").
 * - `folders`: one to 8 (`ownedFolderSchema`).
 */
export const moduleFoldersSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  folders: z.array(ownedFolderSchema).min(1).max(8),
})
export type ModuleFolders = z.infer<typeof moduleFoldersSchema>

/** Each folder name with its owner and what it says, from `module.folders` providers; the first provider to claim a folder keeps it. */
export function foldersOwned(providers: readonly ServiceProvider[] | null | undefined): Map<string, { module: string; name: string; says: string; derived: boolean }> {
  const out = new Map<string, { module: string; name: string; says: string; derived: boolean }>()
  for (const one of providers ?? []) {
    const descriptor = serviceDescriptor(MODULE_FOLDERS, one.descriptor)
    if (!descriptor) continue
    for (const folder of descriptor.folders) {
      if (!out.has(folder.folder)) out.set(folder.folder, { module: one.module, name: descriptor.name, says: folder.says, derived: folder.derived })
    }
  }
  return out
}

/* ---------------------------------------------------------------- 2.88.0 */

/**
 * The HOST calling a provider (2.88.0): `SERVICE_CALLER_HEADER` says `HOST_CALLER`, and
 * `SERVICE_PASS_HEADER` carries a pass the host minted. The provider confirms it by asking the host at
 * its own origins (`KEHIKOT_ORIGINS`), `GET <origin>HOST_PASS_PATH?pass=<pass>` → `{ ok, minted }`
 * (spent by the asking) — `vouchHost` behind `/serve`. No page, agent or other module can pass for it.
 */
export const HOST_CALLER = 'kehikko'
export const HOST_PASS_PATH = '/host/server-pass'

/**
 * `conversations.finder` (2.88.0): an agent module that can say which of its CLI's conversations worked
 * on a ref, a branch or a folder, and file one of them under a place — what `/kehikot-here` does —
 * when the HOST asks. It looks only in what it already reads of its CLI's conversations (its session
 * listing, and transcripts only where it already reads them), never anywhere new.
 *
 * - `name`: the module, as it is told about. `program`: the CLI in its own words (`Claude Code`), which
 *   a host says of a conversation ("its Claude Code conversation came along").
 * - `find`: a route on its origin, `POST { project, refs, url?, branch?, repo? }`
 *   (`conversationsFindParams`), answering `conversationsFindResult`: candidates with title, folder,
 *   last active, how they matched (`ConversationMatch`) and why in words, where each is filed now, and
 *   whether it is running. Titles and reasons only: never a transcript's content.
 * - `bring`: a route on its origin, `POST { project, session, to, from }` (`conversationsBringParams`):
 *   file that conversation under `to` (null: under no place) ONLY if it is filed under `from` now (null:
 *   under none) — so a host never moves one from another place, and an undo never takes back a move
 *   somebody made since. Answers `conversationsBringResult`. A running conversation is not restarted:
 *   it gains the place now, and the module's guards and messaging the next time the module resumes it,
 *   or at once when the module already holds its terminal.
 *
 * Both routes answer only the host (`vouchHost`).
 */
export const conversationsFinderSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  program: oneLine(LIMITS.TITLE),
  find: servicePath,
  bring: servicePath,
})
export type ConversationsFinder = z.infer<typeof conversationsFinderSchema>

/** `find`'s body: the project folder, the ref's spellings, and what else is known of the change. */
export const conversationsFindParams = z.object({
  project: z.string().min(1).max(1024),
  refs: z.array(z.string().min(1).max(LIMITS.REF * 4)).min(1).max(8),
  url: z.string().max(2048).optional(),
  branch: z.string().max(400).optional(),
  repo: z.string().max(400).optional(),
})
export type ConversationsFindParams = z.infer<typeof conversationsFindParams>

/** One candidate. `place` where it is filed now (null: none); `running` whether its CLI runs it now. */
export const conversationCandidateSchema = z.object({
  session: z.string().trim().min(1).max(128),
  title: z.string().max(LIMITS.TITLE).catch(''),
  folder: z.string().max(1024).catch(''),
  lastActive: z.number().int().min(0).catch(0),
  match: z.enum(CONVERSATION_MATCHES),
  reason: z.string().max(LIMITS.REASON).catch(''),
  place: conversationPlaceSchema.nullable().catch(null).default(null),
  running: z.boolean().catch(false).default(false),
})
export type ConversationCandidate = z.infer<typeof conversationCandidateSchema>

export const conversationsFindResult = z.object({ conversations: z.array(conversationCandidateSchema).max(20) })
export type ConversationsFindResult = z.infer<typeof conversationsFindResult>

/** The candidates in a `find` answer, each that parses, strongest match first then newest; `[]` for anything else. */
export function candidatesIn(body: unknown): ConversationCandidate[] {
  const list = body && typeof body === 'object' && Array.isArray((body as { conversations?: unknown }).conversations) ? (body as { conversations: unknown[] }).conversations : []
  const out: ConversationCandidate[] = []
  for (const one of list.slice(0, 50)) {
    const parsed = conversationCandidateSchema.safeParse(one)
    if (parsed.success) out.push(parsed.data)
  }
  const rank = (match: ConversationMatch) => CONVERSATION_MATCHES.indexOf(match)
  return out.sort((a, b) => rank(a.match) - rank(b.match) || b.lastActive - a.lastActive).slice(0, 20)
}

/** `bring`'s body: compare-and-set of one conversation's place. */
export const conversationsBringParams = z.object({
  project: z.string().min(1).max(1024),
  session: z.string().trim().min(1).max(128),
  to: conversationPlaceSchema.nullable(),
  from: conversationPlaceSchema.nullable(),
})
export type ConversationsBringParams = z.infer<typeof conversationsBringParams>

/**
 * `brought`: it is filed under `to` now (`resumed` when the module holds its terminal and it gained the
 * place at once). `elsewhere`: it was not under `from`, so nothing changed; `place` is where it is.
 * `no-such-session`, `declined`: not done, and why.
 */
export const conversationsBringResult = z.object({
  outcome: z.enum(['brought', 'elsewhere', 'no-such-session', 'declined']),
  place: conversationPlaceSchema.nullable().default(null),
  resumed: z.boolean().default(false),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type ConversationsBringResult = z.infer<typeof conversationsBringResult>

/**
 * Whether two places are the same place (parts in any order, and the same kehikko); null is no place.
 * 2.133.0: what a conversation is filed under is its space — `sameSpacePlace` (`instance.ts`) — and this,
 * which also compares the deprecated `kehikko`, stays for what it always answered.
 */
export function sameConversationPlace(a: ConversationPlace | null | undefined, b: ConversationPlace | null | undefined): boolean {
  if (!a || !b) return !a && !b
  return a.epic === b.epic && (a.kehikko ?? null) === (b.kehikko ?? null) && [...a.parts].sort().join('+') === [...b.parts].sort().join('+')
}

/**
 * 2.116.0. Who asked for a call the host relays (`services.call`, `service-calls.ts`): the module, and the
 * conversation it asked for, when a module's server did for one. With no `session`, the person pressed for it
 * in that module's page. The HOST writes it; a provider may record it and shows it as data. It allows nothing.
 */
export const serviceAskerSchema = z.object({
  module: z.string().regex(MODULE_ID),
  session: z.string().trim().min(1).max(LIMITS.SESSION).optional().catch(undefined),
})
export type ServiceAsker = z.infer<typeof serviceAskerSchema>

/** Where `session` goes in an `agent.tasks` view. */
export const SERVICE_SESSION = '{session}'

/**
 * `agent.tasks` (2.88.0): an agent module that starts a NEW conversation for one of Kehikot's own tasks,
 * fed a brief on launch, filed under a place like any conversation it starts, and kept in its records.
 *
 * - `name`, `program`: as `conversations.finder`'s.
 * - `start`: a route on its origin, `POST { project, brief, place, title }` (`agentTaskStartParams`),
 *   answering `agentTaskStartResult` with the new conversation's id. Only the host (`vouchHost`).
 * - `view`: the module's page showing that one conversation, `/app?…{session}…`, which a host frames in
 *   its own dialog while the task runs.
 * - `takes` (2.117.0): which of the request's later fields the module acts on, each one word. `folder` is the
 *   one there is (`TASK_TAKES`); words of a later version are kept. A host sends `folder` and `branch` to a
 *   module that says `folder` and to no other (`taskTaken`), which would run the task in the project folder.
 *   `prepare` (2.126.0): it holds a conversation to reading, and says how in `reads`; a host never sends a start that
 *   only reads to a module that does not (`prepareRefused`).
 *
 * ## `start` answers at once (2.99.0)
 *
 * `start` ANSWERS within `AGENT_TASK_ANSWER_MS` (1 s), whatever its program takes to boot. It checks
 * what it can check at once (the caller, the body, the project, that its program is installed), and
 * then either declines in words or ACCEPTS: `{ outcome: 'started', session, pending: true }`, where
 * `session` is the conversation's id when the module chooses it up front, or a handle of the module's
 * own that its `view`, `conversations.finder`'s `bring` and its records follow to the conversation once
 * the program has said its id. Everything slow — spawning the program, waiting for it to boot, attaching
 * a background session, writing its config, asking the host for its doors, gathering skills — happens
 * AFTER the answer. What became of it is reported to the host with `tasks.report` (`tasksReportParams`):
 * `started` with the conversation's id, or `failed` with why, which the host puts in the person's Inbox
 * in words, naming the module and the task.
 *
 * A module that does it all before answering (as every module did before 2.99.0) was held to the host's
 * wait and lost to it: the person was told the agent did not answer while the conversation started
 * anyway, unseen. The shared conformance (`expectAgentConformance`, `tasks`) starts a task with a
 * program that takes 20 s to boot and fails a module that does not answer within the second.
 */
export const agentTasksSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  program: oneLine(LIMITS.TITLE),
  start: servicePath,
  view: z
    .string()
    .max(200)
    .regex(/^\/app(?:\?[A-Za-z0-9_\-.=&{}%]*)?$/, 'the module\'s page, /app?…')
    .refine((path) => path.includes(SERVICE_SESSION), { message: 'the view says where the conversation goes: {session}' }),
  /** 2.117.0. What of a start it acts on, beside the rest. A list that does not parse is dropped: it takes nothing more. */
  takes: z.array(z.string().regex(/^[a-z][a-z0-9-]{0,30}$/)).max(LIMITS.TASK_TAKES).optional().catch(undefined),
  /**
   * 2.122.0. A route on its origin, `POST { project, session, why }` (`agentTaskStopParams`): stop the run of a task
   * it started, answering `agentTaskStopResult`. Only the host (`vouchHost`). Optional: a module that says none
   * cannot be asked, and a host says "<Name> can't stop a run yet" and holds the run apart instead. A `stop` that
   * does not parse is none.
   */
  stop: servicePath.optional().catch(undefined),
  /**
   * 2.126.0. How its program is held to READING in a conversation started with `prepare: true`, in one sentence for the
   * person ("Claude Code runs in plan mode: it reads and proposes, and edits nothing."). A module that says `prepare`
   * in `takes` says this too; without it, it takes no `prepare` (`tasksPrepare`). A sentence that does not parse is none.
   */
  reads: oneLine(LIMITS.SERVICE_LINE).optional().catch(undefined),
})
export type AgentTasks = z.infer<typeof agentTasksSchema>

/**
 * 2.122.0. What `stop` is asked: the project, the session `start` answered (or the conversation's own id, once
 * `tasks.report` said it), and why, in a sentence for the module's log and the conversation. From the host only.
 */
export const agentTaskStopParams = z.object({
  project: z.string().min(1).max(1024),
  session: z.string().trim().min(1).max(128),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type AgentTaskStopParams = z.infer<typeof agentTaskStopParams>

/**
 * 2.122.0. `stop`'s answer: `stopped` (its program no longer runs that task's turn; stopping a stopped run says
 * this too), `gone` (it started no such task, or has forgotten it), `cannot` (it cannot stop this run: `why` says
 * so in words, and the host withholds the run's delivery and door calls itself).
 */
export const AGENT_TASK_STOP_OUTCOMES = ['stopped', 'gone', 'cannot'] as const
export const agentTaskStopResult = z.object({
  outcome: z.enum(AGENT_TASK_STOP_OUTCOMES),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type AgentTaskStopResult = z.infer<typeof agentTaskStopResult>

/** 2.122.0. The route a module stops its tasks' runs at, or null when it says none. */
export const tasksStop = (tasks: Pick<AgentTasks, 'stop'> | null | undefined): string | null => tasks?.stop ?? null

/** The longest brief a task is started with. */
export const AGENT_TASK_BRIEF_MAX = 32_000

/**
 * 2.117.0. The step of a plan a task is for: the module that publishes the plan, the epic, the step's id. The
 * HOST writes it, from what the module publishes. Data to record and to show; it allows nothing.
 */
export const taskStepSchema = z.object({
  module: z.string().regex(MODULE_ID),
  epic: z.string().regex(EPIC_SLUG),
  id: z.string().regex(PLAN_ID),
})
export type TaskStep = z.infer<typeof taskStepSchema>

/**
 * 2.117.0. The folder a task runs in, as the host sends it: its real path, absolute, at most `LIMITS.PATH`, no `..`, nothing
 * that is not seen. Whether it is one is `taskFolder`'s to say (`/serve`): a spelling says nothing.
 */
export const taskFolderSchema = z
  .string()
  .max(LIMITS.PATH)
  .refine((path) => path.startsWith('/') || /^[A-Za-z]:[\\/]/.test(path), { message: 'the folder is absolute' })
  .refine((path) => !path.split(/[\\/]/).includes('..'), { message: 'no .. in a folder' })
  .refine((path) => !/[\n\t]/.test(path) && plainWords(path) === path, { message: 'a folder is one line, as it is read' })

/** 2.117.0. The branch checked out in that folder, as the host made it: one line, never read as an option. */
export const taskBranchSchema = z
  .string()
  .min(1)
  .max(LIMITS.BRANCH)
  .refine((name) => !name.startsWith('-'), { message: 'a branch name does not start with -' })
  .refine((name) => !/\s/.test(name) && plainWords(name) === name, { message: 'a branch name is one word, as it is read' })

/**
 * 2.126.0. The draft a `prepare` conversation was started for: the module whose draft it is (the HOST writes it, the
 * module that asked), the draft's own id in that module, and the epic when the draft is of an existing one's next
 * steps. Data to record and to show; what makes a door tool act on it is the host's record (`DoorPlace.draft`).
 */
export const DRAFT_ID = /^[a-z0-9][a-z0-9-]{0,63}$/
export const taskDraftSchema = z.object({
  module: z.string().regex(MODULE_ID),
  id: z.string().regex(DRAFT_ID),
  epic: z.string().regex(EPIC_SLUG).nullable().default(null),
})
export type TaskDraft = z.infer<typeof taskDraftSchema>

/**
 * What `start` is asked. `prepare` (2.126.0): a conversation that only READS — see `PREPARE_SAYS` and docs/services.md,
 * "Preparing". Only from a host, only to a module whose descriptor `takes` it and says how (`tasksPrepare`); never read
 * leniently: `prepare` that is not `true` declines the start, so a conversation is never started writing because the
 * word was misspelled. `folder` (2.117.0): where the program runs, and runs again whenever the conversation
 * is resumed, instead of in `project`, which stays the project its place, its records and its doors are of.
 * Only from a host, only to a module whose descriptor `takes` it. Never read leniently: a `folder` that does
 * not fit, like one `taskFolder` refuses, DECLINES the start. A task never starts in the project folder
 * because the folder it was sent to was no good.
 */
export const agentTaskStartParams = z
  .object({
    project: z.string().min(1).max(1024),
    brief: z.string().min(1).max(AGENT_TASK_BRIEF_MAX),
    place: conversationPlaceSchema.nullable(),
    title: oneLine(LIMITS.TITLE),
    /** 2.116.0. The module the host relays this for; absent when the host asks of its own accord, or is older. */
    asker: serviceAskerSchema.optional().catch(undefined),
    /** 2.117.0. The step it is for; absent when it is for none, or the host is older. 2.138.0: the older spelling of `space`, still sent beside it. */
    step: taskStepSchema.optional().catch(undefined),
    /**
     * 2.138.0. The space the work is in (`[]` is Root), as the HOST decided it: the space a start named, or the space a
     * step's start made. Data to record and to show; `folder` is that space's worktree. Absent from an older host.
     */
    space: spaceRefSchema.optional().catch(undefined),
    folder: taskFolderSchema.optional(),
    branch: taskBranchSchema.optional(),
    /** 2.126.0. A conversation that only reads: it may read the project, and never writes a file, runs a command that changes anything, or calls a tool that changes anything. */
    prepare: z.literal(true).optional(),
    /** 2.126.0. The draft it prepares, written by the host; only with `prepare`. */
    draft: taskDraftSchema.optional(),
  })
  .refine((asked) => asked.branch === undefined || asked.folder !== undefined, { message: 'a branch goes with the folder it is checked out in', path: ['branch'] })
  .refine((asked) => asked.draft === undefined || asked.prepare === true, { message: 'a draft is prepared by a conversation that only reads', path: ['draft'] })
  .refine((asked) => asked.prepare === undefined || asked.folder === undefined, { message: 'a conversation that only reads needs no worktree', path: ['folder'] })
export type AgentTaskStartParams = z.infer<typeof agentTaskStartParams>

/** 2.117.0. What `takes` may say, and the fields of a start that a module saying it is sent. `prepare` 2.126.0. */
export const TASK_TAKES = { folder: ['folder', 'branch'], prepare: ['prepare', 'draft'] } as const
export type TaskTakes = keyof typeof TASK_TAKES

/** 2.117.0. Whether a module that starts tasks acts on this of a start (`takes`). `prepare` (2.126.0) also needs the sentence saying how (`reads`). */
export const tasksTake = (tasks: Pick<AgentTasks, 'takes' | 'reads'> | null | undefined, what: TaskTakes): boolean =>
  tasks?.takes?.includes(what) === true && (what !== 'prepare' || typeof tasks.reads === 'string')

/** 2.126.0. How a module holds a conversation to reading, in its own sentence; null when it takes no `prepare`. */
export const tasksPrepare = (tasks: Pick<AgentTasks, 'takes' | 'reads'> | null | undefined): string | null => (tasksTake(tasks, 'prepare') ? tasks!.reads! : null)

/** 2.117.0. A start as THIS module is sent it: without the fields it did not say it takes, whatever they hold. For whoever sends one. */
export function taskTaken(request: Record<string, unknown>, takes: readonly string[] | null | undefined): Record<string, unknown> {
  const out = { ...request }
  for (const [what, fields] of Object.entries(TASK_TAKES)) if (!takes?.includes(what)) for (const field of fields) delete out[field]
  return out
}

/**
 * 2.126.0. Why a start may NOT be sent to this module at all, or null. A start with `prepare` goes only to a module that
 * takes it (`tasksTake`): `taskTaken` would leave the word out, and a module that never heard of it would start a
 * conversation that writes — the one thing the person did not ask for. Whoever sends a start asks this first, and says
 * the answer instead of sending. Pure.
 */
export function prepareRefused(request: Record<string, unknown>, tasks: Pick<AgentTasks, 'takes' | 'reads'> | null | undefined, name: string): string | null {
  if (request.prepare === undefined) return null
  return tasksTake(tasks, 'prepare') ? null : PREPARE_SAYS.cannot(name)
}

/**
 * 2.126.0. The words of preparing, one wording for every module and host.
 *
 * - `brief`: what a `prepare` conversation is told FIRST, before the brief, by the module that starts it. Words are not
 *   what holds it — its program's own setting is (`reads`) — but the agent should know why a write is refused.
 * - `cannot`: a host's answer when the agent in use takes no `prepare`; nothing is started.
 * - `door`: a door tool that changes something, called by a `prepare` conversation (`preparingRefuses`).
 */
export const PREPARE_SAYS = {
  brief:
    'This conversation only reads. Read the project as much as you need, and change nothing: write no file, run no command that changes anything, call no tool that changes anything. What you prepare goes where the brief says, through the tool it names, and the person decides.',
  cannot: (name: string): string => `${name} can't hold a conversation to reading yet, so nothing was started. Update ${name}, or choose another agent.`,
  door: 'This conversation only reads, and this tool changes something, so nothing was done. Say what you would change in what you prepare instead.',
} as const

/**
 * `start`'s answer. `started` with `pending: true` (2.99.0) is an acceptance: the module has the task and
 * is starting its conversation, and says what became of it with `tasks.report`. `started` without it is a
 * conversation already running (a module built before 2.99.0). A host before 2.99.0 drops `pending` and
 * reads the acceptance as `started`, which is what the person sees either way: the agent has it.
 */
export const agentTaskStartResult = z.object({
  outcome: z.enum(['started', 'declined']),
  session: z.string().trim().min(1).max(128).nullable().default(null),
  why: z.string().max(LIMITS.REASON).default(''),
  /** 2.99.0. Accepted, still starting: the outcome comes later, as `tasks.report`. */
  pending: z.boolean().default(false),
})
export type AgentTaskStartResult = z.infer<typeof agentTaskStartResult>

/** 2.99.0. How long `agent.tasks`' `start` may take to answer: it accepts first and starts after. */
export const AGENT_TASK_ANSWER_MS = 1000

/**
 * 2.99.0. `tasks.report`'s params, from an agent module's server: what became of a task its `start`
 * accepted (`pending: true`). `session` is what `start` answered; `conversation` the conversation's own id
 * once known (`started`); `why` a sentence for the person (`failed`), in the module's words. The host
 * answers only for a task it started with that module, and puts a failure in the person's Inbox.
 */
export const tasksReportParams = z.object({
  session: z.string().trim().min(1).max(128),
  outcome: z.enum(['started', 'failed']),
  conversation: z.string().trim().min(1).max(128).nullable().default(null),
  why: z.string().max(LIMITS.REASON).default(''),
  /** 2.117.0. The step it was started for, as the start said it. A hint only: the host knows what it started, and goes by that. */
  step: taskStepSchema.optional().catch(undefined),
})
export type TasksReportParams = z.infer<typeof tasksReportParams>

/** `told`: the host took it; `unknown`: it started no such task with this module (or forgot it). */
export const tasksReportResult = z.object({
  outcome: z.enum(['told', 'unknown']),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type TasksReportResult = z.infer<typeof tasksReportResult>

/** An `agent.tasks` view with the conversation in it. */
export function agentTaskView(tasks: Pick<AgentTasks, 'view'>, session: string): string {
  return tasks.view.split(SERVICE_SESSION).join(encodeURIComponent(session))
}

/* ---------------------------------------------------------------- agent.setup (2.91.0) */

/** A program's command, as a shell runs it: lowercase, one word (`claude`). */
export const AGENT_CLI = /^[a-z][a-z0-9_-]{0,31}$/

/**
 * `agent.setup` (2.91.0): an agent module whose program can be set up, user-wide, to use every
 * module's MCP tools and skills in conversations started OUTSIDE Kehikot too. The module owns the
 * person's choice — its own `machine` settings (`agentSetupSettings`, keys in `AGENT_SETUP_KEYS`),
 * shown in its settings and in a host's Settings like any other — and a host that keeps that
 * program's user-wide configuration in step reads the choice at the module's settings door
 * (`settings.get`, no project) and acts on it (`agentSetupChoice`).
 *
 * - `name`: the module's name where it is told about.
 * - `program`: the program a person reads it sets up ("Claude Code"): the one place a host says it.
 * - `cli`: the program's command (`AGENT_CLI`): which of a host's ways of writing a program's
 *   configuration applies. A host with none for that command sets nothing up for it, and says so.
 */
export const agentSetupSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  program: oneLine(LIMITS.TITLE),
  cli: z.string().regex(AGENT_CLI, 'a program\'s command: lowercase, one word'),
})
export type AgentSetup = z.infer<typeof agentSetupSchema>

/* The four settings that hold the choice, and reading it: `agent-setup.ts`. */

/* ---------------------------------------------------------------- agent.delivery (2.96.0) */

/**
 * `agent.delivery` (2.96.0): an agent module that hands messages to the conversations it holds.
 * Messaging itself is the HOST's: `send_message` and `read_messages` are on the kehikko door, for every
 * agent conversation whatever program it runs in, and the host keeps every message. What only the
 * module can do is bring a message to its program's conversation — type it into an idle session, say
 * it in its notes — and say how a conversation started elsewhere is placed.
 *
 * - `name`, `program`: as `agent.tasks`'s.
 * - `deliver`: a route on its origin, `POST { project }` (`agentDeliverParams`): messages changed in
 *   that project; hand any that wait to the conversations this module holds there, now. The module
 *   asks the host what each of its sessions may read (`messages.read`, under its own pass and the
 *   session's token), so the route grants nothing and reveals nothing: anyone may knock. Answers
 *   `agentDeliverResult`. The host knocks after a message is kept, at most once a second per project.
 *   Since 2.162.0 a knock names the sessions it is for (`sessions`), so a module asks about those alone.
 * - `adopt`: one sentence for a conversation the host does not know, saying how it is placed with
 *   this module (`Type /kehikot-here in it.`). A host says it after `In <program>:` (`adoptWays`).
 */
export const agentDeliverySchema = z.object({
  name: oneLine(LIMITS.TITLE),
  program: oneLine(LIMITS.TITLE),
  deliver: servicePath,
  adopt: oneLine(LIMITS.SERVICE_LINE),
})
export type AgentDelivery = z.infer<typeof agentDeliverySchema>

/** What the host posts to `agent.delivery`'s `deliver`. */
export const agentDeliverParams = z.object({
  project: z.string().min(1).max(4096),
  /** 2.114.0. The project's notice board changed (`notices.read`): what a live session is handed at its next hook may be old. Never a reason to type into or wake one. */
  notices: z.boolean().optional().catch(undefined),
  /**
   * 2.162.0. The only sessions of this module a message was kept for, by the id the host names them by in a message's
   * `to.session.session` (`knockNames`). Absent: any of them may have news (a message to a place, to a module, or a
   * host older than 2.162.0); `[]`: none (a knock about the notice board alone). The module asks about these alone.
   */
  sessions: z.array(z.string().min(1).max(LIMITS.SESSION)).max(LIMITS.SESSION_MODULES).optional().catch(undefined),
})
export type AgentDeliverParams = z.infer<typeof agentDeliverParams>

/**
 * What a module answers at `deliver`: `delivered` (how many conversations it handed messages to now),
 * `none` (none of its conversations there had any waiting, or none is idle), `later` (it cannot now:
 * it is starting; it will on its own next look).
 */
export const agentDeliverResult = z.object({
  outcome: z.enum(['delivered', 'none', 'later']),
  delivered: z.number().int().min(0).default(0),
  why: z.string().max(LIMITS.REASON).default(''),
})
export type AgentDeliverResult = z.infer<typeof agentDeliverResult>

/** How each provider of `agent.delivery` says a conversation is placed, as one sentence each: for `notPlacedText`. */
export function adoptWays(deliveries: readonly Pick<AgentDelivery, 'program' | 'adopt'>[]): string[] {
  return deliveries.map((one) => `In ${one.program}: ${one.adopt}`)
}

/* ---------------------------------------------------------------- checkouts.keeper (2.127.0) */

/**
 * 2.127.0. `checkouts.keeper`: the ONE module that removes worktrees Kehikot made (`checkouts.ts`). It holds every
 * guard — merged (`mergedCheckout`), nothing uncommitted or untracked, nothing unpushed, no program inside, not
 * locked — and removes only a worktree the host lists (`checkouts.list`); any other it lists and never touches.
 *
 * - `name`: what it is called where it is told about.
 * - `remove`: a route on its origin. The host posts `checkoutRemoveParams` as its own (`vouchHost` behind
 *   `/serve`), only on the person's press, and the keeper answers `checkoutRemoveResult`. No page, agent or other
 *   module can reach it.
 * - `sizes`: a route on its origin. Another module's server posts `checkoutSizesParams` (`vouchCaller`) and is
 *   answered `checkoutSizesResult`: what each worktree of the project takes. Read-only.
 *
 * With no keeper, nothing is removed: the host says so and keeps the folder.
 */
export const checkoutsKeeperSchema = z.object({
  name: oneLine(LIMITS.TITLE),
  remove: servicePath,
  sizes: servicePath,
})
export type CheckoutsKeeper = z.infer<typeof checkoutsKeeperSchema>

/* ---------------------------------------------------------------- steps.brief (2.123.0) */

/**
 * 2.123.0. `steps.brief`: a module that publishes a plan (`steps.json`) says what an agent asked to do ONE of its
 * steps is told — a title and a brief built from the plan alone, the same its own Start sends. A host asks it before
 * it starts a step by itself (a space's own orchestrating), so what runs is the plan's own words, never a brief the
 * host made up. A host asks only the module that publishes the step's plan.
 *
 * - `brief`: a route on the module's origin. The host posts `{ project, epic, step }` (`stepsBriefParams`) and the
 *   module answers `stepsBriefResult`. Only the host is answered (`vouchHost` behind `/serve`), and only for a project
 *   the host vouches for; it reads, and writes nothing.
 */
export const stepsBriefSchema = z.object({ brief: servicePath })
export type StepsBrief = z.infer<typeof stepsBriefSchema>

/** 2.123.0. The longest brief `steps.brief` answers: what the host relays to `agent.tasks` (`AGENT_TASK_CALL_BRIEF_MAX`). */
export const STEPS_BRIEF_MAX = 8000

/** 2.123.0. What the host posts to `steps.brief`'s `brief`: the project's folder, the epic, the step's id in its plan. */
export const stepsBriefParams = z.object({
  project: z.string().min(1).max(4096),
  epic: z.string().regex(EPIC_SLUG),
  step: z.string().regex(PLAN_ID),
})
export type StepsBriefParams = z.infer<typeof stepsBriefParams>

/** 2.123.0. The module's answer: the start's title, and the brief an agent is fed. */
export const stepsBriefResult = z.object({
  title: z.string().trim().min(1).max(LIMITS.TITLE),
  brief: z.string().trim().min(1).max(STEPS_BRIEF_MAX),
})
export type StepsBriefResult = z.infer<typeof stepsBriefResult>

/* ---------------------------------------------------------------- the registry */

/**
 * 2.138.0. `changes.takeBack`: a module that adds `changed` rows with a `takeBack { op }` (`record.add`) takes one back
 * when the person presses Take back. `takeBack`: a route on its origin. The HOST posts `takeBackParams` (`{ project,
 * space, op, row }`), as the person, vouched as its own, and only for a row this module added; the module answers
 * `takeBackResult` (`space-loop.ts`), refusing in words when something now depends on the change.
 */
export const takeBackServiceSchema = z.object({ takeBack: servicePath })
export type TakeBackService = z.infer<typeof takeBackServiceSchema>

/**
 * Every service this protocol gives a descriptor's shape to, with what it means. Grows by an entry.
 * Names a module may say but this package does not know are carried as they came (`servicesSchema`).
 */
export const SERVICES = {
  'work.queue': {
    says: 'Runs heavy work — test suites, typechecks, builds, big installs — in turn, so sessions on this computer do not collide.',
    schema: workQueueSchema,
  },
  'document.proposals': {
    says: 'Keeps a document per epic and takes edits to it only as proposals the person accepts or rejects.',
    schema: documentProposalsSchema,
  },
  'review.drafts': {
    says: "Keeps the person's draft review of a pull or merge request, and takes comments and a proposed review into it beside theirs.",
    schema: reviewDraftsSchema,
  },
  'checklist.holder': {
    says: "Keeps the person's checklists, holds them against work, and takes another module's answer to an item.",
    schema: checklistHolderSchema,
  },
  'work.status': {
    says: 'Runs work per issue and says, by the issue, what stage it is at.',
    schema: workStatusSchema,
  },
  'diagram.writer': {
    says: 'Draws diagrams an agent writes, per epic, with one tool.',
    schema: diagramWriterSchema,
  },
  'page.viewer': {
    says: 'Shows web pages on the kehikko, and opens an address an agent hands it.',
    schema: pageViewerSchema,
  },
  'cue.targets': {
    says: 'Has tools a narrated walk-through can cue, so its page shows what a line is about.',
    schema: cueTargetsSchema,
  },
  'module.folders': {
    says: 'Owns folders under the project\'s .kehikot/, and says what is in each.',
    schema: moduleFoldersSchema,
  },
  'conversations.finder': {
    says: "Says which of its CLI's conversations worked on a ref, a branch or a folder, and files one under a place when the host asks.",
    schema: conversationsFinderSchema,
  },
  'agent.tasks': {
    says: "Starts a new conversation for one of Kehikot's own tasks, fed a brief on launch.",
    schema: agentTasksSchema,
  },
  'agent.setup': {
    says: "Owns the person's choice of whether its program uses every module's tools and skills outside Kehikot too.",
    schema: agentSetupSchema,
  },
  'agent.delivery': {
    says: 'Hands the messages Kehikot keeps to the conversations its program runs, and says how a conversation started elsewhere is placed.',
    schema: agentDeliverySchema,
  },
  'steps.brief': {
    says: 'Says what an agent asked to do one step of its plan is told, built from the plan alone; asked only by the host.',
    schema: stepsBriefSchema,
  },
  'changes.takeBack': {
    says: 'Takes back a change an agent made through its door, when the person presses Take back on the space’s record; asked only by the host.',
    schema: takeBackServiceSchema,
  },
  'checkouts.keeper': {
    says: 'Keeps the worktrees on this computer: says what each takes, and is the one that removes a worktree Kehikot made, when it is safe.',
    schema: checkoutsKeeperSchema,
  },
} as const satisfies Record<string, { says: string; schema: z.ZodTypeAny }>
export type Service = keyof typeof SERVICES
export const SERVICE_NAMES = Object.keys(SERVICES) as Service[]
/** What each known service's descriptor is. */
export type ServiceDescriptor<S extends Service> = z.infer<(typeof SERVICES)[S]['schema']>

/** The first service: a module that runs heavy work in turn. */
export const WORK_QUEUE = 'work.queue' satisfies Service
/** 2.83.0. A document per epic that takes proposed edits. */
export const DOCUMENT_PROPOSALS = 'document.proposals' satisfies Service
/** 2.83.0. The person's draft review of a change, which takes comments and a proposed review. */
export const REVIEW_DRAFTS = 'review.drafts' satisfies Service
/** 2.83.0. The person's checklists, held against work. */
export const CHECKLIST_HOLDER = 'checklist.holder' satisfies Service
/** 2.83.0. The stage of work, by its issue. */
export const WORK_STATUS = 'work.status' satisfies Service
/** 2.83.0. Diagrams an agent writes. */
export const DIAGRAM_WRITER = 'diagram.writer' satisfies Service
/** 2.85.0. A module that shows web pages and opens an address for an agent. */
export const PAGE_VIEWER = 'page.viewer' satisfies Service
/** 2.85.0. The tools a narrated walk-through may cue. */
export const CUE_TARGETS = 'cue.targets' satisfies Service
/** 2.85.0. The folders a module owns under `.kehikot/`. */
export const MODULE_FOLDERS = 'module.folders' satisfies Service
/** 2.88.0. Which of an agent module's conversations worked on a ref, and filing one under a place. */
export const CONVERSATIONS_FINDER = 'conversations.finder' satisfies Service
/** 2.88.0. A new conversation for one of Kehikot's own tasks, fed a brief. */
export const AGENT_TASKS = 'agent.tasks' satisfies Service
/** 2.91.0. The person's choice of setting up an agent program, user-wide, with every module's tools and skills. */
export const AGENT_SETUP = 'agent.setup' satisfies Service
/** 2.96.0. Hands kept messages to an agent module's own conversations; says how one is placed. */
export const AGENT_DELIVERY = 'agent.delivery' satisfies Service
/** 2.123.0. The plan's own brief of one step, for the host. */
export const STEPS_BRIEF = 'steps.brief' satisfies Service
/** 2.138.0. Takes back an agent's change on the person's press (Jalez/kehikko-protocol#181). */
export const CHANGES_TAKE_BACK = 'changes.takeBack' satisfies Service
/** 2.127.0. The one module that removes worktrees Kehikot made, and says their sizes. */
export const CHECKOUTS_KEEPER = 'checkouts.keeper' satisfies Service

/**
 * `services` in a manifest: each service this module provides, by name, and its descriptor. A known
 * service's descriptor must parse with its schema, or the whole field is dropped (the manifest still
 * runs); an unknown service's is carried as it came.
 */
export const servicesSchema = z
  .record(serviceName, z.unknown())
  .refine((services) => Object.keys(services).length <= LIMITS.SERVICES, { message: `at most ${LIMITS.SERVICES} services` })
  .superRefine((services, ctx) => {
    for (const [name, descriptor] of Object.entries(services)) {
      const known = (SERVICES as Record<string, { schema: z.ZodTypeAny }>)[name]
      if (known && !known.schema.safeParse(descriptor).success) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [name], message: `${name}: the descriptor does not parse` })
    }
  })
export type Services = z.infer<typeof servicesSchema>

/** A known service's descriptor, parsed; null when it is absent or does not parse. */
export function serviceDescriptor<S extends Service>(service: S, descriptor: unknown): ServiceDescriptor<S> | null {
  const parsed = SERVICES[service].schema.safeParse(descriptor)
  return parsed.success ? (parsed.data as ServiceDescriptor<S>) : null
}

/** What a manifest says it provides: the names of `services`, `[]` when none. */
export function servicesOf(manifest: { services?: Record<string, unknown> | null } | null | undefined): string[] {
  const services = manifest?.services
  return services && typeof services === 'object' ? Object.keys(services) : []
}

/* ---------------------------------------------------------------- services.find */

/**
 * `services.find`'s params, from a module's server or page: who provides this service here. `kehikko`
 * (a key, with the project a server question names or the page stands in) asks also whether each one is
 * placed there.
 */
export const servicesFindParams = z.object({
  service: serviceName,
  kehikko: z.string().regex(/^[a-z0-9][a-z0-9-]{0,30}[a-z0-9]$/).optional(),
})

/** One provider: its id, its registered name, its descriptor as its manifest says it, and whether it is placed on the kehikko asked about (null when none was). */
export const serviceProviderSchema = z.object({
  module: z.string().regex(MODULE_ID),
  name: z.string().max(LIMITS.TITLE),
  descriptor: z.unknown().nullable().default(null),
  placed: z.boolean().nullable().default(null),
})
export type ServiceProvider = z.infer<typeof serviceProviderSchema>

/**
 * `services.find`'s answer: the modules that provide the service and are IN USE on this host — registered
 * here and answering, as its last look at the modules found them — placed ones first. Empty when there
 * is none.
 */
export const servicesFindResult = z.object({ providers: z.array(serviceProviderSchema).max(LIMITS.SERVICE_PROVIDERS) })
export type ServicesFindResult = z.infer<typeof servicesFindResult>

/** The first provider of a known service whose descriptor parses, with it; null when none does. */
export function providerOf<S extends Service>(service: S, providers: readonly ServiceProvider[] | null | undefined): { module: string; name: string; placed: boolean | null; descriptor: ServiceDescriptor<S> } | null {
  for (const one of providers ?? []) {
    const descriptor = serviceDescriptor(service, one.descriptor)
    if (descriptor) return { module: one.module, name: one.name, placed: one.placed, descriptor }
  }
  return null
}

/* ---------------------------------------------------------------- work.queue, said */

/** The work queue's run line for one kind of work with the command in it; null when it does not take that kind. */
export function workRunLine(queue: WorkQueue, kind: WorkKind, command: string): string | null {
  const line = queue.run[kind]
  return line ? line.split(WORK_COMMAND).join(command) : null
}

/**
 * How to hand one command to a work queue, in one sentence built only from its descriptor: "Run it
 * through Queue: `… -- vitest run` from the same folder, or with the queue_run tool." Null when it does
 * not take that kind of work.
 */
export function workQueueSaid(queue: WorkQueue, kind: WorkKind, command: string): string | null {
  const line = workRunLine(queue, kind, command)
  if (!line) return null
  return `Run it through ${queue.name}: \`${line}\` from the same folder${queue.tool ? `, or with the ${queue.tool} tool` : ''}.`
}

/* ---------------------------------------------------------------- work.queue, wanted (2.86.0) */

/**
 * The provider's rule for one kind of work, every field filled in (`WORK_WANT_DEFAULTS`); null when it
 * does not want that kind flagged: it does not take it (`run`), or it says `wants` and leaves the kind out.
 * `wholeSuiteOnly` is false for every kind but `test`.
 */
export function workWant(queue: Pick<WorkQueue, 'run' | 'wants'>, kind: WorkKind): WorkWant | null {
  if (!queue.run[kind]) return null
  const rule = queue.wants ? queue.wants[kind] : {}
  if (!rule) return null
  return {
    minCpu: rule.minCpu ?? WORK_WANT_DEFAULTS.minCpu,
    sustainedSeconds: rule.sustainedSeconds ?? WORK_WANT_DEFAULTS.sustainedSeconds,
    wholeSuiteOnly: kind === 'test' && (rule.wholeSuiteOnly ?? WORK_WANT_DEFAULTS.wholeSuiteOnly),
  }
}

/** Test runners' options that take the next word as their value, so that word is not a path. */
const VALUE_FLAGS = new Set([
  '--timeout', '--reporter', '--config', '-c', '--project', '--preload', '--root', '-r', '--dir', '--shard', '--rerun-each',
  '--coverage-dir', '--coverage-reporter', '--environment', '--pool', '--workers', '-j', '--retries', '--max-workers',
  '--outputFile', '--output-file', '--seed', '--browser', '--grep-invert', '--testTimeout', '--test-timeout',
])
/** Options that pick tests by name: a run that has one is not the whole suite. */
const NAME_FLAGS = new Set(['-t', '--test-name-pattern', '--testNamePattern', '-g', '--grep', '--only', '--changed', '--related', '--findRelatedTests', '--onlyChanged', '-o'])
/** Folder names a bare word may be, as opposed to a name filter. */
const SUITE_FOLDERS = new Set(['.', 'test', 'tests', 'spec', 'specs', 'src', 'e2e', '__tests__', 'packages', 'apps', 'lib'])
/** Package managers whose `test` script, or `run test`, runs whatever suite the project says. */
const SCRIPT_RUNNERS = new Set(['npm', 'pnpm', 'yarn', 'bun'])
const wordBase = (word: string) => (word.split('/').pop() ?? '').replace(/\.(m?js|cjs|ts)$/, '')

/**
 * Whether a test command runs the whole suite: after the runner (`bun test`, `vitest [run]`, `jest`,
 * `playwright test`, `npm test`, `bun run test`), no file argument (a word with an extension such as
 * `a.test.tsx`), no bare word that is not a usual folder name (a runner reads it as a name filter), and
 * no option that picks tests by name (`-t`). Folders (`test/`, `src/unit`) keep it whole. A command whose
 * runner it cannot find counts as whole.
 */
export function wholeSuite(command: string): boolean {
  const words = command.trim().split(/\s+/).filter(Boolean)
  let at = -1
  for (let i = 0; i < words.length && at < 0; i++) {
    const name = wordBase(words[i]!)
    const next = words[i + 1] ?? ''
    if (name === 'vitest' || name === 'jest') at = next === 'run' || next === 'watch' ? i + 2 : i + 1
    else if ((name === 'bun' || name === 'playwright' || name === 'cli' || SCRIPT_RUNNERS.has(name)) && next === 'test') at = i + 2
    else if (SCRIPT_RUNNERS.has(name) && next === 'run' && /^test(:|$)/.test(words[i + 2] ?? '')) return true
  }
  if (at < 0) return true
  for (let i = at; i < words.length; i++) {
    const word = words[i]!.replace(/^['"]|['"]$/g, '')
    if (word === '--') continue
    if (word.startsWith('-')) {
      const flag = word.split('=')[0]!
      if (NAME_FLAGS.has(flag)) return false
      if (VALUE_FLAGS.has(flag) && !word.includes('=')) i++
      continue
    }
    if (/^\d+$/.test(word)) continue
    if (/\.[A-Za-z0-9]{1,6}$/.test(word.replace(/\/+$/, ''))) return false
    if (word.includes('/') || SUITE_FOLDERS.has(word)) continue
    return false
  }
  return true
}

/** One run a consumer saw outside the queue: its kind, its command line, and the CPU it has held for how long. */
export interface SeenRun {
  kind: WorkKind
  command: string
  /** The CPU it has used at least, in percent of one core, over the last `seconds`. */
  cpu: number
  /** How long it has held at least `cpu`, in seconds. */
  seconds: number
}

/**
 * Whether the work queue wants this run handed to it, so a consumer flags it: it wants the kind
 * (`workWant`), the run held at least `minCpu` for at least `sustainedSeconds`, and, for a test run under
 * `wholeSuiteOnly`, it runs the whole suite (`wholeSuite`). False otherwise — never flag on your own rule.
 */
export function wantsQueued(queue: Pick<WorkQueue, 'run' | 'wants'>, run: SeenRun): boolean {
  const want = workWant(queue, run.kind)
  if (!want) return false
  if (run.cpu < want.minCpu || run.seconds < want.sustainedSeconds) return false
  return !want.wholeSuiteOnly || wholeSuite(run.command)
}

/* ---------------------------------------------------------------- document.proposals, read */

/**
 * The document's folder for an epic, relative to the project (`root` with the epic in it). 2.136.0: and with the
 * space's folder for `{space}` (`spaceFolder`): the space given, or the epic's own top-level space when none is.
 */
export function documentRoot(document: Pick<DocumentProposals, 'root'>, epic: string, space?: SpaceLike | null): string {
  /* 2.136.0: `{space}` is the space's folder; with no space given, the epic's top-level space (where it was made). */
  const folder = document.root.includes(SERVICE_SPACE) ? spaceFolder(space === undefined ? [epic] : space) : ''
  return document.root.split(SERVICE_EPIC).join(epic).split(SERVICE_SPACE).join(folder).replace(/\/+$/, '')
}

/** The folder every epic's document is under, relative to the project: `root` up to the first `{epic}` (2.136.0: or `{space}`), without the trailing `/`. */
export function documentsFolder(document: Pick<DocumentProposals, 'root'>): string {
  const first = Math.min(...[document.root.indexOf(SERVICE_EPIC), document.root.indexOf(SERVICE_SPACE)].filter((one) => one >= 0))
  const folder = document.root.slice(0, first).replace(/\/+$/, '')
  /* 2.136.0: a template that starts with `{space}` keeps every space's document somewhere under `.kehikot`. */
  return folder || KEHIKOT_DIR
}

/* ---------------------------------------------------------------- sessions.placeOf (2.85.0) */

/**
 * `sessions.placeOf`'s params, from a module's server about one project: the place an agent session is
 * filed under, by the session's own id (an agent's conversation id, as the module that runs it records
 * it). The host answers from the records it already reads for its door (`RECORDED_PLACE_PATH` on the
 * modules that issued place tokens in that project), so no module reads another's folder for it.
 */
export const sessionsPlaceOfParams = z.object({ session: z.string().trim().min(1).max(128) })

/**
 * The place: the epic, the parts and the kehikko key, as the record says it now; `null` when no record names that session.
 * 2.144.0: `space`, the space it is filed under as its whole path of ids at any depth, `[]` for Root — what a
 * conversation below a part, or at Root, is placed by, which epic and parts cannot say. Absent from an older host: read
 * the place with `placeOfSpace`, which falls back to the epic and parts.
 */
export const sessionsPlaceOfResult = z.object({
  place: z
    .object({
      epic: z.string().regex(EPIC_SLUG).nullable(),
      parts: z.array(z.string().regex(EPIC_SLUG)).max(LIMITS.PARTS).default([]),
      kehikko: z.string().regex(KEHIKKO_KEY).nullable(),
      space: spaceRefSchema.optional(),
    })
    .nullable(),
})
export type SessionsPlaceOfResult = z.infer<typeof sessionsPlaceOfResult>

/**
 * 2.144.0. The space a `sessions.placeOf` place is filed under, as a path of ids (`[]`: Root): its `space` when the host
 * said one, else the older epic and parts read through the one compatibility mapping (`spaceFromEpicParts`) — an epic
 * with several parts is the epic. Null when there is no place, or an older host's place names no epic (it cannot say
 * whether that is Root). Pure.
 */
export function placeOfSpace(place: SessionsPlaceOfResult['place'] | null | undefined): string[] | null {
  if (!place) return null
  if (place.space) return [...place.space]
  return spaceFromEpicParts(place.epic, place.parts)?.ids ?? null
}
